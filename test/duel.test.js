import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newContest,enter,leave,command,advance,view,validCode,roomId,isView} from '../public/core/duel.js';
import {cook} from './recipe.js';
function match(seed=42){
 const m=newContest(seed);
 assert.equal(enter(m,0,'Alice'),'');assert.equal(enter(m,1,'Bob'),'');
 assert.ok(enter(m,0,'Third'));
 assert.equal(command(m,0,{op:'ready',value:true}),'');
 assert.equal(m.phase,'lobby');
 assert.equal(command(m,1,{op:'ready',value:true}),'');
 assert.ok(command(m,1,{op:'refuse'}));
 assert.equal(m.phase,'countdown');
 advance(m,3);assert.equal(m.phase,'playing');
 return m;
}
test('Two kitchens are independent, tickets identical, only the judge can assign points',()=>{
 for(let seed=0;seed<24;seed++){
  const m=match(seed),[a,b]=m.players;
  assert.equal(command(m,1,{op:'add',id:'sesame'}),'');
  assert.equal(a.s.k.stack.length,0);
  assert.ok(command(m,1,{op:'score',value:9999}));
  assert.ok(command(m,1,{op:'add',id:'__proto__'}));
  assert.ok(command(m,1,{op:'end'}));
  for(let j=0;j<2;j++){
    assert.deepEqual(a.s.ticket,b.s.ticket);
    cook(a.s,c=>command(m,0,c),n=>advance(m,n));
    assert.equal(command(m,0,{op:'deliver'}),'');
    assert.ok(a.results[j].points>0,'seed '+seed);
    assert.equal(command(m,1,{op:'refuse'}),'');
    if(j===0)for(const p of [0,1])assert.equal(command(m,p,{op:'next'}),'');
  }
  assert.equal(m.phase,'finished');assert.equal(m.result.winner,0);
  assert.equal(m.result.points[1],0);
  assert.ok(isView(view(m,1)));
  assert.deepEqual(view(m,0).result,view(m,1).result);
  for(const p of [1,0])command(m,p,{op:'ready',value:true});
  assert.equal(m.round,2);assert.equal(m.players[0].score,0);assert.equal(m.phase,'countdown');
 }
});
test('Timeout, disconnect, room code validation and frame size',()=>{
 const m=match();
 advance(m,245);assert.equal(m.result.winner,-1);
 assert.equal(m.result.cause,'time');
 const second=match();
 leave(second,1);assert.equal(second.result.winner,0);
 assert.ok(command(second,0,{op:'ready',value:true}));
 assert.equal(isView({seat:0}),false);
 for(let i=0;i<150;i++)assert.ok(validCode(roomId()));
 for(const id of ['123456','<HTML>','FOOBAR','A'.repeat(45),''])assert.equal(validCode(id),false);
 const big=match(107);
 command(big,0,{op:'add',id:'potato'});
 for(let i=0;i<22;i++){
  assert.equal(command(big,0,{op:'drop',style:'smash',lot:big.players[0].s.lots[0].id,i:0}),'');
  assert.equal(command(big,0,{op:'lift',i:0}),'');
 }
 assert.ok(Buffer.byteLength(JSON.stringify(view(big,0)))<60000);
});

test('HUD accepts only well-formed names, orders, players and final results',()=>{
 const m=match(7),v=view(m,0);assert.equal(isView(v),true);
 for(const change of [
  f=>{f.players[1].name={}},f=>{f.game.ticket.person='missing'},
  f=>{f.game.k.pans=['bad',null,null]},f=>{f.game.k.stack=null},
  f=>{f.game.ticket.lot='<invalid>'},f=>{f.phase='finished'},
  f=>{f.game.today.orders=-1},f=>{f.game.lots[0].fat=Infinity}
 ]){
  const copy=structuredClone(v);change(copy);assert.equal(isView(copy),false);
 }
});
