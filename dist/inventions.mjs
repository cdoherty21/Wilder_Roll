// Each finale has its own kinematics. Units are local to the two track ends.
export const inventions={
 'tree-1':['bloom','Lantern bloom'], 'tree-2':['weave','Root loom'],
 'tree-4':['auger','Bark screw'],'tree-5':['siphon','Amber siphon'],
 'tree-6':['pecker','Ivory hammer'],'tree-7':['fork','Wishbone'],
 'tree-8':['concertina','Pleated fern'],'tree-9':['samara','Maple rotor'],'tree-10':['orrery','Crown orrery'],
 'peak-2':['funicular','Counterweight cable'],'peak-3':['quarry','Stone escapement'],
 'peak-4':['mill','Cascade mill'],'peak-5':['glacier','Ice piston'],
 'peak-6':['tether','Ravine pendulum'],'peak-7':['locks','Ice locks'],
 'peak-8':['kite','Storm sail'],'peak-9':['cornice','Snow cantilever'],'peak-10':['chime','Summit carillon'],
 'reef-1':['tide','Tidal bloom'],'reef-2':['valve','Pearl hinge'],
 'reef-4':['labyrinth','Nautilus maze'],'reef-5':['braid','Kelp braid'],
 'reef-6':['jelly','Moon jelly'],'reef-7':['manta','Manta glider'],
 'reef-8':['vortex','Blue vortex'],'reef-9':['shoal','School of light'],'reef-10':['breach','Spindrift']
};
const TAU=2*Math.PI,clip=x=>Math.max(0,Math.min(1,x));
export const teeth={weave:4,pecker:5,quarry:3,locks:4,chime:5,braid:5,shoal:6,orrery:3,mill:2,tide:2};
export function locus({D,H},type,x){
 const b=Math.sin(Math.PI*x),a=TAU*x;
 let u=x,v=x,z=0;
 switch(type){
  case 'bloom':u=x*x;v=Math.sin(x*Math.PI/2);z=.24*b;break;
  case 'weave':v+=.05*Math.sin(4*a);z=.22*Math.sin(2*a);break;
  case 'auger':u+=.27*Math.sin(1.5*a);z=.25*(1-Math.cos(1.5*a))*(1-x);break;
  case 'siphon':u=.5-.5*Math.cos(a/2);v+=.58*b;z=-.23*b;break;
  case 'pecker':v+=.16*Math.abs(Math.sin(2.5*a));z=.14*Math.sin(a);break;
  case 'fork':v+=.19*Math.sin(a);z=.45*b;break;
  case 'concertina':v+=.15*Math.abs(Math.sin(3*a));z=.23*b;break;
  case 'samara':u+=.21*Math.sin(2*a);v+=.19*b;z=.23*(1-Math.cos(2*a));break;
  case 'orrery':u+=.21*Math.sin(3*a);v+=.27*Math.sin(1.5*a);z=.19*(1-Math.cos(3*a));break;
  case 'funicular':v-=.13*b;z=.13*b;break;
  case 'quarry':v+=.44*Math.abs(Math.sin(1.5*a));z=.27*Math.sin(a);break;
  case 'mill':u=.5-.5*Math.cos(a/2);v+=.38*b;z=.31*b;break;
  case 'glacier':u=x**3;v+=.34*b;z=.19*Math.sin(a);break;
  case 'tether':v-=.49*b;z=.4*b;break;
  case 'locks':u+=.034*Math.sin(4*a);v-=.034*Math.sin(4*a);z=.16*b;break;
  case 'kite':v+=.57*b;z=.31*Math.sin(a)*b;break;
  case 'cornice':v+=.22*Math.sin(a);z=-.17*b;break;
  case 'chime':v+=.31*Math.abs(Math.sin(2.5*a));z=.23*Math.sin(2.5*a);break;
  case 'tide':u=Math.sin(x*Math.PI/2);v=x*x;z=.32*b;break;
  case 'valve':u=.5-.5*Math.cos(a/2);v+=.32*b;z=-.16*b;break;
  case 'labyrinth':u+=.27*Math.sin(2*a)*(1-x);v+=.36*(1-Math.cos(2*a))*(1-x);z=.4*b;break;
  case 'braid':v+=.12*Math.sin(2.5*a);z=.29*Math.sin(2.5*a);break;
  case 'jelly':u-=.13*Math.sin(a);z=.29*b;break;
  case 'manta':v+=.28*Math.sin(a);z=.37*b;break;
  case 'vortex':u+=.34*b*Math.sin(2*a);z=.3*b*(1-Math.cos(2*a));break;
  case 'shoal':v+=.18*Math.abs(Math.sin(3*a));z=.25*Math.sin(3*a);break;
  case 'breach':v+=.83*b;z=.5*b;break;
 }
 return [D*u,H*v,D*z];
}
export function invention(frame,type){
 const c={type,frame,state:'rest',result:null,retries:0,down:false,time:0,x:0,v:0,step:0,phase:0,load:0,pos:frame.G.slice()};
 const miss=()=>{c.state='miss';c.delay=0;c.retries++;c.fall=c.pos.slice();};
 function stride(duration){c.state='moving';c.delay=0;c.duration=duration;}
 function fly(){c.state='flying';c.delay=0;}
 c.press=()=>{
  if(c.down||c.result||c.state==='miss')return;
  c.down=true;
  if(c.state==='moving'||c.state==='flying')return;
  c.state='live';
  switch(type){
   case 'weave':if(c.step%2===0)stride(.47);break;
   case 'pecker':if(c.phase>.62)stride(.37);else c.v=-.15;break;
   case 'quarry':if(c.phase>.52)stride(.8);else miss();break;
   case 'locks':if(c.load<.08)stride(.64);break;
   case 'chime':if(c.phase>.67)stride(.54);else if(c.step)miss();break;
   case 'braid':if(c.step%2===0)stride(.6);break;
   case 'shoal':if(c.phase>.5)stride(.42);else c.step=Math.max(0,c.step-1);break;
   case 'orrery':if(c.phase>.78)stride(1.06);break;
   case 'jelly':c.v+=.5;break;
   case 'samara':c.v+=.26;break;
   case 'mill':if(c.phase>.7)stride(1.05);break;
   case 'tide':if(c.phase>.61)stride(.94);break;
   case 'valve':if(c.phase>.77)fly();else miss();break;
   case 'fork':if(c.x>.35&&c.x<.655)fly();break;
   case 'vortex':if(c.x>.78&&c.phase>.6)fly();break;
   case 'glacier':if(c.state==='live'&&c.x>.64)fly();break;
  }
 };
 c.release=()=>{
  c.down=false;if(c.state!=='live')return;
  switch(type){
   case 'weave':case 'braid':if(c.step%2)stride(type==='weave'?.47:.6);break;
   case 'bloom':if(c.x>.82)fly();break;
   case 'siphon':if(c.x>.42)fly();break;
   case 'tether':if(c.x>.8)fly();else if(c.x>.15)miss();break;
   case 'concertina':if(c.x>.76)fly();break;
   case 'breach':if(c.load>.53&&c.load<.86)fly();else if(c.load>=.86)miss();break;
   case 'funicular':if(c.x>.91)fly();break;
   case 'labyrinth':if(c.x>.78)fly();break;
  }
 };
 c.tick=dt=>{
  if(c.result)return;
  c.time+=dt;c.phase=.5-.5*Math.cos(TAU*(c.time/(type==='chime'?1.37:type==='shoal'?1.16:2.35)+c.step*.23));
  if(c.state==='miss'){
   c.delay+=dt;c.pos=c.fall.slice();c.pos[1]-=94*c.delay*c.delay;
   if(c.delay>.81)Object.assign(c,{state:'rest',x:0,step:0,load:0,v:0,down:false,pos:frame.G.slice()});
   return;
  }
  if(c.state==='live'&&['weave','braid'].includes(type)&&c.step%2&&!c.down)stride(type==='weave'?.47:.6);
  if(c.state==='moving'){
   c.delay+=dt;const f=clip(c.delay/c.duration);
   c.x=(c.step+f*f*(3-2*f))/teeth[type];
   if(f===1){c.step++;c.state='live';if(type==='locks')c.load=1;}
  }else if(c.state==='flying'){
   c.delay+=dt;c.x+=dt*(type==='breach'?.71:type==='mill'?.43:type==='tide'?.51:.88);
  }else if(c.state==='live'){
   const on=c.down;
   switch(type){
    case 'bloom':c.x=Math.min(.94,c.x+dt*(on?.48:-.36));break;
    case 'auger':c.v+=dt*((on?1.65:-.8)-3*c.v);c.x+=dt*c.v;if(c.v>.49)miss();break;
    case 'siphon':c.x+=dt*(on?.32:-.68);if(c.x>.69)miss();break;
    case 'funicular':c.v+=dt*(on?.5:-.86);c.x+=dt*c.v;if(c.v>.87)miss();break;
    case 'tether':c.x=.48-.48*Math.cos((c.time-c.started)*2.46);break;
    case 'fork':c.x+=dt*(on?.37:-.12);if(c.x>.7)miss();break;
    case 'concertina':c.x+=dt*(on?.57:-.8);if(c.x>.95)miss();break;
    case 'samara':c.v=Math.max(0,c.v-dt*.29);c.x+=dt*(c.v-.1);if(c.v>.83)miss();break;
    case 'glacier':c.x+=dt*(on?.36:-.09);if(c.x>.88)miss();break;
    case 'locks':c.load=clip(c.load-dt*(on?0:2));break;
    case 'kite':c.x+=dt*.27;c.v+=dt*((on?1.1:-.94)-c.v*2);c.load+=c.v*dt;if(Math.abs(c.load)>.29)miss();break;
    case 'cornice':c.x+=dt*(on?.56:0);c.load=clip(c.load+dt*(on?.83:-1.6));if(c.load>.88)miss();break;
    case 'labyrinth':c.v+=dt*(on?.43:-.7);c.x+=dt*c.v;if(c.v>.74||c.x>.985)miss();else if(!on&&c.x>.8&&c.v>0)fly();break;
    case 'jelly':c.v-=dt*.52;c.x+=dt*c.v;if(c.v>.92)miss();break;
    case 'manta':c.x+=dt*.29;c.load+=dt*((on?1:0)-c.phase);if(Math.abs(c.load)>.44)miss();break;
    case 'vortex':c.x+=dt*(on?.39:-.05);if(c.x>.99)miss();break;
    case 'breach':c.load+=dt*(on?.48:0);if(c.load>=1)miss();break;
    case 'shoal':c.x=c.step/6;break;
   }
  }
  if(c.x<0){c.x=0;c.v=0;}
  if(c.state==='miss')return;
  if(c.x>=1-1e-7){c.x=1;c.pos=frame.X.slice();c.state='done';c.result='pass';return;}
  const p=locus(frame,type,c.x);
  if(type==='kite'||type==='manta')p[2]+=c.load*frame.D;
  if(type==='breach'&&c.state!=='flying')p[1]-=c.load*8;
  c.pos=frame.at(...p);
 };
 const press=c.press;c.press=()=>{if(c.state==='rest')c.started=c.time;press();};
 c.setRoute=()=> 'main';return c;
}
