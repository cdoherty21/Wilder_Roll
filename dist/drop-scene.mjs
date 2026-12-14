import * as T from './vendor/three.module.min.js';

export function dropScene(key,parent){
 const root=new T.Group();parent.add(root);root.visible=false;
 const color={tree:0xffb54b,peak:0xc6eeff,reef:0x62ffea}[key];
 const mat=new T.MeshBasicMaterial({color,transparent:true,opacity:.86,depthWrite:false,blending:T.AdditiveBlending});
 const trail=new T.InstancedMesh(new T.SphereGeometry(1,8,6),mat,24);
 const debris=new T.InstancedMesh(new T.OctahedronGeometry(1),mat,38);
 const ring=new T.Mesh(new T.TorusGeometry(1,.028,6,64),mat);
 ring.rotation.x=Math.PI/2;
 root.add(trail,debris,ring);
 trail.frustumCulled=debris.frustumCulled=false;
 const o=new T.Object3D();
 function write(mesh,i){o.updateMatrix();mesh.setMatrixAt(i,o.matrix);}
 return (run,reduced)=>{
  root.visible=run.mode==='fall';
  if(!root.visible)return;
  const {at,duration,power,bounce}=run.drop;
  const t=run.age,impact=t-duration,f=Math.max(0,impact/bounce),scale=(reduced?.45:1)*(.4+power);
  const p=at(duration);
  mat.opacity=.91*(1-f*f);
  trail.visible=!reduced&&impact<.12;
  if(trail.visible){
   for(let i=0;i<trail.count;i++){
    const k=(i+1)/trail.count;
    o.position.set(...at(t-k*.115));
    o.scale.setScalar((1-k)*1.72);write(trail,i);
   }
   trail.instanceMatrix.needsUpdate=true;
  }
  debris.visible=ring.visible=impact>=0;
  if(impact<0)return;
  ring.position.set(...p);ring.scale.setScalar(2+scale*39*Math.sqrt(f));
  for(let i=0;i<debris.count;i++){
   const a=i*2.4,r=(11+i%8*4)*f*scale;
   const y=key==='reef'?f*(10+i%13*3):4*f*(1-f)*(4+i%11*1.9);
   o.position.set(p[0]+Math.sin(a)*r,p[1]+scale*y,p[2]+Math.cos(a)*r);
   o.rotation.set(a+f*7,0,f*5);
   o.scale.set(.9,key==='tree'?.34:1.6,1.2).multiplyScalar(scale*(1-f));
   write(debris,i);
  }
  debris.instanceMatrix.needsUpdate=true;
 };
}
