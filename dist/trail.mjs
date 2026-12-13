export const levels={
 tree:{name:'Redwood Heart',tone:0xb8f89b,finish:'You reached the pool beneath the roots.',intro:'Follow the sap trail from the canopy into the hollow redwood.',paths:[
 [[-146,326,6],[-154,315,47],[-107,300,85],[-56,276,76]],
 [[-56,276,76],[-18,318,62],[20,309,38],[48,229,55],[80,210,58]],
 [[80,252,58],[124,247,68],[128,207,92],[84,175,104],[9,120,94],[-50,99,79]],
 [[-50,99,79],[-86,125,93],[-121,99,110],[-115,57,117],[-65,33,112],[16,21,95]]
 ],gates:[
 {type:'tap',label:'Flick fern',tip:'Flick the fern when its ring lights up.',period:2.5,good:[.23,.59],kind:'spring'},
 {type:'hold',label:'Raise seed pod',tip:'Hold to raise the seed pod. Release in the glowing band.',delta:[0,82,0],good:[.40,.62],kind:'pod'},
 {type:'tap',label:'Tip mushroom',tip:'Tip the mushroom when its cap points toward the root chute.',period:2.9,good:[.41,.71],kind:'cap'}]},
 peak:{name:'Glacier Pass',tone:0x99e8ff,finish:'The marble reached the glacier lake.',intro:'Cross the ravine and find the route behind the waterfall.',paths:[
 [[-115,342,18],[-113,332,52],[-80,310,54],[-53,278,63]],
 [[-8,312,63],[33,304,70],[68,271,72],[101,215,52],[97,185,67]],
 [[97,185,67],[77,203,79],[40,163,98],[12,127,103],[-53,95,61]],
 [[-53,132,23],[-88,119,4],[-87,83,-42],[-48,65,-87],[4,34,-111],[85,22,-91]]
 ],gates:[
 {type:'hold',label:'Raise ice bridge',tip:'Hold to lift the ice bridge. Release when it meets the high ledge.',delta:[88,67,0],good:[.41,.61],kind:'ice'},
 {type:'tap',label:'Open snow gate',tip:'Tap when the snow gate clears the cliff chute.',period:3.1,good:[.43,.72],kind:'gate'},
 {type:'hold',label:'Ride the updraft',tip:'Hold the updraft. Release in the band to enter the waterfall tunnel.',delta:[0,74,-76],good:[.37,.62],kind:'gust'}]},
 reef:{name:'Pearl Current',tone:0xffaee2,finish:'You landed in the pearl bed.',intro:'Follow the current through coral, kelp, and a giant clam.',paths:[
 [[-129,289,-6],[-154,275,25],[-150,214,61],[-103,172,78]],
 [[-58,238,63],[-12,253,55],[42,227,69],[87,195,81],[104,145,68]],
 [[104,145,68],[112,160,111],[77,141,124],[33,106,110],[-13,85,75]],
 [[-13,85,75],[-55,107,81],[-83,77,89],[-68,43,101],[-23,20,110]]
 ],gates:[
 {type:'hold',label:'Inflate bubble',tip:'Hold to float the bubble. Release when it lines up with the coral chute.',delta:[88,130,-30],good:[.40,.62],kind:'bubble'},
 {type:'tap',label:'Flick kelp',tip:'Flick the kelp when it swings toward the pearl bed.',period:2.75,good:[.35,.66],kind:'kelp'},
 {type:'tap',label:'Drop into clam',tip:'Drop the marble when the giant clam opens wide.',period:3.2,good:[.48,.77],kind:'clam'}]}
};
const extensions={
 tree:{ checkpoint:'Canopy cleared. Next: the hollow and the roots.', paths:[
 [[-50,99,79],[-90,128,86],[-139,96,61],[-157,81,7],[-148,77,-31],[-139,74,-55]],
 [[-119,116,-73],[-154,113,-92],[-102,97,-124],[-22,87,-132],[57,74,-121]],
 [[57,74,-121],[93,119,-134],[135,103,-113],[161,73,-64],[149,41,11]],
 [[125,65,64],[99,61,104],[53,38,121],[30,20,112],[16,21,95]]
 ],gates:[
 {type:'hold',label:'Raise sap basket',tip:'Bring the sap basket up to the tunnel window, then release.',delta:[38,82,-35],good:[.39,.63],kind:'sap'},
 {type:'tap',label:'Swing pinecone',tip:'Tap when the pendulum’s ring lights to swing the marble over the roots.',period:2.8,good:[.33,.68],kind:'pine'},
 {type:'hold',label:'Ride leaf ferry',tip:'Hold the leaf ferry across the creek. Release at the bright landing.',delta:[-47,47,104],good:[.40,.63],kind:'leaf'}]},
 peak:{checkpoint:'Ravine crossed. Next: the far side of the glacier.',paths:[
 [[-53,132,23],[-92,125,14],[-119,104,-41],[-134,73,-86],[-105,53,-115]],
 [[-105,53,-115],[-80,98,-145],[-31,84,-153],[41,70,-143],[72,58,-116]],
 [[107,96,-108],[133,87,-102],[158,76,-75],[168,60,-20],[155,44,23]],
 [[132,59,66],[107,54,90],[75,34,94],[54,22,74]]
 ],gates:[
 {type:'tap',label:'Flip ice shelf',tip:'Flip the ice shelf as it levels out above the far ravine.',period:3.25,good:[.31,.66],kind:'shelf'},
 {type:'hold',label:'Raise glacier lift',tip:'Lift the floating ice up to the pass and release in the band.',delta:[67,75,16],good:[.40,.62],kind:'glacier'},
 {type:'hold',label:'Catch the meltwater',tip:'Ride the current around the cliff. Let go at the lit outlet.',delta:[-45,29,85],good:[.39,.63],kind:'melt'}]},
 reef:{checkpoint:'Past the first coral garden. Next: the deep reef.',paths:[
 [[-13,85,75],[-64,105,95],[-113,77,104],[-150,56,71],[-143,44,23]],
 [[-137,109,-17],[-157,106,-47],[-142,98,-100],[-81,79,-133],[1,63,-126]],
 [[1,63,-126],[38,102,-143],[91,90,-130],[132,62,-93],[148,41,-37]],
 [[126,71,25],[136,62,64],[99,44,104],[47,24,125],[-23,20,110]]
 ],gates:[
 {type:'hold',label:'Lift moon jelly',tip:'Hold the moon jelly to lift the marble. Let go at the higher coral shelf.',delta:[12,128,-79],good:[.40,.62],kind:'jelly'},
 {type:'tap',label:'Pulse anemone',tip:'Tap in time with the glowing anemone to send the marble around the reef.',period:2.9,good:[.33,.69],kind:'anemone'},
 {type:'hold',label:'Catch the ray',tip:'Hold to glide on the ray. Release when it reaches the pearl channel.',delta:[-44,59,121],good:[.39,.64],kind:'ray'}]}
};
for(const [k,x] of Object.entries(extensions)){
 levels[k].paths.splice(3,1,...x.paths);
 levels[k].gates.push(...x.gates);
 levels[k].checkpoint=x.checkpoint;
}
levels.reef.finish='You reached the pearl bed after circling the deep reef.';


export const mix=(a,b,t)=>a+(b-a)*t;
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const move=(p,q,t)=>p.map((x,i)=>mix(x,q[i],t));
export const add=(p,q,k=1)=>p.map((x,i)=>x+q[i]*k);
export function sample(path,t){
 const n=path.length-1, w=clamp(t)*n, i=Math.min(n-1,Math.floor(w)), j=w-i;
 const a=path[Math.max(0,i-1)],b=path[i],c=path[i+1],d=path[Math.min(n,i+2)];
 return a.map((_,k)=>.5*((2*b[k])+(-a[k]+c[k])*j+(2*a[k]-5*b[k]+4*c[k]-d[k])*j*j+(-a[k]+3*b[k]-3*c[k]+d[k])*j*j*j));
}
function buildArc(path){
 const N=144,dist=[0];let prev=sample(path,0);
 for(let i=1;i<=N;i++){
  const at=sample(path,i/N);
  dist.push(dist[i-1]+Math.hypot(...at.map((x,k)=>x-prev[k])));prev=at;
 }
 return {dist,length:dist[N],N};
}
export function pointAt(path,arc,f){
 const {dist,length,N}=arc;
 if(f<=0)return path[0].slice();if(f>=1)return path.at(-1).slice();
 let a=0,b=N;const target=f*length;
 while(b-a>1){const mid=(a+b)>>1;if(dist[mid]<target)a=mid;else b=mid;}
 return sample(path,(a+(target-dist[a])/(dist[b]-dist[a]||1))/N);
}
export class Run{
 constructor(config){this.cfg=config;this.arcs=config.paths.map(buildArc);this.reset();}
 reset(){this.mode='ready';this.segment=0;this.checkpoint=0;this.usedCheckpoint=false;this.age=0;this.elapsed=0;this.charge=0;this.held=false;this.pos=this.cfg.paths[0][0].slice();this.offset=null;this.reason='';this.action=null;}
 get gate(){return this.cfg.gates[this.segment];}
 get phase(){return this.gate?.type==='tap'?(this.age/this.gate.period)%1:this.charge;}
 get window(){return this.mode==='gate'&&this.phase>=this.gate.good[0]&&this.phase<=this.gate.good[1];}
 enter(mode){this.mode=mode;this.age=0;}
 press(){
  if(this.mode==='lost'&&this.checkpoint){
   this.segment=this.checkpoint;this.pos=this.cfg.paths[this.segment][0].slice();this.offset=null;this.action=null;
   this.held=false;this.charge=0;this.usedCheckpoint=true;this.enter('travel');return;
  }
  if(['ready','lost','won'].includes(this.mode)){this.reset();this.enter('travel');return;}
  if(this.mode!=='gate')return;
  if(this.gate.type==='hold'){this.held=true;return;}
  this.window?this.pass():this.fail('Missed the opening. Wait for the bright ring before tapping.');
 }
 release(cancel=false){
  if(this.mode!=='gate'||!this.held)return;
  this.held=false;
  if(cancel){this.charge=0;this.pos=this.cfg.paths[this.segment].at(-1).slice();return;}
  this.window?this.pass():this.fail(this.charge<this.gate.good[0]?'Released too soon. Hold until the ring lights up.':'Released too late. Let go while the ring is lit.');
 }
 fail(reason){this.reason=reason;this.held=false;this.fall=this.pos.slice();this.enter('fall');}
 pass(){
  const old=this.segment;
  this.offset=this.pos.map((x,i)=>x-this.cfg.paths[old+1][0][i]);this.action={gate:old,age:0,value:this.phase};
  this.segment++;if(this.segment===(this.cfg.checkpointAt??3)&&this.cfg.gates.length>3)this.checkpoint=this.segment;this.held=false;this.enter('travel');
 }
 tick(dt){
  if(!Number.isFinite(dt)||dt<=0)return;
  dt=Math.min(dt,.05);this.age+=dt;if(this.action)this.action.age+=dt;
  if(this.mode==='travel'){
   this.elapsed+=dt;
   const path=this.cfg.paths[this.segment],arc=this.arcs[this.segment];
   const duration=clamp(arc.length/(this.cfg.speed||112),1.22,3.75),f=clamp(this.age/duration);
   const eased=f*f*(3-2*f), distance=mix(f,eased,.28);
   this.pos=pointAt(path,arc,distance);
   if(this.offset&&f<.29)this.pos=add(this.pos,this.offset,(1-f/.29)**2);
   if(f>=1){
    if(this.segment===this.cfg.paths.length-1){this.enter('won');return;}
    this.charge=0;this.enter('gate');
   }
  }else if(this.mode==='gate'){
   this.elapsed+=dt;
   if(this.held)this.charge=clamp(this.charge+dt*.49);
   if(this.gate.type==='hold')this.pos=add(this.cfg.paths[this.segment].at(-1),this.gate.delta,this.charge);
   if(this.held&&this.charge>=1)this.fail('Too far. Release the moment the ring lights up.');
  }else if(this.mode==='fall'){
   this.pos=add(this.fall,[this.fall[0]>0?30:-30,0,42],this.age);this.pos[1]-=275*this.age*this.age;
   if(this.pos[1]<(this.cfg.fallFloor??-15))this.enter('lost');
  }
 }
}

// Each landing is also the departure point of the next climb.
const climbs={
 tree:[['Root Hollow','Sapwood Spiral','Redwood Crown'],[24,134,252,393],['cap sap spring','pod pine leaf','spring leaf pine']],
 peak:[['Meltwater Basin','Icefall','Summit Ridge'],[26,143,267,398],['melt shelf ice','gate glacier shelf','gust gate glacier']],
 reef:[['Pearl Bed','Kelp Forest','Sunlit Coral'],[26,118,219,330],['clam jelly kelp','bubble kelp ray','anemone ray bubble']]
};
export function climb(key,index){
 const [names,h,kinds]=climbs[key],base=levels[key],y=h[index],rise=h[index+1]-y;
 const side=index===1?-1:1, width={tree:86,peak:96,reef:91}[key];
 const z=key==='reef'?142:120;
 const land=i=>[i===3?{tree:-28,peak:0,reef:45}[key]:(i%2?1:-1)*width,h[i],i===3?57:z];
 const point=(x,dy,d)=>[side*x,y+dy,z+d];
 const gates=kinds[index].split(' ').map(kind=>{
  const gate=base.gates.find(g=>g.kind===kind);
  return {...gate,good:[.31+index*.055,.69-index*.055],
   tip:gate.type==='hold'?'Hold to lift the marble. Release when the ring lights up.':'Tap when the ring lights up to launch the marble.'};
 });
 // Departure, two switchbacks, elevation fractions and depth of each bend.
 const [x,a,b,u,v,bend]={
  tree:[[-22,76,-68,.29,.67,16],[12,60,-86,.4,.7,32],[-36,85,-56,.31,.62,12]],
  peak:[[6,89,-70,.35,.73,22],[-42,75,-92,.26,.6,10],[-16,54,-81,.41,.71,26]],
  reef:[[-35,65,-86,.38,.66,21],[9,88,-52,.32,.74,32],[-26,69,-76,.3,.6,17]]
 }[key][index];
 const paths=[[land(index),point((x-width)/2,-3,bend),point(x,-8,6)]];
 const stops=[point(a,rise*u,0),point(b,rise*v,-9),land(index+1)];
 for(const [i,g] of gates.entries()){
  const p=paths[i].at(-1),q=stops[i],lift=q[1]-p[1]+12;
  const at=(f,dy,d)=>add(move(p,q,f),[0,dy,d]);
  if(g.type==='hold'){
   const start=at(.14,lift-(q[1]-p[1])*.14,0);
   g.delta=start.map((v,j)=>2*(v-p[j]));
   paths.push([start,at(.48,(q[1]-p[1])*.52+9,bend),at(.78,(q[1]-p[1])*.22+5,7),q]);
  }else{
   paths.push([p,at(.17,lift*.65,5),at(.37,lift*.63+12,bend),at(.7,lift*.3+7,6),q]);
  }
 }
 return {name:names[index],paths,gates,tone:base.tone,intro:'Climb from START to FINISH.',finish:index===2?'You reached the top of '+base.name+'!':'You reached '+names[index+1]+'.'};
}
