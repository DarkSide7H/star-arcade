// Embroidered attack cues. Read the simulation only: timers, hits and targeting belong to Run.
function makeEffects(c,sizes){
 'use strict';
 const {sin,cos,PI,min,max,atan2,hypot}=Math,tau=2*PI;
 const pearl='#fff8de',ink='#472e59',gold='#ffd34d',mint='#82ffcd',lake='#74e5ff',pink='#ff678b',violet='#d0a9ff';
 const shots={sloth:.55,hamster:.29,penguin:.31,dog:.27,spider:.39,rooster:.56,hippo:.39,fox:.23,otter:.45,bat:.35,deer:.66,seal:.36};
 const times={shield:.49,strip:.42,pop:.61,sleep:.65,cast:.62,surge:.63,tide:.61,rescue:.68,mark:.48,relay:.35,circle:.53,reel:.47,bag:.43};
 const shades={tailor:'#ff9658',whale:lake,rook:gold,luna:violet,porter:pink,drum:'#ff9752'};
 const fx=[];
 let clock=0;
 const reset=()=>{clock=0;fx.length=0};
 const aim=u=>u.y+(u.waveOffset||0)-(sizes[u.kind]||184)*.364-(u.air?44:0);
 function event(e,u={},s){
  const k=u.kind;
  let dur=times[e];
  if(e==='fire')dur=shots[k];
  // Only augment old-style events that have a distinct effect in these chapters.
  if(e==='cut'&&s?.kind==='magnet'){e='magnet';dur=.39}
  if(e==='kill'&&k==='split'&&!u.eaten){e='split';dur=.48}
  if(!dur||!Number.isFinite(dur))return;
  if(e==='tide'&&fx.some(a=>a.e===e&&clock-a.start<.16))return;
  // A reflected stitch actually hits the umbrella if a penguin stepped in.
  if(e==='strip'&&s?.kind!=='dog'){
   const guard=fx.find(a=>a.e==='shield'&&a.target===u&&a.start===clock);
   if(guard)s=guard.owner
  }
  if(e==='bag')s=u.bag;
  if(e==='cast'&&u.victim)s=u.victim;
  if(e==='reel')s=u.tie;
  const {x=0,y=0}=u;
  const q={e,k,dur,start:clock,x,y,py:u.y==null?0:aim(u),tx:s?.x??x,ty:s?.y??y,dy:s?aim(s):y,
   r:u.r||0,target:s,owner:u,net:u.net>0,col:shades[k]||pink};
  if(e==='fire'&&k==='hamster'){q.tx=max(x,q.tx-62);q.dy=q.ty-17}
  if(e==='circle')q.points=[u,u.tie,...(u.links||[])].filter(Boolean);
  // An enemy rush can trigger many events in one tick. Limit the cost of repeated motifs.
  if(fx.length>=62){
   const expendable=fx.findIndex(a=>a.e==='fire'||a.e==='sleep'||a.e==='surge'&&!a.owner.major);
   fx.splice(max(0,expendable),1);
  }
  fx.push(q)
 }
 function pen(color,w){
  c.strokeStyle=color;c.lineWidth=w;c.stroke()
 }
 function fill(color){
  c.fillStyle=color;c.fill()
 }
 function line(p,color,w,base=0){
  c.beginPath();c.moveTo(p[0],p[1]);
  for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
  if(base)pen(ink,base+w);pen(color,w)
 }
 function poly(p,col,border=ink,w=3){
  c.beginPath();c.moveTo(p[0],p[1]);
  for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
  c.closePath();fill(col);if(border)pen(border,w)
 }
 function oval(x,y,w,h,col,edge,width=3){
  c.beginPath();c.ellipse(x,y,w,h,0,0,tau);
  if(col)fill(col);if(edge)pen(edge,width)
 }
 function arc(x,y,r,a,b,col,width,base=0){
  c.beginPath();c.arc(x,y,r,a,b);
  if(base)pen(ink,base+width);pen(col,width)
 }
 function halo(x,y,r,col){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,col+'89');g.addColorStop(.52,col+'40');g.addColorStop(1,col+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
 }
 function gleam(x,y,r,col=pearl){
  poly([x,y-r,x+r*.22,y-r*.24,x+r*.77,y,x+r*.22,y+r*.24,x,y+r,x-r*.22,y+r*.24,x-r*.77,y,x-r*.22,y-r*.24],col,null)
 }
 function marks(x,y,r,n,col,spin=0,z=11){
  for(let i=0;i<n;i++){
   const a=spin+i*tau/n;
   gleam(x+r*cos(a),y+r*sin(a)*.78,z*(1+i%2*.3),i%2?pearl:col)
  }
 }
 function disk(x,y,r,col,wide=.56){
  oval(x,y,r,wide*r,col+'19',col+'ad',5);
  c.setLineDash([12,13]);oval(x,y,r*.907,wide*r*.907,null,pearl+'cc',3);c.setLineDash([])
 }
 function wave(x,y,r,col,theta){
  for(let i=0;i<2;i++)arc(x,y,r+i*21,theta-.54,theta+.54,i?pearl:col,i?4:7)
 }
 function yarn(x,y,a,b,k,col){
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo((x+a)/2,(y+b)/2-44*sin(k*PI),a,b);
  pen(ink+'99',8);pen(col,5);
  c.setLineDash([9,15]);pen(pearl,3);c.setLineDash([])
 }
 function web(x,y,r){
  for(let i=0;i<6;i++){
   const t=i*PI/3;
   line([x,y,x+r*cos(t),y+r*sin(t)],pearl,3,1.5);
   for(let j=1;j<3;j++){
    const d=j*r*.417;
    c.beginPath();c.moveTo(x+d*cos(t),y+d*sin(t));
    c.quadraticCurveTo(x+d*.57*cos(t+PI/6),y+d*.57*sin(t+PI/6),x+d*cos(t+PI/3),y+d*sin(t+PI/3));
    pen('#69569399',5);pen(pearl,3)
   }
  }
 }
 function button(x,y,r,col,a){
  c.save();c.translate(x,y);c.rotate(a);
  oval(0,0,r,r,col,ink);oval(0,0,r*.77,r*.77,null,pearl,2);
  for(const j of [-1,1])line([-.31*r,.31*r*j,.31*r,-.31*r*j],ink,3);c.restore()
 }
 function guard(x,y,r,k,theta){
  c.save();c.translate(x,y);c.rotate(theta);
  c.beginPath();c.arc(0,0,r,-1.23,1.23);
  for(let i=0;i<3;i++){
   const a=1.23-.82*i;
   c.quadraticCurveTo(.57*r*cos(a-.41),.57*r*sin(a-.41),r*cos(a-.82),r*sin(a-.82))
  }
  fill('#43cabaab');pen('#354c71',9);pen(pearl,4);
  for(let j=-1;j<=1;j++)gleam(r*.89*cos(.792*j),r*.89*sin(.792*j),12+5*k,mint);
  c.restore()
 }
 function healing(x,y,col){
  line([x-10,y,x+10,y],pearl,13);line([x,y-10,x,y+10],pearl,13);
  line([x-10,y,x+10,y],col,8);line([x,y-10,x,y+10],col,8)
 }
 function kernel(x,y,s){
  oval(x,y,s*.78,s,gold,'#9b5023',3);
  oval(x-s*.21,y-s*.38,.21*s,.28*s,pearl)
 }
 function puff(x,y,r){
  oval(x,y+3,r*1.12,r*.81,gold,'#985035',3);
  for(let j=-1;j<=1;j++)oval(x+j*r*.59,y+Math.abs(j)*r*.47-r*.52,r*.661,r*.635,pearl);
  oval(x,y+3,r*.264,r*.23,'#ed9651')
 }
 function plane(s,quiet){
  const a=atan2(s.target.y-76-s.y,s.target.x-s.x);
  c.save();c.translate(s.x,s.y);c.rotate(a);
  if(!quiet){
   line([-98,2,-19,2],pearl+'95',4);line([-75,-9,-25,-9],'#ffbf649e',3);
   gleam(-54,6,8)
  }
  poly([-30,-19,34,0,-28,23,-13,2],pearl);
  poly([-13,2,28,0,-8,12],'#eb6f5e',null);
  line([-27,-17,-13,2,30,0],'#ab6983',2.7);
  c.restore()
 }
 function groundCue(q,k,z,g,quiet){
  const {e,x,y,tx,ty,col}=q;
  if(e==='fire'){
   if(q.k==='otter'){
    disk(tx,ty,38+166*z,lake);
    oval(tx,ty,z*125,z*56,null,pearl,4)
   }else if(q.k==='deer'||q.k==='rooster'){
    const h=q.k==='deer'?mint:gold,r=q.r||318;
    halo(x,y,r*.733,h);disk(x,y,r*(.38+.62*z),h,.77)
   }else if(q.k==='sloth')disk(tx,ty,46+157*z,violet);
   return
  }
  if(e==='tide'){
   const dir=-g.stream||1;
   for(let i=0;i<7;i++){
    const ox=i*215+389,oy=570+53*sin(ox/151)+dir*(z-.35)*101;
    for(const j of [-1,1])line([ox-26,oy+j*16,ox,oy+dir*16+j*16,ox+26,oy+j*16],pearl+'dd',7,2)
   }
  }else if(e==='pop')disk(x,y,40+140*z,gold);
  else if(e==='circle'&&q.points.length){
   for(const p of q.points)oval(p.x,p.y,38+73*z,15+28*z,null,mint,5)
  }else if(e==='surge'){
   const r={drum:340,rook:360,whale:307,luna:304,tailor:268}[q.k];
   if(r)disk(x,y,48+z*(r-48),col);
   else if(!quiet)for(let i=0;i<3;i++)line([x+37,y-23-i*15,x+146-16*i,y-21-i*15],gold,6)
  }else if(e==='cast'&&q.owner.wind>0){
   const r=74+87*(1-k);oval(x,y,r,r*.53,col+'33',col,7);

  }
 }
 function stage(g,t,quiet,lower,focus){
  clock=t;
  // Keep the porter's intended victim visible through the whole warning, even after the initial flash.
  const carrying=lower&&g.foes?.some(f=>f.kind==='porter'&&f.wind>0&&f.victim);
  if(!fx.length&&!g.mines?.length&&!g.shots?.length&&!carrying)return;
  c.save();c.lineJoin=c.lineCap='round';c.setLineDash([]);
  c.beginPath();c.rect(0,135,1920,748);c.clip();
  if(lower){
   if(carrying)for(const f of g.foes){
    const v=f.victim;
    if(f.kind!=='porter'||!f.hp||!f.wind||!v?.hp||!g.units.includes(v))continue;
    const x=v.x,y=v.y+(quiet?0:v.waveOffset||0),r=(sizes[v.kind]||190)*.463;
    c.save();c.setLineDash([5,16]);c.lineDashOffset=quiet?0:-t*68;
    line([f.x,f.y-7,x,y-4],pink,5,3);c.restore();
    oval(x,y,r,28,'#ff4b6b28','#843951',8);oval(x,y,r,28,null,'#ff7481',5);
    for(const j of [-1,1]){
     const a=x+j*(r+6);
     line([a+18*j,y-15,a,y,a+18*j,y+15],pearl,6,5)
    }
   }
   for(const m of g.mines||[]){
    oval(m.x,m.y,28,12,'#6129366b');
    arc(m.x,m.y-19,23,-PI/2,-PI/2+tau*min(1,max(.03,m.wait)),pearl,5,4);
    kernel(m.x,m.y-17,13)
   }
  }else for(const s of g.shots||[])if(s.kind==='fox'&&s.target)plane(s,quiet);
  for(let i=fx.length-1;i>=0;i--){
   const q=fx[i],life=(t-q.start)/(quiet ? min(.31,q.dur) : q.dur);
   if(life>=1||life<0){fx.splice(i,1);continue}
   const k=quiet ? .57 : life,z=k*(2-k);
   c.save();c.globalAlpha*=min(1,(1-life)*3.5)*(quiet ? .72 : 1)*(focus&&!lower&&focus!==q.owner&&focus!==q.target ? .65 : 1);
   if(lower)groundCue(q,k,z,g,quiet);else topCue(q,k,z,g,quiet);
   c.restore()
  }
  c.restore()
 }
 function attack(q,k,z,g,quiet){
  const {x,py:y,tx,dy:ty}=q,theta=atan2(ty-y,tx-x);
  const dx=tx-x,dy=ty-y,fly=min(1,k*1.63),s=sin(PI*fly);
  const a=x+fly*dx,b=y+fly*dy;
  switch(q.k){
   case 'sloth':{
    const r=30+12*s;
    halo(a,b-62*s,61,'#b477ff');
    arc(a,b-62*s,r*.68,.07,4.17,violet,14,3);
    marks(a,b-62*s,r*1.41,4,gold,k);break
   }
   case 'hamster':
    if(!quiet&&fly<1)kernel(a,b-115*s,16);
    else gleam(tx,ty,17,gold);
    break;
   case 'penguin':
    guard(x,y,94+22*z,k,theta);
    marks(tx,ty,18+28*z,4,lake);break;
   case 'dog':
    c.save();c.translate(x,y);c.rotate(theta);
    for(const j of [-1,1])arc(0,0,45+19*z,j<0?-.78:0,j<0?0:.78,j<0?pink:lake,13,3);
    c.restore();
    if(!quiet)line([x+dx*.14,y+dy*.14,a,b],pearl+'c8',4);
    gleam(tx,ty,24,pearl);break;
   case 'spider':
    yarn(x+cos(theta)*43,y+sin(theta)*43+17,tx,ty,k,'#9d78d2');web(tx,ty,26+27*z);break;
   case 'rooster':case 'deer':{
    const sun=q.k==='rooster',h=sun?gold:mint;
    halo(x,y,87,h);
    if(sun){
     for(let i=0;i<7;i++){
      const a=PI*1.08+.44*i;
      line([x+65*cos(a),y+65*sin(a),x+(77+27*z)*cos(a),y+(77+27*z)*sin(a)],gold,7,3)
     }
    }else marks(x,y,64+31*z,6,gold,z);
    for(const v of g.units){
     if(!v.hp||v.captive||hypot(v.x-x,v.y-q.y)>q.r)continue;
     const xx=v.x+37,yy=aim(v)-19-53*z;
     if(sun){
      line([xx-11,yy+3,xx,yy-8,xx+12,yy+3],gold,7,4);
      line([xx-11,yy+18,xx,yy+7,xx+12,yy+18],pearl,6,3)
     }else healing(xx,yy,'#2ac693')
    }
    break
   }
   case 'hippo':{
    const bite=q.target?.eaten?z:0,px=tx-dx*bite,py=ty-dy*bite;
    for(const j of [-1,1]){
     const h=j*(47-39*fly);
     arc(px,py+h,41,j>0?.36:PI+.36,j>0?PI-.36:tau-.36,'#d6a1eb',10,5);
     for(const n of [-1,1])oval(px+n*22,py+h+j*22,7,11,pearl,ink,2)
    }
    if(fly===1)marks(px,py,56,5,gold);break
   }
   case 'fox':
    marks(x+38,y-17,28+z*30,4,gold);break;
   case 'otter':
    wave(x,y,64+32*z,gold,theta);marks(tx,ty,26+44*z,6,lake,k*2);break;
   case 'bat':{
    const d=hypot(dx,dy);
    for(let j=0;j<3;j++){
     const v=min(1,max(0,z*1.16-.137*j));
     arc(x+dx*v,y+dy*v,min(67,d*.13+14)*(.57+.43*v),theta-.91,theta+.91,j===1?pearl:violet,6,3)
    }
    break
   }
   case 'seal':
    if(fly<1&&!quiet){
     const h=b-60*s;
     for(let i=1;i<4;i++)oval(a-13*i*cos(theta),h-13*i*sin(theta),10-i*2,10-i*2,lake);
     oval(a,h,19,18,'#38c6ef',pearl,4);
     oval(a-6,h-6,5,4,pearl)
    }else{
     for(let i=0;i<6;i++){
      const p=tau*i/6+1.4,r=quiet?42:23+116*(k-.6);
      oval(tx+r*cos(p),ty+r*sin(p),7,9,lake,pearl,2)
     }
    }
    break
  }
 }
 function topCue(q,k,z,g,quiet){
  const {x,py:y,tx,dy:ty,col}=q,spin=z*2,theta=atan2(ty-y,tx-x);
  switch(q.e){
   case 'fire':attack(q,k,z,g,quiet);break;
   case 'shield':
    guard(x,y,117,k,theta);marks(x+114*cos(theta),y+114*sin(theta),37,5,mint,spin);break;
   case 'magnet':case 'strip':{
    const undo=q.target?.kind==='dog',bounce=q.e==='strip'&&!undo;
    const xx=x+(tx-x)*z,yy=y+(ty-y)*z-64*sin(PI*z);
    if(!quiet)yarn(x,y,xx,yy,k,bounce?pink:lake);
    if(bounce){
     for(let i=0;i<3;i++){
      const a=spin+i*2.094,l=27+z*52,u=x+l*cos(a),v=y+l*sin(a);
      poly([u,v-15,u+10,v+6,u-8,v+8],lake,pearl,2)
     }
     gleam(xx,yy,22,pink)
    }else button(xx,yy,17,undo?gold:violet,spin);
    break
   }
   case 'pop':
    halo(x,q.y-25,126,gold);
    for(let i=0;i<(quiet?3:8);i++){
     const a=i*2.4,r=29+z*(63+i*6);
     puff(x+r*cos(a),q.y-29+r*.52*sin(a)-73*sin(k*PI),13+4*(i%2))
    }
    break;
   case 'sleep':
    if(q.net){web(x,y,43+z*19);break}
    for(let i=0;i<2;i++){
     const a=x+18+21*i,b=y-31-29*i-29*z,w=7+4*i;
     line([a-w,b-w,a+w,b-w,a-w,b+w,a+w,b+w],i?pearl:violet,5,4)
    }
    break;
   case 'cast':
    if(!q.owner.wind)break;

    marks(x,y,147-43*z,7,col,spin,20);break;
   case 'surge':
    switch(q.k){
     case 'luna':
      halo(x,y,175,violet);
      arc(x,y,87+48*z,-.7,3.94,gold,13);
      marks(x,y,164,7,violet,spin,17);break;
     case 'rook':
      for(let i=0;i<3;i++){
       const a=x-38-48*i-126*z;
       line([a+19,y-31,a-6,y,a+19,y+31],gold,11,5)
      }
      break;
     case 'tailor':
      for(const j of [-1,1])line([x-58-78*z,y-j*62,x-57+126*z,y+j*63],pearl,10,5);
      marks(x,y,141,6,col);break;
     case 'whale':
      for(let j=0;j<7;j++){
       const a=x+(j-3)*41*z,b=y-51-87*sin(PI*k)+13*(j%2);
       oval(a,b,18,18,lake+'99',pearl,3);gleam(a-5,b-5,7)
      }
      break;
     case 'drum':
      for(const j of [-1,1])wave(x,y,79+z*34,col,j<0?PI:0);
      break;
     default:marks(x,y,76,5,col)
    }
    break;
   case 'rescue':
    halo(x,y,117,mint);
    for(const i of [-1,0,1])healing(x+i*46,y-24-79*z+24*i*i,'#32c897');
    break;
   case 'mark':{
    if(g.marked!==q.owner)break;
    const px=q.owner.x,py=aim(q.owner);
    for(let j=0;j<4;j++)arc(px,py,101-43*z,j*PI/2-.47,j*PI/2+.47,pink,7,5);
    break
   }
   case 'relay':
    yarn(tx,ty,x,y,k,mint);gleam(tx+(x-tx)*z,ty+(y-ty)*z-22*sin(PI*z),22);break;
   case 'circle':for(const p of q.points)marks(p.x,p.y-26,44+z*27,4,mint,z);break;
   case 'reel':{
    // Automatic pairs are not stored in .tie. Run retains the underlying pair while it is frayed.
    const peer=q.target||g.pairs?.find(([a])=>a===q.owner)?.[1];
    if(peer)yarn(x,y,peer.x+(x-peer.x)*z,aim(peer)+(y-aim(peer))*z,k,gold);
    arc(x,y,93-42*z,spin,spin+5.3,pearl,8,4);
    marks(x,y,92-45*z,6,gold,spin);break
   }
   case 'bag':
    if(q.target){
     const a=tx+(x-tx)*z,b=ty+(y-ty)*z-54*sin(PI*z);
     oval(a,b,32,29,'#d97742',ink,4);line([a-22,b-13,a+20,b-13],gold,7);
     gleam(a,b+6,15)
    }
    break;
   case 'split':
    for(const i of [-1,1])marks(x+57*z,y+i*65*z,32,4,i>0?pink:lake,spin);
    break
  }
 }
 return {
  reset,event,
  ground(g,t,quiet){stage(g,t,quiet,true)},
  top(g,t,quiet,focus){stage(g,t,quiet,false,focus)}
 }
}
