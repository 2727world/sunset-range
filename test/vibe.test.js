import test from 'node:test';
import assert from 'node:assert/strict';
import {joinTable} from '../public/platform/vibe.js';
import {isView} from '../public/core/duel.js';

// In-memory transport for the room contract. The production module still owns
// handshake, authority, ordering and shutdown. This does not emulate WebRTC.
function transport(){
 const links=[],meta=new Map(),log=[],packets=[];
 let beat,stopped=0;
 function client(id){
  return {rooms:{get:key=>meta.get(key)},room:{
    async join(key,opts){
     assert.deepEqual(opts,{topology:'host',forwardClientBroadcasts:false});
     const link={isHost:id===0,hostId:'0',leave(){this.left=true},
      onMessage(fn){this.receive=fn},onPeer(fn){this.peer=fn},onHostChange(fn){this.host=fn},
      createTicker(hz,cb){assert.equal(hz,20);beat=cb;return {stop(){stopped++}}},
      async announce(args){meta.set(key,{...args,players:1})},
      send(msg,to){links[+to].receive(structuredClone(msg),String(id))},
      sendToHost(msg){this.send(msg,'0')},
      sendRealtime(msg,to){packets.push(()=>this.send(structuredClone(msg),to))},
      data:{async set(field,value,options){log.push([field,structuredClone(value),options])}}
     };
     links.push(link);return link;
    }
  }};
 }
 const views=[[],[]],errors=[],closed=[];
 let code;
 const events=id=>({
  frame(v,room){code=room;views[id].push(structuredClone(v))},
  error:e=>errors.push(e),closed:e=>closed.push(e)
 });
 return {links,log,packets,errors,closed,views,meta,beat:dt=>beat(dt),stops:()=>stopped,
  join:id=>joinTable(client(id),{create:id===0,code,name:['主厨','食客'][id]},events(id))};
}
test('room host owns the clock, a delayed snapshot cannot undo a reliable action or finish twice',async()=>{
 const t=transport(),a=await t.join(0),b=await t.join(1);
 try{
  const room=[...t.meta.values()][0];assert.equal(room.listed,false);assert.equal(room.max,2);
  const last=id=>t.views[id].at(-1);
  a.send({op:'ready',value:true});b.send({op:'ready',value:true});t.beat(3010);
  assert.equal(last(1).phase,'playing');
  assert(isView(last(1)));assert.deepEqual(last(0).game.ticket,last(1).game.ticket);
  t.beat(51);assert.equal(t.packets.length,1);
  b.send({op:'drop',lot:'G11',i:0,style:'house'});
  const seq=last(1).seq;
  t.packets[0]();
  assert.equal(last(1).seq,seq);assert.equal(last(1).game.k.pans[0].style,'house');
  assert.equal(last(0).game.k.pans[0],null);
  t.links[0].receive({t:'act',index:2,action:{op:'flip',i:0}},'1');
  t.links[1].receive({t:'sync',view:{...last(1),seq:seq+77}},'unrelated');
  assert.equal(last(1).seq,seq);
  for(const op of ['refuse','next','refuse']){a.send({op});b.send({op})}
  t.beat(50);assert.equal(t.log.length,1);assert.deepEqual(t.log[0][2],{ttl:1200});
  assert.equal(last(1).phase,'finished');assert.deepEqual(last(1).result,last(0).result);
  a.send({op:'ready',value:true});b.send({op:'ready',value:true});
  t.beat(3001);assert.equal(last(1).round,2);
  b.leave();assert.equal(last(0).result.cause,'leave');assert.equal(t.log.length,2);
  assert.deepEqual(t.errors,[]);
 }finally{b.leave();a.leave()}
 assert.equal(t.stops(),1);assert(t.links.every(l=>l.left));
});
test('room authority changes terminate the peer session exactly once',async()=>{
 const t=transport(),a=await t.join(0),b=await t.join(1);
 t.links[1].host({previousHostId:'0',hostId:'1',isHost:true});
 t.links[1].peer({type:'leave',id:'0'});
 assert.equal(t.closed.length,1);assert.match(t.closed[0],/房主/);
 b.leave();a.leave();
});
test('a failed standby relay must not disturb healthy play, a missing opponent route must warn',async()=>{
 const t=transport(),a=await t.join(0);
 const peer=t.links[0];
 const event={type:'error',reason:'route diagnostic'};
 peer.peer(event);
 const b=await t.join(1);
 try{
  for(const path of ['direct','relay']){
   peer.networkStats=()=>({targets:{1:{path}}});
   peer.peer(event);
  }
  peer.networkStats=()=>({targets:{1:{path:'unavailable'}}});
  peer.peers=()=>[{id:'1',open:true,reconnecting:false}];
  peer.peer(event);
  peer.peer({type:'reconnecting',id:'irrelevant'});
  assert.deepEqual(t.errors,[]);
  peer.peers=()=>[];
  peer.peer(event);peer.peer(event);
  assert.equal(t.errors.length,1);
  assert.match(t.errors[0],/对手/);
 }finally{b.leave();a.leave()}
});
test('brief outage during countdown preserves seats and a missing ready action is retried exactly once',async ctx=>{
 ctx.mock.timers.enable({apis:['setInterval','setTimeout','Date'],now:100000});
 const t=transport(),a=await t.join(0),b=await t.join(1);
 try{
  const latest=id=>t.views[id].at(-1);
  const peer=t.links[0],guest=t.links[1],transmit=guest.sendToHost.bind(guest);
  let reconnects=0;
  peer.reconnect=id=>{assert.equal(id,'1');reconnects++};
  a.send({op:'ready',value:true});
  guest.sendToHost=()=>{};
  b.send({op:'ready',value:true});
  assert.equal(latest(0).phase,'lobby');
  guest.sendToHost=transmit;
  ctx.mock.timers.tick(1510);
  assert.equal(latest(0).phase,'countdown');
  const seq=latest(0).seq;
  guest.sendToHost=()=>{};
  peer.peer({type:'leave',id:'1'});peer.peer({type:'leave',id:'1'});
  t.beat(3100);ctx.mock.timers.tick(2999);
  assert.equal(reconnects,1);assert.equal(latest(0).seq,seq);
  assert.equal(t.log.length,0);assert.equal(t.closed.length,0);
  guest.sendToHost=transmit;
  ctx.mock.timers.tick(1500);t.beat(3001);
  assert.equal(latest(1).phase,'playing');
  b.send({op:'drop',lot:'G11',i:0,style:'house'});
  assert.equal(latest(1).game.k.pans[0].flips,0);
  guest.sendToHost=()=>{};b.send({op:'flip',i:0});
  guest.sendToHost=transmit;
  for(let j=0;j<20;j++)t.beat(50);
  ctx.mock.timers.tick(1500);
  assert.equal(latest(1).seq,latest(0).seq);
  assert.equal(latest(1).game.k.pans[0].flips,0,'a stale flip would change the heat model');
  assert.equal(t.log.length,0);
 }finally{b.leave();a.leave()}
});
test('silent loss times out on both ends and records exactly one result',async ctx=>{
 ctx.mock.timers.enable({apis:['setInterval','setTimeout','Date'],now:100000});
 const t=transport(),a=await t.join(0),b=await t.join(1);
 try{
  a.send({op:'ready',value:true});b.send({op:'ready',value:true});t.beat(3010);
  t.links[0].send=t.links[1].send=()=>{};
  for(let i=0;i<7;i++)ctx.mock.timers.tick(1500);
  assert.equal(t.log.length,0);
  ctx.mock.timers.tick(1500);
  assert.equal(t.views[0].at(-1).result.cause,'leave');
  assert.equal(t.closed.length,1);assert.match(t.closed[0],/连接/);
  ctx.mock.timers.tick(18000);assert.equal(t.log.length,1);
 }finally{b.leave();a.leave()}
});
test('a new peer id may recover a seat only with the original guest session',async ctx=>{
 ctx.mock.timers.enable({apis:['setInterval','setTimeout','Date'],now:100000});
 const t=transport(),a=await t.join(0),b=await t.join(1);
 try{
  const host=t.links[0],guest=t.links[1];
  let msg;
  guest.sendToHost=packet=>{msg=packet};
  ctx.mock.timers.tick(1500);
  host.peer({type:'leave',id:'1'});
  t.links[2]=guest;
  host.receive({...msg,seatKey:'a different key'},'2');
  host.receive({t:'act',index:1,action:{op:'ready',value:true}},'2');
  assert.equal(t.views[0].at(-1).players[1].ready,false);
  host.receive(msg,'2');
  host.receive({t:'act',index:1,action:{op:'ready',value:true}},'2');
  assert.equal(t.views[0].at(-1).players[1].ready,true);
  host.receive({t:'bye'},'1');
  assert(t.views[0].at(-1).players[1]);
 }finally{b.leave();a.leave()}
});
