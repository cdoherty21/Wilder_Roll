import * as T from './vendor/three.module.min.js';
import {tex} from './artkit.mjs';
import {works,pressure,tide,alignment,bridgeAngle} from './kinetics.mjs';
const tau=Math.PI*2;
const metal=(color,metalness=.41,roughness=.29)=>new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide});
const patina=metal(0x216665),walnut=metal(0x582b24,.08,.62),copper=metal(0xe87841,.49),steel=metal(0x47739b),ice=metal(0x95eaff,.21,.18);
const pearl=metal(0xffebcb,.22,.15),indigo=metal(0x34316b,.25),coral=metal(0xff5981,.2);
const aqua=new T.MeshStandardMaterial({color:0x67ffe7,emissive:0x128987,emissiveIntensity:.76,roughness:.16,transparent:true,opacity:.58,side:T.DoubleSide,depthWrite:false});
walnut.map=tex.planks();
const crystal=ice.clone();crystal.transparent=true;crystal.opacity=.74;crystal.depthWrite=false;
const gears=new Map();
// One extruded, hollow wheel with bevelled tooth faces instead of a mesh per tooth.
function gear(teeth){
 if(gears.has(teeth))return gears.get(teeth);
 const rim=new T.Shape();
 for(let j=0;j<teeth;j++)for(const [frac,r] of [[0,.88],[.18,1],[.54,1],[.72,.88]]){
  const a=tau*(j+frac)/teeth;
  rim[j===0&&!frac?'moveTo':'lineTo'](r*Math.cos(a),r*Math.sin(a));
 }
 rim.closePath();
 const hole=new T.Path();hole.absarc(0,0,.71,0,tau,true);rim.holes.push(hole);
 const g=new T.ExtrudeGeometry(rim,{depth:.14,bevelSize:.012,bevelThickness:.018,bevelSegments:1,curveSegments:24});g.translate(0,0,-.07);
 gears.set(teeth,g);return g;
}
export function assemble({id,D,H,L,at,car,node,piece,orb,hoop,rod,pipe,leaf,updates,gilt,lamp,glass}){
 const [,count]=works[id];
 const move=fn=>updates.push(fn);
 const stage=(c,i)=>c.step>i||c.step===i&&c.state==='moving';
 const cam=(c,i)=>stage(c,i)?1:c.step===i?c.load:0;
 function pinion(parent,p,r,n,mat){
  const axle=node(p,parent);
  piece(gear(n),[0,0,0],[r,r,r],mat,axle);
  for(let j=0;j<5;j++){
   const a=tau*j/5;
   rod([0,0,0],[r*.79*Math.cos(a),r*.79*Math.sin(a),0],r*.06,mat,axle);
  }
  orb([0,0,.3],r*.18,gilt,axle);return axle;
 }
 function train(p,r,angle){
  const a=pinion(L,p,r,24,gilt),b=pinion(L,[p[0]+r*1.42,p[1],p[2]],r/2,12,copper);
  move(c=>{a.rotation.z=angle(c);b.rotation.z=-2*a.rotation.z+.3;});
 }
 function rails(i,group,origin,material){
  for(const sign of [-1,1]){
   const pts=Array.from({length:24},(_,j)=>{
    const [x,y,z]=at((i+j/23)/count);
    return [x-origin[0],y-origin[1]-1.8,z-origin[2]+sign*1.45-2.7];
   });
   pipe(pts,.37,material,group);orb(pts[0],.58,pearl,group);
  }
 }
 if(id==='bloom'){
  const centre=[D*.5,H*.5-5,-10];
  const hub=node(centre),iris=node([0,0,0],hub);
  train([centre[0]-5,centre[1]-8,-7],7,c=>c.load*1.6+c.x*2);
  for(let i=0;i<12;i++){
   const a=i*tau/12,pivot=node([0,0,0],iris);pivot.rotation.y=a;
   const blade=node([4,0,0],pivot),len=i%2?17:23;
   leaf(blade,[0,0,0],len,5,0,i%2?walnut:copper);
   pipe([[0,.3,0],[len*.5,1.2,0],[len,2.8,0]],.23,gilt,blade);
   orb([len,2.8,0],.72,lamp,blade);
   const link=rod([0,0,0],[1,0,0],.35,gilt,pivot);
   move(c=>{
    const angle=1.34-1.58*(c.state==='moving'?.78:c.load)+.035*Math.cos(c.time*2+i);
    blade.rotation.z=angle;
    link.span([2,-6,0],[4+7*Math.cos(angle),7*Math.sin(angle),0]);
   });
  }
  for(let i=0;i<3;i++)hoop([0,-i*1.8,0],6-i*.65,i%2?patina:gilt,hub).rotation.x=Math.PI/2;
  move(c=>iris.rotation.y=c.load*.45+c.x*.7);
  for(const k of [-1,1]){
   const rail=node([0,0,0]);const p=Array.from({length:45},(_,j)=>{
    const [x,y,z]=at(j/44);return [x+k*1.65,y-.75,z-1.65];
   });
   pipe(p,.54,gilt,rail);
   pipe(p.map(([x,y,z])=>[x+k*.5,y-1.3,z-2]),1.32,walnut,rail);
   move(c=>rail.position.x=k*(c.state==='live'?Math.abs(c.load-.78)*9:0));
  }
  for(let i=0;i<6;i++){
   const p=at(i/6);leaf(L,[p[0],p[1]-4,p[2]-4],13,4,Math.PI*(i%2),patina).rotation.z=.19;
  }
 }else if(id==='orrery'){
  const centre=[D/2,H/2,0],R=Math.hypot(D,H)/2;
  const dial=node(centre);
  hoop([0,0,-9],R+3,walnut,dial,1.4);hoop([0,0,-8],R+2,gilt,dial,.32);
  for(let j=0;j<24;j++){
   const a=tau*j/24;
   const tick=piece('box',[(R+2)*Math.cos(a),(R+2)*Math.sin(a),-7],[j%3?.95:2.6,.39,.51],j%3?gilt:pearl,dial);
   tick.rotation.z=a;
  }
  train([D/2-3,H/2,-11],6,c=>c.time*.26-c.v);
  for(let i=0;i<3;i++){
   const ring=node(centre),r=R*[1,.72,.47][i];
   hoop([0,0,-12],r,i===1?patina:gilt,ring,.52);
   rails(i,ring,centre,i===1?pearl:gilt);
   orb([0,r,-12],2.15,[copper,patina,pearl][i],ring);
   move(c=>{
    const settle=c.state==='moving'&&c.step===i?c.snap*Math.exp(-17*c.delay)*Math.cos(19*c.delay):0;
    const angle=stage(c,i)?settle:c.step===i?c.v:.9*Math.sin(c.time*(i+1)*.63+i);
    ring.rotation.set(angle*.17*(i-1),angle*.16,angle*.57);
   });
  }
  const weight=piece('bar',[0,0,0],[1.65,5,1.65],copper,dial);
  const chain=rod([0,0,0],[1,0,0],.24,gilt,dial);
  move(c=>{weight.position.set(R+3,-11-c.v*3,-8);chain.span([R+3,0,-8],weight.position.toArray());});
 }else if(id==='locks'){
  for(let i=0;i<4;i++){
   const p=at((i+.5)/4),platform=node(p),base=[p[0],p[1]-17,-6];
   const crank=pinion(L,base,4.7,16,i%2?steel:copper);
   const arm=rod(base,p,.58,copper),brace=rod(base,p,.4,steel);
   piece('crystal',[0,-6,0],[6,6,5],crystal,platform);
   piece('crystal',[0,-6,0],[2,4,2],ice,platform);
   rails(i,platform,p,steel);
   for(const k of [-1,1])orb([k*4,-3,0],.8,gilt,platform);
   move(c=>{
    const u=stage(c,i)?1:alignment(i,c.time),pull=cam(c,i);
    platform.position.set(p[0],p[1]-8*(1-u)-5*Math.max(0,1-pull*1.9),p[2]);
    platform.rotation.z=(1-u)*.55;
    crank.rotation.z=u*2.4+pull*1.8;
    const joint=[base[0]+3.4*Math.sin(crank.rotation.z),base[1]+3.4*Math.cos(crank.rotation.z),-5];
    arm.span(joint,[p[0]+3,platform.position.y-3,p[2]]);
    brace.span([base[0]+3,base[1],-4],[p[0]-3,platform.position.y-3,p[2]]);
   });
  }
 }else if(id==='cornice'){
  const span=Math.hypot(D,H)/2;
  for(let i=0;i<2;i++){
   const origin=at(i),bank=node(origin);bank.rotation.z=Math.atan2(H,D)+i*Math.PI;
   const truss=node([0,0,0],bank),wheel=pinion(bank,[0,0,-5],5,18,copper);
   const weight=piece('bar',[0,0,0],[1.6,5,1.6],steel);
   const spring=pipe(Array.from({length:52},(_,j)=>[1.25*Math.sin(j*.74),-j*.1,1.25*Math.cos(j*.74)]),.2,copper,bank);
   spring.position.z=-5;
   const cable=rod(origin,origin,.24,copper);
   for(let j=0;j<5;j++){
    const slat=piece('box',[0,0,0],[span/5,.78,6],j%2?ice:steel,truss);
    const pairs=[-1,1].map(k=>rod([0,0,0],[1,0,0],.3,k===1?copper:pearl,truss));
    const rivet=orb([0,0,0],.58,gilt,truss);
    move(c=>{
     const d=span/5*(.22+.78*cam(c,i)),h=Math.sqrt(26-d*d)/2;
     slat.position.set((j+.5)*d,i?2.2:-2.2,0);slat.scale.x=d*.96;
     rivet.position.set((j+.5)*d,0,-2.6);
     pairs.forEach((n,k)=>n.span([j*d,(k?1:-1)*h,-2.8],[(j+1)*d,(k?-1:1)*h,-2.8]));
    });
   }
   move(c=>{
    const u=cam(c,i),strain=c.step===i&&c.down?Math.max(0,(c.tension||0)-1.5):0;
    spring.scale.y=1+u*1.6+strain*.46;
    weight.rotation.z=Math.sin(c.time*28)*strain*.08;
    wheel.rotation.z=(i?-1:1)*u*4;
    truss.rotation.z=stage(c,i)?0:.65*bridgeAngle(i,c.time);
    weight.position.set(origin[0],origin[1]-6-u*10,-5);
    cable.span([origin[0],origin[1],-5],weight.position.toArray());
   });
  }
 }else if(id==='labyrinth'){
  const shell=node([D*.77,H*.77,-6]);
  orb([0,0,0],4,pearl,shell);
  for(let i=0;i<4;i++){
   const origin=at((i+.5)/4);
   rails(i,L,[0,0,0],pearl);
   const bulb=piece('ell',[origin[0],origin[1],origin[2]-4],[6,6,6],glass);
   const fluid=piece('ell',bulb.position.toArray(),[4,4,4],aqua);
   const mark=hoop(bulb.position.toArray(),2+4*pressure[i],coral,L,.39);
   mark.position.z+=1;
   const neck=rod([D*.77,H*.77,-6],bulb.position.toArray(),.85,indigo);
   for(let j=0;j<7;j++){
    const p=at((i+j/7)/4);
    const fluted=leaf(L,[p[0],p[1],p[2]-6],9-i,2.1,j*.22,j%2?coral:pearl);
    fluted.rotation.z=Math.atan2(p[1]-H*.77,p[0]-D*.77);
   }
   move(c=>{
    const r=stage(c,i)?pressure[i]:c.step===i?c.load:0;
    fluid.scale.setScalar(2+4*r);bulb.scale.z=4+2*r;
    neck.scale.x=neck.scale.z=.57+r;
   });
  }
 }else if(id==='jelly'){
  const bell=node([D*.5,H+10,-6]);
  const dome=piece(new T.SphereGeometry(1,32,16,0,tau,0,Math.PI/2),[0,0,0],[20,12,17],glass,bell);
  const crown=hoop([0,0,0],19,aqua,bell,.85);crown.rotation.x=Math.PI/2;
  move(c=>{const pulse=tide(c.step,c.time);dome.scale.y=9+7*pulse;dome.scale.x=20-4*pulse;crown.scale.x=1-.2*pulse;});
  for(let j=0;j<24;j++){
   const a=tau*j/24,i=j%3,p=at((i+((j/3|0)+.5)/8)/3);
   const start=[D/2+18*Math.cos(a),H+10,-6+15*Math.sin(a)];
   const joint=orb(start,.68,j%2?pearl:aqua);
   const upper=rod(start,p,.26,j%2?aqua:coral),lower=rod(start,p,.23,aqua);
   const pad=piece('ell',p,[1.92,.48,2.4],j%2?crystal:coral);
   move(c=>{
    const pulse=stage(c,i)?1:tide(i,c.time);
    const bend=3*Math.sin(c.time*2+a);
    const tip=[p[0],p[1]-2.2-9*(1-pulse),p[2]-1.8+(j%2?1:-1)*7*(1-pulse)];
    const base=[start[0]-4*tide(c.step,c.time)*Math.cos(a),start[1],start[2]];
    const elbow=[(base[0]+tip[0])/2+bend,(base[1]+tip[1])/2,-8+3*Math.cos(a+c.time)];
    joint.position.set(...elbow);pad.position.set(...tip);upper.span(base,elbow);lower.span(elbow,tip);
   });
  }
 }
}
