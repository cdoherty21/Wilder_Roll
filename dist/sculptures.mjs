import * as T from './vendor/three.module.min.js';
import {locus,teeth} from './inventions.mjs';
import {halo} from './artkit.mjs';

const tau=Math.PI*2;
const vec=p=>new T.Vector3(...p);
const shapes={ell:new T.SphereGeometry(1,20,12),box:new T.BoxGeometry(1,1,1),tip:new T.ConeGeometry(1,1,12),bar:new T.CylinderGeometry(1,1,1,10),crystal:new T.OctahedronGeometry(1)};
const enamel=(color,metalness=.15,roughness=.38)=>new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide});
const gilt=enamel(0xf8bc6b,.54,.29),ivory=enamel(0xffefce),bronze=enamel(0x59352b,.43);
const glass=new T.MeshStandardMaterial({color:0xa7faff,roughness:.08,transparent:true,opacity:.29,depthWrite:false,side:T.DoubleSide});
const palettes={
 tree:[0xf68554,0x9fd86b,0xe7b34c,0x4dc5aa,0xffac30,0xe94537,0xeb8e5c,0xb4d64d,0xffc785,0xff7556],
 peak:[0xbbeaff,0xe6523b,0xffa862,0x2bbad9,0x89e5ff,0xf5bb39,0x4c98df,0xfc6357,0xcde9f5,0xe5a152],
 reef:[0x79efc5,0xee80bc,0x95e4fa,0xff986b,0x3fe2a7,0xff7bce,0x7f9bff,0x44e7ff,0xf7cc67,0xff7c67]
};
// Folded, tapered surfaces with a raised midrib. Length runs along local +X.
function blade(){
 const pts=[],idx=[];
 for(let i=0;i<=14;i++){
  const x=i/14,w=Math.sin(x*Math.PI)**.68;
  for(let k=-1;k<=1;k++)pts.push(x,.12*x*x+w*(k===0?.13:-.07),k*w);
  if(i){const j=i*3;for(let k=0;k<2;k++)idx.push(j+k-3,j+k,j+k-2,j+k-2,j+k,j+k+1);}
 }
 const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(pts,3));b.setIndex(idx);b.computeVertexNormals();return b;
}
shapes.leaf=blade();
export function sculpture(s){
 const {stage,frame:f,type:id,L}=s,{D,H}=f,at=x=>locus(f,id,x);
 const tint=palettes[stage.key][stage.index],paint=enamel(tint),dark=enamel(new T.Color(tint).multiplyScalar(.21)),lamp=new T.MeshStandardMaterial({color:0xffecd0,emissive:tint,emissiveIntensity:1.12});
 const updates=[];
 function node(p,parent=L){const a=new T.Group();a.position.set(...p);parent.add(a);return a;}
 function piece(kind,p,size,material,parent=L){
  const a=new T.Mesh(shapes[kind]||kind,material);a.position.set(...p);a.scale.set(...size);parent.add(a);return a;
 }
 function orb(p,r,m=lamp,parent=L){return piece('ell',p,[r,r,r],m,parent);}
 function hoop(p,r,m=gilt,parent=L,thick=.43){return piece(new T.TorusGeometry(r,thick,8,48),p,[1,1,1],m,parent);}
 function rod(p,q,r,m=gilt,parent=L){
  const n=piece('bar',p,[r,1,r],m,parent);
  n.span=(a,b)=>{const d=vec(b).sub(vec(a));n.position.copy(vec(a).lerp(vec(b),.5));n.scale.y=Math.max(.001,d.length());n.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());};
  n.span(p,q);return n;
 }
 function pipe(pts,r,m,parent=L){
  return piece(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(vec)),Math.max(24,pts.length*2),r,8),[0,0,0],[1,1,1],m,parent);
 }
 const path=(z=0,y=-2.3)=>Array.from({length:65},(_,i)=>{const p=at(i/64);return [p[0],p[1]+y,p[2]+z];});
 function leaf(parent,p,len,w,angle,m=paint){
  const n=piece('leaf',p,[len,Math.min(w*2,len*.7),w],m,parent);n.rotation.y=angle;return n;
 }
 function rosette(parent,count,r){
  for(let i=0;i<count;i++){
   const a=tau*i/count,n=leaf(parent,[0,0,0],r*(i%2?.84:1),r*.22,a,i%2?paint:ivory);
   updates.push((c,t)=>n.rotation.z=.1+Math.sin(t*1.5+i)*.06+.6*(1-c.x));
  }
 }
 // Moving carriage and the two fixed, porcelain-lined docking saddles.
 const car=node([0,0,0]);
 for(const u of [0,1]){
  const [x,y,z]=at(u),dock=node([x,y-2.4,z]);
  piece('bar',[0,-.8,0],[4.1,1.6,4.1],dark,dock);
  hoop([0,0,0],3.7,gilt,dock).rotation.x=Math.PI/2;
  for(let i=0;i<8;i++)orb([3.6*Math.cos(i*tau/8),-.55,3.6*Math.sin(i*tau/8)],.4,ivory,dock);
 }
 const saddle=piece('ell',[0,-2.65,0],[3.4,.82,3.2],paint,car);
 const rim=hoop([0,-2.35,0],3.2,gilt,car,.32);rim.rotation.x=Math.PI/2;
 const fly=['pecker','quarry','chime','shoal','breach'].includes(id);
 if(fly){saddle.visible=false;rim.visible=false;}
 function cable(offset){const wire=rod(offset,at(0),.26,bronze);updates.push(()=>wire.span(offset,car.position.toArray()));}
 function wheel(parent,r,count){
  hoop([0,0,0],r,gilt,parent,.77);hoop([0,0,0],r*.78,dark,parent,.54);
  for(let j=0;j<count;j++){
   const a=tau*j/count,p=[Math.cos(a)*r,Math.sin(a)*r,0];
   rod([0,0,0],p,.4,ivory,parent);orb(p,1.15,paint,parent);
  }
  orb([0,0,0],2.35,gilt,parent);
 }
 switch(id){
  case 'bloom':{
   rosette(node([0,-4,0]),12,17);rosette(car,8,10);
   const stem=rod([0,-5,0],at(0),1.6,dark);
   updates.push(()=>stem.span([0,-5,0],car.position.toArray()));
   for(let i=0;i<6;i++){const p=at(i/6);leaf(L,[p[0]-2,p[1]-7,p[2]-5],14,5,i*2.4).rotation.z=.42;}
   pipe(path(-6,-5),1.3,dark);break;
  }
  case 'weave':case 'braid':{
   for(let k of [-1,1]){
    const pts=path();for(const p of pts)p[2]*=k;
    pipe(pts,id==='weave'?1.4:.76,k<0?paint:gilt);
    for(let j=1;j<pts.length;j+=4){
     const n=leaf(L,pts[j],id==='weave'?6:11,1.6,k*.76,paint);
     updates.push((c,t)=>n.rotation.z=k*.39+Math.sin(j+t*1.8)*.22+(c.down?.34:0));
    }
   }
   if(id==='weave')for(let i=0;i<5;i++){
    const [x,y]=at(i/4);rod([x,y-5,-15],[x,y-5,15],.65,bronze);orb([x,y-5,15],1.1);
   }else rosette(car,5,8);break;
  }
  case 'auger':case 'vortex':case 'labyrinth':{
   pipe(path(-1.7),.54,gilt);pipe(path(1.7),.54,ivory);
   if(id==='auger'){
    rod([0,-6,-5],[D,H-6,-5],2.1,dark);
    for(let j=0;j<7;j++){
     const rotor=node([D*j/6,H*j/6-6,-5]);wheel(rotor,5.6,5);
     updates.push(c=>rotor.rotation.z=c.x*tau*1.5+j*.56);
    }
   }else if(id==='vortex'){
    const throat=node(at(.94));
    for(let i=0;i<7;i++){
     const a=tau*i/7,blade=leaf(throat,[0,0,0],7,1.6,a,ivory);
     updates.push(c=>{const r=.7+c.phase*6;blade.position.set(r*Math.cos(a),0,-r*Math.sin(a));blade.rotation.z=c.phase*.6;});
    }
    for(let j=0;j<26;j++){
     const a=j*2.4,n=orb(at(j/26),.7+j%4*.24,j%2?glass:lamp);
     updates.push((c,t)=>{const p=at(j/26),theta=a+t+c.x*4;n.position.set(p[0]+7*Math.sin(theta),p[1]+3*Math.cos(theta),p[2]+8*Math.cos(theta));});
    }
   }else{
    const hub=node([D*.38,H*.62,-5]);
    pipe(Array.from({length:70},(_,i)=>[.32*i*Math.sin(i*.22),.32*i*Math.cos(i*.22),0]),1.55,paint,hub);
    for(let i=0;i<21;i++)leaf(hub,[0,0,0],7+i*.68,2.5,i*.44,i%2?ivory:paint).rotation.x=.94;
    updates.push(c=>hub.rotation.z=-c.x*tau);
   }break;
  }
  case 'siphon':{
   pipe(path(0,0),3.8,glass);pipe(path(-3),.45,gilt);
   for(let i=0;i<9;i++){const p=at(i/8),ring=hoop(p,3.9,gilt);ring.lookAt(vec(at((i+.1)/8)));ring.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),vec(at((i+.1)/8)).sub(vec(p)).normalize());}
   for(let j=0;j<2;j++){
    const x=D*j,y=H*j-8;piece('ell',[x,y,0],[7,10,7],glass);
    const oil=piece('ell',[x,y,0],[6,9,6],lamp);
    updates.push(c=>{oil.scale.y=2+7*(j?c.x:1-c.x);oil.position.y=y-8+oil.scale.y;});
   }break;
  }
  case 'pecker':case 'quarry':case 'chime':case 'shoal':{
   const count=teeth[id];
   for(let j=0;j<count;j++){
    const [x,y,z]=at(j/count),stand=node([x,y-2.4,z]);
    if(id==='pecker'){
     rod([0,-12,0],[0,0,0],2.2,bronze,stand);
     const bird=node([-4,4,-2],stand);
     piece('ell',[-2,0,0],[3,4,2.7],dark,bird);orb([0,3,0],2.9,paint,bird);
     piece('tip',[3.6,3,0],[1,5,1],gilt,bird).rotation.z=-Math.PI/2;orb([.5,3,2.6],.6,ivory,bird);
     updates.push(c=>bird.rotation.z=-.93*c.phase);
    }else if(id==='quarry'){
     const boulder=piece('crystal',[0,-4,0],[8,6,7],dark,stand);
     hoop([0,0,0],4.4,gilt,stand).rotation.x=Math.PI/2;
     updates.push(c=>{boulder.rotation.z=(1-c.phase)*1.25;boulder.position.y=-4-(1-c.phase)*10;});
    }else if(id==='chime'){
     const bell=node([0,10,-3],stand);
     piece('tip',[0,-6,0],[4.3,8,4.3],gilt,bell);orb([0,-10,0],1.3,lamp,bell);
     hoop([0,-9.8,0],4.2,bronze,bell).rotation.x=Math.PI/2;
     rod([0,9,-3],[0,15,-3],.39,bronze,stand);
     updates.push(c=>bell.rotation.z=(1-c.phase)*1.1);
    }else{
     const fish=node([0,0,0],stand);
     piece('ell',[0,-1,0],[4.6,1.8,2.2],j%2?paint:ivory,fish);
     piece('tip',[-4,-1,0],[2.2,3,1],paint,fish).rotation.z=-Math.PI/2;orb([2.4,-.6,1.6],.48,dark,fish);
     updates.push(c=>{fish.position.y=5*(c.phase-1);fish.rotation.z=.45*(c.phase-.5);});
    }
   }
   if(id==='chime')rod([0,12,-3],[D,H+12,-3],.67,gilt);
   break;
  }
  case 'fork':case 'cornice':{
   for(let k of [-1,1]){
    const spine=path();for(const p of spine)p[2]*=k;
    if(id==='fork')pipe(spine,1.75,k===1?paint:bronze);
    else for(let j=0;j<=12;j++){
     const p=spine[Math.floor(j*64/12)],n=piece('crystal',p,[3,1.9,4],k>0?ivory:paint);
     updates.push(c=>n.position.y=p[1]-c.load*(1+Math.sin(j*2))*2);
    }
   }
   if(id==='fork'){
    const branch=node(at(.5));piece('box',[0,-2,0],[12,1,5],gilt,branch);
    updates.push(c=>branch.rotation.x=c.down?.6:0);
   }break;
  }
  case 'concertina':case 'locks':{
   const total=id==='locks'?4:12;
   for(let j=0;j<total;j++){
    const p=at(j/total),q=at((j+1)/total);
    if(id==='concertina'){
     const bar=rod(p,q,.8,gilt),fold=leaf(L,p,6,4,j%2?.5:-.5,j%2?paint:dark);
     updates.push(c=>{const h=(1-c.x)*5;bar.span([p[0],p[1]-2-h,p[2]],[q[0],q[1]-2-h,q[2]]);fold.position.y=p[1]-2-h;fold.rotation.z=(j%2?1:-1)*h*.27;});
    }else{
     const piston=node(p);piece('crystal',[0,-7,0],[5,7,5],paint,piston);
     for(const k of [-1,1])rod([p[0]+k*4,p[1]-10,p[2]],[p[0]+k*4,p[1]+3,p[2]],.45,gilt);
     updates.push(c=>piston.position.y=p[1]+(c.step===j?c.load*-4:0));
    }
   }break;
  }
  case 'samara':case 'kite':case 'manta':{
   const wing=node([0,-3,0],car);
   for(const k of [-1,1]){
    const fin=leaf(wing,[0,0,0],id==='manta'?20:15,6,k*1.5,paint);
    updates.push((c,t)=>fin.rotation.z=.3*Math.sin(t*3+c.x*7)+(c.down?.36:0));
   }
   if(id==='samara')updates.push(c=>wing.rotation.y=c.x*tau*3);
   else if(id==='kite'){
    cable([0,-7,-4]);cable([D,H-9,-5]);
    piece('crystal',[0,0,0],[12,1.55,8],ivory,wing);
    updates.push(c=>wing.rotation.x=c.load*2.3);
   }else{
    piece('ell',[0,-1,0],[8,1.4,6],dark,wing);
    pipe([[0,-1,0],[-7,-2,0],[-19,1,3]],.54,paint,wing);
    updates.push(c=>wing.rotation.x=c.load*1.8);
   }break;
  }
  case 'orrery':{
   for(let j=0;j<3;j++){
    const p=at((j+.5)/3),orbit=node(p);orbit.rotation.x=.44+j*.45;
    hoop([0,0,0],10+j*2,gilt,orbit);orb([10+j*2,0,0],2.6,j===1?ivory:paint,orbit);
    orb([0,0,0],1.9,lamp,orbit);
    updates.push(c=>{orbit.rotation.z=(j%2?-1:1)*Math.PI*(1-c.phase);orbit.rotation.y=(1-c.phase)*1.55;});
   }
   const star=node(at(1));rosette(star,16,12);break;
  }
  case 'funicular':{
   pipe(path(0,9),.65,bronze);pipe(path(-8,9),.55,gilt);
   for(const k of [-1,1])rod([k*3,-3,0],[0,9,0],.34,gilt,car);
   piece('box',[0,-4,0],[9,3,7],paint,car);piece('box',[0,7,0],[10,1,8],ivory,car);
   const weight=piece('box',[0,0,0],[6,8,5],dark);
   updates.push(c=>{const p=at(1-c.x);weight.position.set(p[0],p[1],p[2]-8);});break;
  }
  case 'mill':{
   const drum=node([D/2,H/2,-7]);wheel(drum,D*.48,12);
   for(let i=0;i<12;i++){
    const a=tau*i/12;piece('box',[Math.cos(a)*D*.47,Math.sin(a)*D*.47,0],[6,2,7],paint,drum).rotation.z=a;
   }
   const scoop=node(at(0));piece('box',[-3,-2,0],[8,1,6],gilt,scoop);
   const lift=node(at(.5));
   piece('box',[0,-3,0],[10,1,7],paint,lift);
   for(const k of [-1,1])rod([0,-3,k*3],[0,-16,k*3],.55,gilt,lift);
   updates.push(c=>lift.rotation.z=(1-c.phase)*1.16);
   updates.push(c=>{drum.rotation.z=-c.time*tau/2.35;scoop.rotation.z=-1.25*(1-c.phase);});pipe(path(-1),.6,gilt);break;
  }
  case 'glacier':{
   const block=piece('crystal',[0,-6,0],[8,6,8],paint,car);
   for(let k=0;k<9;k++){
    const p=at(k/9);piece('tip',[p[0],p[1]-9,p[2]-6],[3.2,14,3.2],k%2?glass:ivory).rotation.z=-.36;
   }
   updates.push(c=>block.rotation.y=c.x*tau);break;
  }
  case 'tether':{
   const p=[D*.5,H+14,0];wheel(node(p),5,6);
   for(const k of [-1,1])cable([p[0]+k*2,p[1],0]);
   piece('ell',[0,-4,0],[5,2,4],dark,car);break;
  }
  case 'tide':case 'valve':case 'jelly':case 'breach':{
   if(id==='tide'){
    rosette(node([0,-3,0]),16,13);
    const [x,y,z]=at(.5),cup=node([x,y-3,z]);
    rosette(cup,9,9);
    updates.push(c=>cup.position.y=y-3-9*(1-c.phase));
    for(let i=0;i<4;i++){const n=hoop([0,0,0],5+i,paint);n.rotation.x=Math.PI/2;updates.push(c=>n.position.y=c.phase*10-i*3);}
    pipe(path(-3),1,glass);
   }else if(id==='valve'){
    for(const k of [-1,1]){
     const shell=node([-7,-2,0]);
     for(let j=-5;j<=5;j++)leaf(shell,[0,0,0],17,2.7,j*.19,j%2?paint:ivory);
     updates.push(c=>shell.rotation.z=k*(.08+c.phase*1.05));
    }
   }else if(id==='jelly'){
    const cap=piece('ell',[0,-5,0],[9,5,9],glass,car);
    for(let j=0;j<10;j++){
     const a=tau*j/10,n=pipe([[6*Math.cos(a),-5,6*Math.sin(a)],[8*Math.cos(a),-10,6*Math.sin(a)],[5*Math.cos(a),-15-j%4,6*Math.sin(a)]],.36,j%2?lamp:paint,car);
     updates.push((c,t)=>n.rotation.z=.1*Math.sin(t*3+j));
    }
    updates.push(c=>cap.scale.y=4+c.v*3);
   }else{
    for(let j=0;j<8;j++){
     const n=hoop([0,-j,0],3+j*.52,j%2?glass:paint);n.rotation.x=Math.PI/2;
     updates.push(c=>n.position.y=-3-j+(j-7)*c.load);
    }
    rosette(node(at(1)),12,11);
   }break;
  }
 }
 const glow=halo(tint,13,.42);glow.position.set(0,-3,-2);car.add(glow);
 const idle={phase:0,time:0,x:0,step:0,load:0,v:0};
 s.animate=(state,t)=>{
  const c=state||idle;
  if(!state){idle.phase=.5-.5*Math.cos(t*2.7);idle.time=t;}
  const p=at(c.x);
  if(id==='manta'||id==='kite')p[2]+=c.load*D;
  car.position.set(...p);
  for(const update of updates)update(c,t);
 };
 s.animate(null,0);
}
