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
    sewing:['缝纫间','八选五 · 四波','raccoon','peach'],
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
    notice.hidden=details.hidden=alert.hidden=true;lastFocus=null;match=null;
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
    const count=FW.medals.filter((_,i)=>earned(i)).length;
    dialog('modes','选择夜晚','<div class="levels">'+story+'</div><h2>特别挑战</h2><div class="extras">'+challenges+'</div>'+
      '<button class="collection" data-action="medals">'+ribbon(true)+'守夜勋章　'+count+' / '+FW.medals.length+'　›</button>');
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
  const sections=[['守夜队',Object.keys(FW.kit).slice(0,4)],['新伙伴',Object.keys(FW.kit).slice(4)],['梦团',Object.keys(FW.bots)]];
  function guidePanel(i=0){
    const keys=sections[i][1];
    const tabs=sections.map(([title],j)=>'<button class="shell '+(i===j?'mint':'')+'" data-book="'+j+'" aria-pressed="'+(i===j)+'">'+title+'</button>').join('');
    const tiles=keys.map(key=>'<button class="tile shell '+key+'" data-sample="'+key+'">'+img(key)+'<span>'+(FW.kit[key]||FW.bots[key]).title+'</span></button>').join('');
    dialog('guide','布偶图鉴','<div class="album"><div><div class="tabs">'+tabs+'</div><div class="tiles size'+keys.length+'">'+tiles+'</div></div><article></article></div>');
    sample(keys[0])
  }
  // Keep a draft separate from both the active run and the saved roster.
  const teams=[
    ['稳守',FW.defaultCrew],
    ['织网',['kitty','sheep','elephant','hedgehog','raccoon']],
    ['强攻',['bunny','bear','chick','elephant','hedgehog']]
  ];
  let draft;
  function choose(mode,from='modes'){
    const old=from==='modes'?save.crew:match.options;
    draft={mode,from,picks:[...(FW.validCrew(old)?old:FW.defaultCrew)]};
    const threats=img('snip')+'剪线团盯长线，弹线可打断'+img('thief')+'偷星团抢星，击退可追回'+
      img('boss')+'留星星雨打断扯被角';
    const tiles=Object.entries(FW.kit).map(([key,k])=>
      '<button class="choice shell '+key+'" data-pick="'+key+'">'+img(key)+'<span><b>'+k.title+'</b><small>'+k.role+'</small><span class="cost">'+icon('star','star')+k.cost+'</span></span><i></i></button>').join('');
    const presets=teams.map(([name],i)=>'<button class="shell" data-preset="'+i+'">'+name+'</button>').join('');
    dialog('squad',modes[mode][0]+' · 选伙伴','<div class="threats">'+threats+'</div><div class="choices">'+tiles+
      '</div><p class="tailor" role="status"></p><div class="squadbar"><span>推荐阵容</span>'+presets+
      '<strong></strong>'+btn('embark',from==='modes'?'开始布防':'重新布防','mint')+'</div>');
    refreshDraft()
  }
  function refreshDraft(key,full=false){
    const list=draft.picks;
    const hint=key?(FW.threads[key]?.[1]||'两根线交叉会织出星结，每个梦团最多受一次星结伤害'):'';
    const advice=list.includes('kitty')?'点薄荷喵可改牵。两线交叉织出星结，短线每波能扛一剪。':'没有薄荷喵，剪线团只能普通攻击。留 50 星应急。';
    content.querySelectorAll('[data-pick]').forEach(b=>{
      const i=list.indexOf(b.dataset.pick);
      b.setAttribute('aria-pressed',String(i>=0));set(b.querySelector('i'),i<0?'+':i+1)
    });
    content.querySelectorAll('[data-preset]').forEach(b=>{
      b.classList.toggle('bear',list.length===5&&list.every(k=>teams[b.dataset.preset][1].includes(k)))
    });
    const combo=hint?(FW.threads[key]?'喵牵'+FW.kit[key].title+' · '+FW.threads[key][0]+'线　':'')+hint:'';
    set(content.querySelector('.tailor'),full?'先点带编号的伙伴让出位置。　'+combo:combo||advice);
    set(content.querySelector('strong'),'已选 '+list.length+' / 5');
    content.querySelector('[data-action=embark]').disabled=!FW.validCrew(list)
  }
  function draftClick(key){
    const list=draft.picks,i=list.indexOf(key);
    if(i>=0){list.splice(i,1);refreshDraft();set(content.querySelector('.tailor'),'还可选 '+(5-list.length)+' 位。点「＋」加入，编号就是出牌顺序。');return}
    if(list.length===5){refreshDraft(key,true);return}
    list.push(key);
    refreshDraft(key)
  }
  function report(g){
    if(!g.squad)return '';
    const s=g.teamStats;
    return '<p class="record">'+(g.hasPulse?'星结命中 '+s.knots+'　护线 '+s.saves+'　修补 '+s.repairs+'　':'')+(s.stolen?'追回 '+s.returned+' / '+s.stolen+' 星':'未丢星星')+'</p>'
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
    content.querySelector('article').innerHTML=img(key)+'<h2>'+u.title+'</h2><div class="stats">'+
      (ally?icon('star','star')+ally.cost:'')+icon('heart')+u.hp+'</div><p>'+u.desc+'</p>'+(FW.threads[key]?'<p class="linktip">牵线 · '+FW.threads[key][1]+'</p>':'')+'<p class="quote">「'+lines[key]+'」</p>';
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
    const help=kind==='wing'&&g.options.includes('kitty')?'在缺口前拉一根毛线。':
      kind==='thief'?'用远程火力拦截，或留星星雨。':
      kind==='snip'&&g.hasPulse?'剪刀蓄力时弹线打断。':
      g.squad?'在缺口补火力，试试两种攻击破甲。':
      kind==='boss'?'让熊吸引它，前方拉两道线。':
      kind==='tank'?'用毛线破甲，或让兔子和熊接力攻击。':
      g.options.includes('bear')?'在这一侧补一只熊拦截。':'把第二只兔子往这一侧放。';
    return '第 '+wave+' 波，'+FW.bots[kind].title+'从'+side+'钻进了被窝。'+help
  }
  function result(g,mode,stage){
    const won=g.phase==='won', story=mode==='story', next=won&&story&&stage<4, endless=mode==='endless';
    const title=endless?'无尽守夜':won?'守夜成功':'天还没亮';
    const summary=endless?'守住 '+g.index+' 波　最高 '+save.endless+' 波':(story?FW.levels[stage].title:modes[mode][0]);
    const reward=won?rating(g.hearts)+award(g,true):'<p>'+(g.lastLeak?leak(g):g.tip)+'</p>';
    dialog('result',title,'<div class="outcome">'+img(won?'bunny':'bear')+'<div><h2>'+summary+'</h2>'+reward+
      '<div class="stats">击退 '+g.kills+' 只梦团</div>'+report(g)+'</div></div><div class="actions">'+btn('home','回主菜单')+
      (g.squad?btn('reselect','换阵再试','sky'):'')+btn('retry',won?'再玩一次':'再试一次',next?'mint':'bear')+
      (next?'<button class="shell bear" data-mode="story" data-stage="'+(stage+1)+'">'+icon('play')+'下一关</button>':'')+'</div>');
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
        battle.classList.toggle('full',g.squad);
        for(const k of g.options)pulse.before(cards.get(k))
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
      if(c.getAttribute('aria-pressed')!==String(k===kind))c.setAttribute('aria-pressed',String(k===kind));
      c.classList.toggle('low',g.energy<FW.kit[k].cost||puzzle);
      if(c.disabled!==puzzle)c.disabled=puzzle;
    }
    const label=planning?'迎战':puzzle?'已布防':g.cool>0?Math.ceil(g.cool)+' 秒':'星星雨';
    set(hud['skill-label'],label);
    if(hud.need.hidden!==(planning||puzzle))hud.need.hidden=planning||puzzle;
    if(skill.disabled!==puzzle)skill.disabled=puzzle;
    const dim=String(!planning&&(!g.canRain||g.energy<50||g.cool>0));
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
    const endingSupply=g.phase==='live'&&g.supplyLeft<=10;
    const alertNow=!!threat||endingSupply;
    if(alert.hidden===alertNow)alert.hidden=!alertNow;
    if(alertNow){
      const sec=Math.ceil(wind?wind.wind:cut?cut.cutting:g.supplyLeft);
      const canRain=g.cool===0&&g.energy>=50&&g.canRain;
      set(alert.querySelector('b'),wind?(cut?'剪线 + ':'')+wind.flank+'侧扯被角　'+sec+' 秒':cut?'剪线团瞄准'+FW.threads[cut.anchor.kind][0]+'线　'+sec+' 秒':sec?'还有 '+sec+' 秒停止产星':'本波停止产星');
      const protectedLine=!wind&&cut&&!cut.scissors.resisted&&FW.short(cut.scissors,cut.anchor);
      set(alert.querySelector('span'),protectedLine?'短线可挡这一次':threat?(g.canPulse?(canRain?'弹线或星星雨打断':'点弹线打断'):canRain?'点星星雨打断':wind?'守好'+wind.flank+'侧':'改牵可避开'):'下一波恢复');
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
        const portrait=details.querySelector('img');
        if(portrait.getAttribute('src')!==k+'.webp')portrait.src=k+'.webp';
        const armor=focus?.armored?(focus.first==='bear'?'补一发星弹或用毛线破甲':focus.first==='bunny'?'补一记熊掌或用毛线破甲':'毛线破甲，或让兔与熊接力'):'枕套已拆开，攻击恢复全额';
        const peer=focus&&k==='kitty'?g.pair(focus)?.[1]:null;
        const yarn=!focus?'点场上的喵可改牵，交叉织星结':focus.fray>0?'断线 · '+Math.ceil(focus.fray)+' 秒后自动接回':
          tying?'点圈内伙伴，点自己恢复自动':!peer?'在圈内放一位非猫伙伴':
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
        set(details.querySelector('p'),line||item.role);
      }
      set(details.querySelector('b'),item.title+(focus?'　体力 '+Math.ceil(focus.hp)+' / '+(focus.maxHp??item.hp):''));
      const retie=details.querySelector('.retie');
      const showTie=!!(g.squad&&focus&&k==='kitty');
      if(retie.hidden===showTie)retie.hidden=!showTie;
      details.classList.toggle('threading',showTie);
      if(!retie.hidden){set(retie,tying?'取消':'改牵');retie.disabled=focus.fray>0}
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
    if('book' in b.dataset)return guidePanel(+b.dataset.book);
    if(b.dataset.pick)return draftClick(b.dataset.pick);
    if('preset' in b.dataset){draft.picks=[...teams[b.dataset.preset][1]];return refreshDraft()}
    if(FW.squadModes.includes(mode))return choose(mode);
    if(mode)return act.play(mode,Number(stage||0));
    if(key)return sample(key);
    if(!action)return;
    switch(action){
      case 'modes':return modesPanel();
      case 'medals':return collection();
      case 'guide':return guidePanel();
      case 'settings':return settings();
      case 'reselect':return choose(match.mode,layer);
      case 'embark':if(FW.validCrew(draft.picks))act.play(draft.mode,0,draft.from==='modes'?undefined:match.seed,draft.picks);return;
      case 'close':
        if(layer==='squad')return draft.from==='pause'?pause(match):draft.from==='result'?result(match,match.mode,match.stage):modesPanel();
        return layer==='pause'?act.resume():layer==='medals'?modesPanel():dialog('');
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
      pulse.before(card);cards.set(key,card)
    }
    resize();addEventListener('resize',resize);
    window.visualViewport?.addEventListener('resize',resize);
    rig.addEventListener('click',click);
    rig.addEventListener('contextmenu',e=>e.preventDefault());
    home()
  }
  function resume(){dialog('')}
  return {init,home,game,update,note,pause,result,resume,leak};
})();
