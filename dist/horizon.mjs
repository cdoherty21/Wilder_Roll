import {landscape} from './landscape.mjs';
import * as T from './vendor/three.module.min.js';

// World-facing sky and separate depth layers. The view can spin through any
// number of turns without wrapping a flat image or crossing the scenery.
export function horizon(key){
 const sea=key==='reef',snow=key==='peak',world=new T.Scene();
 let seed=sea?735:snow?32:146;
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const sky=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
  uniforms:{sea:{value:sea},time:{value:0},height:{value:0},
   top:{value:new T.Color(sea?0x06f6e6:snow?0x2a2c6c:0x1d4636)},
   mist:{value:new T.Color(sea?0x0057aa:snow?0xe0a6c6:0xe9b56e)},
   deep:{value:new T.Color(sea?0x110b42:snow?0x1a1b46:0x0a1e16)}},
  vertexShader:`varying vec3 ray;
   void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 ray;uniform vec3 top,mist,deep;uniform float time,height;uniform bool sea;
  float hash2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float haze(vec2 p){
   vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
   return mix(mix(hash2(i),hash2(i+vec2(1.,0.)),f.x),mix(hash2(i+vec2(0.,1.)),hash2(i+vec2(1.)),f.x),f.y);
  }
  void main(){
   vec3 d=normalize(ray);float y=d.y+height*.13;
   vec3 sun=normalize(vec3(-.5,.09,-.85));
   vec3 col=mix(deep,mist,smoothstep(-.6,.02,y));
   col=mix(col,top,smoothstep(.01,.49,y));
   vec2 cloud=vec2(d.x+d.z*.6,d.y+d.z*.19)*6.+vec2(time*.027,0.);
   float vapor=haze(cloud)*.57+haze(cloud*2.3)*.28+haze(cloud*5.)*.15;
   if(sea){
    float ripple=sin(33.*d.x+time*.57+vapor*7.)+cos(48.*d.z-time*.32+vapor*5.);
    col=mix(deep,mist,smoothstep(-.52,.25,y));
    col=mix(col,top,smoothstep(.15,.72,y));
    col+=vec3(.11,.32,.28)*pow(max(0.,1.-abs(ripple)),5.)*smoothstep(-.12,.49,y);
    float u=(d.x*.87+d.z*.48)/max(.55,1.1-d.y);
    float shafts=pow(.5+.5*sin(43.*u+sin(13.*u+time*.32)*2.+time*.17),4.);
    col+=vec3(.05,.22,.21)*shafts*smoothstep(-.49,.55,y);
   }else{
    col=mix(col,vec3(1.,.79,.62),.44*smoothstep(.42,.75,vapor)*smoothstep(-.08,.18,y));
    float h=length(d-sun);
    col+=vec3(1.,.63,.25)*(.5*exp(-h*7.)+1.-smoothstep(.048,.051,h));
    float wave=sin(d.x*13.+time*.014)+sin(d.z*21.+d.x*4.);
    float veil=y-.26-.07*wave;
    float night=1.-smoothstep(.05,.38,mist.g);
    col+=night*vec3(.02,.34,.24)*exp(-abs(veil)*12.)*(.3+.7*vapor);
    vec2 cell=floor(d.xy*360.);
    float star=step(.996,hash2(cell))*(1.-smoothstep(.06,.36,length(fract(d.xy*360.)-.5)));
    col+=night*star*smoothstep(.04,.24,y)*vec3(.83,.87,1.);
    col+=vec3(.16,.105,.08)*exp(-abs(y-.16-wave*.018)*96.);
   }
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
  }`});
 const dome=new T.Mesh(new T.SphereGeometry(1800,48,24),sky);dome.renderOrder=-10;world.add(dome);
 const layers=[],tau=2*Math.PI;
 const palette=sea?[0x106db3,0x303286,0x081e59]:snow?[0x9a7aa6,0x5e5a92,0x30366e]:[0x4a6a4c,0x27473a,0x11291f];
 for(let j=0;j<3;j++){
  const layer=new T.Group();world.add(layer);layers.push(layer);
  const radius=970-j*300,positions=[],colors=[],base=new T.Color(palette[j]);
  function face(a,b,c,color){
   positions.push(...a,...b,...c);
   for(let k=0;k<3;k++)colors.push(color.r,color.g,color.b);
  }
  const count=sea?96:snow?80:128;
  const ridge=Array.from({length:count},(_,i)=>{
   const a=i*tau/count,r=radius*(.93+.07*random());
   const y=(snow?.037:sea?-.15:-.065)-j*.105+.07*Math.sin(5*a+j)+.04*Math.sin(11*a)+(random()-.45)*(snow?.21:.065);
   return [Math.sin(a)*r,y*radius,Math.cos(a)*r];
  });
  for(let i=0;i<count;i++){
   const a=ridge[i],b=ridge[(i+1)%count],bottom=p=>[p[0]*.65,-radius,p[2]*.65];
   const tint=base.clone().multiplyScalar(.78+random()*.39);
   face(a,b,bottom(a),tint);face(bottom(a),b,bottom(b),base);
   if(snow&&j<2&&a[1]>b[1]){
    const prev=ridge[(i+count-1)%count],mid=p=>a.map((x,k)=>x*.58+p[k]*.42);
    if(prev[1]<a[1])face(a,mid(b),mid(prev),new T.Color(j?0xbaacbf:0xffd7bc));
   }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  layer.add(new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false})));
  const dummy=new T.Object3D(),n=snow?170:320;
  const plants=new T.InstancedMesh(sea?new T.IcosahedronGeometry(1,0):new T.ConeGeometry(1,1,7),new T.MeshBasicMaterial({toneMapped:false}),n*3);
  for(let k=0;k<n;k++){
   const p=ridge[Math.floor(k*count/n)],h=radius*(.04+random()*.17)*(snow?.27:1),angle=random()*tau;
   for(let m=0;m<3;m++){
    dummy.position.set(p[0]*.96+Math.cos(angle)*5,p[1]+h*(m*.25-.06),p[2]*.96+Math.sin(angle)*5);
    const w=h*(.22-.047*m);
    dummy.scale.set(w,h*(sea?.37:.72),w);dummy.rotation.z=sea?.48*Math.sin(k+m):0;
    dummy.updateMatrix();plants.setMatrixAt(k*3+m,dummy.matrix);
    plants.setColorAt(k*3+m,base.clone().multiplyScalar(.7+m*.09));
   }
  }
  if(!snow||j===2)layer.add(plants);
 }
 const animate=landscape(world,layers,key,random);
 const particles=new T.BufferGeometry(),points=[];
 for(let i=0;i<900;i++)points.push((random()-.5)*600,(random()-.5)*340,(random()-.5)*600);
 particles.setAttribute('position',new T.Float32BufferAttribute(points,3));
 const drift=new T.Points(particles,new T.PointsMaterial({color:sea?0x99ffff:snow?0xffffff:0xffdf7a,size:1.05,transparent:true,opacity:.59}));
 world.add(drift);
 const school=new T.Group();world.add(school);
 if(sea)for(let i=0;i<36;i++){
  const fish=new T.Group(),mat=new T.MeshBasicMaterial({color:i%3?0x155578:0x1f7490});
  const body=new T.Mesh(new T.IcosahedronGeometry(1,0),mat);body.scale.set(5,1.85,1.4);fish.add(body);
  const tail=new T.Mesh(new T.ConeGeometry(2,3,3),mat);tail.position.x=-4.2;tail.rotation.z=-Math.PI/2;fish.add(tail);
  fish.position.set(random()*95-47,random()*29-14,220+random()*35);school.add(fish);
 }
 const eye=new T.PerspectiveCamera(39,1,.5,2400);
 // studio: on the map the biome is shown as a diorama against the open sky, without the far scenery.
 const names=['top','mist','deep'],defaults=names.map(k=>sky.uniforms[k].value.getHex());
 return (renderer,camera,t,height,studio=false,score=defaults)=>{
  names.forEach((k,i)=>sky.uniforms[k].value.setHex((score||defaults)[i]));
  animate(t);
  for(const l of layers)l.visible=!studio;school.visible=!studio;
  eye.aspect=camera.aspect;eye.updateProjectionMatrix();eye.quaternion.copy(camera.quaternion);
  sky.uniforms.time.value=t;sky.uniforms.height.value=height;
  layers.forEach((l,j)=>{l.position.y=-height*52;l.position.x=-camera.position.x*.026;l.position.z=-camera.position.z*.026;});
  drift.rotation.y=t*.018;drift.position.y=12*Math.sin(t*.2);
  school.rotation.y=t*.09+2.7;school.position.y=7*Math.sin(t*.45);
  renderer.clear();renderer.render(world,eye);renderer.clearDepth();
 };
}
