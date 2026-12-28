import test from 'node:test';
import assert from 'node:assert/strict';
import {blocked,walkStep} from '../public/core/navigation.js';

test('the kitchen can reach the front door around both ends of the bar without going outdoors',()=>{
 for(const sign of [-1,1]){
  const pos={x:0,z:-2.46};
  for(const [x,z] of [[5.86*sign,-2.46],[5.86*sign,1.08],[0,1.08],[0,5.8]]){
   const n=Math.ceil(Math.hypot(x-pos.x,z-pos.z)*16);
   const dx=(x-pos.x)/n,dz=(z-pos.z)/n;
   for(let j=0;j<n;j++){
    walkStep(pos,dx,dz,null,[]);
    assert.ok(!blocked(pos.x,pos.z,.52),'clearance at '+JSON.stringify(pos));
   }
   assert.ok(Math.hypot(pos.x-x,pos.z-z)<.001);
  }
  assert.ok(blocked(5.64*sign,3.34),'window booths still solid');
  assert.ok(blocked(3.09*sign,.09),'stools still solid');
 }
});
test('all kitchen stations share an unobstructed line to the side entrance',()=>{
 const pos={x:-5.43,z:-2.36};
 walkStep(pos,14,0,null,[]);
 assert.ok(pos.x>8.5);
 walkStep(pos,-14,0,null,[]);
 assert.ok(pos.x<-5.4);
});

test('both glass leaves open away from arriving shoulders, wait, and close without sweeping through another visitor',async()=>{
 const {doorContact,swingDoor}=await import('../public/core/entrance.js');
 for(const sign of [-1,1])for(const start of [-.78,-.45,0,.45,.78])for(const dt of [1/120,1/24,.08,.17]){
  const v={x:start,z:4.78-2.41*sign};
  let a=0,rang=0,open=false,waited=false;
  for(let i=0;i<Math.ceil(1.61/dt);i++){
   const near=Math.abs(v.z-4.78)<.54;
   if(near&&!waited){
    waited=true;
    for(let j=0;j<12;j++)a=swingDoor(a,[v],dt).angle;
    assert(Math.abs(a)>1.4);
   }
   const last={...v};
   walkStep(v,0,dt*4.65*sign,null,[],a);
   const q=swingDoor(a,[v],dt);
   if(q.open&&!open)rang++;
   open=q.open;a=q.angle;
   assert(Math.abs(v.z-last.z)<=4.65*dt+.001);
   assert(!doorContact(v.x,v.z,.385,a),JSON.stringify({v,a,sign,dt}));
   if(near)assert.equal(Math.sign(a),sign);
  }
  assert((v.z-4.78)*sign>2.4,JSON.stringify({v,sign,a,dt}));
  assert.equal(rang,1);
  for(let j=0;j<256;j++)a=swingDoor(a,[v],1/60).angle;
  assert.equal(a,0);
 }
});

test('the cabin leaves an aisle to the bed, chest, ledger and front steps, with solid furnishings',()=>{
 const p={x:15,z:-1};
 for(const [x,z] of [[15,-6.44],[12.49,-6.44],[15,-6.44],[15,-9.44],[15,-8.21],[16.4,-8.21],[15,-8.21],[15,-1]]){
  walkStep(p,x-p.x,z-p.z,null,[]);
  assert.ok(Math.hypot(p.x-x,p.z-z)<.012,JSON.stringify(p));
 }
 for(const [x,z] of [[13,-8.45],[15.1,-10.07],[16.25,-9.93],[17.13,-9.69],[16.94,-8.21],[17.9,-5.33]])
  assert.ok(blocked(x,z,.025));
});
