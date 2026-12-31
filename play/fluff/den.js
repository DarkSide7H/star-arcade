// 绒绒小屋。布扣只随进度解锁，余额由星级与兑换清单算出，不另存货币。
const Den=(()=>{
 'use strict';
 const catalog={
  bow:['莓果蝴蝶结',4],hat:['星屑睡帽',9],scarf:['海盐围巾',12],
  lamp:['月牙灯',6],plant:['绒球花盆',10],mobile:['星星风铃',14]
 };
 const tabs={衣柜:['bow','hat','scarf'],家具:['lamp','plant','mobile'],故事:[]};
 const tales={
  bunny:['晚安的回信','棉花兔每天把一句晚安塞进枕套。今天枕头鼓得缝不上了。她拆开一看，里面多了整整一冬天的回信。','我的耳朵收到了两声晚安。'],
  chick:['第七颗星','布丁啾收了六颗星，口袋里却叮当响了七声。他掏了半天，原来是缝在兜底的布扣，也想来报到。','今天的星星有点烫手。'],
  bear:['一罐月光','蜂蜜熊举着空罐子，在窗前站了一夜。第二天大伙喝的蜂蜜水里，都晃着一个小小的月亮。','再来一勺？罐底还有月亮。'],
  kitty:['一根长胡子','薄荷喵睡醒时，半个屋子都缠在一起。她沿着线头找到门口，才发现昨晚织围巾时，织进了一根胡子。','今天换根短线试试。'],
  sheep:['最末一针','围巾羊给北风织了一条围巾。刚打好结，风就小了。她侧耳一听，门缝里传来了轻轻的呼噜声。','风也得盖好肚子。'],
  elephant:['棉花雪','棉花象想看雪，就朝天花板吹了一团棉花。早晨醒来，小伙伴们都顶着一头卷卷的白发。','我可没打喷嚏。'],
  raccoon:['补丁岛','补丁浣熊把磨破的床单缝成了一张地图。每一座新出现的小岛，都有一只淘气的脚丫来认领。','你的口袋也想去旅行吗？'],
  hedgehog:['背上的信箱','针线刺猬走到哪儿都背着几张纸条。起初是借针的欠条，后来渐渐换成了野餐邀请。','背后的纸条，帮我念念。'],
  spider:['第八只手','绒球蜘蛛七只手忙着织网，空出一只手，大家都以为她在偷懒。直到一个小家伙路过，那只手正好挥了挥。','我给你留了一只手。'],
  hamster:['安静的玉米','最后一粒玉米迟迟不肯开花。仓鼠给它盖好小被子，刚关上灯，床头就多了一朵蓬松的小白云。','嘘，这一粒怕生。'],
  dog:['走失的扣子','磁扣小狗找了一夜，才找回外套上的最后一颗扣子。他得意地挺起胸膛，整排扣子又跳到了他的鼻尖。','你有没有听见咔哒一声？'],
  seal:['甜甜圈码头','浮圈海豹把一只小袜子捞上岸。到了夜里，另一只袜子划着肥皂盒找来，船头还系着一根鞋带。','小船靠岸，请收好袜子。'],
  penguin:['屋檐下的雨','雨伞企鹅把伞倒过来，接了半伞雨水。他轻轻摇了两下，于是屋檐下的小月亮也坐上了摇篮。','这把伞能坐下三个月亮。'],
  otter:['轻轻的鼓点','鼓点水獭答应今晚不敲鼓。可他一抱紧鼓面，咚，咚，咚。一旁的小伙伴笑了，那是你的心跳呀。','我数一二，你接第三拍。'],
  bat:['黑夜的形状','听风蝠朝窗外轻轻喊了一声。回声绕过树梢，走过屋顶，回来时带着一整个小镇的形状。','你的脚步声像两粒豆子。'],
  fox:['寄往昨天','纸飞机狐把没说完的道歉写在翅膀上。飞机绕了一圈，落在旁边那张床上。被角里伸出一只和好的小爪子。','这封信很轻，飞得很远。'],
  hippo:['枕头试吃员','棉被河马给枕头们打分。最软的那只一直没有分数。大伙找到他的时候，他正枕着它睡得香。','这个枕头，我得再试一晚。'],
  deer:['两盏灯','提灯鹿总觉得身后有一盏灯跟着他。过桥时他低下头，看见水里的小鹿，也正举灯送他回家。','前面有台阶，跟紧我。'],
  rooster:['多睡五分钟','闹钟公鸡站上窗台，发现太阳正打哈欠。他把翅膀搭在嘴边，小声告诉大家，今天早晨晚到五分钟。','我刚批准了一个懒觉。'],
  sloth:['很慢的拥抱','瞌睡树懒花了整整一晚，才张开双臂。好在他抱住的是一群朋友，大家都愿意再等一晚才松开。','别急，拥抱还没结束。']
 };
 const roster=Object.keys(tales);
 function clean(raw){
  const pick=(a,keys)=>Array.isArray(a)?keys.filter(k=>a.includes(k)):[];
  const owned=pick(raw?.owned,Object.keys(catalog)),outfits={};
  for(const k of roster){
   const item=raw?.outfits?.[k];
   if(tabs.衣柜.includes(item)&&owned.includes(item))outfits[k]=item;
  }
  return {owned,outfits,placed:pick(raw?.placed,tabs.家具.filter(id=>owned.includes(id))),
   stories:pick(raw?.stories,roster),last:roster.includes(raw?.last)?raw.last:'bunny'};
 }
 function combine(local,other,prev,watch){
  const r=clean(other);
  let remaining=6+watch.stars.reduce((a,b)=>a+b,0)+watch.extras.length*3-r.owned.reduce((n,k)=>n+catalog[k][1],0);
  for(const id of local.owned){
   const price=catalog[id][1];
   if(!r.owned.includes(id)&&remaining>=price){r.owned.push(id);remaining-=price}
  }
  for(const k of roster){
   if(local.outfits[k]!==prev.outfits[k]){
    if(!local.outfits[k])delete r.outfits[k];
    else if(r.owned.includes(local.outfits[k]))r.outfits[k]=local.outfits[k]
   }
  }
  r.placed=tabs.家具.filter(id=>local.placed.includes(id)!==prev.placed.includes(id)?local.placed.includes(id):r.placed.includes(id));
  r.stories=[...new Set([...other.stories,...local.stories])];
  if(local.last!==prev.last)r.last=local.last;
  return clean(r)
 }
 function wear(rooms,kind){
  const item=rooms?.outfits?.[kind];
  return tabs.衣柜.includes(item)&&rooms?.owned?.includes?.(item)?item:null;
 }
 const defs=`<svg width="0" height="0" aria-hidden="true"><defs>
  <linearGradient id="den-gold" x2=".3" y2="1"><stop stop-color="#fffed2"/><stop offset=".5" stop-color="#ffd776"/><stop offset="1" stop-color="#e48c43"/></linearGradient>
 </defs></svg>`;
 const art={
  button:`<circle cx="60" cy="55" r="46" fill="url(#den-gold)" stroke="#b85a40" stroke-width="5"/><circle cx="60" cy="55" r="34" fill="#faac43" stroke="#fff5ac" stroke-width="4"/><path d="M46 41l28 28M74 41 46 69" stroke="#a85343" stroke-width="16"/><path d="M46 41l28 28M74 41 46 69" stroke="#fff9c6" stroke-width="8"/>`,
  prev:`<path d="M76 18 40 55 76 92" fill="none" stroke="currentColor" stroke-width="14"/>`,
  next:`<path d="M44 18 80 55 44 92" fill="none" stroke="currentColor" stroke-width="14"/>`,
  heart:`<use href="#heart" width="113" height="100" x="4" y="5"/>`
 };
 const icon=id=>tabs.家具.includes(id)||tabs.衣柜.includes(id)?
  `<img alt="" draggable="false" src="${tabs.家具.includes(id)?'room':'wear'}-${id}.webp">`:
  `<svg aria-hidden="true" viewBox="0 0 120 110" stroke-linecap="round" stroke-linejoin="round">${art[id]}</svg>`;
 function open(save,store,back){
  const rig=document.getElementById('rig');
  if(rig.querySelector('.den'))return;
  const watch=save.watch,rooms=clean(watch.rooms),friends=NightBook.pool(watch.open-1);
  const name=k=>FW.kit[k].title;
  watch.rooms=rooms;
  let stars=watch.stars.reduce((a,b)=>a+b,0),bonus=new Set(watch.extras).size*3;
  const spent=()=>rooms.owned.reduce((v,k)=>v+catalog[k][1],0);
  const balance=()=>Math.max(0,6+stars+bonus-spent());
  const sound=id=>{if(!save.mute&&typeof Sound!=='undefined')Sound.play(id)};
  const root=document.createElement('section');
  root.className='den';root.setAttribute('aria-label','绒绒小屋');
  const one=selector=>root.querySelector(selector);
  let kind=friends.includes(rooms.last)?rooms.last:friends[0],tab='衣柜',preview=null;
  let bubble,walk,roam,overlay,lastFocus,puppet;
  let quiet=Life.calm(save.quiet);
  root.classList.toggle('den-calm',quiet);
  const button=(act,body,cls,aria='')=>`<button type="button" class="den-${cls}" data-den="${act}" ${aria}>${body}</button>`;
  root.innerHTML=defs+`
   <div class="den-stage">
    <img class="den-land" alt="" draggable="false" src="atelier.webp">
    <div class="den-props"></div>
    ${button('floor','','floor','aria-label="让伙伴在地毯上散步"')}
    ${button('pet','','pet')}
    ${button('compare','看原样','compare','hidden aria-pressed="false"')}
    <div class="den-say" role="status" hidden></div>
    <div class="den-nav">
     ${button('prev',icon('prev'),'arrow','aria-label="上一位伙伴"')}
     ${button('friends','','friend')}
     ${button('next',icon('next'),'arrow','aria-label="下一位伙伴"')}
    </div>
    <div class="den-tip">点伙伴听故事，点地毯散散步</div>
   </div>
   ${button('back',icon('prev')+'返回','back')}
   <div class="den-ribbon">绒绒小屋</div>
   ${button('purse',icon('button')+'布扣 <b></b><i>?</i>','purse')}
   <div class="den-board">
    <div class="den-tabs">${Object.keys(tabs).map(k=>button(k,k,'tab')).join('')}</div>
    <div class="den-panel"></div>
   </div>
   <div class="den-overlay" hidden></div>`;
  rig.append(root);
  const pet=one('.den-pet'),panel=one('.den-panel'),popup=one('.den-overlay'),say=one('.den-say');
  function commit(){rooms.last=kind;watch.rooms=rooms;save.watch.rooms=rooms;store()}
  function speak(text){
   clearTimeout(bubble);say.textContent=text;say.hidden=false;
   bubble=setTimeout(()=>say.hidden=true,3300);
  }
  function wearing(id){return tabs.衣柜.includes(id)?wear(rooms,kind)===id:rooms.placed.includes(id)}
  const compare=one('.den-compare');
  function focusItem(id){
   panel.querySelector('.den-item[data-den="'+id+'"]')?.focus({preventScroll:true})
  }
  function dress(outfit,animate){
   const token=kind+'-'+(outfit||'');
   if(pet.dataset.look===token)return;
   puppet?.stop();
   pet.dataset.look=token;
   pet.setAttribute('aria-label','摸摸'+name(kind)+(outfit?'，戴着'+catalog[outfit][0]:''));
   pet.innerHTML='<span class="den-toy">'+Wardrobe.portrait(kind,outfit)+'</span>';
   puppet=Life.mount(pet.querySelector('.den-toy'),kind,outfit,'den',quiet);
   if(!animate||quiet||!outfit)return;
   puppet?.act(outfit);
   const piece=pet.querySelector('.wear-piece');
   // A brief two-point glint follows the garment, leaving the face clear.
   const [tx,ty]=outfit==='hat'?[.24,.04]:outfit==='bow'?[.16,.16]:[.30,.65];
   for(const right of [false,true]){
    const flash=document.createElement('span');
    flash.className='den-glint';
    flash.style.left=((right?1-tx:tx)*100)+'%';
    flash.style.top=((right?ty+.08:ty)*100)+'%';
    piece.parentElement.append(flash);
    const sparkle=flash.animate?.([
     {opacity:0,scale:'.2',rotate:'-20deg'},
     {opacity:1,scale:right?'1':'.76',rotate:'0deg',offset:.4},
     {opacity:0,scale:'.2',rotate:'25deg'}
    ],{duration:455,delay:right?235:115});
    if(sparkle)sparkle.onfinish=()=>flash.remove();else flash.remove()
   }
   piece.animate?.([
    {scale:'.8',translate:'0 -18px',opacity:0},
    {scale:'1.09',translate:'0 3px',opacity:1,offset:.55},
    {scale:'1',translate:'0 0',opacity:1}
   ],{duration:320,easing:'ease-out'});
  }
  function style(){
   const outfit=tab==='衣柜'&&preview?preview:wear(rooms,kind);
   const shows=id=>rooms.placed.includes(id)||preview===id;
   const lamp=shows('lamp');
   const table=one('.den-props');
   table.innerHTML=tabs.家具.filter(shows).map(id=>button(id,icon(id),id,`aria-label="${catalog[id][0]}"`)).join('');
   root.classList.toggle('den-lit',lamp);
   compare.hidden=tab!=='衣柜'||!outfit;
   compare.setAttribute('aria-pressed','false');
   compare.textContent='看原样';
   pet.classList.toggle('den-tall',outfit==='hat');
   if(outfit==='hat'&&parseInt(pet.style.top)<800)pet.style.top='807px';
   dress(outfit,true);
  }
  function refresh(){
   one('.den-friend').innerHTML=`<b>${name(kind)}</b><small>换伙伴 ${friends.indexOf(kind)+1}/${friends.length}</small>`;
   one('.den-purse b').textContent=balance();
   for(const b of root.querySelectorAll('.den-tab'))b.setAttribute('aria-pressed',b.dataset.den===tab);
   style();
   if(tab==='故事'){
    const [title,text]=tales[kind],read=rooms.stories.includes(kind);
    panel.innerHTML=`<div class="den-letter">
     <div class="den-page">${icon('heart')}${name(kind)}的故事</div>
     <b>${read?title:'一封悄悄话'}</b>
     <p>${read?text:'轻轻摸摸'+name(kind)+'，听听它藏在心里的小秘密。'}</p>
     <div class="den-page">已收集 ${rooms.stories.length} / ${roster.length} 篇</div>
     ${read?button('friends','翻看其他伙伴','apply'):button('pet','摸摸'+name(kind),'apply')}</div>`;
    return;
   }
   const clothes=tab==='衣柜';
   const cards=tabs[tab].map(id=>{
    const [title,price]=catalog[id];
    const status=wearing(id)?(clothes?'穿戴中':'已摆放'):rooms.owned.includes(id)?'已拥有':icon('button')+price;
    return button(id,`<span>${icon(id)}</span><b>${title}</b><small>${status}</small>`,'item',`aria-pressed="${preview===id}"`)
   }).join('');
   const cost=preview&&!rooms.owned.includes(preview)?catalog[preview][1]:0;
   const short=cost>balance();
   const action=short?'还差 '+(cost-balance())+' 颗布扣':cost?icon('button')+cost+'  兑换并'+(clothes?'戴上':'摆放'):
    wearing(preview)?(clothes?'摘下':'收起'):(clothes?'戴上':'摆放');
   const help=clothes?'配饰全队共用，守夜时也会戴着':'摆好后，点一点家具试试';
   panel.innerHTML=`<div class="den-items">${cards}</div>
    <div class="den-caption">${preview&&!wearing(preview)?(clothes?'试戴中 · 可换伙伴看效果':'预览中 · 点同一件可取消'):help}</div>
    ${preview?button('apply',action,'apply',short?'disabled':''):`<div class="den-invite">点选${clothes?'配饰试戴':'家具预览'}</div>`}`;
  }
  function apply(){
   const id=preview;if(!id)return;
   const clothes=tab==='衣柜',active=wearing(id);
   if(!rooms.owned.includes(id)){
    if(balance()<catalog[id][1])return;
    rooms.owned.push(id);
   }
   if(clothes){
    if(active)delete rooms.outfits[kind];else rooms.outfits[kind]=id;
   }else rooms.placed=active?rooms.placed.filter(k=>k!==id):rooms.placed.concat(id);
   preview=null;commit();refresh();focusItem(id);
   if(!rooms.owned.includes(id)){speak('布扣已在另一页使用，余额已更新。');return}
   sound(active?'supply':'pay');
   if(!active)puppet?.act(clothes?'win':id);
   speak(active?'先收好，下回再用。':clothes?'我就戴着它去守夜啦！':'小屋又暖和了一点。')
  }
  function move(x,y){
   const minX=rooms.placed.includes('lamp')?470:300;
   const maxX=rooms.placed.includes('plant')?750:913;
   pet.style.left=Math.min(maxX,Math.max(minX,x))+'px';
   pet.style.top=Math.min(842,Math.max(pet.classList.contains('den-tall')?800:753,y))+'px';
   if(quiet)return;
   clearTimeout(walk);pet.classList.add('den-hop');walk=setTimeout(()=>pet.classList.remove('den-hop'),700);
  }
  function wander(){
   if(!overlay&&!document.hidden&&compare.hidden&&!preview&&say.hidden&&!pet.matches(':focus-visible'))
    move(350+Math.random()*520,750+Math.random()*85);
  }
  function petFriend(){
   const unlocked=!rooms.stories.includes(kind);
   if(unlocked){
    rooms.stories.push(kind);commit();tab='故事';preview=null;refresh();
   }
   speak(tales[kind][2]);sound(unlocked?'pay':'supply');
   puppet?.act('touch')
  }
  function hide(){
   overlay=null;popup.hidden=true;popup.innerHTML='';
   lastFocus?.focus({preventScroll:true});lastFocus=null;
  }
  function show(mode){
   overlay=mode;lastFocus=document.activeElement;
   const purse=mode==='purse';
   const content=purse?`<div class="den-bill">
    <p>搬家礼 <b>＋6</b></p><p>守夜星级 · 每颗星 1 扣 <b>＋${stars}</b></p>
    <p>特殊模式 · 每种首胜 3 扣 <b>＋${bonus}</b></p>
    <p>已兑换 ${rooms.owned.length} 件 <b>−${spent()}</b></p>
    <p>剩余布扣 <b>${balance()}</b></p></div>`:
    `<div class="den-grid">${roster.map(k=>{
     const joined=friends.includes(k);
     const art=joined?Wardrobe.badge(k,wear(rooms,k)):'<svg width="88" height="88"><use href="#lock"/></svg>';
     const title=joined?name(k):'第 '+(NightBook.unlock[k]+1)+' 关';
     return button('pick-'+k,art+title+(rooms.stories.includes(k)?'<i>'+icon('heart')+'</i>':''),'pick',
      joined?`aria-pressed="${k===kind}"`:'disabled')
    }).join('')}</div>`;
   popup.innerHTML=`<div class="den-dialog" role="dialog" aria-modal="true" aria-label="${purse?'布扣账本':'伙伴们'}">
     <div class="den-title">${purse?'布扣账本':'伙伴们 · '+friends.length+' / '+roster.length}</div>${content}
     ${button('hide','<svg viewBox="0 0 48 48"><use href="#x"/></svg>','close','aria-label="关闭"')}</div>`;
   popup.hidden=false;one('.den-close').focus({preventScroll:true})
  }
  function select(k){
   if(!friends.includes(k))return;
   kind=k;if(tab!=='衣柜')preview=null;clearTimeout(bubble);say.hidden=true;
   pet.style.left='611px';pet.style.top='807px';refresh();commit();
  }
  function preference(){
   if(quiet===Life.calm(save.quiet))return;
   quiet=Life.calm(save.quiet);
   root.classList.toggle('den-calm',quiet);
   pet.dataset.look='';style();
   clearInterval(roam);
   if(!quiet)roam=setInterval(wander,8400)
  }
  Life.reduce.addEventListener('change',preference);
  root.addEventListener('inventory',()=>{
   preference();
   stars=watch.stars.reduce((a,b)=>a+b,0);bonus=watch.extras.length*3;
   friends.splice(0,friends.length,...NightBook.pool(watch.open-1));
   if(overlay)hide();refresh()
  });
  function close(){
   puppet?.stop();
   clearTimeout(bubble);clearTimeout(walk);clearInterval(roam);
   Life.reduce.removeEventListener('change',preference);
   document.removeEventListener('keydown',keyboard,true);
   root.remove();back()
  }
  function keyboard(e){
   if(e.key==='Escape'){
    e.stopPropagation();e.preventDefault();
    if(overlay)hide();else if(preview){const id=preview;preview=null;refresh();focusItem(id)}else close()
   }else if(overlay&&e.key==='Tab'){
    const items=[...popup.querySelectorAll('button:enabled')];
    const index=items.indexOf(document.activeElement),n=items.length;
    items[(index+(e.shiftKey?-1:1)+n)%n].focus();e.preventDefault()
   }
  }
  document.addEventListener('keydown',keyboard,true);
  root.addEventListener('click',e=>{
   e.stopPropagation();
   if(e.target===popup){hide();return}
   const b=e.target.closest('[data-den]');
   if(!b||b.disabled||overlay&&!popup.contains(b))return;
   const action=b.dataset.den;
   if(action==='back'){close();return}
   if(action==='pet'){petFriend();return}
   if(action==='apply'){apply();return}
   if(action==='compare'){
    const plain=compare.getAttribute('aria-pressed')!=='true';
    compare.setAttribute('aria-pressed',plain);
    compare.textContent=plain?'看穿搭':'看原样';
    dress(plain?null:preview||wear(rooms,kind),false);
    return
   }
   sound('supply');
   if(action==='floor'){
    const rect=rig.getBoundingClientRect(),rotate=rig.classList.contains('rotate');
    const a=(e.clientX-rect.left)/rect.width,b=(e.clientY-rect.top)/rect.height;
    puppet?.act((rotate?b:a)<.31?'left':'right');
    if(!e.detail)move(420+Math.random()*390,790);
    else move((rotate?b:a)*1920,(rotate?1-a:b)*1080);
   }else if(action==='friends'||action==='purse')show(action);
   else if(action==='hide')hide();
   else if(action.startsWith('pick-')){hide();select(action.slice(5))}
   else if(action==='next'||action==='prev')select(friends[(friends.indexOf(kind)+(action==='next'?1:-1)+friends.length)%friends.length]);
   else if(Object.hasOwn(tabs,action)){tab=action;preview=null;say.hidden=true;refresh()}
   else if(b.parentElement===one('.den-props')){
    if(!rooms.placed.includes(action)){speak('还在预览，兑换后就能一起玩啦。');return}
    move({lamp:492,plant:738,mobile:739}[action],753);
    puppet?.act(action);
    speak({lamp:'把月亮调暗一点，好做梦。',plant:'嘘，花苞里睡着一只小蜜蜂。',mobile:'风一吹，星星就叮叮当当。'}[action]);
    sound(action==='mobile'?'pay':'build');
    if(!quiet)b.animate?.([{rotate:'0deg'},{rotate:'-9deg'},{rotate:'9deg'},{rotate:'0deg'}],{duration:725})
   }else if(tabs[tab].includes(action)){
    preview=preview===action?null:action;
    if(preview||tab==='衣柜'){
     clearTimeout(bubble);say.hidden=true;
     pet.style.left='611px';pet.style.top='807px'
    }
    refresh();focusItem(action)
   }
  });
  refresh();
  if(!quiet)roam=setInterval(wander,8400);
 }
 return {open,clean,wear,combine}
})();

