// A centrepiece for every level, named after its stop on the journey. Each one
// sleeps until its level is cleared and then wakes: windows light, sails turn,
// trains run, the whale swims. While you play a level its landmark wakes the
// moment you finish, so every climb ends with something coming to life.
//
// Placement keeps every follow-camera sightline clear: on the Mountain and the
// Reef a landmark stands behind a rail of its own level (relief.mjs `clear`),
// and on the Redwood it hangs on the bark at the bearing furthest from that
// level's tracks. Decoration only: nothing collides with the marble.
import * as T from './vendor/three.module.min.js';
import {spine,bearing} from './terrain.mjs';
import {halo} from './artkit.mjs';
import {sculpt} from './relief.mjs';
import {trunkRadius} from './diorama.mjs';

const TAU=Math.PI*2;
export const LANDMARKS={
 tree:['Acorn Factory','Squirrel Express','Woodpecker Staircase','Spiderweb Trampoline','Mushroom Orchestra','Laundry Line','Honey Spill','Hollow Tree Labyrinth','Acorn Counterweight','Cuckoo Clock'],
 peak:['Lakeside Village','The Flour Mill','Rooftop Run','Alpine Railway','The Hanging Village','Frozen Waterfall','Avalanche Alley','Village Above the Clouds','The Ancient Monastery','The Summit Observatory'],
 reef:['The Tide Pools','Seashell Village','Jellyfish Gardens','The Coral Marketplace','Shipwreck Town','Octopus Workshop','The Great Whirlpool','Bioluminescent Caverns','The Whale Passage','The Pearl Palace']
};
// Footprint of each landmark (height, outward/sideways reach), used to find a clear spot.
const SIZE={tree:[24,12],peak:[46,22],reef:[44,22]};

const G={box:new T.BoxGeometry(1,1,1),ball:new T.SphereGeometry(1,16,12),dome:new T.SphereGeometry(1,16,8,0,TAU,0,Math.PI/2),cyl:new T.CylinderGeometry(1,1,1,16),cone:new T.ConeGeometry(1,1,12),roof:new T.ConeGeometry(1,1,4),ring:new T.TorusGeometry(1,.12,6,24),disc:new T.CircleGeometry(1,24)};
const std=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.7,flatShading:true,...o});
function put(kind,mat,p,s,g,r){const m=new T.Mesh(G[kind],mat);m.position.set(...p);if(typeof s==='number')m.scale.setScalar(s);else m.scale.set(...s);if(r)m.rotation.set(...r);g.add(m);return m;}
function rod(a,b,r,mat,g){const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A);const m=put('cyl',mat,A.clone().lerp(B,.5).toArray(),[r,d.length(),r],g);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return m;}

// Shared palette. `glow` materials brighten as a landmark wakes.
function kit(){
 const glow=(c)=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:0,roughness:.4});
 return {white:std(0xf3ead8),wood:std(0x7b4a2a),dark:std(0x3a2a22),roof:std(0x9a3a2a),slate:std(0x5a6478),stone:std(0x9a968c),snow:std(0xf4f9ff),brass:std(0xd9a441,{metalness:.7,roughness:.3,flatShading:false}),
  water:new T.MeshStandardMaterial({color:0x7fd8f0,roughness:.1,metalness:.1,transparent:true,opacity:.85}),
  ice:new T.MeshStandardMaterial({color:0xcff2ff,roughness:.1,transparent:true,opacity:.85}),
  pink:std(0xf6b8cc),coral:std(0xff7a6a),sand:std(0xf2dcae),teal:std(0x3fb8a8),violet:std(0x8a64d8),moss:std(0x5d8a34),red:std(0xc8402a),
  window:glow(0xffcf6a),lamp:glow(0xffb84a),cool:glow(0x8ff8ff),star:glow(0xfff2c0),pearl:new T.MeshStandardMaterial({color:0xfff6ee,emissive:0xffe6d0,emissiveIntensity:0,roughness:.15,metalness:.2}),
  jelly:new T.MeshStandardMaterial({color:0xd8c6ff,emissive:0xb090ff,emissiveIntensity:0,transparent:true,opacity:.6,depthWrite:false,side:T.DoubleSide})};
}
function chalet(M,g,p,s=1,rot=0){
 const h=new T.Group();h.position.set(...p);h.rotation.y=rot;h.scale.setScalar(s);g.add(h);
 put('box',M.white,[0,3,0],[8,6,6],h);const r=put('roof',M.roof,[0,8,0],[6.6,4,5.4],h);r.rotation.y=Math.PI/4;
 put('box',M.snow,[0,9.4,0],[4,.8,3],h);put('box',M.wood,[0,1.8,3.05],[1.8,3.6,.2],h);
 for(const x of [-2.4,2.4])put('box',M.window,[x,3.6,3.05],[1.4,1.4,.2],h);
 put('box',M.dark,[2.2,9,1],[1,3,1],h);return h;
}

// ---- builders: each returns update(t, wake) where wake goes 0 → 1 ----
const BUILD={
 tree:[
  (M,g)=>{ // Acorn Factory: a shed with a conveyor carrying acorns
   put('box',M.wood,[0,4,0],[12,8,8],g);put('roof',M.moss,[0,10,0],[9,4,7],g,[0,Math.PI/4,0]);put('box',M.window,[0,4,4.1],[3,2,.2],g);
   put('box',M.dark,[0,1,8],[16,1,3],g);const nuts=[];for(let k=0;k<5;k++)nuts.push(put('ball',M.wood,[0,2.4,8],[1.2,1.5,1.2],g));
   return (t,w)=>nuts.forEach((n,k)=>{n.position.x=-7+((k*3.2+t*3*w)%16);});
  },
  (M,g)=>{ // Squirrel Express: a little car on a rope between two posts
   rod([-10,0,4],[-10,16,4],.6,M.wood,g);rod([10,0,4],[10,16,4],.6,M.wood,g);rod([-10,15,4],[10,15,4],.15,M.dark,g);
   const car=new T.Group();g.add(car);put('box',M.red,[0,-3,0],[4,3,3],car);put('box',M.window,[0,-2.6,1.6],[2.4,1,.2],car);rod([0,-1.5,0],[0,0,0],.12,M.dark,car);
   return (t,w)=>{car.position.set(8.5*Math.sin(t*.7*w),15,4);};
  },
  (M,g)=>{ // Woodpecker Staircase: planks spiral round the bark, a woodpecker taps
   for(let k=0;k<7;k++){const a=k*.5;put('box',M.wood,[Math.sin(a)*4,k*3,Math.cos(a)*4+2],[6,.8,3],g,[0,a,0]);}
   const bird=new T.Group();bird.position.set(0,20,3);g.add(bird);put('ball',M.dark,[0,0,0],[1.6,2.2,1.6],bird);put('ball',M.red,[0,1.8,.4],1,bird);put('cone',M.brass,[0,1.6,1.6],[.4,1.6,.4],bird,[Math.PI/2,0,0]);
   return (t,w)=>{bird.rotation.x=w*.35*Math.max(0,Math.sin(t*14))*(Math.sin(t*.8)>0?1:0);};
  },
  (M,g)=>{ // Spiderweb Trampoline: a web between twigs with a bouncing dew drop
   const web=new T.Group();web.position.set(0,10,5);g.add(web);
   for(let k=0;k<8;k++){const a=k/8*TAU;rod([0,0,0],[Math.cos(a)*9,Math.sin(a)*9,0],.08,M.white,web);}
   for(const r of [3,6,8.5]){const ring=put('ring',M.white,[0,0,0],[r,r,r],web);}
   const drop=put('ball',M.cool,[0,0,2],1.3,web);
   return (t,w)=>{const b=Math.abs(Math.sin(t*2.4));drop.position.z=1.5+b*7*w;web.scale.z=1-.25*w*(1-b);};
  },
  (M,g)=>{ // Mushroom Orchestra: caps that pulse like drums
   const caps=[];for(let k=0;k<5;k++){const x=(k-2)*4.2,h=4+(k%3)*2;rod([x,0,4],[x,h,4],.6,M.white,g);caps.push(put('dome',[M.red,M.coral,M.lamp,M.red,M.coral][k],[x,h,4],[2.4,1.4,2.4],g));}
   return (t,w)=>caps.forEach((c,k)=>{const beat=Math.max(0,Math.sin(t*4-k*1.3));c.scale.y=1.4*(1+.35*beat*w);});
  },
  (M,g)=>{ // Laundry Line: clothes swing on a line between two twigs
   rod([-11,8,4],[11,8,4],.12,M.white,g);rod([-11,0,4],[-11,9,4],.5,M.wood,g);rod([11,0,4],[11,9,4],.5,M.wood,g);
   const cloth=[M.red,M.teal,M.violet,M.white,M.lamp].map((m,k)=>{const c=new T.Group();c.position.set(-8+k*4,8,4);g.add(c);put('box',m,[0,-2,0],[2.6,3.6,.2],c);return c;});
   return (t,w)=>cloth.forEach((c,k)=>{c.rotation.x=(.15+.3*w)*Math.sin(t*2+k);});
  },
  (M,g)=>{ // Honey Spill: a honeycomb that drips glowing honey
   for(let k=0;k<7;k++){const a=k/6*TAU,r=k?3.6:0;put('cyl',M.lamp,[Math.cos(a)*r,10+Math.sin(a)*r,3],[2,1.6,2],g,[Math.PI/2,0,Math.PI/6]);}
   const drips=[0,1,2].map(k=>put('ball',M.lamp,[-2+k*2,6,4],[.6,1.1,.6],g));
   return (t,w)=>drips.forEach((d,k)=>{const f=((t*.5+k*.33)%1);d.position.y=6-f*8*w;d.visible=w>.05;});
  },
  (M,g)=>{ // Hollow Tree Labyrinth: lantern-lit doorways in a knot of bark
   put('ball',M.wood,[0,8,0],[9,9,6],g);const doors=[];
   for(let k=0;k<5;k++){const a=-1+k*.5,p=[Math.sin(a)*6,4+(k%2)*6,Math.cos(a)*5];put('ring',M.brass,p,[1.6,2.2,1.6],g,[0,a,0]);doors.push(put('disc',M.window,[p[0],p[1],p[2]+.1],[1.4,2,1],g,[0,a,0]));}
   return (t,w)=>doors.forEach((d,k)=>d.scale.y=2*(.6+.4*w*(.5+.5*Math.sin(t*2+k))));
  },
  (M,g)=>{ // Acorn Counterweight: a pulley with an acorn weight that bobs
   const wheel=put('ring',M.brass,[0,16,4],[3,3,3],g);rod([0,16,4],[0,8,4],.08,M.dark,g);
   const nut=put('ball',M.wood,[0,6,4],[2.4,3,2.4],g);put('dome',M.moss,[0,8,4],[2.6,1.4,2.6],g);
   return (t,w)=>{nut.position.y=6+3*w*Math.sin(t*1.2);wheel.rotation.z=t*w;};
  },
  (M,g)=>{ // Cuckoo Clock: the clock-tower finale, hands turn and the bird calls
   put('box',M.wood,[0,10,0],[12,18,6],g);put('roof',M.roof,[0,22,0],[10,6,6],g,[0,Math.PI/4,0]);
   const face=put('cyl',M.white,[0,12,3.2],[4.4,.4,4.4],g,[Math.PI/2,0,0]);void face;
   const hour=put('box',M.dark,[0,12,3.6],[.5,3,.2],g),minute=put('box',M.dark,[0,12,3.7],[.35,4,.2],g);
   const bird=put('ball',M.lamp,[0,18.5,3],1.2,g);
   return (t,w)=>{minute.rotation.z=-t*.5*w;hour.rotation.z=-t*.04*w;minute.position.set(Math.sin(-minute.rotation.z)*1.8,12+Math.cos(minute.rotation.z)*1.8,3.7);hour.position.set(Math.sin(-hour.rotation.z)*1.3,12+Math.cos(hour.rotation.z)*1.3,3.6);bird.position.z=3+w*2.5*Math.max(0,Math.sin(t*.9))**8;};
  }
 ],
 peak:[
  (M,g)=>{ // Lakeside Village: a pond with chalets around it
   put('cyl',M.water,[0,.6,8],[14,.6,9],g);const homes=[chalet(M,g,[-12,0,-2],.9,.2),chalet(M,g,[3,0,-6],1,0),chalet(M,g,[15,0,0],.85,-.3)];
   const smoke=homes.map(h=>{const s=put('ball',M.snow,[h.position.x+2,12,h.position.z+1],1.6,g);return s;});
   return (t,w)=>smoke.forEach((s,k)=>{const f=(t*.3+k*.33)%1;s.position.y=11+f*10;s.scale.setScalar((1+f*2)*w);});
  },
  (M,g)=>{ // The Flour Mill: a windmill whose sails turn
   put('cyl',M.white,[0,10,0],[5,20,5],g);put('cone',M.roof,[0,23,0],[6,6,6],g);put('box',M.window,[0,8,5],[2,3,.3],g);
   const hub=new T.Group();hub.position.set(0,18,5.6);g.add(hub);
   for(let k=0;k<4;k++){const s=new T.Group();s.rotation.z=k*Math.PI/2;hub.add(s);put('box',M.wood,[0,7,0],[.5,14,.4],s);put('box',M.white,[1.6,8,0],[3,11,.2],s);}
   return (t,w)=>{hub.rotation.z=-t*1.2*w;};
  },
  (M,g)=>{ // Rooftop Run: chalets stepped up the terrace
   chalet(M,g,[-10,0,2],.9,.1);chalet(M,g,[0,4,-2],1,0);chalet(M,g,[10,8,-5],.95,-.15);
   const flags=[0,1,2].map(k=>put('box',[M.red,M.lamp,M.teal][k],[-10+k*10,14+k*4,3-k*3],[2,1.2,.1],g));
   return (t,w)=>flags.forEach((f,k)=>f.rotation.y=w*.6*Math.sin(t*3+k));
  },
  (M,g)=>{ // Alpine Railway: a little train runs round a loop of track
   const loop=put('ring',M.dark,[0,1,0],[13,13,13],g,[Math.PI/2,0,0]);void loop;
   put('box',M.white,[0,3,-12],[8,6,4],g);put('roof',M.roof,[0,7.5,-12],[6,3,4],g,[0,Math.PI/4,0]);put('box',M.window,[0,3,-9.9],[4,1.4,.2],g);
   const cars=[0,1,2].map(k=>{const c=new T.Group();g.add(c);put('box',k?M.slate:M.red,[0,2,0],[4,3,2.6],c);if(!k)put('cyl',M.dark,[1.4,4.4,0],[.7,2,.7],c);put('box',M.window,[0,2.6,1.35],[2.6,.9,.1],c);return c;});
   return (t,w)=>cars.forEach((c,k)=>{const a=t*.6*w-k*.36;c.position.set(Math.cos(a)*13,0,Math.sin(a)*13);c.rotation.y=-a;});
  },
  (M,g)=>{ // The Hanging Village: houses on stilts, joined by rope bridges
   const homes=[[-12,6,0],[0,10,-3],[12,6,0]];homes.forEach(([x,y,z],k)=>{chalet(M,g,[x,y,z],.75,(k-1)*.2);for(const d of [-2.5,2.5])rod([x+d,0,z+2],[x+d,y,z+2],.4,M.wood,g);});
   const bridges=[];for(let k=0;k<2;k++){const a=homes[k],b=homes[k+1];bridges.push(rod([a[0]+3,a[1]+1,a[2]+3],[b[0]-3,b[1]+1,b[2]+3],.15,M.wood,g));}
   const lamps=homes.map(([x,y,z])=>put('ball',M.lamp,[x,y+1,z+5],.8,g));
   return (t,w)=>lamps.forEach((l,k)=>l.position.y=homes[k][1]+1+.4*w*Math.sin(t*2+k));
  },
  (M,g)=>{ // Frozen Waterfall: an ice curtain that shimmers awake
   const curtain=[];for(let k=0;k<11;k++){const x=(k-5)*2.4,h=14+((k*7)%5)*3;curtain.push(put('cone',M.ice,[x,24-h/2,2],[1.4,h,1.4],g,[Math.PI,0,0]));}
   put('box',M.stone,[0,25,0],[30,3,6],g);put('cyl',M.ice,[0,1,4],[12,1,5],g);
   return (t,w)=>{M.ice.emissive.setHex(0x59e7ff);M.ice.emissiveIntensity=w*(.25+.2*Math.sin(t*2));};
  },
  (M,g)=>{ // Avalanche Alley: a snow chute where snowballs roll down
   rod([-14,26,0],[14,0,0],3,M.snow,g);put('box',M.wood,[-16,26,0],[5,4,5],g);
   const balls=[0,1,2].map(k=>put('ball',M.snow,[0,0,0],1.8+k*.5,g));
   return (t,w)=>balls.forEach((b,k)=>{const f=(t*.25+k*.33)%1;b.position.set(-14+f*28,28-f*26,0);b.visible=w>.05;b.rotation.z=-f*20;});
  },
  (M,g)=>{ // Village Above the Clouds: chalets on a ledge over drifting cloud
   chalet(M,g,[-7,6,-2],.8,.2);chalet(M,g,[8,8,-3],.85,-.2);put('box',M.stone,[0,4,-2],[30,4,12],g);
   const clouds=[];for(let k=0;k<6;k++)clouds.push(put('ball',M.snow,[(k-2.5)*7,0,4],[5,2.6,4],g));
   return (t,w)=>clouds.forEach((c,k)=>{c.position.x=(k-2.5)*7+3*Math.sin(t*.3+k);c.position.y=w*(1+Math.sin(t*.5+k));});
  },
  (M,g)=>{ // The Ancient Monastery: a temple of stacked roofs with prayer flags
   for(let k=0;k<3;k++){const s=10-k*2.6;put('box',k?M.white:M.stone,[0,3+k*7,0],[s,6,s*.8],g);put('roof',M.red,[0,7.4+k*7,0],[s*.8,3,s*.7],g,[0,Math.PI/4,0]);}
   put('ball',M.brass,[0,27,0],1.4,g);put('box',M.window,[0,3,4.2],[3,3.6,.2],g);
   const flags=[];for(let k=0;k<9;k++)flags.push(put('box',[M.red,M.lamp,M.teal,M.white,M.violet][k%5],[-16+k*4,16-Math.abs(k-4)*.8,4],[2,2.4,.1],g));
   rod([-17,17,4],[17,17,4],.08,M.dark,g);
   return (t,w)=>flags.forEach((f,k)=>f.rotation.x=w*.5*Math.sin(t*3+k*.7));
  },
  (M,g)=>{ // The Summit Observatory: a dome that turns to the stars
   put('cyl',M.white,[0,4,0],[9,8,9],g);const dome=new T.Group();dome.position.y=8;g.add(dome);
   put('dome',M.brass,[0,0,0],8.6,dome);put('box',M.dark,[0,4,4],[2.6,8,4],dome);
   const scope=rod([0,2,0],[0,9,6],1,M.slate,dome);void scope;
   const stars=[];for(let k=0;k<14;k++){const a=k/14*TAU;stars.push(put('ball',M.star,[Math.cos(a)*(18+k%3*5),18+((k*5)%7)*3,Math.sin(a)*(18+k%3*5)],.5+.2*(k%3),g));}
   return (t,w)=>{dome.rotation.y=t*.15*w;stars.forEach((s,k)=>{s.visible=w>.05;s.scale.setScalar((.5+.4*Math.sin(t*3+k))*w);});};
  }
 ],
 reef:[
  (M,g)=>{ // The Tide Pools: rock rings holding pools and starfish
   const stars=[];for(let k=0;k<3;k++){const x=(k-1)*13;put('ring',M.stone,[x,1,0],[6,6,10],g,[Math.PI/2,0,0]);put('cyl',M.water,[x,.8,0],[5.6,.6,5.6],g);stars.push(put('cone',M.coral,[x+2,1.6,1],[1.2,.5,1.2],g));}
   return (t,w)=>stars.forEach((s,k)=>s.rotation.y=t*.4*w+k);
  },
  (M,g)=>{ // Seashell Village: spiral shell houses with glowing doors
   const doors=[];[[-11,0,0,1],[0,0,-4,1.3],[11,0,0,1]].forEach(([x,y,z,s])=>{const c=put('cone',M.pink,[x,y+7*s,z],[5*s,14*s,5*s],g);c.rotation.y=x*.1;put('ring',M.sand,[x,y+3*s,z+4*s],[2*s,2*s,2*s],g);doors.push(put('disc',M.cool,[x,y+3*s,z+4.1*s],[1.8*s,1.8*s,1],g));});
   return (t,w)=>doors.forEach((d,k)=>d.scale.setScalar(1.8*(.8+.2*Math.sin(t*2+k))));
  },
  (M,g)=>{ // Jellyfish Gardens: a drift of glowing jellies
   const jellies=[];for(let k=0;k<6;k++){const j=new T.Group();g.add(j);put('dome',M.jelly,[0,0,0],[4,3.4,4],j);for(let n=0;n<5;n++){const a=n/5*TAU;rod([Math.cos(a)*2.4,0,Math.sin(a)*2.4],[Math.cos(a)*2,-8,Math.sin(a)*2],.12,M.jelly,j);}jellies.push(j);}
   return (t,w)=>jellies.forEach((j,k)=>{j.position.set((k-2.5)*7,10+k%2*8+3*Math.sin(t*.8+k)*(.3+w),2*Math.cos(k));j.scale.y=1+.15*Math.sin(t*2.4+k)*w;});
  },
  (M,g)=>{ // The Coral Marketplace: stalls with striped awnings and lanterns
   const lamps=[];for(let k=0;k<3;k++){const x=(k-1)*12;put('box',M.sand,[x,3,0],[9,6,6],g);put('box',[M.coral,M.teal,M.violet][k],[x,7.4,2],[10,.5,8],g,[.25,0,0]);lamps.push(put('ball',M.lamp,[x,6,4.6],.9,g));put('ball',M.lamp,[x-2,6.6,0],.7,g);}
   return (t,w)=>lamps.forEach((l,k)=>l.position.y=6+.4*Math.sin(t*1.5+k)*w);
  },
  (M,g)=>{ // Shipwreck Town: a sunken hull with lit portholes, now a home
   const hull=put('cyl',M.wood,[0,6,0],[7,30,7],g,[0,0,Math.PI/2+.12]);hull.scale.set(7,30,5);
   rod([2,8,0],[5,30,0],.7,M.wood,g);put('box',M.white,[6,24,0],[.3,10,9],g,[0,0,.12]);
   const ports=[];for(let k=0;k<5;k++)ports.push(put('cyl',M.window,[-10+k*5,6+k*.6,5],[1,.3,1],g,[Math.PI/2,0,0]));
   return (t,w)=>{};
  },
  (M,g)=>{ // Octopus Workshop: an octopus turning a big brass gear
   const head=put('ball',M.coral,[0,12,0],[5,6,5],g);void head;for(const x of [-2,2])put('ball',M.white,[x,13,4.4],1,g);
   const arms=[];for(let k=0;k<8;k++){const a=k/8*TAU,arm=new T.Group();arm.position.set(0,7,0);arm.rotation.y=a;g.add(arm);for(let n=0;n<4;n++)put('ball',M.coral,[0,-n*1.2,2+n*2],[1.4-n*.25,1.4-n*.25,1.6],arm);arms.push(arm);}
   const gear=new T.Group();gear.position.set(10,10,2);g.add(gear);put('ring',M.brass,[0,0,0],[6,6,10],gear);for(let k=0;k<10;k++){const a=k/10*TAU;put('box',M.brass,[Math.cos(a)*6.6,Math.sin(a)*6.6,0],[1.4,1.4,1.2],gear,[0,0,a]);}
   return (t,w)=>{gear.rotation.z=t*.8*w;arms.forEach((a,k)=>a.rotation.x=.2*Math.sin(t*1.6+k)*(.3+w));};
  },
  (M,g)=>{ // The Great Whirlpool: rings of current spinning down
   const rings=[];for(let k=0;k<6;k++){const r=4+k*2.6;rings.push(put('ring',M.cool,[0,4+k*3,0],[r,r,r],g,[Math.PI/2,0,0]));}
   const bits=[];for(let k=0;k<16;k++)bits.push(put('ball',M.sand,[0,0,0],.6,g));
   return (t,w)=>{rings.forEach((r,k)=>r.rotation.z=t*(1.5-k*.2)*(.2+w));bits.forEach((b,k)=>{const f=(t*.2+k/16)%1,a=f*TAU*3+k;b.position.set(Math.cos(a)*(4+f*14),4+f*16,Math.sin(a)*(4+f*14));});};
  },
  (M,g)=>{ // Bioluminescent Caverns: glowing caps and polyps pulse in the dark
   put('dome',M.violet,[0,0,0],[16,14,10],g);const glows=[];
   for(let k=0;k<12;k++){const a=-1.2+k*.22,p=[Math.sin(a)*14,2+((k*5)%9),Math.cos(a)*9];glows.push(put('ball',k%2?M.cool:M.jelly,p,.9+.3*(k%3),g));}
   return (t,w)=>glows.forEach((s,k)=>s.scale.setScalar((.9+.3*(k%3))*(.6+.5*w*(.5+.5*Math.sin(t*2.6+k)))));
  },
  null, // The Whale Passage is built separately: the whale circles the whole reef.
  (M,g)=>{ // The Pearl Palace: domes and spires around a giant pearl
   for(const [x,s] of [[-12,1],[0,1.4],[12,1]]){put('cyl',M.pink,[x,5*s,0],[4*s,10*s,4*s],g);put('dome',M.sand,[x,10*s,0],4.4*s,g);put('cone',M.brass,[x,13.5*s,0],[.8*s,4*s,.8*s],g);}
   const pearl=put('ball',M.pearl,[0,26,3],4.2,g);
   return (t,w)=>{pearl.position.y=26+1.2*Math.sin(t*.9);};
  }
 ]
};

// Find a spot on the open face above one of the level's own rails, where the
// player sees it while rolling, half set into the rock and clear of every sightline.
function faceSpot(F,i,h,w,prefer=.5){
 const own=F.samples.filter(q=>q.i===i&&q.bench!==undefined&&q.p.length);
 if(!own.length)return null;
 const mid=Math.floor(own.length*prefer),order=own.map((q,k)=>[Math.abs(k-mid),q]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
 for(let n=0;n<order.length;n+=3){
  const q=order[n];
  for(const dy of [48,64,36,84,104])for(const da of [0,.025,-.025,.05,-.05]){
   const th=q.th+da,y=q.y+dy,r=F.rAt(th,y)-w*.35;
   if(r<30)continue;
   if(F.clear(th,r,y-40,h+40,w))return {th,r,y};
  }
 }
 return null;
}
function treeSpot(cfg,i){
 // The bearing at the middle of the level that stays furthest from its tracks.
 const s=cfg.stages[i];let best=0,score=-1;
 for(let n=0;n<72;n++){const a=n*5*Math.PI/180;let c=9;for(const p of s.paths.flat()){let d=Math.abs(bearing('tree',p)-a)%TAU;if(d>Math.PI)d=TAU-d;c=Math.min(c,d);}if(c>score){score=c;best=a;}}
 const y=s.low+52,R=trunkRadius(y);return {th:best,r:R-1,y};
}

export function buildLandmarks(key,cfg,S){
 const root=new T.Group();root.name='landmarks';S.add(root);
 const F=key==='tree'?null:sculpt(key,cfg),[h,w]=SIZE[key],marks=[];
 LANDMARKS[key].forEach((name,i)=>{
  const build=BUILD[key][i];if(!build)return;
  const M=kit();
  const spot=key==='tree'?treeSpot(cfg,i):faceSpot(F,i,h,w,i===9?.8:.5);
  if(!spot)return;
  const [cx,cz]=spine(key,spot.y),g=new T.Group();g.name=name;
  g.position.set(cx+Math.sin(spot.th)*spot.r,spot.y,cz+Math.cos(spot.th)*spot.r);g.rotation.y=spot.th;
  if(key==='tree')g.scale.setScalar(.8);
  // A footing of the world's own stone carries the building down into the slope.
  else put('box',std(key==='peak'?0x8d8f93:0xd48aa6),[0,-21,-w*.15],[w*1.75,42,w*1.5],g);
  root.add(g);
  const update=build(M,g),light=halo(key==='reef'?0x9ff6ff:0xffc86a,key==='tree'?30:60,.0);light.position.y=key==='tree'?10:16;g.add(light);
  marks.push({i,name,g,update,light,wake:0,glows:[M.window,M.lamp,M.cool,M.star,M.pearl,M.jelly]});
 });
 if(key==='reef'){
  const M=kit();
  // The Whale Passage: a whale circles the reef far outside every camera position.
  const g=new T.Group();g.name='The Whale Passage';root.add(g);
  const body=std(0x4a6a9a),belly=std(0xdfe8f0);
  put('ball',body,[0,0,0],[14,11,40],g);put('ball',belly,[0,-4,2],[11,7,34],g);
  const tail=new T.Group();tail.position.z=-40;g.add(tail);put('box',body,[0,0,-6],[26,2,9],tail);
  for(const x of [-12,12])put('box',body,[x,-5,8],[14,1.5,7],g,[0,0,x>0?-.4:.4]);
  for(const x of [-8,8])put('ball',M.dark,[x,3,24],1.4,g);
  marks.push({i:8,name:'The Whale Passage',g,light:null,wake:0,glows:[],update:(t,wk)=>{
   const a=t*.05,R=1500,y=1180+60*Math.sin(t*.2);
   g.position.set(Math.cos(a)*R,y,Math.sin(a)*R);g.rotation.y=-a;tail.rotation.x=.35*Math.sin(t*1.4);g.visible=wk>.05;g.scale.setScalar(.4+.6*wk);
  }});
 }
 let done=()=>false;
 return {root,marks,names:LANDMARKS[key],
  setProgress(fn){done=fn;},
  update(t,s,run){
   for(const m of marks){
    const on=done(m.i)||(s&&s.index===m.i&&run?.mode==='won')?1:0;
    m.wake+=(on-m.wake)*.04;if(Math.abs(on-m.wake)<.002)m.wake=on;
    m.update(t,m.wake);if(m.light?.material)m.light.material.opacity=.55*m.wake;
    for(const g of m.glows)g.emissiveIntensity=.15+1.2*m.wake;
   }
  }};
}
