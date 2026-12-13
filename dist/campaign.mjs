import * as T from './vendor/three.module.min.js';
import {campaigns,STEP,BASE} from './campaign-data.mjs';
import {buildBiome} from './campaign-scene.mjs';
import {Run,clamp} from './trail.mjs';
const $=id=>document.getElementById(id), canvas=$('field'), go=$('go'), hud=$('hud');
const keys=Object.keys(campaigns);
let renderer;
try{renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});boot();}
catch(e){console.error(e);$('glass').insertAdjacentHTML('beforeend','<p role="alert" style="padding:14px">3D didn’t start in this browser. Try another browser with WebGL enabled.</p>');}
function boot(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(39,1,1,2600);
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMappingExposure=1.20;
 let dpr=Math.min(devicePixelRatio||1,1.4);renderer.setPixelRatio(dpr);
 const h=new T.HemisphereLight(0xffefd5,0x6a8ab2,2.0);scene.add(h);
 const sun=new T.DirectionalLight(0xffddaf,2.25);sun.position.set(-300,470,400);scene.add(sun);
 const rim=new T.DirectionalLight(0xb3f4fd,1.75);rim.position.set(360,460,-260);scene.add(rim);
 const aura=new T.Mesh(new T.TorusGeometry(84,.9,6,52),new T.MeshBasicMaterial({color:0xffdba0,transparent:true,opacity:.77,depthWrite:false}));aura.rotation.x=Math.PI/2;scene.add(aura);
 const cache={},saved={};try{Object.assign(saved,JSON.parse(localStorage.getItem('smallwonders-campaign-1')||'{}'));}catch{}
 let key='tree',index=0,biome=null,s=null,run=null,vis=null,t=0,prev=0,slow=0,ui='',lastMode='';
 let yaw=.38,pitch=.14,zoom=1,yawTo=.38,pitchTo=.14,zoomTo=1,follow=true,look=new T.Vector3(0,332,0),goal=look.clone(),dist=1070,distTo=1070;
 let drag=null,keyboard=false,sound,pointer=null;
 const near=(a,b)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a));
 function audible(hz,len=.11){
  if(!sound)return;
  try{const o=sound.createOscillator(),g=sound.createGain(),n=sound.currentTime;o.frequency.value=hz;g.gain.setValueAtTime(.035,n);g.gain.exponentialRampToValueAtTime(.0001,n+len);o.connect(g);g.connect(sound.destination);o.start(n);o.stop(n+len);}catch{}
 }
 function unlockSound(){try{if(!sound&&window.AudioContext)sound=new AudioContext();if(sound?.state==='suspended')sound.resume().catch(()=>{});}catch{}}
 function setFollow(x){follow=x;$('follow').setAttribute('aria-pressed',String(x));}
 function getSelected(){return campaigns[key].stages[index];}
 function setBiome(k,render=true){
  if(!campaigns[k])return;
  if(biome)scene.remove(biome.S);key=k;biome=cache[k]||=(buildBiome(k));scene.add(biome.S);
  document.body.dataset.biome=k;
  h.color.setHex(k==='peak'?0xe9f5ff:k==='reef'?0xc5fff3:0xffedd1);h.groundColor.setHex(k==='reef'?0x587caf:0x748a9e);
  sun.color.setHex(k==='peak'?0xe4f4ff:k==='reef'?0xc8fff4:0xffd8a0);rim.color.setHex(k==='reef'?0xa3bdff:k==='peak'?0xbbc5fd:0xa4f8ca);
  aura.material.color.setHex(campaigns[k].accent);
  if(render)map();
 }
 function choose(j,announce=false){
  if(j<0||j>9)return;index=j;const d=getSelected(),cfg=campaigns[key];aura.position.y=(d.low+d.high)/2;
  $('viewtitle').textContent=cfg.name+' · level '+(index+1)+' highlighted';
  $('previewnum').textContent='Level '+String(index+1).padStart(2,'0')+' of 10';
  $('previewtitle').textContent=d.name;$('previewdesc').textContent=d.intro;
  $('previewends').textContent=d.launch+' → '+d.arrival+' · '+d.gates.length+' mechanisms';
  for(const e of $('levels').querySelectorAll('button')){const chosen=Number(e.dataset.i)===index;e.classList.toggle('chosen',chosen);e.setAttribute('aria-pressed',String(chosen));}
  if(announce)$('previewtitle').scrollIntoView({block:'nearest',behavior:'smooth'});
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
   if(saved[d.id]?.done){const r=document.createElement('small');r.textContent=saved[d.id].best?('Cleared · '+saved[d.id].best.toFixed(1)+' s'):'Cleared';label.append(r);}
   bt.append(n,label);bt.addEventListener('click',()=>choose(i,false));li.append(bt);return li;
  });$('levels').replaceChildren(...nodes);choose(index);
 }
 function map(){
  run=null;s=null;vis=biome.activate(null);aura.visible=true;ui='';keyboard=false;pointer=null;
  document.body.classList.remove('play');$('menu').hidden=false;hud.hidden=true;$('mapbtn').hidden=true;$('front').hidden=true;$('follow').hidden=true;
  $('head').textContent='Small Wonders';$('mapmode').textContent='Whole biome';
  pitchTo=.10;zoomTo=1;yawTo=near(yaw,.41);setFollow(false);fit();fillMenu();$('glass').dataset.state='map';
 }
 function enter(j=index){
  index=j;s=getSelected();run=new Run(s);vis=biome.activate(s);aura.visible=false;ui='';lastMode='';keyboard=false;pointer=null;
  document.body.classList.add('play');$('menu').hidden=true;hud.hidden=false;$('mapbtn').hidden=false;$('front').hidden=false;$('follow').hidden=false;
  $('head').textContent=s.name;$('mapmode').textContent=campaigns[key].name+' · level '+String(index+1).padStart(2,'0')+' / 10';
  $('viewtitle').textContent=s.launch+' → '+s.arrival;
  setFollow(true);pitchTo=.17;zoomTo=1;yawTo=near(yaw,Math.atan2(s.start[0],s.start[2])*.95);fit();drawUI();
  go.focus({preventScroll:true});
 }
 function fit(){
  if(s){goal.set(0,s.low+STEP*.49,0);distTo=Math.max(205,167/camera.aspect);}
  else{goal.set(0,BASE+STEP*4.97,0);distTo=Math.max(1065,337/camera.aspect);}
 }
 function resize(){const {width,height}=canvas.getBoundingClientRect();if(width<2||height<2)return;renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();fit();}
 new ResizeObserver(resize).observe(canvas);
 function drawUI(){
  if(!run)return;
  const state=run.mode,n=s.gates.length,gate=run.gate,idx=run.segment;
  $('runclock').textContent=run.elapsed.toFixed(1)+' s'+(saved[s.id]?.best?' · Best '+saved[s.id].best.toFixed(1)+' s':'');
  $('glass').dataset.state=state;$('glass').dataset.part=String(idx+1);$('glass').dataset.level=s.id;
  const token=[state,idx,run.window,run.held,run.reason,run.usedCheckpoint].join('|');if(token===ui)return;ui=token;
  let label='Launch marble',prompt=s.intro,summary='START · '+s.launch;
  if(state==='travel'){label='Rolling';summary='SECTION '+(idx+1)+' / '+(n+1);prompt=idx===n?'Follow the marble to the finish.':idx===3&&s.checkpoint?s.checkpoint:'Watch the marble roll to the next mechanism.';}
  if(state==='gate'){label=run.held?'Release in the light':gate.label;summary='MECHANISM '+(idx+1)+' / '+n;prompt=gate.tip;}
  if(state==='fall'||state==='lost'){label=state==='fall'?'Falling':run.checkpoint?'Retry from checkpoint':'Try again';summary='MARBLE LOST';prompt=run.reason;}
  if(state==='won'){label='Play again';summary='FINISH · '+s.arrival;prompt='Level cleared.'+(run.usedCheckpoint?' Clear without a checkpoint to set a best time.':'');}
  go.textContent=label;go.classList.toggle('lit',run.window);go.setAttribute('aria-disabled',String(state==='travel'||state==='fall'));
  $('prompt').textContent=prompt;$('runlabels').textContent=summary;
  $('next').hidden=state!=='won'||index===9;
  $('dots').replaceChildren(...Array.from({length:n},(_,j)=>{const b=document.createElement('b');if(j<idx||state==='won')b.className='done';if(j===idx&&state==='gate')b.className='live';return b;}));
 }
 function press(){
  if(!run)return;unlockSound();const before=run.mode;run.press();if(before!==run.mode)audible(run.mode==='fall'?160:545);drawUI();
 }
 function release(cancel=false){if(!run)return;const before=run.mode;run.release(cancel);if(before!==run.mode)audible(run.mode==='fall'?145:655);drawUI();}
 for(const k of keys)$('b-'+k).addEventListener('click',()=>{index=0;setBiome(k);});
 $('enter').addEventListener('click',()=>enter());$('mapbtn').addEventListener('click',()=>{map();$('enter').focus({preventScroll:true});});
 $('next').addEventListener('click',()=>enter(index+1));$('reset').addEventListener('click',()=>enter(index));
 $('front').addEventListener('click',()=>{if(s){setFollow(false);yawTo=near(yaw,Math.atan2(s.start[0],s.start[2]));pitchTo=.17;zoomTo=1;}});
 $('follow').addEventListener('click',()=>{setFollow(!follow);if(follow){pitchTo=.17;zoomTo=1;}});
 go.addEventListener('pointerdown',e=>{if(e.button!==0||!e.isPrimary)return;e.preventDefault();pointer=e.pointerId;go.focus({preventScroll:true});go.setPointerCapture(e.pointerId);press();});
 go.addEventListener('pointerup',e=>{if(e.pointerId===pointer){pointer=null;release();}});
 for(const name of ['pointercancel','lostpointercapture'])go.addEventListener(name,e=>{if(e.pointerId===pointer){pointer=null;release(true);}});
 go.addEventListener('click',e=>{if(e.detail===0&&run&&!(run.mode==='gate'&&run.gate.type==='hold'))press();});
 window.addEventListener('blur',()=>{keyboard=false;release(true);});
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.code==='Space'&&run&&(e.target===go||e.target===canvas||!e.target.closest?.('button,a'))){
   e.preventDefault();if(!keyboard){keyboard=true;press();}
  }else if(e.code==='KeyR'&&run&&!e.repeat){enter(index);}
  else if(e.key==='Escape'&&run){map();}
  else if(e.target===canvas&&e.key.startsWith('Arrow')){e.preventDefault();setFollow(false);
   if(e.key==='ArrowLeft')yawTo+=.13;if(e.key==='ArrowRight')yawTo-=.13;
   if(e.key==='ArrowUp')pitchTo=clamp(pitchTo+.1,-.35,.72);if(e.key==='ArrowDown')pitchTo=clamp(pitchTo-.1,-.35,.72);
  }
 });
 window.addEventListener('keyup',e=>{if(e.code==='Space'&&keyboard){e.preventDefault();keyboard=false;release();}});
 canvas.addEventListener('pointerdown',e=>{if(e.button!==0||drag)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);});
 canvas.addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;setFollow(false);yawTo-=(e.clientX-drag.x)*.0106;pitchTo=clamp(pitchTo+(e.clientY-drag.y)*.009,-.35,.74);drag.x=e.clientX;drag.y=e.clientY;});
 for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,e=>{if(drag?.id===e.pointerId)drag=null;});
 canvas.addEventListener('wheel',e=>{e.preventDefault();setFollow(false);zoomTo=clamp(zoomTo*Math.exp(e.deltaY*.001),.72,1.55);},{passive:false});
 document.addEventListener('visibilitychange',()=>{prev=0;if(document.hidden){keyboard=false;release(true);}});
 function frame(now){
  requestAnimationFrame(frame);if(document.hidden)return;
  const dt=prev?clamp((now-prev)/1000,0,.18):0;if(prev&&dt<.014)return;prev=now;t+=dt;
  if(dt>.034)slow++;else slow=Math.max(0,slow-2);
  if(slow>35&&dpr>1){dpr=Math.max(1,dpr-.2);renderer.setPixelRatio(dpr);resize();slow=0;}
  if(run){
   const steps=Math.max(1,Math.ceil(dt/.03));for(let i=0;i<steps;i++)run.tick(dt/steps);
   if(follow){const pos=run.mode==='ready'?s.start:run.pos;yawTo=near(yaw,Math.atan2(pos[0],pos[2])+.12);goal.y=s.low+STEP*.49;}
   if(lastMode!==run.mode){
    lastMode=run.mode;if(run.mode==='won'){
     const r=saved[s.id]||={};r.done=true;if(!run.usedCheckpoint&&(!r.best||run.elapsed<r.best))r.best=run.elapsed;
     try{localStorage.setItem('smallwonders-campaign-1',JSON.stringify(saved));}catch{}
     audible(870,.24);setTimeout(()=>audible(1125,.27),145);
    }else if(run.mode==='gate')audible(408,.10);
   }
   drawUI();
  }
  const f=1-Math.exp(-Math.min(dt,.13)*5.4);look.lerp(goal,f);dist+=(distTo-dist)*f;
  yaw+=(yawTo-yaw)*f;pitch+=(pitchTo-pitch)*f;zoom+=(zoomTo-zoom)*f;
  let r=dist*zoom;camera.position.set(look.x+Math.sin(yaw)*Math.cos(pitch)*r,look.y+Math.sin(pitch)*r,look.z+Math.cos(yaw)*Math.cos(pitch)*r);
  camera.lookAt(look);biome.update(s,run,vis,t,camera);renderer.render(scene,camera);
 }
 setBiome('tree');resize();dist=distTo;look.copy(goal);$('glass').dataset.renderer='webgl';requestAnimationFrame(frame);
}
