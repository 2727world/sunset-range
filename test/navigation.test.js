import {crossings,street,neighborAt,doorstep} from '../public/core/street.js';
import {addresses} from '../public/core/community.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {blocked,free,cowBody,hitsCow,driveStep,driveable,pickup,dismount,safePoint,walkStep,restartTruck} from '../public/core/navigation.js';
import {sites,Range} from '../public/render/world.js';
import {startHaul,haulStep,transferHay} from '../public/core/route.js';
import {trip,roadZ,roadPose,bay,routeLength,direction,widthsAt} from '../public/core/highway.js';
import * as T from 'three';

test('every travel point has a walkable route from the yard, including the diner and kitchen doors and cabin stairs',()=>{
 const pitch=.25,n=510,m=236,seen=new Uint8Array(n*m),queue=[];
 const id=(x,z)=>Math.round((x+64)/pitch)+n*Math.round((z+19)/pitch);
 const t=restartTruck();
 const consider=p=>{
  if(p<0||p>=n*m||p%n===0||p%n===n-1||seen[p])return;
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
 for(const [x,z] of [[-40,-12],[-40,13],[32,-2],[30.3,13.3],[14,-18.4],[10,32.01],[.53,38.73],[884,28],[-766,11],[215,65],[215,109]]){
  assert.ok(blocked(x,z));assert.ok(!driveable(pickup(x,z,Math.PI*.63)));
 }
 const p={x:-36,z:11};walkStep(p,0,-60,truck,[]);assert.ok(p.z>-17.6&&p.z<-17);
 walkStep(p,-12,-4,truck,[]);assert.ok(p.x>-37.6&&p.x<-37);
 const q={x:31,z:23};walkStep(q,0,-25,truck,[]);assert.ok(q.z>13.85);
 walkStep(q,60,0,truck,[]);assert.ok(q.x<=63&&q.x>62);
 walkStep(q,0,9,truck,[]);walkStep(q,28,0,truck,[]);assert.ok(q.x>90&&q.x<92);
 walkStep(q,100,0,truck,[]);assert.ok(q.x<148&&q.x>101);
 const run=driveStep(pickup(-35,-11,Math.PI),18,0,[]);
 assert.ok(run.stopped&&run.travel>2&&run.t.z>-15.3);
 const slide={x:1.3,z:5.8};walkStep(slide,2,-2,truck,[]);
 assert.ok(slide.x>3.2&&slide.z>=5.28);
});
test('three pedestrian crossings open onto the whole boardwalk but stop the pickup',()=>{
 for(const [x,r] of crossings){
  const start={x,z:18},truck=restartTruck();
  walkStep(start,0,17.8,truck,[]);
  assert(Math.abs(start.z-35.8)<.01,'crosswalk '+x);
  assert(blocked(x-r-.31,32)&&blocked(x+r+.31,32));
  const stop=driveStep(pickup(x,18,0),19,0,[]);
  assert(stop.stopped&&stop.t.z<29.51&&stop.t.z>29.2);
  for(const id of addresses){
   const v={...start},goal=doorstep(id);
   walkStep(v,goal.x-v.x,0,truck,[]);
   assert(Math.abs(v.x-goal.x)<.001);
   assert.equal(neighborAt(v.x,v.z),id);
   assert.equal(Range.prototype.near.call({person:v}), 'town');
   walkStep(v,0,28,truck,[]);
   assert(v.z>37.51&&v.z<37.78,'counter '+id);
  }
 }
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
  assert.equal(transferHay(s),'');
  while(r.busy)haulStep(s,r.x,r.z,0,0,.25);
  assert.equal(r.step,1);
  advance(6,0);
  assert.equal(advance(2,0),'turn');
  // A quarter turn of radius 4.2 m finishes at the centre of the highway.
  advance(4.2*Math.PI/2,(r.east?1:-1)*Math.PI/2);
  assert.ok(Math.abs(vehicle.z-23)<.15);
  const world=Object.assign(Object.create(Range.prototype),{
   truck:new T.Group(),person:new T.Vector3(),bodies:[],positionCamera(){},speed:8
  });
  Object.assign(r,{x:36,z:-13,angle:0});world.resumeHaul(r);
  assert.equal(r.step,2);assert.equal(r.elapsed,1.5);assert.equal(r.z,23);
  world.recover(r);vehicle=world.truckBody();assert.ok(driveable(vehicle));
  assert.equal(r.elapsed,1.5);assert.equal(world.speed,0);assert.equal(r.parked,false);
  assert.equal(s.fuel,28);assert.equal(s.minute,601);assert.equal(s.money,20);assert.equal(s.today.km,0);
  assert.equal(advance(r.east?56:53,0,0),'');
  assert.equal(r.step,2);assert.equal(r.cargo,8);
 }
});

test('full roads are continuous at every turn, the stopping areas are reachable and the rails contain the pickup',()=>{
 for(const east of [true,false]){
  const d=direction(east),road=trip(east);
  assert.ok(routeLength(east)>800);
  let t=pickup(0,23,d*Math.PI/2);
  for(let i=1;i<=road.end-4;i++){
   const x=i*d,p=roadPose(x,east);
   const length=Math.hypot(p.x-t.x,p.z-t.z);
   const next=driveStep(t,length,p.angle-t.angle,[]);
   assert.equal(next.stopped,false,'clipped '+x);
   assert.ok(Math.abs(next.t.z-p.z)<.92,'drift '+x);
   t=next.t;
   const [min,max]=widthsAt(x);
   if(i>street.end)assert.ok(blocked(x,roadZ(x)+max+9.42));
   else assert.ok(!driveable(pickup(x,roadZ(x)+9.42,p.angle)));
   if(i>63)assert.ok(blocked(x,roadZ(x)+min-9.74));
   if(i>94&&i%8===0){
    for(const side of [-1,1]){
     const wall=driveStep(pickup(x,p.z+(side>0?max:min),side>0?0:Math.PI),14,0,[]);
     assert.ok(wall.stopped);assert.ok(wall.travel<7);
    }
   }
  }
  assert.equal(driveStep(t,6,0,[]).stopped,true);
  for(const i of [0,1]){
   const [x,z]=bay(east,i);
   const vehicle=pickup(x,z,d*Math.PI/2);
   assert.ok(driveable(vehicle));assert.ok(dismount(vehicle));
   assert.ok(free(...Object.values(safePoint(x,roadZ(x)+9.8,null))));
  }
 }
});

test('the camera clears a low fence but stays below pendant lamps, awning, and solid geometry',async()=>{
 const {chase,occluded,floorAt}=await import('../public/core/sight.js');
 const pos={x:-10.63,y:1.27,z:4.32};
 const clear=chase(pos,Math.PI/2,-.245,3.31,null,[],0);
 assert.equal(clear.range,3.31);
 assert(clear.tilt<-.245);
 for(const [x,z,h] of [[15,-1.52,.107],[15,-2,.227],[15,-2.41,.351],[15,-2.9,.384],[0,5.91,.105]]){
  assert.equal(floorAt(x,z),h);
 }
 assert(occluded(5.83,2.35,-.52,null,[],0));
 assert(occluded(0,2.74,5.89,null,[],0));
 assert(occluded(0,1.66,4.78,null,[],0));
 assert(!occluded(0,1.66,4.78,null,[],1.53));
 const t=restartTruck();
 for(const place of Object.values(sites)){
  const [x,z]=place.spot,y=floorAt(x,z)+1.26;
  let lift=0;
  for(let i=0;i<72;i++){
   const yaw=i*Math.PI/12,tilt=[-.815,-.231,.506][Math.floor(i/24)];
   const v=chase({x,z,y},yaw,tilt,3.31,t,[],0,null,lift,1/45);
   lift=tilt-v.tilt;
   const k=v.range*Math.cos(v.tilt);
   if(k<.85)continue;
   const lens=[x+Math.sin(yaw)*k,y-v.range*Math.sin(v.tilt),z+Math.cos(yaw)*k];
   assert(!occluded(...lens,t,[],0),place.label+' '+lens);
  }
 }
});

test('every travel waypoint operates its own station, never the fridge or till behind a wall',async()=>{
 const {Range,sites}=await import('../public/render/world.js');
 const {clearView}=await import('../public/core/navigation.js');
 const {floorAt}=await import('../public/core/sight.js');
 const {Vector3}=await import('three');
 const world={truck:{position:new Vector3(6.77,.01,9.34)},cows:new Map()};
 function nearest(x,z){
  world.person=new Vector3(x,floorAt(x,z),z);
  return Range.prototype.near.call(world);
 }
 for(const [id,q] of Object.entries(sites))assert.equal(nearest(...q.spot),id);
 for(const p of [[0,-5.494],[3.67,-5.458],[-5.55,-5.51],[18.989,-8.6]])assert.equal(nearest(...p),null);
 assert.equal(nearest(-20.91,-13.14),'workroom');
 const sight=(x,z,u,w,y=1.78)=>clearView({x,y,z},{x:u,z:w,y});
 assert.equal(sight(-17,-9.33,-18,-4.1),false);
 assert.equal(sight(-22,-9.33,-22,-4.1),true);
 assert.equal(sight(-22,-9.33,-22,-4.1,1.25),false);
 assert.equal(sight(18.99,-9,16,-9),false);
 assert.equal(sight(15,-2.8,15,-8.18),true);
});
