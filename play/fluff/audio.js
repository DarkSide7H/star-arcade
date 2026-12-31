// One mixer per iframe. The sprite combines soft fabric, wood, bells and impacts.
// All times are relative to decoded audio, never to the speed of the simulation.
const Sound=(()=>{
 let context,volume,track,loop,foley,active=false,muted=true,offset=0;
 const playing=new Set(),recent=new Map();
 function init(){
  if(context)return;
  const Constructor=window.AudioContext||window.webkitAudioContext;
  if(!Constructor)return;
  try{
   const ctx=new Constructor(),master=ctx.createGain(),limiter=ctx.createDynamicsCompressor();
   master.gain.value=.82;limiter.threshold.value=-12;limiter.knee.value=9;limiter.ratio.value=5;
   limiter.attack.value=.004;limiter.release.value=.14;
   master.connect(limiter);limiter.connect(ctx.destination);
   context=ctx;volume=master;
   const read=async file=>ctx.decodeAudioData(await (await fetch(file)).arrayBuffer());
   read('foley.mp3').then(a=>{foley=a}).catch(()=>{});
   read('lullaby.mp3').then(a=>{track=a;playLoop()}).catch(()=>{});
  }catch{}
 }
 function playLoop(){
  if(!active||muted||!track||loop)return;
  const s=context.createBufferSource(),v=context.createGain(),now=context.currentTime;
  s.buffer=track;s.loop=true;s.connect(v);v.connect(volume);
  v.gain.setValueAtTime(0,now);v.gain.linearRampToValueAtTime(.22,now+.18);
  s.start(now,offset%track.duration);s.stamp=now;loop=s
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
  else{
   if(loop){offset+=context.currentTime-loop.stamp;loop.stop();loop=null}
   for(const s of playing)try{s.stop()}catch{}
   playing.clear();recent.clear()
  }
 }
 const limits={cotton:.24,needle:.19,elephant:.23,frost:.23,patch:.29,knot:.24,break:.16,hit:.145,fire:.145,bear:.175,kill:.145,snag:.19,guard:.22,pay:.18,supply:.23};
 function play(name,u={}){
  if(muted||!active||!context||context.state!=='running')return;
  if(name==='hit'&&FW.kit[u.kind])name='guard';
  const now=context.currentTime;
  if(now-(recent.get(name)??-5)<(limits[name]||.065))return;
  if(limits[name]&&playing.size>=16||playing.size>=30)return;
  recent.set(name,now);
  const rate=.946+Math.random()*.108;
  let bus=volume;
  if(u.x&&context.createStereoPanner){
   bus=context.createStereoPanner();bus.pan.value=Math.max(-.48,Math.min(.48,(u.x-960)/1850));bus.connect(volume)
  }
  function attach(s,vol,duration,delay){
   const at=now+delay,v=context.createGain();
   v.gain.setValueAtTime(0,at);v.gain.linearRampToValueAtTime(vol,at+.003);
   v.gain.setValueAtTime(vol,at+duration*.54);v.gain.linearRampToValueAtTime(0,at+duration-.002);
   s.connect(v);v.connect(bus);playing.add(s);s.onended=()=>{playing.delete(s);s.disconnect();v.disconnect()};
   return at
  }
  function sample(start,dur,level,pitch=1,delay=0){
   if(!foley)return;
   const s=context.createBufferSource();s.buffer=foley;s.playbackRate.value=pitch;
   s.start(attach(s,level,dur/pitch,delay),start,dur)
  }
  // A short pitch envelope supplies the bowstring and the low body of the paw.
  function bend(hz,end,dt,level,delay=0){
   const s=context.createOscillator(),t=attach(s,level,dt,delay);
   s.frequency.setValueAtTime(hz,t);s.frequency.exponentialRampToValueAtTime(end,t+dt*.84);
   s.start(t);s.stop(t+dt)
  }
  switch(name){
   case 'tie':sample(1.54,.34,.8,1.25);bend(340,690,.13,.049);break;
   case 'knot':sample(7.87,.38,1.1,1.38);sample(11.98,.17,.83,1.11,.079);break;
   case 'needle':sample(12.206,.16,.63,1.51);bend(1130,410,.076,.02);break;
   case 'elephant':sample(3.995,.26,.9,.77);bend(183,395,.26,.039);break;
   case 'cotton':sample(.74,.25,.82,.81);sample(8.98,.35,.59,1.13);break;
   case 'frost':sample(13.2,.63,1.27,1.17);sample(1.19,.18,.28,.91);break;
   case 'aim':sample(12.206,.155,.98,.78);sample(12.206,.155,1.08,.66,.16);break;
   case 'cut':sample(1.54,.29,1.13,.77);bend(511,100,.17,.061,.06);break;
   case 'steal':sample(7.87,.31,.8,.83);bend(590,223,.17,.045);break;
   case 'guarded':case 'spared':case 'returnStars':sample(7.87,.38,1.28,1.16);sample(11.215,.2,.73,.86,.1);break;
   case 'wish':case 'patch':sample(11.225,.22,.59,1.22);break;
   case 'mend':case 'restitch':sample(1.54,.3,.78,1.48);sample(7.87,.38,.91,1.32,.066);break;
   case 'select':sample(11.98,.17,.78,1.19);if(!foley)bend(520,680,.054,.055);break;
   case 'build':sample(.018,.22,.95,rate);sample(3.995,.29,1.12,rate,.034);sample(11.228,.21,.46,1.08,.092);break;
   case 'hit':sample(12.206,.155,.49,rate*1.26);break;
   case 'guard':sample(.74,.245,.86,rate*.76);sample(5.987,.22,.64,1.36);break;
   case 'fire':sample(1.19,.18,.52,1.43*rate);bend(660*rate,316,.083,.033);break;
   case 'bear':sample(8.98,.42,1.43,rate*.87);sample(.365,.25,.87,.8*rate,.027);bend(143,47,.17,.091);break;
   case 'kill':sample(10.975,.185,.47,1.32*rate);sample(13.235,.71,2.64,rate*1.26);break;
   case 'break':sample(11.98,.17,.89,1.18);sample(12.206,.155,.8,1.28,.058);break;
   case 'pulse':sample(1.54,.38,1.15,.83);sample(10.975,.21,.52,1.18,.047);sample(13.2,.73,3,1.24);break;
   case 'charge':sample(10.97,.49,.76,.72);bend(106,216,.42,.087);break;
   case 'interrupt':sample(7.87,.38,1.24,1.1);sample(2.25,1.56,3.2,1.24);break;
   case 'gale':sample(13.2,.76,4,.62);break;
   case 'pull':sample(8.99,.45,1.2,.61);bend(124,48,.3,.1);break;
   case 'snag':sample(1.54,.363,.66,1.23*rate);sample(11.972,.385,.69,.84,.052);bend(273,123,.18,.041);break;
   case 'pay':sample(7.87,.38,.93,1.08);break;
   case 'supply':sample(11.215,.2,.36,1.46);break;
   case 'rain':sample(2.25,1.59,4.2,.97);sample(7.87,.38,1.36,.91);sample(13.18,.81,7,.86,.12);break;
   case 'start':sample(10.973,.472,.62,1.05);sample(7.86,.385,.9,1,.15);break;
   case 'clear':case 'won':sample(7.87,.38,1.42,1.08);sample(2.25,1.57,5.5,1.13,.008);break;
   case 'wreck':sample(4,.35,1,.77);sample(1.55,.42,.65,.67);break;
   case 'leak':case 'lost':
    sample(10.98,.49,.98,.72);bend(325,138,.31,.105);
    if(name==='lost')sample(5.98,.35,1.12,.81,.24);
    break
  }
 }
 return {music,wake,play}
})();
