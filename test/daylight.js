// Optional hardware WebGL walkthrough. Use an isolated, unmodified new game.
// Capture the public interface and verify its real save after each activity.
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {startServer} from '../server/index.js';
import {barnReport} from '../public/core/barn.js';
import {manifest} from '../public/core/yard.js';
import {validSave} from '../public/core/save.js';
import {workPatch} from './garden-input.js';

const dir='test-results/daylight';
await mkdir(dir,{recursive:true});
const args=['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--disable-renderer-backgrounding'];
if(process.platform==='win32')args.push('--use-angle=d3d11');
const server=await startServer({port:0,file:':memory:',mysql:''});
let browser,p;
const errors=[];
try{
 browser=await chromium.launch({channel:'chromium',args});
 p=await browser.newPage({viewport:{width:1600,height:900}});
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))});
 p.setDefaultTimeout(14000);
 const slot=async()=>{
  const s=await p.evaluate(()=>JSON.parse(localStorage.getItem('sunset.v1.slot')));
  assert(validSave(s));return s;
 };
 const button=op=>p.locator('[data-c="'+op+'"]:visible').last();
 const click=op=>button(op).click();
 const wait=(sel,timeout=48000)=>p.locator(sel).first().waitFor({timeout});
 const snap=id=>p.screenshot({path:dir+'/'+id+'.jpg',quality:90});
 const hold=async verify=>{
  await p.keyboard.down('Space');
  try{await verify()}finally{await p.keyboard.up('Space')}
 };
 await p.goto(server.url);
 await click('start');await wait('.field-screen',65000);
 const start=await slot();
 await click('map');await click('go/house');await click('packLunch/garden');
 await click('go/herd');await click('turnout');await wait('#openRange');
 await snap('gate');await p.keyboard.press('e');await wait('#trailControl');
 await p.locator('#freeLabel').filter({hasText:'跟我走'}).waitFor();
 await click('way/west');await wait('#trNum0.ok');await snap('pasture');
 await p.keyboard.press('c');await wait('#petHold:enabled:visible',15000);
 await hold(()=>p.locator('#petHint').filter({hasText:'放松'}).waitFor());
 await snap('greet');await click('greet');
 await click('saddle');await wait('#sortHerd:visible');
 await click('way/spring');await wait('#trNum1.ok');await snap('creek');
 await click('saddle');await p.locator('#sortHerd').waitFor({state:'hidden'});
 await click('way/shade');await wait('#ridgeStep:visible');
 await click('picnic');await click('enjoy/sip');
 await p.locator('#cupText').filter({hasText:'再喝一杯'}).waitFor();
 await click('enjoy/bite');await snap('lunch');
 await p.locator('#picnicInfo').filter({hasText:'便当已吃完'}).waitFor();
 await click('picnic');await click('way/gate');await wait('#trNum2.ok');
 await click('stable');await wait('.ranch-panel');
 const home=await slot();
 assert(home.today.pasture.full);assert.equal(home.today.pasture.fresh,4);
 assert(home.today.ridden>0);assert.equal(home.today.petted.length,1);
 assert(home.today.tea&&home.today.lunch.eaten);
 assert.equal(home.feedStock,start.feedStock);assert.equal(home.waterTank,start.waterTank);
 assert.equal(home.grass[0],start.grass[0]);
 assert.equal(Math.round((start.grass[1]-home.grass[1])*10),219);
 console.log('Four animals returned, 21.9 forage consumed, no stored feed or water used');

 const step=async()=>{
  const before=await slot();
  await p.keyboard.press('e');await wait('#shedHold.ready',7500);
  assert.equal((await slot()).barn,before.barn,'walking should not complete a chore');
  // The clock can advance during a periodic save without any work.
  await hold(()=>p.waitForFunction(prior=>{
   const b=JSON.parse(localStorage.getItem('sunset.v1.slot')).today.bedding;
   return b&&JSON.stringify(b)!==prior;
  },JSON.stringify(before.today.bedding??null),{timeout:6000}));
  await p.waitForFunction(()=>document.getElementById('shedVerb').textContent!=='松手');
 };
 await click('enterBarn');await wait('#shedTask');await step();
 const partial=barnReport(await slot());
 assert.equal(partial.cart,1);assert.equal(partial.cleared,1);
 await click('shedExit');await click('enterBarn');await wait('#shedTask');
 assert.deepEqual(barnReport(await slot()),partial);
 for(let i=1;i<2*partial.n+2;i++){
  if(i===partial.n)await snap('cart');
  await step();
 }
 const tidy=await slot();assert.equal(tidy.barn,100);
 assert.equal(tidy.farm.compost,home.farm.compost+2);
 await snap('bedding');
 await click('shedGo/pumpWell');await wait('#shedHold.ready',7500);
 await hold(()=>p.waitForFunction(n=>JSON.parse(localStorage.getItem('sunset.v1.slot')).waterTank===n,home.waterTank+4));
 await click('shedExit');await click('closePanel');await click('go/farm');await click('go/garden');
 for(const op of ['crop/store','sow/fries','gardenWater','gardenFood'])await workPatch(p,op);
 const garden=await slot();
 assert.equal(garden.farm.produce.tomato.length,7);
 assert.equal(garden.farm.compost,tidy.farm.compost-1);
 await snap('garden');await click('exitLand');
 if(await button('closePanel').count())await click('closePanel');
 console.log('Partial bedding restored, two bags of compost, six planting spots and seven tomatoes');
 await click('map');await click('go/gas');await click('chore/job');await click('yardHint');
 for(const [i,v] of manifest(garden).entries()){
  await click('yardPick/'+i);
  for(let k=0;k<v.hint.value;k++)await click('yardTurn');
  const box=await p.locator('#load'+v.hint.to).boundingBox();assert(box);
  await p.mouse.click(box.x+box.width/2,box.y+box.height/2);
  await p.waitForFunction(n=>JSON.parse(localStorage.getItem('sunset.v1.slot')).today.load?.items.length===n,i+1);
 }
 await snap('pickup');
 for(let i=0;i<2;i++){
  await hold(()=>p.waitForFunction(last=>{
   const t=JSON.parse(localStorage.getItem('sunset.v1.slot')).today;
   return last?t.packed:t.load?.ties;
  },i===1));
  await p.waitForTimeout(120);
 }
 const end=await slot();assert(end.today.packed);assert.equal(end.money,garden.money+58);
 assert.deepEqual(errors,[]);console.log('Six parcels, two straps, one $58 payment');
}catch(e){
 if(p)await p.screenshot({path:dir+'/error.jpg'}).catch(()=>{});
 console.error(errors);throw e;
}finally{
 await browser?.close();await server.close();
}
