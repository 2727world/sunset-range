// UI tests only. Launch with npm run build:local && npm run test:browser.
import {chromium} from 'playwright';
import {startServer} from '../server/index.js';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';

const software=!!process.env.CI||process.env.GL==='software';
const server=await startServer({port:0,file:':memory:',host:'127.0.0.1',mysql:''});
const errors=[],pages=[];
const flags=['--disable-background-timer-throttling','--disable-renderer-backgrounding','--enable-unsafe-swiftshader'];
if(software)flags.push('--use-angle=swiftshader');
else flags.push('--enable-gpu','--ignore-gpu-blocklist');
const browser=await chromium.launch({channel:'chromium',args:flags}).catch(async e=>{await server.close();throw e});
async function open(touch=false){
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
try{
 const {page,click,slot,cmd}=await open();
 await click('start');await page.locator('.field-screen').waitFor();
 assert(await page.locator('#view').evaluate(c=>!!c.getContext('webgl2')&&c.width>0));
 await click('go/herd');await click('all/feed');await click('all/water');
 assert((await slot()).herd.every(c=>c.fed&&c.water===100));
 await click('closePanel');await click('go/start');await click('open');
 await click('accept');await click('quick/sesame');await click('drop');
 await page.keyboard.press('s');await page.keyboard.press('f');
 const pan=(await slot()).k.pans[0];
 assert.equal(pan.salt,1);assert.equal(pan.face,1);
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
 await click('lift');await click('close');await click('deliver');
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
 await mobile.click('go/start');await mobile.click('open');await mobile.click('confirmed');await mobile.click('accept');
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
 // No shared identities. Open actual WebSockets to the temporary Node judge.
 await b.setViewportSize({width:390,height:844});
 await click('duel');await click('create');
 const code=await page.innerText('.match-code strong');
 await mobile.click('duel');await b.fill('#roomCode',code);await mobile.click('join');
 assert.equal(await b.innerText('.match-code strong'),code);
 await Promise.all([click('ready'),mobile.click('ready')]);
 await Promise.all([page.locator('.counter').waitFor(),b.locator('.counter').waitFor()]);
 await click('drop');await b.locator('#other').filter({hasText:'煎制 1'}).waitFor();
 await mobile.click('end');await mobile.click('confirmed');
 await page.getByRole('heading',{name:'你赢了'}).waitFor();
 assert.equal((await server.db.stats()).duels,1);
 assert.deepEqual(errors,[]);
 console.log('Independent browser contexts, WS cook state and result persistence passed');
}catch(e){
 await mkdir('test-results',{recursive:true});
 for(const [i,page] of pages.entries()){
  console.error('Screen',i,(await page.innerText('body').catch(()=>'' )).slice(0,480));
  await page.screenshot({path:'test-results/failed-'+i+'.png',timeout:5000}).catch(()=>{});
 }
 if(errors.length)console.error(errors);
 throw e;
}finally{
 await browser.close();await server.close();
}
