import type {CouplingController, CouplingKind, Frame, Vec3} from './contracts.ts';
// One input, two different mechanical problems. No wall-clock timing gates.
export const couplingTypes=new Set<string>(['mill','tide']);
export function operatingBand(type: CouplingKind,step: number): [number, number]{
 return type==='mill'?(step?[.58,.86]:[.42,.70]):(step?[.46,.69]:[.32,.55]);
}
const clamp=(x: number,a=0,b=1)=>Math.max(a,Math.min(b,x));
export function coupling(frame: Frame,type: CouplingKind,locus: (frame: Frame,type: CouplingKind,x: number) => Vec3): CouplingController{
 const c: CouplingController={type,frame,state:'rest',result:null,retries:0,down:false,time:0,x:0,v:0,step:0,phase:0,load:0,stroke:0,notice:'',pos:[...frame.G],from:0,power:0,press,release,tick,setRoute};
 const dock=()=>c.step/2;
 function press(){
  if(c.down||c.result)return;
  c.down=true;
  if(c.state==='rest'||c.state==='live'){c.state='live';c.notice='';}
 };
 function release(){
  c.down=false;
  if(c.state!=='live')return;
  const [lo,hi]=operatingBand(type,c.step);
  if(c.load>=lo&&c.load<=hi){
   c.state='moving';c.stroke=0;c.from=c.x;c.power=c.load;
   c.notice=type==='mill'?(c.step?'The drum takes up the chain.':'The loaded bucket drops and drives the wheel.'):(c.step?'The outer shell passes the marble up.':'The inner shell catches the marble.');
  }else{
   c.state='returning';c.stroke=0;c.from=c.x;
   c.notice=c.load<lo?(type==='mill'?'Too little water. Hold a little longer.':'Too low. Grow the bubble a little longer.'):(type==='mill'?'Overflow. Release before the upper mark.':'Too high. Release before the bubble vents.');
  }
 };
 function setRoute(){return 'main' as const;}
 function tick(dt: number){
  if(c.result)return;
  c.time+=dt;
  if(c.state==='live'&&c.down){
   c.load=clamp(c.load+dt*(type==='mill'?.37:.30));
   if(type==='tide')c.x=dock()+.37*c.load;
  }
  if(c.state==='moving'){
   c.stroke=clamp(c.stroke+dt/(type==='mill'?1.34:1.06));
   const u=c.stroke,ease=u*u*(3-2*u);
   c.x=c.from+(dock()+.5-c.from)*ease;
   c.load=c.power*(1-ease);
   if(u===1){
    c.step++;
    if(c.step===2){c.result='pass';c.state='done';c.pos=[...frame.X];return;}
    c.state='rest';c.notice='';c.load=0;
   }
  }else if(c.state==='returning'){
   c.stroke=clamp(c.stroke+dt*1.8);
   c.x=c.from+(dock()-c.from)*c.stroke;c.load=Math.max(0,c.load-dt*2.6);
   if(c.stroke===1){c.state='rest';c.load=0;}
  }
  c.phase=c.load;
  c.pos=frame.at(...locus(frame,type,c.x));
 };
 return c;
}
export function couplingHint(c: CouplingController){
 const [lo,hi]=operatingBand(c.type,c.step);
 if(c.notice)return c.notice;
 if(c.state==='done')return '';
 if(c.down)return c.load>hi?'Past the mark':c.load>=lo?'Release now':c.type==='mill'?'Filling the bucket…':'Growing the bubble…';
 return c.type==='mill'?(c.step?'Hold to fill the counterweight.':'Hold to catch meltwater.'):(c.step?'Hold to lift toward the outer shell.':'Hold to lift toward the inner shell.');
}
