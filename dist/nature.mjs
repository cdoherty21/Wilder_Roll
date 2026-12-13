import * as T from './vendor/three.module.min.js';
import {Run,levels,climb,clamp} from './trail.mjs';
import {world} from './scenery.mjs';
const $=id=>document.getElementById(id), canvas=$('nature'),host=$('stage'),go=$('go'),keys=Object.keys(levels);
let renderer,contextLost=false;
try{
 renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.45));
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.17;
 launch();
}catch(e){console.error(e);unavailable();}
function unavailable(){canvas.hidden=true;$('view').hidden=true;$('gesture').hidden=true;$('error').hidden=false;$('hud').hidden=true;}
function launch(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(40,1,3,1800);
 const ambient=new T.HemisphereLight(0xffedd0,0x6386a3,2.05);scene.add(ambient);
 const lamp=new T.DirectionalLight(0xffdfb6,2.6);lamp.position.set(-360,530,460);scene.add(lamp);
 const rim=new T.DirectionalLight(0x76f4df,2.1);rim.position.set(270,330,-470);scene.add(rim);
 const fill=new T.DirectionalLight(0xffdaca,.42);fill.position.set(-460,95,-375);scene.add(fill);
 const lightSetup={
  tree:[0xffd5a0,0x5b8972,0xb4ffc6,0xffddaa],
  peak:[0xe9f5ff,0x788cae,0xc7bfff,0xf9decc],
  reef:[0xc4fff2,0x557cb5,0xa1c5ff,0xcfffec]
 };
 let key='tree',run=null,active=null,prev=0,sec=0,sound=null,ui='',best=0,lastMode='';
 let az=.31,el=.21,zoom=1,heldId=null,rx=0,ry=0,keyDown=false;
 let azGoal=.31,elGoal=.21,zoomGoal=1,follow=true,levelDpr=Math.min(devicePixelRatio||1,1.45),slow=0;
 const near=(a,b)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a));
 function followMode(on){follow=on;$('follow').setAttribute('aria-pressed',String(on));}
 function setOrbit(a,b,z=1){azGoal=near(az,a);elGoal=b;zoomGoal=z;}
 const cached={};
 let menu=true,index=0,record,focus=new T.Vector3(0,190,0),distance=720;
 function select(next,i=0,overview=true){
  if(active)scene.remove(active.S);
  menu=overview;index=i;key=next;
  document.body.classList.toggle('menu',menu);
  record='wonders-climb-'+key+i;
  run=new Run(climb(key,i));ui='';keyDown=false;lastMode='';
  active=cached[record] ||= world(key,run.cfg);scene.add(active.S);
  if(menu){
   const title=document.createElement('h2');title.textContent='CHOOSE A LEVEL';
   const buttons=[0,1,2].map(n=>{
    const button=document.createElement('button');
    let time=0;try{time=Number(localStorage.getItem('wonders-climb-'+key+n));}catch{}
    button.innerHTML='<b>0'+(n+1)+'</b><span>'+climb(key,n).name+'</span><small>'+(time?'✓ BEST '+time.toFixed(1)+' s':['BASE','MIDDLE','TOP'][n]+'  ·  PLAY →')+'</small>';
    button.onclick=()=>{select(key,n,false);go.focus({preventScroll:true});};
    return button;
   });
   $('choices').replaceChildren(...buttons,title);
  }
  const [sky,ground,edge,top]=lightSetup[key];ambient.color.setHex(sky);ambient.groundColor.setHex(ground);rim.color.setHex(edge);lamp.color.setHex(top);
  document.body.dataset.level=key;host.dataset.level=key;host.setAttribute('aria-labelledby','tab-'+key);
  for(const k of keys)$('tab-'+k).setAttribute('aria-selected',String(k===key));
  $('leveltitle').textContent=menu?levels[key].name:run.cfg.name;try{best=Number(localStorage.getItem(record))||0;}catch{best=0;}
  followMode(true);resetView();az=azGoal;el=elGoal;zoom=zoomGoal;resize();paint();
 }
 function resetView(){setOrbit(menu?.22:0,menu?.18:.09);}
 function followMarble(){
  if(['travel','gate'].includes(run.mode))setOrbit(run.pos[0]*.0009,.09,.94);
  else resetView();
 }
 function cameraView(){
  const paths=run.cfg.paths,first=paths[0][0],last=paths.at(-1).at(-1);
  const center=new T.Vector3(0,(first[1]+last[1])/2+4,first[2]-12);
  const overview=new T.Vector3(0,190,0);
  const close=Math.max(342,355/camera.aspect);
  const far=Math.max(730,590/camera.aspect);
  focus.lerp(menu?overview:center,.16);
  distance+=((menu?far:close)-distance)*.16;
  const dist=distance*zoom;
  camera.position.set(Math.sin(az)*Math.cos(el)*dist,Math.sin(el)*dist,Math.cos(az)*Math.cos(el)*dist).add(focus);
  camera.lookAt(focus);camera.updateMatrixWorld();
  for(const [id,p] of [['start',first],['end',last]]){
   const point=new T.Vector3(...p);point.y+=14;point.project(camera);
   const tag=$(id);
   tag.style.left=clamp((point.x+1)*50,10,90)+'%';
   tag.style.top=clamp((1-point.y)*50,9,98)+'%';
   tag.hidden=point.z>1||Math.abs(point.x)>1||Math.abs(point.y)>1;
  }
 }
 function resize(){
  const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;
  renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();
 }
 new ResizeObserver(resize).observe(canvas);
 function display(){
  const {mode,segment,elapsed}=run,g=run.gate;
  $('time').textContent=elapsed.toFixed(1)+' s';$('best').textContent='BEST '+(best?best.toFixed(1)+' s':'—');
  const meter=$('meter');
  meter.hidden=mode!=='gate';
  if(!meter.hidden){
   meter.firstChild.style.left=g.good[0]*100+'%';
   meter.firstChild.style.width=(g.good[1]-g.good[0])*100+'%';
   meter.lastChild.style.left=run.phase*100+'%';
  }
  const token=[mode,segment,run.window,run.held,run.reason].join('|');
  if(ui===token)return;ui=token;host.dataset.state=mode;host.dataset.part=String(segment+1);go.classList.toggle('window',run.window);go.setAttribute('aria-disabled',String(mode==='travel'||mode==='fall'));
  $('route').replaceChildren(...run.cfg.gates.map((_,i)=>{const n=document.createElement('i');if(i<segment||mode==='won')n.className='done';else if(i===segment&&mode==='gate')n.className='now';return n;}));
  $('counter').textContent=mode==='ready'?'ONE MARBLE · '+run.cfg.gates.length+' MECHANISMS':mode==='won'?'ROUTE COMPLETE':mode==='gate'?'MECHANISM '+(segment+1)+' / '+run.cfg.gates.length:mode==='lost'||mode==='fall'?'MARBLE LOST':'WATCH THE MARBLE';
  let label='START LEVEL '+(index+1),text=run.cfg.intro+' You move the machine, not the marble.';
  if(mode==='travel'){label='ROLLING';text=segment>=run.cfg.gates.length?'Watch it roll to the finish.':('The marble is rolling to the next mechanism.');}
  if(mode==='gate'){label=run.held?'RELEASE IN THE BAND':g.label.toUpperCase();text=g.tip;}
  if(mode==='fall'||mode==='lost'){label=mode==='lost'?(run.checkpoint?'RETRY FROM CHECKPOINT':'TRY AGAIN'):'FALLING';text=run.reason;}
  if(mode==='won'){label=index===2?'CHOOSE BIOME':'NEXT LEVEL →';text=run.cfg.finish;}
  go.textContent=label;$('prompt').textContent=text;
 }
 function beep(hz,d=.14,amp=.042){
  if(!sound)return;
  try{const a=sound.createOscillator(),g=sound.createGain(),start=sound.currentTime;
   a.frequency.setValueAtTime(hz,start);g.gain.setValueAtTime(amp,start);g.gain.exponentialRampToValueAtTime(.0001,start+d);a.connect(g);g.connect(sound.destination);a.start();a.stop(start+d);
  }catch{}
 }
 function press(){
  try{if(!sound&&window.AudioContext)sound=new window.AudioContext();if(sound?.state==='suspended')sound.resume().catch(()=>{});}catch{}
  if(run.mode==='won'){if(index===2)select(key);else select(key,index+1,false);return;}
  const before=run.mode;run.press();if(before!==run.mode)beep(run.mode==='fall'?150:485);display();
 }
 function release(cancel=false){const before=run.mode;run.release(cancel);if(before!==run.mode)beep(run.mode==='fall'?160:620);display();}
 function reset(){keyDown=false;run.reset();followMode(true);resetView();display();}
 $('menu').onclick=()=>select(key,index);
 for(const k of keys)$('tab-'+k).addEventListener('click',()=>select(k));
 $('front').addEventListener('click',()=>{followMode(false);resetView();});$('back').addEventListener('click',()=>{followMode(false);setOrbit(Math.PI+.26,.22);});
 $('follow').addEventListener('click',()=>{followMode(!follow);if(follow&&!menu)followMarble();});
 $('restart').addEventListener('click',reset);
 go.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0)return;e.preventDefault();go.focus({preventScroll:true});go.setPointerCapture(e.pointerId);press();});
 go.addEventListener('pointerup',e=>{if(e.isPrimary)release();});go.addEventListener('pointercancel',()=>release(true));go.addEventListener('lostpointercapture',()=>release(true));
 go.addEventListener('click',e=>{if(e.detail===0&&(run.mode!=='gate'||run.gate.type==='tap'))press();});
 window.addEventListener('blur',()=>{keyDown=false;release(true);});
 window.addEventListener('keydown',e=>{
  if(menu)return;
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.code==='Space'&&(e.target===go||e.target===canvas||!e.target.closest?.('button,a'))){
   e.preventDefault();if(!keyDown){keyDown=true;press();}
  }else if(e.code==='KeyR'&&!e.repeat){e.preventDefault();reset();}
  else if(e.target===canvas&&e.key.startsWith('Arrow')){
   e.preventDefault();
   followMode(false);if(e.key==='ArrowLeft')azGoal+=.13;if(e.key==='ArrowRight')azGoal-=.13;
   if(e.key==='ArrowUp')elGoal=clamp(elGoal+.12,-.28,1.05);if(e.key==='ArrowDown')elGoal=clamp(elGoal-.12,-.28,1.05);
  }
 });
 window.addEventListener('keyup',e=>{if(e.code==='Space'&&keyDown){keyDown=false;e.preventDefault();release();}});
 canvas.addEventListener('pointerdown',e=>{if(e.button!==0||heldId!==null)return;heldId=e.pointerId;rx=e.clientX;ry=e.clientY;canvas.setPointerCapture(heldId);});
 canvas.addEventListener('pointermove',e=>{
  if(e.pointerId!==heldId)return;
  followMode(false);azGoal-=(e.clientX-rx)*.012;elGoal=clamp(elGoal+(e.clientY-ry)*.011,-.29,1.05);rx=e.clientX;ry=e.clientY;
 });
 const drop=e=>{if(e.pointerId===heldId)heldId=null;};
 canvas.addEventListener('pointerup',drop);canvas.addEventListener('pointercancel',drop);canvas.addEventListener('lostpointercapture',drop);
 canvas.addEventListener('wheel',e=>{e.preventDefault();followMode(false);zoomGoal=clamp(zoomGoal*Math.exp(e.deltaY*.001),.68,1.60);},{passive:false});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();contextLost=true;unavailable();});
 canvas.addEventListener('webglcontextrestored',()=>{contextLost=false;canvas.hidden=false;$('view').hidden=false;$('gesture').hidden=false;$('error').hidden=true;$('hud').hidden=false;resize();});
 document.addEventListener('visibilitychange',()=>{prev=0;if(document.hidden){keyDown=false;release(true);}});
 function paint(){display();cameraView();active.update(run,sec);active.cue.quaternion.copy(camera.quaternion);renderer.render(scene,camera);}
 function step(now){
  requestAnimationFrame(step);
  if(contextLost||document.hidden)return;
  const dt=prev?clamp((now-prev)/1000,0,.20):0;
  if(prev&&dt<.014)return;prev=now;sec+=dt;
  if(dt>.032)slow++;else slow=Math.max(0,slow-2);
  if(slow>40&&levelDpr>1){levelDpr=Math.max(1,levelDpr-.25);renderer.setPixelRatio(levelDpr);resize();slow=0;}
  const cuts=Math.max(1,Math.ceil(dt/.035));for(let i=0;i<cuts;i++)run.tick(dt/cuts);
  if(follow&&!menu)followMarble();
  const damp=1-Math.exp(-Math.min(dt,.09)*(heldId===null?(follow?4.4:9):18));
  az+=(azGoal-az)*damp;el+=(elGoal-el)*damp;zoom+=(zoomGoal-zoom)*damp;
  if(lastMode!==run.mode){
   lastMode=run.mode;if(run.mode==='won'){if(!run.usedCheckpoint&&(!best||run.elapsed<best)){best=run.elapsed;try{localStorage.setItem(record,String(best));}catch{}}
    beep(932,.3);setTimeout(()=>beep(1245,.43),150);
   }else if(run.mode==='gate')beep(360,.09,.022);
  }
  paint();
 }
 resize();select('tree');host.dataset.renderer='webgl';requestAnimationFrame(step);
}
