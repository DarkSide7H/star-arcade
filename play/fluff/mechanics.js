// New rules live in simulation time, including any temporary loss of control.
function stitchRules({kit,bots,book,distance,cross}){
 const boundary=points=>points.map((p,i)=>[p,points[(i+1)%points.length]]);
 function shape(list){
  const cx=list.reduce((s,v)=>s+v.x,0)/list.length,cy=list.reduce((s,v)=>s+v.y,0)/list.length;
  const points=list.slice().sort((a,b)=>Math.atan2(a.y-cy,a.x-cx)-Math.atan2(b.y-cy,b.x-cx));
  const edges=boundary(points);
  if(edges.some(([a,b],i)=>{const c=edges[(i+1)%edges.length][1];return (b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x)<6500||distance(a,b)>745}))return null;
  return {cat:list[0],points,edges,quad:list.length===4}
 }
 function inside(web,p){
  return web.edges.every(([a,b])=>(b.x-a.x)*(p.y-b.y)>=(b.y-a.y)*(p.x-b.x))
 }
 const near=(arr,u,r)=>arr.filter(v=>v.hp>0&&distance(u,v)<=r);
 const heal=(u,h)=>{if(u.hp>0)u.hp=Math.min(u.hp+h,u.maxHp)};
 const down=(obj,k,dt)=>{if(obj[k]>0)obj[k]=Math.max(0,obj[k]-dt-1e-12)};
 const high=new Set(['elephant','hamster','fox','bat','otter','sloth']);
 const airborne=new Set(['bear','hippo','penguin','otter','spider']);
 
 return {
  setup(){
   this.chapter=this.mode==='story'?Math.floor(this.stage/6):this.mode==='sewing'?1:0;
   this.blocks=this.chapter===3?[{x:869,y:456},{x:1115,y:712}]:[];
   this.river=this.chapter===2;
   this.nextTide=14;this.stream=1;this.reelCool=0;this.healClock=1;
   this.webs=[];this.nets=[];this.edges=[];this.mines=[];
   this.ledger={income:0,paid:0,relays:0,rings:0,reeled:0,marks:0};
   this.bonus=this.mode==='story'?(this.stage<3?30:20):this.mode==='sewing'?65:this.mode==='random'?35:0;
   this.supply=this.mode==='story'&&this.stage>=3?10:this.reverse?45:15;
   if(this.reverse||this.mode==='rescue'){
    const choices=this.options;
    this.options=Object.keys(kit);this.energy=1000;
    this.installing=true;
    for(const [k,x,y] of this.reverse?[['bunny',650,508],['bear',956,493],['penguin',508,658],['kitty',890,391]]:
      [['fox',1050,395],['seal',1050,774]]){
     this.build(k,x,y);
     if(!this.reverse)this.units.at(-1).captive=true;
    }
    if(this.reverse){
     this.units[0].r=590;
     this.units[1].maxHp=this.units[1].hp=280;
    }
    this.installing=false;this.rethread();this.options=choices;this.energy=this.reverse?230:175;
    this.limit=this.reverse?50:38;this.saved=0
   }
  },
  cost(k){return this.reverse&&!this.installing?book.invasions[k]:kit[k].cost},
  scout(){
   const roster=new Set();
   for(const [gap,line] of this.plan||[])for(const letter of line)roster.add(this.suit[letter]);
   if(this.mode==='survival'){roster.add('snip');roster.add('thief')}
   if(this.mode==='endless')return Object.keys(bots);
   if(roster.has('tailor'))roster.add('snip');
   if(roster.has('whale'))roster.add('balloon');
   if(roster.has('rook'))roster.add('split');
   if(roster.has('luna'))roster.add('drum');
   if(roster.has('split'))roster.add('puff');
   return [...roster].filter(Boolean)
  },
  formation(){
   if(this.mode==='endless'&&this.index>=4){
    const pool=['split','balloon','drum','weaver','mirror','dig','magnet','porter'];
    this.queue.forEach((o,i)=>{if(o.kind==='puff'&&i%3===0)o.kind=pool[(i+this.index+this.seed)%Math.min(8,this.index-2)];
     if(o.kind==='boss')o.kind=book.captains[Math.floor(this.index/5)%5]});
   }
   if(!this.pattern)return;
   const n=this.index;
   this.queue.forEach((o,i)=>{
    if(book.captains.includes(o.kind)){o.y=589;o.drift=0;return}
    const side=this.pattern==='fork'?i%2:this.pattern==='top'?(i%5===4):this.pattern==='bottom'?(i%5!==4):this.pattern==='cluster'?(Math.floor(i/4)+n)%2:(n+Math.floor(i/3))%2;
    if(i%4!==3||this.pattern==='fork'){o.y=(side?699:378)+(i*37+n*13)%92;o.drift*=.39}
    if(this.pattern==='cluster')o.at=(i-i%4+(.26*(i%4)))*this.plan[n][0];
    if(this.chapter===3&&i%3===0){o.side=side?1:-1;o.x=1430+i*43%294}
   });
  },
  flood(x,y){return this.river&&Math.abs(y-(570+53*Math.sin(x/151)))<46},
  shift(force=false){
   this.signal('tide',{});this.stream*=-1;
   for(const u of this.units){
    if(this.aura('seal',u,269))continue;
    const y=Math.max(370,Math.min(795,u.y-this.stream*(force?133:76)));
    if(!this.units.some(v=>v!==u&&Math.hypot(u.x-v.x,(y-v.y)*1.16)<130)){
     u.waveOffset=u.y-y;u.y=y
    }
   }
   this.rethread();
  },
  shade(u){return this.chapter===4&&(u.y<582)===(Math.floor(this.time/12)%2===0)&&!this.aura('deer',u,380)},
  aura(k,u,r){return this.units.some(v=>v.kind===k&&v.hp>0&&!v.captive&&!v.net&&distance(v,u)<=r)},
  range(u){return this.shade(u)&&u.kind!=='kitty'?u.r*.65:u.r},
  visible(u,f){
   if(f.hp<=0||distance(u,f)>this.range(u)||f.x>1940)return false;
   if(f.hidden&&!['bat','otter'].includes(u.kind)||f.air&&airborne.has(u.kind))return false;
   return !this.blocks.length||high.has(u.kind)||this.aura('deer',u,380)||!this.blocks.some(b=>cross(u,f,b,83))
  },
  loop(cat,peer){
   const first=this.pair(cat)?.[1];
   if(!this.active||!this.squad||!first||cat.fray>0)return '先让薄荷喵牵好一根线';
   const links=cat.links||[];
   if(peer===cat||links.includes(peer)){
    cat.links=peer===cat?[]:links.filter(v=>v!==peer);
   }else{
    if(!this.units.includes(peer)||peer.kind==='kitty'||peer===first||peer.captive)return '请点另一位清醒的非猫伙伴';
    if(links.length>=2)return '围线已满，点已入圈伙伴可解除';
    if(distance(cat,peer)>cat.r)return '请选择圆圈范围内的伙伴';
    const web=shape([cat,first,...links,peer]);
    if(!web)return '角度太窄或跨度太大，试试另一位伙伴';
    cat.tie=first;cat.links=[...links,peer];this.ledger.rings++;this.signal('circle',cat)
   }
   this.rethread();return ''
  },
  weave(){
   this.webs=[];this.edges=[...this.cords];this.nets=[];
   for(const [cat,p] of this.pairs){
    if(!cat.links?.length)continue;
    cat.links=cat.links.filter(v=>v!==p&&this.units.includes(v)&&distance(v,cat)<=cat.r&&!v.captive);
    if(!cat.links.length||cat.fray>0||cat.net>0)continue;
    const web=shape([cat,p,...cat.links]);if(!web)continue;
    this.webs.push(web);
    for(const [a,b] of web.edges)if(!(a===cat&&b===p||a===p&&b===cat))this.edges.push([a,b])
   }
   for(const u of this.units)if(u.kind==='spider'&&!u.net){
    const anchors=near(this.units,u,u.r).filter(v=>v!==u&&!v.captive).sort((a,b)=>distance(a,u)-distance(b,u)).slice(0,3);
    this.nets.push(...anchors.map(v=>[u,v]))
   }
  },
  webTouch(f){
   for(const w of this.webs){
    if(!f.touched.has(w.cat)&&w.edges.some(([a,b])=>cross(a,b,f,55))){
     this.lineHit(f,w.cat,this.pair(w.cat)[1],false);if(!f.hp)return
    }
   }
  },
  reelTargets(){
   return this.squad&&this.phase==='live'&&!this.reelCool&&this.cords.length?
    this.foes.filter(f=>f.hp&&(f.wind||f.cutting||this.edges.some(([a,b])=>cross(a,b,f,260))||this.webs.some(w=>inside(w,f)))):[]
  },
  reel(){
   if(!this.squad||this.phase!=='live'||!this.cords.length)return '迎战后牵好线再收线';
   if(this.reelCool)return '毛线正在重新绕回线轴';
   const targets=this.reelTargets();if(!targets.length)return '等梦团靠近毛线或开始蓄力';
   this.reelCool=12;this.ledger.reeled+=targets.length;
   for(const [a] of this.cords){a.fray=12;a.spent=true;this.signal('reel',a)}
   for(const f of targets){this.interrupt(f);this.unstitch(f);f.slow=1.45;this.damage(f,144)}
   this.rethread();this.sweep();return ''
  },
  threadMagic(f,a,b){
   const group=near(this.foes,f,202);
   if(this.chapter===1&&!this.onSpool&&this.webs.some(w=>w.cat===a)){
    this.onSpool=true;this.energy+=12;this.ledger.income+=12;
    this.signal('supply',{x:a.x,y:a.y,amount:12})
   }
   switch(b.kind){
    case 'sloth':f.slow+=.6;break;
    case 'hamster':this.mines.push({x:f.x,y:f.y,wait:.6});break;
    case 'penguin':heal(b,15);break;
    case 'dog':{const v=group.find(v=>v!==f&&(v.armored||v.mirror));if(v)this.strip(v,b);break}
    case 'spider':for(const v of group)v.slow=Math.max(v.slow,1);break;
    case 'rooster':for(const v of near(this.units,b,315))v.haste=2;break;
    case 'hippo':b.timer=Math.max(0,b.timer-1);break;
    case 'fox':{const far=group.sort((p,q)=>q.x-p.x)[0];if(far)this.damage(far,35);break}
    case 'otter':f.recoil=85;this.release(f);break;
    case 'bat':for(const v of group)v.air=false;break;
    case 'deer':for(const v of near(this.units,b,300))heal(v,15);break;
    case 'seal':f.chill=f.slow+3;break
   }
   if(f.relayed)return;
   const linked=this.cords.filter(([c,d])=>c!==a&&(b===d||this.knots.some(x=>x.ends.includes(c)&&x.ends.includes(a))));
   if(!linked.length)return;
   f.relayed=true;this.ledger.relays++;
   const hit=new Set();
   for(const [c,d] of linked){
    c.fire=1;this.signal('relay',f,c);
    for(const v of this.foes)if(v.hp&&!hit.has(v)&&cross(c,d,v,170)){this.damage(v,27);hit.add(v)}
   }
  },
  guard(u,f){
   const p=near(this.units,u,277).find(v=>v.kind==='penguin'&&!v.net);
   if(!p)return false;
   this.injure(p,8);this.signal('shield',p,f);return true
  },
  injure(u,n){
   if(u.hp<=0)return;
   u.hurt=1;u.hp=Math.max(0,u.hp-n);this.signal('hit',u);
   if(!u.hp){this.stats.wreck++;this.signal('wreck',u)}
  },
  release(f){
   if(!f.bag)return;
   const u=f.bag;f.bag=null;
   if(!this.neighbor(u.x,u.y)){this.units.push(u)}
   else {
    let spot;
    for(let x=340;x<1220&&!spot;x+=72)for(let y=374;y<795&&!spot;y+=61)
     if(!this.neighbor(x,y)&&!this.blocks.some(b=>distance(b,{x,y})<142))spot={x,y};
    if(!spot){this.energy+=kit[u.kind].cost;return}
    Object.assign(u,spot);this.units.push(u)
   }
   this.rethread();this.signal('rescue',u)
  },
  strip(f,u){
   f.mirror=0;this.unstitch(f);f.muted=true;this.signal('strip',f,u);
   for(const a of this.units)if(a.magnet===f&&!a.spent){a.fray=0;a.magnet=null;this.rethread()}
  },
  summon(base,k,dy,small=false){
   this.enter({kind:k,y:Math.max(375,Math.min(789,base.y+dy)),drift:dy,x:base.x+57});
   const child=this.foes.at(-1);child.extra=true;
   if(small){child.small=true;child.maxHp=child.hp=Math.ceil(child.hp*.48)}
  },
  fallen(f){
   if(f.kind==='split'&&!f.eaten)for(const y of [-65,65])this.summon(f,'puff',y,true);
   if(f.kind==='magnet')for(const a of this.units)if(a.magnet===f&&!a.spent){a.fray=0;a.magnet=null;this.rethread()}
   this.release(f)
  },
  // Wind-ups have a distinct resolution and can be stopped with any interrupt.
  tricks(f,dt){
   if(f.x>1750)return;
   if(f.hidden&&f.x<=738)f.hidden=false;
   if(f.kind==='drum'&&!f.slow&&!f.beat){
    f.beat=3.5;for(const q of near(this.foes,f,340))if(q!==f)q.rush=2.3;
    this.signal('surge',f)
   }
   if(f.kind==='magnet'&&!f.muted&&!f.snared){
    const cat=this.cords.find(([c])=>distance(c,f)<521)?.[0];
    if(cat){cat.magnet=f;cat.fray=5;f.snared=true;this.teamStats.cuts++;this.signal('cut',cat,f);this.rethread()}
   }
   if(f.kind==='weaver'&&!f.wove){
    const v=near(this.units,f,467).find(v=>!v.captive&&!v.net);
    if(v){f.wove=true;if(!this.guard(v,f)){v.net=4.5;this.signal('sleep',v);this.rethread()}}
   }
   if(f.kind==='porter'&&!f.cast&&f.x<=1490){
    const v=this.units.filter(u=>!u.captive).sort((a,b)=>a.x-b.x)[0];
    if(v){f.victim=v;f.cast=true;f.wind=3.75;this.signal('cast',f)}
   }
   if(f.major&&f.kind!=='boss'){
    if(!f.cast){f.cast=true;f.wind=4.6;this.signal('cast',f)}
    if(!f.enraged&&f.hp<=f.maxHp*.5){
     f.enraged=true;f.again=true;this.signal('surge',f);
     for(const dy of [-92,92])this.summon(f,{tailor:'snip',whale:'balloon',rook:'split',luna:'drum'}[f.kind],dy)
    }
    if(f.kind==='luna'&&!f.eclipse&&f.hp<=f.maxHp*.25){f.eclipse=true;f.again=true}
    if(!f.wind&&f.again){f.again=false;f.wind=2.75;this.signal('cast',f)}
   }
   if(f.wind>0){
    down(f,'wind',dt);if(f.wind)return;
    this.signal('surge',f);
    switch(f.kind){
     case 'tailor':for(const [a] of this.cords){a.fray=8;this.teamStats.cuts++;this.signal('cut',a,f)}this.rethread();break;
     case 'whale':this.shift(true);break;
     case 'rook':f.tug=3;for(const v of near(this.units,f,360))this.injure(v,68);break;
     case 'luna':for(const u of this.units)if(u.kind!=='rooster'&&!this.guard(u,f)){u.net=3;this.signal('sleep',u)}this.rethread();break;
     case 'porter':{
      const i=this.units.indexOf(f.victim);
      if(i>=0){f.bag=this.units.splice(i,1)[0];this.rethread();this.signal('bag',f)}
      break
     }
    }
   }
  },
  castFriend(u,k){
   const friends=near(this.units,u,u.r);
   const targeted=this.foes.filter(v=>this.visible(u,v)).sort((a,b)=>a.x-b.x);
   let f=targeted.find(v=>v===this.marked)||targeted[0];
   const play=()=>{u.timer=k.period;u.fire=1;this.signal('fire',u,f)};
   if(u.kind==='deer'||u.kind==='rooster'){
    if(!f&&!friends.some(v=>v.net||v.hp<v.maxHp))return;
    for(const v of friends)if(u.kind==='rooster'){v.net=0;v.haste=3}else heal(v,18);
    this.rethread();play();return
   }
   if(!f)return;
   switch(u.kind){
    case 'sloth':
     for(const v of near(targeted,f,203)){v.slow=Math.max(v.slow,v.major?.55:2);this.signal('sleep',v);this.strike(v,u.kind)}break;
    case 'hamster':this.mines.push({x:Math.max(221,f.x-62),y:f.y,wait:1});break;
    case 'penguin':this.strike(f,u.kind);break;
    case 'dog':f=targeted.find(v=>v.armored||v.mirror||v.kind==='magnet'&&!v.muted)||f;
     if(f.armored||f.mirror||f.kind==='magnet'&&!f.muted)this.strip(f,u);this.strike(f,u.kind);break;
    case 'spider':f.slow=Math.max(f.slow,f.major?.25:.72);this.strike(f,u.kind);break;
    case 'hippo':if(f.major||f.kind==='tank')this.strike(f,u.kind);
     else {f.eaten=true;this.damage(f,f.hp)}break;
    case 'fox':if(f!==this.marked)f=targeted.find(v=>['drum','porter'].includes(v.kind))||f;
     this.shots.push({x:u.x,y:u.y-105,target:f,unit:u,kind:u.kind});break;
    case 'otter':case 'bat':
     f=targeted.find(v=>v.hidden||v.air)||f;
     for(const v of near(targeted,f,u.kind==='otter'?201:138)){
      v.hidden=false;v.air=false;
      if(u.kind==='otter'&&!v.major){v.recoil=65;this.release(v)}
      this.strike(v,u.kind)
     }break;
    case 'seal':f=targeted.find(v=>v.air)||f;f.air=false;this.strike(f,u.kind,u);break
   }
   play()
  },
  designate(f){
   this.marked=this.marked===f?null:f;
   if(this.marked){this.ledger.marks++;this.signal('mark',f)}
  },
  wake(u){
   if(!u.captive||this.phase!=='live')return '开战后，让一位伙伴靠近 310 范围再点它';
   if(!near(this.units,u,310).some(v=>!v.captive))return '先在它身旁放一位伙伴';
   u.captive=false;this.saved++;this.rethread();this.signal('rescue',u);return ''
  },
  surge(){
   if(this.cool>0)return '冲刺冷却中';
   if(!this.foes.length)return '先派出梦团';
   this.cool=12;for(const f of this.foes){f.rush=3;f.slow=0;this.signal('surge',f)}return ''
  },
  drift(dt){
   down(this,'reelCool',dt);
   if(this.river&&this.time>=this.nextTide){this.nextTide+=14;this.shift()}
   if(this.webs.length&&(this.healClock-=dt)<=0){
    this.healClock=1;
    for(const w of this.webs)if(w.quad)for(const v of this.units)if(inside(w,v))heal(v,6)
   }
   this.mines=this.mines.filter(m=>{
    if((m.wait-=dt)>0)return true;
    this.signal('pop',m);
    for(const f of near(this.foes,m,180))if(!f.hidden)this.strike(f,'hamster');
    return false
   })
  },
  tickExtra(v,dt){
   if(v.net){down(v,'net',dt);if(!v.net)this.rethread()}
   if(v.waveOffset)v.waveOffset*=Math.exp(-dt*8);
   down(v,'beat',dt);down(v,'haste',dt);down(v,'rush',dt)
  },
  factor(f){
   if(f.hidden||f.air)return 1;
   return (this.nets.some(([a,b])=>cross(a,b,f,70))?.67:1)*(this.webs.some(w=>inside(w,f))?.58:1)
  }
 }
}
if(typeof module!=='undefined')module.exports=stitchRules;
