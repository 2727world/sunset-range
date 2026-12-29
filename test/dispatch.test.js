import {test} from 'node:test';
import assert from 'node:assert/strict';
import {action,createSave,tick} from '../public/core/life.js';
import {validSave,readSave} from '../public/core/save.js';
import {openCrossing,buffer,gridGap} from '../public/core/crossing.js';
import {vehicleStep} from '../public/core/pilot.js';
import {pickup,driveable,restartTruck,dismount} from '../public/core/navigation.js';
import {loading,navigation,haulStep,distance,fuelRate,atBay} from '../public/core/route.js';
import {sideRoads,laneZ,laneSlope,roadZ,roadY,direction,joinAt,onCounty} from '../public/core/highway.js';
import {depots,arrange,possible,plan,atEnd,returning,nextDrop,backHome,carries,returnBay} from '../public/core/freight.js';

const act=(s,op,id)=>assert.equal(action(s,{op,id}),'',op);
const confirm=s=>assert(validSave(s),'save step '+s.today.route?.step);
test('twelve loading docks are on flat shoulders, each link has continuous shoulders and two real junctions',()=>{
 assert.equal(depots.length,12);
 for(const p of depots){
  const sign=direction(p.east);
  for(const dir of [-1,1]){
   const truck=pickup(p.x,p.bay,sign*dir*Math.PI/2);
   assert(driveable(truck),p.name);assert(dismount(truck));
  }
  for(const x of [p.x-10,p.x+10])assert(Math.abs(roadY(p.x)-roadY(x))<.13);
 }
 for(const f of sideRoads){
  const d=direction(f.east);
  for(const i of [f.from,f.to])assert.equal(laneZ(f,i*d),roadZ(i*d));
  let openings=0,before=false;
  for(let u=f.from;u<=f.to;u+=.5){
   const x=d*u,z=laneZ(f,x),a=Math.atan2(d,laneSlope(f,x)*d);
   assert(driveable(pickup(x,z,a)),f.id+' at '+x);
   assert(!onCounty(x,z+f.side*9.6));
   const cut=Math.abs(z-roadZ(x))>18.22;
   if(cut!==before)openings++;
   before=cut;
   if(cut)assert(!onCounty(x,(roadZ(x)+z)/2),'closed grassy median');
  }
  assert.equal(openings,2);
 }
});
function drive(s,stops,back=true,hz=24,yieldTraffic=false){
 const dt=1/hz;
 act(s,'startHaul',stops.join('.'));
 const cash=s.money,start=s.fuel,r=s.today.route;
 let t=restartTruck(r),speed=0,braked=false;
 const keys={forward:1},brake={brake:true};
 const raw=action(s,{op:'finishHaul'});assert(raw);
 for(let j=0;j<310*hz;j++){
  tick(s,dt);
  if(carries(r,'chill')&&r.temperature>6&&!r.chiller)act(s,'compressor');
  const near=atBay(r)&&distance(r)<2.47;
  if(openCrossing(r)){
   assert(gridGap(r)>=buffer-.001);
   if(j%23===0){
    confirm(s);const prev=readSave(JSON.stringify(s));
    assert.deepEqual(prev.today.route.cross,r.cross);
   }
  }
  const move=near||yieldTraffic&&openCrossing(r)&&gridGap(r)<24?brake:keys;
  const v=vehicleStep({t,speed,move,dt,route:r,fuel:s.fuel,locked:loading(r)});
  assert(!v.stopped,stops.join(',')+' at '+t.x+' '+t.z);
  t=v.t;speed=v.speed;s.fuel-=Math.abs(v.travel)*fuelRate;
  const event=haulStep(s,t.x,t.z,t.angle,speed,dt,v.travel);
  if(j%257===0||event){
   const gps=navigation(r,speed);assert(Number.isFinite(gps.left+gps.angle));
   assert(driveable(restartTruck(r)));
   confirm(s);readSave(JSON.stringify(s));
  }
  if(event==='homebound')t=pickup(r.x,r.z,r.angle);
  if(backHome(r))break;
  if(atEnd(r)){
   if(!back)break;
   act(s,'backload');
   assert(action(s,{op:'backload'}));
  }
  if((!r.step||atBay(r)&&near&&r.parked)&&!r.busy){
   if(r.step&&!returning(r)){assert(action(s,{op:'transferHay',id:'wrong'}));braked=true}
   act(s,'transferHay',nextDrop(r).id);
   assert(action(s,{op:'transferHay'}));
   confirm(s);
  }
 }
 assert(braked);assert.equal(r.bumps,0);
 assert.equal(backHome(r),back);
 assert(Math.abs(s.fuel+r.litres-start)<.00001);
 assert.equal(s.money,cash);act(s,'finishHaul');
 assert(action(s,{op:'finishHaul'}));
 const f=s.today.freight;
 assert.equal(s.money,cash+f.pay);
 assert.equal(f.grade.length,stops.length);
 assert.equal(f.qty,back?4:0);
 assert.equal(f.back,back?plan(stops).returnPay:0);
 assert.deepEqual(readSave(JSON.stringify(s)).today.freight,f);
 return f;
}
test('every feasible one to three stop manifest drives the county, brakes and unloads, then brings real stock back to town',()=>{
 let n=0;
 for(let mask=1;mask<2**depots.length;mask++){
  const a=depots.filter((_,i)=>mask&(1<<i)).map(d=>d.id);
  if(!possible(a))continue;
  const order=arrange(a),s=createSave();s.fuel=60;
  const f=drive(s,order,true,[15,20,30][n%3]);n++;
  assert.equal(s.stock[f.item],12);
  assert.equal(s.totals.drops,order.length);
  assert.equal(s.totals.returns,1);
  const z=returnBay(f.east)[1];assert(z>13&&z<32);
 }
 assert.equal(n,72);
});
test('choose a second short dispatch but never resell an order or transfer a fare twice',()=>{
 const s=createSave();s.fuel=60;
 for(const id of ['cream.apple','apple.wind','clay.clay','cream.pine.scope.horse','unknown','__proto__','apple.'])
  assert(action(s,{op:'startHaul',id}),id);
 const f=drive(s,['cream'],false);
 for(const id of ['cream','east','west','cream.pine','stone.wind.rock'])assert(action(s,{op:'startHaul',id}));
 const g=drive(s,['clay','wind']);
 assert.equal(s.today.flows.freight,g.pay+f.pay);
 assert(action(s,{op:'startHaul',id:'scope'}));
 assert(s.today.contacts.some(v=>v.id==='ray'));
 act(s,'sleep');act(s,'morning');assert(!s.today.dispatches);
});
test('brake early on fragile runs, power refrigeration, reject forged stages, and recover on the correct side of the split',()=>{
 const s=createSave();
 act(s,'startHaul','apple.pine.horse');
 const r=s.today.route;
 for(const changes of [{stops:['cream','apple']},{stops:['apple','pine','horse','scope']},{step:6},{x:400,z:-90},{cargo:7},
  {manual:2},{coolant:2},{condition:-1},{grade:[105]},{temperature:200},{chiller:true}]){
  Object.assign(s.today,{route:{...r,...changes}});
  assert(!validSave(s),JSON.stringify(changes));
 }
 s.today.route=r;act(s,'transferHay');
 for(let i=0;i<4;i++)haulStep(s,r.x,r.z,0,0,.5);
 act(s,'compressor');const before=s.fuel;
 const x=joinAt(true);
 haulStep(s,x,23,1.48,11,.1,1,true);
 assert(s.fuel<before&&r.condition<90&&r.temperature<3.2);
 haulStep(s,x,23,1.48,0,.1,0);
 haulStep(s,212,roadZ(212),1.5,5,.1,1);
 const t=restartTruck(r);
 assert(t.x<=139&&t.x<r.x);
 const cash=s.money;act(s,'abortHaul');assert.equal(s.money,cash);
});

test('a moving herd stops traffic safely in both directions. Voluntary yielding earns one local contact on signing',()=>{
 for(const east of [true,false])for(const polite of [true,false])for(const hz of [12,60]){
  const s=createSave();s.day=2;s.fuel=60;
  const rep=s.rep;
  const stops=east?(hz===12?['pine','scope']:['lodge']):(hz===12?['wind','chapel']:['rodeo']);
  drive(s,stops,true,hz,polite);
  assert.equal(s.rep,rep+Number(polite));
  assert.equal(!!s.today.freight.yielded,polite);
  assert.equal(s.today.contacts.some(v=>v.reason==='crossing'),polite);
  assert(validSave(s));
 }
});
