import {gallery} from './passage.mjs';
import {bend,width,radius} from './terrain.mjs';
import {mix} from './trail.mjs';
export const STEP=154, BASE=12;
export const SHORTCUT_LEVELS=[2,4,6,8];
const HOLD=['lift','pump','balance'];
const nameData={
 tree:['Redwood','The forest floor to the highest needles',0xffcf85,0x78ac6c],
 peak:['Alpine Mountain','The pine foothills to the snowy summit',0xc5ecff,0x8dbad7],
 reef:['Coral Reef','The reef floor to the sunlit shallows',0x9ff3dc,0x6ecdc8]
};
const drives={F:'tap',R:'wheel',M:'pump',P:'lift',S:'pump',W:'catch',L:'balance',N:'wheel',
 I:'lift',G:'catch',V:'balance',C:'tap',T:'pump',A:'wheel',
 H:'tap',B:'lift',K:'wheel',J:'pump',E:'catch',Y:'balance'};
const mechanisms={
 F:['tap','Flick fern','fern'],
 R:['tap','Tip root rocker','rocker'],
 M:['tap','Bounce mushroom','mushroom'],
 P:['hold','Raise seed pod','pod'],
 S:['hold','Ride sap lift','sap'],
 W:['tap','Nudge woodpecker','bird'],
 L:['hold','Sail leaf ferry','leaf'],
 N:['tap','Swing pinecone','cone'],
 I:['hold','Raise ice bridge','ice'],
 G:['tap','Open snow gate','snow'],
 V:['hold','Ride the updraft','wind'],
 C:['tap','Flip ice shelf','shelf'],
 T:['hold','Catch meltwater','melt'],
 A:['tap','Swing ridge vane','vane'],
 H:['tap','Slip through clam','clam'],
 B:['hold','Float in bubble','bubble'],
 K:['tap','Sweep kelp','kelp'],
 J:['hold','Catch moon jelly','jelly'],
 E:['tap','Pulse anemone','anemone'],
 Y:['hold','Glide with ray','ray']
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
 ['Lakeside Village','Roll out past the lakeside chalets and lift onto the first rock step.','Lake shore','Village terrace',[[-31,78,14,'T'],[33,77,52,'I']]],
 ['The Flour Mill','Ride the draft beside the windmill and cross the mill race.','Village terrace','Mill shelf',[[88,75,20,'V'],[140,76,57,'C']]],
 ['Rooftop Run','Time an ice shelf across the chalet roofs and fly the gap.','Mill shelf','Rooftop ledge',[[187,83,24,'C'],[239,75,56,'V']]],
 ['Alpine Railway','Circle the railway cutting, then ride the meltwater to the station.','Rooftop ledge','Station platform',[[295,71,17,'T'],[354,70,41,'G'],[391,78,70,'V']]],
 ['The Hanging Village','Step from the platforms onto houses that hang off the cliff.','Station platform','Hanging porches',[[372,70,16,'G'],[320,76,41,'I'],[265,71,65,'C']]],
 ['Frozen Waterfall','Lift a bridge across the frozen falls and thread the next.','Hanging porches','Frozen falls rim',[[230,75,18,'I'],[183,82,44,'C'],[128,74,67,'V']]],
 ['Avalanche Alley','Keep moving under the snow chutes and use two lifts to reach the top.','Frozen falls rim','Avalanche shoulder',[[92,67,12,'G'],[32,74,33,'T'],[-21,73,55,'G'],[-79,68,76,'V']]],
 ['Village Above the Clouds','Cross the windy terraces of the village that floats over the clouds.','Avalanche shoulder','Cloud village',[[ -110,61,13,'A'],[-145,77,34,'V'],[-193,74,58,'A'],[-244,62,76,'C']]],
 ['The Ancient Monastery','Pass under prayer flags from one monastery ledge to the next.','Cloud village','Monastery steps',[[-269,66,12,'C'],[-317,78,34,'I'],[-365,69,57,'G'],[-420,59,76,'V']]],
 ['The Summit Observatory','Climb the final face and bring the marble to the observatory bell.','Monastery steps','Summit observatory',[[-392,59,10,'I'],[-338,61,25,'C'],[-279,64,40,'T'],[-225,61,55,'G'],[-169,54,70,'A'],[-116,45,85,'V']]]
 ],
 reef:[
 ['The Tide Pools','Catch a bubble out of the tide pools, then slip through a small shell.','Tide pools','Shell garden',[[15,77,14,'B'],[68,68,52,'H']]],
 ['Seashell Village','Time the big clam by the shell houses and hand over to a second bubble.','Shell garden','Village square',[[115,73,19,'H'],[166,78,53,'B']]],
 ['Jellyfish Gardens','Pulse an anemone through the drifting jellies and float out.','Village square','Jelly garden',[[214,69,24,'E'],[258,76,60,'B']]],
 ['The Coral Marketplace','Take the outer ridge past the market stalls and climb from cup to cup.','Jelly garden','Market arch',[[299,68,17,'H'],[348,78,39,'E'],[397,70,68,'B']]],
 ['Shipwreck Town','Weave back along the wreck, using kelp fronds for the handoffs.','Market arch','Shipwreck deck',[[373,65,12,'K'],[315,81,37,'K'],[257,74,66,'B']]],
 ['Octopus Workshop','Catch two jellyfish past the octopus and its whirring gears.','Shipwreck deck','Workshop shelf',[[231,65,17,'J'],[174,77,47,'K'],[128,74,69,'J']]],
 ['The Great Whirlpool','Use the ray to cross the edge of the whirlpool to the reef wall.','Workshop shelf','Whirlpool rim',[[94,69,12,'Y'],[35,82,33,'E'],[-14,72,55,'K'],[-60,74,76,'Y']]],
 ['Bioluminescent Caverns','Climb the bubble column through caverns lit only by glowing life.','Whirlpool rim','Glowing ledge',[[-89,64,13,'B'],[-140,79,36,'Y'],[-194,75,58,'B'],[-240,65,77,'J']]],
 ['The Whale Passage','Follow the slow wake of the whale through the shoal to the waterline.','Glowing ledge','Whale shelf',[[-271,67,10,'Y'],[-322,83,33,'K'],[-367,75,54,'J'],[-420,63,77,'B']]],
 ['The Pearl Palace','Catch the strongest current and rise into the Pearl Palace at the surface.','Whale shelf','Pearl Palace',[[-387,64,8,'J'],[-330,78,23,'B'],[-271,75,38,'Y'],[-218,64,55,'E'],[-166,62,70,'J'],[-112,55,87,'B']]]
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
   const [a,r,h,c]=knots[j], at=[a,r,j?low+STEP*h/100:low-2], [type,label,kind]=mechanisms[c];
   const route=j===1&&i%2===0?coil(prev,at,Math.sign(a-prev[0])):rail(prev,at,7+((i*3+j*7)%12));paths.push(route);
   const outNext=knots[j+1]?.[0]??finish[0],sign=Math.sign(outNext-a)||1;
   const drive=drives[c],nextHeight=knots[j+1]?.[2]??100;
   const out=[a+sign*Math.min(key==='tree'?19:2050/(radius(key,at[2])+120),Math.abs(outNext-a)*.48),r+(j%2?5:2),low+STEP*nextHeight/100+(j===0&&i%2===0?12:4)];
   // The heartwood bridge crosses the stem and rejoins the next rail on the far side.
   if(key==='tree'&&i===3&&j===3){out[0]=a-180;out[1]=68;}
   const spread=Math.max(.106,.17-i*.009);

   const pos=route.at(-1),exit=polar(...out),delta=vector(pos,exit).map(n=>n*2);
   // Clocking, travel and tooling of each station on the shared shaft.
   const cut=i*13+j+(key==='tree'?0:key==='peak'?130:260);
   const cam={cut,lobes:3+(i*3+j*5)%7,sweep:5+cut*7%11,twist:(cut%2?1:-1)*(.23+cut%13*.063)};
   gates.push({type,label,kind,drive,delta,cam,period:2.5-i*.075+((j*7+i)%5)*.09,good:[.5-spread,.5+spread]});
   exits.push(exit);prev=out;
  }
  paths.push(rail(prev,finish,4+(i%4)));
  // Bend the paths before building arc lengths and transfer vectors.
  for(const path of paths)for(let k=0;k<path.length;k++)path[k]=bend(key,path[k]);
  gates.forEach((g,j)=>{
   exits[j]=paths[j+1][0].slice();
   g.delta=vector(paths[j].at(-1),exits[j]).map(v=>v*2);
   if(i===3&&j===3)g.bore=gallery(key,paths[j].at(-1),exits[j]);
  });
  // Risky shortcuts: hold a lift past its lit band to the gold ring and let go
  // there to leap over the next station. A little further and it overshoots.
  if(SHORTCUT_LEVELS.includes(i)){
   const last=gates.length-1,ok=j=>HOLD.includes(gates[j].drive)&&!gates[j].bore&&j+1<last&&!gates[j+1].bore;
   const j=[1,0,2,3,4].find(n=>n<last&&ok(n));
   if(j!==undefined)gates[j].shortcut={skip:j+1,zone:[Math.max(gates[j].good[1]+.035,.685),.755]};
  }
  return {key,id:key+'-'+(i+1),index:i,name:title,intro,launch,arrival,
   low,high,start:paths[0][0],end:paths.at(-1).at(-1),paths,gates,exits,
   shutters:paths.map((_,j)=>i>=3&&j>=2&&j<gates.length&&(j-2)%(i>=7?2:3)===0),
   checkpoint:i>=4?'Halfway. Keep climbing.':null,
   checkpointAt:i>=4?Math.floor(gates.length/2):0,speed:46*width(key,low),fallFloor:low-30,finish:'You reached '+arrival+'.'};
 });
 return [key,{key,name:meta[0],tag:meta[1],accent:meta[2],green:meta[3],stages}];
}));
