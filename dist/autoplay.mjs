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
  }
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
