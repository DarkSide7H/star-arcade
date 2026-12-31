// All effects consume events after the combat tick. Only the simulation awards stars and hits.
const Stage=(()=>{
 const c=document.getElementById('arena').getContext('2d',{alpha:false});
 const {sin,cos,PI,abs,max,min}=Math,TAU=2*PI,white='#fffbde',gold='#ffcf39',mint='#72ffe5',ink='#5a376c',pink='#ff759b';
 const sprites={},sizes={bunny:251,bear:226,chick:183,kitty:218,puff:176,wing:169,tank:222,boss:303,sheep:225,elephant:244,raccoon:215,hedgehog:218,snip:183,thief:175};
 const art=file=>{const a=new Image();a.src=file+'.webp';return a};
 const beds=['bed','dream2','dream3','dream4','dream5','sewing'].map(art);
 for(const k of Object.keys(sizes))sprites[k]=[art(k+'-poses'),art(k)];
 let t=0,fx=[],quiet=false,flash=0;
 function reset(){t=0;fx=[];flash=0}
 function stroke(points,col,w=3){
  c.strokeStyle=col;c.lineWidth=w;c.beginPath();
  for(const [x,y] of points)c.lineTo(x,y);c.stroke()
 }
 function ellipse(x,y,a,b,color,w=0,edge=null){
  c.beginPath();c.ellipse(x,y,max(.1,a),max(.1,b),0,0,TAU);
  if(color){c.fillStyle=color;c.fill()}
  if(w){c.lineWidth=w;c.strokeStyle=edge;c.stroke()}
 }
 function star(x,y,r,angle=0,col=gold){
  c.save();c.translate(x,y);c.rotate(angle);c.lineJoin='round';c.beginPath();
  for(let i=0;i<10;i++){
   const a=PI*i/5,s=(i%2?.54:.94)*r;c.lineTo(sin(a)*s,-cos(a)*s)
  }
  c.closePath();c.fillStyle=col;c.lineWidth=r*.247;c.strokeStyle=col;c.stroke();c.fill();
  ellipse(-.13*r,-.26*r,.136*r,.097*r,white);c.restore()
 }
 function caption(x,y,msg,size=32,fill=white){
  c.textAlign='center';c.textBaseline='middle';
  c.font='900 '+size+'px "Yuanti SC","PingFang SC",system-ui,sans-serif';
  c.lineJoin='round';c.strokeStyle=ink;c.lineWidth=size*.23;c.strokeText(msg,x,y);c.fillStyle=fill;c.fillText(msg,x,y)
 }
 function spark(x,y,w,col){
  c.save();c.translate(x,y);c.scale(w,w);c.beginPath();c.moveTo(0,-1);
  for(let i=0;i<4;i++){c.quadraticCurveTo(0,0,1,0);c.rotate(PI/2)}
  c.fillStyle=col;c.fill();c.restore()
 }
 // Bake the soft pools of light once. This keeps large waves affordable.
 function pool(stops){
  const a=document.createElement('canvas');a.width=a.height=192;
  const b=a.getContext('2d'),r=b.createRadialGradient(96,96,0,96,96,96);
  stops.forEach((v,i)=>r.addColorStop(i/(stops.length-1),v));
  b.fillStyle=r;b.fillRect(0,0,192,192);return a
 }
 const shade=pool(['#28163775','#30154254','#3f205323','#42196700']);
 const honey=pool(['#fffed7ee','#ffe97497','#ffae5c3d','#ffad4900']);
 const moon=pool(['#ddfffce0','#7affec9a','#5edcfa48','#8afcff00']);
 const rose=pool(['#ffebeccc','#ff92aac4','#ff5c7843','#ff678200']);
 const mist=pool(['#edfbff80','#e4f9ff63','#dbf4ff41','#d5f7ff00']);
 const glow=(image,x,y,w,h=w)=>c.drawImage(image,x-w,y-h,w*2,h*2);
 const edge=c.createRadialGradient(888,520,280,888,520,1120);
 edge.addColorStop(0,'#fff4ca04');edge.addColorStop(.6,'#56347519');edge.addColorStop(1,'#24194f89');
 // The rim is taken from each individual pose, so bent ears and paws keep
 // their silhouettes. A small gutter prevents bleeding from adjacent poses.
 const atlas={};
 // Warm a single sheet per idle slice without blocking the first play input.
 const warm=Object.keys(sprites);
 function prime(){
  const k=warm.shift(),sheet=sprites[k][0];
  if(sheet.naturalWidth)frames(k,sheet);
  if(warm.length)(window.requestIdleCallback||window.setTimeout)(prime)
 }
 window.addEventListener('load',()=>setTimeout(prime,60),{once:true});
 function frames(kind,sheet){
  if(atlas[kind])return atlas[kind];
  const a=document.createElement('canvas');a.width=4*280;a.height=3*280;
  const b=a.getContext('2d');
  for(let i=0;i<12;i++)b.drawImage(sheet,i%4*256,(i>>2)*256,256,256,12+i%4*280,12+(i>>2)*280,256,256);
  const out=document.createElement('canvas');out.width=a.width;out.height=a.height;
  const m=out.getContext('2d'),ally=!!FW.kit[kind];
  m.shadowColor=ally?'#fff5dbed':'#e6cdffed';m.shadowBlur=3.3;m.shadowOffsetY=-3;m.drawImage(a,0,0);
  m.shadowColor='#39194198';m.shadowBlur=8;m.shadowOffsetY=5;
  m.filter=ally?'saturate(126%) contrast(111%) brightness(103%)':'saturate(122%) contrast(113%) brightness(98%)';
  m.drawImage(a,0,0);
  return atlas[kind]=out
 }
 // A lob lands at the marked location even if the target has moved away.
 function cotton(s){
  const {x,y,tx,ty,age}=s;
  ellipse(tx,ty-3,157,54,'#ecddff42',3,'#fff0f9');
  glow(shade,x,ty,61,21);glow(moon,x,y,49);
  for(let i=0;i<7;i++){
   const a=TAU*i/7+(quiet?0:age*6);
   ellipse(x+cos(a)*20,y+sin(a)*20,16,16,'#ebddff',3,'#fffeea')
  }
  ellipse(x,y-3,25,24,'#fff8fc');star(x,y-4,15,age*3,'#cb93dd')
 }
 function trail(obj){
  const {x,y,target}=obj,dx=target.x-x,dy=target.y-76-y,l=Math.hypot(dx,dy)||1;
  if(!quiet){
   c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx));
   const tail=c.createLinearGradient(-133,0,0,0);
   tail.addColorStop(0,'#ffacce00');tail.addColorStop(.63,'#ffbd60ae');tail.addColorStop(1,white);
   c.fillStyle=tail;c.beginPath();c.moveTo(-137,0);c.quadraticCurveTo(-78,0,0,-21);
   c.lineTo(0,21);c.quadraticCurveTo(-68,6,-137,0);c.fill();
   stroke([[-79,0],[-9,0]],'#fff9bfc7',7);
   for(let i=1;i<=4;i++)spark(-28-i*21,sin(t*21+i*4)*17,12-i,white);
   c.restore()
  }
  glow(honey,x,y,71);
  star(x,y,33,t*4,'#e78b46');star(x,y-1,30,t*4,'#ffffec');star(x,y-2,23,t*4,gold);
  spark(x+18,y-18,10,white)
 }
 function paw(x,y,k){
  c.save();c.translate(x,y);c.rotate(.36);c.scale(.7+k*.4,.7+k*.4);
  glow(honey,0,0,109);
  for(const [dx,dy,r] of [[-34,-15,12],[-14,-35,13],[12,-37,13],[34,-18,12],[0,7,27]])
   ellipse(dx,dy,r,r*.95,'#ffd15c',5,white);
  c.restore()
 }
 function add(type,x,y,duration,opt={}){
  if(fx.length<215)fx.push({type,x,y,born:t,duration,...opt})
 }
 function burst(x,y,n,col=gold){
  for(let i=0;i<(quiet?2:n);i++){
   const a=i*2.398+Math.random()*.28,d=56+Math.random()*91;
   add('confetti',x,y,.31+Math.random()*.34,{dx:cos(a)*d,dy:sin(a)*d-34,col:i%3?col:white,s:6+Math.random()*8})
  }
 }
 function button(x,y,r,twist=0){
  c.save();c.translate(x,y);c.rotate(twist);
  ellipse(0,3,r,r,'#5e365b');ellipse(0,0,r,r,'#ffb55f',3,white);
  ellipse(0,0,r*.7,r*.7,'#d96856');
  const v=r*.32;
  stroke([[-v,-v],[v,v]],white,3);stroke([[-v,v],[v,-v]],white,3);c.restore()
 }
 function event(name,o,source){
  const {kind,x,y}=o;
  switch(name){
   case 'needle':add('stitch',x,y-74,.27,{tx:source.x,ty:source.y-68,col:'#ffe2ac'});break;
   case 'frost':
    add('stitch',source.x,source.y-91,.29,{tx:x,ty:y-44,col:'#a6e5ff'});
    add('ring',x,y,.43,{r:145,col:'#9be5ff'});burst(x,y-49,6,'#ceeeff');break;
   case 'cotton':add('ring',x,y,.41,{r:157,col:'#d8afff'});add('fluff',x,y-60,.49);break;
   case 'knot':add('ring',x,y-36,.51,{r:FW.knotRadius,col:gold});burst(x,y-36,13,gold);
    add('label',x,y-112,.74,{msg:'星结',col:'#ffec97'});break;
   case 'wish':case 'steal':case 'returnStars':{
    const taken=name==='steal';
    const a=min(1800,x),b=y-113;
    add('label',a,b,.88,{msg:taken?'偷走 '+o.loot:name==='wish'?'+4':'追回 '+o.loot,col:taken?'#ffa2ac':'#ffea76'});
    if(!quiet&&!taken)add('coin',a,b,.78);break
   }
   case 'cut':case 'guarded':case 'spared':case 'mend':case 'restitch':case 'patch':{
    const col=name==='cut'?pink:mint;
    if(source&&name!=='cut')add('stitch',source.x,source.y-72,.39,{tx:x,ty:y-58,col});
    const msg={cut:'断线',guarded:'短线挡住了',spared:'打断',mend:'缝好了',restitch:'接回',patch:'补好啦'}[name];
    add('label',min(1780,x),max(354,y-128),.83,{msg,col});burst(x,y-58,9,col);break
   }
   case 'tie':burst(x,y-54,8,mint);if(source)burst(source.x,source.y-54,8,mint);break;
   case 'pulse':
    add('surge',0,0,.62);
    if(o.count>1)add('label',972,365,.91,{msg:'弹开 ×'+o.count,col:mint});
    break;
   case 'break':
    add('unbutton',x,y-111,.56);
    if(!fx.some(e=>e.type==='label'&&e.msg==='破甲'&&abs(e.x-x)<210))
     add('label',min(1810,x+54),max(345,y-163),.73,{msg:'破甲',col:'#ffde84'});
    burst(x,y-104,7,'#ffcb7a');break;
   case 'interrupt':
    burst(x,y-78,18,mint);
    add('ring',x,y,.52,{r:204,col:mint});break;
   case 'pull':add('rush',x,y,.64,{top:o.flank==='上'});break;
   case 'gale':add('ring',x,y,.64,{r:233,col:'#ff97b9'});break;
   case 'build':case 'refund':
    add('ring',x,y,.429,{r:115,col:mint});burst(x,y-21,11,mint);break;
   case 'hit':{
    const ally=!!FW.kit[kind];
    add('impact',x+(ally?38:-38),y-67,.188,{ally});burst(x,y-70,3,ally?pink:gold);break
   }
   case 'kill':case 'wreck':
    add('poof',x,y,.46,{kind});burst(x,y-84,kind==='boss'?42:12,FW.kit[kind]?pink:gold);break;
   case 'fire':
    if(kind==='bear'){
     add('ring',x,y,.4,{r:o.r,col:'#ffd263'});
     add('paw',x+94,y-75,.35)
    }else if(kind==='bunny')add('flare',x+45,y-100,.2);
    break;
   case 'leak':flash=.33;add('label',221,y-70,1,{msg:'−1',col:'#ffb8c6'});break;
   case 'snag':
    add('pluck',x,y,.64,{source});burst(x,y-38,13,mint);break;
   case 'pay':case 'supply':{
    const a=x||285,b=y?y-139:196;
    add('label',a,b,1.02,{msg:'+'+(o.amount??15),col:'#ffea76'});
    if(x&&!quiet)add('coin',a,b,.91);break
   }
   case 'rain':
    for(let i=0;i<(quiet?8:37);i++)add('rain',145+i*313%1726,293+i*63%551,.54+i%7*.056,{i});
    break;
   case 'won':for(let i=0;i<6;i++)burst(270+i*264,330+(i%2)*278,14,i%2?pink:gold);break
  }
 }
 function paint(x,y,kind,frame,s){
  const [sheet,icon]=sprites[kind];
  if(sheet.naturalWidth){
   const pad=12*s/256;
   c.drawImage(frames(kind,sheet),frame%4*280,(frame>>2)*280,280,280,x-s/2-pad,y-s*.908-pad,s+2*pad,s+2*pad)
  }
  else if(icon.naturalWidth)c.drawImage(icon,x-s/2,y-s*.92,s,s)
 }
 function effects(){
  fx=fx.filter(q=>t-q.born<q.duration);
  for(const q of fx){
   const {x,y,col,s}=q,k=(t-q.born)/q.duration,d=1-(1-k)**2;
   c.save();c.globalAlpha=min(1,(1-k)*2.37);
   switch(q.type){
    case 'stitch':{
     const path=[[x,y],[q.tx,q.ty]];
     stroke(path,ink+'6a',11);stroke(path,col,7);
     c.setLineDash([8,12]);c.lineDashOffset=-d*55;stroke(path,white,4);
     const u=quiet?1:min(1,k*4);spark(x+(q.tx-x)*u,y+(q.ty-y)*u,25*(1-k),white);break
    }
    case 'fluff':{
     for(let i=0;i<10;i++){
      const a=i*2.4,h=(quiet?.48:d)*(80+8*i);
      ellipse(x+cos(a)*h,y+sin(a)*h*.48-40*sin(PI*k),27*(1-k)+13,22*(1-k)+14,'#ffeefdcd',4,white)
     }
     break
    }
    case 'unbutton':{
     const u=quiet?0:d;
     glow(honey,x,y,53);
     button(x+u*69,y-81*sin(u*PI)+u*52,19-6*k,u*5);
     for(let i=0;i<4;i++)ellipse(x-8+u*(i*24-36),y+u*(i%2?-45:39),14-6*k,10-4*k,'#fff6e3df');
     break
    }
    case 'rush':
     for(let i=0;i<5;i++){
      const b=(q.top?382:601)+i*44,a=quiet?1400:1840-1270*d;
      stroke([[a+132,b],[a,b]],'#ffc078ab',10);
      stroke([[a+16,b-14],[a,b],[a+16,b+14]],white,6)
     }
     break;
    case 'ring':{
     const r=q.r*(.23+.77*d);
     ellipse(x,y,r,r*.61,col+'26',(1-k)*11,col);
     ellipse(x,y,r*.88,r*.53,null,3,white);break
    }
    case 'flare':glow(honey,x,y,67);spark(x,y,31*(1-k),white);break;
    case 'impact':
     glow(q.ally?rose:honey,x,y,54);spark(x,y,34*(1-k),white);break;
    case 'paw':paw(x,y-29*d,d);break;
    case 'pluck':glow(moon,x,y-44,66,32);break;
    case 'coin':star(x+(256-x)*k*k,y+(88-y)*k-156*sin(PI*k),25-7*k,k*5);break;
    case 'label':caption(x,y-d*62,q.msg,40,col);break;
    case 'poof':{
     const w=sizes[q.kind]*(1-.7*k*k);
     c.translate(x,y-54*sin(k*PI));c.rotate((FW.kit[q.kind]?-1:1)*k*.67);
     c.globalAlpha*=(1-k);paint(0,0,q.kind,8,w);
     for(let i=0;i<5;i++)ellipse(cos(i*1.3)*d*63,-60+sin(i*1.3)*d*39,27*k+13,32*k+12,'#fff9faad');
     break
    }
    case 'confetti':{
     const a=x+q.dx*d,b=y+q.dy*d+76*k*k;
     if(s>10)spark(a,b,s*1.36,col);else star(a,b,s,TAU*k,col);break
    }
    case 'rain':{
     const left=(1-min(1,k*1.32))**1.55,xx=x+295*left,yy=y-822*left;
     glow(honey,xx,yy,70);stroke([[xx+37,yy-104],[xx,yy]],'#fffbad99',21);stroke([[xx+43,yy-122],[xx,yy]],'#fffaf0b5',7);
     star(xx,yy,31,k*3.4);if(!left)ellipse(x,y,92*(k-.73)*3,20,null,4,white);break
    }
   }
   c.restore()
  }
 }
 function cloth(g){
  const level=g.mode==='story'?g.stage:({sewing:5,mini:1,survival:2,puzzle:2,endless:4})[g.mode];
  const bed=beds[level].naturalWidth?beds[level]:beds[0];
  if(bed.naturalWidth)c.drawImage(bed,0,0,1920,1080);
  else{c.fillStyle='#ada4d3';c.fillRect(0,0,1920,1080)}
  const tint=['#3222671b','#59144518','#03645118','#3140613a','#34256324','#54276517'][level];
  c.fillStyle=tint;c.fillRect(0,0,1920,1080);
  c.fillStyle=edge;c.fillRect(0,0,1920,1080);
  // A warm nightlight marks the pillow. Its light changes with danger.
  const danger=g.foes.some(f=>f.x<475),throb=quiet?0:sin(t*(danger?9:2));
  c.save();c.globalAlpha=(danger?.65:.36)+throb*.08;
  glow(danger?rose:honey,83,534,302+throb*15,387);
  c.restore();
  if(!quiet)for(let i=0;i<23;i++){
   const x=(i*377+sin(i*.82+t*.6)*13+71)%1920,y=227+(i*247+53)%609-14*sin(t*.81+i);
   const a=sin(i*2.14+t*1.65);
   if(a>.08)spark(x,y,3+a*7,'#fff9d8a8')
  }
  if(g.mode==='story'&&level===1){
   c.fillStyle='#fa83992e';c.fillRect(1400,216,520,653);
   for(let j=0;j<3;j++)for(let i=0;i<4;i++){
    const x=1418+i*125+(t*47%119),y=339+j*205;
    stroke([[x+28,y-22],[x+5,y],[x+28,y+22]],'#fff4dc88',12)
   }
  }
  if(level===3)for(let i=0;i<16;i++){
   const x=2450-(i*431+t*58)%3000,y=284+i*45;
   glow(mist,x,y,290,85)
  }
  if(level===4&&!quiet)for(let i=0;i<52;i++){
   const x=(i*357.95+t*12)%1920,y=(i*89.11)%1080;
   spark(x,y,3+(1+sin(i*18+t*3))*4,'#fff7c683')
  }
  const warning=g.warning;
  if(warning||g.flank&&g.phase==='plan'){
   const up=(warning?.flank||g.flank)==='上',top=up?349:585;
   const progress=warning?1-warning.wind/FW.windTime:0;
   c.save();
   const tint=c.createLinearGradient(250,0,1920,0);
   tint.addColorStop(0,'#ff779911');tint.addColorStop(1,warning?'#ff874f65':'#ffcc8841');
   c.fillStyle=tint;c.fillRect(215,top,1705,225);
   c.setLineDash([13,13]);c.lineDashOffset=quiet?0:t*42;
   stroke([[221,top+3],[1920,top+3]],'#fff4cbcb',5);
   stroke([[221,top+221],[1920,top+221]],'#fff4cbcb',5);
   c.restore();
   // Gather the quilt toward the threatening corner, leaving faces unobscured.
   for(let i=0;i<6;i++){
    const xx=1820-i*245-(quiet?0:(t*102%245)),yy=top+110;
    const n=23+progress*22;
    stroke([[xx+n,yy-n],[xx,yy],[xx+n,yy+n]],'#f2826398',21);
    stroke([[xx+n,yy-n],[xx,yy],[xx+n,yy+n]],'#fff2b9d4',8)
   }
   if(warning){
    const r=95+progress*30;
    glow(rose,warning.x,warning.y-34,231,157);
    c.save();c.beginPath();c.ellipse(warning.x,warning.y,r,41,0,-PI/2,-PI/2+progress*TAU);
    c.strokeStyle='#ffef98';c.lineWidth=12;c.stroke();c.restore()
   }
  }
  if(!quiet&&g.gale)for(let i=0;i<27;i++){
   const x=1990-(i*171+t*473)%2020,y=204+i*23;
   stroke([[x+104,y-9],[x+37,y-5],[x,y]],'#ffe2ff78',4)
  }
  if(flash){c.fillStyle='rgba(247,58,98,'+flash*.55+')';c.fillRect(0,0,248,1080)}
 }
 function leash(a,b,preview,g,knots){
  const golden=g.mode==='story'&&g.stage===2;
  const line=[],dy=b.y-a.y,dx=b.x-a.x,d=Math.hypot(dx,dy)||1;
  const wave=fx.find(u=>u.type==='pluck'&&u.source===a);
  const f=wave?min(1,(t-wave.born)/wave.duration):1;
  const p=wave?min(.9,max(.1,((wave.x-a.x)*dx+(wave.y-a.y)*dy)/d/d)):.5;
  // Tie vertical yarn around the outside paws. Its true contact strip remains
  // centred on the feet and is shaded when selected or being placed.
  const side=abs(dy/d)**2,dir=Math.sign(dx)||1;
  const snap=fx.find(q=>q.type==='surge');
  const s=snap?min(1,(t-snap.born)/snap.duration):1;
  const force=quiet?0:snap?sin(s*PI*5)*(1-s)*87:sin(f*PI*4)*(1-f)*57;
  // Run the lower end out to a paw. Taper back to the true segment
  // before its first crossing, so every star stays on both strands.
  const lower=dy<0?a:b;
  const pawWidth=sizes[lower.kind]*.31*side;
  const sideSign=dx?(dy<0?dir:-dir):1;
  let span=min(d*.5,170);
  if(g.squad&&pawWidth>0)for(const knot of knots){
   if(knot.ends.includes(a))span=min(span,Math.hypot(knot.x-lower.x,knot.y-lower.y));
  }
  function at(k,offset=0){
   const u=min(1,d*(dy<0?k:1-k)/max(.01,span));
   const curl=sideSign*pawWidth*min(1,span/88)*(1-u*u*(3-2*u)+.26*sin(PI*u));
   return [a.x+dx*k+curl-offset*dy/d,a.y+dy*k-36+offset*dx/d]
  }
  if(a.fray>0){
   c.save();c.setLineDash([9,19]);const segment=Array.from({length:29},(_,i)=>at(i/28));
   stroke(segment,'#692853ae',13);stroke(segment,'#ff9aa9',8);c.restore();
   const x=a.x+dx*.5,y=a.y+dy*.5-36;
   ellipse(x,y,30,30,'#953950',4,'#ffe6c6');caption(x,y+1,Math.ceil(a.fray)+'秒',22);return
  }
  if(snap){
   c.save();c.globalAlpha=1-s;
   const color=golden?'#ffe67e':'#71ffec';
   const reach=g.pulseRange*(quiet?1:1-(1-s)**3);
   stroke([[a.x,a.y],[b.x,b.y]],color+'40',max(1,2*reach));
   c.beginPath();c.moveTo(a.x+dy/d*reach,a.y-dx/d*reach);c.lineTo(b.x+dy/d*reach,b.y-dx/d*reach);
   const ang=Math.atan2(-dx,dy);c.arc(b.x,b.y,reach,ang,ang+PI);
   c.lineTo(a.x-dy/d*reach,a.y+dx/d*reach);c.arc(a.x,a.y,reach,ang+PI,ang+TAU);
   c.lineWidth=6;c.strokeStyle=color;c.stroke();c.restore()
  }
  for(let i=0;i<=28;i++){
   const k=i/28,offset=force*min(k/p,(1-k)/(1-p));
   const knot=side*(63+sin(k*PI)*30)+(1-side)*(1-2*k)*51*dir;
   if(g.squad)line.push(at(k,offset));
   else line.push([a.x+dx*k+knot-offset*dy/d,a.y+dy*k-58+sin(k*PI)*(15+(quiet?0:3*cos(t*5)))+offset*dx/d])
  }
  c.save();c.globalAlpha=preview?.76:1;

  const danger=g.squad&&g.foes.some(f=>f.cutting>0&&f.scissors===a&&f.anchor===b);
  const yarn=danger?'#ff5571':g.squad?FW.threads[b.kind][2]:golden?'#ffbe3b':'#42c9b3';
  if(danger)stroke(line,'#fb4d6969',quiet?37:38+9*sin(10*t));
  stroke(line,'#40225399',24);stroke(line,g.squad?'#ffecc7':golden?'#d6742a':'#127874',18);
  stroke(line,yarn,14);
  c.setLineDash([6,11]);c.lineDashOffset=quiet?0:-t*18;c.lineCap='butt';
  stroke(line,g.squad?'#fff6e2ce':golden?'#fff2af':'#cdffea',g.squad?9:12);c.restore();
  for(const [x,y] of [line[0],line.at(-1)]){
   ellipse(x,y,14,14,yarn,3,white);spark(x,y,11,white)
  }
  if(danger){
   const p=line[dy<0?19:9];ellipse(...p,24,24,'#b63056',4,'#fff1d0');caption(p[0],p[1]+1,'!',31)
  }else if(g.squad&&!a.resisted&&FW.short(a,b)){
   const [x,y]=line[14];button(x,y,16,.18);
  }
  if(!quiet||wave){
   const xy=line[6+(Math.floor(t*13)%17)];glow(golden?honey:moon,...xy,31);spark(...xy,15,white)
  }
 }
 function knotMark(knot,show){
  const {x}=knot,y=knot.y-36,s=quiet?1:1+.08*sin(t*4);
  if(show)ellipse(x,knot.y,FW.knotRadius,FW.knotRadius,'#ffdd7155',4,'#fff6be');
  glow(honey,x,y,79*s);ellipse(x,y,32*s,32*s,'#af6271',4,white);
  star(x,y,28*s,.1,white);star(x,y,22*s,.1,gold);
  if(!quiet)for(let j=0;j<3;j++)spark(x+cos(t*1.6+j*2.095)*44,y+sin(t*1.6+j*2.095)*40,9,white)
 }
 function zone(u){
  const col=FW.bots[u.kind]?pink:u.kind==='kitty'?mint:'#ffdf83';
  if(u.r>0){
   c.save();
   const range=c.createRadialGradient(u.x,u.y,0,u.x,u.y,u.r);
   range.addColorStop(0,col+'09');range.addColorStop(.83,col+'16');range.addColorStop(1,col+'57');
   ellipse(u.x,u.y,u.r,u.r,range,6,'#6a45635e');
   c.setLineDash([18,12]);ellipse(u.x,u.y,u.r,u.r,null,5,white);c.restore()
  }
  glow(FW.bots[u.kind]?rose:moon,u.x,u.y-78,154,164);
  ellipse(u.x,u.y,92,34,col+'4a',6,col);ellipse(u.x,u.y,86,29,null,3,white)
 }
 function bar(x,y,width,f,col){
  c.beginPath();c.roundRect(x-width/2-4,y-4,width+8,18,9);c.fillStyle='#54386ac7';c.fill();
  if(f>0){c.beginPath();c.roundRect(x-width/2,y,max(5,width*f),10,5);c.fillStyle=col;c.fill()}
 }
 function actor(u,g,focus){
  const {kind,x,y,slow}=u,ally=!!FW.kit[kind],w=sizes[kind];
  const speed=kind==='wing'?13:kind==='boss'?4.2:7;
  const local=t+(u.base??u.y)*.021+(ally?x*.011:0);
  const feet=abs(sin(local*speed*.5));
  const attack=u.fire||0,rest=u.hurt||0;
  const idle=local%4.77;
  const ready=ally&&u.timer>0&&u.timer<.15&&kind!=='chick'&&g.phase==='live'&&
   g.foes.some(f=>Math.hypot(f.x-x,f.y-y)<=u.r);
  const frame=quiet?0:rest>.5?8:u.cutting>0?5+Math.floor(local*5)%3:u.grabbed&&u.loot&&local%1.7<.35?6:attack>.04?min(7,5+Math.floor((1-attack)*3)):ready?4:slow>0?9:
   ally?idle<.14?3:idle<.59?2:idle<2.22?1:0:Math.floor(local*7)%3;
  const lift=quiet?0:!ally&&!slow&&!attack?(kind==='wing'?38:11)*feet:
   attack*(kind==='bear'?8:17)+max(0,4*sin(local*4));
  const kick=!ally?-16:kind==='bear'?21:kind==='bunny'?-12:0;
  const step=quiet?0:rest*(ally?-12:16)+kick*attack;
  const width=kind==='boss'?116:w*.334;
  if(ready&&!quiet)glow(honey,x+42,y-69,64);
  if(kind==='chick'&&u.timer<1.1)glow(honey,x,y-78,w*.73);
  if(kind==='boss')glow(rose,x,y-90,w*.65);
  if(u.chill>0){
   ellipse(x,y,width,17,'#93e4ff6f',4,'#dcffff');
   for(let j=0;j<4;j++)spark(x+cos(j*3.8)*width,y-14-15*(quiet?0:sin(t*4+j)),9,'#d1ffff')
  }
  if(slow>0)glow(moon,x,y-56,width*1.65);
  c.save();
  if(focus&&focus!==u&&abs(focus.x-x)<.53*w&&abs(y-focus.y)<w*.85&&
    (focus.y<=y||!ally&&FW.kit[focus.kind]))c.globalAlpha=.43;
  paint(x+step,y-lift,kind,frame,w);
  c.restore();
  if(u.armored){
   const a=x+step-w*.252,b=y-lift-w*.48;
   button(a,b,20,-.24)
  }
  if(u.loot>0)star(x+w*.32,y-w*.56,18,.14,gold);
  if(u.cutting>0){
   const j=y-w*.89-15;
   ellipse(x,j,27,27,'#a42b5c',4,white);caption(x,j+1,Math.ceil(u.cutting),31);
  }
  if(u.tug>0)stroke([[x+w*.53,y-37],[x+w*.36,y-21],[x+w*.53,y-8]],'#ffdf9e',8);
  if(slow>0){
   c.save();c.beginPath();c.ellipse(x,y-35,width,18,0,0,PI);
   c.lineWidth=12;c.strokeStyle='#2a727f';c.stroke();c.lineWidth=7;c.strokeStyle=mint;c.stroke();c.restore();
   for(let i=0;i<3;i++)star(x+55*cos(i*2.094+t*6),y-w*.73+13*sin(i*2.094+t*6),12,t)
  }
 }
 function labels(actors,focus,tying){
  const taken=[];
  for(const u of actors){
   const {kind,x,y,hp}=u,w=sizes[kind],ally=!!FW.kit[kind];
   if(kind==='chick'&&!tying)bar(x,y+16,78,1-u.timer/12,gold);
   if(hp>=u.maxHp&&kind!=='boss')continue;
   const len=kind==='boss'?185:97;
   let b=y-w*(kind==='bunny'?.93:.82)-(u.cutting>0?77:12);
   // Stack meters above nearby faces, leaving the combat silhouettes readable.
   for(const v of actors){
    if(v===u||abs(x-v.x)>(len+sizes[v.kind]*.46)*.5)continue;
    const top=v.y-sizes[v.kind]*.76;
    if(b>top&&b<v.y-15)b=top-14
   }
   for(let i=0;i<6&&taken.some(a=>abs(a[0]-x)<(len+a[2])*.5+6&&abs(a[1]-b)<22);i++)b-=23;
   if(b<162&&kind!=='boss'&&u!==focus)continue;
   b=max(164,b);
   if(kind==='boss')caption(min(x,1830),b-29,u.wind?'蓄力中':u.enraged?'月风 · 噩梦团':'噩梦团',29,'#ffe7a4');
   bar(x,b,len,hp/u.maxHp,ally?mint:pink);taken.push([x,b,len])
  }
  if(focus){
   const {x,y,kind}=focus,w=sizes[kind],r=w*.418;
   for(const dir of [-1,1]){
    const k=x+dir*(r+6+(quiet?0:sin(t*6)*3)),j=y-w*.33;
    const pts=[[k+dir*13,j-15],[k,j],[k+dir*13,j+15]];
    stroke(pts,ink,15);stroke(pts,white,8)
   }
  }
 }
 function forecast(g){
  // Full-wave lineup, separate from the short-horizon entry arrows.
  const counts={};for(const e of g.queue)counts[e.kind]=(counts[e.kind]||0)+1;
  const items=Object.entries(counts),width=127*items.length+34,x=1871-width,y=249;
  c.save();c.beginPath();c.roundRect(x,y,width,85,37);
  c.fillStyle='#473359e8';c.fill();c.lineWidth=4;c.strokeStyle='#ffebc7';c.stroke();
  c.beginPath();c.roundRect(x+8,y+8,width-16,69,29);
  c.setLineDash([7,7]);c.strokeStyle='#dec5edaa';c.lineWidth=2;c.stroke();c.restore();
  for(let i=0;i<items.length;i++){
   const [key,n]=items[i],cx=x+52+i*127;
   paint(cx,y+72,key,0,69);
   caption(cx+55,y+44,'×'+n,29,key==='boss'?'#ffe289':white)
  }
 }
 function draw(g,dt,kind,cursor,focus,calm,tying=false){
  quiet=calm;t+=dt;flash=max(0,flash-dt);c.lineCap=c.lineJoin='round';cloth(g);
  const plan=g.phase==='plan';
  const ghost=cursor&&kind?{...cursor,kind,r:g.radius(kind)}:null;
  if((plan||kind)&&g.active){
   c.save();c.strokeStyle='#fff6d7c7';c.lineWidth=4;c.setLineDash([16,12]);
   c.fillStyle='#f2fff719';c.beginPath();c.roundRect(305,365,920,435,27);c.fill();c.stroke();c.restore()
  }
  const blocked=ghost&&g.check(kind,ghost.x,ghost.y);
  if(focus)zone(focus);else if(ghost&&!blocked)zone(ghost);
  if(g.teaching&&!ghost&&!focus){
   const a=kind==='chick'?475:839,b=578;
   glow(honey,a,b,127,76);
   ellipse(a,b,79+(quiet?0:sin(t*4)*5),38,'#fffcef42',5,white);
   stroke([[a-27,b],[a+27,b]],white,9);stroke([[a,b-24],[a,b+24]],white,9)
  }
  const actors=g.units.concat(g.foes).sort((a,b)=>a.y-b.y);
  for(const u of actors){
   const w=sizes[u.kind];
   glow(shade,u.x+7,u.y+1,w*.435,w*.143);glow(shade,u.x,u.y-2,w*.32,w*.088)
  }
  const cords=ghost&&!blocked?FW.linkPairs([...g.units,ghost]):g.pairs;
  for(const [a,b] of cords)if(!a.fray&&(a===ghost||b===ghost||focus===a||focus===b))
   stroke([[a.x,a.y],[b.x,b.y]],g.mode==='story'&&g.stage===2?'#ffe97b45':'#67fff432',208);
  let first=true;const busy=[];
  for(const q of g.preview){
   if(busy.some(y=>abs(q.y-y)<54))continue;busy.push(q.y);
   const x=1871+(quiet?0:sin(t*6)*6),y=q.y-37;
   stroke([[x+18,y-18],[x,y],[x+18,y+18]],'#784c78',22);
   stroke([[x+18,y-18],[x,y],[x+18,y+18]],white,10);
   if(plan&&first){
    const base=max(407+sizes[q.kind]*.89,q.y);first=false;
    glow(shade,1687,base+5,89,29);
    paint(1687,base,q.kind,1,sizes[q.kind]);
    caption(1687,base-sizes[q.kind]*.89-25,FW.bots[q.kind].title,32)
   }
  }
  if(plan)forecast(g);
  if(g.mode==='puzzle'&&!plan&&g.active){
   for(const [bit,b] of [[1,419],[2,738]]){
    const done=g.stats.sides&bit;
    ellipse(109,b,37,37,'#533b6cb8',4,done?gold:'#fff4da');
    if(done)star(109,b,25,0);else caption(109,b,bit===1?'上':'下',30);
   }
  }
  for(const f of g.pulseTargets){
   const w=sizes[f.kind]*.43;
   ellipse(f.x,f.y,w,24,'#67ffcf41',5,mint);
   spark(f.x+w,f.y,12,white)
  }
  for(const u of actors)if(FW.kit[u.kind])actor(u,g,focus);
  const knots=g.squad&&ghost&&!blocked?FW.starKnots(cords.filter(([a])=>!a.fray)):g.knots;
  for(const [a,b] of cords)leash(a,b,a===ghost||b===ghost,g,knots);
  if(g.squad){
   for(const knot of knots)knotMark(knot,knot.ends.includes(focus)||knot.ends.includes(ghost));
   if(tying&&focus)for(const u of g.units)if(u.kind!=='kitty'&&Math.hypot(u.x-focus.x,u.y-focus.y)<=focus.r){
    ellipse(u.x,u.y,83,25,'#66fed85c',6,'#fffceb');
    const y=u.y+15,w=53;
    c.beginPath();c.roundRect(u.x-w,y-20,2*w,43,21);c.fillStyle='#43305de8';c.fill();
    caption(u.x,y+2,FW.threads[u.kind][0],26,'#fff1ae')
   }
  }
  for(const u of actors)if(FW.bots[u.kind])actor(u,g,focus);
  labels(actors,focus,tying);
  if(g.teaching&&!ghost&&!focus&&!kind)caption(839,651,'点这里放棉花兔',32);
  if(ghost){
   const {x,y}=ghost;
   if(blocked){
    const near=g.neighbor(x,y),s=FW.spacing;
    if(near)ellipse(near.x,near.y,s.x,s.x/s.y,'#f154683b',5,'#ff96a4');
    glow(rose,x,y-28,105,78)
   }
   c.save();c.globalAlpha=blocked?.43:.8;paint(x,y,kind,0,sizes[kind]);c.restore();
   if(blocked)caption(x,y-62,'×',63,'#ff889b')
  }
  for(const s of g.shots)if(s.lob)cotton(s);else trail(s);
  effects()
 }
 return {draw,event,reset,sizes}
})();
