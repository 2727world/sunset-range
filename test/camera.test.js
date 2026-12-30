import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Pasture} from '../public/render/pasture.js';
import {Range} from '../public/render/world.js';
import {wrapAngle} from '../public/core/steering.js';
import {createSave,action} from '../public/core/life.js';
import {cowBody} from '../public/core/navigation.js';
import {highlands} from '../public/core/country.js';

function follower(){
 const s=createSave(48);
 assert.equal(action(s,{op:'turnout'}),'');
 assert.equal(action(s,{op:'unlatch'}),'');
 const p=s.outing,r=p.riders[0];
 const m=Object.assign(Object.create(Pasture.prototype),{
  target:new T.Vector3(),camera:new T.PerspectiveCamera(),scene:{fog:{}},ready:false
 });
 return {m,p,r,step(close=true,dt=1/60){
  m.frame(p,r,1.6,0,close,null,dt,true);
  assert.ok(m.camera.matrixWorld.elements.every(Number.isFinite));
  m.ready=true;
 }};
}
test('pasture follows left and right across north and stops with the player even beside a windmill',()=>{
 const {m,p,r,step}=follower();
 Object.assign(r,highlands[0].wind,{speed:0,heading:3.1,angle:3.1+Math.PI});
 m.track=p.herd[0].id;
 step();
 for(let i=0;i<136;i++){
  const start=m.orbit;
  m.controlYaw=r.heading=wrapAngle(r.heading+(i<60?.035:-.04));
  r.angle=r.heading+Math.PI;
  step();
  assert.ok(Math.abs(wrapAngle(m.orbit-start))<.043);
  assert.ok(Math.abs(wrapAngle(m.orbit-r.heading))<.14);
 }
 m.controlYaw=null;
 for(let i=0;i<140;i++)step();
 assert.ok(Math.abs(wrapAngle(m.orbit-r.heading))<.001);
 assert.ok(m.radius<9);
 m.drag(null,280,60);
 for(let i=0;i<80;i++)step();
 assert.ok(Math.abs(wrapAngle(m.orbit-r.heading+1.4))<.002);
 r.speed=1;
 for(let i=0;i<80;i++)step();
 assert.ok(Math.abs(wrapAngle(m.orbit-r.heading))<.001);
});
test('map switching never pans across the valley or inherits north when returning',()=>{
 const {m,r,step}=follower();
 Object.assign(r,{heading:-2.98,angle:Math.PI-2.98});
 step();
 const position=m.camera.position.clone();
 for(let j=0;j<12;j++){
  step(false);assert.equal(m.orbit,0);assert(m.radius>=98);
  m.drag(null,260,-64);
  step(true);assert(m.camera.position.distanceTo(position)<.0001);
 }
});
test('a passing cow does not repeatedly flip over the shoulder view, and V resets the camera boom',()=>{
 const w=Object.assign(Object.create(Range.prototype),{
  camera:new T.PerspectiveCamera(50,1.6),player:{root:new T.Group()},view:3,clock:0,
  person:new T.Vector3(-16,.008,1.1),truckBody:()=>null,bodies:[],yaw:0,pitch:-.09,doorAngle:0
 });
 w.positionCamera(0);
 assert.ok(w.player.root.visible);
 const cow=cowBody(-16,2.27,Math.PI/2,1);
 for(let i=0;i<48;i++){
  w.bodies=i%3?[cow]:[];
  w.positionCamera(0,1/60);
  if(i)assert.ok(!w.player.root.visible);
 }
 w.bodies=[];
 for(let i=0;i<30;i++)w.positionCamera(0,1/60);
 assert.ok(w.player.root.visible);
 w.switchView();assert.equal(w.view,1);assert.ok(!w.player.root.visible);
 w.yaw=-2.8;w.arm=.19;
 w.switchView();assert.equal(w.cameraYaw,w.yaw);assert.ok(w.player.root.visible);assert.ok(w.arm>2);
 w.driving=true;w.truck={rotation:{y:2.62}};
 w.switchView();assert.ok(Math.abs(w.cameraYaw-wrapAngle(2.62+Math.PI))<.001);
});
