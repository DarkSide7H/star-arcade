// Card and battle use the same garments. Anchors are the knot, the centre
// of the hat brim, and the collar (not the centre of the image rectangle).
const Wardrobe=(()=>{
 'use strict';
 const cut={
  bow:[0,320,232,574,499],hat:[1,247,389,455,480],scarf:[2,320,102,570,387]
 };
 // Each fitting: x, y, contact width (% of sprite), tilt (degrees).
 // Portrait first. The second row is the battle rig at rest.
 const fit={
  bunny:[[70,32,36,15],[50,34,43,-7],[52,70,40,-3],
         [68,32,32,10],[51,35,40,-12],[54,71,34,-6]],
  bear: [[28,21,38,-21],[48,18,52,-7],[51,61.5,48,-2]],
  kitty:[[41,26,35,-18],[58,25,43,-8],[60,65,42,-3]],
  chick:[[33,27,37,-22],[50,23,51,-5],[51,68,51,-1],
         [36,32,35,-24],[52,29,49,-9],[55,72,50,-5]],
  sheep:[[32,23,36,-20],[51,19,45,6],[51,62,49,-1],
         [36,27,34,-22],[53,26,42,-2],[53,67,44,-8]],
  elephant:[[29,22,36,-18],[50,18,44,4],[52,61,37,0],
            [33,28,33,-22],[53,25,42,-3],[54,65,35,-4]],
  raccoon:[[67,24,33,18],[54,22,44,9],[56,62,42,1],
           [64,27,31,16],[52,27,41,6],[55,65,40,-4]],
  hedgehog:[[31,22,39,-28],[50,17,53,-8],[53,64,45,0],
            [36,27,34,-26],[53,22,48,-12],[56,67,39,-4]],
  sloth:[[31,22,37,-17],[49,20,55,-9],[52,67,44,-2],
         [34,29,34,-21],[49,27,51,-15],[54,71,39,-8]],
  hamster:[[30,21,35,-19],[51,19,49,9],[51,61,40,-1],
           [35,26,32,-23],[52,25,45,2],[54,66,37,-6]],
  penguin:[[31,26,36,-17],[50,26,44,-7],[51,64,48,0],
           [36,32,33,-21],[52,34,39,-11],[55,69,43,-5]],
  dog:[[30,21,37,-21],[49,18,50,8],[51,58.5,46,-1],
       [34,28,33,-24],[51,26,44,2],[55,62.5,42,-6]],
  spider:[[37,17,36,-20],[50,18,48,5],[52,59,44,-1],
          [40,26,33,-23],[53,25,44,-1],[55,63,39,-6]],
  rooster:[[32,25,34,-17],[51,21,43,-5],[51,61,40,2],
           [35,31,30,-21],[52,28,40,-10],[54,66,36,-4]],
  hippo:[[31,22,37,-22],[49,17,49,7],[50,61,45,1],
         [34,28,33,-25],[52,25,45,2],[55,66,40,-5]],
  fox:[[36,21,32,-19],[56,21,43,5],[56,62,40,0],
       [36,26,29,-20],[52,28,38,1],[51,66,35,-5]],
  otter:[[33,20,38,-21],[47,19,49,-8],[51,60,41,1],
         [39,26,35,-22],[50,26,45,-12],[54,65,39,-6]],
  bat:[[32,26,33,-26],[50,23,40,-6],[52,64,39,-1],
       [36,31,30,-25],[53,30,36,-10],[55,68,35,-5]],
  deer:[[31,28,34,-23],[50,22,40,-3],[51,61,40,0],
        [35,32,31,-24],[52,31,37,-8],[54,65,36,-6]],
  seal:[[69,19,35,18],[52,17,50,6],[52,59,51,0],
        [68,26,32,12],[53,26,46,1],[55,66,47,-6]]
 };
 const sway=[0,.04,0,-.048,-.102,.06,.154,.042,-.143,-.075,.054,-.017];
 const bob=[0,.022,.031,.009,-.093,.052,.085,.024,-.099,-.048,.042,.01];
 const turn=[0,.042,-.04,-.081,.061,.18,.222,.133,-.143,-.09,.072,0];
 // Projected 3D ear, forehead and neck for both new rigs in all 12 poses.
 const poses={
  bear:[
   [28.6,24.2,49.9,17.5,51.9,60.7],
   [31.8,22.3,53.2,16.4,53.1,60.1],
   [28.4,21.9,49.4,14.7,52.2,59.5],
   [25.4,25.2,46.5,17.7,50.9,60.7],
   [22.2,32,43.2,23.6,48.3,63],
   [35.1,20.5,55.8,13.9,54.2,59.4],
   [37.2,20.4,57.6,13.7,54.3,59.4],
   [36.7,22.4,58.1,17.8,54.7,60.5],
   [19.9,32,41.4,24.7,48,63.3],
   [26.8,27.3,49,22.8,50.4,62.6],
   [34.6,22.4,55.4,15.1,55,59.8],
   [27.8,26.1,49.1,19.2,51.5,61.4]
  ],
  kitty:[
   [41.1,31.1,59.1,24.6,61,63],
   [44.2,29.3,62.2,23.5,62.1,62.4],
   [41,28.9,58.8,22,61.2,61.8],
   [38.2,31.9,56.1,24.8,59.9,62.9],
   [40.1,38.7,57.7,30.7,62.4,65.6],
   [45.4,27.6,62.8,21.4,61.5,61.7],
   [45.8,27.5,62.9,21.2,60,61.7],
   [47.1,29.5,65.1,24.8,62.1,62.8],
   [40.2,38.9,58.5,31.8,64.4,66.1],
   [43.1,34.1,62,29.4,63.2,64.9],
   [44.4,29.4,61.9,22.5,61.7,62.1],
   [40.4,32.8,58.4,26.2,60.5,63.7]
  ],
 };
 const rad=Math.PI/180;
 const anchors={};
 function place(k,id,f=-1){
  const cache=(anchors[k]??={})[id]??=[];
  return cache[f+1]??=project(k,id,f)
 }
 function project(k,id,f){
  const [i,ax,ay,contact,h]=cut[id];
  const points=poses[k];
  let [x,y,w,a]=fit[k][i+(f>=0&&!points?3:0)];
  if(f>=12){
   const offsets=LifeFits[k]?.[f-12];
   if(offsets){
    const neck=id==='scarf';
    if(points){
     x+=offsets[2*i];y+=offsets[2*i+1];a+=offsets[neck?7:6]
    }else{
     const j=neck?3:0,roll=offsets[j+2],r=roll*rad;
     const dx=x-52,dy=y-(neck?65:43);
     x+=offsets[j]+dx*(Math.cos(r)-1)-dy*Math.sin(r);
     y+=offsets[j+1]+dy*(Math.cos(r)-1)+dx*Math.sin(r);
     a+=roll;
     if(neck){
      // Leave the embroidered mouth visible on a deep nod.
      if(f===22)y+=k==='chick'?4.5:2.7;
      if(f===18&&k==='hippo')y+=3
     }
    }
   }
  }else if(f>0){
   let slope=sway[f],lift=bob[f];
   if(points){
    x+=points[f][i*2]-points[0][i*2];
    y+=points[f][i*2+1]-points[0][i*2+1]
   }else{
    const neck=i===2;
    if(k==='chick'||k==='bunny'){slope*=1.15;lift*=1.2}
    const dx=(x-50)*(1-.41*lift),dy=(y-89)*(1+.74*lift);
    x=50+dx*Math.cos(slope)-dy*Math.sin(slope)+turn[f]*(neck?3:10);
    y=89+dy*Math.cos(slope)+dx*Math.sin(slope);
    if(k==='elephant'&&[4,8,9].includes(f))x+=f===8?6.6:4;
    // The hippo and rooster tip their heads back during the wind-up.
    if(!neck&&(k==='hippo'||k==='rooster'))y-=[0,0,0,0,-1,2,4,1,0,0,0,0][f];
    if(neck&&k==='hippo')y-=[0,0,0,0,-1,3,5,2,0,0,0,0][f];
    if(k==='seal'&&i===0)x-=[0,0,0,0,0,2,5,1,0,0,0,0][f];
   }
   w*=1-.41*lift;
   a+=slope/rad
  }
  return {x,y,a,w:w/contact,ax,ay,h}
 }
 // Where the original character already wears a hat or a scarf, swap to
 // the clean rig for that slot only. Its poses have the same frame bounds.
 function base(k,id){
  const swap=(id==='scarf'&&k==='sheep')||
   ((id==='bow'||id==='hat')&&['seal','otter','spider'].includes(k))||
   (id==='hat'&&['sloth','raccoon','penguin'].includes(k));
  return swap?'plain-'+k:k
 }
 const images={},loaded={},small={},paws={},cloth={};
 function ready(id){
  if(!cut[id])return;
  if(id==='scarf'&&!paws.bear){
   for(const k of ['bear','kitty']){
    const im=paws[k]=new Image();
    im.src=k+'-paws.webp'
   }
  }
  if(!cloth[id]){
   const sheet=cloth[id]=new Image();
   sheet.src='motion-'+id+'.webp'
  }
  if(!images[id]){
   const im=images[id]=new Image();
   im.src='wear-'+id+'.webp';
   loaded[id]=im.decode().then(()=>{
    // Bake contact shadows once. Never blur or allocate surfaces during combat.
    const tile=small[id]=document.createElement('canvas');
    tile.width=256;tile.height=Math.round(im.naturalHeight*.4);
    const c=tile.getContext('2d');
    c.imageSmoothingQuality='high';
    c.shadowColor='#4412309e';c.shadowOffsetY=4;c.shadowBlur=5;
    c.drawImage(im,0,0,tile.width,tile.height)
   }).catch(()=>{delete images[id]})
  }
  return loaded[id]
 }
 function paint(c,k,id,left,top,size,f,swing=null){
  if(!images[id]?.naturalWidth||!fit[k])return;
  const {x,y,a,w,ax,ay,h}=place(k,id,f);
  const s=size/100;
  c.save();c.translate(left+x*s,top+y*s);c.rotate(a*rad);
  const roll=cloth[id];
  if(roll?.naturalWidth&&swing!==null){
   // Five separately simulated shapes; the attachment point stays fixed.
   const frame=Math.max(0,Math.min(4,Math.round(2+swing*2)));
   const width=roll.naturalWidth/5;
   if(size>=330){
    c.shadowColor='#46122f88';c.shadowBlur=size*.009;c.shadowOffsetY=size*.009
   }
   c.drawImage(roll,frame*width,0,width,roll.naturalHeight,-ax*w*s,-ay*w*s,640*w*s,h*w*s)
  }else c.drawImage(size<360&&small[id]||images[id],-ax*w*s,-ay*w*s,640*w*s,h*w*s);
  c.restore();
  // Raised paws pass in front of the fabric on the attack frames.
  if(f<12&&id==='scarf'&&paws[k]?.naturalWidth&&((f>=5&&f<=7)||f===10)){
   c.drawImage(paws[k],f%4*256,(f>>2)*256,256,256,left,top,size,size)
  }
 }
 function layer(k,id){
  if(!id)return '';
  const {x,y,a,w,ax,ay}=place(k,id);
  return '<img class="wear-piece" draggable="false" alt="" src="wear-'+id+'.webp" style="width:'+640*w+'%;left:'+(x-ax*w)+'%;top:'+(y-ay*w)+'%;transform-origin:'+ax/6.4+'% '+ay*100/cut[id][4]+'%;rotate:'+a+'deg">'
 }
 function portrait(k,id){
  return '<img class="wear-base" draggable="false" alt="" src="'+base(k,id)+'.webp">'+layer(k,id)
 }
 function hit(k,id,dx,dy){
  if(!fit[k]||!id||id==='scarf')return false;
  const {x,y,w,a}=place(k,id,0);
  const u=100*(dx+(k==='kitty'?.585:.5))-x,v=100*(.908-dy)-y;
  const r=a*rad;
  const l=(u*Math.cos(r)+v*Math.sin(r))/w,m=(v*Math.cos(r)-u*Math.sin(r))/w;
  return id==='hat'?Math.hypot(l/225,(m+126)/205)<1||Math.hypot(l-288,m+108)<100:Math.hypot(l/280,m/153)<1
 }
 function badge(k,id){
  return '<span class="wear-badge '+(id||'')+'">'+portrait(k,id)+'</span>'
 }
 return {ready,paint,portrait,hit,base,badge}
})();
