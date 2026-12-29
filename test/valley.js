// Real, unmodified new games using the public DOM, pointer/touch input and
// local saves. Run after build:local on a computer with WebGL2.
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {startServer} from '../server/index.js';
import {validSave} from '../public/core/save.js';

const path='test-results/valley';
await mkdir(path,{recursive:true});
const mobile=process.argv.includes('--mobile'),wide=process.argv.includes('--wide');
const args=['--enable-gpu','--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-renderer-backgrounding','--enable-unsafe-swiftshader'];
if(process.platform==='win32')args.push('--use-angle=d3d11');
const server=await startServer({port:0,mysql:'',file:':memory:'});
let browser;
async function play(name,fn,touch=mobile){
 const portrait=touch&&!wide;
 const p=await browser.newPage({hasTouch:touch,isMobile:touch,viewport:touch?
   portrait?{width:390,height:844}:{width:844,height:390}:{width:1536,height:864}});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,420))});
 p.setDefaultTimeout(40000);
 const t=ms=>p.waitForTimeout(ms);
 const cmd=id=>p.locator('[data-c="'+id+'"]:visible').last();
 const click=async(...ops)=>{
  for(const id of ops){if(touch)await cmd(id).tap();else await cmd(id).click();await t(103)}
 };
 const ss=async key=>{await t(215);await p.screenshot({path:path+'/'+name+'-'+key+'.jpg',quality:89})};
 const slot=async()=>{
  const s=await p.evaluate(()=>JSON.parse(localStorage.getItem('sunset.v1.slot')));
  assert.ok(validSave(s),'invalid progress after '+name);
  return s;
 };
 try{
  await p.goto(server.url,{waitUntil:'networkidle'});
  await click('start');await p.locator('.field-screen').waitFor();
  await fn({p,t,cmd,click,ss,slot,touch});
  assert.deepEqual(errors,[]);
  console.log('PASS',name,touch?portrait?'portrait':'landscape':'desktop');
 }catch(e){
  console.error(errors,(await p.locator('body').innerText()).slice(-680));
  await ss('error').catch(()=>{});throw e;
 }finally{await p.close()}
}

async function wardrobe({p,t,cmd,click,slot,ss},id){
 await click('map','go/house','fit/open','fitCoat/11');
 assert(await cmd('fit/save').isDisabled());
 await click('fit/zoom');await ss('preview');
 assert.equal((await slot()).outfits,undefined,'preview cannot save');
 await click('fit/look','fitFace/7','fitHat/1','fit/coat','fitCoat/'+id,'fit/zoom');
 await ss('patch');
 assert(await cmd('fit/save').isEnabled());
 await click('fit/save');await t(342);
 const outfit={face:7,hat:1,coat:id};
 assert.deepEqual((await slot()).outfits[0],outfit);
 assert.deepEqual(await p.locator('.fitting button').evaluateAll(items=>items.filter(e=>e.scrollWidth>e.clientWidth+2).map(b=>b.textContent)),[]);
 await click('fit/back','closePanel');
 await p.reload({waitUntil:'networkidle'});
 await click('start','map','go/house','fit/open');
 assert.equal(await cmd('fitCoat/'+id).getAttribute('aria-pressed'),'true');
 assert(await cmd('fit/save').isDisabled());assert.deepEqual((await slot()).outfits[0],outfit);
 await click('fit/back','closePanel');
}
async function fieldwork(ui){
 const {click,p,t,ss,touch,slot}=ui;
 await click('map','go/herd','turnout');await p.locator('#openRange').waitFor();
 await click('unlatch');await t(615);
 if(touch)await click('journal');else await p.keyboard.press('n');
 await p.locator('.valley-book').waitFor();
 for(const id of ['Hare','Fawn','Fox','Drake']){
  if(id!=='Hare')await click('journal');
  await click('track/'+id);
  await p.locator('#pressTitle').filter({hasText:'拍摄'}).waitFor({timeout:48000});
  await t(2365);
  if(touch)await p.tap('#pressJob');else await p.keyboard.press('p');
  await p.locator('.range-finder.rare').waitFor({timeout:34000});
  if(touch)await p.tap('[data-c="shutter"]');else await p.keyboard.press('Space');
  await ss(id);
  const s=await slot();assert.ok(s.sightings?.[id]?.gold,id);
  console.log(id,s.today.finds.length);await click('lens');
 }
 await click('journal');await ss('complete');await click('photos');await ss('prints');
 assert.ok(await p.evaluate(()=>localStorage.getItem('sunset.v1.valley-frames')?.length>3000));
 await click('back','track/off');
 await click('way/spring');await p.locator('#trNum1.ok').waitFor();
 await click('way/gate');await p.locator('#trNum2.ok').waitFor({timeout:54000});
 await click('stable');await p.locator('.ranch-panel').waitFor();
 assert.ok((await slot()).today.pasture.full);
 await wardrobe(ui,8);
 await click('map','go/start');await t(509);await ss('counter');await click('open');await t(1158);await ss('guest');
}
async function befriend({p,t,click,ss,touch,slot}){
 await click('map','go/herd','turnout');await p.locator('#openRange').waitFor();
 await click('unlatch','way/west');await p.locator('#trNum0.ok').waitFor();
 await t(730);
 if(!touch)await p.keyboard.press('c');
 else{
  const pin=p.locator('.trail-cow:visible').first();
  await pin.waitFor();
  const {x,y}=await pin.evaluate(b=>{
   const box=b.getBoundingClientRect();
   return {x:box.x+box.width/2,y:box.y+box.height/2};
  });
  const session=await p.context().newCDPSession(p);
  await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x,y}]});
  await t(734);await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 }
 await p.locator('#petHold:enabled:visible').waitFor({timeout:17000});await t(650);await ss('offered');
 const pinned=await p.locator('#petTitle').innerText();
 const c=(await slot()).herd.find(c=>pinned.includes('#'+c.id));
 const {nature}=await import('../public/core/friend.js');
 const k=nature(c).spot;
 if(touch){
  // First stroke goes directly across the visible forehead, not the buttons.
  const {x,y,width,height}=await p.locator('#petAim:visible').boundingBox();
  const cd=await p.context().newCDPSession(p);
  for(const dx of [0,11,2,-8,2]){
   const pos=[{id:2,x:x+width/2+dx,y:y+height/2}];
   await cd.send('Input.dispatchTouchEvent',{type:dx?'touchMove':'touchStart',touchPoints:pos});
   await t(44);
  }
  await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await p.locator('#petHint').filter({hasText:'1 / 3'}).waitFor({timeout:3500});
  await t(753);
  await p.locator('[data-pet="'+k+'"]').tap();await t(805);
  await p.locator('[data-pet="'+k+'"]').tap();
 }else await p.keyboard.down('Digit'+(k+1));
 try{await p.locator('#petHint').filter({hasText:'结绳'}).waitFor({timeout:7800})}
 finally{if(!touch)await p.keyboard.up('Digit'+(k+1))}
 await ss('gift');
 const before=await slot();
 assert.equal(before.herd.find(o=>o.id===c.id).friend.days,1);
 assert.deepEqual(before.today.petted,[c.id]);
 await p.reload();await click('start');await p.locator('#petHint').filter({hasText:'结绳'}).waitFor();
 await click('greet');
 await p.locator('#petInfo').waitFor({state:'hidden'});
 await p.locator('#trailControl').waitFor();
 await ss('resumed');
 for(const icon of await p.locator('.trail-tools .btn:visible').all()){
  const readable=await icon.evaluate(b=>parseFloat(getComputedStyle(b).fontSize)>0&&b.innerText.trim().length>0||
   b.querySelector('svg')?.getBoundingClientRect().width>=15);
  assert(readable,'empty control '+await icon.getAttribute('data-c'));
 }
 await click('way/spring');
 await p.locator('#trNum1.ok').waitFor();
 assert.equal((await slot()).herd.find(o=>o.id===c.id).friend.days,1);
 console.log('remembered',c.id,'after reload');
}
async function barrels(ui){
 const {click,p,t,cmd,ss,touch,slot}=ui;
 const side=touch?'left':'right';
 await click('map','go/herd','turnout');await p.locator('#openRange').waitFor();
 await click('unlatch','saddle');await cmd('course').waitFor();
 await click('course','barrel/'+side);
 const mark=p.locator('#runTarget:visible');
 await mark.waitFor({timeout:26000});await t(810);
 if(!touch||wide)await click('trailView');
 await ss('start');
 if(touch)await p.evaluate(()=>{
  // Deliver another tap exactly as the final footprint becomes the scorecard.
  // On a phone that footprint overlaps the return and replay buttons.
  const result=document.getElementById('runResult');
  const observer=new MutationObserver(()=>{
   if(result.hidden)return;
   observer.disconnect();
   const controls=[...result.querySelectorAll('button')];
   window.ignoredFinishTaps=controls.filter(b=>b.disabled).length;
   for(const b of controls)b.click();
  });
  observer.observe(result,{attributes:true,attributeFilter:['hidden']});
 });
 const guide=async()=>{
  const r=await mark.boundingBox({timeout:750}).catch(()=>null);if(!r)return;
  const x=r.x+r.width/2,y=r.y+r.height/2;
  if(touch)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y);
  await t(touch?260:308);
 };
 for(let i=0;i<98&&!await p.isVisible('#runResult');i++)await guide();
 await p.locator('#runResult').waitFor({timeout:4000});
 if(touch){
  assert.equal(await p.evaluate(()=>window.ignoredFinishTaps),2);
  await p.locator('#runResult [data-c="reRun"]:enabled').waitFor({timeout:3000});
 }
 await ss('finish');
 const run=(await slot()).bestRuns?.[side];
 assert.equal(run?.splits.length,3);
 console.log(side,run.time/100,run.faults);
 assert.ok(await p.evaluate(k=>JSON.parse(localStorage.getItem('sunset.v1.clover-'+k))?.samples?.length>9,side));
 await click('reRun');await mark.waitFor({timeout:17000});
 await t(810);await guide();await t(1161);await ss('ghost');
 await click('barrel/stop');await p.locator('#pressJob').waitFor();
 await click('way/spring');await p.locator('#trNum1.ok').waitFor();
 await click('way/gate');await p.locator('#trNum2.ok').waitFor({timeout:55000});
 await click('stable');if(await cmd('confirmed').count())await click('confirmed');
 await p.locator('.ranch-panel').waitFor();
 await click('map','go/start');await t(820);await ss('award');await click('open');await t(1341);await ss('meal');
}

async function bedding(ui){
 const {p,click,ss,slot,t}=ui;
 await click('map','go/barn','enterBarn','shedWide');await t(756);
 const cd=await p.context().newCDPSession(p);
 async function swipe(target,dx,dy,cancel=false){
  const m=await p.locator('[data-shed^="'+target+'"]').first().boundingBox();
  assert(m,target);
  const x=m.x+m.width*.5,y=m.y+m.height*.5;
  function touch(type,f){
   const points=f===null?[]:[{id:1,x:x+dx*f,y:y+dy*f}];
   return cd.send('Input.dispatchTouchEvent',{type,touchPoints:points})
  }
  await touch('touchStart',0);await touch('touchMove',.32);await touch('touchMove',1);
  await touch(cancel?'touchCancel':'touchEnd',null);
 }
 await ss('Wide');
 await swipe('fork',0,-125,true);await t(3000);assert.equal((await slot()).barn,76);
 const jobs=[['fork',0,-125],['tipCart',0,-124],['takeStraw',0,144],['bedStall',148,0],['pumpWell',0,117],['fillTrough',-134,0]];
 for(const [key,dx,dy] of jobs){
  for(let i=0;i<(key==='fork'||key==='bedStall'?4:1);i++){
   const s=await slot(),stamp=JSON.stringify([s.waterTank,s.today.bedding]);
   console.log(key,i,stamp);
   await swipe(key,dx,dy);
   await p.waitForFunction(old=>{
     const s=JSON.parse(localStorage.getItem('sunset.v1.slot'));
     return JSON.stringify([s.waterTank,s.today.bedding])!==old;
   },stamp,{timeout:6650});
   await t(187);
  }
  await ss(key);
 }
 const s=await slot();assert.equal(s.barn,100);assert.equal(s.waterTank,10);assert.equal(s.farm.compost,3);
 await click('shedExit');await wardrobe(ui,5);
}
async function threshold({p,click,ss,cmd,slot,t,body=()=>p.locator('body').innerText()}){
 await click('map','go/barn','closePanel');
 await t(420);await ss('Walk');
 await p.keyboard.down('w');
 try{await p.getByText('拿起牛舍工具').first().waitFor({timeout:5800});await t(588)}finally{await p.keyboard.up('w')}
 await ss('Inside');await p.keyboard.press('e');await cmd('shedWide').waitFor();
 await t(490);await ss('Shed');
 await click('shedGo/next');await t(1904);
 await p.keyboard.down('Space');await t(1875);await p.keyboard.up('Space');await t(420);await ss('Clear');
 await click('shedExit');await t(420);await ss('Returned');
 assert.equal(await cmd('shedWide').count(),0);
 assert((await slot()).today.bedding.cleared>0);
 assert((await body()).includes('拿起牛舍工具'));
 await p.keyboard.press('e');await cmd('shedWide').waitFor();await t(345);await ss('Again');
 await p.keyboard.press('Escape');await p.getByText('拿起牛舍工具').first().waitFor();
 console.log('returned to floor', (await slot()).today.bedding);
}
try{
 browser=await chromium.launch({channel:'chromium',args});
 const select=process.argv.find(v=>v.startsWith('--only='))?.slice(7);
 const trials=[['field',fieldwork,mobile],['barrels',barrels,mobile],['friend',befriend,mobile],['threshold',threshold,false],['barn',bedding,true]];
 const cases=trials.filter(([id])=>select===undefined||select===id);
 assert.ok(cases.length,'unknown --only case: '+select);
 for(const [name,run,mode] of cases)await play(name,run,mode);
}finally{await browser?.close();await server.close()}
