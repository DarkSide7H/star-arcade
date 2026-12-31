// One clock per plush. The den, album and arena share the rig and attachment data.
const Life=(()=>{
 'use strict';
 const {sin,cos,PI,min,max,abs,exp}=Math,tau=2*PI;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const calm=setting=>!!setting||reduce.matches;
 const image=(path)=>{
  const a=new Image();a.decoding='async';a.src=path+'.webp';return a
 };
 function load(k,item){
  if(item)Wardrobe.ready(item);
  const file=Wardrobe.base(k,item)+'-life';
  const r={k,item,cols:Motion.hero(k)?6:4,body:image(file)};
  if(item&&Motion.hero(k))r.hands=image(file+'-paws');
  if(k==='kitty'&&item==='hat'){
   r.tip=image('kitty-tip');r.reach=image('kitty-tip-paws')
  }
  return r
 }
 function tile(c,a,cols,f,x,y,size){
  const n=a.naturalWidth/cols;
  c.drawImage(a,(f%cols)*n,Math.floor(f/cols)*n,n,n,x,y,size,size)
 }
 function paint(c,r,m,x,y,size,field=false){
  const {k,item}=r;
  const reach=r.tip?.naturalWidth&&m.f>=10&&m.f<=13;
  const f=reach?m.f-10:m.f,cols=reach?4:r.cols;
  if(field&&(k==='puff'||k==='wing'))y+=size*(k==='puff'?5:8)/256;
  if(field&&r.mini&&!reach){
   const {sheet,w,margin}=r.mini;
   const pad=size*margin/(w-2*margin);
   c.drawImage(sheet,(f%cols)*w,Math.floor(f/cols)*w,w,w,x-pad,y-pad,size+2*pad,size+2*pad)
  }else tile(c,reach?r.tip:r.body,cols,f,x,y,size);
  if(item){
   const swing=reach&&f===2?-.5:m.swing;
   Wardrobe.paint(c,k,item,x,y,size,12+(reach?f+24:f),swing);
   const hands=reach?r.reach:r.hands;
   if(hands?.naturalWidth)tile(c,hands,cols,f,x,y,size)
  }
 }
 function transform(c,m,s){
  c.translate(s*m.step,-s*m.rise);
  c.rotate(m.tilt);c.scale(1+m.squeeze*.55,1-m.squeeze)
 }
 // A small reflected pool of lamplight and two stitched hearts for a pat.
 // Both are tied to the actor's clock, never to the simulation.
 function affection(c,m,s){
  if(m.slot!=='touch'&&m.slot!=='lamp')return;
  const f=(m.age-m.start)/(m.end-m.start);
  if(m.slot==='lamp'){
   c.globalCompositeOperation='source-atop';
   c.globalAlpha=.44*sin(f*PI);
   const light=c.createRadialGradient(-.41*s,-.52*s,0,-.41*s,-.52*s,.75*s);
   light.addColorStop(0,'#ffdc6c');light.addColorStop(1,'#ffb65900');
   c.fillStyle=light;c.fillRect(-s,-1.5*s,2*s,2*s);return
  }
  for(let i=0;i<2;i++){
   const p=(f-.13-i*.16)*1.47;
   if(p<=0||p>=1)continue;
   const side=m.d[7]*(i?-1:1),r=s*(i?.040:.058)*min(1,p*6);
   c.save();c.translate(side*s*(.37+p*.09),-s*(.56+.32*p));
   c.scale(r,r);c.rotate(side*.28);
   c.globalAlpha=min(1,(1-p)*3.6);
   const g=c.createLinearGradient(0,-1,0,1);
   g.addColorStop(0,'#ffb8c1');g.addColorStop(.45,'#ff7194');g.addColorStop(1,'#cf376e');
   c.beginPath();c.moveTo(0,.9);
   c.bezierCurveTo(-2,-.36,-.73,-1.4,0,-.54);
   c.bezierCurveTo(.73,-1.4,2,-.36,0,.9);
   c.fillStyle=g;c.fill();c.strokeStyle='#fff6df';c.lineWidth=.096;c.stroke();
   c.scale(.78,.78);c.setLineDash([.11,.092]);c.lineWidth=.05;c.stroke();
   c.restore()
  }
 }
 // Static card stays visible until the full sheet is available. No loops
 // survive a character change or a hidden dialog.
 function mount(host,k,item,mode,quiet){
  if(calm(quiet))return;
  const room=host.closest('.den')?.querySelector('.den-overlay');
  const r=load(k,item),m=Motion.create(k,Math.floor(performance.now()*919));
  const canvas=document.createElement('canvas'),s=mode==='den'?640:320;
  canvas.width=s*1.4;canvas.height=s*1.6;
  canvas.className='life-canvas';canvas.setAttribute('aria-hidden','true');
  const c=canvas.getContext('2d');
  let last=0,ticket=0,disposed=false,ready=false,pending='';
  const end=mode==='win'||mode==='lose'?mode:'';
  function run(now){
   if(disposed||!host.isConnected)return;
   ticket=requestAnimationFrame(run);
   if(document.hidden||(room&&!room.hidden)){
    last=0;return
   }
   if(last&&now-last<30)return;
   const delta=last?min(.08,(now-last)/1000):0;
   last=now;
   Motion.advance(m,delta,end);
   c.clearRect(0,0,canvas.width,canvas.height);
   c.save();c.translate(s*.7,s*1.39);transform(c,m,s);
   paint(c,r,m,-.5*s,-.94*s,s);
   if(mode==='den')affection(c,m,s);
   c.restore()
  }
  function act(verb){
   if(!ready)pending=verb;
   else Motion.act(m,verb)
  }
  Promise.all([r.body.decode(),r.hands?.decode(),r.tip?.decode(),r.reach?.decode(),Wardrobe.ready(item)]).then(()=>{
   if(disposed||!host.isConnected)return;
   ready=true;
   host.append(canvas);
   if(pending)Motion.act(m,pending);
   else if(mode==='book')Motion.act(m,'show');
   run(performance.now());host.classList.add('is-live')
  }).catch(()=>{host.classList.remove('is-live')});
  return {act,stop(){
   disposed=true;cancelAnimationFrame(ticket);
   host.classList.remove('is-live');canvas.remove()
  }}
 }
 // Battle sprites use a reduced, pre-lit copy. Pad each cell before
 // lighting so a raised ear cannot pick up its neighbour's shadow.
 function mini(r){
  const n=Motion.hero(r.k)?200:168,margin=9,w=n+2*margin;
  const sheet=document.createElement('canvas'),a=document.createElement('canvas');
  a.width=sheet.width=r.cols*w;a.height=sheet.height=(r.cols===6?4:3)*w;
  const b=a.getContext('2d');
  b.imageSmoothingQuality='medium';
  for(let f=0;f<(r.cols===6?24:12);f++)
   tile(b,r.body,r.cols,f,(f%r.cols)*w+margin,Math.floor(f/r.cols)*w+margin,n);
  const c=sheet.getContext('2d'),ally=!!FW.kit[r.k];
  c.shadowColor=ally?'#fff5dbed':'#e6cdffed';c.shadowBlur=2.3;c.shadowOffsetY=-2;
  c.drawImage(a,0,0);
  c.shadowColor='#39194198';c.shadowBlur=5;c.shadowOffsetY=3;
  c.filter=ally?'saturate(123%) contrast(110%) brightness(103%)':'saturate(122%) contrast(113%) brightness(98%)';
  c.drawImage(a,0,0);
  r.mini={sheet,w,margin};r.body=null;a.width=a.height=0
 }
 // Spread simultaneous arrivals over different presentation frames. Until
 // the reduced sheet is ready, display the already resident battle poses.
 const queue=[];
 let pending=false;
 function schedule(){
  if(pending||!queue.length)return;
  pending=true;
  requestAnimationFrame(()=>{
   const next=()=>{
    pending=false;
    const r=queue.shift();
    if(r&&fleet[r.k]===r){
     mini(r);r.ready=true
    }
    schedule()
   };
   if(window.requestIdleCallback)requestIdleCallback(next,{timeout:160});
   else setTimeout(next,0)
  })
 }
 let fleet={},people=new WeakMap(),serial=0;
 function clear(){
  fleet={};people=new WeakMap();serial=0
 }
 function member(u,item,t){
  let m=people.get(u);
  if(m)return m;
  const k=u.kind;
  let r=fleet[k];
  if(!r){
   fleet[k]=r=load(k,item);
   r.body.decode().then(()=>{
    if(fleet[k]!==r)return;
    queue.push(r);schedule()
   }).catch(()=>{r.ready=false})
  }
  m=Motion.create(k,Math.round(3751*u.x+7351*u.y+9973*++serial));
  m.rig=r;m.last=t;m.focus=false;
  people.set(u,m);
  return m
 }
 function react(event,u,source){
  // React only to events actually emitted by this match, even on fast-forward.
  const m=people.get(u);
  if(event==='snag'&&m){
   m.stumble=.54;
   const cat=people.get(source);
   if(cat)cat.proud=.8
  }else if(event==='restitch'&&m)m.proud=.9;
  else if(event==='pay'&&m)m.proud=.62;
  else if(event==='rescue'&&m)m.proud=.97
 }
 function field(u,g,t,ready,focus){
  const m=member(u,g.wear?.[u.kind],t),k=u.kind,d=m.d;
  const ally=!!FW.kit[k],hit=u.hurt||0,attack=u.fire||0;
  const dt=min(.12,t-m.last);
  m.last=t;
  if(!g.active){
   const win=(g.phase==='won')===(ally!==g.reverse);
   Motion.advance(m,dt,win?'win':'lose');
   if(!m.rig.ready)m.legacy=win?6:8;
   return m
  }
  m.age+=dt;
  Motion.reset(m);
  const phase=m.age*d[2]*tau+m.phase;
  const near=ally&&g.phase==='live'&&g.foes.some(f=>!f.hidden&&abs(f.x-u.x)<300&&abs(f.y-u.y)<161);
  if(!m.focus&&u===focus&&!near)Motion.act(m,'touch');
  m.focus=u===focus;
  if(m.stumble>0)m.stumble=max(0,m.stumble-dt);
  if(m.proud>0)m.proud=max(0,m.proud-dt);
  if(u.captive||u.net){
   m.legacy=9;m.squeeze=.035;m.tilt=-.035
  }else if(m.stumble>0&&!(u.cutting||u.wind||u.major)){
   const p=1-m.stumble/.54;
   m.f=p<.48?11:10;
   m.tilt=-.34*sin(p*PI*1.25);m.squeeze=.115*sin(PI*p);
   m.step=-.074*sin(p*PI);m.rise=.061*max(0,sin(p*PI*1.66));
  }else if(u.slow>0){
   m.legacy=9;m.squeeze=.035;m.tilt=-.035
  }else if(hit>.5){
   m.legacy=8;m.step=(ally?-.059:.062)*hit;m.squeeze=.085*hit;m.pulse=-hit;
  }else if(u.cutting>0||u.wind>0){
   m.legacy=5+Math.floor(t*5)%3;m.squeeze=sin(t*16)*.035;m.pulse=sin(t*9)
  }else if(attack>.02){
   // The contact pose starts on the simulation tick, followed by recovery.
   const p=1-attack;
   m.legacy=p<.34?6:p<.70?7:5;
   m.step=(ally?(k==='bear'?.086:k==='bunny'?-.056:.021):-.065)*attack;
   m.rise=(k==='bear'?.031:.067)*sin(PI*p);
   m.squeeze=-.052*sin(tau*p);m.pulse=sin(tau*p);
   m.end=0;m.nextShow=m.age+1.6
  }else if(ready){
   m.legacy=4;m.squeeze=.065*(1-u.timer/.15);m.step=-.024
  }else{
   if(m.proud>0&&m.slot!=='win'){
    Motion.act(m,'win');m.proud=0
   }
   if(near&&m.nextShow<m.age+1)m.nextShow=m.age+1.1;
   if(near&&m.slot==='show')m.end=0;
   Motion.idle(m,m.age);
   if(!ally){
    // Shuffle, hop, glide or trundle, at the unit's own cadence.
    const float=k==='balloon'||k==='whale'||k==='luna';
    const step=.5-.5*cos(phase);
    m.rise=d[3]*(float?step:step**.8);
    m.tilt+=d[4]*sin(phase*.5);
    if(!float)m.squeeze+=d[3]*.29*cos(phase);
    if(!m.slot)m.legacy=Math.floor((phase/tau%1)*3)
   }else if(near&&!m.slot&&sin(m.age*3.15+m.phase)>.31)m.f=3;
   if(hit)m.step+=hit*(ally?-.035:.035)
  }
  if(!m.rig.ready&&m.legacy<0)m.legacy=m.slot==='blink'?3:0;
  Motion.cloth(m,dt);
  return m
 }
 return {mount,clear,field,transform,paint,react,calm,reduce}
})();
