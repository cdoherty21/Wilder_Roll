import * as T from './vendor/three.module.min.js';

// Batch the silhouettes by shape. The closest layer has the most parallax.
export function landscape(world,layers,key,rng){
 const ocean=key==='reef',alpine=key==='peak',tau=Math.PI*2;
 const shapes={stone:new T.IcosahedronGeometry(1,0),pole:new T.CylinderGeometry(.62,1,1,6),peak:new T.ConeGeometry(1,1,7)};
 const matrix=new T.Object3D(),color=new T.Color();
 for(let band=0;band<3;band++){
  const batch={stone:[],pole:[],peak:[]};
  function piece(shape,x,y,z,w,h,d,tint,roll=0,heading=0){
   matrix.position.set(x,y,z);matrix.scale.set(w,h,d);
   matrix.rotation.set(0,heading,roll,'YXZ');matrix.updateMatrix();
   batch[shape].push([matrix.matrix.clone(),color.setHex(tint).multiplyScalar(.8+rng()*.34).clone()]);
  }
  const n=band===0?36:band===1?56:84;
  for(let i=0;i<n;i++){
   const a=tau*(i+rng())/n,r=[805,532,285][band]*(.91+rng()*.13);
   const x=Math.sin(a)*r,z=Math.cos(a)*r,y=r*(-.15-.07*band+.08*Math.cos(a*5)+rng()*.12);
   const size=r*(.055+rng()*.105);
   if(ocean){
    const rock=[0x236f83,0x145273,0x103854][band];
    piece('stone',x,y-size,z,size,size*1.55,size*.76,rock,rng()*.42,a);
    const tint=[0x338491,0x246a80,0x245276,0x674969][(i+band)%4];
    for(let j=-2;j<=2;j++){
     const h=size*(.45+rng()*.94),angle=j*.27;
     const offset=Math.sin(angle)*h*.5;
     const px=x+Math.cos(a)*offset,pz=z-Math.sin(a)*offset;
     piece('pole',px,y+h*.46,pz,size*.052,h,size*.052,tint,-angle,a);
     for(let k of [-1,1]){
      const u=offset*2+k*h*.087;
      piece('pole',x+Math.cos(a)*u,y+h*.99,z-Math.sin(a)*u,size*.025,h*.35,size*.025,tint,-angle-k*.62,a);
     }
    }
   }else if(alpine){
    const h=r*(.12+rng()*.27),w=size*1.63;
    const tint=[0x936f92,0x605f8c,0x373e6b][band];
    const ice=[0xffdfc4,0xd3bbcd,0x919bc4][band];
    piece('peak',x,y-h*.18,z,w,h*1.55,w*.8,tint,0,a);
    piece('peak',x,y+h*.397,z,w*.28,h*.414,w*.225,ice,0,a);
    for(let j=0;j<4;j++){
     const u=(rng()-.5)*w*.43;
     piece('stone',x+u*Math.cos(a),y+h*.345,z-u*Math.sin(a),w*.083,h*.096,w*.2,ice,.44,a);
    }
   }else{
    const h=r*(.15+.34*rng()),w=size*.064;
    const bark=[0x51716a,0x325551,0x173c3d][band];
    piece('pole',x,y-h*.34,z,w,h*2,w,bark);
    for(let j=0;j<8;j++){
     const v=y+h*(.15+j*.066),b=size*(1-j*.066)*(.53+.42*rng()),k=j%2?1:-1;
     const u=k*b*.55;
     piece('pole',x+u*Math.cos(a)*.5,v,z-u*Math.sin(a)*.5,w*.34,b*.75,w*.34,bark,-k*.98,a);
     piece('stone',x+u*Math.cos(a),v+b*.19,z-u*Math.sin(a),b*.85,b*.38,b*.8,[0x658675,0x366858,0x1c4b42][band],k*.12,a);
    }
   }
  }
  for(const [kind,items] of Object.entries(batch)){
   if(!items.length)continue;
   const mesh=new T.InstancedMesh(shapes[kind],new T.MeshBasicMaterial({toneMapped:false}),items.length);
   items.forEach(([mat,c],i)=>{mesh.setMatrixAt(i,mat);mesh.setColorAt(i,c);});
   layers[band].add(mesh);
  }
 }
 const flock=new T.Group();world.add(flock);
 const wings=new T.InstancedMesh(shapes.stone,new T.MeshBasicMaterial({color:ocean?0x26698a:alpine?0x493d61:0x173639}),48);
 flock.add(wings);
 const bodies=Array.from({length:24},(_,i)=>({a:Math.floor(i/6)*1.57+i%6*.042,y:rng()*26-14,r:172+rng()*30}));
 return t=>{
  flock.rotation.y=t*(ocean?.048:.071);
  bodies.forEach(({a,y,r},i)=>{
   const beat=Math.sin(t*(ocean?1.9:4.8)+i*.7)*.54,w=ocean?4:2.1;
   for(let j=0;j<2;j++){
    const k=j?1:-1,d=r+k*w*Math.cos(beat);
    matrix.position.set(Math.sin(a)*d,y+Math.sin(t*.6+i)*3+w*Math.sin(beat),Math.cos(a)*d);
    matrix.rotation.set(-k*beat,a,0,'YXZ');matrix.scale.set(w*.36,.28,w*1.13);matrix.updateMatrix();
    wings.setMatrixAt(i*2+j,matrix.matrix);
   }
  });
  wings.instanceMatrix.needsUpdate=true;
 };
}
