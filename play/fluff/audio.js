// One audio graph per game frame. Ignore stale decodes after pause/return.
const Sound=(()=>{
 let context,volume,track,loop,foley,active=false,muted=true,loading=false,offset=0;
 const playing=new Set(),recent={};
 function init(){
  if(context||loading)return;
  const Constructor=window.AudioContext||window.webkitAudioContext;
  if(!Constructor)return;
  try{
   context=new Constructor();volume=context.createGain();volume.gain.value=.72;volume.connect(context.destination);
   loading=true;
   const read=async file=>context.decodeAudioData(await (await fetch(file)).arrayBuffer());
   read('foley.mp3').then(a=>{foley=a}).catch(()=>{});
   read('lullaby.mp3').then(a=>{track=a;playLoop()}).catch(()=>{});
  }catch{}
 }
 function playLoop(){
  if(!active||muted||!track||loop)return;
  const s=context.createBufferSource(),v=context.createGain();
  s.buffer=track;s.loop=true;s.connect(v);v.connect(volume);v.gain.value=.235;
  s.start(0,offset%track.duration);s.stamp=context.currentTime;loop=s;
 }
 function wake(){
  if(muted)return;
  init();if(!context)return;
  if(context.state!=='running')context.resume().catch(()=>{});
  playLoop()
 }
 function music(flag,off){
  active=flag;muted=off;
  if(flag&&!muted)wake();
  else {
   if(loop){offset+=context.currentTime-loop.stamp;loop.stop();loop=null}
   for(const s of playing)try{s.stop()}catch{}
   playing.clear()
  }
 }
 function play(name){
  if(muted||!context||context.state!=='running'||playing.size>20)return;
  const now=context.currentTime,delta=now-(recent[name]??-5);
  if(delta<({hit:.16,kill:.1,fire:.12}[name]||.065))return;recent[name]=now;
  function attach(s,vol,dt,delay=0){
   const at=now+delay,v=context.createGain();
   v.gain.setValueAtTime(.0001,at);v.gain.linearRampToValueAtTime(vol,at+.008);
   v.gain.setTargetAtTime(.0001,at+dt*.44,dt*.17);
   s.connect(v);v.connect(volume);playing.add(s);s.onended=()=>playing.delete(s);return at
  }
  function cloth(start,dur,level,rate=1,delay=0){
   if(!foley)return;
   const s=context.createBufferSource();s.buffer=foley;s.playbackRate.value=rate;
   s.start(attach(s,level,dur/rate,delay),start,dur)
  }
  function pop(hz,end,ms,level,delay=0){
   const s=context.createOscillator(),dt=ms/1000,t=attach(s,level,dt,delay);
   s.frequency.setValueAtTime(hz,t);s.frequency.exponentialRampToValueAtTime(end,t+dt);s.start(t);s.stop(t+dt)
  }
  switch(name){
   case 'select':pop(480,710,78,.14);break;
   case 'build':cloth(0,.29,1.1);pop(145,338,143,.21);break;
   case 'hit':cloth(.4,.25,.61,1.3);break;
   case 'fire':pop(790,243,125,.06);break;
   case 'bear':cloth(.82,.29,1.1,.71);pop(134,46,217,.18);break;
   case 'kill':pop(382,831,137,.078);cloth(.05,.165,.51,1.7);break;
   case 'snag':cloth(1.48,.62,.9,1.26);pop(620,195,175,.122);break;
   case 'pay':case 'supply':pop(895,1520,154,.067);break;
   case 'rain':cloth(2.27,1.48,1.05,.92);pop(143,1160,290,.108);break;
   case 'start':case 'clear':case 'won':cloth(2.24,1.59,1);pop(284,1149,330,.106);break;
   case 'leak':case 'wreck':case 'lost':cloth(1.48,.68,.92,.7);pop(250,68,315,.16);break
  }
 }
 return {music,wake,play}
})();
