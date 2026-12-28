import {test} from 'node:test';
import assert from 'node:assert/strict';
import {action,createSave} from '../public/core/life.js';
import {makeAnimal} from '../public/core/herd.js';
import {grounds,herdReport,trailTick} from '../public/core/pasture.js';
import {creek,dist,waypoint} from '../public/core/range.js';
import {validSave} from '../public/core/save.js';

const doIt=(s,op,o={})=>assert.equal(action(s,{op,...o}),'',op);
function ranch(size,seed){
 const s=createSave(seed);s.owns.field=true;s.herd[0].pregnant=0;s.grass=[100,100];
 while(s.herd.length<size)s.herd.push(makeAnimal(s.nextTag++,'angus','牛仔',9,310));
 return s;
}
test('a mixed herd passes the gate, the horse and one another and drinks at the actual waterline',()=>{
 for(const size of [4,8,16])for(const mode of ['walk','ride','free']){
  const s=ranch(size,419);
  doIt(s,'turnout');
  if(mode==='ride'){doIt(s,'saddle');trailTick(s,4)}
  doIt(s,'unlatch');
  const {herd,riders:[r]}=s.outing;
  let gap=Infinity,pad=Infinity;
  const drank=new Set();
  for(const place of (mode==='free'?[null,'gate']:['west','east','spring','shade','gate'])){
   if(place)doIt(s,'lead',{id:'guide',x:grounds[place].x,z:grounds[place].z});
   const seconds={west:30,east:28,spring:32,shade:42,gate:47}[place]??93;
   for(let t=0;t<20*seconds;t++){
    trailTick(s,.05);
    for(let i=0;i<herd.length;i++){
     const v=herd[i];
     if(v.drank&&!drank.has(v.id)){
      assert(creek(v.z)-v.x<=2.27,'drinking behind the front rank');drank.add(v.id);
     }
     pad=Math.min(pad,dist(v,r));
     for(let j=i+1;j<herd.length;j++)gap=Math.min(gap,dist(v,herd[j]));
    }
   }
   assert(validSave(s));
  }
  assert(gap>.79,'cow centres overlapped: '+gap);
  assert(pad>(mode==='ride'?1.01:.75),'animal crossed the player: '+pad);
  assert.equal(drank.size,size);assert.equal(herdReport(s).inside,size);
  doIt(s,'stable');assert(s.today.pasture.full);
 }
});
test('calves, a broad horse and heavier cattle have room to stop for a meal without stealing each other’s slots',()=>{
 for(const seed of [5,6,7,8,28,41,46,60,61,62,64,77,83,513]){
  const n=[4,6,8,11,13,16][seed%6],s=ranch(n,997*seed);s.day=seed+1;
  s.weather=['wind','frost','heat','rain','clear'][seed%5];
  for(const c of s.herd.slice(4)){
   c.age=3+c.id%17;c.kg=(c.id*29+seed*17)%561+123;
   c.trust=(seed*27+c.id*13)%87;c.water=(c.id*seed)%65;
  }
  doIt(s,'turnout');
  if(Math.floor(seed/6)%3===1){doIt(s,'saddle');trailTick(s,3)}
  doIt(s,'unlatch');
  const start=['east','west','shade'][Math.floor(seed/18)%3];
  for(const key of [start,...(start==='shade'?['east']:[]),'spring','gate']){
   doIt(s,'lead',{id:'guide',x:grounds[key].x,z:grounds[key].z});
   trailTick(s,key==='spring'?39:46);
   if(key==='spring'){
    assert.equal(herdReport(s).drank,n,'thirsty at creek, seed '+seed);
    for(const v of s.outing.herd)assert(v.sip===1,'unfinished sip for '+v.id);
   }
  }
  doIt(s,'stable');assert(s.today.pasture.full,'seed '+seed);
 }
});

test('a rider can stop off centre by a bend without blocking the thirsty animals behind the horse',()=>{
 for(const [size,dx,dz] of [[1,1.3,-1.2],[9,1.7,2.84],[15,2.27,-3.04],[16,3.3,.4]]){
  const s=ranch(size,33);s.herd.length=size;s.weather='rain';
  doIt(s,'turnout');doIt(s,'saddle');trailTick(s,3);doIt(s,'unlatch');
  doIt(s,'lead',{id:'guide',x:grounds.west.x,z:grounds.west.z});trailTick(s,46);
  doIt(s,'lead',{id:'guide',x:grounds.spring.x+dx,z:grounds.spring.z+dz});
  for(let i=0;i<780;i++){
   trailTick(s,.05);
   for(const v of s.outing.herd)if(v.drinking){
    assert(Math.abs(v.z-grounds.spring.z)<12.9&&creek(v.z)-v.x<=2.27);
   }
  }
  assert.equal(herdReport(s).drank,size);
 }
});

test('four split teams leave space for calves to pass when all guides select the creek',()=>{
 const players=[0,1,2,3];
 for(const size of [4,8,16]){
  const s=ranch(size,1);
  const send=(op,i=0,o={})=>assert.equal(action(s,{op,...o},i,players),'',op);
  for(let i=0;i<3;i++)send('cow',0,{task:'offer',tag:101,value:'mix',i});
  send('turnout');
  if(size>4)for(const i of players)if(size===16||i%2)send('saddle',i);
  trailTick(s,4);
  send('unlatch');send('roundUp',3);send('splitHerd');
  for(const target of [null,'spring','gate']){
   for(const i of players){
    const place=target||(i%2?'west':'east');
    send('lead',i,{id:'guide',...waypoint(s.outing,i,place)});
   }
   for(let t=0;t<410;t++){
    trailTick(s,.1);
    const q=herdReport(s);
    if((!target&&q.ate===size)||(target==='spring'&&q.drank===size)||(target==='gate'&&q.inside===size))break;
   }
   const r=herdReport(s);
   assert.equal(r.ate,size);
   if(target)assert.equal(r.drank,size,'herd size '+size);
   if(target==='gate')assert.equal(r.inside,size);
   assert(validSave(s));
  }
 }
});
