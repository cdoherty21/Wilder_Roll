import * as T from './vendor/three.module.min.js';

// All offsets are horizontal. Shared landings keep their exact elevation.
export function spine(key,y){
 const t=Math.max(0,y)/1540,a=t*Math.PI;
 if(key==='tree'){
  const r=96*Math.sin(a*.85);
  return [r*Math.sin(3.6*a),r*Math.cos(3.6*a)];
 }
 if(key==='peak')return [112*Math.sin(1.65*a),64*Math.sin(2.6*a)];
 return [95*Math.sin(2.5*a),75*Math.sin(1.7*a)];
}
export function width(key,y){
 const t=Math.min(1,Math.max(0,y/1540));
 return key==='peak'?1.4+radius(key,y)/84:key==='reef'?1.6+radius(key,y)/84:1.94-.42*t;
}
export function bend(key,[x,y,z]){
 const [u,v]=spine(key,y),k=width(key,y);
 if(key==='tree')return [u+x*k,y,v+z*k];
 const d=Math.hypot(x,z)||1,scale=1.72+radius(key,y)/d;
 return [u+x*scale,y,v+z*scale];
}
export function bearing(key,p){
 const [x,z]=spine(key,p[1]);
 return Math.atan2(p[0]-x,p[2]-z);
}
// Bake static scenery once. Do not deform the marble or the moving hardware.
export function shapeStage(env,key){
 for(const mesh of env.children){
  if(!mesh.isMesh)continue;
  mesh.updateMatrix();
  const geo=mesh.geometry.clone().applyMatrix4(mesh.matrix),pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++)pos.setXYZ(i,...bend(key,[pos.getX(i),pos.getY(i),pos.getZ(i)]));
  geo.computeVertexNormals();geo.computeBoundingSphere();mesh.geometry=geo;
  mesh.position.set(0,0,0);mesh.rotation.set(0,0,0);mesh.scale.setScalar(1);
 }
}
const ranges=[0,42,80,128,170,210,260,320,415,525,690,885,1180,1540,2000,2600,3400,4600,6400,9000];
export function ground(key){
 const snow=key==='peak',sea=key==='reef';
 const palette=snow?[0x435260,0x738699,0xd2e3f2,0x665780]:sea?[0x16414d,0x57918d,0xc5b897,0x09334d]:[0x29261b,0x496136,0x84964e,0x244444];
 const [dark,mid,light,far]=palette.map(c=>new T.Color(c));
 const vertices=[],colors=[],indices=[],N=144;
 for(let j=0;j<ranges.length;j++){
  for(let k=0;k<N;k++){
   const a=k/N*Math.PI*2,r=ranges[j];
   const x=Math.sin(a)*r,z=Math.cos(a)*r;
   const noise=Math.sin(x*.015+Math.cos(z*.014))*Math.cos(z*.011)+.26*Math.sin(z*.037+x*.031);
   const slope=Math.max(0,Math.min(1,(r-(key==='tree'?215:1860))/410));
   const hills=Math.max(0,Math.min(1,(r-(key==='tree'?560:2160))/1350));
   const y=1.3+noise*1.1+slope*(noise*20-26)+hills*(100+67*Math.sin(a*9+r*.002)+46*Math.cos(a*5))*(snow?1.65:.7);
   vertices.push(x,y,z);
   const c=mid.clone().lerp(light,Math.min(1,.42+noise*.29+.16*Math.sin(x*.053+z*.023)));
   c.lerp(dark,Math.max(0,1-r/185)*.94).lerp(far,Math.min(1,r/2650));
   colors.push(c.r,c.g,c.b);
   if(j){
    const i=j*N+k,n=j*N+(k+1)%N;
    indices.push(i-N,i,n,n,n-N,i-N);
   }
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geo.setIndex(indices);geo.computeVertexNormals();
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1}));
 mesh.name='Continuous terrain';return mesh;
}

// The play rail follows the outside of a solid ridgeline or reef shelf.
export function radius(key,y){
 const t=Math.max(0,Math.min(1,y/1570));
 if(key==='peak')return 1150*Math.pow(1-t,1.16)+8;
 return 440+84*Math.cos(t*4*Math.PI)+42*Math.sin(t*7*Math.PI)+92*Math.exp(-t*12);
}
export function surface(key,a,y){
 const r=radius(key,y);
 const relief=key==='peak'?.84+.085*Math.cos(a*7+y*.001)+.038*Math.sin(a*15-y*.003)+.026*Math.sin(a*31+y*.01)
 : .38+.20*Math.pow(.5+.5*Math.cos(3*a+y*.003),3)+.05*Math.sin(7*a-y*.006)+.035*Math.cos(y*.031+2*a);
 const [x,z]=spine(key,y);
 return [x+r*relief*Math.sin(a),y,z+r*relief*Math.cos(a)];
}
export function massif(key){
 const peak=key==='peak',N=112,H=56,verts=[],colors=[],indices=[],uvs=[];
 for(let j=0;j<=H;j++){
  for(let k=0;k<N;k++){
   const a=k/N*Math.PI*2,y=-42+(peak?1618:1566)*j/H;
   const p=surface(key,a,y);
   if(peak&&j===H){const [x,z]=spine(key,y);p[0]=x;p[2]=z;}
   verts.push(...p);uvs.push(k/N*14,y/150);
   const seam=Math.sin(7*a+y*.001)+.45*Math.sin(17*a+.015*y),light=.93+.11*seam;
   let c;
   if(peak){
    const snowline=975+135*seam+70*Math.sin(27*a);
    c=new T.Color(y>snowline?0xe5f5ff:y>snowline-68?0x95afc9:y>490?0x53627a:y>260?0x687875:0x496651);
   }else c=new T.Color([0x224b63,0x236e79,0x41a8a1,0xe69d99][Math.max(0,Math.min(3,Math.floor((y+110*seam)/415)))]);
   c.multiplyScalar(light);colors.push(c.r,c.g,c.b);
   if(j){
    const i=j*N+k,n=j*N+(k+1)%N;
    indices.push(i-N,n-N,i,i,n-N,n);
   }
  }
 }
 if(!peak){
  const [x,z]=spine(key,1524),center=verts.length/3;
  verts.push(x,1526,z);colors.push(.93,.85,.72);uvs.push(0,0);
  for(let i=0;i<N;i++)indices.push(H*N+i,H*N+(i+1)%N,center);
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
 geo.setIndex(indices);geo.computeVertexNormals();
 const body=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.94,side:T.DoubleSide}));
 body.name=peak?'Alpine massif':'Coral reef shelf';return body;
}
export function mapDistance(key,aspect){
 return key==='tree'?Math.max(2670,1010/aspect):Math.max(3240, (key==='peak'?3820:3280)/aspect);
}
export function trackingPoint(key,p){
 const [x,z]=spine(key,p[1]),f=key==='tree'?.55:Math.max(0,1-74/Math.hypot(p[0]-x,p[2]-z));
 return [x+(p[0]-x)*f,z+(p[2]-z)*f];
}
