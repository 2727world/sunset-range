// Exercise the public UI in real browser contexts. Input follows the
// on-screen sound source. No mock clock, fake microphone or app globals.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {startServer} from '../server/index.js';
import {readSave} from '../public/core/save.js';
import {reels} from '../public/voice-index.js';
import {durationOf} from '../public/voice.js';

const directory='test-results/frequency',duet=process.argv.includes('--team');
const server=await startServer({port:0,file:':memory:',mysql:'',host:'127.0.0.1'});
const errors=[],args=['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding'];
if(process.env.CI||process.env.GL==='software')args.push('--use-angle=swiftshader');
else args.push('--enable-gpu','--ignore-gpu-blocklist');
let browser;
async function screen(touch=false){
 const p=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1366,height:768},hasTouch:touch,isMobile:touch});
 p.setDefaultTimeout(90000);
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 p.on('pageerror',e=>errors.push(e.message));
 p.on('response',r=>{
  if(!r.ok()&&r.status()!==304)errors.push([r.url(),r.status()]);
  if(r.url().includes('/voices/')&&!r.headers()['content-type']?.includes('audio/mpeg'))errors.push(r.url());
 });
 await p.addInitScript(touch=>{
  localStorage.setItem('sunset.v1.prefs',JSON.stringify({quality:'low',touch:touch?'on':'off',voice:true,sound:true,motion:true}));
  window.cues=[];
  const node=AudioBufferSourceNode.prototype,play=node.start;
  node.start=function(...args){
   if(args.length===3){
    const buf=this.buffer,pcm=buf.getChannelData(0),start=Math.floor(buf.sampleRate*args[1]),count=Math.floor(buf.sampleRate*args[2]);
    let sq=0;
    for(let i=0;i<count;i++)sq+=pcm[start+i]**2;
    window.cues.push({duration:args[2],power:Math.sqrt(sq/count),state:this.context.state});
   }
   return play.apply(this,args);
  };
 },touch);
 await p.goto(server.url,{waitUntil:'networkidle'});
 const cd=await p.context().newCDPSession(p);
 const cmd=id=>p.locator('[data-c="'+id+'"]:visible').last();
 async function go(...ids){for(const id of ids)await (touch?cmd(id).tap():cmd(id).click())}
 const shot=async n=>{await p.waitForTimeout(230);await p.screenshot({path:directory+'/'+n+'.jpg',quality:90})};
 const save=async()=>readSave(await p.evaluate(()=>localStorage.getItem('sunset.v1.slot')));
 async function follow(id){
  await go('visitSound/'+id,'recordNow');
  await p.locator('.record-ui.recording').waitFor();
  let held=false,shotTaken=false;
  const then=Date.now();
  while(Date.now()-then<55000){
   const point=await p.evaluate(()=>{
    if(!document.querySelector('.record-ui.recording')||document.querySelector('.take-result,.record-ui.error'))return;
    const r=document.querySelector('#waveSource').getBoundingClientRect();
    return {x:Math.max(4,Math.min(innerWidth-4,r.x+r.width/2)),y:r.y+r.height/2};
   });
   if(!point)break;
   if(touch)await cd.send('Input.dispatchTouchEvent',{type:held?'touchMove':'touchStart',touchPoints:[point]});
   else {await p.mouse.move(point.x,point.y);if(!held)await p.mouse.down()}
   held=true;
   if(!shotTaken&&Date.now()-then>2200){shotTaken=true;await shot(id)}
   await p.waitForTimeout(22);
  }
  if(touch)await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  else await p.mouse.up();
  await p.locator('.take-result').waitFor({timeout:12000});
  assert.match(await p.innerText('.take-result'),/录到 [23] 段/);
  assert(await p.evaluate(()=>window.cues.some(c=>c.duration===12&&c.power>.032)));
 }
 return {p,cmd,go,shot,save,follow};
}
async function solo(){
 const {p,go,save,cmd,shot,follow}=await screen();
 await go('settings','audition');
 for(const [n,id] of Object.keys(reels).entries()){
  if(n)await go('audition/'+id);
  const key=reels[id].call?'call':'hello';
  await p.waitForFunction(n=>window.cues.length>n,n);
  const cue=await p.evaluate(()=>window.cues.at(-1));
  assert(Math.abs(cue.duration-durationOf(id,key))<.003&&cue.power>.04&&cue.state==='running',id);
 }
 await go('voice','audition/tom');
 assert.equal(await p.evaluate(()=>window.cues.length),11);
 await go('voice','back','start');await cmd('orders').waitFor();
 await p.locator('#radioNotice [data-c=night]').click();
 await cmd('reserveAir').waitFor();
 await p.keyboard.press('t');
 await cmd('orders').waitFor();
 await p.keyboard.press('r');
 assert.equal(await cmd('reserveAir').isVisible(),false,'right strafe must not open the receiver');
 await p.keyboard.press('t');
 await go('reserveAir','airMap','visitSound/road','recordNow');
 await p.locator('.record-ui.recording').waitFor();
 await p.keyboard.press('Escape');
 assert((await save()).today.mics[0].closed);
 await go('visitSound/sky','recordNow');
 await p.locator('.take-result').waitFor();
 assert.match(await p.innerText('.take-result'),/录到 0 段/);
 assert.equal((await save()).today.samples,undefined);
 await go('back');
 await follow('barn');
 const sample=(await save()).today.recording;
 assert.equal(sample.source,'barn');
 await go('micRadio','airDinner','limit/1','open');
 if(await cmd('confirmed').isVisible())await go('confirmed');
 await go('accept','quick/sesame','airNote/tang','airAdd/pickle','airNote/crisp','airAdd/lettuce','workTab/tools','drop','season/salt');
 async function until(seconds){
  const k=(await save()).k;
  await p.waitForFunction(t=>{
   const v=document.getElementById('waited')?.textContent.split(':').map(Number);
   return v&&v[0]*60+v[1]>=t;
  },k.time-k.pans[0].seconds+seconds);
 }
 await until(8.65);await go('flip');await until(17.7);
 await go('lift','close','deliver');
 await cmd('tapes/sam0').waitFor();
 const s=await save();
 assert.equal(s.tapes.sam0.ambience,'barn');
 assert.equal(s.review.air.extra,sample.clean?8:5);
 await p.waitForFunction(()=>window.cues.some(c=>Math.abs(c.duration-.42-window.cues.at(-1).duration)<.002));
 await shot('first-side');
 await go('tapes/sam0','titleTape');await p.fill('#tapeName','归栏牛铃');await go('writeTape','back','next');
 await p.reload({waitUntil:'networkidle'});await go('start','tapes/sam0');
 assert.match(await p.innerText('.air-player'),/归栏牛铃/);
 assert.match(await p.innerText('.air-player'),/牛铃/);
 await shot('restored');
 console.log('11 cast previews, mute, cancellation, missed take, field recording, actual first order and saved replay passed');
}
async function team(){
 const a=await screen(),b=await screen(true);
 const shot=async n=>Promise.all([a,b].map(u=>u.shot(n+(u===a?'-host':'-guest'))));
 await a.go('coop','create');
 const code=await a.p.innerText('.match-code strong');
 await b.go('coop');await b.p.fill('#roomCode',code);await b.go('join');
 assert.equal(await b.p.innerText('.match-code strong'),code);
 await Promise.all([a.go('ready'),b.go('ready')]);
 await Promise.all([a,b].map(async u=>{
  await u.p.locator('.field-screen').waitFor();
  await u.go('night','airMap');
 }));
 await Promise.all([a.follow('sky'),b.follow('porch')]);
 await Promise.all([a.go('back'),b.go('back')]);
 for(const u of [a,b]){
  await u.p.locator('.site-option.porch').filter({hasText:/录到/}).waitFor();
  await u.p.locator('.site-option.sky').filter({hasText:/录到/}).waitFor();
 }
 assert.equal(await b.p.locator('[data-c^="useSound/"]').count(),0);
 const id=await a.cmd('useSound/porch').isVisible()?'porch':'sky';
 await a.go('useSound/'+id);
 await b.p.locator('.site-option.'+id+'.selected').waitFor();
 await b.shot('crew-mix');
 console.log('Both partners received both clips and the host selection');
 await a.go('micRadio','reserveAir');
 await a.cmd('airDinner').waitFor();
 await b.go('micRadio');
 await b.p.locator('.air-directions').filter({hasText:'首桌已留给山姆'}).waitFor();
 console.log('Booking visible on the partner display');
 await a.go('airDinner','limit/1');
 await a.p.locator('[data-c="limit/1"].selected').waitFor();
 await a.go('open');
 if(await a.cmd('confirmed').isVisible())await a.go('confirmed');
 console.log('Host opened the kitchen');
 try{
  // Slot 1 starts at the grill, slot 2 at the fryer with the same ticket.
  await Promise.all([a.p.locator('.counter').waitFor({timeout:24000}),b.p.locator('.frying').waitFor({timeout:24000})]);
  assert.match(await a.p.innerText('.counter'),/酸香/);
  assert.match(await b.p.innerText('.frying'),/薯条/);
  await Promise.all([a,b].map(u=>u.p.waitForFunction(duration=>window.cues.some(c=>Math.abs(c.duration-duration)<.002),durationOf('sam','request'))));
 }catch(e){
  await shot('issue');
  for(const u of [a,b])console.log((await u.p.locator('body').innerText()).slice(-350));
  throw e;
 }
 await b.shot('crew-order');
 const overlap=await b.p.evaluate(()=>{
  const text=document.querySelector('#radioNotice')?.getBoundingClientRect();
  const controls=document.querySelector('.bay-controls').getBoundingClientRect();
  return !text||text.bottom>controls.top;
 });
 assert.equal(overlap,false,'caption should stay above the fryer controls');
 console.log('Simultaneous WebSocket recordings, host mix, synced booking and opening service passed');
}
try{
 await mkdir(directory,{recursive:true});
 browser=await chromium.launch({channel:'chromium',args});
 if(duet)await team();else await solo();
 assert.deepEqual(errors,[]);
}finally{
 if(errors.length)console.warn(errors.slice(0,4));
 await browser?.close();await server.close();
}
