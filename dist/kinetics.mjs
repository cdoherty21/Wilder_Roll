// The drive and the sculpture share these dimensions and timing functions.
const tau=2*Math.PI;
export const works={
 bloom:['Mechanical Flower',1,1.25],
 orrery:['Astronomical Clock',3,1.04],
 locks:['Mechanical Avalanche',4,.66],
 cornice:['Impossible Bridge',2,1.12],
 labyrinth:['Nautilus Engine',4,.76],
 jelly:['Jellyfish Cathedral',3,.84]
};
export const pressure=[.47,.72,.4,.66];
export const alignment=(step,time)=>.5+.5*Math.cos(time*(2.25+.18*step)+step*1.8+Math.PI);
export const tide=(step,time)=>.5-.5*Math.cos(time*(2.75+.24*step)+step*2.2);
export const bridgeAngle=(step,time)=>Math.sin(time*(step?2.42:1.98)+step*1.4);
export function route({D,H},id,x){
 const a=tau*x,b=Math.sin(a/2);
 switch(id){
  case 'bloom':return [D*x+9*Math.sin(a)*b,H*x,12*b];
  case 'orrery':{
   const f=x*3,i=Math.min(2,Math.floor(f)),u=f-i;
   const r=Math.hypot(D,H)/2,angle=Math.atan2(H,D)+Math.PI;
   const start=[1,.72,.47],end=[.72,.47,1];
   const radius=r*(start[i]+(end[i]-start[i])*u);
   const theta=angle+(i+u)*Math.PI;
   return [D/2+radius*Math.cos(theta),H/2+radius*Math.sin(theta),6*Math.sin(Math.PI*u)*(i===1?-1:1)];
  }
  case 'locks':return [D*(x-.027*Math.sin(4*a)),H*(x+.027*Math.sin(4*a)),4*Math.sin(a)];
  case 'cornice':return [D*x,H*x,0];
  case 'labyrinth':{
   const theta=a*1.5+Math.atan2(H,D)+Math.PI,r=Math.hypot(D,H)*(.77-.54*x);
   return [.77*D+r*Math.cos(theta),.77*H+r*Math.sin(theta),10*b];
  }
  case 'jelly':return [D*x,H*x+4*Math.sin(3*a),7*Math.sin(a)];
 }
}
export function mechanism(frame,type){
 const [,count,duration]=works[type];
 const c={type,frame,state:'rest',result:null,retries:0,down:false,time:0,x:0,v:0,step:0,phase:0,load:0,pos:frame.G.slice()};
 const miss=()=>{c.state='miss';c.retries++;};
 function engage(){c.snap=c.v;c.state='moving';c.delay=0;}
 c.press=()=>{
  if(c.down||c.result||c.retries)return;
  c.down=true;c.tension=0;
  if(c.state==='moving')return;
  c.state='live';
  if(type==='jelly'){
   if(tide(c.step,c.time)>.59)engage();
   else if(c.step)miss();
  }
 };
 c.release=()=>{
  c.down=false;
  if(c.state!=='live')return;
  switch(type){
   case 'bloom':if(c.load>=.64&&c.load<.94)engage();break;
   case 'orrery':if(Math.abs(c.v)<.53)engage();else if(c.step)miss();break;
   case 'locks':if(c.load>.52&&alignment(c.step,c.time)>.56)engage();break;
   case 'cornice':if(c.load>.83&&Math.abs(bridgeAngle(c.step,c.time))<.54)engage();else if(c.load>.9)miss();break;
   case 'labyrinth':if(Math.abs(c.load-pressure[c.step])<.158)engage();else if(c.load>pressure[c.step])miss();break;
  }
 };
 c.tick=dt=>{
  if(c.result||c.retries)return;
  c.time+=dt;
  if(c.state==='moving'){
   c.delay+=dt;
   const u=Math.min(1,c.delay/duration);
   c.x=(c.step+u*u*(3-2*u))/count;
   if(u===1){
    c.step++;c.load=0;c.state='live';
    if(c.step===count){c.x=1;c.state='done';c.result='pass';c.pos=frame.X.slice();return;}
    if(type==='orrery')c.v=1.8+c.step*.46;
   }
  }else{
   const held=c.down;
   if(type==='orrery'){
    if(c.state==='rest')c.v=2.15+.55*Math.sin(c.time);
    else c.v=Math.max(-3.1,Math.min(3.1,c.v+dt*(held?-1.92:1.35)));
   }else if(type!=='jelly'){
    if(type==='cornice'&&held){
     c.tension+=dt;
     if(c.tension>3.45)miss();
    }
    const rate={bloom:.49,locks:.89,cornice:.68,labyrinth:.61}[type];
    c.load=Math.max(0,c.load+dt*(held?rate:-1.15));
    if(type==='bloom'&&c.load>.96||type==='labyrinth'&&c.load>pressure[c.step]+.2)miss();
    c.load=Math.min(1,c.load);
   }
  }
  c.phase=type==='jelly'?tide(c.step,c.time):alignment(c.step,c.time);
  c.pos=frame.at(...route(frame,type,c.x));
 };
 c.v=type==='orrery'?2.15:0;
 c.setRoute=()=> 'main';return c;
}
