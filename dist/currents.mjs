import * as T from './vendor/three.module.min.js';
import {spine,radius} from './terrain.mjs';

// Two instanced meshes for the entire climb. Each pair of folded surfaces
// becomes a falling samara, a gliding alpine bird or a little reef ray.
export function currents(parent,key){
 const forest=key==='tree',sea=key==='reef';
 const colors=forest?[0xf97b28,0xffcb38,0xe35d27,0xb7d944]:sea?[0x19ffdc,0xff358b,0xffb523,0xa788ff]:[0x183664,0x40668f,0xfff6de,0x233762];
 const shape=new T.BufferGeometry();
 const pts=forest?[0,0,0,1,.2,-.3,1.5,0,.3,.4,-.12,.4]:
  sea?[0,0,-.8,1.6,.1,.48,.55,-.15,.46,0,0,.85]:
  [0,0,0,.63,.21,-.25,1.7,.02,.4,.55,.12,.28];
 shape.setAttribute('position',new T.Float32BufferAttribute(pts,3));
 shape.setIndex([0,1,3,1,2,3]);shape.computeVertexNormals();
 const mat=new T.MeshBasicMaterial({side:T.DoubleSide,toneMapped:false,transparent:true,opacity:.9,depthWrite:false});
 const count=forest?160:sea?100:60;
 const wings=new T.InstancedMesh(shape,mat,count*2);
 wings.frustumCulled=false;wings.instanceMatrix.setUsage(T.DynamicDrawUsage);
 const body=new T.InstancedMesh(new T.SphereGeometry(1,9,6),mat,count);
 body.frustumCulled=false;body.instanceMatrix.setUsage(T.DynamicDrawUsage);
 parent.add(wings,body);
 const orientation=new T.Quaternion(),dummy=new T.Object3D(),color=new T.Color(),hinge=new T.Quaternion(),axis=new T.Vector3(0,0,1);
 for(let i=0;i<count;i++){
  color.setHex(colors[(i+Math.floor(i/6))%4]);
  body.setColorAt(i,color);wings.setColorAt(i*2,color);wings.setColorAt(i*2+1,color);
 }
 let impulse=0,previous=0;
 return (t,s,run,reduced)=>{
  const dt=Math.min(.1,t-previous);previous=t;
  impulse+=((run?.down?1:0)-impulse)*(1-Math.exp(-dt*4));
  if(reduced)t=impulse=0;
  let used=0;
  for(let i=0;i<count;i++){
   const band=Math.floor(i/(count/10)),phase=i*2.39996,flock=i%5;
   const y=forest?((i*137.2-t*12)%1520+1520)%1520:
    70+band*151+Math.sin(t*.7+phase)*13+flock*9;
   if(s&&run&&Math.abs(y-run.pos[1])>230)continue;
   const a=forest?phase+t*.17:band*2.34+t*(sea?.13:.1)+flock*.047+Math.sin(phase)*.045;
   const [x,z]=spine(key,y),r=(forest?170:radius(key,y)+165)+Math.cos(phase)*43+impulse*12;
   const scale=(forest?2.4:sea?5.5:6.2)*(1+.26*Math.sin(phase))*(s?1:1.6);
   if(s&&run&&Math.hypot(x+r*Math.sin(a)-run.pos[0],y-run.pos[1],z+r*Math.cos(a)-run.pos[2])<26)continue;
   dummy.position.set(x+r*Math.sin(a),y,z+r*Math.cos(a));
   dummy.rotation.set(.12*Math.cos(t+phase),forest?phase+t*1.7:a-Math.PI/2,forest?t+phase:.25*Math.sin(t+phase),'YXZ');
   dummy.scale.set(.19*scale,.13*scale,.69*scale);dummy.updateMatrix();body.setMatrixAt(used,dummy.matrix);
   const q=orientation.copy(dummy.quaternion),bend=(forest?.32:sea?.43:.28)*Math.sin(t*(sea?2.8:4.4)+phase)+impulse*.28;
   for(let k=0;k<2;k++){
    const sign=k?1:-1;
    dummy.quaternion.copy(q).multiply(hinge.setFromAxisAngle(axis,sign*bend));
    dummy.scale.set(scale,scale,scale);
    dummy.updateMatrix();
    if(sign<0)dummy.matrix.scale(mirror);
    wings.setMatrixAt(used*2+k,dummy.matrix);
   }
   used++;
  }
  body.count=used;wings.count=used*2;
  body.instanceMatrix.needsUpdate=wings.instanceMatrix.needsUpdate=true;
 };
}
const mirror=new T.Vector3(-1,1,1);
