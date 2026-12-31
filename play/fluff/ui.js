const UI = (() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const rig = $('#rig'), menu = $('#menu'), battle = $('#battle'), modal = $('#modal');
  const content = $('#content'), city = $('[data-city-home]'), details = $('#details');
  const notice = $('#notice'), skill = $('.skill'), cards = new Map();
  const pulse=$('.pulse'),pulseText=$('.pulse small'),alert=$('#alert');
  const hearts = [...document.querySelectorAll('.hearts svg')];
  const hud = Object.fromEntries(['energy','speed','wave-now','wave-total','ticks','skill-label','need'].map(id=>[id,$('#'+id)]));
  const fill = $('.fill'), stash = $('.stash');
  const icon = (key,css='') => '<svg class="'+css+'" aria-hidden="true"><use href="#'+key+'"/></svg>';
  const img = (key) => '<img src="'+key+'.webp" alt="" draggable="false">';
  const set = (node, value) => { if(node.textContent!==String(value))node.textContent=value };
  const modes = {
    random:['盲袋守夜','随机五位伙伴','hamster','peach'],
    rescue:['限时救援','38 秒唤醒搭档','fox','sky'],
    reverse:['梦团出击','反过来进攻','split','elephant'],
    sewing:['缝纫间','20 选 5 · 四波','raccoon','peach'],
    mini:['星星派对','击退赚星星','wing','sky'],
    puzzle:['一笔牵梦','开战前布防','kitty','mint'],
    survival:['生存挑战','连续迎战七波','bear','bear'],
    endless:['无尽守夜','守住更多波次','bunny','bunny']
  };
  let act, save, layer='', tipTimer, tip='', tipUntil=0, match, noteText='', lastFocus=null;
  function resize(){
    const vars=getComputedStyle(document.documentElement);
    const [l,t,r,b]=['l','t','r','b'].map(k=>parseFloat(vars.getPropertyValue('--safe-'+k))||0);
    const {clientWidth:w,clientHeight:h}=document.documentElement;
    const x=w-l-r, y=h-t-b;
    rig.style.left=((w+l-r)*.5)+'px';
    rig.style.top=((h+t-b)*.5)+'px';
    rig.classList.toggle('rotate',x<y);
    rig.style.setProperty('--zoom',Math.min(Math.max(x,y)/1920, Math.min(x,y)/1080));
  }
  const btn=(action,label,style='')=>'<button class="shell '+style+'" data-action="'+action+'">'+label+'</button>';
  let featured;
  function dialog(type,title,body){
    featured?.stop();featured=null;
    layer=type;
    city.hidden=type!=='pause'&&(!!type||menu.hidden);
    modal.hidden=!type;
    menu.inert=battle.inert=!!type;
    modal.dataset.panel=type;
    if(!type){content.replaceChildren();return}
    $('#dialog-title').textContent=title;
    $('.close').hidden=type==='result';
    content.innerHTML=body;
  }
  function resetTip(){
    clearTimeout(tipTimer);tip='';tipUntil=0;noteText='';
    notice.hidden=details.hidden=alert.hidden=true;lastFocus=null;match=null;
  }
  function home(){Life.clear();resetTip();menu.hidden=false;battle.hidden=true;dialog('')}
  function game(){resetTip();menu.hidden=true;battle.hidden=false;dialog('')}
  let chapter;
  const novel=NightBook;
  function hide(){menu.hidden=battle.hidden=true;dialog('')}
  function modesPanel(page=Math.floor((save.watch.open-1)/6)){
    chapter=page;
    const w=save.watch;
    const tabs=novel.chapters.concat('特别挑战').map((name,i)=>
     '<button class="shell '+(page===i?'mint':i===5?'peach':'')+'" data-chapter="'+i+'" aria-pressed="'+(page===i)+'">'+name+'</button>').join('');
    const story=FW.levels.slice(page*6,page*6+6).map(({title,waves},i)=>{
     const stage=page*6+i,locked=stage>=w.open;
     const face=i===5?novel.captains[page]:Object.keys(novel.unlock).find(k=>novel.unlock[k]===stage)||['bunny','sheep','whale','drum','bat','luna'][i];
     return '<button class="chapter-card shell '+(locked?'locked':stage===w.open-1?'bear':'')+'" data-mode="story" data-stage="'+stage+'" '+(locked?'disabled':'')+'>'+
       img(face)+'<span><small>'+(page+1)+' · '+(i+1)+'　'+(i===5?'首领战':waves.length+' 波')+'</small><b>'+title+'</b>'+
       (locked?icon('lock','lock'):rating(w.stars[stage]))+'</span></button>'
    }).join('');
    const challenges=Object.entries(modes).map(([mode,[title,tip,key,tint]])=>
      '<button class="extra shell '+tint+'" data-mode="'+mode+'">'+img(key)+'<span>'+title+'<small>'+
      (mode==='endless'&&save.endless?'纪录 '+save.endless+' 波':w.extras.includes(mode)?'已完成 · 可重玩':tip)+'</small></span></button>').join('');
    const count=FW.medals.filter((_,i)=>earned(i)).length;
    dialog('modes',page===5?'特别挑战':'选择夜晚','<div class="chapters">'+tabs+'</div><div class="'+(page===5?'specials':'episodes')+'">'+
      (page===5?challenges:story)+'</div><div class="shelf">'+btn('medals',ribbon(true)+'守夜勋章　'+count+' / '+FW.medals.length)+
      '<span>'+icon('star')+w.stars.reduce((a,b)=>a+b,0)+' / 90</span>'+btn('den',img('kitty')+'绒绒小屋','bunny')+'</div>');
  }
  function earned(i){return !!(save.badges&(1<<i))}
  function ribbon(on){
    return '<span class="rosette '+(on?'gold':'')+'" aria-hidden="true">'+icon('star')+'</span>'
  }
  function award(g,ended=false){
    if(!g.medal)return '';
    const ok=ended?g.wonMedal:earned(g.medalId);
    const status=ended?(ok?'本局达成':'本局未达成'):(ok?'已收藏':'勋章挑战');
    return '<div class="objective">'+ribbon(ok)+'<div><b>'+g.medal.name+' · '+status+'</b><p>'+g.medal.goal+'</p></div></div>'
  }
  function collection(){
    const list=FW.medals.map(({name,goal},i)=>{
      const locked=i<5&&i>=save.open;
      const mode=i===5?'puzzle':'story',place=i===5?'一笔牵梦':FW.levels[i].title;
      return '<button class="mission shell '+(earned(i)?'bear':'')+'" data-mode="'+mode+'" data-stage="'+(i===5?0:i)+'" '+(locked?'disabled':'')+'>'+
        ribbon(earned(i))+'<span><b>'+name+'</b><em>'+place+' · '+(locked?'未解锁':earned(i)?'已收藏':'去挑战')+'</em><small>'+goal+'</small></span></button>'
    }).join('');
    dialog('medals','守夜勋章','<div class="missions">'+list+'</div><div class="actions">'+btn('modes','返回选关','sky')+'</div>');
  }
  function rating(n){
    return '<span class="rating">'+[0,1,2].map(i=>icon('star',i<n?'star':'dim')).join('')+'</span>'
  }
  const sections=[Object.keys(FW.kit),Object.keys(FW.bots)];
  function guidePanel(i=0,page=0){
    const keys=sections[i].slice(page*6,page*6+6);
    const tabs=['伙伴','梦团'].map((title,j)=>'<button class="shell '+(i===j?'mint':'')+'" data-book="'+j+'" aria-pressed="'+(i===j)+'">'+title+'</button>').join('');
    const tiles=keys.map(key=>'<button class="tile shell '+key+'" data-sample="'+key+'">'+img(key)+'<span>'+(FW.kit[key]||FW.bots[key]).title+'</span></button>').join('');
    const total=Math.ceil(sections[i].length/6);
    const nav=[-1,1].map(n=>'<button class="shell" data-book="'+i+'" data-index="'+((page+total+n)%total)+'">'+(n<0?'‹':'›')+'</button>');
    dialog('guide','布偶图鉴','<div class="album"><div><div class="tabs">'+tabs+btn('weaving','织法')+nav[0]+(page+1)+' / '+total+nav[1]+'</div><div class="tiles">'+tiles+'</div></div><article></article></div>');
    sample(keys[0])
  }
  // Placement samples are plain illustrations. In battle all angles remain free.
  function weaving(){
    const menu='<div class="tabs"><button class="shell" data-book="0">伙伴</button><button class="shell" data-book="1">梦团</button>'+btn('weaving','织法','mint')+'</div>';
    const tips=[
     ['搭一根线','薄荷喵会先找蜂蜜熊，再找最近的搭档。点喵选「改牵」，可以自己指定。',['kitty','bear'],[[0,1]]],
     ['织出星结','让两条线在中间交叉。星结能破甲，每团额外受一次伤害。',['kitty','kitty','bunny','bear'],[[0,3],[1,2]]],
     ['共享搭档','两只喵牵住同一位搭档，触线时伤害会传到相邻线上。',['kitty','bear','kitty'],[[0,1],[2,1]]],
     ['三角围线','牵好后，点喵选「围线」再点另一位。梦团在圈内减速。',['kitty','bunny','bear'],[[0,1],[1,2],[2,0]]],
     ['四角小窝','再围入一位，圈内伙伴每秒恢复 6 点体力。点「围线」后点喵解开。',['kitty','bear','seal','bat'],[[0,1],[1,3],[3,2],[2,0]]],
     ['弹线或收线','弹线能击退，18 秒冷却。收线造成 144 点伤害，但断线 12 秒。两招都能打断蓄力。',['kitty','luna','seal'],[[0,2]]]
    ];
    const cards=tips.map(([name,desc,icons,paths],i)=>{
     const pos=icons.length===2?[[47,105],[184,105]]:icons.length===3?[[44,58],[182,100],[44,152]]:[[47,58],[47,151],[182,58],[182,151]];
     const line=paths.map(([a,b])=>'M'+pos[a].join(' ')+'L'+pos[b].join(' ')).join('');
     return '<div class="tech"><svg width="223" height="208" viewBox="0 0 223 208"><path d="'+line+'" stroke="#5cacb0" stroke-width="11" stroke-linecap="round"/><path d="'+line+'" stroke="#fff2bc" stroke-width="5" stroke-dasharray="6 8"/>'+
        (i===1?'<use href="#star" x="92" y="82" width="45" height="45"/>':'')+
        icons.map((k,j)=>'<image href="'+k+'.webp" x="'+(pos[j][0]-43)+'" y="'+(pos[j][1]-55)+'" width="90" height="90"/>').join('')+
        '</svg><div><b>'+name+'</b><p>'+desc+'</p></div></div>'
    }).join('');
    dialog('guide','毛线手册',menu+'<div class="weave-table">'+cards+'</div>')
  }
  function syncSlots(){
    if(layer!=='squad')return;
    for(const b of content.querySelectorAll('[data-load]')){
      const i=+b.dataset.load;
      set(b,'队'+(i+1)+(save.watch.presets[i]?'':' · 空'))
    }
  }
  let draft;
  function choose(mode,from='modes',stage=0){
    const story=mode==='story',g=new FW.Run(mode,stage);
    const old=from==='modes'?(story?g.options:save.crew):match.options;
    const allowed=story?novel.pool(stage):Object.keys(FW.kit);
    if(story&&allowed.length>8)allowed.sort((a,b)=>novel.unlock[b]-novel.unlock[a]);
    const threats=g.scout();
    draft={mode,from,stage,allowed,enemyPage:0,page:0,g,threats,picks:[...(FW.validCrew(old)?old:g.options)]};
    choosePage()
  }
  function choosePage(){
    const {mode,stage,allowed,page,g,threats}=draft;draft.saving=false;
    const carousel=threats.length>13;
    const visible=carousel?threats.slice(draft.enemyPage*9,draft.enemyPage*9+9):threats;
    const strip=visible.map(k=>'<button aria-label="'+FW.bots[k].title+'" data-enemy="'+k+'">'+img(k)+'</button>').join('');
    const count=allowed.length,per=count>16?7:count>8?Math.ceil(count/2):8;
    const perPage=allowed.slice(page*per,page*per+per);
    const tiles=perPage.map(key=>{
      const k=FW.kit[key];
      return '<button class="choice shell '+key+'" data-pick="'+key+'">'+Wardrobe.badge(key,Den.wear(save.watch.rooms,key))+'<span><b>'+k.title+'</b><small>'+k.role+'</small><span class="cost">'+icon('star','star')+k.cost+'</span></span><i></i></button>'
    }).join('');
    const pages=Math.ceil(allowed.length/per);
    const peek=visible.find(k=>novel.captains.includes(k))||visible.at(-1);
    const space=8-perPage.length;
    const extra=space&&peek?'<div class="scoutpeek" style="grid-column:span '+Math.min(4,space)+'">'+img(peek)+'<div><b>'+FW.bots[peek].title+'</b><small>'+(space===1?'点上方看解法':novel.counter[peek])+'</small></div></div>':'';
    const nav=Array.from({length:pages},(_,i)=>'<button class="shell '+(page===i?'mint':'')+'" data-page="'+i+'">'+(i+1)+'</button>').join('');
    const presets=save.watch.presets.map((p,i)=>'<button data-load="'+i+'">队'+(i+1)+(p?'':' · 空')+'</button>').join('');
    const title=(mode==='story'?FW.levels[stage].title:modes[mode][0])+' · 选伙伴';
    dialog('squad',title,'<div class="threats"><b>'+(mode==='endless'?'轮换':'来袭')+'</b>'+strip+'<span>点头像看解法</span>'+(carousel?btn('cycle','换一组　'+(draft.enemyPage+1)+'/2 ›','sky'):'')+'</div><div class="choices">'+tiles+extra+
      '</div><p class="tailor" role="status"></p><div class="chosen"></div><div class="squadbar">'+btn('recommend','推荐','sky')+presets+
      btn('keep','存队')+'<div class="pagenav">'+nav+'</div><strong></strong>'+btn('embark',draft.from==='modes'?'开始布防':'重新布防','mint')+'</div>');
    refreshDraft()
  }
  function refreshDraft(text){
    const list=draft.picks;
    const bar=content.querySelector('.squadbar');
    bar.classList.toggle('saving',!!draft.saving);
    set(bar.querySelector('[data-action=keep]'),draft.saving?'取消':'存队');
    content.querySelectorAll('[data-pick]').forEach(b=>{
      const i=list.indexOf(b.dataset.pick);
      b.setAttribute('aria-pressed',String(i>=0));set(b.querySelector('i'),i<0?'+':i+1)
    });
    content.querySelector('.chosen').innerHTML=list.map(k=>'<button data-drop="'+k+'">'+Wardrobe.badge(k,Den.wear(save.watch.rooms,k))+FW.kit[k].title+'　×</button>').join('')+
      Array.from({length:5-list.length},()=>'<span>空位</span>').join('');
    const valid=FW.validCrew(list);
    set(content.querySelector('.tailor'),text||(list.length===5&&!valid?'至少带一位能直接攻击的伙伴':draft.g.tip));
    set(content.querySelector('strong'),list.length+' / 5');
    content.querySelector('[data-action=embark]').disabled=content.querySelector('[data-action=keep]').disabled=!valid
  }
  function recommend(){
    const {g,allowed}=draft;
    const roster=[
      [g.mode==='story'?'本夜推荐':'稳守',g.options],
      ['强攻',['bunny','bear','chick','elephant','hedgehog']],
      ['织网',['kitty','sheep','elephant','hedgehog','raccoon']],
      ['破镜',['fox','dog','chick','penguin','bear']],
      ['声波',['bat','seal','kitty','chick','otter']],
      ['催眠',['sloth','hamster','bunny','bear','chick']]
    ].filter(([,team])=>team.every(k=>allowed.includes(k)));
    draft.index=((draft.index??-1)+1)%roster.length;
    const [title,team]=roster[draft.index];
    draft.picks=[...team];draft.saving=false;
    refreshDraft(title+'　'+(roster.length>1?'再点「推荐」可切换到'+roster[(draft.index+1)%roster.length][0]+'阵容。':'本夜所有伙伴已上场。'))
  }
  function draftClick(key){
    draft.saving=false;
    const list=draft.picks,i=list.indexOf(key);
    if(i>=0){list.splice(i,1);refreshDraft('还可选 '+(5-list.length)+' 位。点「＋」加入，编号就是出牌顺序。');return}
    const combo=FW.threads[key]?.[1]||'可改牵、围线，交叉织出星结';
    if(list.length===5){refreshDraft('先点下排的伙伴让出位置。'+FW.kit[key].title+' · '+combo);return}
    list.push(key);refreshDraft(FW.kit[key].title+' · '+FW.kit[key].desc)
  }
  function chooseSlot(i){
    const p=save.watch.presets[i];
    if(draft.saving){
      save.watch.presets[i]=[...draft.picks];const written=act.store();draft.saving=false;choosePage();refreshDraft(written?'阵容已存到队 '+(i+1):'本页可用。浏览器没有保存阵容，请检查存储权限。');return
    }
    if(!p)return refreshDraft('这是空位。先点「存队」，再选择要保存的位置。');
    if(p.some(k=>!draft.allowed.includes(k)))return refreshDraft('本夜尚未解锁 '+p.filter(k=>!draft.allowed.includes(k)).map(k=>FW.kit[k].title).join('、'));
    draft.picks=[...p];refreshDraft('已换上队 '+(i+1))
  }
  function report(g){
    if(g.reverse)return '<p class="record">突破 '+(3-g.hearts)+' / 3　用时 '+Math.ceil(g.time)+' 秒</p>';
    if(!g.squad)return '';
    const s=g.teamStats,h=g.ledger;
    return '<p class="record">'+(g.hasPulse?'星结 '+s.knots+'　连锁 '+h.relays+'　收线命中 '+h.reeled+'　':'')+'产星 '+h.paid+
     (s.stolen?'　追回 '+s.returned+' / '+s.stolen+' 星':'')+'　离场 '+g.stats.wreck+'</p>'
  }
  const lines={
    bunny:'耳朵竖起来，是为了量风向。',bear:'我只抱一下。它们怎么都扁了？',
    kitty:'线是我牵的，打结是它自己的事。',chick:'别催，星星也要孵十二秒。',
    sheep:'我的围巾很长，够给大家踩两脚。',elephant:'打个喷嚏而已，谁把棉花塞我鼻子里了？',
    raccoon:'一针补毛线，两针补心情。',hedgehog:'谁也别靠太近，我一紧张就脱针。',
    snip:'它一直以为自己在剪彩。',thief:'袋子破了个洞，赃物一颗都没保住。',
    puff:'它在梦里已经到了。',wing:'说好蹦一下，它没说有多远。',
    tank:'出门自带枕头，走到哪睡到哪。',boss:'它发誓只打了一个小小的哈欠。'
  };
  function sample(key){
    const ally=FW.kit[key], u=ally||FW.bots[key];
    content.querySelectorAll('[data-sample]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.sample===key)));
    featured?.stop();
    const item=Den.wear(save.watch.rooms,key);
    const still=Life.calm(save.quiet);
    const face='<button class="demonstrate" data-action="showMove" aria-label="看'+u.title+'的小动作" '+(still?'disabled':'')+'>'+
      Wardrobe.badge(key,item)+'</button>';
    content.querySelector('article').innerHTML=face+'<h2>'+u.title+'</h2><div class="stats">'+
      (ally?icon('star','star')+ally.cost:'')+icon('heart')+u.hp+'</div><p>'+u.desc+'</p>'+(FW.threads[key]?'<p class="linktip">牵线 · '+FW.threads[key][1]+'</p>':'')+'<p class="quote">「'+(lines[key]||u.quote)+'」</p>';
    featured=Life.mount(content.querySelector('article .wear-badge'),key,item,'book',still)
  }
  function toggles(){
    return '<div class="toggles">'+['mute','quiet'].map((key,i)=>
      '<button data-action="'+key+'" role="switch" aria-checked="'+!!save[key]+'">'+(i?'减少动态':'静音')+'<span></span></button>').join('')+'</div>'
  }
  function settings(){dialog('settings','设置',toggles())}
  function pause(g){
    dialog('pause','守夜暂停',award(g)+report(g)+toggles()+'<div class="actions">'+btn('home','回主菜单')+btn('retry','重新开始','bunny')+(g.squad?btn('reselect','更换阵容','sky'):'')+
      btn('resume',icon('play')+'继续守夜','bear')+'</div>');
  }
  function leak(g){
    const {kind,y,wave}=g.lastLeak;
    const side=y<510?'上侧':y>655?'下侧':'中间';
    const help=novel.enemies[kind]?'试试'+novel.counter[kind]+'。':kind==='wing'&&g.options.includes('kitty')?'在缺口前拉一根毛线。':
      kind==='thief'?'用远程火力拦截，或留星星雨。':
      kind==='snip'&&g.hasPulse?'剪刀蓄力时弹线打断。':
      g.squad?'在缺口补火力，试试两种攻击破甲。':
      kind==='boss'?'让熊吸引它，前方拉两道线。':
      kind==='tank'?'用毛线破甲，或让兔子和熊接力攻击。':
      g.options.includes('bear')?'在这一侧补一只熊拦截。':'把第二只兔子往这一侧放。';
    return '第 '+wave+' 波，'+FW.bots[kind].title+'从'+side+'钻进了被窝。'+help
  }
  function result(g,mode,stage){
    const won=g.phase==='won', story=mode==='story', next=won&&story&&stage<29, endless=mode==='endless';
    const title=story&&won&&stage===29?'天亮了，晚安守夜队':g.reverse?(won?'突破成功':'时间到了'):endless?'无尽守夜':won?'守夜成功':'天还没亮';
    const summary=endless?'守住 '+g.index+' 波　最高 '+save.endless+' 波':(story?FW.levels[stage].title:modes[mode][0]);
    const unlock=g.newCrew?.map(k=>FW.kit[k].title).join('、');
    const reason=g.reverse?'让枕头团靠前吸引火力，气球团飞过毛线。':g.mode==='rescue'&&g.saved<2&&g.time>=38?'救援超时。先靠近两位伙伴，再分别点醒他们。':g.lastLeak?leak(g):g.tip;
    const resource=g.energy>=g.pointCost?'余星 '+g.energy+'，可提前增援':g.stats.wreck>=3?'前排离场较多，留一位治疗或拦截':'';
    const reward=won?rating(g.reverse?3:g.hearts)+award(g,true)+(g.earned||unlock?'<p class="prize">'+(unlock?'新伙伴 · '+unlock+'　':'')+(g.earned?'布扣 +'+g.earned:'')+'</p>':''):'<p>'+reason+'</p>'+(!g.reverse&&g.lastLeak&&resource?'<p class="prize">'+resource+'</p>':'');
    const lead=g.reverse?(g.foes[0]?.kind||'wing'):(g.units.find(u=>!u.captive&&g.wear[u.kind])?.kind||g.units.find(u=>!u.captive)?.kind||g.options[0]||'bear');
    dialog('result',title,'<div class="outcome">'+Wardrobe.badge(lead,g.wear[lead])+'<div><h2>'+summary+'</h2>'+reward+
      (g.reverse?'':'<div class="stats">击退 '+g.kills+' 只梦团</div>')+report(g)+'</div></div><div class="actions">'+btn('home','回主菜单')+
      (g.squad?btn('reselect','换阵再试','sky'):'')+btn('retry',won?'再玩一次':'再试一次',next?'mint':'bear')+
      (story&&won&&stage===29?btn('den','回小屋','mint'):next?'<button class="shell bear" data-mode="story" data-stage="'+(stage+1)+'">'+icon('play')+'下一关</button>':'')+'</div>');
    featured=Life.mount(content.querySelector('.outcome .wear-badge'),lead,g.wear[lead],won?'win':'lose',save.quiet)
  }
  function drawTip(){
    const s=noteText||(performance.now()<tipUntil?tip:'');
    const hide=!s||!alert.hidden||(!details.hidden&&!noteText);
    if(notice.hidden!==hide)notice.hidden=hide;
    if(s)set(notice,s);
  }
  function note(text,seconds=2){
    clearTimeout(tipTimer);
    noteText=text;
    drawTip();
    tipTimer=setTimeout(()=>{noteText='';drawTip()},seconds*1000)
  }
  function update(g,kind,focus,speed,tying){
    const planning=g.phase==='plan', puzzle=g.mode==='puzzle'&&!planning;
    const finite=Number.isFinite(g.count), phase=planning?'plan':'live';
    const wave=Math.min(g.index+1,g.count);
    if(match!==g||skill.dataset.phase!==phase||hud['wave-now'].textContent!==String(wave)){
      if(match!==g){
        battle.classList.toggle('full',g.options.length>=5);
        for(const k of g.options){
          const el=cards.get(k);
          el.querySelector('.wear-slot').innerHTML=Wardrobe.badge(k,g.wear?.[k]);
          pulse.before(el)
        }
      }
      match=g;
      tip=planning?g.tip:'';
      tipUntil=performance.now()+8000;
      skill.dataset.phase=phase;
      set(hud['wave-now'],wave);set(hud['wave-total'],finite?g.count:'∞');
      hud.ticks.innerHTML=finite?Array.from({length:g.count-1},(_,i)=>'<i style="left:'+100*(i+1)/g.count+'%"></i>').join(''):'';
      for(const [key,c] of cards)c.hidden=!g.options.includes(key);
    }
    set(hud.energy,g.energy);stash.classList.toggle('long',g.energy>=1000);
    set(hud.speed,speed+'×');
    const progress=finite?(g.index+g.progress)/g.count:g.progress;
    const width=Math.round(Math.min(1,Math.max(0,progress))*368)+'px';
    if(fill.style.width!==width)fill.style.width=width;
    hearts.forEach((el,i)=>el.classList.toggle('lost',i>=g.hearts));
    for(const [k,c] of cards){
      if(c.hidden)continue;
      if(c.getAttribute('aria-pressed')!==String(k===kind))c.setAttribute('aria-pressed',String(k===kind));
      c.classList.toggle('low',g.energy<g.cost(k)||puzzle);
      if(c.disabled!==puzzle)c.disabled=puzzle;
    }
    const label=planning?'迎战':puzzle?'已布防':g.cool>0?Math.ceil(g.cool)+' 秒':g.reverse?'冲刺':'星星雨';
    set(hud['skill-label'],label);
    hud.need.hidden=planning||puzzle||g.reverse;
    if(skill.disabled!==puzzle)skill.disabled=puzzle;
    const dim=String(!planning&&(!g.canRain||!g.reverse&&g.energy<50||g.cool>0));
    if(skill.getAttribute('aria-disabled')!==dim)skill.setAttribute('aria-disabled',dim);
    const wind=g.warning,cut=g.cutting,threat=wind||cut;
    if(pulse.hidden===g.hasPulse)pulse.hidden=!g.hasPulse;
    if(g.hasPulse){
      const total=g.pulseTargets.length,ready=total>0;
      const state=String(!ready);
      if(pulse.getAttribute('aria-disabled')!==state)pulse.setAttribute('aria-disabled',state);
      pulse.classList.toggle('urgent',!!threat&&ready);
      set(pulseText,g.pulseCool>0?Math.ceil(g.pulseCool)+' 秒':!g.cords.length?'先牵线':
       planning?'已牵线':threat?'可打断':ready?'命中 '+total+' 只':'等靠近')
    }
    const reel=$('#reel'),rule=$('#rule');
    reel.hidden=!(g.squad&&g.hasPulse);
    if(!reel.hidden){
      const targets=g.reelTargets().length;
      reel.classList.toggle('ready',!!targets);
      set(reel.querySelector('small'),g.reelCool?Math.ceil(g.reelCool)+' 秒':targets?'命中 '+targets:'断线 12 秒')
    }
    const law=g.reverse?'突破 '+(3-g.hearts)+'/3 · '+Math.ceil(g.limit-g.time)+' 秒':
      g.mode==='rescue'?'唤醒 '+g.saved+'/2'+(g.saved<2?' · '+Math.max(0,Math.ceil(g.limit-g.time))+' 秒':''):
      g.river?(g.stream>0?'水流 ↓ ':'水流 ↑ ')+Math.ceil(g.nextTide-g.time)+' 秒':
      g.chapter===4?'暗影'+(Math.floor(g.time/12)%2?'下':'上')+' · '+Math.ceil(12-g.time%12)+' 秒':'';
    rule.hidden=!law;if(law)set(rule,law);
    const endingSupply=!g.reverse&&g.phase==='live'&&g.supplyLeft<=10;
    const alertNow=!!threat||endingSupply;
    if(alert.hidden===alertNow)alert.hidden=!alertNow;
    if(alertNow){
      const sec=Math.ceil(wind?wind.wind:cut?cut.cutting:g.supplyLeft);
      const canRain=g.cool===0&&g.energy>=50&&g.canRain;
      set(alert.querySelector('b'),wind?(cut?'剪线 + ':'')+(wind.flank?wind.flank+'侧扯被角':FW.bots[wind.kind].cast||'搬走伙伴')+'　'+sec+' 秒':cut?'剪线团瞄准'+FW.threads[cut.anchor.kind][0]+'线　'+sec+' 秒':sec?'还有 '+sec+' 秒停止产星':'本波停止产星');
      const protectedLine=!wind&&cut&&!cut.scissors.resisted&&FW.short(cut.scissors,cut.anchor);
      set(alert.querySelector('span'),protectedLine?'短线可挡这一次':threat?(g.canPulse?(canRain?'弹线或星星雨打断':'点弹线打断'):canRain?'点星星雨打断':g.reelTargets().length?'收线打断':wind?wind.flank?'守好'+wind.flank+'侧':'点名集火':'改牵可避开'):'下一波恢复');
      const ratio=wind?wind.wind/FW.windTime:cut?cut.cutting/FW.cutTime:g.supplyLeft/10;
      const w=Math.ceil(100*ratio)+'%';
      if(alert.style.getPropertyValue('--left')!==w)alert.style.setProperty('--left',w)
    }
    const show=!!(focus||kind);
    if(details.hidden===show)details.hidden=!show;
    battle.classList.toggle('inspect',show);
    if(!details.hidden){
      const mini=details.querySelector('.mini-wave');
      set(mini,wave+' / '+(finite?g.count:'∞'));
      if(mini.dataset.bar!==width){
        mini.dataset.bar=width;
        mini.style.setProperty('--advance',Math.round(Math.min(1,progress)*100)+'%')
      }
      const k=focus?focus.kind:kind;
      const item=FW.kit[k]||FW.bots[k];
      if(lastFocus!==(focus||kind)||k==='chick'||focus&&['tank','boss','thief','kitty'].includes(k)){
        lastFocus=focus||kind;
        const portrait=details.querySelector('.wear-slot');
        const look=k+'-'+(g.wear?.[k]||'');
        if(portrait.dataset.look!==look){
          portrait.dataset.look=look;
          portrait.innerHTML=Wardrobe.badge(k,g.wear?.[k])
        }
        const armor=focus?.armored?(focus.first==='bear'?'补一发星弹或用毛线破甲':focus.first==='bunny'?'补一记熊掌或用毛线破甲':'毛线破甲，或让兔与熊接力'):'枕套已拆开，攻击恢复全额';
        const peer=focus&&k==='kitty'?g.pair(focus)?.[1]:null;
        const yarn=!focus?'点场上的喵可改牵，交叉织星结':focus.fray>0?'断线 · '+Math.ceil(focus.fray)+' 秒后自动接回':
          tying==='loop'?'再点伙伴入圈，点喵解围':tying?'点圈内伙伴，点自己恢复自动':!peer?'在圈内放一位非猫伙伴':
          (focus.tie?'指定':'自动')+' · '+FW.threads[peer.kind][0]+'线 · '+(FW.short(focus,peer)?focus.resisted?'已护线':'短线':'长线');
        const line={
          bunny:g.mode==='story'&&g.stage===3?'雾中射程 480，优先守床头':'星弹优先打靠近床头的梦团',
          bear:'把梦团引到身边，群体拍击',
          kitty:g.squad?yarn:g.mode==='story'&&g.stage===2?'金线伤害 85，定身 2.6 秒':'牵线优先选熊，定身 1.8 秒',
          chick:!g.supplyLeft?'本波暂停产星，下一波恢复':
            '每 12 秒收 '+(focus?.amount??g.nextPay)+' 星'+(g.mode==='endless'?' · 数量越多收益越低':''),
          sheep:'围巾扫过一片，减速 2.55 秒',
          raccoon:'先修断线，再给伤员补体力',
          elephant:'棉花落在最密集的梦团中间',
          hedgehog:'飞针最多连穿三个梦团',
          thief:focus?.loot?'带走了 '+focus.loot+' 星，击退追回':'靠近时抢走最多 20 星',
          snip:'瞄准最长的线，弹线打断',
          puff:g.squad?'跑得慢，聚起来再用群攻':'用棉花兔的星弹击退它',
          wing:g.squad?'冲刺快，留远程火力照看两侧':'蜂蜜熊拦截，毛线定身',
          tank:g.squad&&focus?.armored?'触线或两种不同攻击破甲':armor,boss:g.squad&&focus?.armored?'触线或两种不同攻击破甲':armor
        }[k];
        set(details.querySelector('p'),(focus&&g.marked===focus?'集火 · ':'')+(line||item.role||novel.counter[k]));
      }
      set(details.querySelector('b'),item.title+(focus?'　体力 '+Math.ceil(focus.hp)+' / '+(focus.maxHp??item.hp):''));
      const retie=details.querySelector('.retie');
      const showTie=!!(g.squad&&focus&&k==='kitty');
      if(retie.hidden===showTie)retie.hidden=!showTie;
      details.classList.toggle('threading',showTie);
      const loop=details.querySelector('.loop');loop.hidden=!showTie;
      if(showTie){
       set(retie,tying===true?'取消':'改牵');retie.disabled=!!focus.fray||tying==='loop';
       set(loop,tying==='loop'?'取消':'围线');loop.disabled=!!focus.fray||tying===true;
      }
      const recycle=details.querySelector('.scrap');
      const hide=!focus||(g.reverse?(!planning||!FW.bots[k]):!FW.kit[k]||puzzle);
      if(recycle.hidden!==hide)recycle.hidden=hide;
      if(!recycle.hidden)set(recycle.querySelector('span'),g.refund(focus));
    }
    if(tip&&g.units.some(u=>u.y<452&&u.x>352&&u.x<1568))tip='';
    drawTip()
  }
  function click(e){
    const b=e.target.closest('button');
    if(!b||b.disabled||e.defaultPrevented)return;
    const {action,mode,stage,sample:key,kind}=b.dataset;
    if(kind)return act.card(kind);
    if('book' in b.dataset)return guidePanel(+b.dataset.book,Number(b.dataset.index||0));
    if('chapter' in b.dataset)return modesPanel(+b.dataset.chapter);
    if('page' in b.dataset){draft.page=+b.dataset.page;return choosePage()}
    if('enemy' in b.dataset){const k=b.dataset.enemy;return refreshDraft(FW.bots[k].title+' · '+FW.bots[k].desc)}
    if('load' in b.dataset)return chooseSlot(+b.dataset.load);
    if(b.dataset.drop)return draftClick(b.dataset.drop);
    if(b.dataset.pick)return draftClick(b.dataset.pick);
    if(mode==='story'&&layer==='result'&&FW.canChoose(mode,+stage))act.home();
    if(FW.canChoose(mode,Number(stage||0)))return choose(mode,'modes',Number(stage||0));
    if(mode)return act.play(mode,Number(stage||0));
    if(key)return sample(key);
    if(!action)return;
    switch(action){
      case 'modes':return modesPanel();
      case 'medals':return collection();
      case 'guide':return guidePanel();
      case 'showMove':return featured?.act('show');
      case 'weaving':return weaving();
      case 'settings':return settings();
      case 'cycle':draft.enemyPage=1-draft.enemyPage;return choosePage();
      case 'recommend':return recommend();
      case 'keep':draft.saving=!draft.saving;return refreshDraft(draft.saving?'选队 1、2 或 3 保存，会替换原阵容。再点「存队」取消。':'已取消');
      case 'reselect':return choose(match.mode,layer,match.stage);
      case 'embark':if(FW.validCrew(draft.picks))act.play(draft.mode,draft.stage,draft.from==='modes'?undefined:match.seed,draft.picks);return;
      case 'close':
        if(layer==='squad')return draft.from==='pause'?pause(match):draft.from==='result'?result(match,match.mode,match.stage):modesPanel(draft.mode==='story'?Math.floor(draft.stage/6):5);
        return layer==='pause'?act.resume():layer==='medals'?modesPanel():dialog('');
      case 'mute':
      case 'quiet':
        act[action]();
        rig.classList.toggle('quiet',Life.calm(save.quiet));
        b.setAttribute('aria-checked',String(!!save[action]));
        return;
      default:act[action]();
    }
  }
  function init(handlers,state){
    act=handlers;save=state;
    Life.reduce.addEventListener('change',()=>{
      rig.classList.toggle('quiet',Life.calm(save.quiet));
      const selected=content.querySelector('[data-sample][aria-pressed=true]');
      if(selected)sample(selected.dataset.sample);
      if(layer==='result'&&match)result(match,match.mode,match.stage)
    });
    rig.classList.toggle('quiet',Life.calm(save.quiet));
    for(const [key,unit] of Object.entries({...FW.kit,...Object.fromEntries(Object.entries(novel.invasions).map(([k,cost])=>[k,{title:FW.bots[k].title,cost}]))})){
      const card=$('#deck-card').content.firstElementChild.cloneNode(true);
      card.classList.add(key);card.dataset.kind=key;
      card.hidden=true;
      card.querySelector('b').textContent=unit.title;
      card.querySelector('.cost span').textContent=unit.cost;
      pulse.before(card);cards.set(key,card)
    }
    resize();addEventListener('resize',resize);
    window.visualViewport?.addEventListener('resize',resize);
    rig.addEventListener('click',click);
    rig.addEventListener('contextmenu',e=>e.preventDefault());
    home()
  }
  function resume(){dialog('')}
  return {init,home,hide,syncSlots,game,update,note,pause,result,resume,leak};
})();
