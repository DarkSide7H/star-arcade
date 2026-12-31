const UI = (() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const rig = $('#rig'), menu = $('#menu'), battle = $('#battle'), modal = $('#modal');
  const content = $('#content'), city = $('[data-city-home]'), details = $('#details');
  const notice = $('#notice'), skill = $('.skill'), cards = new Map();
  const hearts = [...document.querySelectorAll('.hearts svg')];
  const hud = Object.fromEntries(['energy','speed','wave-now','wave-total','ticks','skill-label','need'].map(id=>[id,$('#'+id)]));
  const fill = $('.fill'), stash = $('.stash');
  const icon = (key,css='') => '<svg class="'+css+'" aria-hidden="true"><use href="#'+key+'"/></svg>';
  const img = (key) => '<img src="'+key+'.webp" alt="" draggable="false">';
  const set = (node, value) => { if(node.textContent!==String(value))node.textContent=value };
  const modes = {
    mini:['星星派对','击退梦团赚星星','wing','sky'],
    puzzle:['一笔牵梦','只在开战前布防','kitty','mint'],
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
  function dialog(type,title,body){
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
    notice.hidden=details.hidden=true;lastFocus=null;match=null;
  }
  function home(){resetTip();menu.hidden=false;battle.hidden=true;dialog('')}
  function game(){resetTip();menu.hidden=true;battle.hidden=false;dialog('')}
  function modesPanel(){
    const current=Math.max(0,Math.min(4,save.open-1));
    const story=FW.levels.map(({title},index)=>{
      const locked=index>current;
      return '<button class="level shell '+(locked?'locked':index===current?'bear':'')+'" data-mode="story" data-stage="'+index+'" '+(locked?'disabled':'')+'>'+
        '<span class="ordinal">'+(index+1)+'</span><b>'+title+'</b>'+
        (locked?icon('lock','lock'):rating(save.stars[index]))+'</button>'
    }).join('');
    const challenges=Object.entries(modes).map(([mode,[title,tip,key,tint]])=>
      '<button class="extra shell '+tint+'" data-mode="'+mode+'">'+img(key)+'<span>'+title+'<small>'+
      (mode==='endless'&&save.endless?'纪录 '+save.endless+' 波':tip)+'</small></span></button>').join('');
    dialog('modes','选择夜晚','<div class="levels">'+story+'</div><h2>特别挑战</h2><div class="extras">'+challenges+'</div>');
  }
  function rating(n){
    return '<span class="rating">'+[0,1,2].map(i=>icon('star',i<n?'star':'dim')).join('')+'</span>'
  }
  function guidePanel(){
    const tiles=(all)=>Object.entries(all).map(([key,u])=>'<button class="tile shell '+key+'" data-sample="'+key+'">'+img(key)+'<span>'+u.title+'</span></button>').join('');
    dialog('guide','布偶图鉴','<div class="album"><div><h2>守夜队</h2><div class="tiles">'+tiles(FW.kit)+
      '</div><h2>梦团</h2><div class="tiles">'+tiles(FW.bots)+'</div></div><article></article></div>');
    sample(Object.keys(FW.kit)[0]);
  }
  const lines={
    bunny:'耳朵竖起来，是为了量风向。',bear:'我只抱一下。它们怎么都扁了？',
    kitty:'线是我牵的，打结是它自己的事。',chick:'别催，星星也要孵十二秒。',
    puff:'它在梦里已经到了。',wing:'说好蹦一下，它没说有多远。',
    tank:'出门自带枕头，走到哪睡到哪。',boss:'它发誓只打了一个小小的哈欠。'
  };
  function sample(key){
    const ally=FW.kit[key], u=ally||FW.bots[key];
    content.querySelectorAll('[data-sample]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.sample===key)));
    content.querySelector('article').innerHTML=img(key)+'<h2>'+u.title+'</h2><div class="stats">'+
      (ally?icon('star','star')+ally.cost:'')+icon('heart')+u.hp+'</div><p>'+u.desc+'</p><p class="quote">「'+lines[key]+'」</p>';
  }
  function toggles(){
    return '<div class="toggles">'+['mute','quiet'].map((key,i)=>
      '<button data-action="'+key+'" role="switch" aria-checked="'+!!save[key]+'">'+(i?'减少动态':'静音')+'<span></span></button>').join('')+'</div>'
  }
  function settings(){dialog('settings','设置',toggles())}
  function pause(){
    dialog('pause','守夜暂停',toggles()+'<div class="actions">'+btn('home','回主菜单')+btn('retry','重新开始','bunny')+
      btn('resume',icon('play')+'继续守夜','bear')+'</div>');
  }
  function result(g,mode,stage){
    const won=g.phase==='won', story=mode==='story', next=won&&story&&stage<4, endless=mode==='endless';
    const title=endless?'无尽守夜':won?'守夜成功':'天还没亮';
    const summary=endless?'守住 '+g.index+' 波　最高 '+save.endless+' 波':(story?FW.levels[stage].title:modes[mode][0]);
    const reward=won?rating(g.hearts):'<p>'+(endless?'下一夜，争取再多守一波。':(g.tip||'换个位置，再守一次吧。'))+'</p>';
    dialog('result',title,'<div class="outcome">'+img(won?'bunny':'bear')+'<div><h2>'+summary+'</h2>'+reward+
      '<div class="stats">击退 '+g.kills+' 只梦团</div></div></div><div class="actions">'+btn('home','回主菜单')+
      btn('retry',won?'再玩一次':'再试一次',next?'mint':'bear')+
      (next?'<button class="shell bear" data-mode="story" data-stage="'+(stage+1)+'">'+icon('play')+'下一关</button>':'')+'</div>');
  }
  function drawTip(){
    const s=noteText||(performance.now()<tipUntil?tip:'');
    const hide=!s||(!details.hidden&&!noteText);
    if(notice.hidden!==hide)notice.hidden=hide;
    if(s)set(notice,s);
  }
  function note(text,seconds=2){
    clearTimeout(tipTimer);
    noteText=text;
    drawTip();
    tipTimer=setTimeout(()=>{noteText='';drawTip()},seconds*1000)
  }
  function update(g,kind,focus,speed){
    const planning=g.phase==='plan', puzzle=g.mode==='puzzle'&&!planning;
    const finite=Number.isFinite(g.count), phase=planning?'plan':'live';
    const wave=Math.min(g.index+1,g.count);
    if(match!==g||skill.dataset.phase!==phase||hud['wave-now'].textContent!==String(wave)){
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
      if(c.getAttribute('aria-pressed')!==String(k===kind))c.setAttribute('aria-pressed',String(k===kind));
      c.classList.toggle('low',g.energy<FW.kit[k].cost||puzzle);
      if(c.disabled!==puzzle)c.disabled=puzzle;
    }
    const label=planning?'迎战':puzzle?'已布防':g.cool>0?Math.ceil(g.cool)+' 秒':'星星雨';
    set(hud['skill-label'],label);
    if(hud.need.hidden!==(planning||puzzle))hud.need.hidden=planning||puzzle;
    if(skill.disabled!==puzzle)skill.disabled=puzzle;
    const dim=String(!planning&&(puzzle||g.energy<50||g.cool>0));
    if(skill.getAttribute('aria-disabled')!==dim)skill.setAttribute('aria-disabled',dim);
    const show=!!(focus||kind);
    if(details.hidden===show)details.hidden=!show;
    battle.classList.toggle('inspect',show);
    if(!details.hidden){
      const k=focus?focus.kind:kind;
      const item=FW.kit[k]||FW.bots[k];
      if(lastFocus!==(focus||kind)){
        lastFocus=focus||kind;
        details.querySelector('img').src=k+'.webp';
        const line={
          bunny:g.mode==='story'&&g.stage===3?'雾中射程 480，优先守床头':'星弹优先打靠近床头的梦团',
          bear:'把梦团引到身边，群体拍击',
          kitty:g.mode==='story'&&g.stage===2?'金线伤害 85，定身 2.6 秒':'牵线优先选熊，定身 1.8 秒',
          chick:'每 12 秒收集 15 颗星星',
          puff:'用棉花兔的星弹击退它',
          wing:'蜂蜜熊拦截，毛线定身',
          tank:'星弹伤害减半，怕毛线和熊掌',
          boss:'用蜂蜜熊拦截，布毛线定身'
        }[k];
        set(details.querySelector('p'),line||item.role);
      }
      set(details.querySelector('b'),item.title+(focus?'　体力 '+Math.ceil(focus.hp)+' / '+(focus.maxHp??item.hp):''));
      const recycle=details.querySelector('.scrap');
      const hide=!focus||!FW.kit[k]||puzzle;
      if(recycle.hidden!==hide)recycle.hidden=hide;
      if(!recycle.hidden)set(recycle.querySelector('span'),g.refund(focus));
    }
    drawTip()
  }
  function click(e){
    const b=e.target.closest('button');
    if(!b||b.disabled||e.defaultPrevented)return;
    const {action,mode,stage,sample:key,kind}=b.dataset;
    if(kind)return act.card(kind);
    if(mode)return act.play(mode,Number(stage||0));
    if(key)return sample(key);
    if(!action)return;
    switch(action){
      case 'modes':return modesPanel();
      case 'guide':return guidePanel();
      case 'settings':return settings();
      case 'close':return layer==='pause'?act.resume():dialog('');
      case 'mute':
      case 'quiet':
        act[action]();
        rig.classList.toggle('quiet',!!save.quiet);
        b.setAttribute('aria-checked',String(!!save[action]));
        return;
      default:act[action]();
    }
  }
  function init(handlers,state){
    act=handlers;save=state;
    rig.classList.toggle('quiet',!!save.quiet);
    for(const [key,unit] of Object.entries(FW.kit)){
      const card=$('#deck-card').content.firstElementChild.cloneNode(true);
      card.classList.add(key);card.dataset.kind=key;
      card.querySelector('img').src=key+'.webp';
      card.querySelector('b').textContent=unit.title;
      card.querySelector('.cost span').textContent=unit.cost;
      skill.before(card);cards.set(key,card)
    }
    resize();addEventListener('resize',resize);
    window.visualViewport?.addEventListener('resize',resize);
    rig.addEventListener('click',click);
    rig.addEventListener('contextmenu',e=>e.preventDefault());
    home()
  }
  function resume(){dialog('')}
  return {init,home,game,update,note,pause,result,resume};
})();
