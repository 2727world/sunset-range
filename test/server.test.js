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
function listener(app,token=identity()){
 const socket=new WebSocket(app.url.replace('http','ws')+'/play',{origin:app.url});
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
test('Two real WS clients get one decision, matching clocks and a durable result',async t=>{
 const app=await startServer({file:':memory:',port:0});
 t.after(()=>app.close());
 const a=listener(app),b=listener(app);
 await Promise.all([a,b].map(c=>once(c.socket,'open')));
 a.send({kind:'join',token:a.token,name:'左',create:true});
 const {code}=await a.next();
 assert.equal(code.length,6);
 b.send({kind:'join',token:b.token,name:'右',code});
 assert.equal((await b.next()).view.seat,1);
 for(const c of [a,b])c.send({kind:'act',action:{op:'ready',value:true}});
 const pair=await Promise.all([a,b].map(c=>c.next(m=>m.view?.phase==='playing')));
 assert.deepEqual(pair[0].view.game.ticket,pair[1].view.game.ticket);
 a.send({kind:'act',action:{op:'score',value:777}});
 assert.equal((await a.next(m=>m.kind==='error')).kind,'error');
 b.send({kind:'act',action:{op:'add',id:'sesame'}});
 const frame=await a.next(m=>m.view?.players[1]?.layers>0);
 assert.equal(frame.view.game.k.stack.length,0);
 b.socket.close();
 const result=await a.next(m=>m.view?.phase==='finished');
 assert.equal(result.view.result.winner,0);
 let history=[];
 for(let i=0;i<12&&!history.length;i++){
  history=await (await fetch(app.url+'/api/history',{headers:auth(a.token)})).json();
  if(!history.length)await new Promise(r=>setTimeout(r,80));
 }
 assert.equal(history.length,1);assert.equal(history[0].outcome,'获胜');
 a.socket.close();
});
