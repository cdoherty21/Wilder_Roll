import * as T from './vendor/three.module.min.js';
import {instanced,halo} from './artkit.mjs';
import {aperture} from './passage.mjs';
const tau=Math.PI*2;
const enamel=(color,metalness=.3)=>new T.MeshStandardMaterial({color,metalness,roughness:.36,side:T.DoubleSide});
const glow=color=>new T.MeshBasicMaterial({color});
const forward=new T.Vector3(0,0,1);
export function chamber(b,parent){
 if(b.key==='tree')return cradle(b,parent);
 const {curve,key,length}=b,ice=key==='peak';
 const [shadow,lit,edge,accent]=ice?[0x0a173c,0x3167a9,0x74cbff,0xbeffff]:[0x1b0a43,0x235187,0xec638f,0x5bffdc];
 const root=new T.Group();root.name=b.name;parent.add(root);
 const metal=enamel(edge,.48),light=glow(accent),porcelain=enamel(0xffecd2);
 function mesh(geo,mat,group=root){
  const m=new T.Mesh(geo,mat);group.add(m);return m;
 }
 function anchor(t){
  const p=curve.getPointAt(t),q=new T.Quaternion().setFromUnitVectors(forward,curve.getTangentAt(t));
  // Use the gravity vector to keep successive archways upright.
  const m=new T.Matrix4().lookAt(curve.getTangentAt(t),new T.Vector3(),new T.Vector3(0,1,0));
  q.setFromRotationMatrix(m);return {p,q};
 }
 function mount(t){
  const g=new T.Group(),{p,q}=anchor(t);g.position.copy(p);g.quaternion.copy(q);root.add(g);return g;
 }
 const sides=ice?13:32,n=Math.ceil(length/4);
 const shell=new T.TubeGeometry(curve,n,20,sides,false),colors=[];
 const low=new T.Color(shadow),high=new T.Color(lit);
 for(let j=0;j<=n;j++)for(let k=0;k<=sides;k++){
  const a=k*tau/sides;
  const v=ice?Math.cos(k*87+Math.floor(j/3)*73):Math.sin(a*4-j*.19+Math.cos(j*.17));
  colors.push(...low.clone().lerp(high,.46+.38*v).toArray());
 }
 shell.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 // Leave the outer wall open. A painted lining and two strands trace the bore.
 mesh(shell,new T.MeshStandardMaterial({vertexColors:true,side:T.BackSide,flatShading:ice,roughness:.68}));
 for(const sign of [-1,1]){
  const braid=[];
  for(let j=0;j<=n;j++){
   const {p,q}=anchor(j/n),a=j*.14;
   braid.push(new T.Vector3(11*sign*Math.cos(a),11*sign*Math.sin(a),0).applyQuaternion(q).add(p));
  }
  mesh(new T.TubeGeometry(new T.CatmullRomCurve3(braid),n,.48,6),light);
 }
 const ribs=[],buds=[],stars=[];
 for(let j=0;j<=n;j+=4){
  const {p,q}=anchor(j/n);
  ribs.push({p:p.toArray(),q,s:18.7+Math.sin(j*.7)*.55});
  for(let i=0;i<9;i++){
   const a=tau*i/9+j*.09,pos=new T.Vector3(17*Math.cos(a),17*Math.sin(a),0).applyQuaternion(q).add(p);
   const turn=q.clone().multiply(new T.Quaternion().setFromAxisAngle(forward,a));
   buds.push({p:pos.toArray(),q:turn,s:ice?[3.6,1.6,2]:[2,2.4,2.7],c:i%3?edge:lit});
   stars.push({p:pos.lerp(p,.19).toArray(),s:.22+.15*Math.cos(j+i)});
  }
 }
 instanced(new T.TorusGeometry(1,.034,6,ice?8:32),metal,ribs,root,'vault ribs');
 instanced(ice?new T.OctahedronGeometry():new T.SphereGeometry(1,8,5),enamel(0xffffff),buds,root,'vault ornaments');
 instanced(new T.IcosahedronGeometry(.95),light,stars,root,'inlay');
 for(const k of [-1,1]){
  const pts=[];
  for(let j=0;j<=n;j++){
   const {p,q}=anchor(j/n);
   pts.push(new T.Vector3(k*1.38,-1.6,0).applyQuaternion(q).add(p));
  }
  mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),n,.39,7),porcelain);
 }
 const actions=[];
 for(let j=1;j<=3;j++){
  const frame=mount(j/4);
  if(ice){
   const rotor=new T.Group();frame.add(rotor);
   mesh(new T.TorusGeometry(12,1,8,32),porcelain,rotor);
   for(let i=0;i<8;i++){
    const hinge=new T.Group(),a=tau*i/8;rotor.add(hinge);hinge.rotation.z=a;
    const blade=mesh(new T.OctahedronGeometry(1),i%2?metal:porcelain,hinge);blade.scale.set(6,2,1.3);
    actions.push(r=>blade.position.x=5.7+5.6*aperture(r.age,j));
   }
   actions.push(r=>rotor.rotation.z=r.age*(j%2?1:-1));
  }else{
   for(let i=0;i<12;i++){
    const petal=mesh(new T.SphereGeometry(1,12,8),i%2?metal:porcelain,frame),a=tau*i/12;
    petal.scale.set(4,1,1);petal.rotation.z=a;
    actions.push(r=>{const radius=9+12*r.axis.v+Math.sin(r.age*3+i);petal.position.set(radius*Math.cos(a),radius*Math.sin(a),0);});
   }
  }
 }
 const sled=mount(0);
 mesh(new T.TorusGeometry(3,.28,8,32),light,sled).rotation.x=Math.PI/2;
 const bowl=mesh(new T.SphereGeometry(1,22,10),metal,sled);bowl.scale.set(3.25,.72,3.25);bowl.position.y=-.55;
 const aura=halo(accent,11,.52);sled.add(aura);
 const lamp=new T.PointLight(accent,180,54,1.45);lamp.position.set(0,5,6);sled.add(lamp);

 return r=>{
  root.visible=!!r;
  if(!r)return;
  const {p,q}=anchor(r.axis.x);sled.position.copy(p);sled.position.y-=2;sled.quaternion.copy(q);
  if(!ice)bowl.scale.x=bowl.scale.z=4.5-6*r.axis.v;
  if(ice){bowl.scale.y=r.down?.34:.72;lamp.intensity=r.axis.wound?260:140;}
  for(const f of actions)f(r);
 };
}

// The whole bridge stays in the exterior scene before and after boarding.
export function cradle(b,parent){
 const root=new T.Group();parent.add(root);root.name='Heartwood cradle';
 const wood=enamel(0x8f4021,.05),gold=enamel(0xffb43c,.58),ivory=enamel(0xffe3a2),cord=enamel(0x4d251b);
 const wheel=new T.TorusGeometry(3.4,.45,8,32),shaft=new T.CylinderGeometry(1,1,1,8);
 function mesh(g,m,p,owner=root){
  const o=new T.Mesh(g,m);o.position.set(...p);owner.add(o);return o;
 }
 function rod(p,q,r,m,owner=root){
  const v=new T.Vector3(...p),d=new T.Vector3(...q).sub(v);
  const n=mesh(shaft,m,v.addScaledVector(d,.5).toArray(),owner);
  n.scale.set(r,d.length(),r);n.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
 }
 const dir=b.curve.getTangentAt(.5),yaw=Math.atan2(-dir.z,dir.x);
 const right=new T.Vector3(Math.sin(yaw),0,Math.cos(yaw));
 for(const k of [-1,1]){
  const pts=b.curve.getPoints(48).map(p=>{p.y-=8;return p.addScaledVector(right,5*k);});
  mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),64,.41,7),gold,[0,0,0]);
  for(const i of [0,48]){
   const p=pts[i];
   rod([p.x,p.y-3,p.z],[p.x,p.y+5,p.z],.9,wood);
   mesh(wheel,gold,p.toArray()).rotation.y=yaw;
  }
 }
 const car=new T.Group(),tray=new T.Group();root.add(car);car.add(tray);car.rotation.y=yaw;
 const pulleys=[];
 for(const k of [-1,1]){
  const hub=new T.Group();hub.position.set(0,-8,5*k);car.add(hub);pulleys.push(hub);
  mesh(wheel,gold,[0,0,0],hub);
  for(let j=0;j<6;j++)rod([0,0,0],[3.4*Math.cos(j*tau/6),3.4*Math.sin(j*tau/6),0],.26,wood,hub);
  for(const side of [-1,1])rod([0,-8,k*5],[side*3,-2.7,k*4],.2,cord,car);
  rod([-6,-2.2,k*3.4],[6,-2.2,k*3.4],.44,gold,tray);
  mesh(new T.SphereGeometry(.82,10,8),ivory,[6*k,-2.4,0],tray);
 }
 for(let j=-5;j<=5;j++)mesh(new T.BoxGeometry(.95,.66,6.7),j%2?wood:ivory,[j,-2.22,0],tray);
 const bob=mesh(new T.SphereGeometry(1.65,14,10),gold,[0,-10,0],tray);
 rod([0,-2.5,0],bob.position.toArray(),.27,wood,tray);
 bob.add(halo(0xff9437,8,.55));
 return (r,docked=false)=>{
  const a=r?.axis,x=docked?1:a?.x||0;
  car.position.copy(b.curve.getPointAt(x));
  tray.rotation.z=(a?.v||0)*.65;
  for(const h of pulleys)h.rotation.z=-x*b.length/3.4;
 };
}
