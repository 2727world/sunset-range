// UI tests only. Launch with npm run build:local && npm run test:browser.
import {chromium} from 'playwright';
import {startServer} from '../server/index.js';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {makeBatch} from './bench-gestures.js';

// The default run reuses two developed solo farms to check isolation.
// CI can split the slower software WebGL passes across independent runners.
const suite=process.argv[2]||'all';
assert(['all','--solo','--team'].includes(suite),'Choose --solo, --team, or omit the flag to exercise both');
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
 const slot=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('sunset.v1.slot')));
 return {page,cmd,click,slot};
}
async function solo(){
 const desktop=await open(),{page,click,slot,cmd}=desktop;
 await click('start');await page.locator('.field-screen').waitFor();
 assert(await page.locator('#view').evaluate(c=>!!c.getContext('webgl2')&&c.width>0));
 await click('go/herd');await click('nursery');
 assert.match(await page.locator('.expect').innerText(),/第 3 天产犊/);
 await click('animal/103');assert.ok(await cmd('tend/mate').isDisabled());
 await click('animal/101');await click('manual/breed');
 await page.locator('.prose').filter({hasText:'第一瓶奶'}).waitFor();
 await click('back');await click('heifers');await click('buy/hereford');await click('back');
 assert.equal((await slot()).herd.length,4);
 await click('closePanel');await click('map');
 for(const [id,label] of [['gas','车库'],['road','集市']]){
  const pin=page.locator('.mapchart [data-c="go/'+id+'"]');
  assert.equal((await pin.innerText()).trim(),label);
  assert((await cmd('go/'+id).innerText()).includes(label));
 }
 await click('go/gas');await click('startHaul/east');
 await click('interact');await page.locator('#cargo').filter({hasText:'8/8'}).waitFor();
 await page.keyboard.press('h');await page.locator('.prose').filter({hasText:'两站签收'}).waitFor();
 await click('back');await click('quitTrip');await click('confirmed');
 assert.equal((await slot()).money,540);assert.equal((await slot()).today.route,null);
 await click('stockBook');
 assert.equal(await page.locator('#stockMass').innerText(),'15,600 g');
 assert.match(await page.locator('.beef-counts').innerText(),/13 块/);
 await page.selectOption('#stockStyle','smash');
 assert.match(await page.locator('.beef-counts').innerText(),/21 块/);
 await click('origin/F07');await click('prepStock/F07');await click('prepQty/4');
 assert.equal(await page.locator('#gramsSlider').inputValue(),'360');
 await click('closePanel');await page.keyboard.press('u');
 await click('go/herd');await click('turnout');
 await page.locator('.trail-screen').waitFor();
 await page.keyboard.press('e');await cmd('way/east').waitFor();
 await page.keyboard.press('2');await page.keyboard.press('Space');
 await page.locator('#trNum0.ok').waitFor({timeout:software?175000:52000});
 await click('pause');await click('main');await click('start');
 await page.locator('.trail-screen').waitFor();assert((await slot()).outing.herd.every(v=>v.ate));
 await page.keyboard.press('3');
 await page.locator('#trNum1.ok').waitFor({timeout:software?175000:52000});
 await page.keyboard.press('4');await page.locator('#trNum2.ok').waitFor({timeout:software?175000:52000});
 await click('stable');assert((await slot()).today.pasture.full);
 await click('feedDesk');
 assert((await slot()).herd.every(c=>c.checked&&c.grazed));
 assert((await slot()).herd.every(c=>c.fed&&c.water===100));
 await click('closePanel');await click('go/start');await click('inbox');await click('readLetter/jo');
 await page.fill('#mail-title',' ');assert(await cmd('sendMail').isDisabled());
 await page.fill('#mail-title','晚风牧场堡');await click('sendMail');
 assert.equal((await slot()).today.letter.title,'晚风牧场堡');
 await click('open');await click('accept');await click('quick/sesame');
 assert.match(await cmd('selectOrder').innerText(),/还能煎 8 块/);
 const savedBuns=(await slot()).stock.sesame;await click('quick/sesame');
 assert.equal((await slot()).stock.sesame,savedBuns);
 await click('auditSlip');await page.locator('.pass-check').waitFor();
 assert.match(await page.locator('.pass-check').innerText(),/经典手拍/);await click('dismissCheck');
 await click('category/veg');await cmd('item/pickle').waitFor();await click('shelf');
 await click('drop');assert.match(await cmd('selectOrder').innerText(),/1,060 g · 还能煎 7 块/);
 const before=(await slot()).stock.american;
 await click('quick/american');await click('quick/american');
 assert.match(await cmd('quick/american').innerText(),/煎台 1/);
 assert.equal((await slot()).stock.american,before-1);
 await page.keyboard.press('s');await page.keyboard.press('f');
 const pan=(await slot()).k.pans[0];
 assert.match(await cmd('season/salt').innerText(),/海盐\s*1/);
 assert.match(await cmd('selectOrder').innerText(),/煎台 1/);
 assert.equal(pan.cheese,'american');assert.equal(pan.salt,1);assert.equal(pan.face,1);
 assert(await page.locator('#probeDisplay').isHidden());
 await click('probe');await page.locator('#probeDisplay').waitFor();
 await page.keyboard.press('Shift+3');
 assert.equal((await slot()).k.probe.index,2);
 await page.keyboard.press('Shift+1');
 await click('pause');await click('main');
 await page.reload({waitUntil:'networkidle'});
 assert.match(await cmd('start').innerText(),/继续经营/);
 await click('start');await cmd('lift').waitFor();
 assert.equal((await slot()).k.pans[0].salt,1);
 assert.equal((await slot()).k.pans[0].cheese,'american');
 await click('inspect');await click('lift');
 assert.match(await cmd('quick/american').innerText(),/装盘 1 \/ 1/);
 await click('undo');assert.match(await cmd('quick/american').innerText(),/煎台 1/);
 await click('lift');assert.equal((await slot()).stock.american,before-1);
 await click('close');await click('deliver');
 await page.locator('.grade').waitFor();
 assert.equal((await slot()).today.scores.length,1);
 const receipt=await slot();
 await click('slice');await page.locator('.cut-spec').waitFor();
 await page.mouse.move(650,375);await page.mouse.down();
 await page.mouse.move(530,415,{steps:4});await page.mouse.up();
 await click('closeSlice');await page.locator('.grade').waitFor();
 assert.deepEqual(await slot(),receipt,'Viewing the section must never sell the same dish again');
 await click('next');await click('pause');await click('main');
 console.log('Desktop WebGL, care, cooking, explicit probe, reload and serving passed');
 const mobile=await open(true);
 const b=mobile.page;
 await mobile.click('start');await b.locator('.field-screen').waitFor();
 await mobile.click('go/prep');await mobile.click('portion/1120');
 await mobile.click('trim');
 await makeBatch(b,true,mobile.slot);
 for(const [i,op] of ['weigh','form','pack'].entries()){
  await b.locator('.prep-surface[data-step="'+(i+2)+'"]').waitFor();
  if(op==='weigh')await mobile.click('qty/8');
  await mobile.click(op);
 }
 assert.equal((await mobile.slot()).lots.at(-1).form.g,140);
 await mobile.click('convoy/8');assert.equal((await mobile.slot()).today.group.n,8);
 await mobile.click('convoy/0');await mobile.click('feature/G11');
 await mobile.click('open');await mobile.click('confirmed');await mobile.click('accept');
 await mobile.click('quick/sesame');await mobile.click('selectOrder');await mobile.click('drop');
 // Dispatch touch at the actual WebGL viewport. Do not press HUD buttons.
 const cd=await b.context().newCDPSession(b);
 const rect=await b.locator('#view').boundingBox();
 const pointer=(type,u,v)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:u===undefined?[]:[
  {x:rect.x+u*rect.width,y:rect.y+v*rect.height,id:1}
 ]});
 const swipe=async(x,y,u,v)=>{
  await pointer('touchStart',x,y);
  if(u===undefined)await b.waitForTimeout(650);
  else for(let i=1;i<=6;i++)await pointer('touchMove',x+(u-x)*i/6,y+(v-y)*i/6);
  await pointer('touchEnd');
 };
 await b.waitForFunction(()=>document.querySelector('[data-pad="4"]')?.style.left);
 await swipe(.23,.35);assert((await mobile.slot()).k.pans[0].pressed);
 await swipe(.23,.35,.23,.16);assert.equal((await mobile.slot()).k.pans[0].face,1);
 await swipe(.23,.35,.76,.35);assert((await mobile.slot()).k.pans[2].grill);
 await swipe(.76,.35,.50,.68);assert.equal((await mobile.slot()).k.stack.at(-1).type,'meat');
 await mobile.click('close');
 await b.waitForFunction(()=>JSON.parse(localStorage.getItem('sunset.v1.slot')).k.stack.at(-1).type==='top',{},{timeout:4000});
 assert.equal((await mobile.slot()).k.stack.at(-1).type,'top');
 await b.setViewportSize({width:844,height:390});
 await mobile.cmd('deliver').waitFor();
 assert(await b.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await mobile.click('pause');await mobile.click('main');
 console.log('Touch, narrow screen and landscape passed');
 return [desktop,mobile];
}
async function startSolo(touch){
 const user=await open(touch);
 const {page,click,slot}=user;
 await click('start');await page.locator('.field-screen').waitFor();
 await click('go/herd');
 assert.equal(await page.locator('[data-c^="all/"]').count(),0);
 await click('animal/'+(touch?102:101));await click('handFeed');
 for(let i=0;i<3;i++){
  await page.keyboard.down('Space');
  try{await page.waitForFunction(k=>document.getElementById('mouth'+k)?.style.transform==='scaleX(1)',i)}
  finally{await page.keyboard.up('Space')}
 }
 await click('endFeed');await click('closePanel');await click('pause');await click('main');
 await page.locator('.front').waitFor();
 assert((await slot()).herd[touch?1:0].checked);
 return user;
}
async function team(desktop,mobile){
 const {page,click,slot,cmd}=desktop,b=mobile.page;
 const cd=await b.context().newCDPSession(b);
 // No shared identities. Open actual WebSockets to the temporary Node judge.
 await b.setViewportSize({width:390,height:844});
 const single=await slot(),personal=await mobile.slot();
 assert(single&&personal);assert.notDeepEqual(single,personal);
 console.log('Two separate personal saves ready, starting WebSocket shift');
 await click('coop');await click('create');
 const code=await page.innerText('.match-code strong');
 await mobile.click('coop');await b.fill('#roomCode',code);await mobile.click('join');
 assert.equal(await b.innerText('.match-code strong'),code);
 await mobile.click('role/drink');await mobile.cmd('role/drink').and(b.locator('.on')).waitFor();
 await Promise.all([click('ready'),mobile.click('ready')]);
 await Promise.all([page.locator('.field-screen').waitFor(),b.locator('.field-screen').waitFor()]);
 await mobile.click('go/herd');await mobile.click('enterBarn/fillTrough');
 await page.locator('.goal').filter({hasText:'放牧'}).waitFor();
 await click('go/herd');await b.locator('#shedTask').waitFor();
 console.log('Guest entered the barn, walking to the trough');
 await b.locator('#shedHold.ready').waitFor();
 const valve=await b.locator('#shedHold').boundingBox();
 await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:valve.x+12,y:valve.y+12}]});
 try{await page.locator('.h-step').filter({hasText:'饮足 4/4'}).waitFor()}
 finally{await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
 console.log('Valve opened by touch, both players see watered cattle');
 await click('closePanel');await click('go/start');await click('open');await click('confirmed');
 await Promise.all([page.locator('.counter').waitFor(),b.locator('.pouring').waitFor()]);
 await click('drop');await b.locator('#grillNow').filter({hasText:'1 号'}).waitFor();
 await click('bay/fry');
 await page.keyboard.press('h');await page.locator('.prose').filter({hasText:'炸炉'}).waitFor();
 await page.keyboard.press('Escape');await page.keyboard.press('g');await cmd('earlyEnd').waitFor();
 await page.keyboard.press('Escape');await click('loadFry');await click('lower');
 await b.locator('#grillNow').filter({hasText:'炸篮在锅中'}).waitFor();
 await mobile.click('guide');await b.locator('.prose').filter({hasText:'慢速补杯'}).waitFor();
 await mobile.click('back');await mobile.click('loadCup');await mobile.click('ice/2');
 await mobile.cmd('ice/2').and(b.locator('.selected')).waitFor();
 const lever=await mobile.cmd('pourHandle').boundingBox();
 assert(lever,'The drink handle must be visible after adding ice');
 await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:lever.x+20,y:lever.y+10,id:1}]});
 await b.locator('#glassStatus').filter({hasText:'正在出饮'}).waitFor();
 await click('shake');await b.waitForTimeout(870);
 await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await mobile.click('cap');await page.locator('.bay-ready').filter({hasText:'可乐'}).waitFor();
 await click('raise');await click('sprinkle');await click('takeSide');
 await b.locator('.bay-ready').filter({hasText:'薯条'}).waitFor();
 await click('team');await click('earlyEnd');await click('confirmed');
 await Promise.all([page.locator('.crew-report').waitFor(),b.locator('.crew-report').waitFor()]);
 assert.equal((await server.db.stats()).teamDays,1);
 await click('morning');await b.locator('.clockbox').filter({hasText:'第 2 天'}).waitFor();
 await mobile.click('team');await mobile.click('quitRoom');await mobile.click('confirmed');
 await page.locator('#crewLabel').filter({hasText:'1 人'}).waitFor();
 await click('team');await click('quitRoom');await click('confirmed');
 await b.locator('.front').waitFor();
 assert.deepEqual(await slot(),single);assert.deepEqual(await mobile.slot(),personal);
 console.log('WS teamwork, touch pouring during frying, receipt persistence and solo isolation passed');
}
try{
 const players=suite==='--team'?[await startSolo(false),await startSolo(true)]:await solo();
 if(suite!=='--solo')await team(...players);
 assert.deepEqual(errors,[]);
}catch(e){
 await mkdir('test-results',{recursive:true});
 for(const [i,page] of pages.entries()){
  console.error('Screen',i,(await page.innerText('body').catch(()=>'' )).slice(0,480));
  await page.screenshot({path:'test-results/failed-'+i+'.png',timeout:5000}).catch(()=>{});
 }
 if(errors.length)console.error(errors);
 throw e;
}finally{
 await Promise.all(browsers.map(b=>b.close()));await server.close();
}
