import {workPatch} from './garden-input.js';
// Optional end-to-end demonstration with four real Chromium contexts.
// No seeded food or injected room state. Use hardware WebGL for this test.
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {startServer} from '../server/index.js';
import {iceNames,hotSides,isDrink,iceVolume} from '../public/core/sides.js';
import {styles,pantry} from '../public/core/catalog.js';
import assert from 'node:assert/strict';
async function shift(pages){
 const [host,fryer,drinks,assembler]=pages;
 const cmd=(i,key)=>pages[i].locator('[data-c="'+key+'"]:visible').last();
 const t=ms=>new Promise(ok=>setTimeout(ok,ms));
 const wait=(i,s)=>pages[i].locator(s).first().waitFor({timeout:56000});
 const all=fn=>Promise.all(pages.map((p,i)=>fn(i,p)));
 const allWait=s=>all(i=>wait(i,s));
 const click=async(i,key,ms=145)=>{
  await cmd(i,key).click({timeout:10000});
  if(ms>0)await t(ms);
 };
 const cl=(key,ms)=>click(0,key,ms);
 const snap=async(i,key)=>{
  await pages[i].waitForTimeout(320);
  await pages[i].screenshot({path:'test-results/crew/'+key+'.jpg',quality:91});
 };
 const log=async i=>console.log(i,(await pages[i].locator('body').innerText()).slice(0,590));
 const alone=await all((i,p)=>p.evaluate(()=>localStorage.getItem('sunset.v1.slot')));
 try{
  await all(async(i,p)=>{await click(i,'coop');await p.fill('#playerName',['夕阳','小麦','小溪','青松'][i])});
  await snap(0,'Lobby');await cl('create');const code=await host.locator('.match-code strong').innerText({timeout:60000});
  for(let i=1;i<4;i++){
   await pages[i].fill('#roomCode',code);await click(i,'join');
   assert.equal(await pages[i].locator('.match-code strong').innerText({timeout:55000}),code);
   await host.locator('.staff .seat:not(.free)').nth(i).waitFor();
  }
  await allWait('.staff .seat:nth-child(4):not(.free)');await snap(0,'Room');console.log('4 separate sessions in this room');
  await all(i=>click(i,'ready'));await allWait('.field-screen');
  await t(1100);await snap(0,'Ranch');await cl('team');await cl('call/0');await click(1,'go/herd');
  await click(2,'go/herd');
  await Promise.all([click(1,'handFeed'),click(2,'handFeed')]);
  for(const [n,i] of [1,2,1].entries()){
   const key=pages[i].keyboard;
   await key.down('Space');
   try{
    await Promise.all([1,2].map(j=>pages[j].waitForFunction(k=>document.getElementById('mouth'+k)?.style.transform==='scaleX(1)',n)));
   }finally{await key.up('Space')}
  }
  await Promise.all([1,2].map(i=>wait(i,'.feeding.meal-done .feed-dock [data-c="endFeed"]')));
  await snap(2,'FedTogether');
  await Promise.all([click(1,'endFeed'),click(2,'endFeed')]);
  console.log('two players alternated three bites of one ration');
  await host.locator('.goal').filter({hasText:'放牧'}).waitFor();
  await click(1,'turnout');await allWait('.trail-screen');await t(550);await cl('unlatch');await allWait('#trailControl');
  await click(3,'roundUp');await allWait('[data-c=splitHerd]');await click(0,'splitHerd');
  await allWait('[data-c=roundUp]');
  const way=(i,key)=>pages[i].locator('.trail-dock [data-c="way/'+key+'"]').click({timeout:9400});
  await all(i=>way(i,i%2?'west':'east'));await t(2800);await snap(0,'Grazing');
  await allWait('#trNum0.ok');await snap(0,'Pasture');
  await all(i=>way(i,'spring'));await allWait('#trNum1.ok');await snap(2,'Spring');
  await all(i=>way(i,'gate'));await allWait('#trNum2.ok');
  await cl('stable');await allWait('.ranch-panel');await snap(0,'Stabled');console.log('all animals returned');
  // Leave two players watching the ledger while the others share a harvest.
  await all(i=>click(i,'closePanel'));await all(i=>click(i,'go/farm'));
  await Promise.all([cl('go/tractor'),click(1,'go/garden')]);
  await cl('blade');await host.keyboard.down('w');
  try{
   for(const key of ['crop/store','sow/lettuce','gardenWater'])await workPatch(pages[1],key);
   await cmd(0,'bale/keep').waitFor({timeout:28000});
  }finally{await host.keyboard.up('w')}
  await cl('bale/keep');await snap(0,'Harvest');
  await Promise.all([cl('go/farm'),click(1,'go/farm')]);
  await all((i,p)=>p.locator('.garden-stock').filter({hasText:'番茄 7'}).waitFor());
  await all((i,p)=>p.locator('.ranch-panel .numbers').filter({hasText:/[4-6] \/ 60/}).first().waitFor());
  console.log('separate drivers and gardeners agree on stored hay and tomatoes');
  // Every seat sees one shared workbench. Rotate the job between stations.
  await all(i=>click(i,'closePanel'));await all(i=>click(i,'go/prep'));
  await allWait('.prep-surface[data-step="0"]');await click(1,'portion/1120');await click(1,'trim');
  for(let j=0;j<4;j++){
   await allWait('[data-c="knife"]');await click(j,'knife');
   if(j<3)await allWait('.batch-meter i.filled:nth-child('+(j+1)+')');
  }
  await allWait('.prep-surface[data-step="1"]');await click(2,'mill');
  for(let j=0;j<8;j++){
   if(j===4){await allWait('[data-c="loadHopper"]');await click(1,'loadHopper')}
   await allWait('[data-c="crank"]');await click((2+j)%4,'crank');
   if(j<7)await allWait('.batch-meter i.filled:nth-child('+(j+1)+')');
  }
  await allWait('.prep-surface[data-step="2"]');await click(3,'qty/8');await click(3,'weigh');
  await allWait('.prep-surface[data-step="3"]');await click(0,'form');
  await allWait('.prep-surface[data-step="4"]');await snap(0,'SharedTray');await click(1,'pack');
  await allWait('[data-c="convoy/8"]');
  await click(0,'feature/G11');await click(0,'limit/3');
  await all((i,p)=>p.locator('.lot').filter({hasText:'经典手拍 × 8'}).first().waitFor());
  console.log('All stations agree on eight hand-formed patties and a short shift');
  await cl('open');
  const scores=[];
  for(let order=0;order<3;order++){
   await allWait('#lineView');await t(1100);
   await wait(0,'.counter');await wait(1,'.frying');await wait(2,'.pouring');await wait(3,'.counter');
   const menu=await host.locator('.request').evaluateAll(xs=>xs.map(x=>x.dataset.c.slice(6)));
   const group=k=>menu.filter(x=>Object.hasOwn(pantry[k],x));
   const bun=group('bun')[0],cheese=group('cheese')[0],hot=menu.find(x=>hotSides.includes(x)),cold=menu.find(isDrink);
   const style=await host.locator('#style').inputValue();
   const count=(await host.locator('.meat-order').innerText()).includes('× 2')?2:1;
   const sideNote=await cmd(0,'quick/'+hot).innerText(),glassNote=await cmd(0,'quick/'+cold).innerText();
   const ice=iceNames.findIndex(s=>glassNote.includes(s)),large=glassNote.includes('大杯');
   assert(ice>=0);const salt=sideNote.includes('无盐')?0:sideNote.includes('海盐')?2:1;
   const n=order+1;console.log('Table',n,style,count,menu,sideNote,glassNote);
   await snap(0,'Ticket'+n);
   async function patty(){
    const span=style==='smash'?6.9:9.2;
    const slots=Array.from({length:count},(_,i)=>i),start=[];
    function until(i,times){return t(Math.max(0,start[i]+times*span*1000-Date.now()))}
    for(const i of slots){
     if(count>1)await cl('slot/'+i);
     await cl('drop',0);await cmd(0,'flip').waitFor();start[i]=Date.now();await cl('season/salt',250);
     if(styles[style].press)await cl('press');
    }
    await t(1950);await snap(0,'Grill'+n);
    for(const i of slots){
     if(count>1)await cl('slot/'+i);
     await until(i,1);await cl('flip',340);
     if(cheese)await cl('quick/'+cheese,315);
    }
    for(const i of slots){
     if(count>1)await cl('slot/'+i);
     await until(i,2);await cl('lift',350);
    }
   }
   async function fry(){
    const desired=hot==='corn'?16:hot==='rings'?11:13;
    const duration=desired*(sideNote.includes('酥脆')?1.17:1);
    await click(1,'loadFry');await click(1,'lower');
    await fryer.locator('[data-c="raise"]:enabled').waitFor();
    const begin=Date.now(),until=a=>t(Math.max(0,begin+duration*1000*a-Date.now()));
    await until(.42);await click(1,'shake');await snap(1,'Frying'+n);await until(1);
    await click(1,'raise');await fryer.locator('[data-c="sprinkle"]:enabled').waitFor();await click(1,'shake',400);
    for(let j=0;j<salt;j++)await click(1,'sprinkle',335);
    await snap(1,'Crisp'+n);await click(1,'takeSide');
    await assembler.locator('[data-c="quick/'+hot+'"].checked').waitFor({timeout:6500});
   }
   async function drink(){
    await click(2,'size/'+(large?'large':'regular'));await click(2,'loadCup',240);
    await click(2,'ice/'+ice,370);await drinks.locator('[data-c="ice/'+ice+'"].selected').waitFor();
    const target=(.848-iceVolume({size:large?'large':'regular',ice}))/(large?.21:.272);
    const hold=async(key,ms,picture)=>{
     const b=await cmd(2,key).boundingBox();assert(b);
     await pages[2].mouse.move(b.x+b.width*.5,b.y+b.height*.5);await pages[2].mouse.down();
     const stamp=Date.now();
     try{
      if(picture){await t(ms*.47);await snap(2,'Drink'+n)}
      await t(Math.max(0,stamp+ms-Date.now()));
     }finally{await pages[2].mouse.up()}
    };
    await hold('pourHandle',target*1000,true);
    await drinks.locator('[data-c="cap"]:enabled').waitFor({timeout:4900});await t(670);
    await hold('topUp',570,false);await t(380);await click(2,'cap');
    await assembler.locator('[data-c="quick/'+cold+'"].checked').waitFor({timeout:7500});
   }
   const prep=async id=>{
    await click(3,'quick/'+id,80);
    await assembler.locator('[data-c="quick/'+id+'"].checked').waitFor({timeout:6400});
   };
   await Promise.all([prep(bun),patty(),drink(),fry()]);
   for(const id of [...group('veg'),...group('sauce')])await prep(id);
   await click(3,'close',420);await snap(0,'Finished'+n);await click(3,'deliver');
   await allWait('.grade');await snap(0,'Review'+n);await snap(2,'PhoneReview'+n);
   const allScores=await all((i,p)=>p.innerText('.grade'));
   assert(allScores.every(score=>score===allScores[0]));
   console.log('review',n,(await host.locator('body').innerText()).slice(0,365));
   scores.push(allScores[0]);await cl('next',310);
  }
  await allWait('.crew-report');await snap(0,'Report');await snap(2,'PhoneReport');
  const report=await host.innerText('.crew-report');console.log(report);assert.match(report,/3 \/ 3 桌/);
  assert(scores.every(item=>parseInt(item,10)>0));
  await cl('morning');await allWait('.field-screen');
  await all((i,p)=>p.locator('.clockbox').filter({hasText:'第 2 天'}).waitFor());
  await snap(0,'Day2');await click(1,'team');await click(1,'quitRoom');await click(1,'confirmed');await wait(1,'.front');
  await host.locator('#crewLabel').filter({hasText:'3 人'}).waitFor({timeout:16800});
  await cl('team');await cl('quitRoom');await cl('confirmed');await allWait('.front');
  assert.deepEqual(await all((i,p)=>p.evaluate(()=>localStorage.getItem('sunset.v1.slot'))),alone);
  console.log('Completed full service, score agreement, day 2, voluntary leave, closure, solo isolation',scores);
 }catch(e){
   await all(async i=>{await log(i).catch(()=>{});await snap(i,'Error'+i).catch(()=>{})});throw e;
 }
}

await mkdir('test-results/crew',{recursive:true});
const args=['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding'];
if(process.platform==='win32')args.push('--use-angle=d3d11');
const server=await startServer({port:0,file:':memory:',mysql:''});
const browser=await chromium.launch({channel:'chromium',args}).catch(async e=>{await server.close();throw e});
const errors=[];
try{
 const clients=await Promise.all([0,1,2,3].map(async i=>{
  const p=await browser.newPage({viewport:i===2?{width:390,height:844}:i===0?{width:1490,height:852}:{width:1168,height:692},hasTouch:i===2,isMobile:i===2});
  p.setDefaultTimeout(20000);
  p.on('pageerror',e=>{console.log('error',i,e.stack);errors.push(e.message)});p.on('console',m=>{if(m.type()==='error'){console.log(i,m.text().slice(0,310));errors.push(m.text().slice(0,150))}});
  await p.addInitScript(quality=>localStorage.setItem('sunset.v1.prefs',JSON.stringify({quality,sound:false})),i===0?'high':'low');
  await p.goto(server.url,{waitUntil:'networkidle'});
  return p;
 }));
 await shift(clients);
 assert.deepEqual(errors,[]);
 const stats=await server.db.stats();
 assert.equal(stats.teamDays,1);assert.equal(stats.saves,0);
 console.log(stats);
}finally{await browser.close();await server.close()}
