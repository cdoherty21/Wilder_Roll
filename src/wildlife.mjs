// Lightweight silhouettes with hinged fins/wings. Pure scenery, never collision.
import * as T from 'three';
import {spine,radius} from './terrain.ts';
const tau=Math.PI*2;
const ell=new T.SphereGeometry(1,12,7),cone=new T.ConeGeometry(1,1,6);
const mat=color=>new T.MeshStandardMaterial({color,roughness:.78,side:T.DoubleSide,flatShading:true});
function mesh(g,m,pos,size,owner){
 const p=new T.Mesh(g,m);p.position.set(...pos);p.scale.set(...size);owner.add(p);return p;
}
function fin(ray){
 const pos=[0,0,-5,0,.8,6,ray?12:10,0,3,ray?18:15,-.45,8,6,-.3,7];
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex([0,1,2,1,3,2,1,4,3]);g.computeVertexNormals();return g;
}
export function addWildlife(key,cfg,root,atmosphere){
 const ray=key==='reef',stages=ray?[0,3,6,8]:[1,3,7,9],wing=fin(ray);
 const body=mat(ray?0x306376:0x503627),pale=mat(ray?0xb6dacd:0xf9e4c3),dark=mat(ray?0x213f52:0x39291f);
 for(const i of stages){
  const a=new T.Group();root.add(a);const y0=cfg.stages[i].low+(ray?49:100);
  const [cx,cz]=spine(key,y0),r=radius(key,y0)+(ray?91:115);
  mesh(ell,body,[0,0,0],ray?[6,1.65,8.6]:[2.4,2.2,6],a);
  mesh(ell,pale,[0,-.7,-2.3],ray?[4.7,1.2,5.3]:[1.65,1.67,2.2],a);
  const tail=mesh(cone,dark,[0,0,ray?15:7],ray?[.7,14,.7]:[2.6,6,.52],a);tail.rotation.x=Math.PI/2;
  if(!ray)mesh(cone,pale,[0,.4,-7],[.8,2,.8],a).rotation.x=-Math.PI/2;
  const wings=[];
  for(const sign of [-1,1]){
   const hinge=new T.Group();a.add(hinge);hinge.position.x=sign*(ray?3:1.8);hinge.scale.x=sign;
   mesh(wing,ray?body:dark,[0,0,0],[1,1,1],hinge);wings.push({sign,hinge});
  }
  atmosphere.push({i,update(t){
   const angle=t*(ray?.174:.26)+i*2.3;
   const y=y0+14*Math.sin(angle*2+i);
   a.position.set(cx+r*Math.sin(angle),y,cz+r*Math.cos(angle));
   a.rotation.y=-angle-Math.PI/2;
   a.rotation.z=.14*Math.sin(angle*2);
   const beat=ray?.33*Math.sin(t*2.4+i):.55*Math.sin(t*5+i)*Math.pow(.5+.5*Math.sin(t*.56+i),2);
   for(const {sign,hinge} of wings)hinge.rotation.z=sign*beat;
   if(ray)tail.rotation.y=.25*Math.sin(t*2+i);
  }});
 }
}
