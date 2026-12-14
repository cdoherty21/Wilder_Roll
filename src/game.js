(() => {
'use strict';
const $ = id => document.getElementById(id);
const dom = Object.fromEntries(['marble','wheel','spatula','lift','cue','cueRing','bell','clock','best','hint','action','reset','machine'].map(id=>[id,$(id)]));
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const mix=(a,b,t)=>a+(b-a)*t;
const q=(a,b,c,t)=>mix(mix(a,b,t),mix(b,c,t),t);
const rad=Math.PI/180;
const flipOK=t=>t>=.91&&t<=1.33;
const turnOK=a=>Math.cos(a*rad)>.84;
const liftOK=y=>y>=40&&y<=57;
let best=0;try{best=Number(localStorage.getItem('breakfastWorks-v1'))||0;}catch{}
let mode='ready',t=0,elapsed=0,held=false,height=0,angle=0,previous=0,x=64,y=115,sx=x,sy=y,reason='',from='',ui='',sound;
const labels={
 ready:['START','Get the marble from the spoon to the coffee cup. Tap or hold to move the machine, not the marble.'],
 roll:['FLIP','Tap when the marble reaches the glowing end of the spatula.'],
 flip:['FLIPPING','Watch it land in the waffle wheel.'],
 turn:['RELEASE MARBLE','Tap when the waffle pocket lines up with the rail on the right.'],
 chute:['ROLLING','Next up: the toaster lift.'],
 lift:['HOLD TO LIFT','Hold to raise the toast. Release when the marble lines up with the green slot.'],
 coffee:['COFFEE TIME','The coffee spiral takes it from here.'],
 fall:['MISSED',''],
 lost:['TRY AGAIN',''],
 won:['PLAY AGAIN','Order up! You rang the service bell. Try to beat your time.']
};
function stage(m){mode=m;t=0;dom.machine.dataset.stage=m;}
function fail(msg){reason=msg;from=mode;sx=x;sy=y;held=false;stage('fall');tone(166,.14);}
function start(){held=false;elapsed=0;height=0;angle=0;x=64;y=115;stage('roll');tone(420,.08);}
function reset(){held=false;elapsed=0;height=0;angle=0;x=64;y=115;reason='';stage('ready');draw();}
function tone(hz,sec){
 try{if(!sound)return; const s=sound.createOscillator(),g=sound.createGain(),now=sound.currentTime;
 s.type='sine';s.frequency.value=hz;g.gain.setValueAtTime(.045,now);g.gain.exponentialRampToValueAtTime(.001,now+sec);s.connect(g);g.connect(sound.destination);s.start(now);s.stop(now+sec);}catch{}
}
function press(){
 try{if(!sound&&window.AudioContext)sound=new AudioContext();if(sound?.state==='suspended')sound.resume().catch(()=>{});}catch{}
 if(mode==='ready'||mode==='lost'||mode==='won'){start();}
 else if(mode==='roll'){
  if(!flipOK(t)){fail('Too early. Let the marble reach the end of the spatula.');return;}
  sx=x;sy=y;stage('flip');tone(530,.10);
 }else if(mode==='turn'){
  if(!turnOK(angle)){fail('The waffle pocket missed the rail. Wait until the pocket faces right.');return;}
  sx=x;sy=y;stage('chute');tone(640,.13);
 }else if(mode==='lift'){held=true;}
 draw();
}
function release(cancel=false){
 if(mode!=='lift'||!held)return;
 held=false;
 if(cancel){height=0;return;}
 if(!liftOK(height)){fail(height<40?'Too low. Hold until the marble reaches the green slot.':'Too high. Release as the marble crosses the green slot.');return;}
 sx=x;sy=y;stage('coffee');tone(770,.12);draw();
}
function step(dt){
 t+=dt;
 if(!['ready','won','lost','fall'].includes(mode))elapsed+=dt;
 if(mode==='roll'){
  const z=clamp(t/1.33);x=q(64,114,158,z);y=q(115,128,181,z);
  if(t>1.33)fail('The marble rolled off. Tap Flip as it reaches the spatula.');
 }else if(mode==='flip'){
  const z=clamp(t/.55);x=mix(sx,176,z);y=q(sy,66,178,z);
  if(t>=.55){angle=0;stage('turn');}
 }else if(mode==='turn'){
  angle=(angle+dt*74)%360;x=220-44*Math.cos(angle*rad);y=178-44*Math.sin(angle*rad);
 }else if(mode==='chute'){
  if(t<.70){const z=t/.70;x=q(sx,300,303,z);y=q(sy,186,263,z);}
  else{x=mix(303,306,clamp((t-.70)/.43));y=mix(263,359,clamp((t-.70)/.43)**1.6);}
  if(t>=1.13){height=0;stage('lift');}
 }else if(mode==='lift'){
  if(held)height=Math.min(84,height+dt*51);x=306;y=359-height;
  if(held&&height>=84)fail('The toast popped too high. Release in the green slot.');
 }else if(mode==='coffee'){
  // The carriage releases onto the left exit ramp at y≈315.
  const z=clamp(t/.84);
  if(t<.84){x=q(sx,258,185,z);y=q(sy,325,353,z);}
  else{const u=clamp((t-.84)/.9);x=198+19*(1-u)*Math.cos(13*u+3);y=354+46*u+4*Math.sin(13*u+3);}
  if(t>=1.74){stage('won');if(!best||elapsed<best){best=elapsed;try{localStorage.setItem('breakfastWorks-v1',String(best));}catch{}}tone(990,.23);}
 }else if(mode==='fall'){
  x=sx+(sx<200?-1:1)*t*68;y=sy+515*t*t;
  if(y>485){stage('lost');}
 }
}
function draw(){
 const move=(node,x,y)=>node.setAttribute('transform','translate('+x.toFixed(2)+' '+y.toFixed(2)+')');
 move(dom.marble,x,y);
 dom.wheel.setAttribute('transform','rotate('+angle.toFixed(2)+' 220 178)');
 dom.spatula.setAttribute('transform','rotate('+(mode==='flip'?-41*Math.sin(Math.PI*clamp(t/.55)):0)+' 148 194)');
 // In the lift phase the marble starts on the low platform, then comes up to the coffee rail.
 move(dom.lift,0,mode==='lift'||mode==='coffee'||(mode==='fall'&&from==='lift')?-height:0);
 const cue=mode==='roll'||mode==='turn'||mode==='lift';
 dom.cue.setAttribute('visibility',cue?'visible':'hidden');
 const good=mode==='roll'?flipOK(t):mode==='turn'?turnOK(angle):mode==='lift'&&liftOK(height);
 move(dom.cue,mode==='roll'?155:mode==='turn'?264:306,mode==='roll'?179:mode==='turn'?178:315);
 dom.cueRing.setAttribute('stroke',good?'#096652':'#fff5bd');
 dom.cueRing.setAttribute('stroke-width',good?'4':'2');
 if(mode==='won')dom.bell.setAttribute('transform','rotate('+Math.sin(t*28)*10*Math.max(0,1-t)+' 93 372)');
 else dom.bell.removeAttribute('transform');
 const key=mode+'|'+good+'|'+held+'|'+reason;
 if(ui!==key){
  ui=key;dom.action.textContent=labels[mode][0];dom.action.classList.toggle('held',good||held);
  dom.hint.textContent=(mode==='fall'||mode==='lost')?reason:labels[mode][1];
 }
 window.breakfastFrame={x,y,angle,height,mode,t,cueGood:good,tilt:mode==='flip'?-41*Math.sin(Math.PI*clamp(t/.55)):0,bellShake:mode==='won'?Math.sin(t*28)*Math.max(0,1-t):0};
 dom.clock.textContent=elapsed.toFixed(1)+' s';dom.best.textContent='BEST '+(best?best.toFixed(1)+' s':'—');
}
function frame(now){const dt=previous?clamp((now-previous)/1000,0,.05):0;previous=now;step(dt);draw();requestAnimationFrame(frame);}
dom.action.addEventListener('pointerdown',e=>{if(e.button!==0||!e.isPrimary)return;e.preventDefault();dom.action.setPointerCapture(e.pointerId);press();});
dom.action.addEventListener('pointerup',e=>{if(e.isPrimary)release();});
dom.action.addEventListener('pointercancel',()=>release(true));
dom.action.addEventListener('lostpointercapture',()=>release(true));
dom.action.addEventListener('click',e=>{if(e.detail===0&&mode!=='lift')press();});
dom.reset.addEventListener('click',reset);
window.addEventListener('keydown',e=>{
 if(e.repeat)return;
 if(e.code==='KeyR'){e.preventDefault();reset();}
 if(e.code==='Space'&&e.target!==dom.reset){e.preventDefault();press();}
});
window.addEventListener('keyup',e=>{if(e.code==='Space'&&e.target!==dom.reset){e.preventDefault();release();}});
window.addEventListener('blur',()=>release(true));
reset();requestAnimationFrame(frame);
})();
