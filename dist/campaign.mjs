import {mapDistance,trackingPoint,spine,width,bearing} from './terrain.mjs';
import {horizon} from './horizon.mjs';
import * as T from './vendor/three.module.min.js';
import {campaigns,STEP,BASE} from './campaign-data.mjs';
import {buildBiome} from './campaign-scene.mjs';
import {Machine as Run} from './drive.mjs';
import {clamp} from './trail.mjs';
import {createStore,isFreeLevel} from './store.mjs';
import {loadSettings,saveSettings,haptic} from './settings.mjs';
const $=id=>document.getElementById(id), canvas=$('field'), hud=$('hud');
const keys=Object.keys(campaigns);
const store=createStore();
const settings=loadSettings();
window.wilder={store,settings};
let renderer;
try{renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});boot();}
catch(e){console.error(e);$('glass').insertAdjacentHTML('beforeend','<p role="alert" style="padding:14px">3D didn’t start in this browser. Try another browser with WebGL enabled.</p>');}
function boot(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(39,1,1,35000);
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMappingExposure=1.20;
 let dpr=Math.min(devicePixelRatio||1,1.4);renderer.setPixelRatio(dpr);
 const h=new T.HemisphereLight(0xffefd5,0x6a8ab2,2.0);scene.add(h);
 const sun=new T.DirectionalLight(0xffddaf,2.25);sun.position.set(-300,470,400);scene.add(sun);
 const rim=new T.DirectionalLight(0xb3f4fd,1.75);rim.position.set(360,460,-260);scene.add(rim);
 const aura=new T.Mesh(new T.TorusGeometry(84,.9,6,52),new T.MeshBasicMaterial({color:0xffdba0,transparent:true,opacity:.77,depthWrite:false}));aura.rotation.x=Math.PI/2;scene.add(aura);
 renderer.autoClear=false;const skies={},cache={},saved={},previous={};
 try{
  Object.assign(previous,JSON.parse(localStorage.getItem('smallwonders-campaign-1')||'{}'));
  Object.assign(saved,JSON.parse(localStorage.getItem('smallwonders-campaign-2')||'{}'));
 }catch{}
 let key='tree',index=0,biome=null,s=null,run=null,vis=null,t=0,prev=0,slow=0,ui='',lastMode='',paused=false;
 let yaw=.38,pitch=.14,zoom=1,yawTo=.38,pitchTo=.14,zoomTo=1,follow=true,look=new T.Vector3(0,332,0),goal=look.clone(),dist=1070,distTo=1070;
 // Player look offsets while playing; they ease back after the player lets go.
 let userYaw=0,userPitch=0,lookIdle=99;
 let drag=null,keyboard=false,sound,actionPointer=null,paywallNote='';
 const touches=new Map();
 const near=(a,b)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a));
 function audible(hz,len=.11){
  if(!sound||!settings.sound)return;
  try{const o=sound.createOscillator(),g=sound.createGain(),n=sound.currentTime;o.frequency.value=hz;g.gain.setValueAtTime(.035,n);g.gain.exponentialRampToValueAtTime(.0001,n+len);o.connect(g);g.connect(sound.destination);o.start(n);o.stop(n+len);}catch{}
 }
 function unlockSound(){try{if(!sound&&window.AudioContext)sound=new AudioContext();if(sound?.state==='suspended')sound.resume().catch(()=>{});}catch{}}
 function getSelected(){return campaigns[key].stages[index];}
 function setBiome(k,render=true){
  if(!campaigns[k])return;
  if(biome)scene.remove(biome.S);key=k;biome=cache[k]||=(buildBiome(k));scene.add(biome.S);
  document.body.dataset.biome=k;
  scene.fog=new T.Fog(k==='tree'?0x65897b:k==='peak'?0x998fa9:0x236685,3000,6000);
  h.color.setHex(k==='peak'?0xe9f5ff:k==='reef'?0xc5fff3:0xffedd1);h.groundColor.setHex(k==='reef'?0x587caf:0x748a9e);
  sun.color.setHex(k==='peak'?0xe4f4ff:k==='reef'?0xc8fff4:0xffd8a0);rim.color.setHex(k==='reef'?0xa3bdff:k==='peak'?0xbbc5fd:0xa4f8ca);
  aura.material.color.setHex(campaigns[k].accent);
  if(render)map();
 }
 const locked=j=>store.isLocked(j);
 function choose(j,announce=false){
  if(j<0||j>9)return;index=j;const d=getSelected(),cfg=campaigns[key];const y=(d.low+d.high)/2,[x,z]=spine(key,y);
  aura.position.set(x,y,z);aura.scale.setScalar(width(key,y)*1.16);
  $('viewtitle').textContent=cfg.name+' · level '+(index+1)+' highlighted';
  $('previewnum').textContent='Level '+String(index+1).padStart(2,'0')+' of 10'+(locked(j)?' · Full game':'');
  $('previewtitle').textContent=d.name;
  $('previewends').textContent=d.launch+' → '+d.arrival+' · '+d.gates.length+' mechanisms'+(d.shutters.some(Boolean)?' · '+d.shutters.filter(Boolean).length+' striped gates':'');
  for(const e of $('levels').querySelectorAll('button')){const chosen=Number(e.dataset.i)===index;e.classList.toggle('chosen',chosen);e.setAttribute('aria-pressed',String(chosen));}
  drawPaywall();
  if(announce)$('selection').scrollIntoView({block:'nearest',behavior:settings.reducedMotion?'auto':'smooth'});
 }
 // The paywall only exists in the native app builds; the browser is the full game.
 function drawPaywall(){
  const lock=locked(index),st=store.state;
  $('enter').hidden=lock;$('paywall').hidden=!lock;
  if(!lock){paywallNote='';return;}
  const others=keys.filter(k=>k!==key);
  $('paywallcopy').textContent=(paywallNote?paywallNote+' ':'')+'Levels 1–3 of every biome are free. One purchase unlocks all 30 levels, for good.';
  const buy=$('buy');
  buy.disabled=st.busy||!st.available||!st.price;
  buy.textContent=st.busy?'Contacting the store…':st.price?'Unlock full game · '+st.price:'Store unavailable';
  $('restore').disabled=st.busy;
  $('storemsg').textContent=st.pending?'Purchase pending. Levels unlock once the store confirms it.':st.message;
  const tries=$('tryother');tries.replaceChildren(...others.map(k=>{
   const b=document.createElement('button');b.type='button';b.className='ghost';
   b.textContent='Try '+campaigns[k].name;b.addEventListener('click',()=>{index=0;setBiome(k);});return b;
  }));
 }
 function fillMenu(){
  const cfg=campaigns[key];
  $('biomecopy').textContent=cfg.tag+'. Every level is a section of this same 3D world.';
  $('count').textContent=cfg.stages.filter(d=>saved[d.id]?.done).length+'/10 cleared';
  keys.forEach(k=>$('b-'+k).setAttribute('aria-selected',String(k===key)));
  const nodes=cfg.stages.map((d,i)=>{
   const li=document.createElement('li'),bt=document.createElement('button'),n=document.createElement('span'),label=document.createElement('span');
   bt.type='button';bt.dataset.i=String(i);n.className='number';n.textContent=String(i+1).padStart(2,'0');
   label.textContent=d.name;
   if(locked(i)){bt.classList.add('locked');const r=document.createElement('small');r.textContent='🔒 Full game';label.append(r);}
   else if(saved[d.id]?.done){const r=document.createElement('small');r.textContent=saved[d.id].best?('Cleared · '+saved[d.id].best.toFixed(1)+' s'):'Cleared';if(saved[d.id].stars)r.textContent='★'.repeat(saved[d.id].stars)+' · '+r.textContent;label.append(r);}
   else if(previous[d.id]?.done){const old=document.createElement('small');old.textContent='Original route cleared';label.append(old);}
   bt.append(n,label);bt.addEventListener('click',()=>choose(i,true));li.append(bt);return li;
  });$('levels').replaceChildren(...nodes);choose(index);
 }
 function setPaused(on){
  if(!run)on=false;
  if(on===paused)return;
  paused=on;$('pausepanel').hidden=!on;prev=0;
  if(on){releaseAll(true);$('resume').focus({preventScroll:true});}
  else canvas.focus({preventScroll:true});
 }
 function releaseAll(cancel){
  if(keyboard||actionPointer!==null){keyboard=false;actionPointer=null;release(cancel);}
 }
 function map(){
  setPaused(false);releaseAll(true);
  canvas.setAttribute('aria-label','Biome map. Drag to orbit, pinch or scroll to zoom.');run=null;s=null;vis=biome.activate(null);aura.visible=true;ui='';keyboard=false;actionPointer=null;
  document.body.classList.remove('play');$('menu').hidden=false;hud.hidden=true;$('mapbtn').hidden=true;
  $('head').textContent='Wilder Roll';$('mapmode').textContent='Whole biome';
  pitchTo=.18;zoomTo=1;yawTo=near(yaw,.41);follow=false;userYaw=userPitch=0;fit();fillMenu();$('glass').dataset.state='map';
 }
 function enter(j=index){
  if(locked(j)){index=j;map();choose(j,true);return;}
  setPaused(false);
  drag=null;index=j;s=getSelected();run=new Run(s);vis=biome.activate(s);aura.visible=false;ui='';lastMode='';keyboard=false;actionPointer=null;
  document.body.classList.add('play');$('menu').hidden=true;hud.hidden=false;$('mapbtn').hidden=false;
  $('head').textContent=s.name;$('mapmode').textContent=campaigns[key].name+' · level '+String(index+1).padStart(2,'0')+' / 10';
  $('viewtitle').textContent=s.launch+' → '+s.arrival;
  follow=true;userYaw=userPitch=0;pitchTo=.17;zoomTo=1;yawTo=near(yaw,bearing(key,s.start));fit();drawUI();
  canvas.setAttribute('aria-label','Marble machine. Press Space, click or tap to play. Arrow keys or two fingers look around.');canvas.focus({preventScroll:true});
 }
 function fit(){
  if(s){goal.set(0,s.low+STEP*.43,0);distTo=Math.max(338,216/camera.aspect);}
  else{goal.set(0,BASE+STEP*4.72,0);distTo=mapDistance(key,camera.aspect);}
 }
 function resize(){const {width,height}=canvas.getBoundingClientRect();if(width<2||height<2)return;renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();fit();}
 new ResizeObserver(resize).observe(canvas);
 function drawUI(){
  if(!run)return;
  const state=run.mode,n=s.gates.length,idx=run.segment;
  $('runclock').textContent=(settings.timer?run.elapsed.toFixed(1)+' s · ★★★ '+run.target+' s':'')+(saved[s.id]?.best?(settings.timer?' · ':'')+'Best '+saved[s.id].best.toFixed(1)+' s':'');
  $('glass').dataset.state=state;$('glass').dataset.part=String(idx+1);$('glass').dataset.level=s.id;
  const token=[state,idx,run.usedCheckpoint].join('|');if(token===ui)return;ui=token;
  const keycap=matchMedia('(pointer: coarse)').matches?'Tap':'Space';
  const next=index<9&&!locked(index+1)?'Next level':index===9?'Map':'Map';
  const summary={
   ready:s.launch+' · '+keycap,
   travel:s.name,gate:s.name,fall:'Marble lost',
   lost:(run.checkpoint?'Checkpoint':'Retry')+' · '+keycap,
   won:'★'.repeat(run.stars)+'☆'.repeat(3-run.stars)+' · '+next+' · '+keycap
  };
  $('runlabels').textContent=summary[state];
  $('dots').replaceChildren(...Array.from({length:n},(_,j)=>{const b=document.createElement('b');if(j<idx||state==='won')b.className='done';if(j===idx&&state==='gate')b.className='live';return b;}));
 }
 function press(){
  if(!run||paused)return;
  if(run.mode==='won'){
   if(index===9)map();
   else if(locked(index+1)){paywallNote='You finished the free part of '+campaigns[key].name+'.';index++;map();choose(index,true);}
   else enter(index+1);
   return;
  }
  unlockSound();const before=run.mode;run.press();if(before!==run.mode)audible(run.mode==='fall'?160:545);drawUI();
 }
 function release(cancel=false){if(!run)return;const before=run.mode;run.release(cancel);if(before!==run.mode)audible(run.mode==='fall'?145:655);drawUI();}
 for(const k of keys)$('b-'+k).addEventListener('click',()=>{index=0;setBiome(k);});
 $('enter').addEventListener('click',()=>enter());$('mapbtn').addEventListener('click',()=>{map();$('enter').focus({preventScroll:true});});
 $('pausebtn').addEventListener('click',()=>setPaused(true));
 $('resume').addEventListener('click',()=>setPaused(false));
 $('restartbtn').addEventListener('click',()=>enter(index));
 $('pauserestart').addEventListener('click',()=>enter(index));
 $('pausemap').addEventListener('click',()=>map());
 $('buy').addEventListener('click',()=>store.purchase());
 $('restore').addEventListener('click',()=>store.restore());
 // ---------- settings ----------
 const toggles={sound:'set-sound',haptics:'set-haptics',reducedMotion:'set-motion',timer:'set-timer'};
 function drawSettings(){
  for(const [k,id] of Object.entries(toggles)){const b=$(id);b.setAttribute('aria-checked',String(!!settings[k]));b.querySelector('b').textContent=settings[k]?'On':'Off';}
  $('set-restore').hidden=!store.isNative;$('setmsg').textContent=store.isNative?store.state.message:'';
  document.body.classList.toggle('calm',!!settings.reducedMotion);
 }
 for(const [k,id] of Object.entries(toggles))$(id).addEventListener('click',()=>{settings[k]=!settings[k];saveSettings(settings);drawSettings();drawUI();if(k==='haptics'&&settings.haptics)haptic(settings,'light');});
 $('setbtn').addEventListener('click',()=>{$('settings').hidden=false;drawSettings();$('setclose').focus();});
 $('pausesettings').addEventListener('click',()=>{$('settings').hidden=false;drawSettings();$('setclose').focus();});
 $('setclose').addEventListener('click',()=>{$('settings').hidden=true;});
 $('set-restore').addEventListener('click',()=>store.restore());
 store.subscribe(()=>{if(!run)fillMenu();drawSettings();});
 store.init();
 // Read-only hooks for automated browser playtests (inputs still go through real key events).
 window.wilder.debug={get run(){return run;},get level(){return s?.id||null;},get paused(){return paused;},get saved(){return JSON.parse(JSON.stringify(saved));}};
 drawSettings();
 // ---------- input ----------
 // One finger / Space / left click = the machine. Looking around never uses
 // the action: drag on the map, two fingers or right-drag while playing,
 // or the arrow keys.
 const surface=document.body;
 const isUI=e=>e.target.closest?.('button,a,[role=dialog],.sheet');
 function startAction(id){actionPointer=id;canvas.focus({preventScroll:true});press();}
 surface.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch'){
   touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if(!run||paused){
    if(e.target!==canvas)return;
    e.preventDefault();canvas.setPointerCapture?.(e.pointerId);
    drag=touches.size===1?{id:e.pointerId,x:e.clientX,y:e.clientY}:null;
    if(touches.size===2)pinchStart();
    return;
   }
   if(isUI(e))return;
   e.preventDefault();
   if(touches.size===1&&actionPointer===null&&!keyboard){surface.setPointerCapture?.(e.pointerId);startAction(e.pointerId);}
   else if(touches.size===2){
    // A second finger means "look around": cancel the hold without acting.
    if(actionPointer!==null){actionPointer=null;release(true);}
    pinchStart();
   }
   return;
  }
  if(e.target!==canvas)return;
  if(run&&!paused&&e.button===0&&!e.shiftKey&&actionPointer===null&&!keyboard){e.preventDefault();canvas.setPointerCapture(e.pointerId);startAction(e.pointerId);return;}
  if(drag)return;
  if(!run||e.button===2||e.shiftKey){drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);}
 });
 let pinch=null;
 function pinchStart(){const [a,b]=[...touches.values()];if(!a||!b)return;pinch={d:Math.hypot(a.x-b.x,a.y-b.y),x:(a.x+b.x)/2,y:(a.y+b.y)/2};drag=null;}
 function orbitBy(dx,dy){
  if(run){userYaw=clamp(userYaw-dx*.0085,-1.4,1.4);userPitch=clamp(userPitch+dy*.006,-.12,.35);lookIdle=0;}
  else{follow=false;yawTo-=dx*.0106;pitchTo=clamp(pitchTo+dy*.009,.04,.58);}
 }
 surface.addEventListener('pointermove',e=>{
  if(e.pointerType==='touch'&&touches.has(e.pointerId)){
   touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if(touches.size>=2&&pinch){
    const [a,b]=[...touches.values()],d=Math.hypot(a.x-b.x,a.y-b.y),x=(a.x+b.x)/2,y=(a.y+b.y)/2;
    orbitBy(x-pinch.x,y-pinch.y);
    if(!run&&pinch.d>0)zoomTo=clamp(zoomTo*pinch.d/Math.max(1,d),.72,1.55);
    pinch={d,x,y};return;
   }
  }
  if(drag?.id!==e.pointerId)return;
  orbitBy(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;
 });
 function pointerEnd(e,cancel){
  touches.delete(e.pointerId);if(touches.size<2)pinch=null;
  if(drag?.id===e.pointerId)drag=null;
  if(e.pointerId===actionPointer){actionPointer=null;release(cancel);}
 }
 surface.addEventListener('pointerup',e=>pointerEnd(e,false));
 for(const name of ['pointercancel','lostpointercapture'])surface.addEventListener(name,e=>pointerEnd(e,true));
 canvas.addEventListener('contextmenu',e=>e.preventDefault());
 window.addEventListener('blur',()=>{releaseAll(true);touches.clear();});
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(!$('settings').hidden){if(e.key==='Escape')$('settings').hidden=true;return;}
  if(e.code==='Space'&&run){
   if(paused||e.target.closest?.('button'))return;
   e.preventDefault();if(!e.repeat&&!keyboard&&actionPointer===null){keyboard=true;press();}
  }
  else if((e.key==='Escape'||e.key==='p'||e.key==='P')&&run){e.preventDefault();setPaused(!paused);}
  else if((e.key==='r'||e.key==='R')&&run){enter(index);}
  else if(e.key.startsWith('Arrow')&&(run?!paused:e.target===canvas)){e.preventDefault();
   const dx=e.key==='ArrowLeft'?-14:e.key==='ArrowRight'?14:0,dy=e.key==='ArrowUp'?12:e.key==='ArrowDown'?-12:0;
   orbitBy(-dx,dy);
  }
 });
 window.addEventListener('keyup',e=>{if(e.code==='Space'&&keyboard){e.preventDefault();keyboard=false;release();}});
 canvas.addEventListener('wheel',e=>{if(run)return;e.preventDefault();zoomTo=clamp(zoomTo*Math.exp(e.deltaY*.001),.72,1.55);},{passive:false});
 document.addEventListener('visibilitychange',()=>{
  prev=0;
  if(document.hidden){releaseAll(true);touches.clear();if(run&&['travel','gate','fall'].includes(run.mode))setPaused(true);}
  else store.refresh();
 });
 function frame(now){
  requestAnimationFrame(frame);if(document.hidden)return;
  const dt=prev?clamp((now-prev)/1000,0,.18):0;if(prev&&dt<.014)return;prev=now;t+=dt;
  if(dt>.034)slow++;else slow=Math.max(0,slow-2);
  if(slow>35&&dpr>1){dpr=Math.max(1,dpr-.2);renderer.setPixelRatio(dpr);resize();slow=0;}
  if(!run&&!drag&&!pinch&&!settings.reducedMotion)yawTo+=dt*.075;
  if(run&&!paused){
   const steps=Math.max(1,Math.ceil(dt/.03));for(let i=0;i<steps;i++)run.tick(dt/steps);
   lookIdle+=dt;
   if(lookIdle>2.5){const k=Math.exp(-dt*1.6);userYaw*=k;userPitch*=k;}
   if(follow){const pos=run.mode==='ready'?s.start:run.pos;const [cx,cz]=trackingPoint(key,pos);
    yawTo=near(yaw,bearing(key,pos)+.08+userYaw);pitchTo=.17+userPitch;
    goal.set(cx,s.low+STEP*.43+(pos[1]-s.low-STEP*.5)*.74,cz);}
   if(lastMode!==run.mode){
    lastMode=run.mode;if(run.mode==='won'){
     const r=saved[s.id]||={};r.done=true;r.stars=Math.max(r.stars||0,run.stars);if(!run.usedCheckpoint&&(!r.best||run.elapsed<r.best))r.best=run.elapsed;
     try{localStorage.setItem('smallwonders-campaign-2',JSON.stringify(saved));}catch{}
     audible(870,.24);setTimeout(()=>audible(1125,.27),145);haptic(settings,'success');
    }else if(run.mode==='gate')audible(408,.10);
    else if(run.mode==='fall')haptic(settings,'warning');
   }
   drawUI();
  }
  const f=1-Math.exp(-Math.min(dt,.13)*(settings.reducedMotion?3.2:5.4));look.lerp(goal,s&&key!=='tree'&&dist<550?1-Math.exp(-dt*(settings.reducedMotion?8:16)):f);dist+=(distTo-dist)*f;
  yaw+=(yawTo-yaw)*f;pitch+=(pitchTo-pitch)*f;zoom+=(zoomTo-zoom)*f;
  let r=dist*zoom;camera.position.set(look.x+Math.sin(yaw)*Math.cos(pitch)*r,look.y+Math.sin(pitch)*r,look.z+Math.cos(yaw)*Math.cos(pitch)*r);
  scene.fog.near=r+360;scene.fog.far=r+2350;
  camera.lookAt(look);biome.update(s,run,vis,t,camera);(skies[key]??=horizon(key))(renderer,camera,t,look.y/(STEP*10));renderer.render(scene,camera);
 }
 setBiome('tree');resize();dist=distTo;look.copy(goal);$('glass').dataset.renderer='webgl';requestAnimationFrame(frame);
}
