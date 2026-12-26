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
