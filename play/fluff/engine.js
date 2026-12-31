// 绒绒守夜队 · A little theatre measured in pillow-space, 1920 × 1080.
// Run.step advances one simulation tick. Nothing in the rules reads a wall clock.
const FW = (() => {
  const kit = {
    bunny:{title:'棉花兔',cost:75,hp:165,r:690,role:'远程星弹',desc:'朝最靠近床头的梦团发射星弹，擅长打散瞌睡团。',period:.72,power:22},
    bear:{title:'蜂蜜熊',cost:100,hp:510,r:221,role:'拦截群拍',desc:'引来身边的梦团，双掌一拍，周围敌人一起挨打。',period:1.15,power:54},
    kitty:{title:'薄荷喵',cost:50,hp:135,r:562,role:'牵线定身',desc:'优先与熊牵线。触线破甲并定身。点「弹线」击退附近梦团，还能打断首领。',power:55},
    chick:{title:'布丁啾',cost:40,hp:106,r:0,role:'收集星星',desc:'每 12 秒收 15 星。无尽模式里，第 4 到 6 只各收 5 星，第 7 只起各收 1 星。',period:12},
    sheep:{title:'围巾羊',cost:60,hp:156,r:527,role:'范围减速',desc:'轻抖围巾，在一片区域里减速。配合棉花象，能把梦团聚在落点附近。',period:1.48,power:15},
    elephant:{title:'棉花象',cost:110,hp:218,r:705,role:'抛投群攻',desc:'抛出一团蓬松棉花，落地炸开。瞄准密集处，但跳跳团可能跑出落点。',period:1.97,power:47},
    raccoon:{title:'补丁浣熊',cost:65,hp:170,r:364,role:'修线治疗',desc:'优先缝好附近的断线。没有断线时，给伤得最重的伙伴补 36 点体力。',period:3.8},
    hedgehog:{title:'针线刺猬',cost:90,hp:154,r:614,role:'直线穿刺',desc:'瞄准最靠近床头的梦团，飞针能沿直线连穿三个目标，适合狭窄的突破口。',period:1.21,power:29}
  };
  const bots = {
    puff:{title:'瞌睡团',hp:72,desc:'迷迷糊糊飘向床头，棉花兔的星弹正合适。',speed:91,hit:18,period:1.16},
    wing:{title:'跳跳团',hp:57,desc:'蹿得快，拦在蜂蜜熊身边或让它撞上毛线。',speed:155,hit:13,period:.8},
    tank:{title:'枕头团',hp:210,desc:'枕套挡住大部分伤害。碰上毛线，或先后被两种攻击击中，就会破甲。',speed:80,hit:34,period:1.32},
    snip:{title:'剪线团',hp:146,desc:'读秒后剪断最长的线 9 秒。短线每波能扛一剪，弹线能打断，浣熊能修。',speed:85,hit:25,period:1.12},
    thief:{title:'偷星团',hp:92,desc:'一进场就偷走最多 20 星。赶在它钻进被窝前打散它，就能拿回全部星星。',speed:139,hit:17,period:.91},
    boss:{title:'噩梦团',hp:1020,desc:'和枕头团一样怕破甲。蓄力扯被角时，用弹线或星星雨打断。半血后吹起月风。',speed:80,hit:58,period:1.4}
  };
  // The strings describe entrances, never board positions. Timing and heights
  // are generated separately so threats can approach from the full edge.
  const levels=[
    {title:'晚安小床',tip:'把棉花兔放在床铺中间，再在身后放布丁啾收星。攒够 75 星就能再请一只兔。',waves:[
      [2.86,'ppppppppp'],[1.95,'ppppppppppppppp']]},
    {title:'枕头山丘',tip:'右边的跳跳团冲刺加快 40%。让蜂蜜熊守在兔子前方，一掌拍到好几团。',waves:[
      [2.42,'ppwppwppwp'],[1.8,'wppwwppwpwpwpp'],[1.52,'wwppwpwppwwppwwppw']]},
    {title:'毛线森林',tip:'把薄荷喵放在兔子下方。梦团靠近金线时，点「弹线」把它们弹回去。',waves:[
      [2.7,'pppppppwp'],[1.86,'wptpwpptwwptpp'],[1.58,'ptwptwwpptwpwtpwwp']]},
    {title:'薄雾窗台',tip:'雾里星弹只能飞 480。把兔子往前放，熊守中间，用毛线拦两侧。',waves:[
      [2.56,'ppwppppwp'],[1.82,'pwppwtppwptw'],[1.59,'ptpwptwwptppwtp'],[1.3,'wptpwtpwptwwpttpwwtp']]},
    {title:'月光钟楼',tip:'噩梦团会扯动被角。留一根毛线或 50 星，等它蓄力再打断。',waves:[
      [2.1,'ppwppwpwp'],[1.67,'wpptpwppwtwwp'],[1.41,'tppwpwtwpptwwptp'],[1.26,'wttwppwtwwtppwwtwp'],[1.15,'pwptpwbtwppwwptwtpwptw']]}
  ];
  const hints=[
    ['波间奖励 30 星，伙伴也恢复了体力。再请一只兔子，分头照看上下两边。'],
    ['让蜂蜜熊守在中间，把上下两侧的跳跳团拦到一起。','伙伴靠得太近，另一侧就容易漏掉。也可以留 50 星下星星雨。'],
    ['枕头团来了！碰到毛线就会破甲，兔子和熊接力攻击也能拆掉枕套。','把两只薄荷喵放在熊的上下两边，就能同时守住两头。'],
    ['把熊往兔子前面放一点，让它把梦团留下来。','从雾里冲来的梦团最怕撞线。在熊旁边加两只薄荷喵。','补好断掉的毛线，留 50 星。梦团聚在一起时，星星雨最划算。'],
    ['让蜂蜜熊站在中间。每过一波，伙伴都会恢复体力。','用两根毛线保护蜂蜜熊，别让枕头团撞到后排。','给熊身后多留一只棉花兔，别忘了补上空出来的位置。','噩梦团从中间来！看准蓄力提示，用弹线或星星雨打断。半血后小心月风。']
  ];
  const party=[[1.6,'pwpwppwwppwpw'],[1.1,'wwptppwwtwwptppwppw'],[.89,'wptpwttwwtpwppwwtptwwpptw']];
  const riddle=[[1.76,'ptwwpwtwptwpwptp']];
  const marathon=[...levels[1].waves.slice(0,2),...levels[2].waves.slice(1),...levels[4].waves.slice(2)];
  const medals=[
    {name:'轻装上阵',goal:'最多同时上场两只伙伴，满心通关',test:g=>g.hearts===3&&g.stats.team<=2},
    {name:'兔子当家',goal:'不让蜂蜜熊参战，满心通关',test:g=>g.hearts===3&&!g.stats.bear},
    {name:'一弹双响',goal:'一次弹线击中至少两只梦团并通关',test:g=>g.stats.volley>=2},
    {name:'雾里相守',goal:'没有伙伴被打散，满心通关',test:g=>g.hearts===3&&!g.stats.wreck},
    {name:'护被高手',goal:'打断扯被角，击退噩梦团并通关',test:g=>g.stats.stops&&g.stats.boss},
    {name:'一线两端',goal:'只用一根线，绊住上下两侧的跳跳团并通关',test:g=>g.stats.sides===3&&g.stats.lines===1}
  ];
  const windTime=6.6;
  const book=typeof NightBook!=='undefined'?NightBook:require('./world.js');
  const squadModes=['sewing','survival','endless'];
  const canChoose=(m,s=0)=>squadModes.includes(m)||m==='story'&&s>=3;
  const standard=['bunny','bear','kitty','chick'];
  const defaultCrew=[...standard,'raccoon'];
  const validCrew=arr=>Array.isArray(arr)&&arr.length===5&&new Set(arr).size===5&&
    [...arr].every(k=>typeof k==='string'&&Object.hasOwn(kit,k))&&arr.some(k=>k!=='kitty'&&kit[k].power);
  const sewing=[
    [1.88,'ppwppwpwpwpw'],[1.61,'pcwppwtpwpctwwp'],[1.29,'vppwvptwpvwtwpvtwp'],
    [.95,'twcwvtvbtvtcwttwvvwtwt']
  ];
  const lessons=[
    '点薄荷喵选「改牵」。两线交叉织出星结，靠近的梦团额外受 48 点伤害。',
    '剪线团盯上最长的线。弹线能打断，短线每波能扛一剪，浣熊能缝补。',
    '偷星团出现了！赶在它钻进被窝前打散它，追回被偷走的星星。',
    '噩梦团带队来了！留着弹线或 50 星，打断它扯被角。'
  ];
  const suits={p:'puff',w:'wing',t:'tank',b:'boss',c:'snip',v:'thief'};
  const threads={
    bunny:['星火','触线多受 20 点伤害','#f0799f'],
    bear:['护心','触线为熊回 18 体力','#f19736'],
    chick:['拾星','每团首次触线赚 4 星','#dfb33c'],
    sheep:['霜花','定身结束后继续减速','#78acd8'],
    elephant:['棉团','溅射附近的梦团','#9c7de6'],
    raccoon:['补丁','断线后 1.5 秒接回','#57b9a3'],
    hedgehog:['针脚','再定身 0.8 秒','#d37547']
  };
  book.extend(kit,bots,levels,suits,threads);
  const knotRadius=166,shortLength=300,cutTime=5.4;
  const short=(a,b)=>distance(a,b)<=shortLength;
  // Only interior crossings count. Sharing an anchor does not create a knot.
  function starKnots(cords){
    const knots=[];
    for(let i=0;i<cords.length;i++)for(let j=0;j<i;j++){
      const [a,b]=cords[i],[p,q]=cords[j];
      const dx=b.x-a.x,dy=b.y-a.y,h=q.x-p.x,v=q.y-p.y;
      const det=dx*v-dy*h;
      if(!det)continue;
      const t=((p.x-a.x)*v-(p.y-a.y)*h)/det;
      const r=((p.x-a.x)*dy-(p.y-a.y)*dx)/det;
      if(t<=0||t>=1||r<=0||r>=1)continue;
      const x=a.x+dx*t,y=a.y+dy*t;
      if(!knots.some(o=>Math.hypot(o.x-x,o.y-y)<32))knots.push({x,y,ends:[a,b,p,q]})
    }
    return knots
  }
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const spacing={x:130,y:1.16};
  function linkPairs(units){
    const cords=[];
    for(const cat of units){
      if(cat.kind!=='kitty')continue;
      if(cat.tie&&units.includes(cat.tie)&&distance(cat,cat.tie)<=cat.r){
        cords.push([cat,cat.tie]);continue
      }
      let target=null,score=Infinity;
      for(const u of units){
        if(u.kind==='kitty')continue;
        const d=distance(u,cat),cost=d-(u.kind==='bear'?600:0);
        if(d<=cat.r&&cost<score){target=u;score=cost}
      }
      if(target)cords.push([cat,target]);
    }
    return cords;
  }
  function cross(a,b,p,r=104){
    const dx=b.x-a.x,dy=b.y-a.y;
    const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy)));
    return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy)<r;
  }
  function infinite(index){
    const n=index+1;
    let score='';
    for(let i=0;i<Math.min(34,8+2*n);i++){
      const roll=(i*47+n*23+i*i*3)%101;
      score+=n>=3&&roll<Math.min(47,8+n*3)?'t':roll>65?'w':'p';
    }
    if(n%5===0)score=score.slice(0,5)+'b'+score.slice(5);
    if(n%10===0)score+='b';
    return [Math.max(.88,2.49-index*.19),score];
  }
  function need(cost,energy){return energy<cost?'还差 '+(cost-energy)+' 颗星星':''}
  class Run {
    constructor(mode='story',stage=0,signal=()=>{},seed=0,crew=null){
      this.seed=seed>>>0;
      this.pulseCool=0;this.squad=canChoose(mode,stage);this.reverse=mode==='reverse';this.suit=suits;
      this.knots=[];this.pairs=[];
      this.teamStats={knots:0,cuts:0,saves:0,repairs:0,stolen:0,returned:0};
      this.stats={team:0,bear:false,volley:0,wreck:0,stops:0,boss:0,sides:0,broken:0};
      this.medalId=mode==='story'&&stage<5?stage:mode==='puzzle'?5:-1;
      this.mode=mode;this.stage=Number.isInteger(stage)&&levels[stage]?stage:0;
      this.signal=signal;
      const scene=levels[this.stage];
      this.pattern=mode==='story'?scene.pattern:'';
      this.plan={reverse:[[1,'']],rescue:book.waves(1.73,'ppwpwppwptwp|ttwppwpwsppwtwp'),random:book.waves(1.84,'pppwppwwpp|ptwtwwpsppww|twwewwtpsptwtw'),sewing,story:scene.waves,mini:party,puzzle:riddle,survival:marathon,endless:null}[mode];
      this.count=this.plan?this.plan.length:Infinity;
      this.tip={
        random:'随机五位伙伴，打完三波。重试保留阵容，重新选关可换一袋。',
        rescue:'38 秒内，在两名被困伙伴身边 310 内布防，再点他们救援。守住余下梦团。',
        reverse:'50 秒内突破三次。右侧紫区派兵，下侧离熊更远。点冲刺加速。',sewing:lessons[0],story:scene.tip,mini:'星星派对！没有定时补给，每打散一团就拿到 12 星。赶快增援。',
        puzzle:'只有 225 星，迎战后锁定布防和技能。试试拉一根长线，拦住两侧的跳跳团。',
        survival:'连续守住七波，中间不停战。每十秒补给 15 星，边打边增援。',
        endless:'每五波，噩梦团带队突袭一侧。整备时先看右侧的来袭方向。'
      }[mode];
      const allowed=mode==='story'?book.pool(this.stage):Object.keys(kit);
      this.options=this.reverse?Object.keys(book.invasions):mode==='rescue'?['bunny','bear','kitty','chick','sheep']:mode==='random'?book.roll(this.seed):mode==='story'&&this.stage<2?(this.stage?['bunny','bear','chick']:['bunny','chick']):
        mode==='mini'||mode==='puzzle'?['bunny','bear','kitty']:this.squad?
          (validCrew(crew)&&crew.every(k=>allowed.includes(k))?[...crew]:mode==='story'?book.preferred(this.stage):[...defaultCrew]):[...standard];
      this.phase='plan';this.time=0;this.index=0;this.energy=mode==='puzzle'?225:mode==='sewing'?225:mode==='random'?205:mode==='story'&&stage>=3?(scene.energy||155):125;
      this.hearts=3;this.kills=0;this.cool=0;this.gift=this.reverse?5:10;
      this.units=[];this.foes=[];this.shots=[];this.cords=[];
      this.setup();this.prepare();
    }
    prepare(){
      let [gap,line]=this.plan?this.plan[this.index]:infinite(this.index);
      const puzzle=this.mode==='puzzle';
      if(this.mode==='sewing')this.tip=this.options.includes('kitty')?lessons[this.index]:
        ['选好伙伴，先在被面中间拦住第一批。前三波之间各奖励 65 星。',
         '剪线团没线可剪，仍会向床头推进。用两种攻击接力拆开枕套。',lessons[2],
         '噩梦团来了！用两种攻击接力破甲，留 50 星打断扯被角。'][this.index];
      if((this.mode==='survival'||this.mode==='endless')&&this.index>=2){
        // Replace basic spawns, preserving spacing and every boss.
        let p=0;
        line=line.replace(/p/g,()=>++p===2?'c':p===4?'v':'p')
      }
      if(this.mode==='story'&&this.index>0)this.tip=hints[this.stage]?.[this.index-1]||levels[this.stage].tip;
      this.onSpool=false;this.elapsed=0;this.cursor=0;this.removed=0;
      // A seeded flank, visible during planning. New games get a fresh seed,
      // retry keeps it, so the same defence can be refined.
      const roll=(Math.imul(this.seed^(this.seed>>>16),1664525)+Math.imul(this.index+1,2654435761))>>>0;
      this.flank=this.mode==='endless'&&(this.index+1)%5===0?(roll&0x80000000?'上':'下'):'';
      if(this.mode==='endless'&&this.index)this.tip=this.flank?
        '这波主攻'+this.flank+'侧，先补好缺口。留'+(this.hasPulse?'弹线或 50 星':' 50 星')+'打断扯被角。':
        '下一波还有 '+line.length+' 只梦团。整备期间可以全额收回伙伴。';
      this.queue=Array.from(line,(letter,i)=>{
        let y=385+(i*249+this.index*137+this.stage*49+i*i*19)%407;
        if(this.index===0&&i<3)y=[578,473,684][i];
        if(this.flank&&(i+roll)%3!==2)y=(this.flank==='上'?398:635)+(i*67+roll)%137;
        if(letter==='b')y=589;
        if(puzzle)y=[415,728,605,424,753,571,437,706][i%8];
        // A short opening cluster makes the first gold-line volley readable.
        const at=this.mode==='story'&&this.stage===2&&!this.index?
          [0,.4,.8,1.2,11,14,17,20,23][i]:i*gap;
        return {kind:suits[letter],y,at,drift:letter==='b'||puzzle?0:Math.sin(i*13.29+this.index*2.4)*67}
      });
      this.formation();
    }
    get preview(){
      const cutoff=this.phase==='plan'?7:this.elapsed+3.5;
      if(this.phase==='lost'||this.phase==='won')return [];
      return this.queue.slice(this.cursor).filter(o=>o.at<=cutoff).map(({kind,y,side,x})=>({kind,y,side,x}));
    }
    get medal(){return medals[this.medalId]}
    get wonMedal(){return this.phase==='won'&&!!this.medal?.test(this)}
    get collecting(){return this.mode!=='puzzle'&&this.mode!=='mini'}
    get supplyLeft(){return this.reverse?this.limit-this.time:this.collecting?Math.max(0,this.queue.at(-1).at+45-this.elapsed):Infinity}
    get warning(){return this.foes.find(f=>f.wind>0&&f.hp>0)}
    get gale(){return this.foes.some(f=>f.enraged&&f.hp>0)}
    get progress(){return this.reverse?(3-this.hearts)/3:this.removed/this.queue.length}
    get active(){return this.phase==='plan'||this.phase==='live'}
    radius(kind){return kind==='bunny'&&this.mode==='story'&&this.stage===3?480:kit[kind].r}
    harvest(rank){
      return this.mode!=='endless'||rank<=3?15:rank<=6?5:1
    }
    get nextPay(){return this.harvest(1+this.units.filter(u=>u.kind==='chick').length)}
    get cutting(){return this.foes.find(f=>f.hp>0&&f.cutting>0)}
    get pointCost(){if(this.reverse)return Math.min(...this.options.map(k=>this.cost(k)));return Math.min(...this.options.filter(k=>kit[k].power&&k!=='kitty').map(k=>kit[k].cost))}
    get defended(){return this.reverse?this.foes.length>0:this.cords.length>0||this.units.some(u=>!u.captive&&u.kind!=='kitty'&&kit[u.kind].power)}
    pair(cat){return this.pairs.find(([a])=>a===cat)}
    tie(cat,partner){
      if(!this.active||!this.squad||cat?.kind!=='kitty'||!this.units.includes(cat))return '请选择薄荷喵';
      if(cat.fray>0)return '断线修好后才能改牵';
      if(partner!==null){
        if(partner.captive||!this.units.includes(partner)||partner.kind==='kitty')return '请选择一位非猫伙伴';
        if(distance(cat,partner)>cat.r)return '伙伴太远了，请选圈内的伙伴'
      }
      cat.links=[];cat.tie=partner;this.rethread();
      this.signal('tie',cat,partner);return ''
    }
    rethread(){
      for(const u of this.units)if(u.tie&&!this.units.includes(u.tie))u.tie=null;
      this.pairs=linkPairs(this.units.filter(v=>!v.captive));
      this.cords=this.pairs.filter(([a])=>!a.fray&&!a.net);this.weave();
      this.knots=this.squad?starKnots(this.cords):[];
      for(const f of this.foes)if(f.cutting>0&&!this.cords.some(([a,b])=>f.scissors===a&&f.anchor===b)){
        f.cutting=0;
        // Retarget only after a full new warning.
        f.rethink=1.5
      }
      let n=0;
      for(const u of this.units)if(u.kind==='chick')u.amount=this.harvest(++n);
    }
    noteTeam(){
      this.stats.team=Math.max(this.stats.team,this.units.length);
      this.stats.bear ||=this.units.some(u=>u.kind==='bear')
    }
    neighbor(x,y){return this.units.find(u=>Math.hypot(u.x-x,(u.y-y)*spacing.y)<spacing.x)}
    get teaching(){return this.mode==='story'&&this.stage===0&&this.phase==='plan'&&!this.index&&!this.units.length}
    get canRain(){return this.phase==='live'&&this.mode!=='puzzle'&&this.foes.some(f=>f.x<=1920)}
    check(kind,x,y){
      if(!this.active)return '这一夜已经结束';
      if(this.mode==='puzzle'&&this.phase==='live')return '解谜开战后不能更换布防';
      if(!this.options.includes(kind))return '这位伙伴还没加入';
      if(this.reverse&&!this.installing){
        if(!Number.isFinite(x)||!Number.isFinite(y)||x<1300||x>1810||y<370||y>795)return '请点右侧紫色入场区';
        if(this.foes.some(f=>distance(f,{x,y})<86))return '这里已有梦团，挪开一点';
        return need(this.cost(kind),this.energy)
      }
      if(this.blocks.some(b=>distance(b,{x,y})<142))return '积木挡住了，换个位置';
      if(this.flood(x,y)&&kind!=='seal')return '水面只有浮圈海豹能直接站稳';
      if(!Number.isFinite(x)||!Number.isFinite(y)||x<310||x>1220||y<370||y>795)return '请放在床铺布防区内';
      if(this.neighbor(x,y))return '伙伴挤在一起了，挪开一点';
      if(this.foes.some(f=>Math.hypot(f.x-x,f.y-y)<104))return '这里有梦团，换个地方';
      return need(kit[kind].cost,this.energy);
    }
    build(kind,x,y){
      const reason=this.check(kind,x,y);
      if(reason)return reason;
      if(this.reverse&&!this.installing){
        this.energy-=this.cost(kind);this.enter({x,y,kind,drift:0});this.signal('build',this.foes.at(-1));return ''
      }
      const k=kit[kind],u={kind,x,y,hp:k.hp,maxHp:k.hp,r:this.radius(kind),fire:0,hurt:0,slow:0,timer:kind==='chick'?12:0};
      this.units.push(u);this.energy-=k.cost;
      this.rethread();if(this.phase==='live')this.noteTeam();if(!this.installing)this.signal('build',u);return '';
    }
    refund(u){if(this.reverse)return this.cost(u.kind)||0;return Math.floor(kit[u.kind].cost*(this.phase==='plan'?1:.5))}
    scrap(u){
      if(!this.active)return '这一夜已经结束';
      if(this.mode==='puzzle'&&this.phase==='live')return '解谜开战后不能更换布防';
      if(u.captive)return '伙伴还在沉睡';
      if(this.reverse){
        if(this.phase!=='plan'||!this.foes.includes(u))return '开战后无法撤回梦团';
        this.energy+=this.refund(u);this.foes.splice(this.foes.indexOf(u),1);return ''
      }
      const i=this.units.indexOf(u);
      if(i<0)return '这位伙伴已经离开';
      this.energy+=this.refund(u);this.units.splice(i,1);this.rethread();return '';
    }
    start(){
      if(this.phase!=='plan')return '已经开始守夜';
      if(!this.defended)return this.reverse?'先在右侧派出梦团':'先放一位能攻击的伙伴，或牵好毛线';
      this.stats.lines=this.cords.length;
      this.phase='live';this.noteTeam();this.signal('start',{});return '';
    }
    // A single activation can affect each foe only once, even at intersections.
    get hasPulse(){return this.mode!=='puzzle'&&this.options.includes('kitty')}
    get pulseRange(){return this.mode==='story'&&this.stage===2?310:208}
    onLine(f){return !f.air&&!f.hidden&&this.edges.some(([a,b])=>cross(a,b,f,this.pulseRange))}
    get pulseTargets(){
      if(!this.hasPulse||this.phase!=='live'||this.pulseCool||!this.cords.length)return [];
      return this.foes.filter(f=>f.wind>0||f.cutting>0||this.onLine(f))
    }
    get canPulse(){return this.pulseTargets.length>0}
    pulse(){
      if(!this.hasPulse||this.phase!=='live')return '迎战后有毛线才能弹线';
      if(this.pulseCool>0)return '弹线还要等 '+Math.ceil(this.pulseCool)+' 秒';
      if(!this.cords.length)return '让薄荷喵靠近伙伴，先牵好线';
      const targets=this.pulseTargets;
      if(!targets.length)return '等梦团靠近毛线，或首领开始蓄力';
      this.pulseCool=18;
      this.stats.volley=Math.max(this.stats.volley,targets.length);
      this.signal('pulse',{count:targets.length});
      for(const [a] of this.cords)a.fire=1;
      for(const f of targets){
        this.interrupt(f);
        f.slow=Math.max(1.35,f.slow);
        if(!f.major){f.recoil=106;this.release(f)}
        this.unstitch(f);this.damage(f,42);
      }
      this.sweep();return ''
    }
    interrupt(f){
      if(f.cutting>0){
        f.cutting=0;f.snipped=true;this.teamStats.saves++;
        this.signal('spared',f)
      }
      if(!f.wind)return;
      f.wind=0;f.slow=Math.max(f.slow,1.8);
      this.stats.stops++;this.signal('interrupt',f)
    }
    rain(){
      if(this.reverse)return this.surge();
      if(this.mode==='puzzle')return '这一夜不能使用星星雨';
      if(this.phase!=='live')return '开战后才能下星星雨';
      if(this.cool>0)return '星星雨还要等 '+Math.ceil(this.cool)+' 秒';
      if(this.energy<50)return need(50,this.energy);
      if(!this.canRain)return '等梦团进入画面再下星星雨';
      this.energy-=50;this.cool=24;this.signal('rain',{});
      for(const f of [...this.foes])if(f.x<=1920){this.interrupt(f);this.damage(f,152)}
      this.sweep();return '';
    }
    enter(o){
      const k=bots[o.kind],scale=this.mode==='endless'?1+Math.pow(Math.max(0,this.index-2),1.44)*.065:1;
      const hp=Math.round(k.hp*scale*(this.reverse?1.27:1));
      const armored=o.kind==='boss'||o.kind==='tank';
      this.foes.push({kind:o.kind,armored,x:o.x??2010,y:o.side?(o.side===1?901:235):o.y,side:o.side,major:book.captains.includes(o.kind),air:o.kind==='balloon',hidden:o.kind==='dig',mirror:o.kind==='mirror'?3:0,base:o.y,drift:o.drift,hp,maxHp:hp,fire:0,hurt:0,slow:0,timer:0,touched:new Set()});
    }
    unstitch(f){
      if(!f.armored)return;
      f.armored=false;this.stats.broken++;
      this.signal('break',f)
    }
    strike(f,kind,u){
      if(!f.hp)return;
      if(f.mirror&&u&&u.x<f.x&&['bunny','hedgehog','seal'].includes(kind)){
        f.mirror--;if(!this.guard(u,f))this.injure(u,22);this.signal('strip',f,u);return
      }
      if(f.armored){
        if(f.first&&f.first!==kind)this.unstitch(f);
        else f.first=kind;
      }
      this.damage(f,f.armored?(kind==='bear'?16:7):kit[kind].power);
    }
    damage(f,n){
      if(f.hp<=0)return;
      f.hp=Math.max(0,f.hp-n);f.hurt=1;
      this.signal('hit',f);
      if(f.hp===0){
        this.kills++;if(!f.extra)this.removed++;this.fallen(f);
        if(f.kind==='boss')this.stats.boss++;
        if(f.loot){
          this.energy+=f.loot;this.teamStats.returned+=f.loot;
          this.signal('returnStars',f);f.loot=0
        }
        if(this.mode==='mini'){this.energy+=12;this.signal('supply',{})}
        this.signal('kill',f);
      }
    }
    bossStep(f,dt){
      if(!f.cast&&f.x<=1760){
        f.cast=true;f.wind=windTime;
        const crowd=this.foes.filter(u=>u!==f&&u.hp>0&&u.x<=1920);
        f.flank=crowd.filter(u=>u.y<585).length*2>=crowd.length?'上':'下';
        this.signal('charge',f);
      }
      if(f.wind>0){
        f.wind=Math.max(0,f.wind-dt-1e-12);
        if(!f.wind){
          this.signal('pull',f);
          for(const u of this.foes)if(u.hp>0&&u.kind!=='boss'&&u.x<=1920&&
            (u.y<585)===(f.flank==='上'))u.tug=1.6;
        }
      }
      if(!f.enraged&&f.hp<=f.maxHp*.5){
        f.enraged=true;this.signal('gale',f)
      }
    }
    special(f,dt){
      if(f.kind==='thief'&&!f.grabbed&&f.x<=1770){
        f.grabbed=true;f.loot=Math.min(20,this.energy);this.energy-=f.loot;
        this.teamStats.stolen+=f.loot;
        if(f.loot)this.signal('steal',f)
      }
      if(f.kind!=='snip'||f.snipped||f.x>1760)return;
      if(f.rethink>0){f.rethink-=dt;return}
      if(!f.cutting){
        if(!this.cords.length)return;
        const [a,b]=this.cords.reduce((x,y)=>distance(...y)>distance(...x)?y:x);
        f.scissors=a;f.anchor=b;f.cutting=cutTime;
        this.signal('aim',f,a)
      }
      f.cutting=Math.max(0,f.cutting-dt-1e-12);
      if(f.cutting)return;
      f.snipped=true;
      const a=f.scissors,b=f.anchor;
      if(!a.hp||!b.hp||a.fray>0)return;
      if(short(a,b)&&!a.resisted){
        a.resisted=true;this.teamStats.saves++;this.signal('guarded',a);return
      }
      a.fray=b.kind==='raccoon'?1.5:9;
      this.teamStats.cuts++;this.signal('cut',a,b);this.rethread()
    }
    lineHit(f,a,b,golden){
      const type=this.squad?b.kind:'';
      let damage=golden?85:kit.kitty.power;
      f.touched.add(a);a.fire=1;
      f.slow=Math.max(f.slow,(golden?2.6:1.8)+(type==='hedgehog'?.8:0));
      if(type==='bunny')damage+=20;
      if(type==='bear')b.hp=Math.min(b.maxHp,b.hp+18);
      if(type==='chick'&&!f.wish){
        f.wish=true;this.energy+=4;this.signal('wish',b)
      }
      if(type==='sheep')f.chill=f.slow+3;
      if(type==='elephant')for(const other of this.foes){
        if(other!==f&&other.hp>0&&distance(f,other)<155)this.damage(other,26)
      }
      if(this.squad)this.threadMagic(f,a,b);this.unstitch(f);this.signal('snag',f,a);this.damage(f,damage)
    }
    move(f,dt){
      if(f.hp<=0)return;
      if(f.side){
        const d=f.base-f.y;
        if(Math.abs(d)>3){f.y+=Math.sign(d)*Math.min(Math.abs(d),dt*153);return}
        f.y=f.base;f.side=0
      }
      if(f.kind==='boss')this.bossStep(f,dt);
      else if(book.enemies[f.kind])this.tricks(f,dt);
      if(f.kind==='snip'||f.kind==='thief')this.special(f,dt);
      if(f.chill>0)f.chill=Math.max(0,f.chill-dt);
      if(f.recoil>0){
        const hop=Math.min(f.recoil,dt*430);
        f.x+=hop;f.recoil-=hop
      }
      if(f.tug>0)f.tug=Math.max(0,f.tug-dt);
      if(f.slow>0)return;
      const k=bots[f.kind];
      let aim=null,priority=Infinity;
      for(const u of this.units){
        if(f.hidden||f.air||u.captive||u.hp<=0||u.x>f.x+4)continue;
        const d=distance(f,u),isBear=u.kind==='bear';
        if(d>(isBear?kit.bear.r:112))continue;
        const cost=d-(isBear?225:0);
        if(cost<priority){priority=cost;aim=u}
      }
      if(aim&&distance(f,aim)<=99){
        if(f.timer<=0){
          f.fire=1;f.timer=k.period;aim.hurt=1;aim.hp=Math.max(0,aim.hp-k.hit);
          this.signal('hit',aim);
          if(!aim.hp){this.stats.wreck++;this.signal('wreck',aim)}
        }
        return;
      }
      const dx=aim?f.x-aim.x:150;
      const dy=aim?aim.y-f.y:f.base+f.drift*Math.sin((2010-f.x)*.0032)-f.y;
      // Use normal movement for the rush so bears, snares and the pillow
      // still use the same collision checks at all playback speeds.
      let factor=(f.tug>0?2.35:f.rush>0?1.6:1)*this.factor(f);
      if(f.chill>0)factor*=.48;
      if(this.mode==='story'&&this.stage===1&&f.kind==='wing'&&f.x>1400)factor*=1.4;
      if(!f.major&&this.gale)factor*=1.28;
      const step=k.speed*factor*dt/(Math.hypot(dx,dy)||1);
      f.x-=dx*step;f.y=Math.min(796,Math.max(373,f.y+dy*step));
      if(f.x<=221){
        f.hp=0;this.hearts--;if(!f.extra)this.removed++;if(f.bag)this.stats.wreck++;
        this.lastLeak={kind:f.kind,y:f.y,wave:this.index+1};
        this.signal('leak',f);return;
      }
      if(f.hidden||f.air)return;this.webTouch(f);if(!f.hp)return;
      if(!f.knotted)for(const knot of this.knots){
        if(knot.ends.every(u=>u.hp>0)&&distance(f,knot)<knotRadius){
          f.knotted=true;this.teamStats.knots++;this.signal('knot',knot);
          this.unstitch(f);this.damage(f,48);
          if(!f.hp)return;
          break
        }
      }
      for(const [a,b] of this.cords){
        if(a.hp<=0||b.hp<=0||f.touched.has(a)||!cross(a,b,f))continue;
        const golden=this.mode==='story'&&this.stage===2;
        if(this.mode==='puzzle'&&this.cords.length===1&&f.kind==='wing'){
          this.stats.sides|=f.base<520?1:f.base>650?2:0
        }
        this.lineHit(f,a,b,golden);if(!f.hp)break;
      }
    }
    act(u){
      if(u.timer>0||u.kind==='kitty'||u.captive||u.net)return;
      if(book.friends[u.kind])return this.castFriend(u,kit[u.kind]);
      const k=kit[u.kind];
      if(u.kind==='chick'){
        if(!this.supplyLeft)return;
        this.energy+=u.amount;this.ledger.paid+=u.amount;u.timer=k.period;u.fire=1;this.signal('pay',u);return;
      }
      if(u.kind==='raccoon'){
        const friends=this.units.filter(v=>v.hp>0&&v!==u&&distance(u,v)<=u.r);
        const friend=friends.find(v=>v.net||v.fray>0&&!v.spent)||friends.filter(v=>v.hp<v.maxHp).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0];
        if(!friend)return;
        u.fire=1;u.timer=k.period;
        if(friend.net){friend.net=0;this.rethread();this.signal('mend',friend,u)}else if(friend.fray>0&&!friend.spent){
          friend.fray=0;this.teamStats.repairs++;this.rethread();this.signal('mend',friend,u)
        }else{
          friend.hp=Math.min(friend.hp+36,friend.maxHp);this.signal('patch',friend,u)
        }
        return
      }
      const targets=this.foes.filter(f=>this.visible(u,f));
      if(!targets.length)return;
      u.fire=1;u.timer=k.period;this.signal('fire',u);
      if(u.kind==='bear'){
        for(const f of targets)this.strike(f,'bear');
      }else{
        const target=targets.find(v=>v===this.marked)||targets.reduce((a,b)=>a.x<b.x?a:b);
        if(u.kind==='sheep'){
          this.signal('frost',target,u);
          for(const f of this.foes)if(f.hp&&!f.hidden&&distance(f,target)<145){f.chill=Math.max(f.chill||0,2.55);this.strike(f,u.kind)}
        }else if(u.kind==='elephant'){
          const pile=targets.map(f=>[f,targets.filter(v=>distance(f,v)<140).length]);
          const [aim]=pile.sort((a,b)=>b[1]-a[1]||a[0].x-b[0].x)[0];
          this.shots.push({lob:true,x:u.x,y:u.y-100,sx:u.x,sy:u.y-100,tx:aim.x,ty:aim.y,age:0})
        }else if(u.kind==='hedgehog'){
          const dx=target.x-u.x,dy=target.y-u.y,l=Math.hypot(dx,dy)||1;
          const range=targets.map(f=>({f,dot:((f.x-u.x)*dx+(f.y-u.y)*dy)/l,
             side:Math.abs((f.x-u.x)*dy-(f.y-u.y)*dx)/l}));
          const pierced=range.filter(q=>q.dot>=0&&q.side<=87).sort((a,b)=>a.dot-b.dot).slice(0,3);
          this.signal('needle',u,pierced.at(-1).f);
          for(const q of pierced)this.strike(q.f,u.kind,u)
        }else this.shots.push({x:u.x,y:u.y-114,unit:u,target});
      }
    }
    fly(dt){
      this.shots=this.shots.filter(s=>{
        if(s.lob){
          s.age+=dt;
          const p=Math.min(1,s.age/.56);s.x=s.sx+(s.tx-s.sx)*p;
          s.y=s.sy+(s.ty-54-s.sy)*p-175*Math.sin(Math.PI*p);
          if(p<1)return true;
          this.signal('cotton',{x:s.tx,y:s.ty});
          for(const f of this.foes)if(f.hp&&!f.hidden&&Math.hypot(f.x-s.tx,f.y-s.ty)<157)this.strike(f,'elephant');
          return false
        }
        const f=s.target;if(!f.hp)return false;
        const dx=f.x-s.x,dy=f.y-76-s.y;
        const d=Math.hypot(dx,dy),step=dt*1070;
        if(d<=step+18){
          this.strike(f,s.kind||'bunny',s.unit);return false;
        }
        s.x+=dx*step/d;s.y+=dy*step/d;return true;
      });
    }
    finish(result){
      this.phase=result;this.shots=[];this.signal(result,{});
    }
    sweep(){
      this.foes=this.foes.filter(f=>f.hp>0);
      if(this.units.some(u=>!u.hp)){
        this.units=this.units.filter(u=>u.hp>0);this.rethread();
      }
      if(this.reverse){if(!this.hearts)this.finish('won');else if(this.time>=this.limit)this.finish('lost');return}
      if(this.mode==='rescue'&&this.saved<2&&this.time>=this.limit){this.finish('lost');return}
      if(this.hearts<=0){this.finish('lost');return}
      if(this.removed!==this.queue.length||this.foes.length)return;
      if(this.mode==='rescue'&&this.saved<2&&this.index+1===this.count)return;
      if(this.index+1===this.count){this.finish('won');return}
      this.index++;this.shots=[];this.mines=[];this.marked=null;this.prepare();
      this.energy+=this.bonus;
      for(const u of this.units){u.resisted=false;u.net=0;if(!u.spent)u.fray=0}
      this.rethread();
      if(this.mode!=='survival'){
        this.phase='plan';
        for(const u of this.units){u.hp=u.maxHp;u.hurt=u.fire=0;if(u.kind!=='chick')u.timer=0}
        if(!this.defended)this.energy=Math.max(this.energy,this.pointCost);
      }
      this.signal('clear',{});
    }
    step(dt){
      if(this.phase!=='live'||!(dt>0)||!Number.isFinite(dt))return;
      this.time+=dt;this.elapsed+=dt;this.cool=Math.max(0,this.cool-dt-1e-12);
      this.pulseCool=Math.max(0,this.pulseCool-dt-1e-12);
      if(this.collecting&&this.supplyLeft>0){
        this.gift-=dt;
        if(this.gift<=1e-8){this.gift+=this.reverse?5:10;this.energy+=this.supply;this.ledger.income+=this.supply;this.signal('supply',{amount:this.supply})}
      }
      while(this.cursor<this.queue.length&&this.queue[this.cursor].at<=this.elapsed+1e-8)this.enter(this.queue[this.cursor++]);
      this.drift(dt);
      for(const obj of this.units.concat(this.foes)){
        this.tickExtra(obj,dt);
        if(obj.fray>0){
          obj.fray=Math.max(0,obj.fray-dt-1e-12);
          if(!obj.fray){obj.spent=false;this.rethread();this.signal('restitch',obj)}
        }
        obj.timer=Math.max(0,obj.timer-dt*(obj.haste?1.55:1)-1e-12);
        obj.slow=Math.max(0,obj.slow-dt-1e-12);
        obj.hurt=Math.max(0,obj.hurt-dt*5);
        obj.fire=Math.max(0,obj.fire-dt*3.5);
      }
      for(const f of this.foes){
        this.move(f,dt);if(!this.hearts){this.sweep();return}
      }
      for(const u of this.units)if(u.hp>0)this.act(u);
      this.fly(dt);this.sweep();
    }
  }
  const rules=typeof stitchRules!=='undefined'?stitchRules:require('./mechanics.js');
  Object.assign(Run.prototype,rules({kit,bots,book,distance,cross}));
  return {Run,kit,bots,canChoose,book,levels,spacing,linkPairs,medals,windTime,squadModes,validCrew,defaultCrew,starKnots,threads,short,cutTime,knotRadius};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=FW;
