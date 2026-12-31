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
  <linearGradient id="den-coral" x2=".15" y2="1"><stop stop-color="#ffd4c6"/><stop offset=".38" stop-color="#ff8794"/><stop offset=".82" stop-color="#ee597e"/><stop offset="1" stop-color="#af345e"/></linearGradient>
  <linearGradient id="den-blue" x2=".18" y2="1"><stop stop-color="#a7f4ff"/><stop offset=".55" stop-color="#709bee"/><stop offset="1" stop-color="#544899"/></linearGradient>
  <linearGradient id="den-teal" x2=".1" y2="1"><stop stop-color="#c5ffe2"/><stop offset=".42" stop-color="#6ee6cc"/><stop offset="1" stop-color="#209592"/></linearGradient>
  <linearGradient id="den-gold" x2=".3" y2="1"><stop stop-color="#fffed2"/><stop offset=".5" stop-color="#ffd776"/><stop offset="1" stop-color="#e48c43"/></linearGradient>
  <linearGradient id="den-oak" x2="0" y2="1"><stop stop-color="#ffeaba"/><stop offset=".28" stop-color="#f7b97c"/><stop offset=".87" stop-color="#ba6c56"/><stop offset="1" stop-color="#854654"/></linearGradient>
  <linearGradient id="den-night" x2="0" y2="1"><stop stop-color="#302e64"/><stop offset=".53" stop-color="#5558a3"/><stop offset="1" stop-color="#efaab1"/></linearGradient>
  <path id="den-star" d="M0-25L8-10 25-7 13 6 16 23 0 15-16 23-13 6-25-7-8-10Z" fill="url(#den-gold)" stroke="#ffdf88" stroke-width="6" stroke-linejoin="round"/>
  <path id="den-speck" d="M0-12Q1-1 9 0Q1 1 0 12Q-1 1-9 0Q-1-1 0-12" fill="#fff8cf"/>
  <pattern id="den-stripe" width="106" height="90" patternUnits="userSpaceOnUse">
   <path d="M18 0V90" stroke="#ffdfa9" stroke-width="58" opacity=".14"/>
   <path d="M70 0V90" stroke="#794260" stroke-width="2" stroke-dasharray="6 5" opacity=".16"/>
   <use href="#den-speck" transform="translate(88 30) scale(.84)" opacity=".4"/>
  </pattern>
  <pattern id="den-check" width="88" height="88" patternUnits="userSpaceOnUse"><path fill="#fff" opacity=".2" d="M0 0h44v88H0zM0 0h88v44H0z"/></pattern>
  <radialGradient id="den-halo"><stop stop-color="#fff9af" stop-opacity=".9"/><stop offset="1" stop-color="#ffe580" stop-opacity="0"/></radialGradient>
  <radialGradient id="den-rug" cy=".25"><stop stop-color="#ffd0b4"/><stop offset=".66" stop-color="#ffb59d"/><stop offset="1" stop-color="#ee838b"/></radialGradient>
  <clipPath id="den-window"><path d="M339 491V282C339 50 883 50 883 282V491Z"/></clipPath>
 </defs></svg>`;
 const art={
  bow:`<g stroke="#913c60" stroke-width="3.5" fill="url(#den-coral)"><path d="M61 61Q34 85 17 81Q7 69 10 45Q13 20 25 22Q46 25 61 47Q79 23 97 22Q113 22 110 66Q109 96 61 61Z"/><path d="M54 51 31 43M68 51 89 43M54 55 35 61M69 55 87 63" stroke="#ce4c70" stroke-width="5"/><rect x="46" y="36" width="29" height="34" rx="12"/></g><path d="M19 45Q19 20 41 39M52 47Q51 41 61 42" stroke="#fff0dc" stroke-width="5" fill="none"/>`,
  hat:`<path d="M24 79Q33 4 69 22L101 48Q77 43 92 90" stroke="#44477a" stroke-width="4" fill="url(#den-blue)"/><use href="#den-star" transform="translate(57 50) rotate(-15) scale(.47)"/><g fill="#fff5cd" stroke="#a67365" stroke-width="3.5"><circle cx="99" cy="46" r="14"/><rect x="16" y="69" width="87" height="24" rx="12" transform="rotate(6 61 80)"/></g>`,
  scarf:`<g stroke="#1d726f" stroke-width="4" fill="url(#den-teal)"><path d="M58 57Q82 62 83 97L108 88Q102 54 82 49"/><path d="M31 77Q23 57 58 42L84 43Q75 81 42 94Z"/><path d="M14 22Q49 42 104 22Q119 63 79 61Q5 65 14 22Z"/></g><path d="M21 36Q53 47 94 36M34 73 48 82M84 87 101 80" stroke="#f9ecb9" stroke-width="6" fill="none"/>`,
  lamp:`<ellipse cx="60" cy="94" rx="35" ry="9" fill="url(#den-oak)"/><path d="M60 91V57" stroke="#b67459" stroke-width="10"/><path d="M66 9A37 37 0 1 0 99 63Q41 68 66 9Z" stroke="#be7041" stroke-width="3" fill="url(#den-gold)"/><use href="#den-star" transform="translate(86 34) rotate(12) scale(.52)"/><path d="M35 52Q39 57 43 52" fill="none" stroke="#71425a" stroke-width="3"/>`,
  plant:`<path d="M59 74Q56 40 87 24M60 62 34 30" fill="none" stroke="#508878" stroke-width="7"/><path d="M53 66Q42 34 20 48Q27 66 53 66 M66 62Q76 41 99 44Q85 64 66 62" fill="url(#den-teal)"/><circle cx="33" cy="28" r="19" fill="url(#den-coral)"/><circle cx="83" cy="22" r="19" fill="url(#den-gold)"/><path d="M28 69H92L84 92Q74 106 39 97Z" fill="url(#den-blue)" stroke="#655082" stroke-width="3"/><rect x="23" y="59" width="74" height="16" rx="7" fill="#ffefc7" stroke="#a97760" stroke-width="3"/><path d="M47 85v2M72 85v2M57 88q3 4 6 0" stroke="#402c5a" fill="none" stroke-width="4"/>`,
  mobile:`<path d="M14 27Q65 1 106 27" stroke="url(#den-oak)" stroke-width="10" fill="none"/><path d="M22 24V56M60 18V82M98 24V56" stroke="#b37565" stroke-width="3"/><use href="#den-star" transform="translate(22 55) rotate(6) scale(.61)"/><use href="#den-star" transform="translate(60 80) rotate(-9) scale(.73)"/><use href="#den-star" transform="translate(98 55) rotate(-8) scale(.61)"/>`,
  button:`<circle cx="60" cy="55" r="46" fill="url(#den-gold)" stroke="#b85a40" stroke-width="5"/><circle cx="60" cy="55" r="34" fill="#faac43" stroke="#fff5ac" stroke-width="4"/><path d="M46 41l28 28M74 41 46 69" stroke="#a85343" stroke-width="16"/><path d="M46 41l28 28M74 41 46 69" stroke="#fff9c6" stroke-width="8"/>`,
  prev:`<path d="M76 18 40 55 76 92" fill="none" stroke="currentColor" stroke-width="14"/>`,
  next:`<path d="M44 18 80 55 44 92" fill="none" stroke="currentColor" stroke-width="14"/>`,
  heart:`<use href="#heart" width="113" height="100" x="4" y="5"/>`
 };
 const icon=id=>`<svg aria-hidden="true" viewBox="0 0 120 110" stroke-linecap="round" stroke-linejoin="round">${art[id]}</svg>`;
 function scene(){
  const drape=`<path d="M250 91Q257 208 299 352Q240 442 263 533Q337 561 392 533Q347 399 337 353Q407 281 483 91Z" fill="url(#den-teal)" stroke="#427a8d" stroke-width="5"/>
   <path d="M276 105Q274 240 311 342Q263 480 288 540M345 99Q355 196 325 348M445 101Q409 211 342 316" fill="none" stroke="#2c8496" stroke-width="15" stroke-linecap="round" opacity=".45"/>
   <path d="M279 360 349 340" stroke="#a67058" stroke-width="30" stroke-linecap="round"/><path d="M279 356 349 336" stroke="#ffdb76" stroke-width="22" stroke-linecap="round"/>
   <use href="#den-star" transform="translate(327 342) rotate(9)"/>`;
  return `<svg class="den-land" viewBox="0 0 1220 1080" aria-hidden="true">
   <path d="M0 0H1220V636H0Z" fill="url(#den-stripe)"/>
   <rect y="574" width="1220" height="60" fill="url(#den-oak)"/>
   <path d="M0 638H1220V1080H0Z" fill="#945569" opacity=".39"/>
   <g stroke="#663450" stroke-width="6" opacity=".33"><path d="M0 694H1220M0 780H1220M0 898H1220M0 1050H1220M258 640 0 894M423 640 149 1080M594 640 582 1080M808 640 1060 1080M995 640 1220 875"/></g>
   <rect y="580" width="1220" height="7" fill="#ffdb9b" opacity=".9"/>
   <g clip-path="url(#den-window)">
    <rect x="332" y="73" width="560" height="459" fill="url(#den-night)"/>
    <circle cx="710" cy="246" r="178" fill="url(#den-halo)" opacity=".41"/>
    <path d="M713 180A70 70 0 1 0 780 271A66 66 0 0 1 713 180" fill="url(#den-gold)" stroke="#fff0af" stroke-width="5"/>
    ${Array.from({length:39},(_,i)=>`<use href="#den-speck" transform="translate(${340+i*127%522} ${129+(i*i*11+i*73)%264}) scale(${.31+i%4*.2})"/>`).join('')}
    <path d="M330 370Q396 290 455 370C521 315 623 371 687 431Q768 344 803 377T902 360V510H330Z" fill="#9c93cf"/>
    <path d="M330 434Q398 362 466 421Q523 382 617 460Q703 399 735 426Q782 367 909 414V509H330Z" fill="#ffcecb"/>
   </g>
   <path d="M611 121V477M337 331H893" stroke="#ffc790" stroke-width="20"/>
   <path d="M339 491V282C339 50 883 50 883 282V491Z" fill="none" stroke="#99596a" stroke-width="45"/>
   <path d="M339 479V282C339 50 883 50 883 282V479Z" fill="none" stroke="#ffe8b4" stroke-width="29"/>
   <rect x="316" y="475" width="590" height="45" rx="19" fill="url(#den-oak)"/>
   <path d="M246 84H974" stroke="#ffdd8e" stroke-width="22" stroke-linecap="round"/>
   <circle cx="246" cy="84" r="24" fill="url(#den-gold)"/><circle cx="974" cy="84" r="24" fill="url(#den-gold)"/>
   ${drape}<g transform="translate(1222) scale(-1 1)">${drape}</g>
   <g transform="translate(120 358) rotate(-8)">
    <path d="M-71-52 0-119 71-52" fill="none" stroke="#a65358" stroke-width="5"/><circle cy="-119" r="10" fill="url(#den-gold)"/>
    <rect x="-87" y="-69" width="174" height="148" rx="26" fill="url(#den-oak)"/>
    <rect x="-71" y="-56" width="142" height="114" rx="16" fill="#ffefd4"/>
    <path d="M0-13C-43-63-62 0 0 36C58-3 41-61 0-13" fill="url(#den-coral)"/>
   </g>
   <ellipse cx="609" cy="809" rx="543" ry="151" fill="#5f314c57"/>
   <ellipse cx="609" cy="789" rx="545" ry="149" fill="url(#den-rug)" stroke="#ffedbe" stroke-width="15"/>
   <ellipse cx="609" cy="790" rx="526" ry="134" fill="url(#den-check)" stroke="#c96370" stroke-width="5" stroke-dasharray="13 10"/>
   <ellipse cx="609" cy="785" rx="440" ry="100" fill="#fff1d0" stroke="#ffdfb0" stroke-width="12"/>
   <ellipse cx="609" cy="786" rx="421" ry="88" fill="none" stroke="#ffb796" stroke-width="4" stroke-dasharray="13 10"/>
   <g fill="url(#den-oak)">
    <rect x="54" y="576" width="38" height="131" rx="15"/><rect x="230" y="576" width="38" height="131" rx="15"/>
    <rect x="54" y="568" width="210" height="89" rx="20"/><rect x="33" y="547" width="250" height="47" rx="19"/>
    <circle cx="154" cy="617" r="15" fill="url(#den-gold)"/>
    <rect x="957" y="604" width="216" height="63" rx="20" fill="url(#den-blue)"/><rect x="970" y="543" width="219" height="64" rx="21" fill="url(#den-coral)"/>
    <path d="M989 628H1173M1005 568H1189" stroke="#fff1c4" stroke-width="28" stroke-linecap="round"/>
   </g>
  </svg>`
 }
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
  let bubble,walk,roam,overlay,lastFocus;
  const quiet=save.quiet||matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.toggle('den-calm',quiet);
  const button=(act,body,cls,aria='')=>`<button type="button" class="den-${cls}" data-den="${act}" ${aria}>${body}</button>`;
  root.innerHTML=defs+`
   <div class="den-stage">
    ${scene()}
    <div class="den-props"></div>
    ${button('floor','','floor','aria-label="让伙伴在地毯上散步"')}
    ${button('pet','','pet')}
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
  function style(){
   const outfit=tab==='衣柜'&&preview?preview:wear(rooms,kind);
   const shows=id=>rooms.placed.includes(id)||preview===id;
   const lamp=shows('lamp');
   const table=one('.den-props');
   table.innerHTML=tabs.家具.filter(shows).map(id=>button(id,icon(id),id,`aria-label="${catalog[id][0]}"`)).join('');
   root.classList.toggle('den-lit',lamp);
   pet.classList.toggle('den-ears',['bunny','deer','rooster','fox','dog','kitty'].includes(kind));
   pet.classList.toggle('den-round',['chick','hippo','spider','seal','bat'].includes(kind));
   pet.setAttribute('aria-label','摸摸'+name(kind));
   pet.innerHTML=`<span class="den-toy"><img alt="" draggable="false" src="${kind}.webp">${outfit?`<span class="den-${outfit}">${icon(outfit)}</span>`:''}</span>`;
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
    <div class="den-caption">${preview&&!wearing(preview)?'预览中 · 点同一件可取消':help}</div>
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
   preview=null;commit();refresh();
   if(!rooms.owned.includes(id)){speak('布扣已在另一页使用，余额已更新。');return}
   sound(active?'supply':'pay');
   speak(active?'先收好，下回再用。':clothes?'我就戴着它去守夜啦！':'小屋又暖和了一点。')
  }
  function move(x,y){
   pet.style.left=Math.min(927,Math.max(300,x))+'px';
   pet.style.top=Math.min(842,Math.max(709,y))+'px';
   if(quiet)return;
   clearTimeout(walk);pet.classList.add('den-hop');walk=setTimeout(()=>pet.classList.remove('den-hop'),700);
  }
  function wander(){
   if(!overlay&&!document.hidden&&!preview&&say.hidden&&!pet.matches(':focus-visible'))
    move(350+Math.random()*520,750+Math.random()*85);
  }
  function petFriend(){
   const unlocked=!rooms.stories.includes(kind);
   if(unlocked){
    rooms.stories.push(kind);commit();tab='故事';preview=null;refresh();
   }
   speak(tales[kind][2]);sound(unlocked?'pay':'supply');
   if(!quiet)pet.querySelector('.den-toy').animate?.([
    {transform:'translateY(0)'},{transform:'translateY(-47px) rotate(-7deg)'},{transform:'translateY(0)'}
   ],{duration:520,easing:'ease-out'})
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
     const art=joined?`<img draggable="false" alt="" src="${k}.webp">`:'<svg width="88" height="88"><use href="#lock"/></svg>';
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
   kind=k;preview=null;clearTimeout(bubble);say.hidden=true;
   pet.style.left='611px';pet.style.top='807px';refresh();commit();
  }
  root.addEventListener('inventory',()=>{
   stars=watch.stars.reduce((a,b)=>a+b,0);bonus=watch.extras.length*3;
   friends.splice(0,friends.length,...NightBook.pool(watch.open-1));
   if(overlay)hide();refresh()
  });
  function close(){
   clearTimeout(bubble);clearTimeout(walk);clearInterval(roam);
   document.removeEventListener('keydown',keyboard,true);
   root.remove();back()
  }
  function keyboard(e){
   if(e.key==='Escape'){
    e.stopPropagation();e.preventDefault();
    if(overlay)hide();else if(preview){preview=null;refresh()}else close()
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
   sound('supply');
   if(action==='floor'){
    const rect=rig.getBoundingClientRect(),rotate=rig.classList.contains('rotate');
    const a=(e.clientX-rect.left)/rect.width,b=(e.clientY-rect.top)/rect.height;
    if(!e.detail)move(420+Math.random()*390,790);
    else move((rotate?b:a)*1920,(rotate?1-a:b)*1080);
   }else if(action==='friends'||action==='purse')show(action);
   else if(action==='hide')hide();
   else if(action.startsWith('pick-')){hide();select(action.slice(5))}
   else if(action==='next'||action==='prev')select(friends[(friends.indexOf(kind)+(action==='next'?1:-1)+friends.length)%friends.length]);
   else if(Object.hasOwn(tabs,action)){tab=action;preview=null;refresh()}
   else if(b.parentElement===one('.den-props')){
    if(!rooms.placed.includes(action)){speak('还在预览，兑换后就能一起玩啦。');return}
    move({lamp:340,plant:902,mobile:838}[action],753);
    speak({lamp:'把月亮调暗一点，好做梦。',plant:'嘘，花苞里睡着一只小蜜蜂。',mobile:'风一吹，星星就叮叮当当。'}[action]);
    sound(action==='mobile'?'pay':'build');
    if(!quiet)b.animate?.([{rotate:'0deg'},{rotate:'-9deg'},{rotate:'9deg'},{rotate:'0deg'}],{duration:725})
   }else if(tabs[tab].includes(action)){
    preview=preview===action?null:action;refresh();one('[data-den="'+action+'"]').focus({preventScroll:true})
   }
  });
  refresh();
  if(!quiet)roam=setInterval(wander,8400);
 }
 return {open,clean,wear,combine}
})();

