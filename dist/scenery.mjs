import * as T from './vendor/three.module.min.js';
import {sample,add,mix} from './trail.mjs';
const V=p=>new T.Vector3(...p);
export function world(key,cfg){
 let seed={tree:731,peak:528,reef:294}[key];const rnd=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
 const pick=a=>a[Math.floor(rnd()*a.length)];
 const S=new T.Group(); const anim=[];const meshes=[];
 const m=(c,r=.75,met=0)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:met,flatShading:true});
 const gems=(c)=>new T.MeshPhysicalMaterial({color:c,roughness:.19,metalness:.07,clearcoat:.86});
 const emit=(c,e=.72)=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:e,roughness:.45});
 const alpha=(c,opacity)=>new T.MeshPhysicalMaterial({color:c,roughness:.23,metalness:.09,transparent:true,opacity,depthWrite:false});
 const climate={
  tree:{stone:0x445044,soil:0x34241b,top:0x536d39,trim:0x6a5933,track:0xae7a42,inner:0xead18d,glow:0xaefca4,ball:0xfec96f},
  peak:{stone:0x63708f,soil:0x263954,top:0xc5e7f5,trim:0x577794,track:0x67a7c4,inner:0xd1f7ff,glow:0x9ef4ff,ball:0xffb26c},
  reef:{stone:0x2a5c75,soil:0x163a50,top:0x357d87,trim:0x236b73,track:0x8560a4,inner:0xffbddb,glow:0xff9fd6,ball:0xffe1ac}
 }[key];
 const rockMat=m(climate.stone),ground=m(climate.top),trim=m(climate.trim),support=m(climate.track),railMat=m(climate.inner,.35,.08),shine=emit(climate.glow,1.05);
 const geo={ico:new T.IcosahedronGeometry(1,1),chip:new T.IcosahedronGeometry(1,0),ball:new T.SphereGeometry(1,23,16),disk:new T.CylinderGeometry(1,1,1,22),cone:new T.ConeGeometry(1,1,9),box:new T.BoxGeometry(1,1,1)};
 function group(p,where=S){const g=new T.Group();g.position.copy(V(p));where.add(g);return g;}
 function mesh(g,mat,p,w=S){const o=new T.Mesh(g,mat);o.position.copy(V(p));w.add(o);return o;}
 function shape(kind,p,size,mat,w=S){const o=mesh(geo[kind],mat,p,w);o.scale.set(...size);return o;}
 function rock(p,size,mat=rockMat,w=S,kind='ico'){const o=shape(kind,p,size,mat,w);o.rotation.set(rnd()*.8,rnd()*6.28,rnd()*.35);return o;}
 function link(a,b,r1,r2,mat,w=S,sides=9){
  const A=V(a),B=V(b),d=B.clone().sub(A);const o=mesh(new T.CylinderGeometry(r2,r1,d.length(),sides,1),mat,A.clone().lerp(B,.5).toArray(),w);
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o;
 }
 function tube(points,r,mat,w=S,segs=29){const c=new T.CatmullRomCurve3(points.map(V));return mesh(new T.TubeGeometry(c,segs,r,7,false),mat,[0,0,0],w);}
 function ring(p,r,t,mat,w=S,flat=false){const o=mesh(new T.TorusGeometry(r,t,8,32),mat,p,w);if(flat)o.rotation.x=Math.PI/2;return o;}
 function water(x,y,z,rx,rz,col,deep=0x328a91){
  const o=shape('disk',[x,y,z],[rx,3,rz],gems(col));
  const halo=ring([x,y+1,z],1,.018,gems(deep),S,true);halo.scale.set(rx*.88,rz*.90,4);
  return o;
 }
 function groundKit(){
  const top=shape('disk',[0,1,0],[181,15,145],ground);top.rotation.y=.13;
  shape('disk',[0,-10,0],[175,19,139],rockMat);
  shape('disk',[0,-25,0],[161,12,127],m(climate.soil));shape('disk',[0,-34,0],[148,7,115],trim);
  for(let i=0;i<28;i++){const t=i*6.283/28,sz=rnd()*10+6;rock([Math.cos(t)*167,5+rnd()*5,Math.sin(t)*130],[sz,sz*.75,sz*.82],i%3?rockMat:trim);}
 }
 function waterMist(points,col,r){
  const strip=tube(points,r,alpha(col,.39),S,32);
  const streak=tube(points.map((p,i)=>add(p,[r*.29,0,(i%2)*r*.15])),r*.25,alpha(0xd4ffff,.54),S,32);
  for(let i=0;i<14;i++){
   const bead=shape('ball',[0,0,0],[1.6+rnd()*1.1,2.8,1.6],alpha(0xbdeeff,.55));
   bead.userData.dynamic=true;anim.push((t)=>{let f=(i/14+t*.48)%1;bead.position.copy(V(sample(points,f)));bead.position.z+=Math.sin(i*13+t*2)*r*.43;});
  }
  return strip;
 }
 function particles(count,size,color,area,drift){
  const a=[];for(let i=0;i<count;i++)a.push(V(area(i)));
  const buff=new T.BufferGeometry().setFromPoints(a);
  const cv=document.createElement('canvas');cv.width=cv.height=32;const ctx=cv.getContext('2d');
  const g=ctx.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.24,'rgba(255,255,255,.75)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(0,0,32,32);
  const p=new T.Points(buff,new T.PointsMaterial({color,size,map:new T.CanvasTexture(cv),transparent:true,depthWrite:false,opacity:.77,blending:T.AdditiveBlending}));S.add(p);
  anim.push((t)=>{const b=buff.attributes.position;for(let i=0;i<a.length;i++){const q=drift(a[i],i,t);b.setXYZ(i,...q);}b.needsUpdate=true;});
 }
 function tree(){
  const bark=[0x8a4a30,0xaf6840,0x623729,0xcf8d56].map(c=>m(c));
  const leaves=[0x285637,0x3c7043,0x628449,0x859c4b,0xa0a548].map(c=>m(c));
  const moss=[0x647b43,0x849456,0x3d5e42].map(c=>m(c));
  // The living shell is open in front, framing the route instead of obscuring it.
  for(let j=0;j<11;j++){
   const a=(.39+j/10*.63)*Math.PI*2,rr=56+rnd()*20;
   const p=[Math.cos(a)*rr-16,1,Math.sin(a)*rr-26];
   const q=[Math.cos(a)*(rr*.51)-31,320+rnd()*43,Math.sin(a)*(rr*.62)-28];
   const mid=[mix(p[0],q[0],.47)+Math.sin(a*2)*13,129+rnd()*52,mix(p[2],q[2],.41)];
   link(p,mid,18+rnd()*8,12,bark[j%4]);link(mid,q,13,5,bark[(j+1)%4]);
   tube([add(p,[4,0,9]),add(mid,[7,0,8]),add(q,[3,-17,9])],2.1,bark[(j+2)%4],S,15);
  }
  for(let i=0;i<14;i++){
   const a=i*.449,sz=88+rnd()*72;
   const p=[-25+Math.cos(a)*35,32,Math.sin(a)*43-20],q=[Math.cos(a)*sz,7+7*rnd(),Math.sin(a)*sz*.74],mid=[mix(p[0],q[0],.50),25,mix(p[2],q[2],.53)];
   link(p,mid,18,11,bark[i%4]);link(mid,q,11,1,bark[i%4]);if(i%2===0)rock(mid,[19,5,12],pick(moss));
  }
  for(let i=0;i<8;i++){
   const a=i*.8,dy=270+i*12;
   const p=[-32,dy,-31],mid=[34*Math.cos(a)-34,dy+10,45*Math.sin(a)-35],end=[(65+rnd()*56)*Math.cos(a)-26,dy+19,(27+rnd()*44)*Math.sin(a)-29];
   if(i===2||i===3){end[0]-=28;end[2]-=52;}
   link(p,mid,10,6,bark[i%4]);link(mid,end,6,2,bark[i%4]);
   for(let n=0;n<6;n++){const l=29+rnd()*23;rock(add(end,[(rnd()-.5)*44,rnd()*23,(rnd()-.5)*61]),[l,l*.4,l*.80],pick(leaves),S,'chip');}
  }
  for(let i=0;i<54;i++){const a=rnd()*6.28,r=77+rnd()*89;rock([Math.cos(a)*r,6+rnd()*6,Math.sin(a)*r*.73],[4+rnd()*10,3+rnd()*12,4+rnd()*8],pick(moss));}
  for(let i=0;i<18;i++){const a=rnd()*6.28,r=98+rnd()*57,x=Math.cos(a)*r,z=Math.sin(a)*r*.72;
   link([x,7,z],[x+1,13+rnd()*9,z],2.1,1.3,m(0xe2c99c));shape('ball',[x+1,17,z],[6+rnd()*3,2.5,6],m(i%3===0?0xd8664d:0xeaa852));}
  water(16,9,95,43,33,0x42aaa2,0xc2ffe8);
  particles(48,10,0xc9ff92,()=>[(rnd()-.5)*290,14+rnd()*350,(rnd()-.5)*212],(p,i,t)=>[p.x+8*Math.sin(t+i),p.y+5*Math.sin(t*2+i*3),p.z+9*Math.cos(t*.7+i)]);
 }
 function peak(){
  const rockM=[0x475474,0x7889a8,0x8494b0,0x354660,0xa3b4c5].map(c=>m(c));
  const snow=[0xe5f6ff,0xf3eaff,0xa4c5e0,0xc8ecfc].map(c=>m(c));
  function spire(x,z,top,wide){
   const levels=[[0,wide],[top*.41,wide*.72],[top*.67,wide*.55],[top*.84,wide*.29],[top,wide*.028]];
   const rings=levels.map(([y,w],i)=>Array.from({length:9},(_,n)=>[(x+i*3)+Math.cos(n/9*Math.PI*2)*(w*(.67+rnd()*.42)),y+(rnd()-.5)*19,z+Math.sin(n/9*Math.PI*2)*w*.8]));
   let pts=[],cols=[];const color=(p,h)=>{pts.push(...p);const c=h.color;cols.push(c.r,c.g,c.b);};
   for(let i=0;i<rings.length-1;i++)for(let j=0;j<9;j++){
    const next=(j+1)%9;for(const face of [[rings[i][j],rings[i][next],rings[i+1][j]],[rings[i][next],rings[i+1][next],rings[i+1][j]]]){
     const a=i>=2?pick(snow):pick(rockM);face.forEach(p=>color(p,a));}
   }
   const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pts,3)).setAttribute('color',new T.Float32BufferAttribute(cols,3));g.computeVertexNormals();
   mesh(g,new T.MeshStandardMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide,roughness:.86}),[0,0,0]);
  }
  spire(-83,-37,372,101);spire(58,-38,337,102);spire(-6,-75,395,61);spire(114,-82,247,44);
  // Jagged layers under the route leave the ravine and cave genuinely open.
  for(let i=0;i<27;i++){
   const x=(rnd()-.5)*300,z=rnd()*66+9,y=rnd()*55+18;
   rock([x,y,z],[12+rnd()*22,17+rnd()*42,9+rnd()*26],pick(rockM),S,'chip');
  }
  waterMist([[36,247,8],[36,222,37],[38,157,40],[40,107,48],[38,52,56],[53,8,68]],0x80d9fa,9);
  waterMist([[46,226,9],[49,177,39],[52,123,47],[54,63,53],[69,10,55]],0xc5f3ff,4);
  water(53,10,73,57,43,0x72cbed,0xe0f9ff);water(82,9,-89,50,35,0x6ecbe5,0xc2e2fd);
  const needles=m(0x436d7a),trunk=m(0x614e4a);
  for(let i=0;i<27;i++){const x=(rnd()-.5)*325,z=(rnd()-.5)*222;
   if(Math.abs(x)<60&&z>23)continue;
   const y=(z<0?12:9),h=14+rnd()*18;link([x,y,z],[x,y+h,z],2.2,1,trunk);
   for(let j=0;j<3;j++){shape('cone',[x,y+5+j*h*.29,z],[h*(.42-j*.07),h*.6,h*(.42-j*.07)],j===2?snow[0]:needles);}
  }
  particles(60,7,0xe5f7ff,()=>[(rnd()-.5)*390,rnd()*391,(rnd()-.5)*288],(p,i,t)=>[p.x+15*Math.sin(i+t),((p.y+400-(t*10)%400)%400),p.z+12*Math.sin(i+t*.6)]);
 }
 function reef(){
  const colors=[0xf47da3,0xf99e73,0x9466c4,0xe9b37d,0x48799d,0xdd79ae,0x70cfc9].map(c=>m(c));
  const plant=[m(0x347f72),m(0x47a48f),m(0x729d64)];
  function coral(root,hei,mat,i){
   const bend=[root[0]+(rnd()-.5)*27,root[1]+hei*.44,root[2]+(rnd()-.5)*17];
   const top=[bend[0]+(rnd()-.5)*24,root[1]+hei,bend[2]+(rnd()-.5)*16];
   const ar=5+hei*.019;
   link(root,bend,ar,ar*.74,mat);link(bend,top,ar*.74,ar*.32,mat);
   for(let k=0;k<5;k++){
    const o=move3(root,bend,top,.28+k*.12),a=(i*3.76+k*2.3)%6.28,r=13+rnd()*22;
    const q=add(o,[Math.cos(a)*r,11+rnd()*9,Math.sin(a)*r]);const w=add(q,[Math.cos(a)*4,6+rnd()*9,Math.sin(a)*3]);
    link(o,q,ar*.68,ar*.44,mat);link(q,w,ar*.44,ar*.24,mat);shape('chip',w,[ar*.31,ar*.38,ar*.31],mat);
   }
  }
  function move3(a,b,c,f){return sample([a,b,c],f);}
  [[-102,7,-45,303],[-33,7,-68,273],[50,6,-43,314],[105,7,-63,235],[132,7,-31,123],[-144,7,-13,144]].forEach(([x,y,z,h],i)=>{
   rock([x,y+h*.21,z],[48,h*.31,37],rockMat);
   coral([x,y+h*.14,z],h*.80,colors[i%colors.length],i);
  });
  for(let i=0;i<34;i++){const a=rnd()*Math.PI*2,r=42+rnd()*124,x=Math.cos(a)*r,z=Math.sin(a)*r*.78;
   if(z>67&&Math.abs(x)<86)continue;
   coral([x,6,z],14+rnd()*51,pick(colors),i);
  }
  for(let i=0;i<14;i++){
   const a=rnd()*Math.PI*2,r=105+rnd()*57,x=Math.cos(a)*r,z=Math.sin(a)*r*.73;
   const g=group([x,8,z]);for(let n=0;n<3;n++){
    const p=[[0,0,0],[Math.sin(n+1)*11,31+n*13,0],[Math.cos(n)*9,61+n*20,8]];
    tube(p,2.6,pick(plant),g,15);
    for(let j=1;j<7;j++){
     const q=sample(p,j/7),leaf=rock(add(q,[(j%2?1:-1)*5,2,1]),[10,5,2.1],pick(plant),g,'chip');leaf.rotation.z=(j%2?-.6:.6);
    }
   }
   anim.push(t=>{g.rotation.z=.12*Math.sin(t*.9+i);});
  }
  for(let i=0;i<9;i++){
   const fish=group([0,0,0]);shape('ball',[0,0,0],[7,3.6,2.7],colors[(i+1)%colors.length],fish);
   const tail=shape('chip',[-6,0,0],[4.5,3.9,1.0],colors[i%colors.length],fish);tail.rotation.z=.6;
   shape('ball',[4,1,2],[.8,.8,.8],m(0x131c37),fish);
   anim.push((t)=>{const a=t*.28+i*.29;fish.position.set(Math.cos(a)*145,119+i*18+Math.sin(t+i)*5,Math.sin(a)*119);fish.rotation.y=Math.atan2(-Math.cos(a)*119,-Math.sin(a)*145);tail.rotation.y=Math.sin(t*14+i)*.45;});
  }
  particles(51,10,0x99ffff,()=>[(rnd()-.5)*359,rnd()*370,(rnd()-.5)*282],(p,i,t)=>[p.x+8*Math.sin(t+i),((p.y+(t*(7+i%6)))%365),p.z+4*Math.cos(t+i)]);
 }
 groundKit();(key==='tree'?tree:key==='peak'?peak:reef)();
 // Continuity details on both sides, including where the extended route curves behind.
 const shadowTex=document.createElement('canvas');shadowTex.width=shadowTex.height=64;
 const shadowCtx=shadowTex.getContext('2d'),fade=shadowCtx.createRadialGradient(32,32,0,32,32,31);
 fade.addColorStop(0,'rgba(8,22,20,.64)');fade.addColorStop(.64,'rgba(8,22,20,.38)');fade.addColorStop(1,'rgba(8,22,20,0)');
 shadowCtx.fillStyle=fade;shadowCtx.fillRect(0,0,64,64);
 const mappedShadow=new T.CanvasTexture(shadowTex),sMat=new T.MeshBasicMaterial({map:mappedShadow,transparent:true,depthWrite:false,opacity:.85});
 function shadow(x,y,z,w,h){const n=mesh(new T.PlaneGeometry(w,h),sMat,[x,y,z]);n.rotation.x=-Math.PI/2;}
 shadow(0,-39,0,470,375);shadow(key==='tree'?-17:0,9,-10,210,170);
 const ornaments={tree:[0xc98245,0xa85639,0x9cb876],peak:[0x8cbdd7,0xdaf5fd,0xa6d8eb],reef:[0xe9aadc,0xf7a880,0x8ce1da]}[key].map(c=>m(c,.57));
 for(let i=0;i<52;i++){
  const a=rnd()*6.283,r=73+rnd()*86,x=Math.cos(a)*r,z=Math.sin(a)*r*.76;
  if(key==='tree'){
   if(i%6===0){shadow(x,9.3,z,17,13);for(let j=0;j<4;j++){const o=shape('chip',[x+Math.cos(j*1.8)*5,12+j*.8,z+Math.sin(j*1.8)*5],[3.5,6.1,1.2],ornaments[2]);o.rotation.z=(j-1.5)*.62;}}
   else{const o=shape('chip',[x,9.6,z],[2.4,0.65,4.4],ornaments[i%3]);o.rotation.y=a;}
  }else if(key==='peak'){
   if(i%5===0){shadow(x,9.3,z,18,16);for(let j=0;j<3;j++){const h=j===0?10:5;const shard=shape('cone',[x+j*3,9+h/2,z+j*2],[2.3,h,2.6],ornaments[j]);shard.rotation.z=(j-1)*.36;}}
   else if(i%3===0)rock([x,8.7,z],[4.8,1.6,3.4],ornaments[0]);
  }else if(i%3===0){
   const an=group([x,9,z]);shadow(x,9.3,z,19,14);shape('ball',[0,2,0],[4,3,5],ornaments[i%3],an);
   for(let j=0;j<7;j++){const a=j*.897;const end=[Math.cos(a)*5,7+2*rnd(),Math.sin(a)*5];link([0,3,0],end,1.15,.62,ornaments[j%3],an,7);}
   anim.push(t=>{an.rotation.z=.14*Math.sin(t*1.7+i);});
  }
 }
 // Track hugs the route on both sides of the moving marble, including around the back.
 cfg.paths.forEach((path,j)=>{
  const airborne=[cfg.gates[j-1]?.kind,cfg.gates[j]?.kind];
  const ranges=j>0&&['spring','cap','kelp','gate','clam','pine','shelf','anemone'].includes(airborne[0])?[[.43,1]]:[[0,1]];
  for(const [start,end] of ranges){
   const frames=Array.from({length:30},(_,i)=>{
    const t=mix(start,end,i/29),p=sample(path,t),a=sample(path,t-.018),b=sample(path,t+.018);
    let nx=b[2]-a[2],nz=-(b[0]-a[0]),d=Math.hypot(nx,nz)||1;
    return {p,d:[nx/d*6.2,0,nz/d*6.2]};
   });
   for(const sign of [-1,1])tube(frames.map(({p,d})=>add(add(p,d,sign),[0,-6.0,0])),2.6,railMat,S,36);
   tube(frames.map(({p})=>add(p,[0,-9,0])),3.5,support,S,48);
   tube(frames.map(({p})=>add(p,[0,-11,-1.2])),1.02,trim,S,40);
   for(let j=3;j<frames.length-2;j+=8){const {p,d}=frames[j];for(const sign of [-1,1]){
    const bolt=add(add(p,d,sign*1.20),[0,-7.4,0]);shape('ball',bolt,[1.35,1.0,1.35],support);
   }}
   frames.forEach(({p,d},i)=>{
    if(i%5!==1)return;
    link(add(add(p,d,-1.25),[0,-8,0]),add(add(p,d,1.25),[0,-8,0]),2.4,2.4,support);
    if(i%10===1)link(add(p,[0,-9,0]),add(p,[0,-23,-13]),2.5,3,trim);
   });
  }
 });
 const finish=cfg.paths.at(-1).at(-1);
 ring(add(cfg.paths[0][0],[0,-5,0]),11,1.6,railMat,S,true);
 const dish=shape('disk',add(finish,[0,-7,0]),[16,4,16],support);
 const rim=ring(add(finish,[0,-4,0]),13,1.85,shine,S,true);
 let stand=link(add(finish,[0,-5,0]),add(finish,[0,-20,-26]),4.5,6,support);
 if(key==='reef'){for(let k=0;k<9;k++){const a=k*Math.PI*2/9;shape('ball',add(finish,[Math.cos(a)*13,-4,Math.sin(a)*13]),[2.7,2.7,2.7],gems(k%2?0xffccec:0xfff2be));}}
 rim.userData.dynamic=true;
 const ball=shape('ball',cfg.paths[0][0],[6,6,6],gems(climate.ball));
 ball.userData.dynamic=true;
 const stripe=ring([0,0,0],.91,.06,m(0xfff6d9),ball);stripe.rotation.y=.61;
 const cue=ring([0,0,0],12,1.3,shine), cueDim=emit(climate.glow,.22);cue.visible=false;cue.userData.dynamic=true;
 const markers=cfg.gates.map((gate,i)=>{
  const p=cfg.paths[i].at(-1),g=group(p),hold=gate.type==='hold',q=hold?add(p,gate.delta,.51):p;
  const halo=ring(add(q,[0,0,1]),14,.65,cueDim);halo.visible=hold;
  if(hold){
   const line=Array.from({length:5},(_,j)=>add(add(p,gate.delta,j/4),[0,-6,-11]));tube(line,1.05,alpha(climate.glow,.29),S,11);
   for(const k of [.40,.60])shape('ball',add(add(p,gate.delta,k),[11,0,-3]),[2.1,2.1,2.1],shine);
  }
  const trayMat=key==='tree'?m(0x80a54c):key==='peak'?gems(0x86def5):m(0xe472a4);
  let part;
  if(gate.kind==='pine'){
   part=group([0,-7,0],g);tube([[0,26,-3],[-9,10,1],[-7,-2,2]],1.35,support,part,12);
   const amber=m(0xbd7243);for(let j=0;j<14;j++){const a=j*2.4;rock([-7+Math.sin(a)*4.1,-4+j*.64,Math.cos(a)*4.1],[3.3,2.0,2.2],amber,part,'chip');}
   ring([0,-1,0],10,1.4,railMat,part,true);
  }else if(gate.kind==='shelf'){
   part=group([0,-7,0],g);rock([0,0,0],[19,3.5,11],trayMat,part,'chip');
   for(let j=0;j<7;j++){const n=shape('cone',[-12+j*4,0,7],[1.6,4+(j%3)*2,1.6],railMat,part);n.rotation.z=Math.PI;}
  }else if(gate.kind==='anemone'){
   part=group([0,-7,0],g);shape('ball',[0,0,0],[13,3,10],trayMat,part);
   for(let j=0;j<12;j++){const a=j*Math.PI/6;const q=[Math.cos(a)*13,5+j%3,Math.sin(a)*10];link([Math.cos(a)*7,0,Math.sin(a)*6],q,1.65,.65,trayMat,part,8);shape('ball',q,[1.45,1.35,1.45],shine,part);}
  }else if(gate.kind==='spring'||gate.kind==='kelp'){
   part=group([0,-7,0],g);link([-21,-10,-1],[17,0,1],2.3,2.1,support,part);
   for(let j=0;j<7;j++){let leaf=rock([-15+j*4,(j%2?.6:-.5),((j%2)?1:-1)*6],[11,2.8,3.9],trayMat,part,'chip');leaf.rotation.y=j%2?.54:-.66;}
  }else if(gate.kind==='cap'){
   part=group([0,-8,0],g);link([0,-26,0],[0,-2,0],4,3,m(0xe0c29c),part);shape('ball',[0,0,0],[17,4.8,12],m(0xef7150),part);
   for(let k=0;k<6;k++){const a=k*1.2;shape('ball',[Math.cos(a)*10,3.6,Math.sin(a)*7],[1.8,.8,1.8],m(0xffeac7),part);}
  }else if(gate.kind==='clam'){
   part=group([0,-8,0],g);
   shape('ball',[0,-2,0],[20,3.5,15],m(0x995d9d),g);
   shape('ball',[0,0,0],[19,4,15],trayMat,part);
   for(let k=-3;k<=3;k++)link([0,0,-12],[k*4,2,11],1.05,.5,railMat,part);
  }else if(gate.kind==='gate'){
   part=group([0,0,0],g);for(let k=0;k<5;k++){const o=shape('cone',[-9+k*4.5,6,0],[3,17,3],trayMat,part);o.rotation.x=Math.PI;}
   link([-13,19,0],[13,19,0],2.3,2.3,railMat,part);
  }else{
   part=group([0,-8,0],g);
   if(gate.kind==='bubble'){const o=shape('ball',[0,7,0],[13,13,13],alpha(0x95f9fa,.29),part);ring([0,7,0],11,.69,alpha(0xe9ffff,.4),part);}
   else if(gate.kind==='jelly'){
    shape('ball',[0,3,0],[15,5,12],alpha(0xffa4d7,.57),part);ring([0,3,0],12.8,1,shine,part,true);
    for(let j=0;j<7;j++){const a=j*.898,x=Math.cos(a)*8,z=Math.sin(a)*8;tube([[x,1,z],[x+1,-7,z+2],[x-2,-15,z]],.75,trayMat,part,10);}
   }else if(gate.kind==='ray'||gate.kind==='leaf'){
    for(const sign of [-1,1]){const wing=shape('chip',[sign*7,1,0],[13,2.4,9],trayMat,part);wing.rotation.z=sign*.19;wing.rotation.y=sign*.4;}
    tube([[0,1,3],[1,-1,-6],[-1,-3,-17]],1.1,railMat,part,12);
   }else if(gate.kind==='sap'){
    shape('ball',[0,0,0],[13,4,10],trayMat,part);ring([0,2,0],10.4,1.8,support,part,true);
    for(let j=0;j<5;j++)link([-8+j*4,1,-6],[-8+j*4,-1,7],.72,.72,railMat,part);
   }else if(gate.kind==='pod'){shape('ball',[0,-1,0],[17,5,11.5],trayMat,part);for(let k=0;k<5;k++)link([-10+k*5,1,-8],[-10+k*5,1,7],.7,.7,railMat,part);}
   else{shape('chip',[0,-1,0],[16,4.8,13],trayMat,part);ring([0,5,0],12,.8,railMat,part,true);}
  }
  return {p,hold,part,kind:gate.kind};
 });
 // Bake opaque static scenery by material. Keep every moveable object independent.
 const batches=new Map();
 for(const item of [...S.children]){
  if(!item.isMesh||item.material.transparent||item.userData.dynamic||item.geometry.hasAttribute('color'))continue;
  const list=batches.get(item.material);if(list)list.push(item);else batches.set(item.material,[item]);
 }
 for(const [mat,items] of batches){
  if(items.length<5)continue;
  const Ps=[],Ns=[];
  for(const item of items){
   item.updateMatrix();const g=item.geometry.index?item.geometry.toNonIndexed():item.geometry.clone();
   g.applyMatrix4(item.matrix);const pos=g.getAttribute('position').array,nor=g.getAttribute('normal').array;
   for(let n=0;n<pos.length;n++){Ps.push(pos[n]);Ns.push(nor[n]);}
   g.dispose();S.remove(item);
  }
  const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(Ps,3)).setAttribute('normal',new T.Float32BufferAttribute(Ns,3));
  g.computeBoundingSphere();S.add(new T.Mesh(g,mat));
 }
 function update(run,t){
  ball.position.copy(V(run.pos));ball.rotation.set(run.pos[2]*.09,0,run.pos[0]*.085);
  rim.scale.setScalar(run.mode==='won'?1+.09*Math.sin(t*9):1);
  for(const fn of anim)fn(t);
  markers.forEach(({part,kind,hold},i)=>{
   const active=run.mode==='gate'&&i===run.segment,view=active?run.phase:0;
   const hit=run.action?.gate===i?Math.max(0,1-run.action.age*2.6):0;
   if(hold){
    const h=active?view:hit*(run.action?.value||0);
    const real=add([0,-8,0],cfg.gates[i].delta,h);part.position.copy(V(real));part.rotation.z=.14*Math.sin(h*7);
   }else{
    const s=active?Math.sin(view*Math.PI*2):0;
    if(kind==='clam')part.rotation.x=.12+(active?Math.max(0,Math.cos((view-.63)*Math.PI*2))*1.0:0)+hit*.54;
    else if(kind==='gate')part.position.y=active?Math.max(0,Math.cos((view-.58)*Math.PI*2))*14:0;
    else part.rotation.z=.39*s+hit*.80;
   }
  });
  cue.visible=run.mode==='gate';if(cue.visible){
   const target=run.gate.type==='hold'?add(cfg.paths[run.segment].at(-1),run.gate.delta,.51):run.pos;
   cue.position.copy(V(add(target,[0,0,3])));cue.material=run.window?shine:cueDim;
  }
 }
 return {S,update,cue};
}
