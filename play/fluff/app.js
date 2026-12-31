(()=>{
 'use strict';
 const rig=document.querySelector('#rig'),canvas=document.querySelector('#arena');
 const key='fluffwatch.v1';
 const save={badges:0,open:1,stars:[0,0,0,0,0],endless:0,wins:0,mute:false,quiet:matchMedia('(prefers-reduced-motion: reduce)').matches};
 function migrate(d){
  const w=d.watch||{}, stars=Array.from({length:30},(_,i)=>Math.max(d.stars[i]||0,
     Number.isInteger(w.stars?.[i])&&w.stars[i]>=1&&w.stars[i]<=3?w.stars[i]:0));
  const open=Math.max(d.open,w.open>=1&&w.open<=30&&Number.isInteger(w.open)?w.open:1,Math.min(30,stars.findLastIndex(n=>n>0)+2));
  const extras=[...new Set(Array.isArray(w.extras)?w.extras.filter(k=>typeof k==='string'&&Object.hasOwn(NightBook.ex,k)):[])];
  return {stars,open,extras,rooms:Den.clean(w.rooms),presets:Array.from({length:3},(_,i)=>FW.validCrew(w.presets?.[i])?w.presets[i]:null)}
 }
 save.watch=migrate(save);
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
  // v1 predates optional medal bits. Preserve valid progress on old imports.
  if(!Number.isSafeInteger(data.badges)||data.badges<0||data.badges>63)data.badges=0;
  if(!FW.validCrew(data.crew))delete data.crew;
  data.watch=migrate(data);return data
 }
 try{const s=read();if(s){for(const k of Object.keys(save))save[k]=s[k];if(s.crew)save.crew=s.crew}}catch{canSave=false}
 // Merge per field. Another window may have just earned a story, dressed a
 // different character or saved another slot while this battle was running.
 const clone=v=>JSON.parse(JSON.stringify(v));
 let prior=clone(save);
 function reconcile(s){
  const w=save.watch,remote=s.watch,before=prior.watch;
  w.open=Math.max(w.open,remote.open);
  w.stars=w.stars.map((v,i)=>Math.max(v,remote.stars[i]));
  w.extras=[...new Set([...w.extras,...remote.extras])];
  for(let i=0;i<w.presets.length;i++){
   if(JSON.stringify(w.presets[i])===JSON.stringify(before.presets[i]))w.presets[i]=remote.presets[i];
  }
  for(const k of ['mute','quiet','crew']){
   if(JSON.stringify(save[k])===JSON.stringify(prior[k]))save[k]=s[k]
  }
  Object.assign(w.rooms,Den.combine(w.rooms,remote.rooms,before.rooms,w));
  save.badges|=s.badges;save.stars=save.stars.map((v,i)=>Math.max(v,s.stars[i]));
  for(const k of ['open','endless'])save[k]=Math.max(s[k],save[k]);
  save.wins=Math.max(save.wins,s.wins+Math.max(0,save.wins-prior.wins))
 }
 function store(){
  if(!canSave)return false;
  try{
   const s=read();if(s)reconcile(s);
   if(!valid(save))return false;
   localStorage.setItem(key,JSON.stringify(save));
   prior=clone(save);return true
  }catch{canSave=false;return false}
 }
 addEventListener('storage',e=>{
  if(e.key!==key||!e.newValue||!canSave)return;
  try{
   const s=read();if(!s)return;
   const mute=save.mute;
   reconcile(s);prior=clone(save);UI.syncSlots();
   rig.classList.toggle('quiet',Life.calm(save.quiet));
   const den=rig.querySelector('.den');
   if(mute!==save.mute)Sound.music(!!(running()||den),save.mute);
   if(den)den.dispatchEvent(new Event('inventory'));
  }catch{}
 });
 let g=null,speed=1,kind=null,focus=null,cursor=null,drag=null,paused=false,ending=0,last=0,acc=0;
 let tying=false;
 let cardTap=null,rainAfter=0,lastPick=null,playing=false;
 function running(){return g&&g.active&&!paused}
 function cancel(){tying=false;kind=cursor=focus=drag=cardTap=lastPick=null}
 function sync(){if(g)UI.update(g,kind,focus,speed,tying)}
 function interruptDrag(){
  cursor=null;
  if(drag){cancel();sync()}
 }
 function feedback(msg){
  if(!msg)return;
  if(kind||focus)cancel();
  UI.note(msg,2.2);sync()
 }
 function signal(event,u,source){
  Stage.event(event,event==='supply'&&g.mode==='mini'?{amount:12}:u,source);
  if(event!=='fire'||!['sheep','hedgehog'].includes(u.kind))
   Sound.play(event==='fire'&&u.kind!=='bunny'?u.kind:event,u);
  if(event==='interrupt')UI.note(FW.bots[u.kind].title+'被打断，眩晕 1.8 秒',1.7);
  if(event==='rescue')UI.note(FW.kit[u.kind].title+'回到队里了！',1.5);
  if(event==='bag')UI.note('点搬运团集火，救回搭档！',2);
  if(event==='tide')UI.note('水流换向，注意毛线位置',1.6);
  if(event==='pull')UI.note('被角被扯动了，'+u.flank+'侧梦团加速！',1.8);
  if(event==='gale')UI.note('月风起了！小梦团加速 28%',2);
  if(event==='clear'){
   cancel();
   if(g.mode==='endless'&&g.index>save.endless){save.endless=g.index;store()}
   UI.note(g.flank||g.mode==='sewing'?g.tip:g.phase==='live'?'第 '+(g.index+1)+' 波来了，及时补防！':
    (g.bonus?'守住了！奖励 '+g.bonus+' 星，':'')+'调整队形后点「迎战」',3)
  }else if(event==='leak'&&g.hearts>0)UI.note(g.reverse?'突破成功！再突破 '+g.hearts+' 次':UI.leak(g),2);
  else if(event==='won'||event==='lost'){
   cancel();
   if(event==='won'){
    save.wins++;
    if(g.wonMedal)save.badges|=1<<g.medalId;
    if(g.mode==='story'){
     const w=save.watch;
     g.earned=Math.max(0,g.hearts-w.stars[g.stage]);g.newCrew=w.open===g.stage+1?Object.keys(NightBook.unlock).filter(k=>NightBook.unlock[k]===g.stage+1):[];
     w.open=Math.max(w.open,Math.min(30,g.stage+2));
     w.stars[g.stage]=Math.max(w.stars[g.stage],g.hearts);
     save.open=Math.min(5,w.open);save.stars=w.stars.slice(0,5)
    }else if(!save.watch.extras.includes(g.mode)){save.watch.extras.push(g.mode);g.earned=3}
   }
   store();ending=.84
  }
 }
 function play(mode,stage,seed,crew){
  if(mode==='story'&&stage>=save.watch.open)return;
  cancel();paused=false;playing=true;ending=0;speed=1;acc=0;last=0;
  g=new FW.Run(mode,stage,signal,seed??(['random','endless'].includes(mode)?Math.floor(Math.random()*4294967296):0),crew);
  g.wear=Object.fromEntries(Object.keys(FW.kit).map(k=>[k,Den.wear(save.watch.rooms,k)]));
  if(g.squad&&mode!=='story'){save.crew=g.options.slice();store()}
  Stage.reset(g);UI.game();sync();Stage.draw(g,0,null,null,null,Life.calm(save.quiet));
  Sound.music(true,save.mute);Sound.play('select');
  if(!canSave)UI.note('本机存档不可写，本局可继续游玩，原存档会保留',5)
 }
 function pause(){
  if(!running())return;
  interruptDrag();paused=true;tying=false;Sound.music(false,save.mute);UI.pause(g)
 }
 function resume(){
  if(!paused)return;
  paused=false;last=0;UI.resume();Sound.music(true,save.mute)
 }
 function home(){cancel();playing=paused=false;ending=0;g=null;Sound.music(false,save.mute);UI.home()}
 function card(k){
  if(!running()||!g.options.includes(k))return;
  const old=kind;cancel();UI.note('',0);
  const gap=g.cost(k)-g.energy;
  if(gap>0){feedback('再攒 '+gap+' 星就能请到'+(FW.kit[k]||FW.bots[k]).title);return}
  if(old!==k)kind=k;
  Sound.play('select');sync()
 }
 function launch(){
  if(!running())return;
  if(g.phase==='live'&&performance.now()<rainAfter)return;
  cancel();UI.note('',0);
  if(g.phase==='plan'){
   const err=g.start();
   if(!err)rainAfter=performance.now()+400;
   feedback(err)
  }else feedback(g.rain());
  sync()
 }
 function pulse(){
  if(!running())return;
  const err=g.pulse();
  if(err)UI.note(err,1.7);
  else cancel();
  sync()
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
 function retie(type=true){
  if(!running()||!g.squad||focus?.kind!=='kitty')return;
  if(focus.fray>0){UI.note('毛线缝好后就能改牵',1.6);return}
  tying=tying?false:type;lastPick=null;Sound.play('select');UI.note('',0);sync()
 }
 function den(){
  home();UI.hide();Sound.music(true,save.mute);Den.open(save,store,home)
 }
 function reel(){
  if(!running())return;
  const err=g.reel();if(err)UI.note(err,1.7);else{cancel();UI.note('线轴重绕中，12 秒后重连',1.8)}sync()
 }
 UI.init({retie,reel,loop:()=>retie('loop'),den,store,home,play,card,pause,resume,launch,pulse,scrap,cancel,speed:faster,
  retry:()=>{if(g)play(g.mode,g.stage,g.seed,g.options)},
  mute:()=>{save.mute=!save.mute;store();Sound.music(!!running(),save.mute);if(!save.mute){Sound.wake();Sound.play('select')}},
  quiet:()=>{save.quiet=!save.quiet;store()}
 },save);
 function spot(e){
  const r=canvas.getBoundingClientRect();
  const p=rig.classList.contains('rotate')?
   {x:1920*(e.clientY-r.top)/r.height,y:1080*(r.right-e.clientX)/r.width}:
   {x:1920*(e.clientX-r.left)/r.width,y:1080*(e.clientY-r.top)/r.height};
  return {x:Math.round(p.x),y:Math.round(p.y)}
 }
 // Coordinates are fractions of the sprite width, up from the feet.
 function silhouette(k,dx,dy){
  const side=Math.abs(dx);
  if(k==='bunny'&&dy>.53&&dy<.89&&Math.abs(side-.147)<.107)return true;
  if(k==='bear'&&Math.hypot(side-.22,dy-.75)<.115)return true;
  if(k==='kitty'&&(Math.hypot((side-.21)/.105,(dy-.72)/.14)<1||
      Math.hypot((dx+.43)/.095,(dy-.27)/.18)<1))return true;
  const outfit=g.wear?.[k];
  return !!outfit&&Wardrobe.hit(k,outfit,dx,dy)
 }
 // Rank visible faces ahead of ears, tails and clothing. A repeat tap on a shared
 // silhouette selects the next candidate, even in a vertical stack.
 function target(p){
  const hits=[];
  for(const u of tying?g.units:g.units.concat(g.foes)){
   const w=Stage.sizes[u.kind],dx=(p.x-u.x)/w,dy=(u.y-p.y)/w;
   const core=Math.hypot(dx/.39,(dy-.32)/.46);
   if(core<=1)hits.push({u,score:core+(dy>.65?.32:0)});
   else if(silhouette(u.kind,dx,dy))hits.push({u,score:core+1})
  }
  hits.sort((a,b)=>a.score-b.score||b.u.y-a.u.y);
  if(!hits.length)return null;
  const again=lastPick&&focus&&Math.hypot(p.x-lastPick.x,p.y-lastPick.y)<26;
  const i=again?hits.findIndex(h=>h.u===focus):-1;
  return hits[(i+1)%hits.length].u
 }
 function place(p,choose){
  if(!running())return;
  const hit=target(p),slot=choose||kind;
  if(tying&&!slot){
   if(!hit){tying=false;sync();return}
   const circle=tying==='loop';
   const err=circle?g.loop(focus,hit):g.tie(focus,hit===focus?null:hit);
   if(err){UI.note(err,1.8);return}
   tying=false;lastPick=null;
   if(circle){UI.note(['已解开围线','三角围线 · 圈内减速','四角小窝 · 减速并持续治疗'][focus.links.length],2);sync();return}
   const peer=g.pair(focus)?.[1];
   UI.note((focus.tie?'已改牵':'自动牵线')+(peer?' · '+FW.threads[peer.kind][1]:''),2);sync();return
  }
  if(!slot&&hit){
   if(hit.captive){const err=g.wake(hit);if(err)UI.note(err,2);sync();return}
   if(!g.reverse&&g.foes.includes(hit))g.designate(hit);
   const selected=focus===hit?null:hit;
   cancel();focus=selected;lastPick=p;UI.note('',0);Sound.play('select',hit);sync();return
  }
  if(!slot&&focus){cancel();sync();return}
  const selected=slot||(g.teaching&&Math.hypot((p.x-839)/102,(p.y-578)/66)<=1?'bunny':null);
  if(!selected){
   if(!(g.mode==='puzzle'&&g.phase==='live'))feedback(g.reverse?'先选下方的梦团，再点右侧紫色入场区。':'先选下方的伙伴，再点床铺空位。也可以直接拖放。');
   return
  }
  const err=g.build(selected,p.x,p.y);
  cancel();
  if(err){
   if(g.neighbor(p.x,p.y)&&g.options.includes(selected)&&g.energy>=g.cost(selected)){
    kind=selected;UI.note(err,1.6)
   }else feedback(err)
  }
  else if(selected==='chick'&&g.units.at(-1).amount<15)UI.note('无尽模式下，这只布丁啾每 12 秒收 '+g.units.at(-1).amount+' 星。',3);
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
  if(drag.k){tying=false;focus=null;kind=drag.k}
  if(kind)cursor=p;
 }
 function down(e){
  if(!running()||drag||!e.isPrimary||e.button!==0)return;
  cardTap=null;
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
  if(!running())return;
  if(d.k&&!d.moved){cardTap=d;return}
  const p=spot(e);
  if(p.x<0||p.x>1920||p.y<140||p.y>865){cancel();return}
  place(p,d.k)
 }
 // Pointer capture can synthesize a click after a drag, even after Escape.
 // Only an unmoved primary tap can activate its card. Keyboard clicks have detail 0.
 rig.addEventListener('click',e=>{
  const k=e.target.closest('button[data-kind]')?.dataset.kind;
  if(!k||!e.detail)return;
  const tap=cardTap;cardTap=null;
  if(tap?.k===k&&(!(e.pointerId>0)||tap.id===e.pointerId))return;
  e.preventDefault();e.stopImmediatePropagation()
 },true);
 rig.addEventListener('pointerdown',down);
 rig.addEventListener('pointermove',move);
 rig.addEventListener('pointerup',up);
 function lost(e){if(drag?.id===e.pointerId)interruptDrag()}
 rig.addEventListener('pointercancel',lost);
 rig.addEventListener('lostpointercapture',lost);
 addEventListener('resize',interruptDrag);
 window.visualViewport?.addEventListener('resize',interruptDrag);
 addEventListener('blur',pause);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();Sound.music(false,save.mute)}else if(rig.querySelector('.den'))Sound.music(true,save.mute)});
 addEventListener('pagehide',()=>Sound.music(false,save.mute));
 addEventListener('keydown',e=>{
  if(e.repeat||e.metaKey||e.altKey||e.ctrlKey)return;
  if(e.key==='Escape'){
   if(document.querySelector('#modal[data-panel=squad]'))document.querySelector('.close').click();
   else if(paused)resume();else if(drag)interruptDrag();else if(tying)retie();else if(kind||focus)cancel();else if(running())pause();
   else document.querySelector('#modal:not([hidden]) .close:not([hidden])')?.click();
   return
  }
  if(!running())return;
  if(e.key===' '){
   if(e.target.closest?.('#battle button[data-action]'))return;
   e.preventDefault();launch();return
  }
  if(e.key.toLowerCase()==='e'&&g.hasPulse){e.preventDefault();pulse();return}
  if(e.key.toLowerCase()==='r'&&g.squad&&g.hasPulse){e.preventDefault();reel();return}
  if(e.key.toLowerCase()==='p')pause();
  if(e.key.toLowerCase()==='f')faster();
  if(g.options[+e.key-1])card(g.options[+e.key-1]);
  if(kind&&e.key.startsWith('Arrow')){
   e.preventDefault();cursor??={x:g.reverse?1515:785,y:580};
   cursor.x=Math.min(g.reverse?1810:1220,Math.max(g.reverse?1300:310,cursor.x+(e.key==='ArrowLeft'?-30:e.key==='ArrowRight'?30:0)));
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
  if(focus&&!g.units.includes(focus)&&!g.foes.includes(focus)){focus=null;tying=false}
  if(tying&&focus?.fray>0)tying=false;
  sync();Stage.draw(g,dt*(g.phase==='live'?Math.sqrt(speed):1),kind,cursor,focus,Life.calm(save.quiet),tying);
  if(ending>0&&(ending-=dt)<=0){
   playing=false;Sound.music(false,save.mute);UI.result(g,g.mode,g.stage)
  }
 }
 requestAnimationFrame(frame)
})();
