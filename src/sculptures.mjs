import {works} from './kinetics.mjs';
import {assemble} from './metalwork.mjs';
import * as T from 'three';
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
 for(const u of id==='orrery'?[]:works[id]?[0]:[0,1]){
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
 if(works[id]){
  saddle.visible=rim.visible=false;
  assemble({id,D,H,L,at,car,node,piece,orb,hoop,rod,pipe,leaf,updates,gilt,lamp,glass});
 }else switch(id){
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
  case 'auger':case 'vortex':{
   pipe(path(-1.7),.54,gilt);pipe(path(1.7),.54,ivory);
   if(id==='auger'){
    rod([0,-6,-5],[D,H-6,-5],2.1,dark);
    for(let j=0;j<7;j++){
     const rotor=node([D*j/6,H*j/6-6,-5]);wheel(rotor,5.6,5);
     updates.push(c=>rotor.rotation.z=c.x*tau*1.5+j*.56);
    }
   }else{
    const throat=node(at(.94));
    for(let i=0;i<7;i++){
     const a=tau*i/7,blade=leaf(throat,[0,0,0],7,1.6,a,ivory);
     updates.push(c=>{const r=.7+c.phase*6;blade.position.set(r*Math.cos(a),0,-r*Math.sin(a));blade.rotation.z=c.phase*.6;});
    }
    for(let j=0;j<26;j++){
     const a=j*2.4,n=orb(at(j/26),.7+j%4*.24,j%2?glass:lamp);
     updates.push((c,t)=>{const p=at(j/26),theta=a+t+c.x*4;n.position.set(p[0]+7*Math.sin(theta),p[1]+3*Math.cos(theta),p[2]+8*Math.cos(theta));});
    }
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
  case 'fork':{
   for(const k of [-1,1]){
    const spine=path();for(const p of spine)p[2]*=k;
    pipe(spine,1.75,k===1?paint:bronze);
   }
   const branch=node(at(.5));piece('box',[0,-2,0],[12,1,5],gilt,branch);
   updates.push(c=>branch.rotation.x=c.down?.6:0);break;
  }
  case 'concertina':{
   for(let j=0;j<12;j++){
    const p=at(j/12),q=at((j+1)/12);
    const bar=rod(p,q,.8,gilt),fold=leaf(L,p,6,4,j%2?.5:-.5,j%2?paint:dark);
    updates.push(c=>{const h=(1-c.x)*5;bar.span([p[0],p[1]-2-h,p[2]],[q[0],q[1]-2-h,q[2]]);fold.position.y=p[1]-2-h;fold.rotation.z=(j%2?1:-1)*h*.27;});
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
  case 'funicular':{
   pipe(path(0,9),.65,bronze);pipe(path(-8,9),.55,gilt);
   for(const k of [-1,1])rod([k*3,-3,0],[0,9,0],.34,gilt,car);
   piece('box',[0,-4,0],[9,3,7],paint,car);piece('box',[0,7,0],[10,1,8],ivory,car);
   const weight=piece('box',[0,0,0],[6,8,5],dark);
   updates.push(c=>{const p=at(1-c.x);weight.position.set(p[0],p[1],p[2]-8);});break;
  }
  case 'mill':{
   const R=Math.min(D*.40,23),axis=[D*.43,H*.50,-10];
   const drum=node(axis);wheel(drum,R,12);
   const axle=node([axis[0]+R*.87,axis[1]+R*.66,axis[2]+2]);wheel(axle,R*.45,9);
   rod([axis[0],axis[1],-22],[axis[0],axis[1],3],1.25,bronze);
   for(let i=0;i<12;i++){
    const a=tau*i/12;piece('box',[Math.cos(a)*R,Math.sin(a)*R,0],[4,1.1,5.5],paint,drum).rotation.z=a;
   }
   const bucket=node([-4,-2,4]),fill=piece('bar',[0,-2,0],[3.2,.04,3.2],glass,bucket);
   piece('bar',[0,-.7,0],[4,1.4,4],dark,bucket);
   hoop([0,1.6,0],3.9,gilt,bucket).rotation.x=Math.PI/2;
   const pull=rod([0,0,0],[-4,-2,4],.33,gilt), outlet=[-5,9,4];
   pipe([[-14,13,-5],[-10,11,0],outlet],1.5,paint);
   const stream=Array.from({length:7},()=>orb(outlet,.55,lamp));
   const risk=piece('box',[0,0,0],[.7,.7,4.4],ivory,bucket);
   const lowMark=piece('box',[0,0,0],[.7,.55,4.4],gilt,bucket);
   pipe(path(-1),.6,gilt);pipe(path(1.4),.45,ivory);
   const carriageCord=rod(axis,[0,0,0],.29,bronze);
   updates.push((c,t)=>{
    const moving=c.state==='moving',f=moving?c.stroke:0,step=Math.min(c.step,1);
    const rot=(c.step===2?2:c.step+f)*Math.PI*1.6;
    drum.rotation.z=-rot;axle.rotation.z=rot*2.25;
    bucket.position.y=-2-(moving?12*Math.sin(Math.PI*f):0);
    bucket.rotation.z=moving?.72*Math.sin(Math.PI*f):0;
    fill.scale.y=.08+c.load*3.5;fill.position.y=-.3+c.load*1.75;
    risk.position.set(3.8,(step?.86:.70)*3.5-.3,0);
    lowMark.position.set(3.8,(step?.58:.42)*3.5-.3,0);
    pull.span([axis[0]-R*.7,axis[1]+R*.6,axis[2]],bucket.position.toArray());
    carriageCord.span([axle.position.x,axle.position.y,axle.position.z],car.position.toArray());
    stream.forEach((d,j)=>{d.visible=!!c.down&&!moving;d.position.set(outlet[0]+.45*Math.sin(j*3),outlet[1]-((t*1.7+j/7)%1)*11,outlet[2]+.25*Math.cos(j));});
   });break;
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
  case 'tide':case 'valve':case 'breach':{
   if(id==='tide'){
    const shells=[];
    for(const [k,u] of [[0,.5],[1,1]]){
     const [x,y,z]=at(u),hub=node([x,y-2,z]);
     piece('ell',[0,-2.4,0],[7,2,7],dark,hub);
     hoop([0,-.6,0],5.4,gilt,hub).rotation.x=Math.PI/2;
     const blades=[];
     for(let j=0;j<9;j++){
      const hinge=node([0,-.7,0],hub);hinge.rotation.y=j*tau/9;
      const petal=leaf(hinge,[0,0,0],12,3,0,j%2?paint:ivory);blades.push(petal);
      orb([5.1,-.5,0],.6,gilt,hinge);
     }
     const piston=piece('bar',[0,-6,0],[1.3,7,1.3],gilt,hub);
     const rings=Array.from({length:3},(_,j)=>{const r=hoop([0,0,0],5+j*.7,paint,hub,.21);r.rotation.x=Math.PI/2;return r;});
     shells.push({k,hub,blades,piston,rings});
    }
    const bladder=orb([0,0,0],1,glass,car),beads=Array.from({length:8},()=>orb([0,0,0],.58,lamp,car));
    pipe(path(-3),.72,glass);
    updates.push((c,t)=>{
     bladder.visible=c.load>.03;bladder.scale.setScalar(2.1+c.load*5.4);
     beads.forEach((b,j)=>{b.visible=bladder.visible;const a=j*tau/8+t*.8;b.position.set(Math.cos(a)*(2+c.load*4),-4+((t*5+j*.9)%8),Math.sin(a)*(2+c.load*4));});
     for(const {k,hub,blades,piston,rings} of shells){
      const active=k===c.step,moving=c.state==='moving',f=c.stroke||0;
      const open=c.step>k?.8:active?(moving?.28+.9*Math.sin(Math.PI*f):.18+c.load*.76):.03;
      piston.position.y=-6+open*3;
      blades.forEach((b,j)=>b.rotation.z=-1.06+open*.99+.035*Math.sin(t*1.9+j));
      hub.rotation.y=(active&&moving?f:0)*.36;
      rings.forEach((r,j)=>{r.visible=active&&(moving||c.load>.05);r.position.y=-5+(j+1)*open*5;r.scale.setScalar(.82+.23*open);});
     }
    });
   }else if(id==='valve'){
    for(const k of [-1,1]){
     const shell=node([-7,-2,0]);
     for(let j=-5;j<=5;j++)leaf(shell,[0,0,0],17,2.7,j*.19,j%2?paint:ivory);
     updates.push(c=>shell.rotation.z=k*(.08+c.phase*1.05));
    }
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
 const idle={phase:0,time:0,x:0,step:0,load:0,v:0,state:'rest',stroke:0,down:false};
 s.animate=(state,t)=>{
  const c=state||idle;
  if(!state){idle.phase=.5-.5*Math.cos(t*2.7);idle.time=t;idle.v=2.15+.55*Math.sin(t);idle.load=id==='mill'||id==='tide'?0:.3+.22*Math.sin(1.7*t);}
  const p=at(c.x);
  if(id==='manta'||id==='kite')p[2]+=c.load*D;
  car.position.set(...p);
  for(const update of updates)update(c,t);
 };
 s.animate(null,0);
}
