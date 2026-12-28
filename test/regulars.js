// A saved solo service plus a real WebSocket kitchen. The second player
// is an unmodified touch browser. No timers or receipt fields are injected.
import {chromium} from 'playwright';
import {WebSocket} from 'ws';
import {randomBytes} from 'node:crypto';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {startServer} from '../server/index.js';
import {action,createSave,tick} from '../public/core/life.js';
import {readSave} from '../public/core/save.js';
import {draft} from '../public/core/letters.js';
import {intent} from '../public/core/coop.js';
import {applyEvent,applySample} from '../public/core/sync.js';
import {cook} from './recipe.js';
import {feedHerd} from './chores.js';

const base='test-results/regulars';
await mkdir(base,{recursive:true});
const server=await startServer({port:0,file:':memory:',host:'127.0.0.1',mysql:''});
const errors=[],pages=[];
let browser,host;
const flags=['--disable-background-timer-throttling','--disable-renderer-backgrounding','--enable-unsafe-swiftshader'];
if(process.env.CI||process.env.GL==='software')flags.push('--use-angle=swiftshader');
else flags.push('--enable-gpu','--ignore-gpu-blocklist');
async function screen(touch=false){
 const p=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1536,height:864},isMobile:touch,hasTouch:touch});
 pages.push(p);p.setDefaultTimeout(45000);
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))});
 const cmd=id=>p.locator('[data-c="'+id+'"]:visible').last();
 const click=async(...steps)=>{for(const id of steps){if(touch)await cmd(id).tap();else await cmd(id).click()}};
 const snap=async name=>{await p.waitForTimeout(292);await p.screenshot({path:base+'/'+name+'.jpg',quality:92})};
 const slot=async()=>readSave(await p.evaluate(()=>localStorage.getItem('sunset.v1.slot')));
 await p.goto(server.url+'/licenses.txt');
 await p.evaluate(low=>localStorage.setItem('sunset.v1.prefs',JSON.stringify({quality:low?'low':'high',sound:false})),touch);
 return {p,cmd,click,snap,slot};
}
// Play through the first night and first ticket of day two using normal actions.
function returnOrder(){
 const s=createSave(),send=a=>assert.equal(action(s,a),'',a.op);
 const meal=()=>{cook(s,a=>action(s,a),dt=>tick(s,dt));send({op:'deliver'})};
 send({op:'limit',value:1});send({op:'open'});meal();send({op:'next'});send({op:'morning'});
 feedHerd(s,send);send({op:'open'});meal();send({op:'next'});
 assert.equal(s.ticket.person,'sam');s.awaitGuest=true;
 return s;
}
async function solo(){
 const {p,cmd,click,slot,snap}=await screen(),s=returnOrder();
 const restore=async()=>{
  // The old page persists on pagehide. Leave first, then restore the slot.
  await p.goto(server.url+'/licenses.txt');
  await p.evaluate(a=>localStorage.setItem('sunset.v1.slot',JSON.stringify(a)),s);
  await p.goto(server.url,{waitUntil:'networkidle'});await click('start');
 };
 await restore();await cmd('accept').waitFor();
 assert.match(await p.locator('.docket').innerText(),/回访/);
 await p.waitForTimeout(2400);await snap('invited');
 s.awaitGuest=false;cook(s,a=>action(s,a),dt=>tick(s,dt));
 await restore();await click('deliver');await cmd('mantel/gift').waitFor();
 const paid=await slot();assert.equal(paid.review.story,'gift');await snap('received');
 await click('mantel/gift');await snap('keepsake');
 await click('mantel/turn','mantel/zoom');
 const area=await p.locator('#cabinet').boundingBox();
 const scale=Math.min(area.width/1.852,area.height/1.225);
 await p.mouse.click(area.x+area.width/2-.184*scale,area.y+area.height/2-.18*scale);
 assert.equal(await cmd('mantel/jo').getAttribute('aria-pressed'),'true');await p.keyboard.press('Escape');
 await cmd('next').waitFor();assert.deepEqual(await slot(),paid);
 await p.reload({waitUntil:'networkidle'});await click('start','mantel/gift','mantel/back','next');
 await cmd('accept').waitFor();const after=await slot();
 assert.equal(after.ticket.id,2);assert.equal(after.regulars.sam.promise.gift,2);assert.equal(after.money,paid.money);
 await p.close();console.log('Solo: a banked visit, close-up, picking, reload and the next table passed');
}
async function team(){
 const {p,click,cmd,snap}=await screen(true);
 const socket=host=new WebSocket(server.url.replace('http','ws')+'/play',{origin:server.url});
 let current,code,index=0,fault;
 socket.on('message',bytes=>{
  const msg=JSON.parse(bytes);
  if(msg.message){fault=msg.message;return}
  const next=msg.kind==='sample'?applySample(current,msg.data):applyEvent(current,msg);
  if(next)current=next;
  code??=msg.code;
 });
 const send=data=>socket.send(JSON.stringify(data));
 const until=async predicate=>{
  const end=Date.now()+45000;
  while(!predicate()){
   assert(!fault,fault);assert(Date.now()<end,'No reply for '+predicate);
   await delay(12);
  }
 };
 const perform=async a=>{
  const prior=current.revision;
  send({kind:'act',index:++index,action:intent(current,a)});
  await until(()=>current.revision>prior);
 };
 await once(socket,'open');
 send({kind:'join',name:'山风',create:true,token:randomBytes(32).toString('base64url')});
 await until(()=>code);
 await p.goto(server.url,{waitUntil:'networkidle'});await click('coop');
 await p.fill('#playerName','溪水');await p.fill('#roomCode',code);
 await click('join','ready');await until(()=>current.players[1]?.ready);
 await perform({op:'ready',value:true});await p.locator('.field-screen').waitFor();
 const meal=async()=>{
  const orders=[],simulation=structuredClone(current.game);
  cook(simulation,a=>{orders.push(a);return action(simulation,a)},dt=>{orders.push(dt);tick(simulation,dt)});
  for(const a of orders){
   if(typeof a==='number'){
    const start=current.game.k.time;
    await until(()=>current.game.k.time>=start+a-.019);
   }else await perform(a);
  }
  await perform({op:'deliver'});
  assert(current.game.review.score>=70,JSON.stringify(current.game.review));
  await p.locator('.grade').waitFor();console.log('Kitchen: day',current.game.day,current.game.review.person,current.game.review.score);
 };
 await perform({op:'limit',value:1});await perform({op:'open'});await meal();
 await perform({op:'next'});await cmd('morning').waitFor();await snap('team-report');
 await perform({op:'morning'});await p.locator('.field-screen').waitFor();
 for(const tag of [101,102])for(let i=0;i<3;i++)await perform({op:'cow',tag,task:'offer',value:'hay',i});
 await perform({op:'invite',...draft(current.game,'sam')});
 await click('map','go/start','mantel/open');await until(()=>current.players[1].spot==='regulars');
 assert.match(await p.locator('.friend-story').innerText(),/第 1 桌/);await snap('team-invite');
 await perform({op:'open'});await p.locator('#lineView').waitFor();
 assert.equal(current.game.ticket.person,'sam');await meal();
 const paid=current.game.money;
 await click('mantel/gift','mantel/turn');await snap('team-gift');
 await p.setViewportSize({width:844,height:390});await snap('team-wide');
 await perform({op:'next'});await p.locator('#lineView').waitFor();
 assert(!await p.locator('#cabinet').count());assert.equal(current.game.money,paid);
 assert.equal(current.game.ticket.person,'ben');assert.equal(current.game.regulars.sam.promise.gift,2);
 await p.close();console.log('Team: both clients agree on the gift, shift change closes the phone viewer');
}
try{
 browser=await chromium.launch({channel:'chromium',args:flags});
 if(!process.argv.includes('--team'))await solo();
 if(!process.argv.includes('--solo'))await team();
 assert.deepEqual(errors,[]);
}catch(e){
 for(const p of pages)if(!p.isClosed()){
  console.error((await p.locator('body').innerText()).slice(-680));
  await p.screenshot({path:base+'/error.jpg',quality:93}).catch(()=>{});
 }
 console.error(errors);throw e;
}finally{
 host?.close();await browser?.close();await server.close();
}
