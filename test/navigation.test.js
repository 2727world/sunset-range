import test from 'node:test';
import assert from 'node:assert/strict';
import {blocked,free,cowBody,hitsCow,driveStep,driveable,pickup,dismount,safePoint,walkStep,restartTruck} from '../public/core/navigation.js';
import {sites,Range} from '../public/render/world.js';
import {startHaul,haulStep} from '../public/core/route.js';
import * as T from 'three';

test('every travel point has a walkable route from the yard, including the diner and kitchen doors and cabin stairs',()=>{
 const pitch=.25,n=510,m=210,seen=new Uint8Array(n*m),queue=[];
 const id=(x,z)=>Math.round((x+64)/pitch)+n*Math.round((z+19)/pitch);
 const t=restartTruck();
 const consider=p=>{
  if(seen[p])return;
  if(!free((p%n)*pitch-64,Math.floor(p/n)*pitch-19,t)){seen[p]=2;return}
  seen[p]=1;queue.push(p);
 };
 consider(id(0,7));
 for(let i=0;i<queue.length;i++)for(const d of [-n,-1,1,n])consider(queue[i]+d);
 for(const [name,place] of Object.entries(sites)){
  assert.ok(free(...place.spot,t),name+' clear');
  assert.equal(seen[id(...place.spot)],1,name+' reachable');
 }
 for(const spot of [[0,4.86],[7,-2.25],[15,-4.95],[-22,-9.3],[-49,23],[44,23],[-31,2.3]]){
  assert.equal(seen[id(...spot)],1,'passage '+spot);
 }
});
test('no way around rear ridge or highway rail, even on a long frame or at a corner',()=>{
 const truck=restartTruck();
 for(const [x,z] of [[-40,-12],[-40,13],[32,-2],[30.3,13.3],[14,-18.4],[0,32.01],[63,16],[-63,28]]){
  assert.ok(blocked(x,z));assert.ok(!driveable(pickup(x,z,Math.PI*.63)));
 }
 const p={x:-36,z:11};walkStep(p,0,-60,truck,[]);assert.ok(p.z>-17.6&&p.z<-17);
 walkStep(p,-12,-4,truck,[]);assert.ok(p.x>-37.6&&p.x<-37);
 const q={x:31,z:23};walkStep(q,0,-25,truck,[]);assert.ok(q.z>13.85);
 walkStep(q,60,0,truck,[]);assert.ok(q.x<62.6&&q.x>62);
 const run=driveStep(pickup(-35,-11,Math.PI),18,0,[]);
 assert.ok(run.stopped&&run.travel>2&&run.t.z>-15.3);
 const slide={x:1.3,z:5.8};walkStep(slide,2,-2,truck,[]);
 assert.ok(slide.x>3.2&&slide.z>=5.28);
});
test('pickup contacts on a rotated corner and a growing cow are resolved before the next step',()=>{
 const t=pickup(3,9,.73),cow=cowBody(-18,.8,1.1,1.15);
 assert.ok(hitsCow(cow,-16.6,1.5,.31));
 for(const p of [[3,9],[-18,.8],[-16.6,1.5],[-22,-4.2],[34,-27],[NaN,1]]){
  assert.equal(free(...p,t,[cow]),false);
  const q=safePoint(...p,t,[cow]);
  assert.equal(free(q.x,q.z,t,[cow]),true);
  assert.deepEqual(safePoint(q.x,q.z,t,[cow]),q);
 }
 const shoulder=pickup(-36.51,-7,0),exit=dismount(shoulder);
 assert.ok(driveable(shoulder));assert.ok(exit.x>shoulder.x&&free(exit.x,exit.z,shoulder));
 const p={x:0,z:8};walkStep(p,10,1,t,[cow]);assert.ok(p.x<4);
});
test('both delivery routes can be driven, recovered and parked without resetting the job clock or granting money',()=>{
 for(const day of [1,2]){
  const s={day,state:'ranch',minute:601,fuel:28,money:20,today:{km:0}};
  assert.equal(startHaul(s),'');const r=s.today.route;
  let vehicle=restartTruck(r);
  assert.ok(driveable(vehicle));
  const advance=(d,a,vel=3)=>{
   const {t,stopped}=driveStep(vehicle,d,a,[]);
   assert.ok(!stopped,JSON.stringify(t));vehicle=t;
   return haulStep(s,t.x,t.z,t.angle,vel,1);
  };
  advance(6,0);
  assert.equal(advance(2,0),'turn');
  // A quarter turn of radius 4.2 m finishes at the centre of the highway.
  advance(4.2*Math.PI/2,(r.east?1:-1)*Math.PI/2);
  assert.ok(Math.abs(vehicle.z-23)<.15);
  const world=Object.assign(Object.create(Range.prototype),{
   truck:new T.Group(),person:new T.Vector3(),bodies:[],positionCamera(){},speed:8
  });
  Object.assign(r,{x:36,z:-13,angle:0});world.resumeHaul(r);
  assert.equal(r.step,1);assert.equal(r.elapsed,3);assert.equal(r.z,23);
  world.recover(r);vehicle=world.truckBody();assert.ok(driveable(vehicle));
  assert.equal(r.elapsed,3);assert.equal(world.speed,0);assert.equal(r.parked,false);
  assert.equal(s.fuel,28);assert.equal(s.minute,601);assert.equal(s.money,20);assert.equal(s.today.km,0);
  assert.equal(advance(r.east?56:53,0,0),'park');
 }
});
