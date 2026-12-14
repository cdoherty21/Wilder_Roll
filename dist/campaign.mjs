import {sectionDepth,cradleView} from './passage.mjs';
import {works} from './kinetics.mjs';
import {lightScore} from './light.mjs';
import {frameDistance} from './framing.mjs';
import {inventions} from './inventions.mjs';
import {mapDistance,trackingPoint,spine,width,bearing} from './terrain.mjs';
import {horizon} from './horizon.mjs';
import * as T from './vendor/three.module.min.js';
import {campaigns,STEP,BASE} from './campaign-data.mjs';
import {buildBiome} from './campaign-scene.mjs';
import {Machine as Run} from './drive.mjs';
import {clamp} from './trail.mjs';
import {createStore,isFreeLevel} from './store.mjs';
import {loadSettings,saveSettings,haptic} from './settings.mjs';
import {loadCosmetics,saveCosmetics,awardCosmetic,COSMETICS} from './showcase.mjs';
import {clueFacing} from './showcase-scene.mjs';
import {play as playSound,MATERIAL} from './sound.mjs';
import {climbStatus,Climb,loadClimbRecords,recordClimb,Recorder,loadReplays,storeReplay,createCinematic,STEP as SIM} from './climb.mjs';
import {buildFinale} from './finale.mjs';
const $=id=>document.getElementById(id), canvas=$('field'), hud=$('hud');
const keys=Object.keys(campaigns);
const store=createStore();
const settings=loadSettings();
const cosmetics=loadCosmetics();
window.wilder={store,settings,cosmetics};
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
 // Modes beyond a single level: a Full Biome Run (climb), Watch the Climb (cine), and a scripted
 // camera "shot" (the cinematic intro or a signature finale) that any input skips.
 let climb=null,cine=null,rec=null,shot=null,acc=0,climbResult=null,pendingOffer=false;
 const replays=loadReplays(),climbRecords=loadClimbRecords(),finales={};
 const fmt=x=>{const m=Math.floor(x/60),r=x-m*60;return m?m+':'+r.toFixed(1).padStart(4,'0'):r.toFixed(1)+' s';};
 const touches=new Map();
 const near=(a,b)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a));
 function audible(hz,len=.11){
  if(!sound||!settings.sound)return;
  try{const o=sound.createOscillator(),g=sound.createGain(),n=sound.currentTime;o.frequency.value=hz;g.gain.setValueAtTime(.035,n);g.gain.exponentialRampToValueAtTime(.0001,n+len);o.connect(g);g.connect(sound.destination);o.start(n);o.stop(n+len);}catch{}
 }
 function sfx(kind,event,opt){if(!sound||!settings.sound)return;try{playSound(sound,MATERIAL[kind]||MATERIAL[key],event,opt);}catch{}}
 function unlockSound(){try{if(!sound&&window.AudioContext)sound=new AudioContext();if(sound?.state==='suspended')sound.resume().catch(()=>{});}catch{}}
 // ---------- marble finishes (cosmetic, local only) ----------
 const finishes={heartwood:(()=>{
  const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d');
  const g=x.createLinearGradient(0,0,256,0);g.addColorStop(0,'#6b3518');g.addColorStop(.5,'#a65d2e');g.addColorStop(1,'#6b3518');x.fillStyle=g;x.fillRect(0,0,256,128);
  for(let i=0;i<22;i++){x.strokeStyle=i%3?'#4a220e88':'#e0a15e99';x.lineWidth=i%3?2:3;x.beginPath();for(let k=0;k<=256;k+=8)x.lineTo(k,i*6+4*Math.sin(k*.05+i));x.stroke();}
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  return new T.MeshStandardMaterial({map:tex,roughness:.38,metalness:.08,emissive:0x3a1a08,emissiveIntensity:.35});
 })()};
 const classic=new WeakMap();
 function dressMarble(v){if(!v?.marble)return;if(!classic.has(v.marble))classic.set(v.marble,v.marble.material);v.marble.material=finishes[cosmetics.equipped]||classic.get(v.marble);}
 let toastTimer=0;
 function toast(text,ms=4200){const e=$('toast');e.textContent=text;e.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>e.hidden=true,ms);}
 // ---------- showcase HUD ----------
 let missShown=0,missUntil=0,lastShowState='';
 function showHint(){
  const c=run?.showActive&&!cine?run.show:null,e=$('showhint');
  if(cine){e.textContent='';e.className='';return;}
  if(run&&c&&c.retries>missShown){missShown=c.retries;missUntil=t+3.2;haptic(settings,'warning');sfx(c.type,'miss');}
  const reason=run&&(run.mode==='fall'||run.mode==='lost')?run.reason:'';
  const hint=reason||(c?.type==='chain'&&c.state==='aim'?'Hold to aim the fern. Release when the dotted arc reaches your target.':
   c?.type==='chain'&&c.state==='loaded'?'Tap to tip the basket, or wait for the bridge to settle.':'');
  if(e.textContent!==hint)e.textContent=hint;
  e.className=reason?'miss':'';
  if(c&&lastShowState!==c.state){
   lastShowState=c.state;
   if(['basket','landed','hollow','moving','flying'].includes(c.state)){
    haptic(settings,'light');
    if(works[c.type])sfx(key,'engage',{step:c.step});else sfx(key,'tick');
   }
  }
 }
 // ---------- secret route ----------
 function drawRoute(){
  const chip=$('routechip'),can=!cine&&s?.id==='tree-3'&&cosmetics.secretSeen&&run&&run.mode!=='won'&&(!run.show||run.show.canChooseRoute());
  chip.hidden=!can;if(!can)return;
  const hollow=run.route==='hollow';chip.setAttribute('aria-pressed',String(hollow));
  chip.textContent=hollow?'Route: Hollow ✓ (H)':'Route: Basket · try Hollow (H)';
 }
 function toggleRoute(){
  if(!run||$('routechip').hidden)return;
  run.setRoute(run.route==='hollow'?'main':'hollow');rec?.input(run.route==='hollow'?'H':'h');drawRoute();audible(run.route==='hollow'?520:420,.08);
 }
 function getSelected(){return campaigns[key].stages[index];}
 const stagesOf=()=>campaigns[key].stages;
 const status=()=>climbStatus(stagesOf(),saved,i=>!locked(i));
 // ---------- scripted camera shots ----------
 function finaleFor(k){return finales[k]||=buildFinale(k,campaigns[k].stages.at(-1).end,biome.S);}
 function startFinale(){
  const f=finaleFor(key);f.start({reducedMotion:settings.reducedMotion});
  shot={kind:'finale',f,tick:dt=>f.tick(dt,ev=>{
   if(ev==='catch'){sfx('tree','finish');haptic(settings,'success');}
   else if(ev==='clink'||ev==='reveal')sfx('peak',ev==='clink'?'catch':'finish');
   else if(ev.startsWith('click'))sfx('reef','tick');
   else if(ev==='surface'){sfx('reef','surface');haptic(settings,'light');}
  }),stop:()=>f.stop()};
  $('skipbtn').hidden=false;
 }
 function endShot(sync=true){
  if(!shot)return;shot.stop?.();const last=sync&&shot.look?{look:shot.look.toArray()}:null;shot=null;
  // Hand the camera back without a jump.
  if(last){look.set(...last.look);goal.copy(look);const d=camera.position.clone().sub(look);dist=distTo=Math.max(120,d.length());zoom=zoomTo=1;
   yaw=yawTo=Math.atan2(d.x,d.z);pitch=pitchTo=Math.asin(clamp(d.y/d.length(),-.99,.99));}
  if(!cine)$('skipbtn').hidden=true;
  if(pendingOffer&&sync&&run){pendingOffer=false;$('offer').hidden=false;}
  if(climb?.mode==='done'||run?.mode==='won')fit();
  drawUI();
 }
 function introShot(){
  // Watch the Climb opens close on the final mechanism, then pulls back over the whole biome.
  const st=stagesOf(),top=st.at(-1),n=top.gates.length,P=top.paths[n-1].at(-1),[cx,cz]=spine(key,P[1]);
  let o=[P[0]-cx,0,P[2]-cz];const l=Math.hypot(o[0],o[2])||1;o=[o[0]/l,0,o[2]/l];
  const close=[P[0]+o[0]*80,P[1]+22,P[2]+o[2]*80],far=[o[0]*mapDistance(key,camera.aspect)*.95,BASE+STEP*6.2,o[2]*mapDistance(key,camera.aspect)*.95],mid=[0,BASE+STEP*4.7,0];
  const D=settings.reducedMotion?1.5:5.2;let t=0;
  return {kind:'intro',tick:dt=>{t+=dt;const k=settings.reducedMotion?1:Math.min(1,Math.max(0,(t-1.4)/3.6)),e=k*k*(3-2*k);
   const L=(a,b)=>a.map((v,i)=>v+(b[i]-v)*e);return {cam:L(close,far),look:L(P,mid),done:t>=D};}};
 }
 function setBiome(k,render=true){
  if(!campaigns[k])return;
  if(biome)scene.remove(biome.S);key=k;biome=cache[k]||=(buildBiome(k));scene.add(biome.S);
  document.body.dataset.biome=k;
  scene.fog=new T.Fog(k==='tree'?0x46523a:k==='peak'?0x8a84b2:0x16577a,3000,6000);
  h.color.setHex(k==='peak'?0xe9f5ff:k==='reef'?0xc5fff3:0xffedd1);h.groundColor.setHex(k==='reef'?0x587caf:0x748a9e);
  sun.color.setHex(k==='peak'?0xe4f4ff:k==='reef'?0xc8fff4:0xffd8a0);rim.color.setHex(k==='reef'?0xa3bdff:k==='peak'?0xbbc5fd:0xa4f8ca);
  aura.material.color.setHex(campaigns[k].accent);
  if(render)map();
 }
 const locked=j=>store.isLocked(j);
 function choose(j,announce=false){
  if(j<0||j>9)return;index=j;const d=getSelected(),cfg=campaigns[key];const y=(d.low+d.high)/2,[x,z]=spine(key,y);
  aura.position.set(x,y,z);aura.scale.setScalar(width(key,y)*1.16);
  $('viewtitle').textContent=cfg.name;
  $('previewnum').textContent='Level '+String(index+1).padStart(2,'0')+' of 10'+(locked(j)?' · Full game':'');
  $('previewtitle').textContent=d.name;
  $('previewends').textContent=inventions[d.id]?.[1]||({'tree-3':'The hollow pulley','reef-3':'Pearl airlock','peak-1':'Windlass bridge'})[d.id];
  for(const e of $('levels').querySelectorAll('button')){const chosen=Number(e.dataset.i)===index;e.classList.toggle('chosen',chosen);e.setAttribute('aria-pressed',String(chosen));}
  drawPaywall();
  if(announce&&$('enter').getBoundingClientRect().bottom>innerHeight)$('selection').scrollIntoView({block:'nearest',behavior:settings.reducedMotion?'auto':'smooth'});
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
  $('biomecopy').textContent=cfg.tag;
  $('count').textContent=cfg.stages.filter(d=>saved[d.id]?.done).length+'/10 cleared';
  keys.forEach(k=>$('b-'+k).setAttribute('aria-selected',String(k===key)));
  const nodes=cfg.stages.map((d,i)=>{
   const li=document.createElement('li'),bt=document.createElement('button'),n=document.createElement('span'),label=document.createElement('span');
   bt.type='button';bt.dataset.i=String(i);n.className='number';n.textContent=String(i+1).padStart(2,'0');
   label.textContent=d.name;bt.classList.toggle('cleared',!!saved[d.id]?.done);
   if(locked(i)){bt.classList.add('locked');const r=document.createElement('small');r.textContent='🔒 Full game';label.append(r);}
   else if(saved[d.id]?.done){const r=document.createElement('small');r.textContent=saved[d.id].best?('Cleared · '+saved[d.id].best.toFixed(1)+' s'):'Cleared';if(saved[d.id].stars)r.textContent='★'.repeat(saved[d.id].stars)+' · '+r.textContent;label.append(r);}
   else if(previous[d.id]?.done){const old=document.createElement('small');old.textContent='Original route cleared';label.append(old);}
   bt.append(n,label);bt.addEventListener('click',()=>choose(i,true));li.append(bt);return li;
  });$('levels').replaceChildren(...nodes);choose(index);
  const st=status(),r=climbRecords[key]||{};
  $('climbinfo').textContent=st.unlocked?'One continuous climb through all 10 levels on a single clock.'+(r.clean?' Clean best '+fmt(r.clean.time)+'.':'')+(r.assisted?' Assisted best '+fmt(r.assisted.time)+'.':'')
   :st.needsFullGame?'Needs the full game: the climb passes through all 10 levels.':'Clear all 10 levels to unlock ('+st.cleared+'/10 cleared).';
  $('climbstart').hidden=!st.unlocked;$('watchclimb').hidden=!st.allCleared;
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
  if(shot)endShot(false);pendingOffer=false;climb=null;cine=null;rec=null;$('cinetag').hidden=true;$('skipbtn').hidden=true;$('climbbtns').hidden=true;$('offer').hidden=true;
  canvas.setAttribute('aria-label','Biome map. Drag to orbit, pinch or scroll to zoom.');run=null;s=null;vis=biome.activate(null);aura.visible=true;ui='';keyboard=false;actionPointer=null;
  document.body.classList.remove('play');$('menu').hidden=false;hud.hidden=true;$('mapbtn').hidden=true;
  $('head').textContent='Wilder Roll';document.querySelector('header .kicker').textContent='The mechanical wilds';$('mapmode').textContent='Whole biome';
  pitchTo=.18;zoomTo=1;yawTo=near(yaw,.41);follow=false;userYaw=userPitch=0;fit();fillMenu();$('glass').dataset.state='map';
 }
 function enter(j=index){
  if(locked(j)){index=j;map();choose(j,true);return;}
  setPaused(false);
  if(shot)endShot();climb=null;cine=null;$('cinetag').hidden=true;$('skipbtn').hidden=true;$('climbbtns').hidden=true;$('offer').hidden=true;acc=0;
  drag=null;index=j;s=getSelected();run=new Run(s);rec=new Recorder(s);vis=biome.activate(s);aura.visible=false;ui='';lastMode='';keyboard=false;actionPointer=null;
  document.body.classList.add('play');window.scrollTo(0,0);$('menu').hidden=true;hud.hidden=false;$('mapbtn').hidden=false;
  $('head').textContent=s.name;$('mapmode').textContent=campaigns[key].name+' · level '+String(index+1).padStart(2,'0')+' / 10';
  $('viewtitle').textContent=s.launch+' → '+s.arrival;
  follow=true;userYaw=userPitch=0;pitchTo=.17;zoomTo=1;yawTo=near(yaw,bearing(key,s.start));fit();drawUI();
  missShown=0;missUntil=0;lastShowState='';dressMarble(vis);drawRoute();showHint();
  canvas.setAttribute('aria-label','Marble machine. Press Space or tap to play. Arrow keys or two fingers look around.');canvas.focus({preventScroll:true});
 }
 // ---------- Full Biome Run ----------
 function playView(label){
  setPaused(false);drag=null;aura.visible=false;ui='';lastMode='';keyboard=false;actionPointer=null;acc=0;
  document.body.classList.add('play');window.scrollTo(0,0);$('menu').hidden=true;hud.hidden=false;$('mapbtn').hidden=false;$('offer').hidden=true;
  $('mapmode').textContent=campaigns[key].name+' · '+label;
  follow=true;userYaw=userPitch=0;pitchTo=.17;zoomTo=1;yawTo=near(yaw,bearing(key,s.start));fit();
  missShown=0;missUntil=0;lastShowState='';dressMarble(vis);
 }
 function showSection(){
  s=climb.stage;run=climb.machine;vis=biome.activate(s);if(climb.index<9)biome.reveal(stagesOf()[climb.index+1]);
  dressMarble(vis);missShown=0;missUntil=0;lastShowState='';
  $('head').textContent=s.name;$('viewtitle').textContent='Section '+(climb.index+1)+'/10 · '+s.launch+' → '+s.arrival;
 }
 function startClimb(){
  if(!status().unlocked)return;
  if(shot)endShot();cine=null;rec=null;climbResult=null;$('cinetag').hidden=true;
  climb=new Climb(stagesOf(),{canPlay:i=>!locked(i)});index=0;
  showSection();playView('Full Biome Run');drawRoute();showHint();drawUI();
  canvas.setAttribute('aria-label','Full Biome Run. Press Space or tap to play. R restarts from the bottom.');canvas.focus({preventScroll:true});
 }
 function restartClimb(){if(!climb)return;climb.restart();climbResult=null;showSection();fit();ui='';drawUI();}
 function onHandoff(){
  showSection();ui='';sfx(key,'tick');haptic(settings,'light');
  if(keyboard||actionPointer!==null)run.down=true;
  drawUI();
 }
 function onClimbDone(){
  const r=recordClimb(climbRecords,key,{time:climb.time,assisted:climb.assisted});
  climbResult=(climb.assisted?'Assisted run ':'Clean run ')+fmt(climb.time)+(r.better?(climb.assisted?' · best assisted time':' · new record!'):'')+(climb.assisted?' · assisted runs never replace a clean record':'');
  audible(870,.24);setTimeout(()=>audible(1125,.27),145);haptic(settings,'success');
  ui='';drawUI();startFinale();
 }
 // ---------- Watch the Climb ----------
 function startCine(){
  if(!status().allCleared)return;
  if(shot)endShot();climb=null;rec=null;
  cine=createCinematic(stagesOf(),replays);index=0;s=cine.sections[0].stage;run=cine.machine;vis=biome.activate(s);
  playView('Watch the Climb');$('head').textContent='Watch the Climb';$('viewtitle').textContent=cine.title;
  $('cinetag').hidden=false;$('cinetag').textContent=cine.title;$('skipbtn').hidden=false;
  shot=introShot();drawUI();canvas.focus({preventScroll:true});
 }
 function cineHandoff(){s=cine.sections[cine.index].stage;run=cine.machine;vis=biome.activate(s);if(cine.index<9)biome.reveal(stagesOf()[cine.index+1]);dressMarble(vis);ui='';drawUI();}
 function skip(){
  if(shot?.kind==='finale'){endShot();return true;}
  if(cine){map();return true;}
  return false;
 }
 function maybeOffer(wasCleared){
  const st=status();if(!st.allCleared||wasCleared)return;
  $('offertext').textContent='All 10 '+campaigns[key].name+' levels cleared! '+(st.unlocked?'The Full Biome Run is unlocked. ':'')+'Watch the whole climb from the bottom?';
  if(shot?.kind==='finale')pendingOffer=true;else $('offer').hidden=false;
 }
 function fit(){
  if(s){goal.set(0,s.low+STEP*.43,0);distTo=Math.max(338,216/camera.aspect);}
  else{goal.set(0,BASE+STEP*4.72,0);distTo=mapDistance(key,camera.aspect);}
 }
 function resize(){const {width,height}=canvas.getBoundingClientRect();if(width<2||height<2)return;renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();fit();}
 new ResizeObserver(resize).observe(canvas);
 function drawUI(){
  if(!run)return;
  if(climb||cine)return drawRunUI();
  const state=run.mode,n=s.gates.length,idx=run.segment;
  document.querySelector('header .kicker').textContent=$('mapmode').textContent;
  $('runclock').textContent=(settings.timer?run.elapsed.toFixed(1)+' s · ★★★ '+run.target+' s':'')+(saved[s.id]?.best?(settings.timer?' · ':'')+'Best '+saved[s.id].best.toFixed(1)+' s':'');
  $('glass').dataset.state=state;$('glass').dataset.part=String(idx+1);$('glass').dataset.level=s.id;
  const token=[state,idx,run.usedCheckpoint].join('|');if(token===ui)return;ui=token;
  const keycap=matchMedia('(pointer: coarse)').matches?'Tap':'Space';
  const next=index<9&&!locked(index+1)?'Next level':index===9?'Map':'Map';
  const summary={
   ready:keycap,
   travel:'',gate:run.inside?.name||(run.showActive?$('previewends').textContent:''),fall:'',
   lost:'Retry checkpoint · '+keycap,
   won:'★'.repeat(run.stars)+'☆'.repeat(3-run.stars)+' · '+next+' · '+keycap
  };
  $('runlabels').textContent=summary[state];
  $('dots').replaceChildren(...Array.from({length:n},(_,j)=>{const b=document.createElement('b');if(j<idx||state==='won')b.className='done';if(j===idx&&state==='gate')b.className='live';return b;}));
 }
 function drawRunUI(){
  const keycap=matchMedia('(pointer: coarse)').matches?'Tap':'Space';
  $('glass').dataset.state=cine?'cine':climb.mode==='done'?'climbdone':run.mode;$('glass').dataset.level=s.id;$('glass').dataset.part=String((climb||cine).index+1);
  if(cine){
   $('runlabels').textContent=cine.label();$('runclock').textContent='2× speed · Skip: '+keycap+' or Esc';
   $('cinetag').textContent=cine.title;
  }else{
   const r=climbRecords[key]||{};
   $('runclock').textContent=(settings.timer?fmt(climb.time):'')+(climb.assisted?' · assisted':'')+(r.clean?' · Best '+fmt(r.clean.time):'');
   const lost=climb.lost;$('climbbtns').hidden=!lost;
   $('runlabels').textContent=climb.mode==='done'?climbResult+' · Map · '+keycap:lost?'Fell · '+keycap+': retry section (assisted) · R: restart from bottom':climb.mode==='ready'?'Full Biome Run · '+keycap+' to start':'Section '+(climb.index+1)+'/10 · '+s.name;
  }
  const token=[(climb||cine).index,run.mode,climb?.mode].join('|');if(token===ui)return;ui=token;
  const at=(climb||cine).index,done=climb?.mode==='done'||cine?.done;
  $('dots').replaceChildren(...Array.from({length:10},(_,j)=>{const b=document.createElement('b');if(j<at||done)b.className='done';else if(j===at)b.className='live';return b;}));
 }
 function press(){
  if(!run||paused)return;
  if(shot?.kind==='finale'||cine){skip();return;}
  if(climb){
   if(climb.mode==='done'){map();return;}
   unlockSound();const lost=climb.lost;climb.press();if(lost){showSection();ui='';sfx(key,'tick');}drawUI();return;
  }
  if(run.mode==='won'){
   if(index===9)map();
   else if(locked(index+1)){paywallNote='You finished the free part of '+campaigns[key].name+'.';index++;map();choose(index,true);}
   else enter(index+1);
   return;
  }
  unlockSound();
  if(rec){if(run.mode==='ready'||(run.mode==='lost'&&!run.checkpoint))rec.restart(run.axes);rec.input('p');}
  const before=run.mode,catching=run.flight&&!run.flight.caught;run.press();
  if(catching&&run.flight?.caught){sfx(key,'catch');haptic(settings,'light');}
  else if(before!==run.mode)sfx(key,run.mode==='fall'?'miss':'tick');drawUI();
 }
 function release(cancel=false){if(!run||cine)return;if(climb){climb.release(cancel);drawUI();return;}
  if(rec&&run.down)rec.input(cancel?'c':'r');
  const before=run.mode;run.release(cancel);if(before!==run.mode)sfx(key,run.mode==='fall'?'miss':'tick');drawUI();}
 for(const k of keys)$('b-'+k).addEventListener('click',()=>{index=0;setBiome(k);});
 $('enter').addEventListener('click',()=>enter());$('mapbtn').addEventListener('click',()=>{map();$('enter').focus({preventScroll:true});});
 $('pausebtn').addEventListener('click',()=>setPaused(true));
 $('routechip').addEventListener('click',e=>{e.stopPropagation();toggleRoute();canvas.focus({preventScroll:true});});
 $('resume').addEventListener('click',()=>setPaused(false));
 const restart=()=>{if(cine)return;if(climb){setPaused(false);restartClimb();}else enter(index);};
 $('restartbtn').addEventListener('click',restart);
 $('pauserestart').addEventListener('click',restart);
 $('skipbtn').addEventListener('click',()=>{skip();canvas.focus({preventScroll:true});});
 $('climbstart').addEventListener('click',()=>startClimb());
 $('watchclimb').addEventListener('click',()=>startCine());
 $('offerwatch').addEventListener('click',()=>{$('offer').hidden=true;startCine();});
 $('offerclose').addEventListener('click',()=>{$('offer').hidden=true;canvas.focus({preventScroll:true});});
 $('retrysection').addEventListener('click',()=>{if(climb?.lost){climb.press();climb.release();showSection();ui='';drawUI();}canvas.focus({preventScroll:true});});
 $('restartclimb').addEventListener('click',()=>{restartClimb();canvas.focus({preventScroll:true});});
 $('pausemap').addEventListener('click',()=>map());
 $('buy').addEventListener('click',()=>store.purchase());
 $('restore').addEventListener('click',()=>store.restore());
 // ---------- settings ----------
 const toggles={sound:'set-sound',haptics:'set-haptics',reducedMotion:'set-motion',timer:'set-timer'};
 function drawSettings(){
  for(const [k,id] of Object.entries(toggles)){const b=$(id);b.setAttribute('aria-checked',String(!!settings[k]));b.querySelector('b').textContent=settings[k]?'On':'Off';}
  const fin=$('set-finish');fin.hidden=!cosmetics.unlocked.length;fin.querySelector('b').textContent=cosmetics.equipped?COSMETICS[cosmetics.equipped].name:'Classic';
  $('set-restore').hidden=!store.isNative;$('setmsg').textContent=store.isNative?store.state.message:'';
  document.body.classList.toggle('calm',!!settings.reducedMotion);
 }
 for(const [k,id] of Object.entries(toggles))$(id).addEventListener('click',()=>{settings[k]=!settings[k];saveSettings(settings);drawSettings();drawUI();if(k==='haptics'&&settings.haptics)haptic(settings,'light');});
 $('setbtn').addEventListener('click',()=>{$('settings').hidden=false;drawSettings();$('setclose').focus();});
 $('pausesettings').addEventListener('click',()=>{$('settings').hidden=false;drawSettings();$('setclose').focus();});
 $('setclose').addEventListener('click',()=>{$('settings').hidden=true;});
 $('set-restore').addEventListener('click',()=>store.restore());
 $('set-finish').addEventListener('click',()=>{const list=[null,...cosmetics.unlocked];cosmetics.equipped=list[(list.indexOf(cosmetics.equipped)+1)%list.length];saveCosmetics(cosmetics);drawSettings();dressMarble(vis);});
 store.subscribe(()=>{if(!run)fillMenu();drawSettings();});
 store.init();
 // Read-only hooks for automated browser playtests (inputs still go through real key events).
 window.wilder.debug={get climb(){return climb&&{index:climb.index,time:climb.time,assisted:climb.assisted,mode:climb.mode,lost:climb.lost,handoffs:climb.handoffs,sectionRetries:climb.sectionRetries,result:climbResult};},get cine(){return cine&&{index:cine.index,done:cine.done,title:cine.title,label:cine.label(),sources:cine.sections.map(x=>x.source)};},get shot(){return shot?.kind||null;},get cosmetics(){return JSON.parse(JSON.stringify(cosmetics));},get userYaw(){return userYaw;},get run(){return run;},get level(){return s?.id||null;},get paused(){return paused;},get saved(){return JSON.parse(JSON.stringify(saved));}};
 drawSettings();
 // ---------- input ----------
 // One finger / Space / left click = the machine. Looking around never uses
 // the action: drag on the map, two fingers or right-drag while playing,
 // or the arrow keys.
 const surface=document.body;
 const isUI=e=>e.target.closest?.('button,a,[role=dialog],.sheet');
 // Pointer capture alone does not suppress native long-press selection on iOS.
 function guardHold(e){
  if(run&&!paused&&!isUI(e)&&e.cancelable)e.preventDefault();
 }
 for(const event of ['touchstart','selectstart','contextmenu','dragstart']){
  surface.addEventListener(event,guardHold,{passive:false});
 }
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
  else if(e.key==='Escape'&&(cine||shot?.kind==='finale')){e.preventDefault();skip();}
  else if((e.key==='Escape'||e.key==='p'||e.key==='P')&&run){e.preventDefault();setPaused(!paused);}
  else if((e.key==='r'||e.key==='R')&&run){restart();}
  else if((e.key==='h'||e.key==='H')&&run&&!paused){e.preventDefault();toggleRoute();}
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
 let impacted=null;
 function frame(now){
  requestAnimationFrame(frame);if(document.hidden)return;
  const dt=prev?clamp((now-prev)/1000,0,.18):0;if(prev&&dt<.014)return;prev=now;t+=dt;
  if(dt>.034)slow++;else slow=Math.max(0,slow-2);
  if(slow>35&&dpr>1){dpr=Math.max(1,dpr-.2);renderer.setPixelRatio(dpr);resize();slow=0;}
  if(!run&&!drag&&!pinch&&!settings.reducedMotion)yawTo+=dt*.075;
  if(run&&!paused){
   // Fixed-step simulation, so recorded inputs replay exactly. Watch the Climb runs at 2x.
   const speed=cine?2:1;acc=Math.min(acc+dt*speed,.25*speed);
   if(shot?.kind==='intro')acc=0;
   while(acc>=SIM){
    acc-=SIM;
    if(cine){const ev=cine.tick();run=cine.machine;if(ev==='handoff')cineHandoff();else if(ev){startFinale();break;}}
    else if(climb){const ev=climb.tick(SIM);if(ev==='handoff')onHandoff();else if(ev==='done'){onClimbDone();break;}}
    else{run.tick(SIM);rec?.tick();}
   }
   lookIdle+=dt;
   if(lookIdle>2.5){const k=Math.exp(-dt*1.6);userYaw*=k;userPitch*=k;}
   // While a showcase runs, frame the whole mechanism (steady, no chasing a missed marble).
   const sc=run.showActive?run.show.frame:null;
   // Fill the portrait viewport at the transfer. Pull back for long action arcs.
   const gate=run.gate,active=run.mode==='gate',nearby=run.mode==='travel'&&run.progress>.64;
   const size=frameDistance(sc,gate,camera.aspect);
   zoomTo=1;distTo=active?size:nearby?Math.max(190,size):Math.max(218,130/camera.aspect);
   if(follow){
    let pos=run.pos;
    if(sc)pos=sc.at(sc.D*.5,sc.H*.5+.09*sc.D,.09*sc.D);
    else if(active&&gate&&!run.inside){
     const p=s.paths[run.segment].at(-1),q=s.exits[run.segment];
     pos=p.map((v,i)=>v*.32+q[i]*.32+run.pos[i]*.36);
    }
    // Anchor the orbit to the entry side. The radial bearing flips at the core.
    const heading=bearing(key,run.inside?s.paths[run.segment].at(-1):pos);
    yawTo=near(yaw,heading+.1+userYaw);pitchTo=(sc?.24:.21)+userPitch;
    goal.set(pos[0],pos[1]+(run.inside?0:active?1:6),pos[2]);
    if(run.inside&&key==='tree'){
     const view=cradleView(run.axis.x);
     yawTo=near(yaw,heading+view.offset+userYaw);
     pitchTo=view.pitch+userPitch;distTo=view.distance;
    }else if(run.inside){
     const sweep=settings.reducedMotion?0:Math.sin(Math.PI*run.axis.x);
     distTo=Math.max(122,70/camera.aspect)+sweep*46;
     pitchTo=.21+.34*sweep+userPitch;
     yawTo=near(yaw,heading+.1+userYaw+.66*sweep);
    }
   }
   if(run.drop){
    const d=run.drop,elapsed=run.mode==='lost'?d.duration+d.bounce:run.age;
    const progress=Math.min(1,elapsed/d.duration),impact=elapsed-d.duration;
    const sweep=settings.reducedMotion?0:Math.sin(Math.PI*progress)*d.power;
    yawTo=near(yaw,bearing(key,run.pos)+.5*sweep);
    pitchTo=.26+.49*sweep;
    distTo=125+265*sweep+44*d.power;
    goal.set(...run.pos);
    if(impact>=0&&impacted!==d){
     impacted=d;sfx(key,'impact',{power:d.power});haptic(settings,'warning');
    }
    if(impact>=0&&!settings.reducedMotion){
     const kick=Math.exp(-impact*10)*(2+5*d.power);
     goal.x+=kick*Math.sin(impact*72);goal.y+=kick*Math.cos(impact*54);
    }
    // Lock onto the accelerating marble once it has cleared the launch point.
    look.lerp(goal,Math.min(1,elapsed/.23));
   }else if(lastMode==='lost'||lastMode==='fall'){
    look.copy(goal);yaw=yawTo;pitch=pitchTo;dist=distTo;
   }
   if(lastMode!==run.mode){
    lastMode=run.mode;if(run.mode==='won'&&!climb&&!cine){
     const wasCleared=status().allCleared;
     const r=saved[s.id]||={};r.done=true;r.stars=Math.max(r.stars||0,run.stars);if(!run.usedCheckpoint&&(!r.best||run.elapsed<r.best))r.best=run.elapsed;
     try{localStorage.setItem('smallwonders-campaign-2',JSON.stringify(saved));}catch{}
     audible(870,.24);setTimeout(()=>audible(1125,.27),145);haptic(settings,'success');
     if(rec)storeReplay(replays,s,rec,{elapsed:run.elapsed,usedCheckpoint:run.usedCheckpoint,route:run.routeTaken});
     if(index===9)startFinale();
     maybeOffer(wasCleared);
     if(run.routeTaken==='hollow'){
      r.hollow=true;try{localStorage.setItem('smallwonders-campaign-2',JSON.stringify(saved));}catch{}
      if(awardCosmetic(cosmetics,'heartwood')){saveCosmetics(cosmetics);dressMarble(vis);drawSettings();toast('Secret route! '+COSMETICS.heartwood.name+' marble finish unlocked and equipped. Change it in Settings.',6000);}
     }
    }else if(run.mode==='gate')sfx(key,'tick');
    else if(run.mode==='fall'){sfx(key,'plunge',{duration:run.drop.duration,power:run.drop.power});haptic(settings,'light');}
   }
   drawUI();showHint();drawRoute();
   // Orbiting to look at the back of the hollow reveals the carved clue (looking never selects anything).
   if(s.id==='tree-3'&&!cosmetics.secretSeen&&vis?.show&&Math.abs(userYaw)>.45&&clueFacing(vis.show,camera)>.25){
    cosmetics.secretSeen=true;saveCosmetics(cosmetics);drawRoute();
   }
  }
  if(shot&&camera.near!==1){camera.near=1;camera.updateProjectionMatrix();}
  if(shot){
   const fr=shot.tick(dt);shot.last=fr;
   if(!shot.cam){shot.cam=shot.kind==='intro'?new T.Vector3(...fr.cam):camera.position.clone();shot.look=shot.kind==='intro'?new T.Vector3(...fr.look):look.clone();}
   const k=1-Math.exp(-dt*(settings.reducedMotion?1.6:3.2));shot.cam.lerp(new T.Vector3(...fr.cam),k);shot.look.lerp(new T.Vector3(...fr.look),k);
   camera.position.copy(shot.cam);camera.lookAt(shot.look);scene.fog.near=600;scene.fog.far=7000;
   const mood=shot.kind==='finale'?fr.mood:0;sun.intensity=2.25+(key==='tree'?1.3:.4)*mood;h.intensity=2+(key==='reef'?.9:.3)*mood;
   biome.update(s,run,vis,t,camera,settings.reducedMotion);if(fr.marble&&vis?.marble)vis.marble.position.set(...fr.marble);
   (skies[key]??=horizon(key))(renderer,camera,t,shot.look.y/(STEP*10));renderer.render(scene,camera);
   if(fr.done){const wasCine=!!cine&&shot.kind==='finale';endShot();if(wasCine)map();}
   return;
  }
  const score=s?lightScore(key,s.index):null;
  sun.color.setHex(score?.[3]??0xffddaf);rim.color.setHex(score?.[4]??0xb3f4fd);
  sun.intensity=2.25;h.intensity=2;
  const f=1-Math.exp(-Math.min(dt,.13)*(settings.reducedMotion?3.2:5.4));look.lerp(goal,s&&key!=='tree'&&dist<550?1-Math.exp(-dt*(settings.reducedMotion?11:22)):f);dist+=(distTo-dist)*f;
  yaw+=(yawTo-yaw)*f;pitch+=(pitchTo-pitch)*f;zoom+=(zoomTo-zoom)*f;
  if(run?.inside)look.lerp(goal,Math.min(1,run.age*6));
  let r=dist*zoom;camera.position.set(look.x+Math.sin(yaw)*Math.cos(pitch)*r,look.y+Math.sin(pitch)*r,look.z+Math.cos(yaw)*Math.cos(pitch)*r);
  scene.fog.near=r+360;scene.fog.far=r+2350;
  camera.lookAt(look);
  const cut=run?.inside?sectionDepth(run.inside,run.axis.x,r):1;
  if(camera.near!==cut){camera.near=cut;camera.updateProjectionMatrix();}
  biome.update(s,run,vis,t,camera,settings.reducedMotion);(skies[key]??=horizon(key))(renderer,camera,t,look.y/(STEP*10),!s,score);renderer.render(scene,camera);
 }
 setBiome('tree');resize();dist=distTo;look.copy(goal);$('glass').dataset.renderer='webgl';requestAnimationFrame(frame);
}
