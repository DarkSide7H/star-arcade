// 绒绒守夜队 · A little theatre measured in pillow-space, 1920 × 1080.
// Run.step advances one simulation tick. Nothing in the rules reads a wall clock.
const FW = (() => {
  const kit = {
    bunny:{title:'棉花兔',cost:75,hp:165,r:690,role:'远程星弹',desc:'朝最靠近床头的梦团发射星弹，擅长打散瞌睡团。',period:.72,power:22},
    bear:{title:'蜂蜜熊',cost:100,hp:510,r:221,role:'拦截群拍',desc:'引来身边的梦团，双掌一拍，周围敌人一起挨打。',period:1.15,power:54},
    kitty:{title:'薄荷喵',cost:50,hp:135,r:562,role:'牵线定身',desc:'优先与熊牵线。每团碰到同一根线只受伤一次，定身 1.8 秒，金线 2.6 秒。',power:55},
    chick:{title:'布丁啾',cost:40,hp:106,r:0,role:'收集星星',desc:'每 12 秒捡回 15 颗星星，放在伙伴身后更安全。',period:12}
  };
  const bots = {
    puff:{title:'瞌睡团',hp:72,desc:'迷迷糊糊飘向床头，棉花兔的星弹正合适。',speed:91,hit:18,period:1.16},
    wing:{title:'跳跳团',hp:57,desc:'蹿得快，拦在蜂蜜熊身边或让它撞上毛线。',speed:155,hit:13,period:.8},
    tank:{title:'枕头团',hp:210,desc:'枕头挡掉一半星弹伤害。毛线和熊掌能穿透它。',speed:80,hit:34,period:1.32},
    boss:{title:'噩梦团',hp:1020,desc:'星弹只能造成一半伤害。让熊吸引它，接连布下毛线。',speed:80,hit:58,period:1.4}
  };
  // The strings describe entrances, never board positions. Timing and heights
  // are generated separately so threats can approach from the full edge.
  const levels=[
    {title:'晚安小床',tip:'把棉花兔放在床铺中间，再在身后放布丁啾收星。攒够 75 星就能再请一只兔。',waves:[
      [2.86,'ppppppppp'],[1.95,'ppppppppppppppp']]},
    {title:'枕头山丘',tip:'右边的跳跳团冲刺加快 40%。让蜂蜜熊守在兔子前方，一掌拍到好几团。',waves:[
      [2.42,'ppwppwppwp'],[1.8,'wppwwppwpwpwpp'],[1.52,'wwppwpwppwwppwwppw']]},
    {title:'毛线森林',tip:'在伙伴上方或下方放薄荷喵。这里的金线威力更强，还能让枕头团停住 2.6 秒。',waves:[
      [2.7,'ppwppppwp'],[1.86,'wptpwpptwwptpp'],[1.58,'ptwptwwpptwpwtpwwp']]},
    {title:'薄雾窗台',tip:'雾里星弹只能飞 480。把兔子往前放，熊守中间，用毛线拦两侧。',waves:[
      [2.56,'ppwppppwp'],[1.82,'pwppwtppwptw'],[1.59,'ptpwptwwptppwtp'],[1.3,'wptpwtpwptwwpttpwwtp']]},
    {title:'月光钟楼',tip:'噩梦团会吹起月风，让同伴加速。让熊守住中央，等梦团扎堆再下星星雨。',waves:[
      [2.1,'ppwppwpwp'],[1.67,'wpptpwppwtwwp'],[1.41,'tppwpwtwpptwwptp'],[1.26,'wttwppwtwwtppwwtwp'],[1.15,'pwptpwbtwppwwptwtpwptw']]}
  ];
  const hints=[
    ['波间奖励 30 星，伙伴也恢复了体力。再请一只兔子，分头照看上下两边。'],
    ['让蜂蜜熊守在中间，把上下两侧的跳跳团拦到一起。','伙伴靠得太近，另一侧就容易漏掉。也可以留 50 星下星星雨。'],
    ['让熊靠前，兔子在后。金线能穿透枕头，优先拦住枕头团。','把两只薄荷喵放在熊的上下两边，就能同时守住两头。'],
    ['把熊往兔子前面放一点，让它把梦团留下来。','从雾里冲来的梦团最怕撞线。在熊旁边加两只薄荷喵。','补好断掉的毛线，留 50 星。梦团聚在一起时，星星雨最划算。'],
    ['让蜂蜜熊站在中间。每过一波，伙伴都会恢复体力。','用两根毛线保护蜂蜜熊，别让枕头团撞到后排。','给熊身后多留一只棉花兔，别忘了补上空出来的位置。','噩梦团马上从中间来！月风会加快其他梦团的速度，等它们聚在一起再下星星雨。']
  ];
  const party=[[1.6,'pwpwppwwppwpw'],[1.1,'wwptppwwtwwptppwppw'],[.89,'wptpwttwwtpwppwwtptwwpptw']];
  const riddle=[[1.76,'ptwwpwtwptwpwptp']];
  const marathon=[...levels[1].waves.slice(0,2),...levels[2].waves.slice(1),...levels[4].waves.slice(2)];
  const suits={p:'puff',w:'wing',t:'tank',b:'boss'};
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  function cross(a,b,p){
    const dx=b.x-a.x,dy=b.y-a.y;
    const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy)));
    return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy)<104;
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
    constructor(mode='story',stage=0,signal=()=>{}){
      this.mode=mode;this.stage=Number.isInteger(stage)&&levels[stage]?stage:0;
      this.signal=signal;
      const scene=levels[this.stage];
      this.plan={story:scene.waves,mini:party,puzzle:riddle,survival:marathon,endless:null}[mode];
      this.count=this.plan?this.plan.length:Infinity;
      this.tip={
        story:scene.tip,mini:'星星派对！没有定时补给，每打散一团就拿到 12 星。赶快增援。',
        puzzle:'一笔牵梦。只有 225 星，开战后不能换位、补星或下星星雨。试试熊和猫的搭配。',
        survival:'连续守住七波，中间不停战。给布丁啾留个位置，边打边增援。',
        endless:'一波比一波强，每五波都有噩梦团。看看能守到第几波！'
      }[mode];
      this.options=mode==='story'&&this.stage<2?(this.stage?['bunny','bear','chick']:['bunny','chick']):
        mode==='mini'||mode==='puzzle'?['bunny','bear','kitty']:Object.keys(kit);
      this.phase='plan';this.time=0;this.index=0;this.energy=mode==='puzzle'?225:125;
      this.hearts=3;this.kills=0;this.cool=0;this.gift=10;
      this.units=[];this.foes=[];this.shots=[];this.cords=[];
      this.prepare();
    }
    prepare(){
      const [gap,line]=this.plan?this.plan[this.index]:infinite(this.index);
      const puzzle=this.mode==='puzzle';
      if(this.mode==='story'&&this.index>0)this.tip=hints[this.stage][this.index-1];
      this.elapsed=0;this.cursor=0;this.removed=0;
      this.queue=Array.from(line,(letter,i)=>{
        let y=385+(i*249+this.index*137+this.stage*49+i*i*19)%407;
        if(this.index===0&&i<3)y=[578,473,684][i];
        if(letter==='b')y=589;
        if(puzzle)y=[415,728,605,424,753,571,437,706][i%8];
        return {kind:suits[letter],y,at:i*gap,drift:letter==='b'||puzzle?0:Math.sin(i*13.29+this.index*2.4)*67}
      });
    }
    get preview(){
      const cutoff=this.phase==='plan'?7:this.elapsed+3.5;
      if(this.phase==='lost'||this.phase==='won')return [];
      return this.queue.slice(this.cursor).filter(o=>o.at<=cutoff).map(({kind,y})=>({kind,y}));
    }
    get progress(){return this.removed/this.queue.length}
    get active(){return this.phase==='plan'||this.phase==='live'}
    radius(kind){return kind==='bunny'&&this.mode==='story'&&this.stage===3?480:kit[kind].r}
    rethread(){
      this.cords=[];
      for(const cat of this.units){
        if(cat.kind!=='kitty')continue;
        let target=null,score=Infinity;
        for(const u of this.units){
          if(u.kind==='kitty')continue;
          const d=distance(u,cat),cost=d-(u.kind==='bear'?600:0);
          if(d<=cat.r&&cost<score){target=u;score=cost}
        }
        if(target)this.cords.push([cat,target]);
      }
    }
    check(kind,x,y){
      if(!this.active)return '这一夜已经结束';
      if(this.mode==='puzzle'&&this.phase==='live')return '解谜开战后不能更换布防';
      if(!this.options.includes(kind))return '这位伙伴还没加入';
      if(!Number.isFinite(x)||!Number.isFinite(y)||x<310||x>1220||y<370||y>795)return '请放在床铺布防区内';
      if(this.units.some(u=>Math.hypot(u.x-x,(u.y-y)*1.16)<156))return '伙伴挤在一起了，挪开一点';
      if(this.foes.some(f=>Math.hypot(f.x-x,f.y-y)<104))return '这里有梦团，换个地方';
      return need(kit[kind].cost,this.energy);
    }
    build(kind,x,y){
      const reason=this.check(kind,x,y);
      if(reason)return reason;
      const k=kit[kind],u={kind,x,y,hp:k.hp,maxHp:k.hp,r:this.radius(kind),fire:0,hurt:0,slow:0,timer:kind==='chick'?12:0};
      this.units.push(u);this.energy-=k.cost;
      this.rethread();this.signal('build',u);return '';
    }
    refund(u){return Math.floor(kit[u.kind].cost*(this.phase==='plan'?1:.5))}
    scrap(u){
      if(!this.active)return '这一夜已经结束';
      if(this.mode==='puzzle'&&this.phase==='live')return '解谜开战后不能更换布防';
      const i=this.units.indexOf(u);
      if(i<0)return '这位伙伴已经离开';
      this.energy+=this.refund(u);this.units.splice(i,1);this.rethread();return '';
    }
    start(){
      if(this.phase!=='plan')return '已经开始守夜';
      if(!this.cords.length&&!this.units.some(u=>u.kind==='bunny'||u.kind==='bear'))return '先请棉花兔、蜂蜜熊或牵好毛线';
      this.phase='live';this.signal('start',{});return '';
    }
    rain(){
      if(this.mode==='puzzle')return '这一夜不能使用星星雨';
      if(this.phase!=='live')return '开战后才能下星星雨';
      if(this.cool>0)return '星星雨还要等 '+Math.ceil(this.cool)+' 秒';
      if(this.energy<50)return need(50,this.energy);
      if(!this.foes.length)return '等梦团出现再下星星雨';
      this.energy-=50;this.cool=24;this.signal('rain',{});
      for(const f of this.foes)this.damage(f,152);
      this.sweep();return '';
    }
    enter(o){
      const k=bots[o.kind],scale=this.mode==='endless'?1+Math.pow(Math.max(0,this.index-2),1.44)*.065:1;
      const hp=Math.round(k.hp*scale);
      this.foes.push({kind:o.kind,x:2010,y:o.y,base:o.y,drift:o.drift,hp,maxHp:hp,fire:0,hurt:0,slow:0,timer:0,touched:new Set()});
    }
    damage(f,n){
      if(f.hp<=0)return;
      f.hp=Math.max(0,f.hp-n);f.hurt=1;
      this.signal('hit',f);
      if(f.hp===0){
        this.kills++;this.removed++;
        if(this.mode==='mini'){this.energy+=12;this.signal('supply',{})}
        this.signal('kill',f);
      }
    }
    move(f,dt){
      if(f.hp<=0||f.slow>0)return;
      const k=bots[f.kind];
      let aim=null,priority=Infinity;
      for(const u of this.units){
        if(u.hp<=0||u.x>f.x+4)continue;
        const d=distance(f,u),isBear=u.kind==='bear';
        if(d>(isBear?kit.bear.r:112))continue;
        const cost=d-(isBear?225:0);
        if(cost<priority){priority=cost;aim=u}
      }
      if(aim&&distance(f,aim)<=99){
        if(f.timer<=0){
          f.fire=1;f.timer=k.period;aim.hurt=1;aim.hp=Math.max(0,aim.hp-k.hit);
          this.signal('hit',aim);
          if(!aim.hp)this.signal('wreck',aim);
        }
        return;
      }
      const dx=aim?f.x-aim.x:150;
      const dy=aim?aim.y-f.y:f.base+f.drift*Math.sin((2010-f.x)*.0032)-f.y;
      let factor=1;
      if(this.mode==='story'){
        if(this.stage===1&&f.kind==='wing'&&f.x>1400)factor=1.4;
        if(this.stage===4&&f.kind!=='boss'&&this.foes.some(m=>m.kind==='boss'&&m.hp>0))factor=1.28;
      }
      const step=k.speed*factor*dt/(Math.hypot(dx,dy)||1);
      f.x-=dx*step;f.y=Math.min(796,Math.max(373,f.y+dy*step));
      if(f.x<=221){
        f.hp=0;this.hearts--;this.removed++;
        this.signal('leak',f);return;
      }
      for(const [a,b] of this.cords){
        if(a.hp<=0||b.hp<=0||f.touched.has(a)||!cross(a,b,f))continue;
        const golden=this.mode==='story'&&this.stage===2;
        f.touched.add(a);f.slow=golden?2.6:1.8;a.fire=1;
        this.signal('snag',f);this.damage(f,golden?85:kit.kitty.power);if(!f.hp)break;
      }
    }
    act(u){
      if(u.timer>0||u.kind==='kitty')return;
      const k=kit[u.kind];
      if(u.kind==='chick'){
        this.energy+=15;u.timer=k.period;u.fire=1;this.signal('pay',u);return;
      }
      const targets=this.foes.filter(f=>f.hp>0&&distance(u,f)<=u.r);
      if(!targets.length)return;
      u.fire=1;u.timer=k.period;this.signal('fire',u);
      if(u.kind==='bear'){
        for(const f of targets)this.damage(f,k.power);
      }else{
        const target=targets.reduce((a,b)=>a.x<b.x?a:b);
        this.shots.push({x:u.x,y:u.y-114,target});
      }
    }
    fly(dt){
      this.shots=this.shots.filter(s=>{
        const f=s.target;if(!f.hp)return false;
        const dx=f.x-s.x,dy=f.y-76-s.y;
        const d=Math.hypot(dx,dy),step=dt*1070;
        if(d<=step+18){
          this.damage(f,f.kind==='tank'||f.kind==='boss'?kit.bunny.power/2:kit.bunny.power);return false;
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
      if(this.hearts<=0){this.finish('lost');return}
      if(this.removed!==this.queue.length)return;
      if(this.index+1===this.count){this.finish('won');return}
      this.index++;this.shots=[];this.prepare();
      if(this.mode==='story')this.energy+=30;
      if(this.mode!=='survival'){
        this.phase='plan';
        for(const u of this.units){u.hp=u.maxHp;u.hurt=u.fire=0;if(u.kind!=='chick')u.timer=0}
        if(!this.cords.length&&!this.units.some(u=>u.kind==='bunny'||u.kind==='bear'))this.energy=Math.max(this.energy,75);
      }
      this.signal('clear',{});
    }
    step(dt){
      if(this.phase!=='live'||!(dt>0)||!Number.isFinite(dt))return;
      this.time+=dt;this.elapsed+=dt;this.cool=Math.max(0,this.cool-dt-1e-12);
      if(this.mode!=='mini'&&this.mode!=='puzzle'){
        this.gift-=dt;
        if(this.gift<=1e-8){this.gift+=10;this.energy+=15;this.signal('supply',{})}
      }
      while(this.cursor<this.queue.length&&this.queue[this.cursor].at<=this.elapsed+1e-8)this.enter(this.queue[this.cursor++]);
      for(const obj of this.units.concat(this.foes)){
        obj.timer=Math.max(0,obj.timer-dt-1e-12);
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
  return {Run,kit,bots,levels};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=FW;
