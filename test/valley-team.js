// Two isolated clients, one shared save. Run after npm run build:local.
import {chromium} from 'playwright';
import {startServer} from '../server/index.js';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';


await mkdir('test-results/valley',{recursive:true});
const software=!!process.env.CI||process.env.GL==='software';
const server=await startServer({port:0,file:':memory:',host:'127.0.0.1',mysql:''});
const errors=[],pages=[];
const flags=['--disable-background-timer-throttling','--disable-renderer-backgrounding','--enable-unsafe-swiftshader'];
if(software)flags.push('--use-angle=swiftshader');
else flags.push('--enable-gpu','--ignore-gpu-blocklist');
const browsers=[];
async function open(touch=false){
 // A desktop and a phone do not share a GPU process. Keep the two
 // renderers independent even when Chromium uses its software backend.
 const browser=await chromium.launch({channel:'chromium',args:flags});
 browsers.push(browser);
 const page=await browser.newPage({hasTouch:touch,isMobile:touch,viewport:touch?{width:390,height:844}:{width:1240,height:704}});
 pages.push(page);
 page.setDefaultTimeout(software?85000:25000);
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,320))});
 page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+new URL(r.url()).pathname)});
 await page.addInitScript(low=>{
  localStorage.setItem('sunset.v1.prefs',JSON.stringify({quality:low?'low':'high',sound:false,motion:!low}));
 },software);
 await page.goto(server.url,{waitUntil:'networkidle'});
 const cmd=id=>page.locator('[data-c="'+id+'"]:visible').last();
 const click=id=>touch?cmd(id).tap():cmd(id).click();
 return {page,cmd,click};
}

const snap=(i,label)=>pages[i].screenshot({path:'test-results/valley/team-'+label+'.jpg',quality:94});
try{
 const users=await Promise.all([open(),open(true)]);
 // Use creation order, independent of which navigation completed first.
 pages.splice(0,pages.length,...users.map(u=>u.page));
 const both=fn=>Promise.all(users.map(fn));
 const [A,B]=users;
 await both(async({page,click},i)=>{await click('coop');await page.fill('#playerName',i?'小溪':'牧星')});
 await A.click('create');
 const code=await A.page.locator('.match-code strong').innerText();
 await B.page.fill('#roomCode',code);await B.click('join');
 await B.page.locator('.match-code').waitFor();
 await both(u=>u.click('ready'));
 if(process.argv.includes('--staff')){
  await both(({page})=>page.locator('.field-screen').waitFor());
  await both(u=>u.click('staff'));
  assert(await B.cmd('signHand').isDisabled());
  for(const id of ['luz','cole','pip']){
   await both(u=>u.click('meetHand/'+id));
   await A.click('signHand');await A.click('confirmed');
   await both(u=>u.cmd('restHand').waitFor());
   assert(await B.cmd('restHand').isDisabled());
  }
  await A.click('restHand');await B.cmd('resumeHand').waitFor();
  await A.click('resumeHand');await B.cmd('restHand').waitFor();
  await both((_,i)=>snap(i,'Pay'+i));
  await both(u=>u.click('back'));
  await both(u=>u.page.locator('#cash').filter({hasText:'$496'}).waitFor());
  await A.click('orders');await A.click('selectJob/calf');await A.click('startJob');
  await both(u=>u.cmd('unlatch').waitFor());
  await both(u=>u.page.keyboard.press('k'));
  await A.click('assign/rear');
  await B.page.locator('.shift-modes .selected').filter({hasText:'专守队尾'}).waitFor();
  await both(u=>u.click('back'));
  await A.click('abandonTrail');
  await both(u=>u.page.locator('.ranch-panel').waitFor());
  await A.click('closePanel');await A.click('go/start');await A.click('open');
  if(await A.cmd('confirmed').isVisible())await A.click('confirmed');
  await both(u=>u.cmd('bay/drink').waitFor());await both(u=>u.click('bay/drink'));
  await both(u=>u.page.locator('#serverPour').waitFor());
  // Ice alone already passes 8%. Take over a partially filled drink,
  // then verify that only the player holding the lever can keep pouring.
  await A.page.waitForFunction(()=>Number.parseFloat(document.querySelector('#serverPour')?.style.width)>47);
  await B.click('useCup');
  await both(u=>u.cmd('topUp').waitFor());
  await B.page.keyboard.down('Space');
  await A.page.locator('#glassStatus').filter({hasText:'队友'}).waitFor();
  await B.page.keyboard.up('Space');
  await both(u=>u.page.locator('[data-c=cap]:enabled').waitFor());
  await B.click('cap');await both(u=>u.cmd('removePortion/0').waitFor());
  await both((_,i)=>snap(i,'SharedSoda'+i));
  assert.deepEqual(errors,[]);
  console.log('Shared staff, room-host payroll, synchronized orders and a touch-player takeover');
 }else if(process.argv.includes('--country')){
  await both(({page})=>page.locator('.field-screen').waitFor());
  await A.click('map');await A.click('go/herd');await A.click('turnout');
  await both(({cmd})=>cmd('unlatch').waitFor());
  await A.click('routeTo/willow');
  await B.page.locator('#trailControl').waitFor();
  await B.page.keyboard.press('m');await B.click('routeTo/willow');
  await both(({cmd})=>cmd('penStart/willow').waitFor({timeout:96000}));
  await A.click('penStart/willow');await A.cmd('pen/bark').waitFor();
  await B.cmd('penStart/willow').filter({hasText:'合围帮手'}).waitFor();await B.click('penStart/willow');
  await B.cmd('pen/down').filter({hasText:'站住'}).waitFor();
  assert.equal(await B.cmd('pen/bark').count(),0);
  await B.page.locator('#musterLine').filter({hasText:'侧翼'}).waitFor();
  // The left cow can stand right under (88,423). Tap the clear strip by
  // the bottom rail so the gesture always means walk, never circle a cow.
  await B.page.touchscreen.tap(318,522);
  await B.page.locator('#musterLine').filter({hasText:'走位'}).waitFor({timeout:6000});
  await A.page.keyboard.press('e');
  await A.page.waitForTimeout(590);await both((_,i)=>snap(i,'Flank'+i));
  await B.click('pen/down');
  for(let i=0;i<18;i++){
   await A.page.waitForFunction(()=>document.querySelector('#penBtns .hot:enabled')?.offsetHeight||
    document.querySelector('#penDone')?.offsetHeight);
   if(await A.cmd('pen/close').count())break;
   await A.click('pen/flank');
   await A.page.waitForTimeout(651);
  }
  await both(({cmd})=>cmd('pen/close').waitFor());
  const pay=await both(({page})=>page.locator('#penSettle').textContent());
  assert.equal(pay[0],pay[1]);assert.match(pay[0],/交差/);
  await both((_,i)=>snap(i,'Safe'+i));
  await B.click('pen/close');
  await both(({cmd})=>cmd('returnGate').waitFor());
  await both(({page})=>page.locator('#trNum1.ok').waitFor({timeout:35000}));
  await both(({click})=>click('returnGate'));
  await A.page.locator('#trNum2.ok').waitFor({timeout:101000});await A.click('stable');
  await both(({page})=>page.locator('.ranch-panel').waitFor());
  console.log('Two handlers, one dog, same receipt:',pay[0]);
  assert.deepEqual(errors,[]);
 }else{
  await both(async({click,page},i)=>{
   await page.locator('.field-screen').waitFor();await click('map');await click('go/house');await click('fit/open');
  });
  await A.page.waitForTimeout(550);
  await both(async({cmd,click},i)=>{
    await click('fitCoat/'+(i?2:3));
    await click('fit/look');await click('fitHat/'+(i?1:2));await click('fitFace/'+(i?7:6));
    await click('fit/save');
    await cmd('fit/save').filter({hasText:'正在穿'}).waitFor();
  });
  await both((u,i)=>snap(i,'Fitting'+i));
  await both(async({click,page,cmd},i)=>{
   await click('fit/back');await click('fit/open');await click('fit/look');
   assert.equal(await cmd('fitHat/'+(i?1:2)).getAttribute('aria-pressed'),'true');
   assert.equal(await cmd('fitFace/'+(i?7:6)).getAttribute('aria-pressed'),'true');
   await click('fit/coat');assert.equal(await cmd('fitCoat/'+(i?2:3)).getAttribute('aria-pressed'),'true');
   await click('fit/back');await click('closePanel');
  });
  await A.page.waitForTimeout(670);await snap(0,'Clothed');
  await B.click('map');await B.click('go/house');await B.click('fit/open');
  await A.page.locator('#crewBar').filter({hasText:'换装'}).waitFor({state:'attached',timeout:5600});
  await B.click('fit/back');await B.click('closePanel');
  await both(async({click},i)=>{
   const steps=i?['go/herd','enterBarn/fillTrough']:['map','go/barn','enterBarn','shedGo/pumpWell'];
   for(const step of steps)await click(step);
  });
  const ready=()=>both(({page})=>page.locator('#shedHold.ready').waitFor({timeout:8100}));
  await ready();const wait=n=>A.page.waitForTimeout(n);
  const hold=async(label,jobs)=>{
   await both(({page})=>page.keyboard.down('Space'));
   try{
    if(jobs)await both(({page},i)=>page.locator('#shedMate'+(1-i)+'[data-job="'+jobs[1-i]+'"]').waitFor({state:'attached',timeout:1900}));
    await wait(211);await Promise.all([snap(0,label),snap(1,label+'Mob')]);
    await wait(1080);
   }finally{await both(({page})=>page.keyboard.up('Space'))}
   await wait(485);console.log(label,await both(u=>u.page.locator('#shedStock').innerText()));
  };
  await hold('Water',['pumpWell','fillTrough']);
  await both(async({page})=>{
   assert.equal(await page.locator('#shedWater').innerText(),'井泵 10/24');
   assert.equal(await page.locator('#shedHerd').innerText(),'牛群饮足');
  });
  await both(({click})=>click('shedWide'));await wait(925);
  await Promise.all([snap(0,'Wide'),snap(1,'WideMob')]);
  await both(({page})=>page.locator('[data-shed=fork0]').click());await ready();await wait(200);
  await hold('Same');
  await both(async({page})=>{assert((await page.locator('#shedTask').innerText()).includes('1 / 4'))});
  await wait(643);
  const pair=await A.page.locator('[data-shed^=fork]').evaluateAll(a=>a.map(b=>b.dataset.shed));
  await both(async({page},i)=>{
   const btn=page.locator('[data-shed="'+pair[i]+'"]');
   if(await btn.isVisible()){await btn.click()}else throw Error('missing pin '+pair[i])
  });
  await ready();await wait(170);await hold('Fork',['fork','fork']);
  await both(async({page})=>{assert((await page.locator('#shedTask').innerText()).includes('3 / 4'))});
  await both(u=>u.click('shedExit'));await both(u=>u.click('closePanel'));
  await A.click('go/start');await A.click('open');await A.click('confirmed');
  await Promise.all([A.page.locator('.counter').waitFor(),B.page.locator('.frying').waitFor()]);
  assert.deepEqual(errors,[]);console.log('shared barn ok');
 }
} catch(e){
 console.log(errors);for(let i=0;i<pages.length;i++){
  console.log((await pages[i].locator('body').innerText()).slice(-480));await snap(i,'Fail'+i);
 }
 throw e
} finally{await Promise.all(browsers.map(b=>b.close()));await server.close()}
