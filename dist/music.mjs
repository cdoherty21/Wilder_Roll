// A gentle procedural soundtrack: a slow string-like pad, sparse music-box
// notes and biome ambience (birdsong, mountain wind and bells, bubbles).
// Web Audio only; it starts after the first user gesture.
const midi=n=>440*Math.pow(2,(n-69)/12);
const SCORE={
 // root notes of the chord progression, scale for the melody, timbre
 tree:{chords:[[50,57,62,66],[47,54,62,66],[43,50,59,62],[45,52,57,61]],scale:[62,64,66,69,71,74,76,78],pad:'triangle',air:'birds',bright:1800},
 peak:{chords:[[55,62,67,71],[52,59,64,67],[48,55,64,67],[50,57,62,66]],scale:[67,69,71,74,76,79,81,83],pad:'sawtooth',air:'wind',bright:1300},
 reef:{chords:[[51,58,63,67],[48,55,63,67],[44,51,60,63],[46,53,58,62]],scale:[63,65,67,70,72,75,77,79],pad:'sine',air:'bubbles',bright:900}
};
export function createMusic(ctx){
 const out=ctx.createGain();out.gain.value=0;out.connect(ctx.destination);
 const tone=ctx.createBiquadFilter();tone.type='lowpass';tone.frequency.value=1600;tone.connect(out);
 // A short feedback delay stands in for a concert hall.
 const wet=ctx.createGain();wet.gain.value=.32;const delay=ctx.createDelay(1);delay.delayTime.value=.37;
 const fb=ctx.createGain();fb.gain.value=.42;delay.connect(fb);fb.connect(delay);delay.connect(wet);wet.connect(tone);
 const bus=ctx.createGain();bus.connect(tone);bus.connect(delay);
 let key='tree',on=false,level=.5,timer=0,next=0,chordAt=0,chord=0,voices=[],noteAt=0,airAt=0;
 const noise=(()=>{const b=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return b;})();
 function pad(t){
  const S=SCORE[key],notes=S.chords[chord%S.chords.length];chord++;
  for(const v of voices){try{v.g.gain.cancelScheduledValues(t);v.g.gain.setTargetAtTime(0,t,1.4);v.o.stop(t+6);}catch{}}
  voices=[];
  for(const n of notes)for(const det of [-6,5]){
   const o=ctx.createOscillator(),g=ctx.createGain(),f=ctx.createBiquadFilter();
   o.type=S.pad;o.frequency.value=midi(n-12);o.detune.value=det;f.type='lowpass';f.frequency.value=S.bright*.55;
   g.gain.value=0;g.gain.setTargetAtTime(S.pad==='sawtooth'?.012:.03,t,1.8);
   o.connect(f);f.connect(g);g.connect(bus);o.start(t);voices.push({o,g});
  }
 }
 function pluck(t,n,vol=.05){
  const o=ctx.createOscillator(),h=ctx.createOscillator(),g=ctx.createGain();
  o.type='sine';h.type='sine';o.frequency.value=midi(n);h.frequency.value=midi(n)*3.01;
  const hg=ctx.createGain();hg.gain.value=.18;h.connect(hg);hg.connect(g);o.connect(g);g.connect(bus);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+1.6);
  o.start(t);h.start(t);o.stop(t+1.7);h.stop(t+1.7);
 }
 function air(t){
  const S=SCORE[key];
  if(S.air==='birds'){
   for(let k=0;k<2+Math.floor(Math.random()*3);k++){
    const o=ctx.createOscillator(),g=ctx.createGain(),s=t+k*.11,f=2600+Math.random()*1400;
    o.frequency.setValueAtTime(f,s);o.frequency.exponentialRampToValueAtTime(f*1.35,s+.06);
    g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(.012,s+.015);g.gain.exponentialRampToValueAtTime(.0001,s+.09);
    o.connect(g);g.connect(out);o.start(s);o.stop(s+.1);
   }
  }else if(S.air==='wind'){
   const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();
   src.buffer=noise;f.type='bandpass';f.frequency.value=500+Math.random()*500;f.Q.value=.8;
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.035,t+1.6);g.gain.exponentialRampToValueAtTime(.0001,t+3.8);
   src.connect(f);f.connect(g);g.connect(out);src.start(t);src.stop(t+4);
   if(Math.random()<.4)pluck(t+1,S.scale[0]-12,.03);
  }else{
   for(let k=0;k<3+Math.floor(Math.random()*4);k++){
    const o=ctx.createOscillator(),g=ctx.createGain(),s=t+k*.07+Math.random()*.05,f=500+Math.random()*700;
    o.frequency.setValueAtTime(f,s);o.frequency.exponentialRampToValueAtTime(f*2.2,s+.08);
    g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(.014,s+.01);g.gain.exponentialRampToValueAtTime(.0001,s+.09);
    o.connect(g);g.connect(out);o.start(s);o.stop(s+.1);
   }
  }
 }
 function schedule(){
  const t=ctx.currentTime;
  if(t>=chordAt){pad(Math.max(t,chordAt));chordAt=Math.max(t,chordAt)+8;}
  while(noteAt<t+.4){
   const S=SCORE[key];if(Math.random()<.72)pluck(Math.max(noteAt,t),S.scale[Math.floor(Math.random()*S.scale.length)],.035+Math.random()*.03);
   noteAt=Math.max(noteAt,t)+[.5,.75,1,1.5,2][Math.floor(Math.random()*5)];
  }
  if(t>=airAt){air(t+.1);airAt=t+4+Math.random()*7;}
 }
 function fade(){out.gain.setTargetAtTime(on?level:0,ctx.currentTime,.8);}
 return {
  set biome(k){if(SCORE[k]&&k!==key){key=k;chordAt=0;}},
  get biome(){return key;},
  play(v){
   level=v??level;
   if(!on){on=true;chordAt=noteAt=airAt=ctx.currentTime;clearInterval(timer);timer=setInterval(schedule,200);schedule();}
   fade();
  },
  stop(){on=false;fade();clearInterval(timer);timer=0;for(const v of voices){try{v.g.gain.setTargetAtTime(0,ctx.currentTime,.5);v.o.stop(ctx.currentTime+3);}catch{}}voices=[];},
  // A note from the current scale for a tapped button.
  click(i=0){const S=SCORE[key];const n=S.scale[(i%S.scale.length+S.scale.length)%S.scale.length];const t=ctx.currentTime;const was=on;pluck(t,n+12,.06);if(!was)out.gain.setTargetAtTime(.5,t,.01);},
  get on(){return on;}
 };
}
