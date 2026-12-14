import * as THREE from 'three';
import {makeRollingLab,ramp,incline,radius} from './rapier-lab.ts';

const canvas=document.querySelector('canvas'), start=document.querySelector('#start'), brake=document.querySelector('#brake'),
 reset=document.querySelector('#reset'), status=document.querySelector('#status'), readout=document.querySelector('#readout');
async function main(){
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
 let lab;
 try { lab=await makeRollingLab(); }
 catch(error){renderer.dispose();throw error;}
 renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x244654);
 const camera=new THREE.PerspectiveCamera(45,1,.1,100);camera.position.set(10,10,18);camera.lookAt(0,1,0);
 const light=new THREE.DirectionalLight(0xffe0b4,3);light.position.set(1,5,2);scene.add(light,new THREE.HemisphereLight(0xd4fffa,0x653618,2));
 function mesh(g,color){
  const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color,roughness:.5}));scene.add(m);return m;
 }
 const board=mesh(new THREE.BoxGeometry(ramp.halfWidth*2,ramp.halfHeight*2,ramp.halfDepth*2),0x57867b);
 board.position.set(ramp.x,ramp.y,ramp.z);board.rotation.z=incline;
 const marble=mesh(new THREE.SphereGeometry(radius,24,14),0xffac49);
 const stripe=mesh(new THREE.SphereGeometry(radius*1.01,24,12,0,Math.PI/4),0xffeebb);
 marble.add(stripe);
 const finish=mesh(new THREE.BoxGeometry(.12,.04,3.2),0xffe1ab);finish.position.set(5.8,.45,0);finish.rotation.z=incline;
 let run=false,key=false,pointer=null,last=performance.now(),frame=0;
 function resize(){const {width,height}=canvas.getBoundingClientRect();if(width<2||height<2)return;
  renderer.setSize(width,height,false);camera.aspect=width/height;camera.fov=width<520?59:45;camera.updateProjectionMatrix();}
 const observer=new ResizeObserver(resize);observer.observe(canvas);resize();
 function draw(now){
  const held=key||pointer!==null;
  if(run)lab.step((now-last)/1000,held);
  last=now;const s=lab.state();
  marble.position.copy(s.position);marble.quaternion.copy(s.rotation);renderer.render(scene,camera);
  if(s.finished||s.failed){run=false;status.textContent=s.finished?'Reached the finish. Reset to go again.':'The marble did not finish. Reset to try again.';}
  const info=s.time.toFixed(1)+' s simulated';
  if(readout.textContent!==info)readout.textContent=info;
  brake.classList.toggle('held',held);
  frame=requestAnimationFrame(draw);
 }
 start.disabled=brake.disabled=reset.disabled=false; status.textContent='Ready to roll.';
 start.onclick=()=>{if(run||lab.state().finished||lab.state().failed)return;run=true;last=performance.now();status.textContent='Rolling.';};
 reset.onclick=()=>{run=false;key=false;pointer=null;lab.reset();status.textContent='Ready to roll.';};
 brake.onpointerdown=e=>{if(pointer!==null)return;pointer=e.pointerId;brake.setPointerCapture(pointer);};
 brake.onpointerup=brake.onpointercancel=brake.onlostpointercapture=e=>{if(e.pointerId===pointer)pointer=null;};
 document.addEventListener('keydown',e=>{if(e.code==='Space'&&(run||e.target===brake)){e.preventDefault();key=true;}});
 document.addEventListener('keyup',e=>{if(e.code==='Space')key=false;});
 window.addEventListener('blur',()=>{key=false;pointer=null;});
 window.addEventListener('pagehide',e=>{if(e.persisted)return;cancelAnimationFrame(frame);observer.disconnect();lab.dispose();renderer.dispose();},{once:true});
 frame=requestAnimationFrame(draw);
}
main().catch(error=>{console.error(error);status.textContent='This browser could not start the physics lab. The main game is unchanged.';});
