import {operatingBand} from './couplings.ts';
import {pressure,tide,alignment,bridgeAngle} from './kinetics.mjs';
// The authored "showcase" player: plays any level through the machine's own
// press/release, making the safe choice at every mechanism. Used by Watch the
// Climb when there is no recording of the player's own run (and by the tests).
// It never touches saves.
export function autoPlay(r,{bend=.6,hold=2.3}={}){
 if(r.mode==='ready'||r.mode==='lost'){if(r.down)r.release();r.press();r.release();return;}
 if(r.showActive){
  const c=r.show;
  if(c.type==='chain'){
   if(c.state==='aim'){if(!r.down&&c.bend<.05)r.press();else if(r.down&&c.bend>=bend)r.release();}
   else if(c.state==='loaded'&&Math.abs(c.theta)<.05&&Math.abs(c.omega)<.15){r.press();r.release();}
   else if(r.down)r.release();
  }else if(c.type==='bubble'){
   if(c.state==='rest'&&!r.down)r.press();else if(c.state==='rising'&&c.timer>=hold)r.release();
  }else if(c.type==='brace'){
   const want=c.state==='wait'||(c.state==='cross'&&Math.abs(c.wind)>.3);
   if(want&&!r.down)r.press();else if(!want&&r.down)r.release();
  }else perform(r,c);
  return;
 }
 if(r.inside){
  const want=r.cfg.key==='tree'?(r.axis.roll||0)+r.axis.v*.3<.01:r.cfg.key==='peak'?!r.axis.wound:!r.down&&r.axis.v<.09;
  if(want)r.press();else r.release();
  return;
 }
 if(r.approaching){r.press();return;}
 if(r.mode!=='gate'){r.release();return;}
 if(r.waiting){r.release();return;}
 const x=r.phase;
 switch(r.gate.drive){
 case 'wheel':if(r.window){r.press();r.release();}break;
 case 'balance':case 'pump':case 'lift':if(x<.5)r.press();else r.release();break;
 case 'tap':case 'catch':if(r.flight?(!r.flight.caught&&x>.7):r.window){r.press();r.release();}break;
 }
}

function perform(r,c){
 const {type,x,v,phase,step,load,state}=c;
 let press=false;
 if(state==='live'||state==='rest'){
  switch(type){
   case 'auger':press=v<.35;break;
   case 'bloom':press=load<.73;break;
   case 'weave':case 'braid':press=step%2===0;break;
   case 'siphon':press=x<.51;break;
   case 'fork':press=r.down?x<.47:true;break;
   case 'concertina':press=x<.82;break;
   case 'samara':press=v<.36&&!r.down;break;
   case 'orrery':press=v>.15;break;
   case 'mill':case 'tide':{const [lo,hi]=operatingBand(type,step);press=load<(lo+hi)/2;break;}
   case 'chime':case 'valve':case 'quarry':case 'pecker':case 'shoal':press=phase>.8&&!r.down;break;
   case 'funicular':press=x<.92&&v<.69;break;
   case 'glacier':press=x<.69||!r.down;break;
   case 'tether':press=x<.87;break;
   case 'locks':press=load<.6||alignment(step,c.time)<.7;break;
   case 'kite':press=load+.28*v<.04;break;
   case 'cornice':press=load<.88||Math.abs(bridgeAngle(step,c.time))>.36;break;
   case 'labyrinth':press=load<pressure[step]-.05;break;
   case 'jelly':press=tide(step,c.time)>.74&&!r.down;break;
   case 'manta':press=phase>.5;break;
   case 'vortex':press=x<.8||(!r.down&&phase>.63&&x>.78);break;
   case 'breach':press=load<.68;break;
  }
 }
 if(press&&!r.down)r.press();else if(!press&&r.down)r.release();
}
