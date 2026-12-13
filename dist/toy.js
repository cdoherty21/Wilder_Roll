import * as T from './vendor/three.module.min.js';
const host = document.querySelector('#orbit');
const canvas = document.querySelector('#toy');
const app = document.querySelector('main');
let renderer;
try {
 renderer = new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
} catch {
 host.hidden=true;document.querySelector('#fallback').hidden=false;
}
if(renderer) launch();
function launch(){
 const scene=new T.Scene(), camera=new T.PerspectiveCamera(40,1,5,2000);
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.42;
 scene.add(new T.HemisphereLight(0xffefdd,0x829dac,2.0));
 const lamp=new T.DirectionalLight(0xffe0c1,3.0);lamp.position.set(-380,570,500);scene.add(lamp);
 const rim=new T.DirectionalLight(0xa6faff,2.25);rim.position.set(350,110,-360);scene.add(rim);
 const model=new T.Group();scene.add(model);
 const v=(x,y,z)=>new T.Vector3(x-200,240-y,z);
 const mat=(color,roughness=.45,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const cream=mat(0xf7d89b,.5), butter=mat(0xffc968), sea=mat(0x278d85,.28), dark=mat(0x164b51,.36), rust=mat(0xbf4b38,.43), wood=mat(0xa66742,.54), mocha=mat(0x3e251e,.4), orange=mat(0xf49345,.4), brass=mat(0xf9c477,.27,.48), darkBrass=mat(0xaa703c,.38,.4), steel=mat(0xe3f5ee,.32,.42), mint=mat(0xa4ebc4,.45), red=mat(0xf47156,.28);
 const glass=new T.MeshPhysicalMaterial({color:0x8af0df,transparent:true,opacity:.14,roughness:.16,metalness:.14,depthWrite:false,side:T.DoubleSide});
 const glow=new T.MeshStandardMaterial({color:0xd6ff89,emissive:0x75ba33,emissiveIntensity:1.8});
 const ballMat=new T.MeshPhysicalMaterial({color:0x60e8e3,metalness:.23,roughness:.13,clearcoat:1,clearcoatRoughness:.13});
 function mesh(g,m,x,y,z,parent=model){const n=new T.Mesh(g,m);n.position.copy(v(x,y,z));parent.add(n);return n;}
 function box(x,y,z,w,h,d,m,p){return mesh(new T.BoxGeometry(w,h,d),m,x,y,z,p);}
 function outline(w,h,r){
  const s=new T.Shape(),a=-w/2,b=-h/2,c=w/2,d=h/2;
  s.moveTo(a+r,b);s.lineTo(c-r,b);s.quadraticCurveTo(c,b,c,b+r);s.lineTo(c,d-r);s.quadraticCurveTo(c,d,c-r,d);
  s.lineTo(a+r,d);s.quadraticCurveTo(a,d,a,d-r);s.lineTo(a,b+r);s.quadraticCurveTo(a,b,a+r,b);return s;
 }
 function plate(x,y,z,w,h,r,d,m,bevel=2){
  return mesh(new T.ExtrudeGeometry(outline(w,h,r),{depth:d,bevelEnabled:!!bevel,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3,curveSegments:8,steps:1}),m,x,y,z);
 }
 function cylinder(x,y,z,r1,r2,h,m,face=false,p=model,n=32){
  const o=mesh(new T.CylinderGeometry(r1,r2,h,n),m,x,y,z,p);if(face)o.rotation.x=Math.PI/2;return o;
 }
 function torus(x,y,z,r,t,m,flat=false,p=model){
  const o=mesh(new T.TorusGeometry(r,t,8,48),m,x,y,z,p);if(flat)o.rotation.x=Math.PI/2;return o;
 }
 function rod(points,size,m,p=model){
  const path=new T.CatmullRomCurve3(points.map(([x,y,z])=>v(x,y,z)));
  const n=new T.Mesh(new T.TubeGeometry(path,Math.max(14,points.length*5),size,8,false),m);p.add(n);return n;
 }
 function label(x,y,z,w,h,lines,bg='#205757',fg='#ffe7ac',reverse=false){
  const c=document.createElement('canvas');c.width=512;c.height=192;const ctx=c.getContext('2d');
  ctx.fillStyle=bg;ctx.fillRect(0,0,512,192);ctx.strokeStyle=fg;ctx.lineWidth=5;ctx.strokeRect(12,12,488,168);
  ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle';
  if(lines.length===1){ctx.font='900 61px system-ui';ctx.fillText(lines[0],256,98,450);}
  else{ctx.font='italic bold 66px Georgia';ctx.fillText(lines[0],256,72,448);ctx.font='800 30px system-ui';ctx.fillText(lines[1],256,135,440);}
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  const o=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}),x,y,z);if(reverse)o.rotation.y=Math.PI;return o;
 }
 function screw(x,y,z,back=false){
  cylinder(x,y,z,4.7,5.4,4,brass,true,model,10);
  const slot=box(x,y,z+(back?-2.2:2.2),6.2,1.2,1,darkBrass);slot.rotation.z=.48;
 }
 function bearing(x,y,z,len=55){
  cylinder(x,y,z,5,5,len,steel,true);
  cylinder(x,y,z+len/2-1,9,9,6,brass,true);
 }
 function carrier(x,y,z){bearing(x,y,z);box(x,y+8,27,17,17,32,dark);}
 function rail(points){
  [-8,8].forEach((j)=>rod(points.map(([x,y,z])=>[x,y+8,z+j]),2.7,brass));
  points.filter((_,i)=>i%2===0).forEach(([x,y,z])=>{
   box(x,y+12,z,9,4,23,sea);cylinder(x,y+12,22,3.3,4.5,z*1.99-43,dark,true,model,12);
  });
 }
 // Cabinet: deep body, scalloped enamel trim, machined feet and service cover.
 plate(200,238,-73,337,430,28,76,rust,5);
 plate(200,234,3,332,421,24,12,orange,4);
 plate(200,232,16,307,400,19,4,cream,2.8);
 plate(200,443,-89,354,32,12,208,sea,5);
 plate(200,462,-80,343,16,10,192,dark,4);
 for(const x of [71,329])for(const z of [-55,89])cylinder(x,476,z,13,16,16,dark,false,model,16);
 plate(200,440,120,181,22,7,5,rust,2);
 label(200,440,128,117,19,['ORDER UP'], '#963d32');
 for(const x of [46,354])for(const y of [39,422]){screw(x,y,17);screw(x,y,-77,true);}
 label(200,64,25,184,48,['Breakfast Works','MODEL 01 · DINER TOY']);
 for(let i=0;i<12;i++)box(67+i*24,410,21,11,11,1,i%2?rust:dark);
 for(let i=0;i<11;i++)box(80+i*24,397,21,11,11,1,i%2?dark:rust);
 // Rear inspection window and belt/pulley assembly.
 plate(200,225,-83,248,284,20,6,dark,4);
 plate(200,225,-88,223,255,15,2,mocha,2);
 for(let i=0;i<4;i++) {
  const yz=[[145,211,41],[249,158,28],[233,272,34],[160,310,22]][i];
  const [x,y,r]=yz; cylinder(x,y,-93,r,r,9,i%2?sea:orange,true,model,36);torus(x,y,-99,r-5,2.2,brass);
  for(let k=0;k<12;k++){const a=k*Math.PI/6;const tooth=box(x+r*Math.cos(a),y+r*Math.sin(a),-93,9,8,9,brass);tooth.rotation.z=-a;}
  cylinder(x,y,-102,9,9,8,steel,true);
 }
 rod([[120,253,-105],[133,176,-105],[234,129,-105],[277,140,-105],[271,263,-105],[249,296,-105]],4,sea);
 plate(200,225,-117,241,274,16,4,glass,2);
 for(const x of [89,311])for(const y of [101,349])screw(x,y,-121,true);
 label(200,385,-79,152,32,['MECHANICAL DINER','LIFT · FLIP · SERVE'],'#285b5a','#ffe2a4',true);
 // Visible handles and gaskets along the sides.
 for(const x of [30,370]){
  rod([[x,169,-30],[x+(x<200?-15:15),181,-36],[x+(x<200?-15:15),229,-36],[x,240,-30]],4.5,brass);
  for(let j=0;j<7;j++)box(x,283+j*10,-25,4,3,40,dark);
 }
 // Enamel badges and exposed copper lines fill out the front service panel.
 label(116,319,24,111,43,['Daily Special','HOT COFFEE'],'#9a4634','#ffedb9');
 label(224,256,24,82,24,['WAFFLE'],'#305c59');
 rod([[83,276,31],[65,276,31],[61,304,31],[61,381,31],[76,384,39],[96,383,49]],2.35,darkBrass);
 rod([[160,278,30],[174,281,29],[173,305,29],[161,330,30],[164,348,32]],2.2,brass);
 for(const pt of [[69,276],[61,312],[61,366],[170,284],[168,324]])screw(pt[0],pt[1],27);
 for(let i=0;i<6;i++)for(let j=0;j<2;j++)box(212+i*8,295+j*9,22,7,7,2,(i+j)%2?rust:sea);
 // Spoon and flipper. Coordinates match the timing game.
 const railA=[[64,115,77],[91,124,77],[121,144,77],[144,168,77],[156,181,77]];
 rail(railA);
 const spoon=mesh(new T.SphereGeometry(1,20,12),steel,64,121,77);spoon.scale.set(17,5,13);
 const spoonCap=mesh(new T.SphereGeometry(1,20,12),orange,64,119,77);spoonCap.scale.set(12,4,10);
 const pivotS=new T.Group();pivotS.position.copy(v(148,194,77));model.add(pivotS);
 const blade=new T.Mesh(new T.BoxGeometry(34,7,26),sea);blade.position.set(11,7,0);pivotS.add(blade);
 for(let i=0;i<3;i++){const slot=new T.Mesh(new T.BoxGeometry(20,1,1.5),brass);slot.position.set(10,11,(i-1)*7);pivotS.add(slot);}
 const lever=new T.Mesh(new T.BoxGeometry(50,7,9),brass);lever.position.set(-18,-18,0);lever.rotation.z=.88;pivotS.add(lever);
 carrier(148,194,48);
 // Waffle drum, with a pocket on its rim and checker marks on both faces.
 cylinder(220,178,54,54,54,17,darkBrass,true);
 cylinder(220,178,48,52,52,12,orange,true);bearing(220,178,47,74);
 const drum=new T.Group();drum.position.copy(v(220,178,77));model.add(drum);
 function local(geometry,material,x,y,z,parent=drum){const o=new T.Mesh(geometry,material);o.position.set(x,y,z);parent.add(o);return o;}
 for(const z of [-15,6]){
  const disk=local(new T.CylinderGeometry(51,53,8,48),butter,0,0,z);disk.rotation.x=Math.PI/2;
  const ring=local(new T.TorusGeometry(49,2.5,8,48),brass,0,0,z+5);
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)if(i*i+j*j<=8){
   local(new T.BoxGeometry(12,12,1.8),((i+j)%3)?wood:orange,i*15,j*15,z+4.5);
  }
 }
 for(let i=0;i<30;i++){const a=i*Math.PI/15,n=local(new T.BoxGeometry(8,7,13),orange,51*Math.cos(a),51*Math.sin(a),-4);n.rotation.z=a;}
 for(const z of [-12,10])local(new T.TorusGeometry(10.5,2.6,8,24),sea,-44,0,z);
 local(new T.BoxGeometry(14,5,23),dark,-48,-6,-1);
 local(new T.SphereGeometry(7,16,12),brass,0,0,15);
 // Chute, lifting carriage, pneumatic rods, and a green target slot.
 rail([[267,178,77],[279,184,77],[291,201,77],[301,230,77],[303,264,77]]);
 box(306,326,40,55,144,19,dark);
 for(const dx of [-21,21]){
  cylinder(306+dx,326,79,3.5,3.5,144,steel);
  for(const y of [254,398])box(306+dx,y,68,11,9,25,sea);
 }
 for(let y=272;y<387;y+=11)box(333,y,58,4.5,1.4,9,y>303&&y<326?glow:brass);
 for(const x of [280,332])box(x,315,79,2.5,27,3,glow);
 const toast=new T.Group();model.add(toast);
 box(306,377,76,48,7,28,sea,toast);
 box(306,369,74,36,17,17,wood,toast);box(306,367,85,30,14,3,butter,toast);
 for(let i=0;i<4;i++)box(296+i*7,368+(i%2)*3,87,2,2,1,orange,toast);
 box(306,397,54,56,14,36,rust);
 rail([[296,317,77],[275,325,77],[257,337,77],[230,341,77],[203,347,77],[184,356,77]]);
 // Hollow cup, a raised helix inside, and a brass service bell.
 const cup=mesh(new T.LatheGeometry([new T.Vector2(0,0),new T.Vector2(29,0),new T.Vector2(33,4),new T.Vector2(40,48),new T.Vector2(43,55),new T.Vector2(38,55),new T.Vector2(31,12),new T.Vector2(0,12)],48),sea,198,414,76);
 torus(198,359,76,41,2.8,mint,true);cylinder(198,397,76,26,26,3,mocha);
 rod([[165,367,76],[146,365,76],[139,380,76],[148,394,76],[167,386,76]],4.7,sea);
 rod(Array.from({length:24},(_,i)=>{const t=i/23,a=13*t+3;return [198+(22-14*t)*Math.cos(a),358+41*t,76+(22-14*t)*Math.sin(a)];}),2,brass);
 cylinder(93,391,59,20,22,6,dark);
 const bell=mesh(new T.LatheGeometry([new T.Vector2(0,0),new T.Vector2(19,0),new T.Vector2(17,4),new T.Vector2(15,11),new T.Vector2(12,21),new T.Vector2(6,25),new T.Vector2(2,27),new T.Vector2(0,28)],32),brass,93,387,59);
 cylinder(93,357,59,3.8,5,6,red);label(93,411,30,71,18,['SERVICE'],'#884137');
 // Clear safety guards with brass fasteners and vertical trim.
 for(const x of [47,351]){
  box(x,238,80,3,318,111,glass);
  box(x,238,135,3.5,318,4,sea);
  for(const y of [80,396]){box(x,y,80,7,5,112,sea);cylinder(x,y,135,4,4,6,brass,true);}
 }
 const marble=mesh(new T.SphereGeometry(9.3,30,20),ballMat,64,115,77);
 const mark=local(new T.TorusGeometry(7.7,.65,6,24),mint,0,0,4.9,marble);mark.rotation.set(.38,.52,.34);
 const cue=torus(155,179,116,12,1.6,glow);cue.visible=false;
 const texCanvas=document.createElement('canvas');texCanvas.width=128;texCanvas.height=128;const c2=texCanvas.getContext('2d');
 const grad=c2.createRadialGradient(64,64,4,64,64,63);grad.addColorStop(0,'rgba(2,12,14,.68)');grad.addColorStop(.6,'rgba(2,12,14,.27)');grad.addColorStop(1,'rgba(2,12,14,0)');c2.fillStyle=grad;c2.fillRect(0,0,128,128);
 const shadow=mesh(new T.PlaneGeometry(447,287),new T.MeshBasicMaterial({map:new T.CanvasTexture(texCanvas),transparent:true,depthWrite:false}),200,484,11);shadow.rotation.x=-Math.PI/2;
 let yaw=.34,pitch=.19,zoom=1,px=0,py=0,pid=null,dragging=false;
 let invalid=true,lastFrameState=null;
 function resize(){
  const bounds=canvas.getBoundingClientRect();if(!bounds.width||!bounds.height)return;
  renderer.setSize(bounds.width,bounds.height,false);camera.aspect=bounds.width/bounds.height;camera.updateProjectionMatrix();invalid=true;
 }
 new ResizeObserver(resize).observe(canvas);
 function view(){
  const f=Math.max(784,650/camera.aspect),radius=f*zoom;
  camera.position.set(Math.sin(yaw)*Math.cos(pitch)*radius,Math.sin(pitch)*radius+4,Math.cos(yaw)*Math.cos(pitch)*radius+25);
  camera.lookAt(0,4,22);
  host.dataset.yaw=String(Math.round(yaw*180/Math.PI));
 }
 function resetView(){yaw=.34;pitch=.19;zoom=1;invalid=true;}
 canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0||pid!==null)return;pid=e.pointerId;px=e.clientX;py=e.clientY;dragging=true;canvas.setPointerCapture(pid);
 });
 canvas.addEventListener('pointermove',e=>{
  if(!dragging||e.pointerId!==pid)return;
  yaw-=(e.clientX-px)*.013;pitch=Math.max(-.22,Math.min(1.11,pitch+(e.clientY-py)*.011));px=e.clientX;py=e.clientY;invalid=true;
 });
 function end(e){if(e.pointerId===pid){pid=null;dragging=false;}}
 canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);canvas.addEventListener('lostpointercapture',end);
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.73,Math.min(1.56,zoom*Math.exp(e.deltaY*.001)));invalid=true;},{passive:false});
 canvas.addEventListener('keydown',e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();yaw+=(e.key==='ArrowLeft'?1:-1)*.20;}
  else if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();pitch=Math.max(-.22,Math.min(1.11,pitch+(e.key==='ArrowUp'?.15:-.15)));}
  else return;
  invalid=true;
 });
 document.querySelector('#front').addEventListener('click',resetView);
 document.querySelector('#back').addEventListener('click',()=>{yaw=Math.PI+.19;pitch=.12;invalid=true;});
 app.classList.add('with-3d');host.dataset.renderer='webgl';document.querySelector('#machine').setAttribute('aria-hidden','true');
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();app.classList.remove('with-3d');host.hidden=true;document.querySelector('#fallback').hidden=false;});
 canvas.addEventListener('webglcontextrestored',()=>{host.hidden=false;app.classList.add('with-3d');document.querySelector('#fallback').hidden=true;resize();});
 function update(){
  requestAnimationFrame(update);
  const s=window.breakfastFrame;if(!s)return;
  if(s!==lastFrameState) {
   const old=lastFrameState,last=lastFrameState=s;
   if(!old||['x','y','angle','height','tilt','bellShake','mode','cueGood'].some(k=>old[k]!==last[k]))invalid=true;
  }
  if(!invalid||host.hidden)return;invalid=false;
  let z=77;
  if(s.mode==='coffee'&&s.t>.84){const u=Math.min(1,(s.t-.84)/.9);z+=19*(1-u)*Math.sin(13*u+3);}
  if(s.mode==='fall'||s.mode==='lost')z+=Math.min(75,s.t*74);
  marble.position.copy(v(s.x,s.y,z));marble.rotation.set(s.y*.035,-s.x*.04,s.x*.045);
  drum.rotation.z=-s.angle*Math.PI/180;pivotS.rotation.z=-s.tilt*Math.PI/180;
  toast.position.y=['lift','coffee'].includes(s.mode)?s.height:0;
  bell.rotation.z=s.bellShake*.04;
  cue.visible=['roll','turn','lift'].includes(s.mode);cue.material=s.cueGood?glow:brass;
  cue.position.copy(s.mode==='lift'?v(306,312,110):s.mode==='turn'?v(263,178,112):v(155,179,114));
  view();renderer.render(scene,camera);
 }
 resize();requestAnimationFrame(update);
}

