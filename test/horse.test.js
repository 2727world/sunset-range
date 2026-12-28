import {test} from 'node:test';
import assert from 'node:assert/strict';
import {action,createSave} from '../public/core/life.js';
import {validSave,readSave} from '../public/core/save.js';
import {mounted} from '../public/core/horse.js';
import {allowed,grounds,near,dist,mouth,hinge,creek} from '../public/core/range.js';
import {trailTick,herdReport} from '../public/core/pasture.js';
import {command,newRoom,intent,enter,advance,view} from '../public/core/coop.js';

const send=(s,op,a={})=>{assert.equal(action(s,{op,...a}),'');assert(validSave(s))};
function ride(s){
 send(s,'saddle');
 trailTick(s,3);assert(mounted(s.outing.riders[0]));
 assert(validSave(s));
}
function path(s,id,seconds){
 const p=s.outing,r=p.riders[0],to=grounds[id];
 send(s,'lead',{x:to.x,z:to.z,id:'guide'});
 for(let t=0;t<seconds;t+=.2){
  const enter=r.z>mouth;
  trailTick(s,.2);assert(allowed(r.x,r.z));
  if(enter!==(r.z>mouth))assert(Math.abs(r.x)<hinge-1);
  assert(r.x<creek(r.z));
  if(mounted(r))assert(dist(r,r.horse)<.002);
 }
 assert(near(r,to),'rider did not reach '+id+' at '+[r.x,r.z]);assert(validSave(s));
}
test('the horse comes on call, waits by the gate, carries the rider between pastures, and returns to a walker',()=>{
 let s=createSave();send(s,'turnout');
 send(s,'saddle');trailTick(s,.09);send(s,'saddle');assert.equal(s.outing.riders[0].horse.mode,'stay');
 ride(s);assert(action(s,{op:'lead',x:0,z:-6}));
 send(s,'unlatch');path(s,'west',24);
 assert.equal(herdReport(s).ate,4);
 s=readSave(JSON.stringify(s));assert(mounted(s.outing.riders[0]));
 assert(action(s,{op:'throwDisc',value:.6,x:.1}));path(s,'spring',26);
 assert.equal(herdReport(s).drank,4);
 send(s,'saddle');trailTick(s,.4);assert(validSave(s));
 s=readSave(JSON.stringify(s));trailTick(s,1);
 assert.equal(s.outing.riders[0].horse.mode,'stay');
 path(s,'gate',22);
 const r=s.outing.riders[0];
 assert(dist(r,r.horse)>18);
 send(s,'saddle');
 for(let n=0;n<95&&!mounted(r);n++){
  const was=r.horse.z<mouth;
  trailTick(s,.2);
  if(was!==(r.horse.z<mouth))assert(Math.abs(r.horse.x)<hinge-1);
 }
 assert(mounted(r));
 const metres=Math.round(r.horse.metres);
 assert(metres>56);assert.equal(herdReport(s).inside,4);
 send(s,'stable');assert(s.today.pasture.full);assert.equal(s.today.ridden,metres);assert.equal(s.totals.ridden,metres);
});
test('fast riding respects the bank, distant rails, moving targets and a mid-mount save',()=>{
 for(let i=0;i<8;i++){
  let s=createSave(i+13);send(s,'turnout');ride(s);send(s,'unlatch');
  path(s,'east',15);const r=s.outing.riders[0];
  for(let j=0;j<80;j++){
   const a=(i+j*.25)*Math.PI*.26;
   const x=Math.max(-36,Math.min(29,r.x+Math.sin(a)*12)),z=Math.min(32,Math.max(-31,r.z+Math.cos(a)*12));
   if(z<=32&&z>=-31&&x>=-36&&x<=31)send(s,'lead',{x,z,run:true});
   trailTick(s,1.5);
   assert(allowed(r.x,r.z)&&r.x<=creek(r.z)-.97);
   assert(validSave(s));
  }
  send(s,'saddle');trailTick(s,.38);
  const saved=readSave(JSON.stringify(s));
  for(const data of [{mode:'flight'},{at:1e18},{speed:-1},{metres:-12},{footX:-49}]){
   const copy=structuredClone(saved);Object.assign(copy.outing.riders[0].horse,data);assert(!validSave(copy));
  }
 }
});
test('partners can mount independently and stale toggles do not dismount another player',()=>{
 const m=newRoom(138);
 for(let i=0;i<4;i++)enter(m,i,'牧手'+i);
 for(let i=0;i<4;i++)command(m,i,{op:'ready',value:true});
 advance(m,3);
 const requests=m.players.map((v,i)=>intent(view(m,i),{op:'turnout'}));
 assert.equal(command(m,0,requests[0]),'');
 for(let i=0;i<4;i++){
  const call=intent(view(m,i),{op:'saddle'});
  assert.equal(command(m,i,call),'');assert(command(m,i,call));
 }
 advance(m,5);assert(m.game.outing.riders.every(mounted));
 assert.equal(command(m,3,intent(view(m,3),{op:'saddle'})),'');
 advance(m,1.3);
 assert(!mounted(m.game.outing.riders[3]));assert(m.game.outing.riders.slice(0,3).every(mounted));
 assert(validSave(m.game));
});

test('clicks during a call, mount or dismount carry through the animation, including a reload',()=>{
 for(const phase of ['call','up','down']){
  let s=createSave(17);send(s,'turnout');send(s,'unlatch');send(s,'saddle');
  if(phase==='up')for(let i=0;i<90&&s.outing.riders[0].horse.mode!=='up';i++)trailTick(s,.05);
  if(phase==='down'){
   trailTick(s,3);path(s,'spring',20);send(s,'saddle');trailTick(s,.13);
  }
  assert.equal(s.outing.riders[0].horse.mode,phase);
  send(s,'lead',{...grounds.east,id:'guide'});
  send(s,'lead',{...grounds.shade,id:'guide'});
  s=readSave(JSON.stringify(s));
  const r=s.outing.riders[0];assert.equal(r.horse.route.z,grounds.shade.z);
  trailTick(s,26);
  assert(near(r,grounds.shade));assert.equal(r.horse.route,undefined);
  assert.equal(mounted(r),phase!=='down');assert(validSave(s));
 }
});
test('manual steering supersedes a buffered route, cancelling a call keeps the selected destination on foot',()=>{
 const s=createSave(9);send(s,'turnout');send(s,'unlatch');
 const r=s.outing.riders[0];
 send(s,'saddle');send(s,'lead',{...grounds.east,id:'guide'});
 send(s,'lead',{move:true,x:r.x,z:r.z,value:0});
 trailTick(s,4);assert(mounted(r));assert(near(r,grounds.gate));
 send(s,'saddle');trailTick(s,2);
 send(s,'saddle');send(s,'lead',{x:grounds.west.x,z:grounds.west.z});send(s,'saddle');
 trailTick(s,20);assert(!mounted(r));assert(near(r,grounds.west));
});

test('a call beside a hinge, bank or corner brings a flank within reach, with a stable foothold',()=>{
 const locations=[[-36,-31],[-6,16.591],[-4,18.07],[4.55,19],[8.97,31.91],[creek(.1)-.4,.1]];
 for(const [x,z] of locations)for(let i=0;i<8;i++){
  const s=createSave(917);
  send(s,'turnout');send(s,'unlatch');trailTick(s,2);
  const r=s.outing.riders[0],h=r.horse;
  Object.assign(r,{x,z,tx:x,tz:z,angle:i*Math.PI/4,rest:true,heading:null});
  Object.assign(h,{x:2.24,z:25.11});
  send(s,'saddle');let footing;
  for(let j=0;j<110&&!mounted(r);j++){
   trailTick(s,.2);
   if(h.mode!=='up')continue;
   const dx=h.footX-h.x,dz=h.footZ-h.z,a=h.angle;
   const side=h.side*(Math.cos(a)*dx-Math.sin(a)*dz);
   assert(side>.89&&side<1.29&&Math.abs(Math.sin(a)*dx+Math.cos(a)*dz)<.18);
   const spot=[h.x,h.z,h.angle,h.footX,h.footZ];
   if(footing)assert.deepEqual(footing,spot);else footing=spot;
  }
  assert.ok(footing&&mounted(r),'stuck at '+[x,z,i]);assert(validSave(s));
 }
});

test('a dismount uses the free flank when a partner is standing on the other side',()=>{
 const s=createSave(526);send(s,'turnout');ride(s);
 const p=s.outing,r=p.riders[0],h=r.horse;
 Object.assign(r,{x:0,z:24,angle:0});
 Object.assign(h,{x:0,z:24,angle:0});
 for(let i=0;i<p.herd.length;i++)p.herd[i].z=29;
 p.riders[1]={...r,x:1.05,z:24,horse:undefined};
 assert.equal(action(s,{op:'saddle'}),'');
 assert.equal(h.mode,'down');assert(h.footX<-.96);assert.equal(h.side,-1);
});
