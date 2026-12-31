// One mixer per iframe. The sprite combines soft fabric, wood, bells and impacts.
// All times are relative to decoded audio, never to the speed of the simulation.
const Sound=(()=>{
 let context,volume,track,loop,foley,active=false,muted=true,offset=0;
 const playing=new Set(),recent=new Map();
 const hidden=()=>typeof document!=='undefined'&&document.hidden;
 let lastThread=-2,threadLevel=0;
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
  if(!active||muted||hidden()||!track||loop)return;
  const s=context.createBufferSource(),v=context.createGain(),now=context.currentTime;
  s.buffer=track;s.loop=true;s.connect(v);v.connect(volume);
  v.gain.setValueAtTime(0,now);v.gain.linearRampToValueAtTime(.22,now+.18);
  s.start(now,offset%track.duration);s.stamp=now;s.level=v.gain;loop=s;
  s.onended=()=>{s.disconnect();v.disconnect()}
 }
 function wake(){
  if(muted||!active||hidden())return;
  init();if(!context)return;
  if(context.state!=='running')context.resume().catch(()=>{});
  playLoop()
 }
 function music(flag,off){
  active=flag&&!hidden();muted=off;
  if(active&&!muted)wake();
  else{
   if(loop){offset+=context.currentTime-loop.stamp;loop.stop();loop=null}
   for(const s of playing)try{s.stop()}catch{}
   playing.clear();recent.clear();lastThread=-2;threadLevel=0
  }
 }
 // Reserve voices for danger and command feedback even during 3× combat.
 // Cooldowns use real seconds so large waves don't accelerate the soundtrack.
 const limits={
  cotton:.25,needle:.21,elephant:.24,frost:.25,patch:.34,knot:.24,break:.18,hit:.155,
  fire:.158,bear:.205,kill:.18,snag:.185,guard:.24,pay:.21,supply:.25,guarded:.21,
  sloth:.49,hamster:.36,penguin:.36,dog:.38,spider:.27,rooster:.68,hippo:.41,
  fox:.281,otter:.412,bat:.45,deer:.58,seal:.46,
  circle:.31,relay:.184,reel:.39,shield:.26,mark:.105,tide:.42,rescue:.44,
  surge:.51,cast:.45,sleep:.37,pop:.24,strip:.23,bag:.4
 };
 const alerts=new Set(['cast','surge','charge','pull','bag','interrupt','wreck','leak','clear','won','lost']);
 const commands=new Set(['select','build','pulse','rain','tie','circle','relay','reel','rescue','mark','strip','shield','tide','cut']);
 function play(name,u={}){
  if(muted||!active||hidden()||!context||context.state!=='running')return;
  if(name==='hit'&&FW.kit[u.kind])name='guard';
  const now=context.currentTime;
  if(now-(recent.get(name)??-5)<(limits[name]||.065))return;
  const alert=alerts.has(name),command=commands.has(name);
  const limit=alert?32:command?24:16;
  if(playing.size>=limit)return;
  recent.set(name,now);
  // The second and third connected strikes are brighter, not louder.
  if(name==='relay'||name==='knot'||name==='snag'){
   threadLevel=now-lastThread<.68?Math.min(2,threadLevel+1):0;
   lastThread=now
  }
  const rate=.946+Math.random()*.108,threadRate=[1,1.12,1.23][threadLevel];
  const density=alert||command?1:Math.max(.55,1-playing.size*.033);
  if(loop&&alert){
   const gain=loop.level;
   gain.cancelScheduledValues(now);
   gain.setTargetAtTime(.105,now,.024);
   gain.setTargetAtTime(.22,now+.242,.124)
  }
  let bus=volume,voices=0;
  if(Number.isFinite(u.x)&&context.createStereoPanner){
   bus=context.createStereoPanner();bus.pan.value=Math.max(-.48,Math.min(.48,(u.x-960)/1850));bus.connect(volume)
  }
  function attach(s,vol,duration,delay){
   const at=now+delay,v=context.createGain();vol*=density;voices++;
   v.gain.setValueAtTime(0,at);v.gain.linearRampToValueAtTime(vol,at+.003);
   v.gain.setValueAtTime(vol,at+duration*.54);v.gain.linearRampToValueAtTime(0,at+duration-.002);
   s.connect(v);v.connect(bus);playing.add(s);s.onended=()=>{playing.delete(s);s.disconnect();v.disconnect();if(!--voices&&bus!==volume)bus.disconnect()};
   return at
  }
  function sample(start,dur,level,pitch=1,delay=0){
   if(!foley||playing.size>=limit)return;
   const s=context.createBufferSource();s.buffer=foley;s.playbackRate.value=pitch;
   s.start(attach(s,level,dur/pitch,delay),start,dur)
  }
  // A short pitch envelope supplies the bowstring and the low body of the paw.
  function bend(hz,end,dt,level,delay=0){
   if(playing.size>=limit)return;
   const s=context.createOscillator(),t=attach(s,level,dt,delay);
   s.frequency.setValueAtTime(hz,t);s.frequency.exponentialRampToValueAtTime(end,t+dt*.84);
   s.start(t);s.stop(t+dt)
  }
  switch(name){
   // Companion gestures. Reuse the same fabric and wood as the original toys.
   case 'sloth': // a woolly yawn
    sample(13.204,.676,2.6,.84*rate);bend(237*rate,136,.293,.023,.027);break;
   case 'hamster': // two seeds drop into the cup
    sample(11.98,.168,.73,1.32*rate);sample(12.206,.155,.58,1.05*rate,.081);
    bend(272,493,.066,.022,.078);break;
   case 'penguin': // spring latch, followed by the soft opening of the canopy
    sample(.365,.226,.82,1.27*rate);sample(4.973,.194,5.3,.77,.037);
    bend(153,295,.116,.027,.018);break;
   case 'dog':
    bend(172*rate,574,.126,.027);sample(12.206,.155,.81,.94,.097);break;
   case 'spider':
    sample(1.54,.344,.49,1.61*rate);bend(417*rate,237,.104,.024);
    sample(11.98,.139,.52,1.44,.056);break;
   case 'rooster': // two alarm hammers, then a brief rising call
    sample(12.206,.151,.73,1.16);sample(11.98,.14,.68,1.26,.113);
    bend(376,647,.173,.027,.067);sample(7.87,.357,1.12,1.39,.179);break;
   case 'hippo':
    sample(8.98,.348,.63,.98*rate);bend(282,75,.141,.048);
    sample(10.979,.16,.24,.82*rate,.109);break;
   case 'fox':
    sample(4.966,.215,8.2,.91*rate);sample(6.973,.219,5.5,.65,.053);
    bend(434*rate,239,.126,.022,.033);break;
   case 'otter': // alternating mallets; the second thump answers the first
    sample(5.987,.234,.71,1.39*rate);bend(169,94,.092,.042);
    sample(3.995,.261,.65,1.13*rate,.117);bend(126,69,.146,.036,.118);break;
   case 'bat':
    sample(4.976,.185,4.5,1.05*rate);sample(6.972,.189,3.9,1.48,.089);
    bend(984*rate,568,.072,.018,.031);bend(823*rate,485,.062,.012,.156);break;
   case 'deer':
    sample(.74,.24,.67,1.02*rate);sample(7.87,.376,1.52,.78*rate,.016);
    sample(13.199,.612,2.43,1.25,.068);break;
   case 'seal':
    sample(10.98,.178,.21,1.26*rate);bend(269*rate,578*rate,.078,.019);
    bend(184*rate,364,.084,.012,.081);sample(4.973,.196,3.7,.89,.032);break;
   case 'circle': // closure catches the last stitch, then the ring opens
    sample(1.54,.365,.62,.97);sample(7.87,.379,1.84,1.09,.079);
    bend(263,439,.159,.035,.032);sample(11.98,.122,.67,1.36,.203);break;
   case 'relay':{
    const pitch=threadRate*rate;
    sample(11.98,.159,.81,1.02*pitch,.012);sample(12.206,.153,.58,1.22*pitch,.081);
    bend(314*pitch,547*pitch,.088,.026,.047);
    if(threadLevel===2)sample(7.87,.35,1.2,1.36,.127);
    break
   }
   case 'reel':
    sample(1.54,.36,.86,1.41);bend(143,512,.217,.042);
    sample(12.206,.155,.71,1.28,.09);sample(11.98,.17,.62,1.61,.146);
    sample(8.98,.339,.83,1.13,.198);lastThread=-2;threadLevel=0;break;
   case 'shield':
    sample(.74,.245,.83,.72);sample(12.206,.155,.67,.77,.032);
    bend(197,116,.133,.029);break;
   case 'mark':
    sample(11.98,.153,1.16,1.32);bend(513,729,.072,.04,.018);break;
   case 'tide':
    sample(13.2,.752,4,.68);sample(6.966,.206,6.9,.47,.224);
    bend(181,108,.336,.024);bend(106,173,.294,.018,.278);break;
   case 'rescue':
    sample(1.54,.322,.65,1.35);sample(7.87,.379,1.79,.94,.092);
    sample(13.2,.623,3.2,1.14,.147);bend(293,558,.171,.034,.064);break;
   case 'cast':
    sample(5.987,.298,.91,.81);bend(137,285,.349,.051);
    sample(12.206,.153,.82,.83,.219);break;
   case 'surge':
    sample(8.98,.413,.82,.92);bend(183,59,.235,.073);
    sample(4.964,.192,6,.61,.092);break;
   case 'sleep':
    if(FW.kit[u.kind]){sample(1.54,.368,.67,.77);bend(349,137,.301,.041)}
    else sample(4.959,.214,4.8,.61*rate);
    break;
   case 'bag':
    sample(4.966,.211,7,.74);sample(5.987,.243,.73,1.09,.059);bend(311,116,.175,.045);break;
   case 'pop':
    sample(10.975,.185,.38,1.31*rate);sample(.365,.224,.78,1.47,.078);
    bend(156,418,.065,.036);bend(223,542,.052,.024,.069);break;
   case 'strip':
    sample(12.206,.151,.79,.82);sample(11.98,.17,.68,1.16,.081);
    sample(6.97,.19,4.68,1.21,.051);bend(536,217,.084,.026,.047);break;
   case 'tie':sample(1.54,.34,.8,1.25);bend(340,690,.13,.049);break;
   case 'knot':
    sample(7.87,.38,1.08,1.15*threadRate);sample(11.98,.17,.74,1.11*threadRate,.079);
    if(threadLevel===2)sample(12.206,.15,.52,1.54,.141);
    break;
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
   case 'snag':
    sample(1.54,.351,.55,1.21*rate*threadRate);sample(11.98,.17,.64,.89*threadRate,.056);
    bend(271*threadRate,124*threadRate,.157,.035);
    if(threadLevel)sample(12.206,.15,.41,1.21*threadRate,.111);
    break;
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
  if(!voices&&bus!==volume)bus.disconnect()
 }
 return {music,wake,play}
})();
