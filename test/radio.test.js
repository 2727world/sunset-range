import {passing,passOffer,program,fieldTrack} from '../public/core/relay.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSave,action,tick} from '../public/core/life.js';
import {validSave} from '../public/core/save.js';
import {draft,quoteLetter,todaysLetters} from '../public/core/letters.js';
import {replyQuote,quote} from '../public/core/script.js';
import {stations,onAir,listenerList,signal,tasting,tapesOf,tapeKey,recipeText,tapeTitle} from '../public/core/radio.js';
import {stories} from '../public/core/stories.js';
import {newRoom,enter,command,intent,view,isView,advance} from '../public/core/coop.js';
import {cook} from './recipe.js';

// Use ordinary cooking inputs including time, the two hot surfaces, and
// the spatula. No story id or success flag is sent with a delivery.
const dishes={
 sam:[['pickle','lettuce'],['grilled','american']],
 jo:[['black','cheddar'],['avocado','tomato']],
 ben:[['pepper','bacon'],['mayo','honey']],
 ida:[['mushroom','slaw'],['toast','honey']],
 tom:[['egg','black'],['bbq','pickle']],
 mae:[['toast','chili'],['mushroom','bacon']],
 ray:[['egg','mozz'],['onion','pepper']],
 lyn:[['black','mustard'],['cheddar','lettuce']]
};
const json=x=>JSON.parse(JSON.stringify(x));
const act=(s,op,args={})=>assert.equal(action(s,{op,...args}),'',op);
const check=s=>assert.ok(validSave(json(s)),'invalid '+s.day+' '+s.state+' '+(s.ticket?.person||s.review?.person||''));
function start(id='sam',seed=42){
 const s=createSave(seed);
 s.day=1+Math.floor(stations.indexOf(id)/2);
 act(s,'limit',{value:1});
 act(s,'air',{id});check(s);
 act(s,'open');check(s);
 assert.equal(s.ticket.person,id);assert.equal(s.ticket.air,true);
 return s;
}
function plate(s,layers,seconds=9){
 const seasoning=['black','cheddar','american','mozz','salt'];
 const put=id=>act(s,'season',{i:0,id});
 act(s,layers.includes('toast')?'toast':'add',{id:'sesame'});
 act(s,'drop',{lot:s.ticket.lot,style:'house',i:0});put('salt');
 if(layers.includes('black'))put('black');
 tick(s,seconds);act(s,'flip',{i:0});
 if(layers.includes('toast'))act(s,'takeToast');
 for(const k of layers)if(seasoning.includes(k)&&k!=='black')put(k);
 tick(s,seconds);act(s,'lift',{i:0});
 for(const id of layers)if(!seasoning.includes(id)&&id!=='toast')act(s,'add',{id});
 act(s,'close');check(s);
}
test('daily two stations rotate fairly, old saves keep their original menu',()=>{
 for(let week=0;week<40;week++){
  const cycle=Array.from({length:4},(_,i)=>onAir({day:1+week*4+i,seed:29173})).flat();
  assert.deepEqual(cycle.slice().sort(),stations.slice().sort());
 }
 const s=createSave();delete s.tapes;check(s);
 assert.deepEqual(listenerList(s),['sam','jo']);assert.equal(tapesOf(s),0);
 assert.ok(action(s,{op:'air',id:'tom'}));
 assert.ok(action(s,{op:'air',id:'sam',i:0}));
 assert.ok(action(s,{op:'air',id:'jo'},1));
 const offer=draft(s,todaysLetters(s)[0]);
 act(s,'air',{id:'sam'});
 assert.match(quoteLetter(s,offer).error,/夜台/);
 assert.match(action(s,{op:'convoy',i:3}),/夜台/);
 act(s,'air',{id:'cancel'});act(s,'open');check(s);
 assert.equal(s.ticket.air,undefined);assert.equal(s.ticket.surprise,false);
});
for(const [id,options] of Object.entries(dishes))for(const [cut,layers] of options.entries()){
 test('griddle to tape · '+id+' '+(cut?'B':'A'),()=>{
  const s=start(id);const key=tapeKey(id,cut);
  plate(s,layers);assert.equal(signal(s).cut,cut);
  const cash=s.money;act(s,'deliver');check(s);
  const r=s.review;assert.ok(r.air?.fresh,JSON.stringify(r));
  assert.equal(r.air.cut,cut);assert.ok(r.air.farm);assert.equal(r.air.bonus,17);
  assert.equal(r.earned,r.tip+r.base);assert.equal(r.earned,s.money-cash);
  assert.equal(quote(id,replyQuote(r)),stories[id].paths[cut].reply);
  assert.ok(recipeText(s.tapes[key].recipe).includes('经典手拍'));
  assert.ok(action(s,{op:'deliver'}));assert.equal(s.tapes[key].plays,1);
  act(s,'next');check(s);assert.equal(s.state,'report');
  assert.equal(s.summary.broadcast.id,id);assert.equal(s.summary.income,r.earned);
  act(s,'morning');check(s);assert.ok(listenerList(s).includes(id));
 });
}
test('a named rerun rewards the actual signature and keeps the first recipe',()=>{
 const s=start();plate(s,dishes.sam[0]);act(s,'deliver');
 assert.ok(action(s,{op:'nameTape',id:'sam0',value:'   < >   '}));
 assert.ok(action(s,{op:'nameTape',id:'sam1',value:'X'}));
 assert.equal(tapeTitle('🍔'.repeat(14)).length,24);
 act(s,'nameTape',{id:'sam0',value:'< >凌晨四点 🍔 '});check(s);
 act(s,'end');act(s,'morning');act(s,'air',{id:'sam',i:0});act(s,'open');
 assert.equal(s.ticket.rerun,true);assert.equal(s.ticket.style,'house');
 plate(s,dishes.sam[0].slice().reverse());act(s,'deliver');check(s);
 assert.ok(s.review.air.remake);assert.equal(s.review.air.bonus,16);
 assert.equal(s.review.air.title,'凌晨四点 🍔');assert.equal(s.tapes.sam0.plays,2);
 act(s,'next');assert.ok(!s.ticket?.air);check(s);
});
test('ordinary food still pays, mixed, excessive, raw, and abandoned dishes cannot mint a recording',()=>{
 for(const layers of [[],['pickle'],['pickle','slaw','mayo','honey'],['pickle','pickle','slaw'],['pickle','slaw','mayo','egg','onion']]){
  const s=start();plate(s,layers);act(s,'deliver');check(s);
  assert.ok(s.review.accepted);assert.ok(s.review.earned>0);assert.equal(tapesOf(s),0);assert.ok(s.review.air.why);
 }
 const s=start();plate(s,dishes.sam[0],1);act(s,'deliver');check(s);
 assert.ok(s.review.unsafe);assert.equal(s.review.earned,0);assert.equal(replyQuote(s.review),'raw');assert.equal(tapesOf(s),0);
 const refused=start();act(refused,'refuse');check(refused);assert.equal(tapesOf(refused),0);
 const late=start();tick(late,490);check(late);assert.equal(tapesOf(late),0);assert.equal(late.review.air.bonus,0);
});
test('only real plate attributes count and damaged radio records do not load',()=>{
 const s=start();act(s,'drop',{lot:s.ticket.lot,style:'house',i:0});
 act(s,'season',{i:0,id:'black'});assert.ok(!signal(s).tags.has('pepper'));
 act(s,'season',{i:0,id:'onion'});assert.ok(tasting([s.k.pans[0]]).tags.has('sweet'));
 act(s,'season',{i:0,id:'cheddar'});assert.ok(!tasting([s.k.pans[0]]).tags.has('stretch'));
 const v=start();plate(v,dishes.sam[0]);act(v,'deliver');check(v);
 for(const damage of [
  x=>x.tapes.sam0.title='\n',x=>x.tapes.sam0.ambience='fake',x=>x.tapes.sam0.best=123,x=>x.tapes.sam0.plays=2,
  x=>x.tapes.sam0.recipe.layers.push('unknown'),x=>x.tapes.sam0.recipe.bun='cola',
  x=>x.tapes.sam0.recipe.patties=['nope'],x=>x.tapes.ab0=x.tapes.sam0,x=>x.today.radio.id='tom',
  x=>x.review.air.bonus=120,x=>x.review.air.id='ida',x=>x.today.broadcast.cut=1,x=>x.tapes=[]
 ]){
  const copy=json(v);damage(copy);assert.equal(validSave(copy),false,String(damage));
 }
});
test('a second cook can finish the recipe while bookings and naming stay with the host',()=>{
 const m=newRoom(4);
 for(const i of [0,1,2,3])enter(m,i,'厨师'+i);
 const run=(i,a)=>command(m,i,intent(view(m,i),a));
 for(const i of [0,1,2,3])assert.equal(run(i,{op:'ready',value:true}),'');
 advance(m,3);
 assert.match(run(1,{op:'air',id:'sam'}),/房主/);
 const late=intent(view(m,0),{op:'air',id:'jo'});
 assert.equal(run(0,{op:'air',id:'sam'}),'');
 assert.ok(command(m,0,late));assert.equal(run(0,{op:'open'}),'');
 const s=m.game;assert.deepEqual(s.ticket.sides,['fries','cola']);
 const ticket={...s.ticket,veg:['pickle','slaw']};
 cook({...s,ticket},a=>run(['side','cap','pour'].includes(a.op)?2:1,a),dt=>advance(m,dt));
 assert.equal(run(3,{op:'deliver'}),'');assert.equal(s.review.air.cut,0);
 assert.ok(run(2,{op:'nameTape',id:'sam0',value:'x'}));
 assert.equal(run(0,{op:'nameTape',id:'sam0',value:'山谷小馆'}),'');
 assert.ok(isView(json(view(m,3))));check(s);
 for(const [guest,veg] of [['ray',['onion','pepper']],['ben',['pepper','bacon']]]){
  const next={op:'next',id:'relay'};
  const before=json(s);
  assert.ok(run(3,next));
  assert.deepEqual(json(s),before);
  const queued=intent(view(m,0),next);
  assert.equal(run(0,next),'');
  assert.ok(command(m,0,queued),'do not skip a table on a delayed repeat');
  check(s);assert.equal(s.ticket.person,guest);assert.ok(s.ticket.air);
  for(let i=0;i<4;i++)assert.ok(isView(json(view(m,i))));
  cook({...s,ticket:{...s.ticket,veg}},a=>run(a.op==='add'?3:2,a),dt=>advance(m,dt));
  assert.equal(run(1,{op:'deliver'}),'');check(s);
  assert.ok(s.review.air.bridge>0);
 }
 assert.deepEqual(s.showcase.keys,['sam0','ray1','ben0']);
 for(let i=0;i<4;i++)assert.ok(isView(json(view(m,i))));
});

function chain(id='sam',seats=3){
 const s=createSave(222);
 s.day=1+Math.floor(stations.indexOf(id)/2);
 act(s,'air',{id});
 act(s,'limit',{value:seats});
 act(s,'open');check(s);
 return s;
}
function touchSide(s,cut){
 plate(s,dishes[s.ticket.person][cut]);act(s,'deliver');check(s);
 assert.equal(s.review.air.cut,cut);
}
test('the sixteen flavours lead to a matching neighbour, with real invitations overriding the route',()=>{
 for(const [id,links] of Object.entries(passing))for(const [i,[recipient,tone]] of links.entries()){
  assert.ok(stories[id].paths[i].notes.includes(tone));
  assert.ok(stories[recipient].paths.some(q=>q.notes.includes(tone)));
  const s=chain(id);touchSide(s,i);
  const pass=passOffer(s);
  assert.equal(pass?.id,recipient);assert.equal(pass?.via,tone);
  assert.ok(action(s,{op:'next',id:'relay'},1));
  act(s,'next',{id:'relay'});check(s);
  assert.equal(s.ticket.person,recipient);assert.equal(s.ticket.air,true);
  assert.equal(signal(s).via,tone);
  assert.equal(s.today.radio.id,id);
 }
 const s=createSave(75);
 act(s,'visit',{task:'invite',id:'ida'});act(s,'air',{id:'sam'});act(s,'open');
 touchSide(s,0);assert.equal(passOffer(s).id,'ida');
 act(s,'next',{id:'relay'});check(s);
});
test('passing a flavour through three plates yields a best set, unique recordings and no fourth relay',()=>{
 const s=chain();touchSide(s,0);
 assert.equal(s.review.air.bonus,17);
 act(s,'next',{id:'relay'});touchSide(s,1);
 assert.equal(s.review.air.bridge,4);assert.equal(s.review.air.bonus,21);
 act(s,'next',{id:'relay'});touchSide(s,0);
 assert.equal(s.review.air.bridge,8);assert.equal(s.review.air.bonus,25);
 assert.deepEqual(s.showcase,{day:1,keys:['sam0','ray1','ben0'],beds:[null,null,null],reward:63});
 assert.equal(program(s.today).length,3);assert.ok(!passOffer(s));
 assert.ok(action(s,{op:'next',id:'relay'}));
 act(s,'next');check(s);assert.equal(s.state,'report');
 assert.equal(program(s.summary).length,3);
 for(const change of [copy=>copy.showcase.reward=100,copy=>copy.showcase.reward=62,
  copy=>copy.showcase.beds=['sky',null,null],copy=>copy.showcase.beds=[null,'sky',null],
  copy=>copy.showcase.keys[0]='ray1',
  copy=>copy.summary.relay[1].from='jo',copy=>copy.summary.relay[1].via='toast',
  copy=>copy.summary.relay[0].result.turn=3,copy=>copy.summary.relay[1].result.bridge=4]){
  const copy=json(s);change(copy);assert.ok(!validSave(copy));
 }
 act(s,'morning');check(s);assert.equal(s.showcase.reward,63);
});
test('a missed link can still earn its own story. Ordinary service, no-show and nights with a single table stay available',()=>{
 const s=chain();touchSide(s,0);act(s,'next',{id:'relay'});
 touchSide(s,0);assert.equal(s.review.air.bridge,0);assert.ok(!passOffer(s));
 act(s,'next');check(s);assert.ok(!s.ticket.air);assert.ok(!s.showcase);
 const regular=chain();touchSide(regular,0);act(regular,'next');check(regular);
 assert.equal(regular.ticket.person,'jo');assert.ok(!regular.ticket.air);
 const miss=chain();touchSide(miss,1);act(miss,'next',{id:'relay'});act(miss,'refuse');check(miss);
 assert.ok(!passOffer(miss));act(miss,'end');check(miss);
 const short=chain('sam',1);touchSide(short,0);assert.ok(!passOffer(short));
});
test('a full night draws once from each different field recording, selected clip first',()=>{
 const s=createSave(11);
 const clips={sky:{source:'sky'},barn:{source:'barn'},porch:{source:'porch'}};
 s.today.samples=clips;s.today.recording=clips.porch;
 assert.equal(fieldTrack(s,0).source,'porch');
 assert.equal(fieldTrack(s,1).source,'barn');assert.equal(fieldTrack(s,2).source,'sky');
 assert.equal(fieldTrack(s,3),undefined);
});

test('the best set keeps its original field mix through a new take on a later night',()=>{
 const s=createSave(222);
 const take=source=>({source,caught:3,clean:true,done:true,seat:0});
 s.today.samples={barn:take('barn'),sky:take('sky')};
 s.today.recording=take('sky');
 act(s,'air',{id:'sam'});act(s,'limit',{value:3});act(s,'open');touchSide(s,0);
 act(s,'next',{id:'relay'});touchSide(s,1);
 act(s,'next',{id:'relay'});touchSide(s,0);
 act(s,'next');check(s);
 const best=json(s.showcase);
 assert.deepEqual(best.beds,['sky','barn',null]);assert.equal(best.reward,79);
 act(s,'morning');s.today.samples={road:take('road')};s.today.recording=take('road');
 act(s,'air',{id:'sam',i:0});act(s,'limit',{value:1});act(s,'open');touchSide(s,0);
 assert.equal(s.tapes.sam0.ambience,'road');assert.deepEqual(s.showcase,best);
 act(s,'next');check(s);
 for(const beds of [['bad',null,null],['sky','sky',null],['sky',null],['sky',null,'road']]){
  const copy=json(s);copy.showcase.beds=beds;assert.ok(!validSave(copy));
 }
});
