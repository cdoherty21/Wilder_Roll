// Small procedural sound set (Web Audio, no files). Restrained by design:
// short envelopes, low gain, one material per biome.
//   wood  (Redwood): hollow knocks; the finale catch rings out like a wood block.
//   ice   (Alpine):  glassy clinks; a soft creak while the brace is under strain.
//   water (Reef):    muted, low-passed clicks and bloops underwater; air and wind at the surface.
export const MATERIAL={tree:'wood',chain:'wood',peak:'ice',brace:'ice',reef:'water',bubble:'water'};

function noise(ctx,len){
 const b=ctx.createBuffer(1,Math.max(1,Math.floor(ctx.sampleRate*len)),ctx.sampleRate),d=b.getChannelData(0);
 for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const n=ctx.createBufferSource();n.buffer=b;return n;
}
function env(ctx,peak,attack,decay,at){const g=ctx.createGain();g.gain.setValueAtTime(0.0001,at);g.gain.exponentialRampToValueAtTime(peak,at+attack);g.gain.exponentialRampToValueAtTime(0.0001,at+attack+decay);return g;}
function tone(ctx,out,hz,peak,decay,at,type='sine',to=null){
 const o=ctx.createOscillator(),g=env(ctx,peak,.004,decay,at);o.type=type;o.frequency.setValueAtTime(hz,at);
 if(to)o.frequency.exponentialRampToValueAtTime(to,at+decay);o.connect(g);g.connect(out);o.start(at);o.stop(at+decay+.05);
}
function hiss(ctx,out,filter,hz,q,peak,attack,decay,at){
 const n=noise(ctx,attack+decay+.05),f=ctx.createBiquadFilter(),g=env(ctx,peak,attack,decay,at);
 f.type=filter;f.frequency.value=hz;f.Q.value=q;n.connect(f);f.connect(g);g.connect(out);n.start(at);
}

// play(ctx, material, event, {under}) — events: tick, catch, miss, finish, surface, creak.
export function play(ctx,material,event,opt={}){
 if(!ctx)return;
 const at=ctx.currentTime+.005;let out=ctx.destination;
 // Underwater everything goes through a low-pass "muffle".
 if(material==='water'&&opt.under!==false&&event!=='surface'){const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=900;lp.connect(ctx.destination);out=lp;}
 if(event==='engage'){
  const pitch=2**((opt.step||0)/12);
  if(material==='wood'){
   tone(ctx,out,182*pitch,.053,.15,at,'triangle');
   hiss(ctx,out,'bandpass',1750,2,.034,.002,.045,at);
   tone(ctx,out,537*pitch,.025,.32,at+.086);
  }else if(material==='ice'){
   tone(ctx,out,226*pitch,.035,.14,at,'triangle',142);
   for(const f of [1320,1960,2770])tone(ctx,out,f*pitch,.015,.62,at+.035);
  }else{
   for(let i=0;i<3;i++)tone(ctx,out,(215+i*90)*pitch,.034,.19,at+.073*i,'sine',560+i*126);
  }
  return;
 }
 if(event==='plunge'){
  hiss(ctx,out,'bandpass',material==='water'?620:1450,.6,.025+.055*opt.power,opt.duration*.89,.24,at);
  tone(ctx,out,550,.025,opt.duration,at,'sine',75);return;
 }
 if(event==='impact'){
  tone(ctx,out,142,.09+.06*opt.power,.55,at,'sine',39);
  hiss(ctx,out,'bandpass',material==='ice'?3500:870,1,.075,.005,.27,at);
  tone(ctx,out,material==='water'?330:185,.04,.22,at+.18,'triangle',104);return;
 }
 if(material==='wood'){
  if(event==='tick'){tone(ctx,out,240,.05,.09,at,'triangle');hiss(ctx,out,'bandpass',1800,4,.02,.002,.03,at);}
  else if(event==='catch'){tone(ctx,out,190,.07,.14,at,'triangle');tone(ctx,out,560,.03,.1,at);hiss(ctx,out,'bandpass',1200,3,.03,.002,.05,at);}
  else if(event==='finish'){ // a wooden catch that rings out: inharmonic partials, long tail
   for(const [hz,a,d] of [[392,.06,1.6],[1011,.03,1.1],[1840,.018,.7],[2790,.01,.45]])tone(ctx,out,hz,a,d,at);
   hiss(ctx,out,'bandpass',900,2,.03,.002,.06,at);
  }
  else if(event==='miss'){tone(ctx,out,140,.06,.22,at,'triangle',90);}
 }else if(material==='ice'){
  if(event==='tick')tone(ctx,out,2600,.02,.08,at);
  else if(event==='catch'){tone(ctx,out,2350,.03,.25,at);tone(ctx,out,3520,.016,.18,at+.03);}
  else if(event==='finish'){for(const [hz,dl] of [[1760,0],[2637,.07],[3520,.14]])tone(ctx,out,hz,.025,.6,at+dl);hiss(ctx,out,'highpass',5000,.7,.012,.3,.9,at);}
  else if(event==='creak'){tone(ctx,out,95+Math.random()*30,.025,.25,at,'sawtooth',70);}
  else if(event==='miss'){hiss(ctx,out,'highpass',3000,.8,.04,.003,.25,at);tone(ctx,out,600,.02,.2,at,'triangle',300);}
 }else{
  if(event==='tick'){tone(ctx,out,420,.05,.08,at,'sine',680);}
  else if(event==='catch'){tone(ctx,out,300,.06,.16,at,'sine',620);hiss(ctx,out,'bandpass',500,3,.03,.002,.06,at);}
  else if(event==='finish'){tone(ctx,out,260,.05,.3,at,'sine',780);tone(ctx,out,520,.02,.25,at+.08);}
  else if(event==='surface'){ // break the surface: a splash, then open air and wind
   hiss(ctx,ctx.destination,'highpass',2400,.6,.05,.01,.35,at);
   hiss(ctx,ctx.destination,'bandpass',420,.5,.035,.6,2.4,at+.2);
   tone(ctx,ctx.destination,880,.02,.5,at+.25);
  }
  else if(event==='miss'){tone(ctx,out,520,.05,.25,at,'sine',180);}
 }
}
