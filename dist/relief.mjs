// Sculpted terrain for the Mountain and the Coral Reef.
//
// The whole climb is one continuous surface, described as a radius around the
// biome's spine for every bearing and height. Each track rests on a bench cut
// into that surface: below a bench the Mountain falls away outward like a
// switchback slope, and the Reef undercuts into overhanging coral shelves.
// Above every track the surface stays behind the rail, so the follow camera
// (outside and a little above the marble) always has a clear line to it.
// Pure geometry plus mesh builders; nothing here moves or collides.
import * as T from './vendor/three.module.min.js';
import {spine,radius} from './terrain.mjs';
import {sample} from './trail.mjs';

const TAU=Math.PI*2,B=360,YB=40,NY=48;
const STYLE={
 peak:{kd:.55,depth:300,cols:256,dy:7,bottom:-36,top:1700,H:30,lip:9},
 reef:{kd:.1,depth:150,cols:256,dy:6.5,bottom:-36,top:1574,H:30,lip:10}
};
const wrap=a=>{a=(a+Math.PI)%TAU;if(a<0)a+=TAU;return a-Math.PI;};
const smooth=(e0,e1,x)=>{const t=Math.max(0,Math.min(1,(x-e0)/(e1-e0)));return t*t*(3-2*t);};
// Cheap smooth noise from layered sines: deterministic and tileable around the spine.
export function wobble(a,y,s=1){
 return .5*Math.sin(3*a+y*.0042*s+1.3)+.3*Math.sin(7*a-y*.009*s+.4)+.2*Math.sin(13*a+y*.017*s+2.1)*Math.cos(5*a-y*.006);
}
function dense(path,step){
 let L=0,prev=sample(path,0);for(let i=1;i<=48;i++){const q=sample(path,i/48);L+=Math.hypot(q[0]-prev[0],q[1]-prev[1],q[2]-prev[2]);prev=q;}
 const n=Math.max(2,Math.ceil(L/step));return Array.from({length:n+1},(_,k)=>sample(path,k/n));
}
function polarOf(key,p){const [cx,cz]=spine(key,p[1]);return {th:Math.atan2(p[0]-cx,p[2]-cz),r:Math.hypot(p[0]-cx,p[2]-cz),cx,cz};}

// The terrain behind and between the tracks before the benches are cut.
function baseRadius(key,a,y,inner){
 if(key==='peak'){
  const ridges=.9+.07*Math.cos(5*a+y*.0016)+.035*Math.sin(11*a-y*.003)+.02*Math.sin(23*a+y*.01);
  // The summit horn: a broad snow dome narrowing to a sharp tip above the bell.
  if(y>1548)return Math.max(0,92*Math.pow(Math.max(0,1-(y-1548)/150),1.15)*(.9+.1*Math.cos(3*a+y*.01)));
  const fuller=y>900?Math.max(radius(key,y),(inner(y)-34)*smooth(900,1150,y)):radius(key,y);
  return Math.max(0,fuller*ridges+6);
 }
 // A reef pinnacle: buttresses and grooves a little inside the innermost track.
 const groove=.86+.08*Math.pow(.5+.5*Math.cos(4*a+y*.004),2)+.04*Math.sin(9*a-y*.007);
 const top=y>1530?Math.max(0,1-(y-1530)/44):1;
 return Math.max(30,(inner(y)-44)*groove)*top;
}

const made=new Map();
export function sculpt(key,cfg){
 if(made.get(key)?.cfg===cfg)return made.get(key).F;
 const F=build(key,cfg);made.set(key,{cfg,F});return F;
}
function build(key,cfg){
 const st=STYLE[key],samples=[],bins=Array.from({length:B*NY},()=>[]);
 const band=y=>Math.max(0,Math.min(NY-1,Math.floor((y+40)/YB)));
 const binOf=th=>Math.floor((wrap(th)+Math.PI)/TAU*B)%B;
 const add=(p,i,j,bench,tan)=>{
  const o=polarOf(key,p),q={p,i,j,n:samples.length,y:p[1],th:o.th,r:o.r,bench};
  if(tan){const n=[Math.sin(o.th),Math.cos(o.th)],h=Math.hypot(tan[0],tan[2])||1;q.bench=bench&&Math.abs(tan[0]*n[0]+tan[2]*n[1])/h<.45;}
  samples.push(q);bins[binOf(q.th)*NY+band(q.y)].push(q);
 };
 cfg.stages.forEach((s,i)=>{
  s.paths.forEach((path,j)=>{
   const pts=dense(path,4),first=samples.length;
   pts.forEach((p,k)=>{const a=pts[Math.max(0,k-1)],b=pts[Math.min(pts.length-1,k+1)];add(p,i,j,true,[b[0]-a[0],b[1]-a[1],b[2]-a[2]]);});
   // Where a rail loops over itself (the outward coils), a bench would roof the lower turn.
   const own=samples.slice(first);
   own.forEach((q,k)=>{for(let m=k+8;m<own.length;m++){const o=own[m];if(Math.hypot(q.p[0]-o.p[0],q.p[2]-o.p[2])<22&&Math.abs(q.y-o.y)>1){q.bench=o.bench=false;}}});
   const g=s.gates[j];
   if(g&&!g.bore){const a=path.at(-1),b=s.exits[j],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])/4);
    for(let k=1;k<n;k++){const f=k/n;add([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f+Math.sin(Math.PI*f)*8,a[2]+(b[2]-a[2])*f],i,j,false);}}
  });
 });
 // Innermost track radius near each height (used by the reef pinnacle and dressing).
 const minR=new Float32Array(200).fill(1e9);
 for(const q of samples){const b=Math.floor(q.y/10);for(let k=b-5;k<=b+5;k++)if(k>=0&&k<200)minR[k]=Math.min(minR[k],q.r);}
 for(let k=1;k<200;k++)if(minR[k]>1e8)minR[k]=minR[k-1];
 const inner=y=>minR[Math.max(0,Math.min(199,Math.floor(y/10)))];
 // Visit track samples within `lat` (lateral distance) and heights y0..y1.
 function near(th,y0,y1,lat,fn){
  const b=binOf(th),k=Math.ceil(lat/Math.max(50,inner((y0+y1)/2)*.8)/TAU*B)+1,b0=band(y0),b1=band(y1);
  for(let d=-k;d<=k;d++){const row=((b+d+B)%B)*NY;for(let yb=b0;yb<=b1;yb++)for(const q of bins[row+yb]){if(q.y<y0||q.y>y1)continue;const l=Math.abs(wrap(th-q.th))*q.r;if(l<=lat)fn(q,l);}}
 }
 // Furthest out the terrain may reach at (th,y) without crossing a sightline.
 function lim(th,y,skip,below=2.5){
  let L=1e9;
  near(th,y-110,y+below,34,(q,lat)=>{
   if(skip&&q.i===skip.i&&q.j===skip.j&&Math.abs(q.n-skip.n)<10)return;
   const dy=y-q.y,cw=TAU*q.r/C;
   let r=q.r-9+(dy>st.H?(dy-st.H)*2.5:0);
   if(lat>14+cw)r+=(lat-14-cw)*2.5;
   if(r<L)L=r;
  });
  return L;
 }
 // How far out the benches above (th,y) pull the surface, blended over `base`.
 function want(th,y,base){
  let W=base;
  near(th,y+3,y+st.depth,key==='reef'?84:44,(q,lat)=>{
   const dy=q.y-y,r=q.r+(key==='reef'?3:-4)+(dy-4)*st.kd,wt=(1-smooth(14,key==='reef'?84:44,lat))*(1-smooth(st.depth*.6,st.depth,dy));
   const v=base+(r-base)*wt;if(v>W)W=v;
  });
  return W;
 }
 // The radius field on a bearing × height grid.
 const C=st.cols,rows=Math.ceil((st.top-st.bottom)/st.dy)+1,R=new Float32Array(C*rows),Lm=new Float32Array(C*rows);
 for(let k=0;k<rows;k++){
  const y=st.bottom+k*st.dy;
  for(let c=0;c<C;c++){
   const th=c/C*TAU-Math.PI,base=baseRadius(key,th,y,inner),L=lim(th,y,null,2.5+st.dy);
   let r=want(th,y,base);
   if(key==='peak')r+=wobble(th,y)*5;
   else{
    // Spur-and-groove: tall buttresses and channels run up the reef wall.
    const twist=th+.35*Math.sin(y*.0035),spur=Math.pow(.5+.5*Math.cos(9*twist),2.2);
    r+=-26+62*spur+wobble(th,y)*7+10*Math.sin(2*th+y*.006+1);
   }
   Lm[k*C+c]=L-3;R[k*C+c]=Math.max(key==='peak'&&y>1500?0:8,Math.min(L-3,r));
  }
 }
 // Soften terraces, then re-apply the sightline limit.
 // The reef gets extra vertical passes so its ledges swell like pillows instead of plates.
 const passes=key==='reef'?5:2;
 for(let pass=0;pass<passes;pass++){
  const S=R.slice(),vert=key==='reef'&&pass>=2;
  for(let k=1;k<rows-1;k++)for(let c=0;c<C;c++){
   const i=k*C+c,l=k*C+(c+C-1)%C,r=k*C+(c+1)%C;
   R[i]=Math.min(Lm[i],vert?(S[i]*2+S[i-C]+S[i+C])/4:(S[i]*4+S[l]+S[r]+S[i-C]+S[i+C])/8);
  }
 }
 const rAt=(th,y)=>{
  const u=((wrap(th)+Math.PI)/TAU)*C,v=Math.max(0,Math.min(rows-1.001,(y-st.bottom)/st.dy));
  const c0=Math.floor(u)%C,c1=(c0+1)%C,k0=Math.floor(v),fu=u-Math.floor(u),fv=v-k0;
  const a=R[k0*C+c0]*(1-fu)+R[k0*C+c1]*fu,b=R[(k0+1)*C+c0]*(1-fu)+R[(k0+1)*C+c1]*fu;
  return a*(1-fv)+b*fv;
 };
 const point=(th,y,out=0)=>{const [cx,cz]=spine(key,y),r=rAt(th,y)+out;return [cx+Math.sin(th)*r,y,cz+Math.cos(th)*r];};
 // Is something standing at radius r on bearing th, from y up to y+h and reaching
 // w outward and sideways, clear of every track's sightline? (skip: its own rail)
 function clear(th,r,y,h,w=0,skip){
  const d=(w+14)/Math.max(40,r);
  for(const a of [th-d,th-d/2,th,th+d/2,th+d])for(let k=0;k<=4;k++)if(r+w>=lim(a,y+h*k/4,skip)-2)return false;
  return true;
 }
 return {key,st,samples,C,rows,R,inner,lim,want,rAt,point,clear,
  open:(th,y,h=10,w=h*.4)=>clear(th,rAt(th,y),y,h,w)};
}

// ---------- meshes ----------
const PEAK={grass:[0x6f9a48,0x5f8a3e,0x7ea852],forest:0x3f6a44,rock:[0x8d8f95,0x7c8089,0x9a968e],dark:0x5d6470,snow:0xf4f9ff,ice:0xbfe4f6,dirt:0xa88f6a};
const REEF={stone:[0xd8b98e,0xc99f7a],pink:0xe8609a,purple:0x7a4fd0,green:0x3fae78,shade:0x234f7a,sand:0xf3dcae,lip:0xff8fae};
const col=c=>new T.Color(c);
function shadePeak(y,ny,a,v){
 const snowline=930+90*Math.sin(5*a+y*.002)+60*v;
 if(y>snowline&&ny>(y>1320?.12:.38))return col(PEAK.snow).lerp(col(PEAK.ice),Math.max(0,.35-ny)*.9);
 if(ny<.42)return col(PEAK.rock[(v>.2)+(v>.6)]).lerp(col(PEAK.dark),Math.max(0,.25-ny));
 if(y<snowline-170)return col(y<360&&v>-.1?PEAK.forest:PEAK.grass[(v>0)+(v>.5)]).lerp(col(PEAK.rock[0]),smooth(.62,.42,ny));
 return col(PEAK.rock[2]).lerp(col(PEAK.snow),smooth(snowline-170,snowline,y)*.6);
}
function shadeReef(y,ny,a,v){
 // Twilight violet at the seabed, rose and coral through the middle, warm sand near the light.
 const t=Math.max(0,Math.min(1,y/1540));
 const grad=t<.5?col(0x5b4a9c).lerp(col(0xd77a9a),t*2):col(0xd77a9a).lerp(col(0xf2a275),(t-.5)*2);
 const p1=Math.sin(5*a+y*.009)+.7*Math.sin(13*a-y*.017)+.6*v,p2=Math.sin(7*a-y*.012+2)+.5*Math.cos(17*a+y*.021);
 grad.lerp(col(0xf2a46a),smooth(.9,1.8,p1)*.45).lerp(col(0x8f6ad8),smooth(-.7,-1.7,p1)*.4).lerp(col(0x4fb49a),smooth(.8,1.5,p2)*.35);
 // Spur-and-groove: bright coral buttresses, deep violet channels, so the eye runs up the reef, not around it.
 const twist=a+.35*Math.sin(y*.0035),spur=Math.pow(.5+.5*Math.cos(9*twist),2.2);
 grad.lerp(col(0x6a4fb0),(1-spur)*.32).lerp(col(0xffb07a),spur*.18);
 if(ny>.5)grad.lerp(col(REEF.sand),.35*smooth(.5,.9,ny));
 if(ny<.1)grad.lerp(col(0xb894e8),smooth(.1,-.55,ny)*.4);
 return grad;
}
export function massifMesh(F,material){
 const {key,C,rows,R,st}=F,P=new Float32Array(C*rows*3),U=new Float32Array(C*rows*2),I=[];
 for(let k=0;k<rows;k++){
  const y=st.bottom+k*st.dy,[cx,cz]=spine(key,y);
  for(let c=0;c<C;c++){
   const th=c/C*TAU-Math.PI,r=R[k*C+c],i=k*C+c;
   P[i*3]=cx+Math.sin(th)*r;P[i*3+1]=y;P[i*3+2]=cz+Math.cos(th)*r;U[i*2]=c/C*(key==='peak'?150:220);U[i*2+1]=y/(key==='peak'?42:16);
   if(k){const n=k*C+(c+1)%C;I.push(i-C,n-C,i,i,n-C,n);}
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('uv',new T.BufferAttribute(U,2));
 // Close the seam: the last column wraps to the first in the index, so normals stay smooth there.
 g.setIndex(I);g.computeVertexNormals();
 const N=g.attributes.normal,colors=new Float32Array(C*rows*3);
 for(let k=0;k<rows;k++)for(let c=0;c<C;c++){
  const i=k*C+c,y=st.bottom+k*st.dy,th=c/C*TAU-Math.PI,v=wobble(th*2.3,y*1.7);
  const cc=(key==='peak'?shadePeak:shadeReef)(y,N.getY(i),th,v);colors.set([cc.r,cc.g,cc.b],i*3);
 }
 g.setAttribute('color',new T.BufferAttribute(colors,3));
 const m=new T.Mesh(g,material);m.name=key==='peak'?'Alpine massif':'Coral pinnacle';return m;
}
// Benches: one continuous shelf under every rail, cut into the surface.
// Profile in (outward, up) from the rail centre: inner root, flat tread, rounded lip, underside.
const PROFILE={
 peak:[[-20,-16,'r'],[-13,-3.9,'t'],[-4,-3.7,'t'],[5,-3.7,'t'],[9.2,-4.6,'l'],[10.4,-8.5,'r'],[8.5,-15,'r'],[2,-26,'r']],
 reef:[[-20,-14,'r'],[-12,-3.9,'t'],[-3,-3.7,'t'],[5,-3.7,'t'],[7.6,-4.6,'l'],[7.8,-8,'l'],[6,-13,'r'],[1,-20,'r']]
};
export function benchMeshes(F,material){
 const {key,samples}=F,prof=PROFILE[key],out=[];
 const groups=new Map();
 for(const q of samples){if(q.p.length&&q.bench!==undefined){const id=q.i+':'+q.j;(groups.get(id)||groups.set(id,[]).get(id)).push(q);}}
 const per=Array.from({length:10},()=>({P:[],Cc:[],U:[],I:[]}));
 for(const [,list] of groups){
  // Split each rail into runs that can carry a bench (no outward coils).
  let run=[];
  const flush=()=>{if(run.length>2)strip(run);run=[];};
  list.forEach((q,n)=>{if(!q.bench)flush();else if(n%2===0)run.push(q);});
  flush();
 }
 function strip(run){
  const D=per[run[0].i],base=D.P.length/3,n=prof.length;let along=0;
  run.forEach((q,k)=>{
   if(k){const o=run[k-1].p;along+=Math.hypot(q.p[0]-o[0],q.p[1]-o[1],q.p[2]-o[2]);}
   const [cx,cz]=spine(key,q.y),nx=Math.sin(q.th),nz=Math.cos(q.th);
   prof.forEach(([o,u,kind],m)=>{
    const y=q.y+u;let r=q.r+o;
    // Never reach across another track's sightline.
    const L=F.lim(q.th,y,q,5);if(r>L)r=L;
    D.P.push(cx+nx*r,y,cz+nz*r);D.U.push(along/14,m/n*.6);
    const v=wobble(q.th*3,q.y*2);
    let c;
    if(key==='peak'){
     const snowy=q.y>920+60*v;
     c=kind==='t'?col(snowy?PEAK.snow:q.y<520?PEAK.grass[k%2]:PEAK.dirt):kind==='l'?col(snowy?PEAK.snow:PEAK.grass[2]):col(PEAK.rock[(m+k)%3]);
    }else{const t=Math.min(1,q.y/1540);c=kind==='t'?col(REEF.sand).lerp(col(0xffc2d4),.35+.2*v):kind==='l'?col(REEF.lip).lerp(col(0xffd08a),t):col(0x9a7ad0).lerp(col(0xe08aa8),t);}
    D.Cc.push(c.r,c.g,c.b);
   });
   if(k)for(let m=0;m<n-1;m++){const a=base+(k-1)*n+m,b=a+n;D.I.push(a,a+1,b,a+1,b+1,b);}
  });
  // End caps.
  for(const k of [0,run.length-1]){const s=base+k*n;for(let m=1;m<n-1;m++)k?D.I.push(s,s+m+1,s+m):D.I.push(s,s+m,s+m+1);}
 }
 per.forEach((D,i)=>{
  if(!D.I.length)return;
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(D.P,3));g.setAttribute('color',new T.Float32BufferAttribute(D.Cc,3));g.setAttribute('uv',new T.Float32BufferAttribute(D.U,2));
  g.setIndex(D.I);g.computeVertexNormals();
  const m=new T.Mesh(g,material);m.name='benches '+i;out.push(m);
 });
 return out;
}
