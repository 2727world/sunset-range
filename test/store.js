import {workPatch} from './garden-input.js';
// Run on a machine with hardware WebGL after npm run build:local.
// Every click goes through the normal UI. Clear the disposable slot on
// a same-origin static page after the game has run its pagehide handler.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import {startServer} from '../server/index.js';
import {makeBatch} from './bench-gestures.js';

const dir='test-results/store';
await mkdir(dir,{recursive:true});
const args=['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding'];
if(process.platform==='win32')args.push('--use-angle=d3d11');
const server=await startServer({port:0,file:':memory:',mysql:''});
const browser=await chromium.launch({channel:'chromium',args}).catch(async e=>{await server.close();throw e});

async function recoverDatabase(p,select){
 const local=await p.evaluate(()=>JSON.parse(localStorage.getItem('sunset.v1.slot')));
 // Check the actual backup before pagehide/visibilitychange can write again.
 const backup=await p.evaluate(async()=>{
  const id=JSON.parse(localStorage.getItem('sunset.v1.credential'));
  const r=await fetch('./api/save',{headers:{Authorization:'Bearer '+id},cache:'no-store'});
  return (await r.json()).save;
 });
 assert(backup);assert.deepEqual(select(backup),select(local));
 await p.goto(new URL('/licenses.txt',server.url).href);
 await p.evaluate(()=>{
  localStorage.removeItem('sunset.v1.slot');
  localStorage.removeItem('sunset.v1.revision');
 });
 await p.goto(server.url,{waitUntil:'networkidle'});
 await p.waitForFunction(()=>!!localStorage.getItem('sunset.v1.slot'));
 const restored=await p.evaluate(()=>JSON.parse(localStorage.getItem('sunset.v1.slot')));
 assert.deepEqual(select(restored),select(local));
}

async function run(name,test,mobile=false){
 const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1536,height:864},isMobile:mobile,hasTouch:mobile});
 p.setDefaultTimeout(30000);
 const errors=[],writes=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))});
 p.on('response',r=>{if(r.url().endsWith('/api/save')&&r.request().method()==='PUT')writes.push(r.status())});
 const snap=async key=>{
  await p.waitForTimeout(820);
  await p.screenshot({path:dir+'/'+name+'-'+key+'.jpg',quality:94});
 };
 const slot=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('sunset.v1.slot')));
 const active=key=>p.locator('[data-c="'+key+'"]:visible').last();
 const body=()=>p.locator('body').innerText();
 const t=ms=>p.waitForTimeout(ms);
 const command=async key=>{await active(key).click();await t(85)};
 const step=async(...ops)=>{for(const cmd of ops)await command(cmd)};
 try{
  await p.goto(server.url,{waitUntil:'networkidle'});
  await test({p,slot,step,command,active,body,t,mobile,ss:snap});
  assert.deepEqual(errors,[]);
  assert(writes.length>0&&writes.every(x=>x===200));
  console.log(name,writes.length,'successful SQLite updates');
 }catch(e){
  console.error(name,(await body()).slice(-900));await snap('Error');throw e;
 }finally{await p.close()}
}

async function fromFarm({p,slot,step,command,active,body,t,mobile,ss}){
 await step('start','go/herd','animal/102','animalTab/ship');await ss('Contract');
 await step('contract/whole','confirmed','closePanel','go/house','sleep','confirmed');await ss('Day1');await step('morning');
 await step('go/herd','enterBarn/fillTrough');await p.locator('#shedHold.ready').waitFor();
 await p.keyboard.down('Space');try{await p.waitForFunction(()=>document.getElementById('shedHerd')?.textContent==='牛群饮足')}finally{await p.keyboard.up('Space')}
 await step('shedExit','closePanel','go/house','sleep','confirmed');
 await ss('Arrival');await step('morning','go/start','go/cold','coldTab/plan','need/60');await ss('Forecast');
 await step('coldTab/vault');await ss('Vault');
 const box=(await slot()).freezer[0];assert.equal(box.grams,187600);
 await command('rackPick/'+box.id);
 assert.equal(await p.evaluate(()=>document.activeElement.id),'take-'+box.id);
 await p.fill('#take-'+box.id,'1120');await command('pickup/'+box.id);await ss('Chill');
 const batch=(await slot()).cuts.at(-1);
 assert.equal(batch.parent,box.id);assert.equal(batch.grams,1120);
 await command('rackPick/'+batch.id);assert.equal(await p.inputValue('#grindBatch'),batch.id);
 await ss('Cut');await command('trim');await ss('Knife');
 const prepared=(await slot()).prep.lot;assert.match(prepared.source,/雪线/);
 await makeBatch(p,mobile,slot,ss);await t(1350);await ss('Weigh');await command('qty/8');
 await t(600);await p.reload({waitUntil:'networkidle'});assert.equal((await slot()).prep.step,'ground');
 await step('start','go/prep','qty/8','weigh','form');await ss('Loaded');
 await step('pack','convoy/8');await p.locator('#overlay .sheet-body').evaluate(el=>{el.scrollTop=0});await ss('Reserved');
 await step('limit/1');assert.equal((await slot()).today.limit,1);
 await p.locator('.shift-budget').scrollIntoViewIfNeeded();await ss('Budget');
 await step('open','confirmed');await t(2900);await ss('Leader');
 await step('accept','quick/sesame','selectOrder','drop');
 const start=Date.now();
 const tab=async k=>{if(mobile)await command('workTab/'+k)};
 const until=ms=>t(Math.max(1,start+ms-Date.now()));
 await command('season/salt');await ss('Pan');await until(8960);
 await command('flip');await tab('order');await command('quick/american');await tab('tools');
 await ss('Smelt');await until(18400);await command('lift');
 await tab('order');await step('quick/pickle','quick/mustard');await tab('plate');
 await command('close');await ss('Stack');await command('deliver');
 await p.locator('.grade').waitFor();await t(1380);await ss('Review');
 const r=(await slot()).review;console.log('Leader',r.score,'received',r.earned,'food + crew',r.cost,'margin',r.margin);
 assert(r.accepted);assert.equal(r.group,8);assert.equal(r.trace.batch,batch.id);assert.equal(r.trace.grams,140);assert.equal(r.trace.tag,102);assert.equal(r.trace.order,box.id);
 await step('slice');await ss('Slice');await step('closeSlice','next');assert.equal((await slot()).state,'report');
 await active('morning').waitFor();await ss('Book');const s=await slot();
 assert.equal(s.summary.used,1120);assert.equal(s.totals.own,8);assert.equal(s.summary.margin,r.margin);assert.equal(s.summary.bills.shift,15);
 assert(!/undefined|NaN/.test(await body()));await step('morning');await t(1900);
 assert.equal((await slot()).day,4);
 await recoverDatabase(p,s=>[s.day,s.record,s.totals]);await command('start');
 assert.equal((await slot()).day,4);
 const verified=await slot();assert.equal(verified.record[0].sales.patties,8);assert.equal(verified.totals.traced,8);
 await step('go/start','go/cold','coldTab/road');await ss('Origin');assert((await body()).includes('售出肉饼 8 块'));
 console.log('Eight burgers traced to #102 after SQLite recovery');
}

async function bankruptcy({p,slot,step,command,body,t,ss}){
 await step('start','go/office','market/upgrade','upgrade/cold','confirmed','upgrade/stove','confirmed','closePanel');
 assert.equal((await slot()).money,30);
 let danger=0;
 for(let k=0;k<16;k++){
  await step('go/house','sleep','confirmed');await t(260);
  const state=await slot();
  if(state.failed)break;
  if(state.arrears){danger++;await ss('Warn')}
  assert(!/undefined|NaN/.test(await body()));await command('morning');
 }
 assert.equal(danger,1);
 assert((await slot()).failed);await ss('Bankrupt');
 await p.reload({waitUntil:'networkidle'});await step('start');assert((await slot()).failed);
 await command('reopen');await t(300);await ss('Consent');await command('back');assert((await slot()).failed);
 await step('reopen','confirmed');await p.locator('.field-screen').waitFor();
 const end=await slot();
 assert.equal(end.run,1);assert.equal(end.day,1);assert.equal(end.money,540);assert.equal(end.herd.length,4);assert.equal(end.debt,0);
 await ss('Back');console.log('bankruptcy warning, reload, cancel and restart tested');
}
async function fieldwork({p,slot,step,active,t,ss}){
 await step('start','go/farm','go/tractor','blade');
 await p.keyboard.down('w');
 try{await active('bale/keep').waitFor()}finally{await p.keyboard.up('w')}
 await step('bale/later','go/garden');
 for(const key of ['crop/store','sow/fries','gardenWater','gardenFood'])await workPatch(p,key);
 await t(800);await ss('Planted');
 const s=await slot();
 assert.equal(s.farm.rows[0].mask,255);assert.equal(s.fuel,33.2);
 assert.equal(s.farm.produce.tomato.length,7);
 assert.deepEqual(s.farm.beds[0],{crop:'fries',age:0,wet:true,rich:true});
 await recoverDatabase(p,s=>s.farm);
 await step('start','go/farm','go/tractor');
 assert.deepEqual((await slot()).farm,s.farm);
 await ss('SavedBale');
 await step('bale/keep','exitLand','go/herd','handFeed');
 const offer=async n=>{
  await p.keyboard.down('Space');
  try{
   await p.waitForFunction(k=>document.getElementById('mouth'+k)?.style.transform==='scaleX(1)',n);
   await p.waitForFunction(k=>(JSON.parse(localStorage.getItem('sunset.v1.slot')).herd[0].manger?.bites??3)===k,n+1);
  }finally{await p.keyboard.up('Space')}
 };
 await offer(0);await t(740);await ss('Feeding');
 assert.equal((await slot()).farm.hay,5);
 await recoverDatabase(p,s=>[s.herd[0].manger,s.farm.hay]);
 await step('start','go/herd','handFeed');await offer(1);await offer(2);
 await p.locator('.feeding.meal-done .feed-dock [data-c="endFeed"]').waitFor();
 assert.equal((await slot()).farm.hay,5);assert.equal((await slot()).today.handFed,1);
 await step('endFeed');
 const result=await slot();assert(result.farm.hay<6);
 assert.equal(result.farm.rows[0].mask,0);
 console.log('recovered a bale, harvested stock and planted crop from SQLite');
}
async function handwork({p,slot,step,active,t,ss}){
 const recover=async()=>{
  const before=await slot();
  await t(900);
  await recoverDatabase(p,s=>s.prep);
  assert.deepEqual((await slot()).prep,before.prep);
  await step('start','go/prep');
 };
 await step('start','go/prep','portion/1120','trim');
 await p.keyboard.press('Space');
 assert.deepEqual((await slot()).prep.knife,{x:[250],z:[]});
 await recover();
 for(let i=0;i<3;i++)await p.keyboard.press('Space');
 await step('meshPreset/4','passes/2');
 await p.keyboard.press('e');await p.keyboard.press('Space');await p.keyboard.press('Space');
 assert.deepEqual((await slot()).prep.crank,{mesh:4,passes:2,feeds:1,turns:2});
 await recover();
 await p.locator('.wheel-guide[style]').waitFor();await ss('RecoveredHalfTurn');
 for(let n=2;n<16;n++){
  if(n%4===0)await p.keyboard.press('e');
  await p.keyboard.press('Space');
 }
 await active('weigh').waitFor();
 const s=await slot();assert.equal(s.today.made,1120);
 assert.equal(s.prep.lot.grind,4);assert.equal(s.prep.lot.passes,2);
 await step('qty/8','weigh','form','pack');
 assert.equal((await slot()).lots.at(-1).grams,1120);
 console.log('restored a single knife cut and a half-turn from SQLite, then completed the second pass');
}
try{
 await run('handwork',handwork);
 await run('farm',fieldwork);
 await run('desktop',fromFarm);
 await run('phone',fromFarm,true);
 await run('failure',bankruptcy);
}finally{await browser.close();await server.close()}
