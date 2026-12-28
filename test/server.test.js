import {test} from 'node:test';
import assert from 'node:assert/strict';
import {WebSocket} from 'ws';
import {randomBytes} from 'node:crypto';
import {once} from 'node:events';
import {mkdtemp,rm,rmdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {startServer} from '../server/index.js';
import {createSave,action} from '../public/core/life.js';
import {readSave,validSave} from '../public/core/save.js';
import {intent,roomId} from '../public/core/coop.js';
import {applyEvent,applySample} from '../public/core/sync.js';
import {openDatabase} from '../server/database.js';
import {barnInput} from './chores.js';
import {manifest} from '../public/core/yard.js';
import {cook} from './recipe.js';
const identity=()=>randomBytes(32).toString('base64url');
const auth=token=>({Authorization:'Bearer '+token,'Content-Type':'application/json'});
test('Whole service, stack and night report serialize without accepting malformed saves',()=>{
 const s=createSave(3);
 assert.equal(action(s,{op:'open'}),'');
 for(let i=0;i<3;i++){
  cook(s);assert.ok(validSave(s));assert.deepEqual(readSave(JSON.stringify(s)),s);
  action(s,{op:'deliver'});assert.ok(validSave(s));action(s,{op:'next'});
 }
 assert.equal(s.state,'report');assert.ok(validSave(s));
 assert.throws(()=>readSave('{bad'));
 assert.equal(validSave({...s,herd:[{}]}),false);
 assert.equal(validSave({...s,extra:'<script>'}),false);
});
test('Independent HTTP save slots, restart persistence and revision conflicts',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'sunset-test-'));
 const flags={port:0,file:join(dir,'ranch.db')};
 let app=await startServer(flags);
 t.after(async()=>{await app.close();await rm(flags.file,{force:true});await rmdir(dir)});
 const key=identity(),user=auth(key),other=auth(identity());
 const request=(headers=user)=>fetch(app.url+'/api/save',{headers});
 const save=createSave();
 const put=(revision,headers=user,data=save)=>fetch(app.url+'/api/save',{headers,method:'PUT',body:JSON.stringify({revision,save:data})});
 assert.equal((await request({})).status,401);
 assert.equal((await request({...user,Origin:'https://other.invalid'})).status,403);
 assert.equal((await request()).status,200);
 assert.equal((await put(0,user,{})).status,400);
 assert.equal((await put(0)).status,200);
 assert.equal((await put(0)).status,409);
 action(save,{op:'open'});
 const writes=await Promise.all([put(1),put(1)]);
 assert.deepEqual(writes.map(x=>x.status).sort(),[200,409]);
 assert.equal((await (await request(other)).json()).save,null);
 await app.close();app=await startServer(flags);
 const loaded=await (await request()).json();
 assert.equal(loaded.revision,2);assert.deepEqual(loaded.save,save);
 assert.equal((await fetch(app.url+'/server/index.js')).status,404);
 assert.equal((await fetch(app.url+'/data/ranch.db')).status,404);
});
test('an exact autosave replay returns its original receipt without advancing or rolling back the revision',async t=>{
 const app=await startServer({port:0,file:':memory:'});
 t.after(()=>app.close());
 const headers=auth(identity());
 const save=createSave(5);
 const put=(revision,auto=true,s=save)=>fetch(app.url+'/api/save',{headers,method:'PUT',body:JSON.stringify({save:s,revision,auto})});
 const current=async()=>await (await fetch(app.url+'/api/save',{headers})).json();
 const first=await (await put(0)).json();
 assert.equal(first.revision,1);
 assert.deepEqual(await (await put(0)).json(),first);
 assert.equal((await put(0,false)).status,409);
 assert.equal((await put(0,'true')).status,409);
 assert.equal(action(save,{op:'startHaul',id:'east'}),'');
 assert.equal((await put(0)).status,409);
 const marker=await (await put(1)).json();
 assert.equal(marker.revision,2);
 const retries=await Promise.all([put(1),put(1),put(1)]);
 for(const r of retries){assert.equal(r.status,200);assert.deepEqual(await r.json(),marker)}
 assert.equal((await put(0)).status,409);
 assert.equal((await put(1,true,{...save,money:75})).status,409);
 assert.deepEqual(await current(),{...marker,save});
});
function listener(app,token=identity(),autoPong=true){
 const socket=new WebSocket(app.url.replace('http','ws')+'/play',{origin:app.url,autoPong});
 const q=[];let wake;
 socket.on('message',bytes=>{q.push(JSON.parse(bytes));wake?.()});
 return {socket,token,send:msg=>socket.send(JSON.stringify(msg)),async next(pred=()=>true){
   const start=performance.now();
   while(true){
    while(q.length){const m=q.shift();if(pred(m))return m}
    if(performance.now()-start>6500)throw Error('No matching frame');
    await new Promise(ok=>{const id=setTimeout(ok,150);wake=()=>{clearTimeout(id);ok()}});
   }
  }};
}
test('A stalled renderer can miss one ping, work restores liveness and two silent rounds disconnect', {timeout:8000},async t=>{
 t.mock.timers.enable({apis:['setInterval']});
 const app=await startServer({file:':memory:',port:0,mysql:''});
 t.after(()=>app.close());
 const c=listener(app,identity(),false);
 await once(c.socket,'open');
 c.send({kind:'join',name:'牧场主',token:c.token,create:true});
 const {code,view}=await c.next();
 assert(view&&code);
 const beat=async type=>{
  const next=once(c.socket,type);
  t.mock.timers.tick(15000);
  await next;
 };
 await beat('ping');await beat('ping');
 c.send({kind:'act',index:1,action:intent(view,{op:'role',id:'drink'})});
 const changed=await c.next();
 assert.equal(changed.view.players[0].role,'drink');
 await beat('ping');await beat('ping');await beat('close');
 assert.equal(c.socket.readyState,WebSocket.CLOSED);
});
function participant(app,token,resume=roomId()+roomId()+roomId()){
 const c=listener(app,token);let v,order=0;
 return {...c,resume,
  get v(){return v},
  async join(name,code,reconnect=false){
   await once(c.socket,'open');
   c.send({kind:'join',token:c.token,name,code,create:!code,reconnect,resume});
   const msg=await c.next();v=applyEvent(null,msg);assert(v,msg.message);return msg.code;
  },
  perform(a,index=++order){c.send({kind:'act',index,action:intent(v,a)})},
  async until(fn){
   await c.next(msg=>{
    const next=msg.kind==='sample'?applySample(v,msg.data):applyEvent(v,msg);
    if(next)v=next;
    return !!fn(v,msg);
   });
   return v;
  }
 };
}
test('Four WebSockets share one farm, resume a dropped seat, and store a single daily receipt',async t=>{
 const app=await startServer({file:':memory:',port:0});
 t.after(()=>app.close());
 const a=participant(app),code=await a.join('主厨');
 assert.equal(code.length,6);
 const b=participant(app);await b.join('炸炉',code);
 let c=participant(app);await c.join('饮料',code);
 const d=participant(app);await d.join('装配',code);
 const full=participant(app);await assert.rejects(full.join('多余',code),/房间已满/);
 const clients=[a,b,c,d];
 for(const client of clients)client.perform({op:'ready',value:true});
 const start=await Promise.all(clients.map(c=>c.until(v=>v.phase==='playing')));
 assert.deepEqual(start.map(v=>v.seat),[0,1,2,3]);
 assert.equal(start[1].game.state,'ranch');
 b.perform({op:'cow',tag:101,task:'check'});
 await a.until(v=>v.game.herd[0].checked);
 a.perform({op:'open'});
 await Promise.all(clients.map(c=>c.until(v=>v.game.k)));
 const {style,lot}=a.v.game.ticket;
 b.perform({op:'side',id:'fries'});c.perform({op:'side',id:'cola'});d.perform({op:'add',id:'sesame'});
 a.perform({op:'drop',i:1,style,lot});
 await Promise.all(clients.map(c=>c.until(v=>{
  const k=v.game.k;return k.stack.length===1&&k.pans[1]&&k.cup&&k.fryer;
 })));
 b.perform({op:'lower'});c.perform({op:'pour',value:true});
 await a.until(v=>v.game.k.cup.liquid>.012&&v.game.k.fryer.seconds>0);
 c.socket.terminate();await once(c.socket,'close');
 const impostor=participant(app,c.token);await assert.rejects(impostor.join('假冒',code,true),/另一台设备/);
 c=clients[2]=participant(app,c.token,c.resume);await c.join('饮料',code,true);
 assert.equal(c.v.seat,2);assert(!c.v.game.k.cup.running);
 const earlier=a.v.game.k.time;
 a.perform({op:'flip',i:1},51);a.perform({op:'flip',i:1},51);
 await c.until(v=>v.game.k.pans[1].flips===1&&v.game.k.time>earlier);
 assert.equal(c.v.game.stock.fries,7);
 c.perform({op:'score',value:777});
 assert.equal((await c.next(m=>m.kind==='error')).kind,'error');
 a.perform({op:'end'},52);
 await Promise.all(clients.map(c=>c.until(v=>v.game?.state==='report')));
 for(const c of clients)assert.deepEqual(c.v.result,a.v.result);
 const history=async token=>(await fetch(app.url+'/api/history',{headers:auth(token)})).json();
 let log=[];
 for(let i=0;i<15&&!log.length;i++){
  log=await history(a.token);
  if(!log.length)await new Promise(r=>setTimeout(r,75));
 }
 assert.equal(log.length,1);assert.equal(log[0].crew,4);assert.equal(log[0].day,1);assert.equal(log[0].orders,1);
 for(const q of clients){
  assert.deepEqual(await history(q.token),log);
  const save=await (await fetch(app.url+'/api/save',{headers:auth(q.token)})).json();
  assert.equal(save.revision,0);
 }
 assert.deepEqual(await history(identity()),[]);
 d.send({kind:'leave'});await a.until(v=>!v.players[3]);
 a.perform({op:'morning'},53);await b.until(v=>v.game.state==='ranch'&&v.game.day===2);
 assert.equal((await history(a.token)).length,1);
 const leaving=once(b.socket,'close');a.send({kind:'leave'});await leaving;
 assert.equal((await b.next(m=>m.kind==='error')).message,'房主已解散牧场，个人存档未受影响');
});
test('daily receipt is idempotent across duplicate writes and only associated players can read it',async t=>{
 const db=await openDatabase({file:':memory:'});t.after(()=>db.close());
 const ids=[identity(),null,identity(),null],key=identity(),r={day:8,orders:5,good:4,score:87,income:136,balance:78,seconds:214.6,members:[{},{}]};
 assert.equal(await db.record(key,ids,r),true);
 assert.equal(await db.record(key,ids,r),false);
 assert.equal((await db.results(ids[2]))[0].income,136);assert.equal((await db.results(ids[0])).length,1);
 assert.deepEqual(await db.results(identity()),[]);assert((await db.stats()).teamDays>=1);
});

test('four WebSockets share a morning shift, keep disjoint jobs, and observe a ride through the gate in real time',async t=>{
 const app=await startServer({file:':memory:',port:0});
 t.after(()=>app.close());
 const crew=[participant(app)];
 const code=await crew[0].join('牧场主');
 for(let i=1;i<4;i++){
  const peer=participant(app);crew.push(peer);
  await peer.join('牧手'+i,code);
 }
 const [host,rider,farmer,helper]=crew;
 const all=check=>Promise.all(crew.map(c=>c.until(check)));
 for(const c of crew)c.perform({op:'ready',value:true});
 await all(v=>v.phase==='playing');
 const {game}=host.v;
 for(const [i,c] of crew.entries())c.perform(barnInput(game,'fork',i));
 await all(v=>v.game.today.bedding?.cleared===15);
 helper.perform(barnInput(helper.v.game,'tipCart'));
 await all(v=>v.game.today.bedding?.tipped===4);
 host.perform(barnInput(host.v.game,'takeStraw'));
 await all(v=>v.game.today.bedding?.straw===4);
 for(const [i,c] of crew.entries())c.perform(barnInput(c.v.game,'bedStall',i));
 await all(v=>v.game.today.mucked);
 for(const c of crew){
  assert.equal(c.v.game.barn,100);assert.equal(c.v.game.farm.compost,3);
 }
 const packing=manifest(host.v.game);
 for(const [i,part] of packing.entries())crew[i%4].perform({op:'placeLoad',i,...part.hint});
 await all(v=>v.game.today.load?.items.length===6);
 for(const i of [0,1])crew[i].perform({op:'tieLoad',i});
 await all(v=>v.game.today.packed);
 farmer.perform({op:'packLunch',id:'garden'});helper.perform({op:'refuel',value:3.4});
 await all(v=>v.game.today.lunch&&v.game.today.pump);
 assert.equal(host.v.game.money,game.money+58-1.02);
 assert.equal(helper.v.game.stock.tomato,game.stock.tomato-1);
 rider.perform({op:'turnout'});
 await all(v=>v.game.outing);
 rider.perform({op:'saddle'});
 host.perform({op:'unlatch'});
 const mounted=await all(v=>v.game.outing.riders[1].horse?.mode==='ride');
 const revision=mounted[0].revision;
 rider.perform({op:'lead',x:0,z:3,run:true,move:true});
 const views=await all(v=>v.game.outing.riders[1].z<14);
 for(const v of views){
  assert.equal(v.revision,revision);
  const r=v.game.outing.riders[1];assert.equal(r.z,r.horse.z);assert(r.horse.metres>10);
 }
 rider.perform({op:'saddle'});
 await all(v=>v.game.outing.riders[1].horse.mode==='stay');
 host.perform({op:'abandonTrail'});
 await all(v=>!v.game.outing&&v.game.today.ridden>=10);
 for(const c of crew)assert(validSave(c.v.game));
});
