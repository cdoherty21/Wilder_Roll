import {mix} from './trail.mjs';
export const STEP=154, BASE=12;
const nameData={
 tree:['Redwood','The forest floor to the highest needles',0xffcf85,0x78ac6c],
 peak:['Alpine','The valley floor to the summit',0xc5ecff,0x8dbad7],
 reef:['Ocean','The seabed to the sunlit surface',0x9ff3dc,0x6ecdc8]
};
const controls={
 tap:'Tap when the ring flashes green.',
 lift:'Hold to raise the platform. Release when the ring flashes green.',
 pump:'Hold to drive the buckets. Release on green.',
 wheel:'Tap as the wheel carries the marble to the far rail.',
 balance:'Hold to rise. Release on green before you drift past the rail.',
 catch:'Tap on green to launch. Release, then press again in flight to catch.'
};
const drives={F:'tap',R:'wheel',M:'pump',P:'lift',S:'pump',W:'catch',L:'balance',N:'wheel',
 I:'lift',G:'catch',V:'balance',C:'tap',T:'pump',A:'wheel',
 H:'tap',B:'lift',K:'wheel',J:'pump',E:'catch',Y:'balance'};
const mechanisms={
 F:['tap','Flick fern','Flick when the fern lines up with the next branch.','fern'],
 R:['tap','Tip root rocker','Wait for the root rocker to face the next track.','rocker'],
 M:['tap','Bounce mushroom','Tap as the mushroom springs upright.','mushroom'],
 P:['hold','Raise seed pod','Hold the seed pod up, then release when the ring lights up.','pod'],
 S:['hold','Ride sap lift','Bring the sap basket to the next opening and let go.','sap'],
 W:['tap','Nudge woodpecker','Tap when the pecker turns toward the branch.','bird'],
 L:['hold','Sail leaf ferry','Hold to carry the leaf across the gap; release at the lit landing.','leaf'],
 N:['tap','Swing pinecone','Tap when the pinecone swings toward the next branch.','cone'],
 I:['hold','Raise ice bridge','Raise the ice plate until it meets the icy steps.','ice'],
 G:['tap','Open snow gate','Release the marble while the icicle gate is up.','snow'],
 V:['hold','Ride the updraft','Ride the wind and release when the ring lights.','wind'],
 C:['tap','Flip ice shelf','Time the shelf as it points across the crack.','shelf'],
 T:['hold','Catch meltwater','Hold to ride the meltwater, then release at the outlet.','melt'],
 A:['tap','Swing ridge vane','Tap as the vane turns into the next opening.','vane'],
 H:['tap','Slip through clam','Tap when the shell opens wide.','clam'],
 B:['hold','Float in bubble','Hold to float the bubble; release inside the bright ring.','bubble'],
 K:['tap','Sweep kelp','Flick the kelp at the right moment to bridge the gap.','kelp'],
 J:['hold','Catch moon jelly','Lift with the moon jelly until it reaches the next shelf.','jelly'],
 E:['tap','Pulse anemone','Tap on the anemone’s lit pulse.','anemone'],
 Y:['hold','Glide with ray','Hold to glide with the ray, then let go at the landing.','ray']
};
// Each row is a named, designed route. Bearings and radii place individual
// mechanisms around the shared biome, and the last point is the next launch.
const book={
 tree:[
 ['Moss Floor','Lift out of the fern bed and climb onto the first exposed root.','Fern bed','Lower root',[[-17,77,18,'F'],[45,75,51,'P']]],
 ['Root Tangle','Cross two knotted roots on the sunward side.','Lower root','Root collar',[[103,70,19,'R'],[151,77,55,'P']]],
 ['Mushroom Steps','Bounce over shelf mushrooms and ride sap up the bark.','Root collar','Shelf mushroom',[[215,66,30,'M'],[270,72,56,'S']]],
 ['Hollow Trunk','Circle the dark side of the trunk and head up the hollow.','Shelf mushroom','Hollow exit',[[319,64,14,'F'],[263,62,41,'R'],[203,69,66,'S']]],
 ['Sapworks','Connect two sap baskets around a narrow ledge.','Hollow exit','Sap balcony',[[183,68,16,'S'],[242,73,44,'P'],[295,65,77,'N']]],
 ['Woodpecker Ledge','A woodpecker flips the marble out of a notch and onto the next branch.','Sap balcony','Woodpecker perch',[[344,66,16,'W'],[391,70,40,'N'],[423,77,62,'L']]],
 ['Branch Forks','Climb the split branches with a fern, a rocker, and a long ferry.','Woodpecker perch','Split branch',[[408,66,13,'F'],[357,75,35,'R'],[305,71,56,'L'],[248,62,77,'N']]],
 ['Fern Bridges','Swing across the gap between outer fronds.','Split branch','Upper fern bridge',[[215,65,11,'F'],[153,82,31,'F'],[109,73,53,'P'],[58,69,76,'L']]],
 ['Canopy Winds','Work around the windward foliage and onto the crown approach.','Upper fern bridge','Crown approach',[[21,65,14,'N'],[-21,70,35,'L'],[-68,77,55,'F'],[-115,64,74,'S']]],
 ['Crown of the Redwood','A full spiral past the last needles to the very top of the tree.','Crown approach','Highest needles',[[-125,65,10,'W'],[-167,70,26,'S'],[-219,76,42,'N'],[-271,70,59,'L'],[-323,62,73,'P'],[-369,54,88,'F']]]
 ],
 peak:[
 ['Creek Bed','Cross the valley creek and lift onto the first rock step.','Creek bank','Valley shelf',[[-31,78,14,'T'],[33,77,52,'I']]],
 ['Pine Slope','Use the draft beside the pines and cross a snowy shelf.','Valley shelf','Pine line',[[88,75,20,'V'],[140,76,57,'C']]],
 ['Boulderslide','Time an ice shelf and fly above the boulder field.','Pine line','Boulder ledge',[[187,83,24,'C'],[239,75,56,'V']]],
 ['Waterfall Cave','Circle behind the falls, then ride the meltwater outlet.','Boulder ledge','Falls tunnel',[[295,71,17,'T'],[354,70,41,'G'],[391,78,70,'V']]],
 ['Glacier Tongue','Step from the wet moraine onto the moving glacier.','Falls tunnel','Glacier tongue',[[372,70,16,'G'],[320,76,41,'I'],[265,71,65,'C']]],
 ['Crevasse Crossing','Lift a bridge over the first crack and thread the next.','Glacier tongue','Far crevasse rim',[[230,75,18,'I'],[183,82,44,'C'],[128,74,67,'V']]],
 ['Icefall','Pass a row of icicles and use two lifts to reach the top.','Far crevasse rim','Icefall shoulder',[[92,67,12,'G'],[32,74,33,'T'],[-21,73,55,'G'],[-79,68,76,'V']]],
 ['Wind Ridge','Use crosswinds and ridge vanes on an exposed traverse.','Icefall shoulder','Wind ridge',[[ -110,61,13,'A'],[-145,77,34,'V'],[-193,74,58,'A'],[-244,62,76,'C']]],
 ['Cornice Crossing','Cross from one overhanging snow lip to another.','Wind ridge','Summit approach',[[-269,66,12,'C'],[-317,78,34,'I'],[-365,69,57,'G'],[-420,59,76,'V']]],
 ['Summit Bell','Climb the final face and bring the marble to the bell.','Summit approach','Summit bell',[[-392,59,10,'I'],[-338,61,25,'C'],[-279,64,40,'T'],[-225,61,55,'G'],[-169,54,70,'A'],[-116,45,85,'V']]]
 ],
 reef:[
 ['Sand Flats','Catch a bubble just above the sand, then sneak through a small shell.','Seabed','Shell garden',[[15,77,14,'B'],[68,68,52,'H']]],
 ['Shell Bed','Time the large clam and transfer onto a second bubble.','Shell garden','Pearl shelf',[[115,73,19,'H'],[166,78,53,'B']]],
 ['Reef Grotto','Pulse an anemone across the cave mouth and float out.','Pearl shelf','Grotto arch',[[214,69,24,'E'],[258,76,60,'B']]],
 ['Coral Maze','Take the outer coral ridge and climb from cup to cup.','Grotto arch','Coral crown',[[299,68,17,'H'],[348,78,39,'E'],[397,70,68,'B']]],
 ['Kelp Forest','Weave back along the kelp forest, using fronds for the handoffs.','Coral crown','Kelp canopy',[[373,65,12,'K'],[315,81,37,'K'],[257,74,66,'B']]],
 ['Jelly Lift','Catch two jellyfish moving up past the tips of the kelp.','Kelp canopy','Jelly shelf',[[231,65,17,'J'],[174,77,47,'K'],[128,74,69,'J']]],
 ['Ray Current','Use the ray to cross open water to the reef wall.','Jelly shelf','Current edge',[[94,69,12,'Y'],[35,82,33,'E'],[-14,72,55,'K'],[-60,74,76,'Y']]],
 ['Open Blue','Climb the bubble column along the outer edge of the current.','Current edge','Bluewater ledge',[[-89,64,13,'B'],[-140,79,36,'Y'],[-194,75,58,'B'],[-240,65,77,'J']]],
 ['Sunbeam Shoals','Follow the new light through a shoal to the waterline.','Bluewater ledge','Sunbeam shelf',[[-271,67,10,'Y'],[-322,83,33,'K'],[-367,75,54,'J'],[-420,63,77,'B']]],
 ['Break the Surface','Catch the strongest current and pop through the surface into daylight.','Sunbeam shelf','Surface crown',[[-387,64,8,'J'],[-330,78,23,'B'],[-271,75,38,'Y'],[-218,64,55,'E'],[-166,62,70,'J'],[-112,55,87,'B']]]
 ]
};
const landingAngles={tree:[-32,76,179,290,163,318,447,235,40,-133,-400],peak:[-78,61,161,267,411,251,112,-94,-260,-431,-68],reef:[-28,90,190,274,421,237,110,-78,-250,-434,-66]};
const landingRadii={tree:[71,73,70,71,65,62,74,63,65,62,52],peak:[81,80,81,80,80,78,74,69,67,64,40],reef:[78,73,77,71,72,76,71,70,71,62,50]};
const wrap=(a,b)=>b+360*Math.round((a-b)/360);
export const polar=(a,r,y)=>[Math.sin(a*Math.PI/180)*r,y,Math.cos(a*Math.PI/180)*r];
const vector=(a,b)=>b.map((x,i)=>x-a[i]);
function rail(a,b,wiggle){
 const [aa,ar,ay]=a,[ba,br,by]=b;
 return Array.from({length:6},(_,k)=>{
  const t=k/5,bow=Math.sin(Math.PI*t);
  return polar(mix(aa,ba,t),mix(ar,br,t)+wiggle*bow,mix(ay,by,t)-3.0*bow);
 });
}
// An outward coil descends one full turn before rejoining the lower rail.
function coil(a,b,sign){
 const path=rail(a,b,8),mid=path[2],yaw=Math.atan2(mid[0],mid[2]);
 const loop=Array.from({length:29},(_,i)=>{
  const t=i/28,u=sign*13*Math.sin(2*Math.PI*t),v=13*(1-Math.cos(2*Math.PI*t));
  return [mid[0]+u*Math.cos(yaw)+v*Math.sin(yaw),a[2]-2-8*t,mid[2]-u*Math.sin(yaw)+v*Math.cos(yaw)];
 });
 return [path[0],path[1],...loop,...path.slice(3)];
}
export const campaigns=Object.fromEntries(Object.entries(book).map(([key,rows])=>{
 const meta=nameData[key];
 const stages=rows.map(([title,intro,launch,arrival,knots],i)=>{
  const low=BASE+i*STEP, high=low+STEP;
  const point=(j)=>[landingAngles[key][j],landingRadii[key][j],BASE+j*STEP];
  const start=point(i);start[0]=wrap(knots[0][0],start[0]);
  const finish=point(i+1);finish[0]=wrap(knots.at(-1)[0],finish[0]);
  // A second winding around the outside of the biome leads to the same landing.
  const circuits={
   tree:['','', 'NPSF','WLMN','PNWLS','LSWNF','NWLPMS','WFNSLW','PNWLSWF','LWNPSWF'],
   peak:['','', 'ACIT','GVAC','VAGTI','CATGV','AGICVT','VGCATI','TAGVCGI','GVAITCG'],
   reef:['','', 'KHJB','EYKB','JKEYB','YHKEJ','KEBYJH','EYKHJB','BKEJYHE','YEKJBHE']
  }[key][i];
  if(circuits){
   const last=knots.at(-1)[0],dir=Math.sign(finish[0]-last)||1;
   const span=finish[0]+360*dir-last,total=knots.length+circuits.length;
   const split=knots.length/total;
   knots=knots.map(([a,r,h,c])=>[a,r,h*split,c]);
   [...circuits].forEach((code,n)=>{
    const f=(n+1)/(circuits.length+1);
    knots.push([last+span*f,88+9*Math.sin(n*2.4+i),100*(split+n/total),code]);
   });
   finish[0]+=360*dir;
  }
  let prev=start;
  const gates=[],paths=[],exits=[];
  for(let j=0;j<knots.length;j++){
   const [a,r,h,c]=knots[j], at=[a,r,j?low+STEP*h/100:low-2], [type,label,tip,kind]=mechanisms[c];
   const route=j===1&&i%2===0?coil(prev,at,Math.sign(a-prev[0])):rail(prev,at,7+((i*3+j*7)%12));paths.push(route);
   const outNext=knots[j+1]?.[0]??finish[0],sign=Math.sign(outNext-a)||1;
   const drive=drives[c],nextHeight=knots[j+1]?.[2]??100;
   const out=[a+sign*Math.min(19,Math.abs(outNext-a)*.48),r+(j%2?5:2),low+STEP*nextHeight/100+(j===0&&i%2===0?12:4)];
   const spread=.17-i*.011;

   const pos=route.at(-1),exit=polar(...out),delta=vector(pos,exit).map(n=>n*2);
   gates.push({type,label,tip:controls[drive],kind,drive,delta,period:2.5-i*.075+((j*7+i)%5)*.09,good:[.5-spread,.5+spread]});
   exits.push(exit);prev=out;
  }
  paths.push(rail(prev,finish,4+(i%4)));
  return {key,id:key+'-'+(i+1),index:i,name:title,intro,launch,arrival,
   low,high,start:paths[0][0],end:paths.at(-1).at(-1),paths,gates,exits,
   shutters:paths.map((_,j)=>i>=3&&j>=2&&j<gates.length&&(j-2)%(i>=7?2:3)===0),
   checkpoint:i>=4?'Halfway. Keep climbing.':null,
   checkpointAt:i>=4?Math.floor(gates.length/2):0,speed:46,fallFloor:low-30,finish:'You reached '+arrival+'.'};
 });
 return [key,{key,name:meta[0],tag:meta[1],accent:meta[2],green:meta[3],stages}];
}));
