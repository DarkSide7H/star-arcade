// All effects consume events after the combat tick. Only the simulation awards stars and hits.
const Stage=(()=>{
 const c=document.getElementById('arena').getContext('2d',{alpha:false});
 const {sin,cos,PI,abs,max,min}=Math,TAU=2*PI,white='#fffbde',gold='#ffcf39',mint='#72ffe5',ink='#5a376c',pink='#ff759b';
 const sprites={},sizes={bunny:251,bear:226,chick:183,kitty:218,puff:176,wing:169,tank:222,boss:303};
 const art=file=>{const a=new Image();a.src=file+'.webp';return a};
 const beds=['bed','dream2','dream3','dream4','dream5'].map(art);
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
 function trail(obj){
  const dx=obj.target.x-obj.x,dy=obj.target.y-76-obj.y,l=Math.hypot(dx,dy)||1;
  for(let i=1;i<=5;i++){
   const a=obj.x-dx/l*i*14,b=obj.y-dy/l*i*14+sin(4*i+t*20)*6;
   if(i%2)spark(a,b,13-i,white);else ellipse(a,b,6,6,'#ffd17b')
  }
  const x=obj.x,y=obj.y;
  ellipse(x,y,37,37,'#fffba729');star(x,y,29,t*4,'#fff6cd');star(x,y,23,t*4)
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
 function event(name,o){
  const {kind,x,y}=o;
  switch(name){
   case 'build':case 'refund':
    add('ring',x,y,.429,{r:124,col:mint});burst(x,y-21,11,mint);break;
   case 'hit':burst(x,y-70,3,FW.kit[kind]?pink:gold);break;
   case 'kill':case 'wreck':
    add('poof',x,y,.46,{kind});burst(x,y-84,kind==='boss'?42:12,FW.kit[kind]?pink:gold);break;
   case 'fire':
    if(kind==='bear')add('ring',x,y,.359,{r:o.r,col:'#ffde73'});
    break;
   case 'leak':flash=.33;add('label',221,y-70,1,{msg:'−1',col:'#ffb8c6'});break;
   case 'snag':
    add('pluck',x,y,.73);burst(x,y-38,13,mint);break;
   case 'pay':case 'supply':{
    const a=x||285,b=y?y-139:196;
    add('label',a,b,1.02,{msg:'+'+(name==='supply'&&o.amount===12?12:15),col:'#ffea76'});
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
  if(sheet.naturalWidth)c.drawImage(sheet,frame%4*256,(frame>>2)*256,256,256,x-s/2,y-s*.908,s,s);
  else if(icon.naturalWidth)c.drawImage(icon,x-s/2,y-s*.92,s,s)
 }
 function effects(){
  fx=fx.filter(q=>t-q.born<q.duration);
  for(const q of fx){
   const {x,y,col,s}=q,k=(t-q.born)/q.duration,d=1-(1-k)**2;
   c.save();c.globalAlpha=min(1,(1-k)*2.37);
   switch(q.type){
    case 'ring':ellipse(x,y,q.r*d,q.r*d*.697,col+'2a',8*(1-k),col);break;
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
     stroke([[xx+37,yy-104],[xx,yy]],'#fffbad99',21);stroke([[xx+43,yy-122],[xx,yy]],'#fffaf0b5',7);
     star(xx,yy,31,k*3.4);if(!left)ellipse(x,y,92*(k-.73)*3,20,null,4,white);break
    }
   }
   c.restore()
  }
 }
 function cloth(g){
  const level=g.mode==='story'?g.stage:({mini:1,survival:2,puzzle:2,endless:4})[g.mode];
  const bed=beds[level].naturalWidth?beds[level]:beds[0];
  if(bed.naturalWidth)c.drawImage(bed,0,0,1920,1080);
  else{c.fillStyle='#ada4d3';c.fillRect(0,0,1920,1080)}
  const tint=['#3222671b','#59144518','#03645118','#3140613a','#34256324'][level];
  c.fillStyle=tint;c.fillRect(0,0,1920,1080);
  if(g.mode==='story'&&level===1){
   c.fillStyle='#fa83992e';c.fillRect(1400,216,520,653);
   for(let j=0;j<3;j++)for(let i=0;i<4;i++){
    const x=1418+i*125+(t*47%119),y=339+j*205;
    stroke([[x+28,y-22],[x+5,y],[x+28,y+22]],'#fff4dc88',12)
   }
  }
  if(level===3)for(let i=0;i<16;i++){
   const x=2450-(i*431+t*58)%3000,y=284+i*45;
   const f=c.createRadialGradient(x,y,0,x,y,266);
   f.addColorStop(0,'#edfaff5c');f.addColorStop(1,'#ffffff00');
   ellipse(x,y,266,62,f)
  }
  if(level===4&&!quiet)for(let i=0;i<52;i++){
   const x=(i*357.95+t*12)%1920,y=(i*89.11)%1080;
   spark(x,y,3+(1+sin(i*18+t*3))*4,'#fff7c683')
  }
  if(!quiet&&g.foes.some(e=>e.kind==='boss'))for(let i=0;i<27;i++){
   const x=1990-(i*171+t*473)%2020,y=204+i*23;
   stroke([[x+104,y-9],[x+37,y-5],[x,y]],'#ffe2ff78',4)
  }
  if(flash){c.fillStyle='rgba(247,58,98,'+flash*.55+')';c.fillRect(0,0,248,1080)}
 }
 function leash(a,b,preview,g){
  const golden=g.mode==='story'&&g.stage===2;
  const line=[],dy=b.y-a.y,dx=b.x-a.x,d=Math.hypot(dx,dy)||1;
  const wave=fx.find(u=>u.type==='pluck'&&Math.abs((u.x-a.x)*dy-(u.y-a.y)*dx)/d<62);
  const f=wave?(t-wave.born)/wave.duration:1;
  const p=wave?min(.9,max(.1,((wave.x-a.x)*dx+(wave.y-a.y)*dy)/d/d)):.5;
  const force=quiet?0:sin(f*PI*4)*(1-f)*72;
  for(let i=0;i<=20;i++){
   const k=i/20;
   line.push([a.x+dx*k-force*min(k/p,(1-k)/(1-p)),a.y+dy*k-53+sin(k*PI)*(22+3*cos(t*5))])
  }
  c.save();c.globalAlpha=preview?.72:1;
  stroke(line,'#67437873',23);stroke(line,golden?'#f79d37':'#38b4ae',17);
  c.setLineDash([7,11]);c.lineDashOffset=-t*15;c.lineCap='butt';
  stroke(line,golden?'#fff29b':'#a4fff2',13);c.restore();
  const xy=line[4+(Math.floor(t*13)%14)];spark(...xy,11,white)
 }
 function zone(u){
  if(u.r>0){
   c.save();c.setLineDash([17,11]);ellipse(u.x,u.y,u.r,u.r,'#fff5ca23',5,white);c.restore()
  }
  ellipse(u.x,u.y,87,36,'#fffac953',5,white)
 }
 function bar(x,y,width,f,col){
  c.beginPath();c.roundRect(x-width/2-4,y-4,width+8,18,9);c.fillStyle='#54386ac7';c.fill();
  if(f>0){c.beginPath();c.roundRect(x-width/2,y,max(5,width*f),10,5);c.fillStyle=col;c.fill()}
 }
 function actor(u,g){
  const {kind,x,y,hp,slow}=u,ally=!!FW.kit[kind],w=sizes[kind];
  const speed=kind==='wing'?13:kind==='boss'?4.2:7;
  const local=t+(u.base??u.y)*.021;
  const feet=abs(sin(local*speed*.5));
  const attack=u.fire||0,rest=u.hurt||0;
  const idle=local%4.77;
  const frame=quiet?0:rest>.5?8:attack>.1?min(7,4+Math.floor((1-attack)*4)):slow>0?9:
   ally?idle<.14?3:idle<.59?2:idle<2.22?1:0:Math.floor(local*7)%3;
  const lift=quiet?0:!ally&&!slow&&!attack?(kind==='wing'?42:11)*feet:attack*16+max(0,5*sin(local*4));
  const step=quiet?0:rest*(ally?-12:16)+(!ally&&attack?-16*attack:0);
  const width=kind==='boss'?116:w*.319;
  ellipse(x,y,width,26,'#563b7831');ellipse(x,y,width*.76,18,'#54376230');
  paint(x+step,y-lift,kind,frame,w);
  if(slow>0){
   ellipse(x,y-31,width,19,null,9,mint);
   for(let i=0;i<3;i++)star(x+55*cos(i*2.094+t*6),y-w*.79+13*sin(i*2.094+t*6),12,t)
  }
  if(kind==='boss'){
   caption(x,y-w*.816-33,'噩梦团',29,'#ffe7a4')
  }
  if(kind==='chick')bar(x,y+17,83,1-u.timer/12,gold);
  if(hp<u.maxHp||kind==='boss')bar(x,y-w*.816,kind==='boss'?189:107,hp/u.maxHp,ally?mint:pink)
 }
 function draw(g,dt,kind,cursor,focus,calm){
  quiet=calm;t+=dt;flash=max(0,flash-dt);c.lineCap=c.lineJoin='round';cloth(g);
  const plan=g.phase==='plan';
  const ghost=cursor&&kind?{...cursor,kind,r:g.radius(kind)}:null;
  if((plan||kind)&&g.active){
   c.save();c.strokeStyle='#fff6d7c7';c.lineWidth=4;c.setLineDash([16,12]);
   c.fillStyle='#f2fff719';c.beginPath();c.roundRect(305,365,920,435,27);c.fill();c.stroke();c.restore()
  }
  const blocked=ghost&&g.check(kind,ghost.x,ghost.y);
  if(focus)zone(focus);else if(ghost&&!blocked)zone(ghost);
  if(plan&&!ghost&&!focus&&g.index===0&&!g.units.length){
   const a=kind==='chick'?475:839,b=578;
   ellipse(a,b,79+sin(t*4)*5,38,'#fffcef42',5,white);
   stroke([[a-27,b],[a+27,b]],white,9);stroke([[a,b-24],[a,b+24]],white,9)
  }
  for(const [a,b] of g.cords)leash(a,b,false,g);
  if(ghost&&!blocked&&kind==='kitty'){
   const d=u=>Math.hypot(u.x-ghost.x,u.y-ghost.y),v=u=>d(u)-(u.kind==='bear'?600:0);
   const p=g.units.filter(u=>u.kind!=='kitty'&&d(u)<=ghost.r).sort((a,b)=>v(a)-v(b))[0];
   if(p)leash(ghost,p,true,g)
  }
  let i=0;const busy=[];
  for(const q of g.preview){
   if(busy.some(y=>abs(q.y-y)<54))continue;busy.push(q.y);
   const x=1871+(quiet?0:sin(t*6)*6),y=q.y-37;
   stroke([[x+18,y-18],[x,y],[x+18,y+18]],'#784c78',22);
   stroke([[x+18,y-18],[x,y],[x+18,y+18]],white,10);
   if(plan&&i++===0){
    paint(1716,q.y,q.kind,1,sizes[q.kind]);
    caption(1715,q.y-sizes[q.kind]*.904-25,FW.bots[q.kind].title,32)
   }
  }
  for(const u of g.units.concat(g.foes).sort((a,b)=>a.y-b.y))actor(u,g);
  if(plan&&!ghost&&!focus&&g.index===0&&!g.units.length&&!kind){
   caption(839,651,'点这里放棉花兔',32)
  }
  if(ghost){
   c.save();c.globalAlpha=blocked?.45:.77;paint(ghost.x,ghost.y,kind,0,sizes[kind]);c.restore();
   if(blocked)caption(ghost.x,ghost.y-62,'×',63,'#ff889b')
  }
  for(const s of g.shots)trail(s);
  effects()
 }
 return {draw,event,reset,sizes}
})();
