import {barnInput,feedHerd} from './chores.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {joinTable} from '../public/platform/vibe.js';
import {isView} from '../public/core/coop.js';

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
      sendRealtimeToHost(msg){this.send(msg,'0')},
      sendRealtime(msg,to){packets.push(()=>this.send(structuredClone(msg),to))},
      data:{async set(field,value,options){log.push([field,structuredClone(value),options])}}
     };
     links.push(link);return link;
    }
  }};
 }
 const views=[[],[],[],[]],errors=[],closed=[];
 let code;
 const events=id=>({
  frame(v,room){code=room;views[id].push(structuredClone(v))},
  error:e=>errors.push(e),closed:e=>closed.push(e)
 });
 return {links,log,packets,errors,closed,views,meta,beat:dt=>beat(dt),stops:()=>stopped,
  join:id=>joinTable(client(id),{create:id===0,code,name:['主厨','薯条','可乐','装盘'][id]},events(id))};
}
test('room authority changes terminate the peer session exactly once',async()=>{
 const t=transport(),a=await t.join(0),b=await t.join(1);
 t.links[1].host({previousHostId:'0',hostId:'1',isHost:true});
 t.links[1].peer({type:'leave',id:'0'});
 assert.equal(t.closed.length,1);assert.match(t.closed[0],/房主/);
 b.leave();a.leave();
});
test('a failed standby relay must not disturb healthy play, a missing teammate route must warn',async()=>{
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
  assert.match(t.errors[0],/队友/);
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
  a.send({op:'open'});b.send({op:'drop',lot:'G11',i:0,style:'house'});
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
test('silent loss releases only the disconnected seat and does not invent a daily receipt',async ctx=>{
 ctx.mock.timers.enable({apis:['setInterval','setTimeout','Date'],now:100000});
 const t=transport(),a=await t.join(0),b=await t.join(1);
 try{
  a.send({op:'ready',value:true});b.send({op:'ready',value:true});t.beat(3010);
  t.links[0].send=t.links[1].send=()=>{};
  for(let i=0;i<7;i++)ctx.mock.timers.tick(1500);
  assert.equal(t.log.length,0);
  ctx.mock.timers.tick(1500);
  assert.equal(t.views[0].at(-1).players[1],null);assert.equal(t.views[0].at(-1).phase,'playing');
  assert.equal(t.closed.length,1);assert.match(t.closed[0],/连接/);
  ctx.mock.timers.tick(18000);assert.equal(t.log.length,0);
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
  host.receive({t:'act',seatKey:msg.seatKey,index:1,action:{op:'ready',value:true}},'2');
  assert.equal(t.views[0].at(-1).players[1].ready,false);
  host.receive(msg,'2');
  host.receive({t:'act',seatKey:msg.seatKey,index:1,action:{op:'ready',value:true}},'2');
  assert.equal(t.views[0].at(-1).players[1].ready,true);
  host.receive({t:'bye',seatKey:msg.seatKey},'1');
  assert(t.views[0].at(-1).players[1]);
 }finally{b.leave();a.leave()}
});
test('VibeHub four-person table agrees on one order, one shift and the next day, even with late samples',async()=>{
 const t=transport(),a=await t.join(0),b=await t.join(1),c=await t.join(2),d=await t.join(3);
 try{
  const latest=i=>t.views[i].at(-1);
  const room=[...t.meta.values()][0];assert.equal(room.listed,false);assert.equal(room.max,4);
  for(const q of [a,b,c,d])q.send({op:'ready',value:true});
  t.beat(3010);assert.equal(latest(3).phase,'playing');
  b.send({op:'cow',task:'check',tag:101});
  assert(latest(3).game.herd[0].checked);
  c.send({op:'turnout'});c.send({op:'unlatch'});
  d.send({op:'lead',move:true,x:1,z:-6});t.beat(2100);
  assert(latest(0).game.outing.riders[3].z<23);
  for(const flush of t.packets.splice(0))flush();
  assert.equal(latest(0).game.outing.riders[3].z,latest(3).game.outing.riders[3].z);
  a.send({op:'abandonTrail'});a.send({op:'open'});
  t.beat(51);const before=t.packets.splice(0);assert.equal(before.length,3);
  d.send({op:'add',id:'sesame'});
  a.send({op:'drop',lot:'G11',i:0,style:'house'});
  b.send({op:'side',id:'fries'});b.send({op:'lower'});
  c.send({op:'side',id:'cola'});c.send({op:'pour',value:true});
  const seq=latest(1).seq;
  for(const flush of before)flush();assert.equal(latest(1).seq,seq);
  assert.equal(latest(1).game.k.pans[0].style,'house');
  assert.equal(latest(0).game.k.cup.type,'cola');assert(latest(2).game.k.fryer.down);
  t.links[1].receive({t:'sync',view:{...latest(1),seq:seq+77}},'unrelated');
  assert.equal(latest(1).seq,seq);
  t.beat(2100);for(const flush of t.packets.splice(0))flush();
  assert(latest(2).game.k.cup.liquid>.52);
  c.send({op:'pour',value:false});c.send({op:'cap'});
  assert.equal(latest(0).game.k.sides.length,1);
  for(let j=0;j<3;j++){a.send({op:'refuse'});a.send({op:'next'})}
  t.beat(50);assert.equal(t.log.length,1);assert.deepEqual(t.log[0][2],{ttl:1200});
  assert.equal(latest(0).game.state,'report');assert.equal(latest(1).result.members.length,4);
  for(let i=0;i<4;i++){
   assert(isView(latest(i)));assert.deepEqual(latest(i).result,latest(0).result);
  }
  a.send({op:'morning'});assert.equal(latest(3).game.day,2);
  b.leave();assert(!latest(0).players[1]);assert(latest(2).players[3]);
  assert.equal(t.log.length,1);assert.deepEqual(t.errors,[]);
 }finally{b.leave();c.leave();d.leave();a.leave()}
 assert.equal(t.stops(),1);assert(t.links.every(l=>l.left));
});
test('late motion cannot override a reliable stop or consume a later action index',async()=>{
 const t=transport(),a=await t.join(0),b=await t.join(1);
 try{
  for(const q of [a,b])q.send({op:'ready',value:true});
  t.beat(3001);a.send({op:'turnout'});a.send({op:'unlatch'});
  let saved;const guest=t.links[1];guest.sendRealtimeToHost=packet=>{saved=packet};
  b.send({op:'lead',move:true,x:-7,z:-2});b.send({op:'lead',x:1,z:-6});
  guest.sendToHost(saved);t.beat(1000);
  const rider=t.views[0].at(-1).game.outing.riders[1];assert.equal(rider.tx,1);
  assert.equal(rider.tz,-6);assert.equal(t.errors.length,0);
 }finally{b.leave();a.leave()}
});
test('the reliable channel reassembles larger day histories and a leaving guest hands over without ending work',async()=>{
 const t=transport(),a=await t.join(0),b=await t.join(1);
 try{
  for(const q of [a,b])q.send({op:'ready',value:true});t.beat(3005);
  let chunks=0;const host=t.links[0],send=host.send.bind(host);
  host.send=(msg,to)=>{if(msg.t==='part'){chunks++;assert(msg.body.length<=6400)}send(msg,to)};
  for(let j=0;j<12;j++){
   const stock=t.views[0].at(-1).game;
   if(stock.feedStock<stock.herd.length)a.send({op:'chore',id:'hay'});
   for(const c of stock.herd)a.send({op:'cow',task:'brush',tag:c.id});
   feedHerd(stock,v=>a.send(v));
   for(let k=0;k<10;k++){
    const now=t.views[0].at(-1).game;
    if(!now.herd.some(c=>c.water<90))break;
    a.send(barnInput(now,now.waterTank?'fillTrough':'pumpWell'));
   }
   if(j<2){
    a.send({op:'open'});for(let row=0;row<10&&t.views[0].at(-1).game.ticket;row++){a.send({op:'refuse'});a.send({op:'next'})}
   }else a.send({op:'sleep'});
   a.send({op:'morning'});
  }
  assert(chunks>0);assert.equal(t.views[1].at(-1).game.day,13);
  assert.equal(t.log.length,12);b.leave();a.send({op:'turnout'});
  assert(t.views[0].at(-1).game.outing);
 }finally{b.leave();a.leave()}
});

test('a blocked first frame lets queued heartbeats through without releasing seats or masking a real disconnect',async ctx=>{
 ctx.mock.timers.enable({apis:['setInterval','setTimeout','Date'],now:100000});
 const t=transport(),a=await t.join(0),b=await t.join(1);
 try{
  const host=t.links[0],guest=t.links[1],send=host.send.bind(host),back=guest.send.bind(guest);
  a.send({op:'ready',value:true});b.send({op:'ready',value:true});t.beat(3010);
  const delayed=[];
  host.send=(...msg)=>delayed.push(()=>send(...msg));
  guest.send=(...msg)=>delayed.push(()=>back(...msg));
  ctx.mock.timers.setTime(119000);ctx.mock.timers.tick(1500);
  assert.equal(t.closed.length,0);assert(t.views[0].at(-1).players[1]);
  assert(delayed.length>=2);
  host.send=send;guest.send=back;
  for(const release of delayed)release();
  ctx.mock.timers.tick(1500);b.send({op:'cow',task:'check',tag:101});
  assert(t.views[0].at(-1).game.herd[0].checked);
  host.send=guest.send=()=>{};
  ctx.mock.timers.setTime(Date.now()+17000);ctx.mock.timers.tick(1500);
  assert.equal(t.closed.length,0);
  for(let j=0;j<4;j++)ctx.mock.timers.tick(1500);
  assert.equal(t.closed.length,1);assert.equal(t.views[0].at(-1).players[1],null);
  assert.equal(t.log.length,0);
 }finally{b.leave();a.leave()}
});

test('one slow device can render a new scene on an open link, but cannot renew its seat forever',async ctx=>{
 ctx.mock.timers.enable({apis:['setInterval','setTimeout','Date'],now:100000});
 const t=transport(),a=await t.join(0),b=await t.join(1);
 try{
  const host=t.links[0],guest=t.links[1],back=guest.send.bind(guest);
  let reconnects=0;
  host.peers=()=>[{id:'1',open:true,reconnecting:false}];
  guest.peers=()=>[{id:'0',open:true,reconnecting:false}];
  host.reconnect=()=>reconnects++;
  a.send({op:'ready',value:true});b.send({op:'ready',value:true});t.beat(3010);
  a.send({op:'turnout'});assert(t.views[1].at(-1).game.outing);
  guest.send=()=>{};
  for(let i=0;i<13;i++){ctx.mock.timers.tick(1500);t.beat(100)}
  assert(t.views[0].at(-1).players[1]);assert.equal(reconnects,0);assert.deepEqual(t.closed,[]);
  guest.send=back;ctx.mock.timers.tick(1500);
  b.send({op:'unlatch'});assert.notEqual(t.views[0].at(-1).game.outing.opened,null);
  guest.send=()=>{};
  for(let i=0;i<9;i++){ctx.mock.timers.tick(1500);t.beat(100)}
  assert.equal(t.views[0].at(-1).players[1],null);
  assert.equal(t.log.length,0);
 }finally{b.leave();a.leave()}
});
