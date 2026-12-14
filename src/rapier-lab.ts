import RAPIER from '@dimforge/rapier3d-compat';

export const STEP = 1 / 120;
export const radius = .28;
export const incline = -.18;
export const ramp = Object.freeze({ x: 0, y: 1.25, z: 0, halfWidth: 7, halfHeight: .24, halfDepth: 1.6 });
let ready: Promise<void> | undefined;
export async function makeRollingLab(){
 await (ready ??= RAPIER.init());
 const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
 world.timestep = STEP;
 const {x,y,z,halfWidth,halfHeight,halfDepth}=ramp;
 world.createCollider(RAPIER.ColliderDesc.cuboid(halfWidth,halfHeight,halfDepth).setTranslation(x,y,z)
  .setRotation({x:0,y:0,z:Math.sin(incline/2),w:Math.cos(incline/2)}).setFriction(.9));
 const ball = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setCcdEnabled(true).setLinearDamping(.13));
 world.createCollider(RAPIER.ColliderDesc.ball(radius).setFriction(.82).setRestitution(.02),ball);
 let carry=0,ticks=0,finished=false,failed=false,disposed=false;
 function reset(){
  ball.setTranslation({x:-6,y:3.1,z:0},true);
  ball.setRotation({x:0,y:0,z:0,w:1},true);
  ball.setLinvel({x:0,y:0,z:0},true);ball.setAngvel({x:0,y:0,z:0},true);
  carry=0;ticks=0;finished=false;failed=false;
 }
 reset();
 return {
  reset,
  step(dt: number,brake=false){
   if(!Number.isFinite(dt)||dt<=0||disposed||finished||failed)return;
   carry+=Math.min(dt,.1);
   while(carry+1e-9>=STEP&&!finished&&!failed){
    carry-=STEP;ticks++;
    ball.setLinearDamping(brake?5:.13);
    ball.setAngularDamping(brake?5:.05);
    world.step();
    const p=ball.translation();
    finished=p.x>=5.8&&p.y>0;failed=p.y<-.8||ticks>120*60;
   }
  },
  state(){return {position:ball.translation(),rotation:ball.rotation(),velocity:ball.linvel(),time:ticks*STEP,finished,failed};},
  dispose(){if(!disposed){disposed=true;world.free();}}
 };
}
