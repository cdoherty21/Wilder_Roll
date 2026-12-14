// Shared art kit for the diorama look: procedural canvas textures, the cream
// marble-run channel, glow halos and an instancing helper. Everything degrades
// to plain materials when there is no DOM (Node tests).
import * as T from './vendor/three.module.min.js';

const hasDOM=()=>typeof document!=='undefined'&&typeof document.createElement==='function';
const cache=new Map();
function canvasTexture(id,w,h,draw,{color=true,repeat=true}={}){
 if(cache.has(id))return cache.get(id);
 let tex=null;
 if(hasDOM()){
  try{
   const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');
   if(x&&typeof x.createImageData==='function'){
    draw(x,w,h);
    tex=new T.CanvasTexture(c);if(color)tex.colorSpace=T.SRGBColorSpace;
    if(repeat)tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;
   }
  }catch{tex=null;}
 }
 cache.set(id,tex);return tex;
}
// Tileable value noise (fbm).
function noise(seed){
 const p=new Uint8Array(512);let s=seed>>>0;
 for(let i=0;i<256;i++)p[i]=i;
 for(let i=255;i>0;i--){s=(Math.imul(s,1664525)+1013904223)>>>0;const j=s%(i+1);[p[i],p[j]]=[p[j],p[i]];}
 for(let i=0;i<256;i++)p[i+256]=p[i];
 const g=(x,y)=>p[p[x&255]+(y&255)]/255,m=(a,n)=>((a%n)+n)%n;
 const one=(x,y,px,py)=>{
  const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
  const x0=m(ix,px),x1=m(ix+1,px),y0=m(iy,py),y1=m(iy+1,py);
  const a=g(x0,y0),b=g(x1,y0),c=g(x0,y1),d=g(x1,y1);
  return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;
 };
 return (x,y,px=8,py=8,oct=4)=>{let f=0,amp=.5,fr=1,n=0;for(let o=0;o<oct;o++){f+=amp*one(x*fr,y*fr,px*fr,py*fr);n+=amp;amp*=.5;fr*=2;}return f/n;};
}
function pixels(x,w,h,fn){
 const img=x.createImageData(w,h),d=img.data;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const [r,g,b,a=255]=fn(i/w,j/h);const k=(j*w+i)*4;d[k]=r;d[k+1]=g;d[k+2]=b;d[k+3]=a;}
 x.putImageData(img,0,0);
}
const mixc=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*Math.max(0,Math.min(1,t)));
const clamp255=c=>c.map(v=>Math.max(0,Math.min(255,v)));

export const tex={
 // Grey detail maps: the material colour supplies the hue.
 bark:()=>canvasTexture('bark',128,256,(x,w,h)=>{const n=noise(11);pixels(x,w,h,(u,v)=>{
  const f=n(u*6,v*3,6,3),ridge=Math.abs(Math.sin((u*9+f*2.2)*Math.PI));
  const groove=Math.pow(1-ridge,5),fleck=n(u*24,v*24,24,24);
  const l=150+95*Math.pow(ridge,.6)-150*groove+30*(fleck-.5);return clamp255([l,l*.93,l*.86]);});},{color:true}),
 granite:()=>canvasTexture('granite',256,256,(x,w,h)=>{const n=noise(23),q=noise(5);pixels(x,w,h,(u,v)=>{
  const f=n(u*8,v*8,8,8),c=Math.abs(q(u*5,v*5,5,5)-.5),crack=c<.012?-38:0,speck=(n(u*64,v*64,64,64)-.5)*60;
  const l=200+44*(f-.5)+speck+crack;return clamp255([l,l,l*1.03]);});}),
 porous:()=>canvasTexture('porous',256,256,(x,w,h)=>{const n=noise(41);pixels(x,w,h,(u,v)=>{
  const f=n(u*10,v*10,10,10),cell=n(u*24,v*24,24,24),pit=cell<.3?(.3-cell)*5:0,rim=cell>.3&&cell<.36?.25:0;
  const l=228+26*(f-.5)-90*Math.min(1,pit)+30*rim;return clamp255([l,l*.97,l*.93]);});}),
 // Full colour maps for the diorama bases.
 floor:()=>canvasTexture('floor',512,512,(x,w,h)=>{const n=noise(7),q=noise(77);pixels(x,w,h,(u,v)=>{
  const moss=n(u*6,v*6,6,6),leaf=q(u*40,v*40,40,40),grain=(q(u*90,v*90,90,90)-.5)*40;
  let c=mixc([74,54,34],[78,112,44],(moss-.38)*3);
  if(leaf>.7)c=mixc(c,[166,92,38],(leaf-.7)*4);
  if(leaf<.22)c=mixc(c,[48,36,24],(.22-leaf)*4);
  return clamp255(c.map(t=>t+grain));});
  for(let i=0;i<260;i++){const r=(i*97%101)/101,s=(i*61%89)/89;x.fillStyle=i%5?'rgba(250,246,226,.9)':'rgba(255,214,90,.9)';x.beginPath();x.arc(r*w,s*h,1.4+(i%3)*.6,0,7);x.fill();}
 }),
 meadow:()=>canvasTexture('meadow',512,512,(x,w,h)=>{const n=noise(9),q=noise(99);pixels(x,w,h,(u,v)=>{
  const f=n(u*5,v*5,5,5),st=q(u*14,v*14,14,14),grain=(q(u*80,v*80,80,80)-.5)*44;
  let c=mixc([66,96,52],[118,146,70],(f-.3)*2.2);
  if(st>.68)c=mixc(c,[150,150,156],(st-.68)*6);
  return clamp255(c.map(t=>t+grain));});
  const cols=['rgba(160,110,230,.95)','rgba(250,250,255,.95)','rgba(255,206,90,.95)','rgba(120,150,255,.9)'];
  for(let i=0;i<420;i++){const r=(i*97%211)/211,s=(i*61%197)/197;x.fillStyle=cols[i%4];x.beginPath();x.arc(r*w,s*h,1.3+(i%3)*.5,0,7);x.fill();}
 }),
 sand:()=>canvasTexture('sand',512,512,(x,w,h)=>{const n=noise(13),q=noise(31);pixels(x,w,h,(u,v)=>{
  const f=n(u*6,v*6,6,6),ripple=.5+.5*Math.sin((v*26+f*5)*Math.PI),grain=(q(u*120,v*120,120,120)-.5)*46;
  const c=mixc([196,168,124],[236,214,170],f*1.1+ripple*.18);return clamp255(c.map(t=>t+grain));});
  for(let i=0;i<140;i++){const r=(i*89%223)/223,s=(i*53%199)/199;x.fillStyle=i%3?'rgba(255,245,235,.8)':'rgba(255,170,150,.8)';x.beginPath();x.arc(r*w,s*h,1+(i%4)*.7,0,7);x.fill();}
 }),
 strata:(key)=>canvasTexture('strata-'+key,512,256,(x,w,h)=>{const n=noise(key.length*17+3);
  const bands={tree:[[58,40,26],[90,62,38],[52,36,24],[122,92,60],[70,50,32]],peak:[[96,98,104],[132,132,138],[84,86,94],[150,146,140],[110,112,118]],reef:[[198,170,128],[168,140,104],[214,190,150],[140,118,92],[186,160,120]]}[key];
  pixels(x,w,h,(u,v)=>{const f=n(u*8,v*4,8,4),b=Math.floor(Math.max(0,Math.min(.999,v+.12*(f-.5)))*bands.length);
   const stone=n(u*30,v*15,30,15);let c=bands[b].slice();if(stone>.72)c=mixc(c,key==='reef'?[230,220,200]:[150,146,138],(stone-.72)*4);
   return clamp255(c.map(t=>t+(f-.5)*40));});
  if(key==='tree'){x.strokeStyle='rgba(60,36,20,.85)';for(let i=0;i<18;i++){x.lineWidth=2+i%4;x.beginPath();const s=(i*67%97)/97*w;x.moveTo(s,0);for(let k=0;k<6;k++)x.lineTo(s+Math.sin(k+i)*18,k*h/5);x.stroke();}}
  if(key==='tree'||key==='peak'){x.fillStyle=key==='tree'?'rgba(84,120,50,1)':'rgba(90,128,64,1)';x.fillRect(0,0,w,10);for(let i=0;i<w;i+=3){x.fillRect(i,8,2,4+((i*37)%9));}}
 }),
 planks:()=>canvasTexture('planks',128,128,(x,w,h)=>{const n=noise(3);pixels(x,w,h,(u,v)=>{
  const f=n(u*2,v*16,2,16),seam=(v*4)%1<.04?.55:1,l=(200+40*(f-.5))*seam;return clamp255([l*1.02,l*.8,l*.56]);});}),
 frond:()=>canvasTexture('frond',128,256,(x,w,h)=>{
  x.clearRect(0,0,w,h);x.lineCap='round';
  x.strokeStyle='#4a6a24';x.lineWidth=3;x.beginPath();x.moveTo(w/2,h);x.quadraticCurveTo(w/2+6,h/2,w/2,6);x.stroke();
  for(let i=0;i<26;i++){const t=i/26,y=h-8-t*(h-18),len=(w/2-6)*Math.sin(Math.PI*(.12+t*.88))*.98;
   for(const k of [-1,1]){const g=60+t*50|0;x.fillStyle=`rgb(${50+t*40|0},${110+g*.6|0},${36+t*20|0})`;
    x.beginPath();x.moveTo(w/2,y);x.quadraticCurveTo(w/2+k*len*.6,y-10,w/2+k*len,y-4-t*6);x.quadraticCurveTo(w/2+k*len*.5,y+2,w/2,y+3);x.fill();}}
 },{repeat:false}),
 kelp:()=>canvasTexture('kelp',64,512,(x,w,h)=>{
  x.clearRect(0,0,w,h);
  for(let j=0;j<h;j+=2){const v=j/h,wd=(w/2-4)*(.55+.45*Math.sin(v*Math.PI*9)**2)*(1-v*.35),cx=w/2+Math.sin(v*14)*4;
   x.fillStyle=`rgb(${120+v*40|0},${150+v*30|0},${40+v*10|0})`;x.fillRect(cx-wd,j,wd*2,2);
   x.fillStyle='rgba(220,230,120,.55)';x.fillRect(cx-1,j,2,2);}
 },{repeat:false}),
 halo:()=>canvasTexture('halo',64,64,(x,w,h)=>{
  const g=x.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.2,'rgba(255,255,255,.55)');g.addColorStop(.55,'rgba(255,255,255,.12)');g.addColorStop(1,'rgba(255,255,255,0)');
  x.fillStyle=g;x.fillRect(0,0,w,h);},{repeat:false}),
 flow:()=>canvasTexture('flow',64,256,(x,w,h)=>{
  x.fillStyle='rgba(110,226,236,.82)';x.fillRect(0,0,w,h);
  let s=7;const r=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<90;i++){x.fillStyle=`rgba(240,255,255,${.25+r()*.6})`;x.fillRect(r()*w,r()*h,1+r()*3,14+r()*60);}
 }),
};

// A soft additive glow that always faces the camera. Empty group when there is no DOM.
export function halo(color,size,opacity=.85){
 const map=tex.halo();if(!map)return new T.Group();
 const s=new T.Sprite(new T.SpriteMaterial({map,color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending}));
 s.scale.set(size,size,1);s.renderOrder=5;return s;
}

// A U-shaped channel (the marble rides inside, centred on the path) built from
// densely sampled path points. Inner, outer and lip surfaces with uvs.
export function channelGeometry(pts,{R=2.35,thick=.55,arc=1.2,seg=9}={}){
 const pos=[],nor=[],uv=[],idx=[],n=pts.length;if(n<2)return new T.BufferGeometry();
 const Y=new T.Vector3(0,1,0),frames=[];let along=0,prevS=new T.Vector3(1,0,0);
 for(let i=0;i<n;i++){
  const a=new T.Vector3(...pts[Math.max(0,i-1)]),b=new T.Vector3(...pts[Math.min(n-1,i+1)]),t=b.sub(a).normalize();
  let s=new T.Vector3().crossVectors(t,Y);if(s.lengthSq()<1e-6)s=prevS.clone();s.normalize();prevS=s;
  const u=new T.Vector3().crossVectors(s,t).normalize();
  if(i)along+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1],pts[i][2]-pts[i-1][2]);
  frames.push({c:new T.Vector3(...pts[i]),s,u,v:along/9});
 }
 const ring=(rad,sign)=>{
  const base=pos.length/3;
  for(const {c,s,u,v} of frames)for(let k=0;k<=seg;k++){
   const th=-arc+2*arc*k/seg,dir=s.clone().multiplyScalar(Math.sin(th)).addScaledVector(u,-Math.cos(th));
   const p=c.clone().addScaledVector(dir,rad);pos.push(p.x,p.y,p.z);const nn=dir.multiplyScalar(-sign);nor.push(nn.x,nn.y,nn.z);uv.push(k/seg,v);
  }
  for(let i=0;i<n-1;i++)for(let k=0;k<seg;k++){
   const a=base+i*(seg+1)+k,b=a+seg+1;
   if(sign>0)idx.push(a,b,a+1,a+1,b,b+1);else idx.push(a,a+1,b,a+1,b+1,b);
  }
 };
 ring(R,1);ring(R+thick,-1);
 // Lips joining inner and outer surfaces along both edges.
 for(const side of [-1,1]){
  const base=pos.length/3,th=side*arc;
  for(const {c,s,u,v} of frames){
   const dir=s.clone().multiplyScalar(Math.sin(th)).addScaledVector(u,-Math.cos(th));
   // The lip faces along the arc, i.e. mostly upward.
   const up=s.clone().multiplyScalar(side*Math.cos(th)).addScaledVector(u,side*Math.sin(th)).normalize();
   for(const rad of [R,R+thick]){const p=c.clone().addScaledVector(dir,rad);pos.push(p.x,p.y,p.z);nor.push(up.x,up.y,up.z);uv.push(rad===R?0:1,v);}
  }
  for(let i=0;i<n-1;i++){const a=base+i*2,b=a+2;if(side>0)idx.push(a,b,a+1,a+1,b,b+1);else idx.push(a,a+1,b,a+1,b+1,b);}
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(idx);g.computeBoundingSphere();return g;
}
export function framesAlong(pts){
 const Y=new T.Vector3(0,1,0);let prevS=new T.Vector3(1,0,0);
 return pts.map((p,i)=>{
  const a=new T.Vector3(...pts[Math.max(0,i-1)]),b=new T.Vector3(...pts[Math.min(pts.length-1,i+1)]),t=b.sub(a).normalize();
  let s=new T.Vector3().crossVectors(t,Y);if(s.lengthSq()<1e-6)s=prevS.clone();s.normalize();prevS=s;
  return {p:new T.Vector3(...p),t,s,u:new T.Vector3().crossVectors(s,t).normalize()};
 });
}

// Instanced copies: items are {p:[x,y,z], s:[sx,sy,sz] or number, r:[x,y,z] euler, q:quaternion, c:hex}.
const dummy=new T.Object3D(),col=new T.Color();
export function instanced(geo,mat,items,parent,name=''){
 if(!items.length)return null;
 const m=new T.InstancedMesh(geo,mat,items.length);m.name=name;
 items.forEach((it,i)=>{
  dummy.position.set(...it.p);const sc=it.s??1;if(typeof sc==='number')dummy.scale.setScalar(sc);else dummy.scale.set(...sc);
  if(it.q)dummy.quaternion.copy(it.q);else dummy.rotation.set(...(it.r||[0,0,0]),it.order||'XYZ');
  dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);
  if(it.c!==undefined)m.setColorAt(i,col.setHex(it.c));
 });
 m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;
 m.computeBoundingSphere();parent.add(m);return m;
}
// Quaternion turning +Y toward a direction (for rods and slabs).
export function aim(dir){return new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(...dir).normalize());}
// Merge several geometries (with their own transforms) into one, keeping uvs.
export function merge(parts){
 const P=[],N=[],U=[];
 for(const {g,m} of parts){
  const a=(g.index?g.toNonIndexed():g.clone());if(m)a.applyMatrix4(m);
  const p=a.attributes.position.array,n=a.attributes.normal.array,u=a.attributes.uv?.array;
  for(let i=0;i<p.length/3;i++){P.push(p[i*3],p[i*3+1],p[i*3+2]);N.push(n[i*3],n[i*3+1],n[i*3+2]);U.push(u?u[i*2]:0,u?u[i*2+1]:0);}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));
 g.computeBoundingSphere();return g;
}
export const mat4=(p=[0,0,0],r=[0,0,0],s=[1,1,1])=>new T.Matrix4().compose(new T.Vector3(...p),new T.Quaternion().setFromEuler(new T.Euler(...r)),new T.Vector3(...s));
