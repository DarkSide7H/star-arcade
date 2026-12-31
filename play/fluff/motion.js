// Animation time is cosmetic. It never writes to the simulation or consumes its RNG.
const Motion=(()=>{
 'use strict';
 const {sin,PI,max,min,exp}=Math;
 const tau=2*PI;
 // Breath in seconds, eye contact interval, steps/s, clearance, lean,
 // gesture duration, sequence of sculpted poses, hand bias. Track symbols
 // are base 36 (A=10, B=11, ..., N=23). Repeated symbols hold a pose.
 // The common rigs use 5/6/7 to prepare, perform and settle their own trick.
 const cast={
  bear:   [3.5,4.1,1.31,.032,.055,1.72,'166778878897610', 1],
  kitty:  [2.6,3.1,1.93,.066,.077,1.47,'21677897897610',-1],
  bunny:  [1.9,2.8,2.32,.092,.046,1.18,'025665767510',1],
  chick:  [1.6,2.4,3.16,.087,.093,1.05,'355671567630',-1],
  sheep:  [3.2,3.8,1.59,.022,.050,1.75,'1556667776540',-1],
  elephant:[3.7,3.3,1.45,.024,.037,1.63,'25566777666530',1],
  raccoon:[2.1,2.8,2.51,.044,.067,1.22,'35567765776510',1],
  hedgehog:[2.5,3.1,2.04,.034,.079,1.36,'25566677767540',-1],
  sloth:  [4.8,5.7,.88,.012,.061,2.70,'15556666777776540',-1],
  hamster:[1.7,2.3,3.14,.056,.094,1.20,'15676567677540',1],
  penguin:[2.4,3.1,2.18,.054,.114,1.46,'35566657776510',1],
  dog:    [2.0,2.7,2.7,.072,.078,1.18,'1566756776530',-1],
  spider: [1.8,3.4,2.83,.041,.058,1.44,'355667657767510',1],
  rooster:[2.6,3.8,2.4,.071,.041,1.35,'12555667777650',-1],
  hippo:  [4.1,4.2,1.25,.026,.036,1.87,'15566677776540',1],
  fox:    [2.4,3.2,2.42,.046,.062,1.54,'25556776776530',-1],
  otter:  [2.3,3.1,2.77,.062,.049,1.42,'156757656757650',1],
  bat:    [2.2,3.5,2.64,.087,.075,1.57,'32556677566530',-1],
  deer:   [3.1,3.7,1.92,.042,.063,1.70,'32556677766520',1],
  seal:   [3.3,3.6,1.75,.071,.098,1.61,'15567657776530',-1],
  puff:   [4.2,4.8,1.24,.021,.095,2.1,'15556667776540',-1],
  wing:   [1.5,2.3,2.21,.204,.071,1.07,'2567677676510',1],
  tank:   [3.7,4.3,1.34,.031,.046,1.85,'23555667776510',-1],
  snip:   [2.1,2.9,2.55,.043,.063,1.13,'1556765767530',1],
  thief:  [1.95,2.4,2.88,.049,.100,1.26,'325567765677650',-1],
  boss:   [4.6,5.1,1.11,.037,.031,2.00,'125556667777650',1],
  dig:    [2.1,3.3,2.4,.052,.081,1.3,'25566777567510',-1],
  balloon:[3.6,3.1,.91,.133,.090,1.86,'35566677765520',1],
  magnet: [2.7,3.2,1.8,.039,.053,1.47,'15556676777520',-1],
  weaver: [2.3,3.0,2.25,.031,.066,1.56,'255667756677510',1],
  split:  [1.75,2.6,2.9,.088,.104,1.17,'3566567767560',-1],
  drum:   [2.2,2.9,2.63,.084,.055,1.29,'15675765576750',1],
  porter: [3.5,4.0,1.48,.032,.074,1.9,'1555667777676510',-1],
  mirror: [3.3,3.7,1.67,.047,.041,1.59,'35566777665210',1],
  tailor: [3.7,4.4,1.51,.027,.038,1.81,'125556675677650',-1],
  whale:  [4.4,4.7,.84,.071,.042,2.25,'1555566677776510',1],
  rook:   [2.9,3.5,2.41,.012,.025,1.44,'155667656777530',-1],
  luna:   [4.9,5.1,.79,.054,.034,2.31,'3555566677766540',1]
 };
 const hero=k=>k==='bear'||k==='kitty';
 // Alternative performances use independently posed hands, ears, tail and lids.
 const acts={
  bear:{other:'12AABBBCCDCBA450',touch:'1LLMMNNNMML4510',win:'1EEFGGHHGFE10',lose:'1IIJJKKKKJJI',blink:'454'},
  kitty:{other:'13AABBCCDCBCDA310',touch:'2LMMNNMNNML5410',win:'1EFGGHFEFGH10',lose:'2IIJJJKKKJI',blink:'4554'},
  common:{touch:'1BB4BBB410',win:'189989810',lose:'1AAAAAA4',blink:'4'}
 };
 function rng(m){
  m.seed=(Math.imul(1664525,m.seed)+1013904223)>>>0;
  return m.seed/4294967296
 }
 function create(k,seed){
  const m={k,d:cast[k],set:acts[k]||acts.common,seed,age:0,beat:0,f:0,slot:'',end:0,
   follow:0,speed:0,prev:0,finish:''};
  m.phase=rng(m)*tau;
  m.nextBlink=.8+rng(m)*m.d[1];
  m.nextShow=.55+rng(m)*2.7;
  m.nextLook=.4+rng(m)*1.4;
  return m
 }
 function start(m,verb,at){
  const k=m.k,seq=m.set,d=m.d;
  let track=seq[verb]||d[6],length=d[5];
  if(verb==='show'){
   if(seq.other&&m.beat++%2)track=seq.other
  }else if(verb==='other'){track=seq.other||d[6]}
  else if(verb==='touch'){length=k==='bear'?1.48:k==='kitty'?1.21:.86}
  else if(verb==='win'){length=1.05}
  else if(verb==='lose'){length=1.27}
  else if(verb==='blink'){length=k==='sloth'?.32:hero(k)?.19:.136}
  else if(verb==='left'||verb==='right'){
   track=verb==='left'?'12222210':'13333310';length=.48+.34*rng(m)
  }else if(verb==='lamp'){
   track=k==='bear'?'2221AABBBCCDDCBA45540':k==='kitty'?'222LLMMNNMM455410':'222B444BB10';length=2.55
  }else if(verb==='mobile'){
   track=k==='kitty'?'333322333AABBCCDDCBA30':'3333222333'+d[6];length=2.3
  }else if(verb==='plant'){track='333411'+d[6];length+=.58}
  else if(verb==='hat'){
   track=k==='kitty'?'333AABBBCCDDCBCDA31':k==='bear'?'3AABBBCCDCBA45540':'33B'+d[6];length+=.35
  }else if(verb==='scarf'||verb==='bow'){
   track=(verb==='bow'?'2221':'331')+(k==='bear'&&verb==='scarf'?d[6]:seq.win);length+=.06
  }
  if(verb==='show')length*=.91+rng(m)*.18;
  m.slot=verb;m.start=at;m.end=at+length;m.track=track;
  if(verb==='blink')m.nextBlink=m.end+(.48+rng(m)*.98)*d[1];
  else if(verb==='left'||verb==='right')m.nextLook=m.end+1.8+rng(m)*3.4;
  else{
   m.nextShow=m.end+2.35+rng(m)*3.9;
   m.nextBlink=m.end+.58+rng(m)*1.68;
   m.nextLook=m.end+.8+rng(m)*1.76
  }
 }
 function reset(m){
  m.rise=m.step=m.tilt=m.squeeze=m.pulse=0;
  m.f=0;m.legacy=-1
 }
 function idle(m,at){
  const d=m.d,breath=sin(at*tau/d[0]+m.phase);
  if(at>=m.end){
   m.slot='';
   if(at>=m.nextShow)start(m,'show',at);
   else if(at>=m.nextBlink)start(m,'blink',at);
   else if(at>=m.nextLook)start(m,rng(m)<.5?'left':'right',at)
  }
  // Keep the hips planted. The held frames are real changes of the rig;
  // the small root offsets below transfer the weight to the planted foot.
  m.squeeze=-.011*breath;
  m.tilt=d[4]*.16*sin(at*tau/d[0]+m.phase+.7);
  if(!m.slot){m.f=breath>.17?1:0;return}
  const p=(at-m.start)/(m.end-m.start);
  const i=min(m.track.length-1,Math.floor(p*m.track.length));
  m.f=parseInt(m.track[i],36);
  if(m.slot==='blink')return;
  const arc=sin(p*PI),wave=sin(p*tau);
  if(m.slot==='touch'){
   m.tilt+=d[7]*.112*wave*arc;m.squeeze+=.039*arc;
  }else if(m.slot==='lose')m.squeeze+=.046*arc;
  else if(['win','bow','scarf'].includes(m.slot)){
   const v=max(0,(p-.14)/.86);
   m.rise=min(.085,d[3]*1.34)*max(0,sin(v*PI*1.28));
   m.squeeze+=.05*exp(-(((p-.13)/.08)**2))+.047*exp(-(((p-.82)/.065)**2));
   m.tilt+=d[4]*wave
  }else{
   m.tilt+=d[7]*d[4]*.49*wave*arc;
   m.pulse=sin(p*tau*1.4)*arc
  }
 }
 // Damped spring at a free end. The knot/collar remain tied to the rig.
 function cloth(m,dt){
  const drive=m.tilt*1.65+m.rise*2.9-m.squeeze*2.2+m.pulse*.31;
  const impulse=min(.86,max(-.86,(drive-m.prev)*3.1));
  m.prev=drive;m.speed+=impulse*17;
  let left=min(.1,dt);
  while(left>0){
   const h=min(1/90,left);
   m.speed-=h*(240*m.follow+12*m.speed);
   m.follow+=h*m.speed;left-=h
  }
  m.swing=max(-1,min(1,m.follow+m.pulse*.46))
 }
 function advance(m,dt,end=''){
  m.age+=dt;reset(m);
  if(end&&m.finish!==end){
   m.finish=end;start(m,end,m.age)
  }
  if(end&&m.age>=m.end){
   const elapsed=m.age-m.end;
   if(end==='lose')m.f=hero(m.k)?(elapsed%4<2.5?19:20):10;
   else if(elapsed>1.25)start(m,end,m.age);
   m.squeeze=.011*sin(elapsed*3.5)
  }else idle(m,m.age);
  cloth(m,dt);
  return m
 }
 function act(m,key){
  start(m,key,m.age);
  m.speed=key==='hat'?-11:key==='bow'?10:7
 }
 return {cast,hero,create,act,advance,reset,idle,cloth,start}
})();
