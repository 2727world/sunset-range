import {test} from 'node:test';
import assert from 'node:assert/strict';
import {action,createSave,tick} from '../public/core/life.js';
import {readSave,validSave} from '../public/core/save.js';
import {highlands} from '../public/core/country.js';
import {counted,nextPeg,tension,atCamp,homeHerd} from '../public/core/nightpen.js';
import {stallHerd,thirsty} from '../public/core/barn.js';
import {enter,advance,leave,newRoom,command,intent,view} from '../public/core/coop.js';
import {sample,applySample} from '../public/core/sync.js';

const run=(s,op,task,id,i)=>assert.equal(action(s,{op,task,id,i}),'',[op,task,id,i].join(' '));
function travel(f=highlands[0],ride=false){
 const s=createSave(616);
 run(s,'turnout');
 if(ride){run(s,'saddle');tick(s,4)}
 run(s,'unlatch',null,f.id);
 for(let i=0;i<48&&!s.outing.herd.every(v=>v.drank&&v.ate);i++)tick(s,5);
 run(s,'nightPen','start',f.id);tick(s,1.3);
 return s;
}
function drivePeg(s,strong=true){
 const p=s.outing,q=p.fold;
 const i=nextPeg(p,0);
 run(s,'nightPen','peg',null,i);
 const hand=q.hands[0];
 assert(action(s,{op:'nightPen',task:'hit',i}));
 for(let j=0;j<320&&(hand.at==null||tension(p,hand).firm!==strong);j++)tick(s,.05);
 run(s,'nightPen','hit',null,i);
 assert.equal(q.marks[i],strong?2:1);
 assert(action(s,{op:'nightPen',task:'hit',i}));
}
function tieUp(s,strong=true){
 for(let i=0;i<6;i++)drivePeg(s,strong||i%2===0);
 for(let j=0;j<15&&counted(s.outing)<s.outing.herd.length;j++)tick(s,1);
 run(s,'nightPen','finish');assert(validSave(s));
}
test('seven dry sites can be struck on foot or after dismounting, no water or forage is charged twice',()=>{
 for(const [i,f] of highlands.entries()){
  const s=travel(f,i%2===0),left=s.range[i].left;
  assert(action(s,{op:'nightPen',task:'finish'}));assert(action(s,{op:'stable'}));
  assert(action(s,{op:'muster',task:'start',id:f.id}));
  const cash=s.money,home=s.barn;
  tieUp(s,false);
  assert.equal(s.money,cash-3+(i===0?s.today.grazing.pay:0));
  assert.equal(s.range[i].left,left);assert.equal(s.today.camp.firm,3);
  assert.equal(homeHerd(s).length,0);
  assert(stallHerd(s,s.herd.map(c=>c.id),[]).every(c=>!c));assert.equal(thirsty(s).length,0);
  for(const c of s.herd){
   assert(atCamp(s,c.id));assert(action(s,{op:'cow',task:'brush',tag:c.id}));
   assert(action(s,{op:'contract',tag:c.id}));
  }
  assert(action(s,{op:'turnout',id:'walk'}));assert(action(s,{op:'nightPen',task:'finish'}));
  run(s,'sleep');assert(validSave(s));assert.equal(s.barn,home);assert.equal(s.summary.camp.id,f.id);
  const resumed=readSave(JSON.stringify(s));assert(resumed);
  run(resumed,'morning',null,'camp');
  assert.equal(resumed.outing.riders[0].drove,f.id);
  assert(resumed.outing.herd.every(v=>v.visited&&!v.ate));
  tick(resumed,58);assert(resumed.outing.herd.every(v=>v.drank&&v.ate));assert(validSave(resumed));
  run(s,'morning');assert(!s.outing);assert.equal(homeHerd(s).length,4);assert(validSave(s));
 }
});
test('a mobile kit can be packed away, resumed between strikes, or recalled before dusk',()=>{
 const s=travel();
 run(s,'nightPen','cancel');assert(!s.outing.fold);
 s.herd[0].pregnant=1;
 assert.match(action(s,{op:'nightPen',task:'start',id:'willow'}),/临产/);
 s.herd[0].pregnant=0;
 run(s,'nightPen','start','willow');run(s,'nightPen','peg');tick(s,7);
 const next=readSave(JSON.stringify(s));assert.deepEqual(next.outing.fold,s.outing.fold);
 s.outing.fold.hands[0].at=Infinity;assert(!validSave(s));
 run(next,'nightPen','cancel');run(next,'nightPen','start','willow');tieUp(next);
 const data=readSave(JSON.stringify(next));
 data.today.camp.tags[0]=data.today.camp.tags[1];assert(!validSave(data));
 run(next,'recallCamp');assert.equal(homeHerd(next).length,4);
 assert(action(next,{op:'recallCamp'}));run(next,'sleep');assert(!next.summary.camp);
 assert(validSave(next));
});
test('only yesterday’s fit stock continue to the next contract, the sick return for care',()=>{
 const s=travel();tieUp(s);run(s,'sleep');s.herd[0].health=42;
 assert.equal(action(s,{op:'morning',id:'camp',value:'oats'}),'');
 assert.equal(s.outing.herd.length,3);assert(!s.outing.herd.some(v=>v.id===s.herd[0].id));
 assert.equal(s.outing.riders[0].drove,'oats');
 tick(s,100);
 assert(s.outing.herd.every(v=>v.drank&&v.field===3));assert(validSave(s));
});
test('crew members share distinct peg reservations, lossless hammer time and one morning decision',()=>{
 const m=newRoom(87);
 for(let i=0;i<2;i++){enter(m,i,'牧手'+i);command(m,i,{op:'ready',value:true})}
 advance(m,3.1);
 const send=(i,a)=>command(m,i,intent(view(m,i),a));
 const go=(i,a)=>assert.equal(send(i,a),'');
 go(0,{op:'turnout'});go(0,{op:'unlatch',id:'willow'});go(1,{op:'droving',id:'willow'});
 advance(m,87);
 const a={op:'nightPen',task:'start',id:'willow'};
 assert(send(1,a));go(0,a);
 go(1,{op:'nightPen',task:'peg',i:0});
 assert(send(0,{op:'nightPen',task:'peg',i:0}));
 leave(m,1);assert(!m.game.outing.fold.hands[1]);
 for(let i=0;i<6;i++){
  go(0,{op:'nightPen',task:'peg',i});
  const before=structuredClone(view(m,0));
  for(let t=0;t<5;t++)advance(m,1);
  const after=applySample(before,JSON.parse(JSON.stringify(sample(m))));
  assert.deepEqual(after.game.outing.fold,m.game.outing.fold);
  const hit=intent(after,{op:'nightPen',task:'hit',i});
  assert.equal(command(m,0,hit),'');assert(command(m,0,hit));
 }
 go(0,{op:'nightPen',task:'finish'});assert.equal(m.players[0].spot,'herd');
 go(0,{op:'sleep'});go(0,{op:'morning',id:'camp'});
 assert.equal(m.players[0].spot,'trail');assert(validSave(m.game));
});
