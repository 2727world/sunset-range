import test from 'node:test';
import assert from 'node:assert/strict';
import {createSave,action} from '../public/core/life.js';
import {highlands,poolEdge,growthTonight,farFromHome,newGrass,bestGrazing} from '../public/core/country.js';
import {clearOfTimber,features} from '../public/core/terrain.js';
import {heightAt,constrain,allowed,bounds} from '../public/core/range.js';
import {readSave,validSave} from '../public/core/save.js';

test('the seven outlying meadows and pools are contiguous, grazeable and on foot-safe terrain',()=>{
 for(const f of highlands){
  assert(farFromHome(f.x,f.z)&&allowed(f.x,f.z));
  assert(clearOfTimber(f.x,f.z,9)&&clearOfTimber(f.pool.x,f.pool.z,8));
  assert(heightAt(f.pool.x,f.pool.z)<f.pool.level-.1);
  // Measure the actual irregular shoreline on all sides, not just a
  // fixed distance east that can be inside the inlet on the lake.
  const pool=f.pool;
  for(let j=0;j<64;j++){
   const a=j*Math.PI/32,x=Math.sin(a),z=Math.cos(a);
   const r=poolEdge(pool,pool.x+x,pool.z+z);
   const height=b=>heightAt(pool.x+x*(r+b),pool.z+z*(r+b));
   assert(r>=5.83&&r<=7.57);
   assert(height(-1)<pool.level-.17);
   assert(height(.8)>pool.level-.001);
   assert(height(.1)>height(-.1));
  }
 }
 assert(features.length>100);
 for(const o of features){
  const v={x:o.x,z:o.z+o.r+.39,angle:Math.PI};
  const hit=constrain({opened:-10,time:0},v,o.x,o.z+o.r,.39);
  assert(clearOfTimber(hit.x,hit.z,.39));
 }
 const sample=(x,z)=>heightAt(x,z);
 for(let x=bounds.left;x<11;x+=1.43)for(let z=bounds.top;z<16;z+=1.53){
  const h=sample(x,z);
  assert(Number.isFinite(h));
  assert(Math.abs(sample(x+1,z)-h)<.64&&Math.abs(sample(x,z+1)-h)<.64,[x,z]);
 }
});
test('rotation recovers grass during overnight care and migrates only missing parcels',()=>{
 const s=createSave(),field=highlands[4];
 const plot=s.range[4];
 plot.left=0;plot.last=s.day;
 const grazed=growthTonight(s,field);
 s.day+=2;
 const fresh=growthTonight(s,field);
 assert(fresh>grazed*2);
 plot.watered=s.day+1;
 assert(growthTonight(s,field)>fresh);
 const wet=growthTonight(s,field);
 assert.equal(action(s,{op:'sleep'}),'');assert.equal(plot.left,wet);
 assert(validSave(s));
 s.weather='rain';for(let n=0;n<100;n++)newGrass(s);
 assert(s.range.every((p,i)=>p.left===highlands[i].cap));
 const copy=structuredClone(s);
 delete copy.range;
 assert(validSave(readSave(JSON.stringify(copy))));
 const old=s.range[0].left;s.range[0].left=-1;assert(!validSave(s));s.range[0].left=old;
 for(const plot of s.range)plot.left=0;
 s.range[2].left=6.2;
 assert.equal(bestGrazing(s,{x:0,z:0},6.2),highlands[2]);
});
