import * as T from 'three';
import type {Biome, Vec3, XZ} from './contracts.ts';

// All offsets are horizontal. Shared landings keep their exact elevation.
export function spine(key: Biome,y: number): XZ{
 const t=Math.max(0,y)/1540,a=t*Math.PI;
 if(key==='tree'){
  const r=96*Math.sin(a*.85);
  return [r*Math.sin(3.6*a),r*Math.cos(3.6*a)];
 }
 if(key==='peak')return [112*Math.sin(1.65*a),64*Math.sin(2.6*a)];
 return [95*Math.sin(2.5*a),75*Math.sin(1.7*a)];
}
export function width(key: Biome,y: number){
 const t=Math.min(1,Math.max(0,y/1540));
 return key==='peak'?1.4+radius(key,y)/84:key==='reef'?1.6+radius(key,y)/84:1.94-.42*t;
}
export function bend(key: Biome,[x,y,z]: Vec3): Vec3{
 const [u,v]=spine(key,y),k=width(key,y);
 if(key==='tree')return [u+x*k,y,v+z*k];
 const d=Math.hypot(x,z)||1,scale=1.72+radius(key,y)/d;
 return [u+x*scale,y,v+z*scale];
}
export function bearing(key: Biome,p: Vec3){
 const [x,z]=spine(key,p[1]);
 return Math.atan2(p[0]-x,p[2]-z);
}
// Bake static scenery once. Do not deform the marble or the moving hardware.
export function shapeStage(env: T.Group,key: Biome){
 for(const mesh of env.children){
  if(!(mesh instanceof T.Mesh))continue;
  mesh.updateMatrix();
  const geo=mesh.geometry.clone().applyMatrix4(mesh.matrix),pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++)pos.setXYZ(i,...bend(key,[pos.getX(i),pos.getY(i),pos.getZ(i)]));
  geo.computeVertexNormals();geo.computeBoundingSphere();mesh.geometry=geo;
  mesh.position.set(0,0,0);mesh.rotation.set(0,0,0);mesh.scale.setScalar(1);
 }
}
const ranges=[0,42,80,128,170,210,260,320,415,525,690,885,1180,1540,2000,2600,3400,4600,6400,9000];
export function ground(key: Biome){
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
export function radius(key: Biome,y: number){
 const t=Math.max(0,Math.min(1,y/1570));
 if(key==='peak')return 1150*Math.pow(1-t,1.16)+8;
 return 440+84*Math.cos(t*4*Math.PI)+42*Math.sin(t*7*Math.PI)+92*Math.exp(-t*12);
}
const smooth=(a: number,b: number,x: number)=>T.MathUtils.smoothstep(x,a,b);
function reliefAt(key: Biome,a: number,y: number){
 const t=Math.max(0,Math.min(1,y/1570));
 if(key==='peak'){
  // Broad buttress below a narrow, oblique spine. Gullies run down the
  // flank on a diagonal rather than making rings at each level height.
  const fold=a+.56*t;
  const buttress=Math.pow(.5+.5*Math.cos(fold-1.08),3)*(1-.70*t);
  const ribs=Math.pow(.5+.5*Math.cos(5*fold+1.35*Math.sin(t*6)),3);
  const chute=Math.pow(.5+.5*Math.cos(a-3.4+.29*t),18);
  const grain=.025*Math.sin(21*a+y*.014)*Math.sin(9*a-y*.028);
  return Math.min(.98,.67+.15*buttress+.16*ribs-.085*chute+grain);
 }
 // Three curving fingers of reef rock, with deep flutes between them.
 // Their widths drift independently rather than repeating per stage.
 const lobe=(center: number,sharp: number)=>Math.pow(.5+.5*Math.cos(a-center),sharp);
 const fan=.28*lobe(.55+1.02*t,7)+.23*lobe(2.9-.76*t,8)+.24*lobe(4.79+.53*t,9);
 const caves=.056*Math.sin(9*a-11*t)*Math.sin(5*a+39*t)+.021*Math.cos(17*a+121*t);
 return Math.max(.19,.32+fan+caves+.09*Math.exp(-t*8)-.095*smooth(.74,1,t));
}
export function surface(key: Biome,a: number,y: number): Vec3{
 const r=radius(key,y)*reliefAt(key,a,y),[x,z]=spine(key,y);
 return [x+r*Math.sin(a),y,z+r*Math.cos(a)];
}
export function massif(key: Biome){
 const peak=key==='peak',N=112,H=72,verts=[],colors=[],indices=[],uvs=[];
 const color=(x: number)=>new T.Color(x);
 const slate=color(0x506071),warm=color(0x857768),pine=color(0x4f6754),ice=color(0x81a6c3),snow=color(0xf3f8ff);
 const basalt=color(0x1e555a),blue=color(0x287e85),sand=color(0x9aaa8a),rose=color(0x906574);
 for(let j=0;j<=H;j++){
  for(let k=0;k<N;k++){
   const a=k/N*Math.PI*2,y=-42+(peak?1618:1566)*j/H;
   const p=surface(key,a,y);
   if(peak&&j===H){const [x,z]=spine(key,y);p[0]=x;p[2]=z;}
   verts.push(...p);uvs.push(k/N*14,y/150);
   const strata=Math.sin(y*.075+8*Math.cos(a)+3*Math.sin(a*4));
   const noise=Math.sin(a*13+y*.018)*Math.sin(a*19-y*.026);
   let c;
   if(peak){
    const chute=Math.pow(.5+.5*Math.cos(a-3.4+y*.00018),13);
    const snowline=1000+160*Math.sin(a-1.1)+74*Math.sin(a*6+y*.002);
    c=slate.clone().lerp(warm,.29+.20*strata+.12*noise)
     .lerp(pine,(1-smooth(110,490,y))*(.52+.19*Math.cos(a*4)))
     .lerp(ice,chute*smooth(390,780,y)*.68)
     .lerp(snow,smooth(snowline-50,snowline+145,y));
   }else{
    const biolife=.50+.25*Math.cos(3*a-y*.004)+.20*Math.sin(11*a+y*.016);
    c=basalt.clone().lerp(blue,smooth(120,1530,y)*.84)
     .lerp(sand,smooth(.60,.96,biolife)*.54)
     .lerp(rose,smooth(.17,.48,noise)*(.17+.22*smooth(220,1400,y)));
   }
   c.multiplyScalar(.93+.075*strata+.065*noise);colors.push(c.r,c.g,c.b);
   if(j){
    const i=j*N+k,n=j*N+(k+1)%N;
    if((k+j)%2)indices.push(i-N,n-N,n,i-N,n,i);
    else indices.push(i-N,n-N,i,i,n-N,n);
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
 body.name=peak?'Alpine massif':'Fluted reef escarpment';return body;
}
export function mapDistance(key: Biome,aspect: number){
 return key==='tree'?Math.max(2670,1010/aspect):Math.max(3240, (key==='peak'?3820:3280)/aspect);
}
export function trackingPoint(key: Biome,p: Vec3): XZ{
 const [x,z]=spine(key,p[1]),f=key==='tree'?.55:Math.max(0,1-74/Math.hypot(p[0]-x,p[2]-z));
 return [x+(p[0]-x)*f,z+(p[2]-z)*f];
}
