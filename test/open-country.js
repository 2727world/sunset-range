// A local browser, the production build and a private in-memory save. The
// only fixture is the start of a day. The horse, dog and truck move in game.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {startServer} from '../server/index.js';
import {createSave,action} from '../public/core/life.js';
import {readSave} from '../public/core/save.js';
import {highland} from '../public/core/country.js';
import {manifold,pressure} from '../public/core/irrigation.js';
import {atEnd,returning} from '../public/core/freight.js';

const directory='test-results/open-country';
await mkdir(directory,{recursive:true});
const server=await startServer({port:0,file:':memory:',mysql:'',host:'127.0.0.1'});
const args=['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding'];
if(process.env.CI||process.env.GL==='software')args.push('--use-angle=swiftshader');
else args.push('--enable-gpu','--ignore-gpu-blocklist');
const errors=[];
let browser;
async function game(s,run,phone=false){
 const p=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1440,height:810},hasTouch:phone,isMobile:phone});
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-720))});
 p.setDefaultTimeout(49000);
 const cmd=id=>p.locator('[data-c="'+id+'"]:visible').last();
 const press=key=>p.keyboard.press(key);
 const slot=async()=>readSave(await p.evaluate(()=>localStorage.getItem('sunset.v1.slot')));
 const tap=async(...ids)=>{for(const id of ids)await (phone?cmd(id).tap():cmd(id).click())};
 const shot=async id=>{await p.waitForTimeout(180);await p.screenshot({path:directory+'/'+id+'.jpg',quality:92})};
 const resume=async()=>{
  await p.goto(server.url,{waitUntil:'networkidle'});await tap('start');
  await p.locator('.field-screen,.trail-screen,.riding,.fly-camp,.counter,.doorstep').first().waitFor();
 };
 try{
  await p.goto(server.url+'/licenses.txt');
  await p.evaluate(([save,quality])=>{
   localStorage.setItem('sunset.v1.slot',JSON.stringify(save));
   localStorage.setItem('sunset.v1.prefs',JSON.stringify({quality,sound:false}));
  },[s,phone?'medium':'high']);
  await resume();
  await run({p,cmd,press,tap,slot,shot,resume});
  assert.deepEqual(errors,[]);
 }catch(e){
  console.error(errors,(await p.locator('body').innerText()).slice(-880));
  await shot('failure').catch(()=>{});throw e;
 }finally{await p.close()}
}
async function trail({p,cmd,tap,slot,shot}){
 await tap('map','go/herd','turnout','atlas','parcel/summit');await shot('summit');
 await tap('parcel/willow','routeTo/willow','hurry','searchCalf');
 const track=p.locator('#tripBar [data-c=trailTarget]:visible');
 const spot=await track.boundingBox();
 const touch=await p.context().newCDPSession(p);
 await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:spot.x+spot.width/2,y:spot.y+spot.height/2}]});
 await cmd('soothe').waitFor();await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await p.waitForTimeout(510);
 assert.match(await cmd('soothe').innerText(),/0\/2/);
 await tap('soothe');await p.locator('#tripBar [data-c=soothe]:enabled').filter({hasText:'1/2'}).waitFor();
 await tap('soothe','showDam','reunite');
 assert.equal((await slot()).today.reunited,'willow');await shot('family');
 await tap('rideMill/willow','pumpBox/willow');
 for(let i=0;i<9;i++){
  for(let j=0;j<3;j++){
   const m=manifold(await slot(),highland('willow'));
   if(pressure(m).ready||m.solution[i]===m.pipes[i])break;
   await tap('pipe/'+i);
  }
 }
 await shot('pump');await tap('openPump','returnGate','hurry','stable');
 await p.locator('.ranch-panel').waitFor();
 const home=await slot();
 assert(home.today.grazing.done&&home.today.pasture.full);
 assert.equal(home.feedStock,38);assert.equal(home.money,598);
 assert.equal(home.today.pasture.cropped[0],21.9);
 await tap('closePanel','map','go/town','doorstep/jo');await shot('visit');
 await tap('supper/jo');assert.equal((await slot()).today.invited,'jo');
 console.log('Touch: choose a meadow, find and reunite a calf, irrigate, return, accept payment and invite the neighbour');
}
async function ride({p,cmd,press,tap,slot,shot,resume}){
 await tap('map','go/herd','turnout','saddle');
 await p.waitForTimeout(2600);
 await tap('atlas','parcel/willow','guardTo/willow');
 await cmd('stock/jog').waitFor();await press('w');
 const alert=p.locator('.ride-call.alarm');
 await alert.waitFor();
 const text=await p.locator('#driveTask').innerText();
 assert.match(text,/啃草/);
 await shot('drift');await press(text.includes('右')?'d':'a');
 await alert.waitFor({state:'hidden'});await press('q');
 await resume();await alert.waitFor();
 assert.match(await p.locator('#driveTask').innerText(),/飞鸟/);
 await shot('covey');await press('s');
 await alert.waitFor({state:'hidden'});await press('w');
 await cmd('stock/finish').waitFor();await shot('arrive');await press('e');
 await p.locator('.trail-screen').waitFor();
 const s=await slot();assert.equal(s.today.drive.helped,2);assert.equal(s.money,557);
 assert.equal(s.trailBook.willow.stars,true);
 await cmd('campAt/willow').waitFor();
 assert((await slot()).outing.herd.every(v=>v.ate&&v.drank),'all cattle saved when the camp becomes available');
 await tap('atlas','parcel/willow','porch/willow','hurry');
 await cmd('postNote/willow').waitFor();await p.waitForTimeout(1809);
 await shot('porch');await press('e');
 await cmd('postNote/willow').waitFor({state:'hidden'});
 assert.equal((await slot()).today.porch,'willow');
 await tap('returnGate','hurry','stable','closePanel','map','go/start','inbox');
 assert.equal(await p.locator('.envelope').count(),2,'the normal Jo letter upgrades in place');
 assert.match(await p.locator('.wish-paper').innerText(),/白杨湾便签/);
 await tap('sendMail');await cmd('open').waitFor();assert.equal((await slot()).today.letter.id,'jo');
 console.log('Ride: flank, reload, calm birds, settle, 4 fed and watered, visit the field vet, reserve her table');
}
async function night({p,cmd,press,tap,slot,shot,resume}){
 await tap('map','go/herd','turnout','saddle');
 await p.waitForTimeout(2800);
 await tap('routeTo/willow','hurry');
 await tap('campAt/willow');
 for(let j=0;j<6;j++){
  await p.locator('#foldCmd [data-c^="stake/"]').waitFor();
  if(!j){await shot('stakes');await p.locator('.peg-pin.suggested').click()}
  else await press('e');
  await p.locator('#foldCmd [data-c^="strike/"]').waitFor();
  if(j===2){
   await p.waitForTimeout(900);await shot('hammer');await resume();
   await p.locator('#foldCmd [data-c^="strike/"]').waitFor();
  }
  await p.waitForFunction(()=>document.querySelector('#tensionRail.firm:not([hidden])'));
  await press('e');
  await p.waitForFunction(n=>document.querySelectorAll('#pegRow .tight,#pegRow .loose').length===n,j+1);
 }
 await cmd('fold/finish').waitFor();await shot('ready');await tap('fold/finish');
 await cmd('recallCamp').waitFor();const s=await slot();
 assert.equal(s.today.camp.tags.length,4);assert.equal(s.money,562-s.today.camp.fee);
 await tap('closePanel','map','go/house','sleep','confirmed');
 await cmd('morning/camp').waitFor();await shot('camp');await tap('shiftRange/oats');
 await p.locator('.trail-screen').waitFor();
 const next=await slot();
 assert.equal(next.day,2);assert.equal(next.outing.riders[0].drove,'oats');
 assert.equal(next.outing.herd.length,4);
 assert(next.outing.herd.every(v=>v.visited&&v.x< -60&&v.z< -50));
 await shot('dawn');
 console.log('Night range: close six posts, recover the mallet after reload and ride out from Willow to the next job');
}
async function county({p,cmd,press,tap,slot,shot,resume}){
 await tap('map','go/gas','haulSide/west');
 if(await cmd('emptyOrder').count())await tap('emptyOrder');
 await tap('dropPoint/stone','dropPoint/clay','dropPoint/chapel');
 assert.equal(await cmd('dropPoint/stone').getAttribute('aria-pressed'),'false');
 await p.locator('.dispatch-map').scrollIntoViewIfNeeded();await shot('waybill');
 await tap('startHaul/clay.chapel');
 for(const key of ['j','k']){
  await press(key);
  await p.locator('#toast').filter({hasText:/完成这趟送货/}).waitFor();
  assert.equal(await p.locator('.work-orders,.staff-desk').count(),0);
 }
 await press('e');await p.locator('#cargo').filter({hasText:'平稳奖'}).waitFor();
 await press('g');assert.equal((await slot()).today.route.manual,true);await press('g');
 const move=async selector=>{
  await p.keyboard.down('w');
  await selector.waitFor({timeout:139000});
  await press('e');
  await p.keyboard.up('w');
  await p.waitForTimeout(310);
 };
 await move(p.locator('#context').filter({hasText:/制动/}));
 await cmd('wayTag/2').waitFor();await shot('clay');
 await press('1');await p.locator('#toast').filter({hasText:'另一家'}).waitFor();
 assert.equal((await slot()).today.route.cargo,4);await press('2');
 await p.locator('#waypoint').filter({hasText:'礼堂'}).waitFor();
 await p.keyboard.down('w');
 await p.locator('.stock-cross').waitFor({timeout:65000});
 await p.waitForFunction(()=>parseInt(document.querySelector('#metres').textContent)<=19);
 await press('e');await p.keyboard.up('w');
 await p.locator('#metres').filter({hasText:'计时已停'}).waitFor();
 await p.waitForTimeout(2120);await shot('cattle');
 await p.locator('.stock-cross').waitFor({state:'hidden'});
 await move(p.locator('#context').filter({hasText:/制动/}));
 await tap('interact');await cmd('backload').waitFor();await shot('receipt');
 assert(atEnd((await slot()).today.route));
 await p.goto(server.url+'/licenses.txt');await resume();
 await tap('backload');await p.locator('#waypoint').filter({hasText:'返程'}).waitFor();
 assert(returning((await slot()).today.route));
 await move(p.locator('#context').filter({hasText:/制动/}));
 await tap('interact');await p.locator('.revenue').waitFor();await shot('payout');
 const s=await slot(),f=s.today.freight;
 assert.equal(s.today.route,null);assert.equal(f.qty,4);assert(f.yielded);
 assert.deepEqual(f.stops,['clay','chapel']);assert(f.back>0);
 const balance=s.money;await tap('back','map','go/gas','haulSide/east');
 if(await cmd('emptyOrder').count())await tap('emptyOrder');
 await tap('dropPoint/cream','startHaul/cream','interact');
 await cmd('compressor').waitFor();await press('c');assert((await slot()).today.route.chiller);
 await tap('quitTrip','confirmed');
 assert.equal((await slot()).money,balance);assert.equal((await slot()).today.route,null);
 console.log('Desktop: two labels, crossing, receipt after restart, return to town, earn once and cancel a cold job');
}
async function lunch({p,cmd,press,tap,slot,shot,resume}){
 await tap('map','calls','callView/rodeo');await shot('calls');
 await tap('callView/cream');
 const select=p.locator('[data-c^="callLot/"]').last();
 await select.click();await tap('lunchOrder/cream');
 assert.equal((await slot()).ticket.lot,'G12');
 await tap('quick/sesame','selectOrder','drop','season/salt');
 await p.waitForTimeout(8800);
 await tap('flip','quick/american');await p.waitForTimeout(8920);
 await tap('probe');await shot('griddle');await tap('lift','quick/pickle','quick/mustard','close','deliver');
 await p.locator('.run-gps.courier').waitFor();await shot('insulated');
 assert.equal((await slot()).today.used,140);
 await p.keyboard.down('w');
 await p.locator('#context').filter({hasText:/制动/}).waitFor({timeout:126000});
 await press('e');await p.keyboard.up('w');
 await p.locator('#context').filter({hasText:'下车交餐'}).waitFor();
 await tap('interact');await cmd('unbox').waitFor();await shot('parcel');
 await press('e');await cmd('pushMeal').waitFor();await shot('lift-lid');
 const save=await slot();assert(save.takeaway.opened);assert.equal(save.today.income,0);
 await p.goto(server.url+'/licenses.txt');await resume();await cmd('pushMeal').waitFor();await shot('burger');
 await p.mouse.move(714,544);await p.mouse.down();
 await p.mouse.move(714,425,{steps:12});await p.mouse.up();await p.locator('.revenue').waitFor();
 const done=await slot(),o=done.today.outside;assert.equal(o.site,'cream');assert.equal(done.money,540+o.fee+o.earned);
 assert.equal(done.today.scores.length,0);assert.equal(done.reviews[0].trace.grams,140);
 assert.equal(done.reviews[0].trace.batch,'F09');await shot('signed');
 await tap('back','go/start','open','confirmed');await cmd('accept').waitFor();
 assert.equal((await slot()).ticket.id,0);
 console.log('Lunch: two stock choices, melt, pack, deliver, reload, drag to serve, open for dinner');
}
// A day with an actual UI hire. Follow the work, not the rancher's
// home address, and verify the same workers after a full page reload.
async function workDay({p,cmd,press,tap,slot,shot,resume}){
 await tap('orders/lease');
 assert.equal(await cmd('selectJob/lease').getAttribute('aria-pressed'),'true');
 assert.match(await p.locator('.next-note').innerText(),/白杨湾/);
 await tap('back','pause','guide');
 await p.locator('.manual-guide .tabs [data-c="manual/staff"]').tap();
 assert.match(await p.locator('.manual-guide .prose').innerText(),/专守队尾/);
 await tap('back','back','view');
 await p.locator('#reticle').waitFor({state:'hidden'});
 await tap('view');
 await p.locator('#reticle').waitFor();
 await tap('staff','signHand','back');
 assert.equal((await slot()).money,540);
 await tap('signHand','confirmed','assign/beds','restHand','resumeHand','assign/care');
 for(const id of ['cole','pip'])await tap('meetHand/'+id,'signHand','confirmed');
 assert.equal((await slot()).money,496);await shot('hired');
 await tap('meetHand/luz','followHand');
 await p.locator('#shedMate4').filter({hasText:'露西'}).waitFor();await shot('nurse');
 await tap('shedExit','closePanel');
 await press('j');await tap('selectJob/calf','contacts');
 assert.equal(await p.locator('.radio-entry').count(),8);
 await tap('radio/tom','ask/where','visitOwner/tom');
 await p.locator('.street-panel').filter({hasText:'谷仓合作社'}).waitFor();
 await tap('closePanel','orders','selectJob/calf','talk/tom');
 assert.match(await p.locator('.talk-bubble').innerText(),/白杨湾/);
 await tap('seeJob/calf','startJob');await cmd('guideStep').waitFor();
 await tap('orders','contacts');
 assert.equal(await p.locator('#guideStrip').isVisible(),false);
 assert.match(await p.locator('.radio-entry').first().innerText(),/燕麦谷仓/);
 await shot('directory');
 await tap('visitOwner/tom','hurry');
 await p.waitForFunction(()=>JSON.parse(localStorage.getItem('sunset.v1.slot')).outing.riders[0].drove==='visit:oats');
 await p.locator('#guideAct').filter({hasText:'交谈'}).waitFor({timeout:96000});
 await p.locator('#guideAct.shortcut').waitFor();await press('e');
 assert.match(await p.locator('.chat-panel h2').innerText(),/燕麦谷仓/);await shot('found-tom');
 assert((await slot()).outing.herd.every(v=>!v.ate));
 assert.match(await p.locator('.talk-bubble').innerText(),/白杨湾/);
 await tap('back');
 await p.locator('#guideAct').filter({hasText:'白杨湾'}).waitFor();
 await press('e');await tap('hurry');
 await cmd('searchCalf').waitFor({timeout:88000});
 await press('k');await tap('assign/rear','back');
 const first=await slot();assert.equal(first.today.hands.cole.mode,'rear');assert(first.outing.helper);
 await p.goto(server.url+'/licenses.txt');await resume();
 assert.match(await p.locator('#guideName').innerText(),/寻找/);
 assert.equal((await slot()).today.hands.cole.mode,'rear');
 await p.locator('#guideAct.shortcut').filter({hasText:'开始找牛'}).waitFor();
 await press('e');await p.locator('#tripBar [data-c=trailTarget]').waitFor();
 await p.keyboard.down('e');await cmd('soothe').waitFor();await p.keyboard.up('e');
 await tap('soothe');
 await p.locator('#tripBar [data-c=soothe]:enabled').filter({hasText:'1/2'}).waitFor();
 await tap('soothe','showDam','reunite','returnGate','hurry','stable');
 await p.locator('.ranch-panel').waitFor();
 const home=await slot();
 assert.equal(home.today.reunited,'willow');assert.equal(home.today.flows.wages,-44);
 assert.equal(home.today.grazing.done,true);assert.equal(home.today.pasture.cropped[0],21.9);
 assert.equal(home.money,540-44+36+22);
 assert.equal(home.today.hands.cole.work.calm,4);assert.equal(home.barn,100);
 await tap('closePanel','go/start','open');
 if(await cmd('confirmed').isVisible())await tap('confirmed');
 await tap('accept','bay/drink');
 await p.locator('#serverPour').waitFor();await shot('fountain');
 await cmd('removePortion/0').waitFor();
 const done=await slot();assert.equal(done.today.hands.pip.work.drink,1);
 assert.equal(done.stock.cola,7);assert.equal(done.k.sides[0].type,'cola');
 await tap('bay/grill','end','confirmed');
 const summary=(await slot()).summary;
 assert.equal(summary.flows.wages,-44);
 assert.equal(Object.keys(summary.hands).length,3);
 await shot('payroll');
 console.log('All three workers, contacts, leading route, mid-trip reload, lost calf, automatic drink and payroll');
}
try{
 browser=await chromium.launch({channel:'chromium',args});
 if(process.argv.includes('--jobs'))await game(createSave(48),workDay,true);
 else if(process.argv.includes('--ride'))await game(createSave(42),ride);
 else if(process.argv.includes('--camp'))await game(createSave(),night);
 else if(process.argv.includes('--lunch'))await game(createSave(),lunch);
 else if(!process.env.ROAD_ONLY)await game(createSave(),trail,true);
 if(!process.argv.some(v=>['--camp','--lunch','--ride','--jobs'].includes(v))&&!process.env.TRAIL_ONLY){
  const s=createSave();
  assert.equal(action(s,{op:'sleep'}),'');assert.equal(action(s,{op:'morning'}),'');
  await game(s,county);
 }
}finally{
 await browser?.close();await server.close();
}
