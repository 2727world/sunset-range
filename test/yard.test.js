import {test} from 'node:test';
import assert from 'node:assert/strict';
import {action,createSave} from '../public/core/life.js';
import {manifest,loadGrid,loadCells,fuelOffer} from '../public/core/yard.js';
import {validSave,readSave} from '../public/core/save.js';
import {newRoom,enter,command,advance,view,intent} from '../public/core/coop.js';

function reject(s,a){
 const before=structuredClone(s);assert(action(s,a));assert.deepEqual(s,before);
}
const work=(s,a)=>{assert.equal(action(s,a),'');assert(validSave(s))};
const points=s=>manifest(s).map((v,i)=>({op:'placeLoad',i,...v.hint}));
test('all manifests tile the 4×4 pickup bed, the grab point always belongs to the selected parcel',()=>{
 const angles=new Set(),shapes=new Set();
 for(let seed=1;seed<28;seed++){
  const s=createSave(seed);
  for(s.day=1;s.day<=114;s.day++){
   const plan=manifest(s),list=points(s);
   assert.deepEqual(plan,manifest(s));
   for(const {i,to,value} of list){
    const tile=loadCells(plan,i,to,value);assert(tile.includes(to));
    assert(tile.length>=2&&tile.length<=4);assert.equal(new Set(tile).size,tile.length);
    assert(tile.every(k=>k>=0&&k<16));
    angles.add(value);if(s.day===1)assert.equal(value,0);
   }
   const grid=loadGrid(plan,list);
   assert(!grid.includes(-1));shapes.add(grid.join(''));
  }
 }
 assert.equal(angles.size,4);assert(shapes.size>12);
});
test('the depot restores a half load, allows unloading, refuses overlaps, settles only one job and charges no fuel',()=>{
 const s=createSave(),job=points(s),{minute,money,fuel}=s;
 reject(s,{op:'chore',id:'job'});reject(s,{op:'chore',id:'gas'});
 for(const data of [{value:4},{value:-1},{value:null},{to:15},{to:16},{to:2.5},{i:6},{i:null}]){
  reject(s,{...job[0],...data});
 }
 work(s,job[0]);reject(s,job[0]);reject(s,{...job[1],to:job[0].to});
 reject(s,{op:'tieLoad',i:1});reject(s,{op:'startHaul',id:'west'});
 for(const a of job.slice(1,3))work(s,a);
 const t=readSave(JSON.stringify(s));assert.deepEqual(t.today.load,s.today.load);
 for(const a of job.slice(3))work(t,a);
 work(t,{op:'tieLoad',i:1});reject(t,{op:'tieLoad',i:1});
 work(t,{op:'takeLoad',i:3});assert.equal(t.today.load.ties,0);
 reject(t,{op:'takeLoad',i:3});work(t,job[3]);
 work(t,{op:'tieLoad',i:0});work(t,{op:'tieLoad',i:1});
 assert.equal(t.money,money+58);assert.equal(t.today.flows.freight,58);
 assert.equal(t.minute,minute+100);assert.equal(t.fuel,fuel);assert(t.today.packed);
 assert.equal(t.totals.packed,1);assert(readSave(JSON.stringify(t)).today.packed);
 reject(t,{op:'tieLoad',i:1});reject(t,job[0]);reject(t,{op:'startHaul',id:'west'});
 work(s,{op:'clearLoad'});assert(!s.today.load);work(s,{op:'startHaul',id:'west'});
 reject(s,job[0]);reject(s,{op:'refuel',value:5});
});
test('fuel is priced by actual volume with no overdraft, including the final fractional litre',()=>{
 const s=createSave();
 for(const value of [null,0,-1,NaN,.04,Infinity,'5',true,600])reject(s,{op:'refuel',value});
 work(s,{op:'refuel',value:4.761});
 assert.equal(s.fuel,38.7);assert.equal(s.money,538.59);
 assert.deepEqual(s.today.pump,{volume:4.7,bill:1.41});
 s.money=.13;assert.equal(fuelOffer(s).volume,.4);work(s,{op:'refuel',value:12});
 assert.equal(s.money,.01);assert.equal(s.today.flows.upkeep,-1.53);reject(s,{op:'refuel',value:5});
 s.money=20;s.fuel=59.846;
 work(s,{op:'refuel',value:60});assert.equal(s.fuel,60);assert.equal(s.money,19.95);
 assert.equal(s.today.flows.upkeep,-1.58);reject(s,{op:'refuel',value:1});
 for(const pump of [null,false,{volume:NaN,bill:3},{volume:2,bill:-1},{volume:1e12,bill:3}]){
  const q=structuredClone(s);q.today.pump=pump;assert(!validSave(q));
 }
 for(const load of [null,{},false,{items:[null],ties:0},{items:[],ties:1},{items:[points(s)[0],points(s)[0]],ties:0}]){
  const q=structuredClone(s);q.today.load=load;assert(!validSave(q));
 }
});
test('different players load and tighten opposite straps simultaneously without duplicate freight or fuel charges',()=>{
 const m=newRoom(2);
 for(let i=0;i<2;i++)enter(m,i,'司机'+i);
 for(let i=0;i<2;i++)assert.equal(command(m,i,{op:'ready',value:true}),'');
 advance(m,3);
 const s=m.game,send=(i,data)=>command(m,i,data),act=(i,data)=>intent(view(m,i),data);
 const refuel={op:'refuel',value:2.9},a=act(0,refuel),b=act(1,refuel);
 assert.equal(send(0,a),'');assert(send(1,b));assert.equal(s.today.pump.bill,.87);
 const placements=points(s).map((item,i)=>act(i%2,item));
 placements.forEach((p,i)=>{assert.equal(send(i%2,p),'');assert(send(i%2,p))});
 const t=act(0,{op:'tieLoad',i:0}),u=act(1,{op:'tieLoad',i:1});
 assert.equal(send(0,t),'');assert(send(0,t));assert.equal(send(1,u),'');assert(send(1,u));
 assert.equal(s.totals.packed,1);assert.equal(s.today.flows.freight,58);
 assert(validSave(view(m,0).game));
});
