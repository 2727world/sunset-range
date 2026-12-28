// A real SQLite server and two independent clients for the same browser slot.
// Control when a PUT lands relative to a reload, without sleeping or changing
// the HTTP revision checks used by the game.
import test from 'node:test';
import assert from 'node:assert/strict';
import {startServer} from '../server/index.js';
import {createSave,action} from '../public/core/life.js';
import {platform} from '../public/platform/node.js';

async function setup(t){
 const app=await startServer({file:':memory:',mysql:'',port:0});
 t.after(()=>app.close());
 const native=globalThis.fetch;
 const replies=[];
 let drop=0;
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  const response=await native(new URL(url,app.url+'/'),options);
  if(options.method==='PUT'){
   replies.push(response.status);
   if(drop){drop--;await response.arrayBuffer();throw new TypeError('Lost reply')}
  }
  return response;
 });
 async function open(){
  const client=platform();
  await client.connect(()=>{},()=>true);
  assert(client.info.ready);return client;
 }
 return {app,replies,open,lose(){drop++}};
}

test('returning to the menu and immediately reloading can acknowledge the same autosave exactly once',async t=>{
 const {app,replies,open}=await setup(t);
 const a=await open(),save=createSave(7);
 assert.equal(action(save,{op:'startHaul',id:'east'}),'');
 const started=Promise.withResolvers(),release=Promise.withResolvers();
 const put=app.db.put.bind(app.db);
 t.mock.method(app.db,'put',async(...args)=>{
  started.resolve();await release.promise;return put(...args);
 });
 const before=a.put(save,true);
 await started.promise;
 const b=await open(); // GET still sees the pre-save version.
 release.resolve();await before;
 assert.equal(await b.put(structuredClone(save),true),true);
 assert.deepEqual(replies,[200,200]);
 assert.equal(action(save,{op:'abortHaul'}),'');
 assert.equal(await b.put(save,true),true);
 assert.deepEqual((await b.get()).save,save);
});

test('a missing reply after a committed booking does not block the next queued change',async t=>{
 const {open,lose,replies}=await setup(t);
 const a=await open(),save=createSave(3);
 assert.equal(action(save,{op:'buy',id:'hereford',value:'heifer'}),'');
 await a.put(save,true);
 assert.equal(action(save,{op:'cow',task:'mate',tag:105,value:'wagyu'}),'');
 lose();
 const first=a.put(save,true);
 assert.equal(action(save,{op:'cow',tag:105,task:'check'}),'');
 const next=a.put(save,true);
 await assert.rejects(first,/Lost reply/);
 assert.equal(await next,true);
 assert.deepEqual((await a.get()).save,save);
 assert(replies.every(status=>status===200));
});

test('a different farm saved by a second tab is never replaced automatically',async t=>{
 const {open,replies}=await setup(t);
 const a=await open(),b=await open(),one=createSave(7),two=structuredClone(one);
 assert.equal(action(one,{op:'startHaul',id:'east'}),'');
 assert.equal(action(two,{op:'startHaul',id:'west'}),'');
 await a.put(one,true);
 await assert.rejects(b.put(two,true),{status:409});
 assert.equal(await b.put(two,true),false);
 assert.deepEqual((await a.get()).save,one);
 assert.deepEqual(replies,[200,409]);
});
