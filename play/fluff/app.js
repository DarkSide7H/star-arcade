(()=>{
 'use strict';
 const rig=document.querySelector('#rig'),canvas=document.querySelector('#arena');
 const key='fluffwatch.v1';
 const save={open:1,stars:[0,0,0,0,0],endless:0,wins:0,mute:false,quiet:matchMedia('(prefers-reduced-motion: reduce)').matches};
 function valid(d){
  const n=v=>Number.isSafeInteger(v)&&v>=0;
  return d&&n(d.open)&&d.open>=1&&d.open<=5&&Array.isArray(d.stars)&&d.stars.length===5&&d.stars.every(v=>n(v)&&v<=3)
   &&n(d.endless)&&n(d.wins)&&typeof d.mute==='boolean'&&typeof d.quiet==='boolean'
 }
 let canSave=true;
 function read(){
  const raw=localStorage.getItem(key);
  if(raw===null)return null;
  const data=JSON.parse(raw);if(!valid(data))throw new Error('Invalid save');
  return data
 }
 try{const s=read();if(s)for(const k of Object.keys(save))save[k]=s[k]}catch{canSave=false}
 function store(){
  if(!canSave)return;
  try{
   const s=read();
   if(s){save.stars=save.stars.map((v,i)=>Math.max(v,s.stars[i]));
    for(const k of ['open','endless','wins'])save[k]=Math.max(s[k],save[k])}
   if(valid(save))localStorage.setItem(key,JSON.stringify(save))
  }catch{canSave=false}
 }
 let g=null,speed=1,kind=null,focus=null,cursor=null,drag=null,paused=false,ending=0,last=0,acc=0;
 let blockedClick=0,playing=false;
 function running(){return g&&g.active&&!paused}
 function cancel(){kind=cursor=focus=drag=null}
 function sync(){if(g)UI.update(g,kind,focus,speed)}
 function feedback(msg){
  if(!msg)return;
  if(kind||focus)cancel();
  UI.note(msg,2.2);sync()
 }
 function signal(event,u){
  Stage.event(event,event==='supply'&&g.mode==='mini'?{amount:12}:u);
  Sound.play(event==='fire'&&u.kind==='bear'?'bear':event);
  if(event==='clear'){
   cancel();
   if(g.mode==='endless'&&g.index>save.endless){save.endless=g.index;store()}
   UI.note(g.phase==='live'?'第 '+(g.index+1)+' 波来了，及时补防！':
    (g.mode==='story'?'守住了！奖励 30 星，':'守住了！')+'调整队形后点「迎战」',3)
  }else if(event==='leak'&&g.hearts>0)UI.note('梦团钻进了被窝，守住左边的枕头！');
  else if(event==='won'||event==='lost'){
   cancel();
   if(event==='won'){
    save.wins++;
    if(g.mode==='story'){
     save.open=Math.max(save.open,Math.min(5,g.stage+2));
     save.stars[g.stage]=Math.max(save.stars[g.stage],g.hearts)
    }
   }
   store();ending=.84
  }
 }
 function play(mode,stage){
  if(mode==='story'&&stage>=save.open)return;
  cancel();paused=false;playing=true;ending=0;speed=1;acc=0;last=0;
  g=new FW.Run(mode,stage,signal);
  Stage.reset();UI.game();sync();Stage.draw(g,0,null,null,null,save.quiet);
  Sound.music(true,save.mute);Sound.play('select');
  if(!canSave)UI.note('本机存档不可写，本局可继续游玩，原存档会保留',5)
 }
 function pause(){
  if(!running())return;
  paused=true;drag=cursor=null;Sound.music(false,save.mute);UI.pause()
 }
 function resume(){
  if(!paused)return;
  paused=false;last=0;UI.resume();Sound.music(true,save.mute)
 }
 function home(){cancel();playing=paused=false;ending=0;g=null;Sound.music(false,save.mute);UI.home()}
 function card(k){
  if(!running()||!g.options.includes(k))return;
  const old=kind;cancel();UI.note('',0);
  const gap=FW.kit[k].cost-g.energy;
  if(gap>0){feedback('再攒 '+gap+' 星就能请到'+FW.kit[k].title);return}
  if(old!==k)kind=k;
  Sound.play('select');sync()
 }
 function launch(){
  if(!running())return;
  cancel();UI.note('',0);
  feedback(g.phase==='plan'?g.start():g.rain());sync()
 }
 function scrap(){
  if(!running()||!focus)return;
  const u=focus;cancel();const err=g.scrap(u);
  if(err)feedback(err);else{Stage.event('refund',u);Sound.play('select')}
  sync()
 }
 function faster(){
  if(!running())return;
  speed=speed%3+1;Sound.play('select');sync()
 }
 UI.init({home,play,card,pause,resume,launch,scrap,cancel,speed:faster,
  retry:()=>{if(g)play(g.mode,g.stage)},
  mute:()=>{save.mute=!save.mute;store();Sound.music(!!running(),save.mute);if(!save.mute){Sound.wake();Sound.play('select')}},
  quiet:()=>{save.quiet=!save.quiet;store()}
 },save);
 function spot(e){
  const r=canvas.getBoundingClientRect();
  return rig.classList.contains('rotate')?
   {x:1920*(e.clientY-r.top)/r.height,y:1080*(r.right-e.clientX)/r.width}:
   {x:1920*(e.clientX-r.left)/r.width,y:1080*(e.clientY-r.top)/r.height}
 }
 function target(p){
  const list=g.units.concat(g.foes).sort((a,b)=>b.y-a.y);
  return list.find(u=>{
   const w=Stage.sizes[u.kind];
   return Math.hypot((p.x-u.x)/(.39*w),(p.y-u.y+w*.31)/(.47*w))<=1
  })
 }
 function place(p,choose){
  if(!running())return;
  const hit=target(p),slot=choose||kind;
  if(slot&&hit&&FW.kit[hit.kind]&&g.check(slot,p.x,p.y).includes('挤在')){cancel();focus=hit;sync();return}
  if(!slot&&hit){
   focus=focus===hit?null:hit;Sound.play('select');sync();return
  }
  if(!slot&&!hit&&focus){cancel();sync();return}
  const selected=slot||(!g.units.length&&g.options.includes('bunny')?'bunny':null);
  if(!selected){
   if(!(g.mode==='puzzle'&&g.phase==='live'))feedback('先选下方的伙伴，再点床铺空位。也可以直接拖放。');
   return
  }
  const err=g.build(selected,Math.round(p.x),Math.round(p.y));
  cancel();
  if(err)feedback(err);
  else if(selected==='kitty'&&!g.cords.some(e=>e[0]===g.units.at(-1)))UI.note('让一个伙伴靠近薄荷喵，就能一起牵线。');
  else if(g.phase==='plan'&&g.units.length===1&&g.stage===0&&g.mode==='story'){
   UI.note(selected==='chick'?'再放一只棉花兔来守夜。':'把布丁啾放在兔子身后，再点右下角「迎战」。',7)
  }
  sync()
 }
 function move(e){
  if(!running())return;
  const p=spot(e);
  if(!drag){if(e.pointerType==='mouse'&&kind)cursor=e.target===canvas?p:null;return}
  if(e.pointerId!==drag.id)return;
  if(Math.hypot(e.clientX-drag.clientX,e.clientY-drag.clientY)>8)drag.moved=true;
  if(drag.k&&!drag.moved)return;
  if(drag.k){focus=null;kind=drag.k}
  if(kind)cursor=p;
 }
 function down(e){
  if(!running()||drag||!e.isPrimary||e.button!==0)return;
  const b=e.target.closest('button[data-kind]');
  if(!b&&e.target!==canvas||b?.disabled)return;
  const el=b||canvas;
  drag={k:b?.dataset.kind,id:e.pointerId,clientX:e.clientX,clientY:e.clientY,moved:false};
  if(el.setPointerCapture)el.setPointerCapture(e.pointerId);
  if(!b&&kind)cursor=spot(e)
 }
 function up(e){
  if(!drag||drag.id!==e.pointerId)return;
  const d=drag;drag=cursor=null;
  if(!running()||d.k&&!d.moved)return;
  const p=spot(e);
  if(d.k)blockedClick=performance.now()+330;
  if(p.x<0||p.x>1920||p.y<140||p.y>865){cancel();return}
  place(p,d.k)
 }
 rig.addEventListener('click',e=>{
  if(performance.now()<blockedClick&&e.target.closest('[data-kind]')){blockedClick=0;e.preventDefault();e.stopImmediatePropagation()}
 },true);
 rig.addEventListener('pointerdown',down);
 rig.addEventListener('pointermove',move);
 rig.addEventListener('pointerup',up);
 rig.addEventListener('pointercancel',e=>{if(drag&&drag.id===e.pointerId)cancel()});
 rig.addEventListener('lostpointercapture',e=>{if(drag&&drag.id===e.pointerId)cancel()});
 addEventListener('resize',()=>{cursor=drag=null});
 addEventListener('blur',pause);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();Sound.music(false,save.mute)}});
 addEventListener('pagehide',()=>Sound.music(false,save.mute));
 addEventListener('keydown',e=>{
  if(e.repeat||e.metaKey||e.altKey||e.ctrlKey)return;
  if(e.key==='Escape'){
   if(paused)resume();else if(kind||focus)cancel();else if(running())pause();
   else document.querySelector('#modal:not([hidden]) .close:not([hidden])')?.click();
   return
  }
  if(!running())return;
  if(e.key===' '){e.preventDefault();launch()}
  if(e.key.toLowerCase()==='p')pause();
  if(e.key.toLowerCase()==='f')faster();
  if(g.options[+e.key-1])card(g.options[+e.key-1]);
  if(kind&&e.key.startsWith('Arrow')){
   e.preventDefault();cursor??={x:785,y:580};
   cursor.x=Math.min(1220,Math.max(310,cursor.x+(e.key==='ArrowLeft'?-30:e.key==='ArrowRight'?30:0)));
   cursor.y=Math.min(795,Math.max(370,cursor.y+(e.key==='ArrowUp'?-30:e.key==='ArrowDown'?30:0)))
  }
  if(e.key==='Enter'&&cursor){e.preventDefault();place(cursor)}
 });
 function frame(now){
  requestAnimationFrame(frame);
  if(!playing||paused||!g)return;
  const dt=last?Math.max(0,Math.min(.15,(now-last)/1000)):0;last=now;
  if(g.phase==='live'){
   acc+=dt*speed;
   while(acc>=1/60&&g.phase==='live'){g.step(1/60);acc-=1/60}
  }else acc=0;
  if(focus&&!g.units.includes(focus)&&!g.foes.includes(focus))focus=null;
  sync();Stage.draw(g,dt*(g.phase==='live'?Math.sqrt(speed):1),kind,cursor,focus,save.quiet);
  if(ending>0&&(ending-=dt)<=0){
   playing=false;Sound.music(false,save.mute);UI.result(g,g.mode,g.stage)
  }
 }
 requestAnimationFrame(frame)
})();
