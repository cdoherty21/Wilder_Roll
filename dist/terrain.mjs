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
 return key==='peak'?2.42-1.17*t:key==='reef'?1.73+.22*Math.cos(t*13):1.94-.42*t;
}
export function bend(key,[x,y,z]){
 const [u,v]=spine(key,y),k=width(key,y);
 return [u+x*k,y,v+z*k];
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
   const slope=Math.max(0,Math.min(1,(r-215)/410));
   const hills=Math.max(0,Math.min(1,(r-560)/1350));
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
