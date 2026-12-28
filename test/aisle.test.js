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
