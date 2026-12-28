import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newRoom,enter,leave,command,advance,view,intent,validCode,roomId,isView} from '../public/core/coop.js';
import {applyEvent,applySample,event,sample} from '../public/core/sync.js';
import {herdReport,grounds} from '../public/core/pasture.js';
import {nearby,cutInfo} from '../public/core/stockwork.js';
import {cook} from './recipe.js';
const payload=(m,i,op,v={})=>intent(view(m,i),{op,...v});
const doIt=(m,i,op,v={})=>command(m,i,payload(m,i,op,v));
function perform(...args){assert.equal(doIt(...args),'',args[2])}
const json=v=>JSON.parse(JSON.stringify(v));
function begin(n=4,seed=42){
 const m=newRoom(seed);
 for(let i=0;i<n;i++)assert.equal(enter(m,i,'伙伴'+i),'');
 assert(enter(m,0,'Another'));
 for(let i=0;i<n;i++){
  assert.equal(m.phase,'lobby');perform(m,i,'ready',{value:true});
 }
 assert.equal(m.phase,'countdown');assert(enter(m,n,'Late'));
 assert(command(m,1,{op:'refuse'}));advance(m,3);
 assert.equal(m.phase,'playing');return m;
}
test('2–4 players prepare one farm, complete three combo tickets and share one daily receipt',()=>{
 for(let seed=0;seed<24;seed++){
  const n=seed%3+2,m=begin(n,seed),s=m.game;
  for(let i=0;i<n;i++)perform(m,i,'cow',{tag:101+i,task:'check'});
  assert(doIt(m,1,'open'));assert(doIt(m,1,'sleep'));assert(doIt(m,1,'end'));
  for(const op of ['practice','startHaul','score','setMoney','teleport','__proto__'])assert(doIt(m,0,op));
  perform(m,0,'open');assert.deepEqual(s.ticket.sides,['fries','cola']);
  let cash=0;
  for(let j=0;j<3;j++){
   assert.equal(s.ticket.id,j);assert.equal(view(m,0).game,view(m,n-1).game);
   cook(s,a=>{
    const who=(['add','close'].includes(a.op)?3:['side','lower','raise','takeSide','sprinkle','shake'].includes(a.op)?1:['cap','pour','ice'].includes(a.op)?2:0)%n;
    return command(m,who,intent(view(m,who),a));
   },dt=>advance(m,dt));
   const stale=payload(m,0,'deliver');
   perform(m,n-1,'deliver');assert(s.review.accepted);cash+=s.review.earned;
   assert(command(m,0,stale));assert.equal(s.today.income,cash);assert(isView(view(m,1)));
   perform(m,0,'next');assert(command(m,0,stale));
  }
  assert.equal(s.state,'report');assert.equal(m.result.good,3);assert.equal(m.result.income,cash);
  assert.equal(m.result.members.length,n);assert.equal(m.result.members.reduce((a,b)=>a+b.work.grill,0),4);
  assert(m.result.members.every(p=>Object.values(p.work).some(Boolean)));
  assert(isView(json(view(m,n-1))));
  const balance=s.money;assert(doIt(m,n-1,'morning'));perform(m,0,'morning');
  assert.equal(s.state,'ranch');assert.equal(s.day,2);assert.equal(m.result,null);
  assert.equal(s.money,balance);assert.equal(s.herd[0].pregnant,1);
 }
});
test('independent stations can change concurrently, duplicate flips, charges and old cups cannot',()=>{
 const m=begin(),s=m.game;
 perform(m,0,'open');const {lot,style}=s.ticket;
 const orders=[payload(m,0,'drop',{lot,style,i:0}),payload(m,1,'side',{id:'fries'}),payload(m,2,'side',{id:'cola'}),payload(m,3,'add',{id:'sesame'})];
 for(let i=0;i<4;i++)assert.equal(command(m,i,orders[i]),'');
 assert(command(m,1,orders[1]));assert(command(m,3,orders[3]));assert.equal(s.stock.fries,7);
 const flip=payload(m,1,'flip',{i:0});
 const start=payload(m,2,'pour',{value:true}),release=payload(m,2,'pour',{value:false});
 perform(m,1,'lower');perform(m,0,'flip',{i:0});assert(command(m,1,flip));assert.equal(s.k.pans[0].flips,1);
 assert.equal(command(m,2,start),'');assert(doIt(m,3,'pour',{value:false}));
 advance(m,1.97);assert(s.k.fryer.seconds>1.9);assert(s.k.cup.running);
 assert.equal(command(m,2,release),'');perform(m,2,'cap');perform(m,2,'side',{id:'tea'});
 assert(command(m,2,start));assert(!s.k.cup.running);
 perform(m,2,'pour',{value:true});leave(m,2);assert(!s.k.cup.running);assert(!m.players[2]);assert(isView(view(m,3)));
 assert.equal(m.phase,'playing');assert(doIt(m,0,'deliver'));assert(s.ticket);
 advance(m,470);assert(s.review&&!s.review.accepted);assert.equal(s.today.scores.length,1);
 perform(m,0,'next');assert(command(m,0,flip));assert.equal(s.ticket.id,1);
});
test('lost member hands off their cows, host leaving closes the table, countdown loss cancels ready',()=>{
 const m=begin(3);perform(m,0,'turnout');perform(m,0,'unlatch');
 const lead=(i,k)=>perform(m,i,'lead',{id:'guide',x:grounds[k].x,z:grounds[k].z});
 lead(0,'east');lead(1,'west');lead(2,'spring');advance(m,32);
 assert.equal(herdReport(m.game).ate,3);assert.equal(herdReport(m.game).drank,1);
 leave(m,2);assert.equal(herdReport(m.game,0).total,3);
 assert(doIt(m,1,'abandonTrail'));perform(m,0,'roundUp');lead(0,'east');advance(m,31);
 lead(0,'spring');advance(m,32);lead(0,'gate');advance(m,29);
 perform(m,0,'stable');assert(m.game.today.pasture.full);
 leave(m,0);assert.equal(m.phase,'closed');assert(!m.result);
 const q=newRoom();enter(q,0,'F');enter(q,1,'R');for(const i of [0,1])perform(q,i,'ready',{value:true});
 leave(q,1);assert.equal(q.phase,'lobby');assert(!q.players[0].ready);
});
test('full sync, station events and independent samples survive packet loss, malformed or reordered frames',()=>{
 const m=begin();let v=json(view(m,3));
 const pulse=seconds=>{
  advance(m,seconds);const out=json(sample(m));
  assert(Buffer.byteLength(JSON.stringify(out))<4096);
  const next=applySample(v,out);assert(next);
  assert.equal(applySample(next,out),undefined);
  assert.deepEqual(json(next.game),json(m.game));v=next;
 };
 const reliable=(i,op,opts)=>{
  perform(m,i,op,opts);const msg=json(event(m,3,v.revision));
  const next=applyEvent(v,msg);assert(next,op);
  assert.deepEqual(next.game,json(m.game));v=next;
 };
 pulse(1);reliable(2,'turnout');reliable(2,'unlatch');const early=json(sample(m));
 perform(m,3,'lead',{x:1,z:-6});advance(m,2);advance(m,5);pulse(8);
 assert.equal(applySample(v,early),undefined);
 reliable(0,'abandonTrail');reliable(0,'open');const {style,lot}=m.game.ticket;
 reliable(0,'drop',{style,lot,i:1});reliable(1,'side',{id:'fries'});reliable(1,'lower');
 reliable(2,'side',{id:'tea'});reliable(2,'pour',{value:true});pulse(.67);
 reliable(2,'pour',{value:false});reliable(3,'add',{id:'sesame'});pulse(8);
 reliable(0,'flip',{i:1});pulse(9);reliable(0,'lift',{i:1});pulse(3);
 const broken=json(sample(m));broken.seq+=1;broken.plate=null;
 assert.equal(applySample(v,broken),undefined);
 const lost=structuredClone(v);reliable(2,'cap');reliable(3,'close');
 assert.equal(applySample(lost,json(sample(m))),undefined);assert.equal(event(m,3,lost.revision).t,'sync');
 for(const change of [
  f=>{f.players[1].name={}},f=>{f.game.ticket.person='missing'},
  f=>{f.game.k.pans=['bad',null,null]},f=>{f.game.k.stack=null},f=>{f.players[1].pose=[1,2,3]},
  f=>{f.game.ticket.lot='<invalid>'},f=>{f.phase='finished'},
  f=>{f.game.today.orders=-1},f=>{f.game.lots[0].fat=Infinity}
 ]){
  const copy=structuredClone(v);change(copy);assert.equal(isView(copy),false);
 }
 for(let i=0;i<150;i++)assert.ok(validCode(roomId()));
 for(const id of ['123456','<HTML>','FOOBAR','A'.repeat(45),''])assert.equal(validCode(id),false);
});

test('the leader at each meal and drink gets credit once, even after gathering and splitting again',()=>{
 const m=begin(),s=m.game,score=()=>m.players.map(p=>p.work.trail);
 const go=(i,k)=>perform(m,i,'lead',{id:'guide',x:grounds[k].x,z:grounds[k].z});
 perform(m,0,'turnout');perform(m,0,'unlatch');
 perform(m,3,'roam');go(0,'west');go(1,'east');go(2,'spring');
 let v=json(view(m,0));advance(m,32);
 assert.deepEqual(score(),[1,1,1,0]);
 v=applySample(v,json(sample(m)));
 assert.deepEqual(v.players.map(p=>p.work.trail),score());
 const stale=payload(m,1,'roundUp');
 perform(m,3,'roundUp');assert(command(m,1,stale));
 assert.equal(herdReport(s,3).total,4);
 go(3,'east');advance(m,36);assert.deepEqual(score(),[1,1,1,2]);
 perform(m,2,'splitHerd');
 assert(doIt(m,3,'splitHerd'));
 assert.deepEqual(s.outing.herd.map(c=>c.leader),[0,1,2,3]);
 for(const i of [0,1,2,3])go(i,'spring');
 advance(m,35);assert.deepEqual(score(),[2,2,1,3]);assert.equal(s.today.fed,4);
 for(const i of [0,1,2,3])go(i,'gate');
 advance(m,31);perform(m,0,'stable');perform(m,0,'sleep');
 assert.equal(m.result.members.reduce((n,p)=>n+p.work.trail,0),8);
 assert.deepEqual(m.result.members.map(p=>p.work.trail),score());
 assert(isView(view(m,2)));perform(m,0,'morning');assert.deepEqual(score(),[0,0,0,0]);
});

test('only the current leader can toggle a specific animal and handoff clears a hold',()=>{
 const m=begin();perform(m,0,'turnout');perform(m,0,'unlatch');
 assert(doIt(m,1,'stayCow',{tag:101}));
 const hold=payload(m,0,'stayCow',{tag:101});
 assert.equal(command(m,0,hold),'');
 assert(command(m,0,hold));
 assert(m.game.outing.herd[0].parked);
 perform(m,3,'roundUp');assert(!m.game.outing.herd[0].parked);
 perform(m,3,'stayCow',{tag:101});leave(m,3);
 assert(!m.game.outing.herd[0].parked);
 assert.equal(m.game.outing.herd[0].leader,0);assert(isView(view(m,1)));
});

test('a stale pour cannot start after a teammate moves the empty cup or changes the ice',()=>{
 const m=begin();perform(m,0,'open');perform(m,1,'side',{id:'cola'});
 const pour=payload(m,2,'pour',{value:true});
 perform(m,3,'ice',{value:1});assert(command(m,2,pour));
 const next=payload(m,2,'pour',{value:true});
 perform(m,3,'slideCup',{id:'lemon'});assert(command(m,2,next));
 const c=m.game.k.cup;assert(!c.running);
 perform(m,2,'pour',{value:true,light:true});
 assert(doIt(m,3,'slideCup',{id:'tea'}));advance(m,.9);
 assert(c.running&&c.slow&&c.type==='lemon'&&c.liquid>0);assert(isView(view(m,1)));
 perform(m,2,'pour',{value:false});assert(!c.running);
});

test('reliable stove updates carry the beef draw, samples carry a plated slice melting on hot meat',()=>{
 const m=begin(2);
 perform(m,0,'open');
 let remote=json(view(m,1));const t=m.game.ticket;
 const send=(op,arg={})=>{
  const last=remote.revision;
  perform(m,0,op,arg);
  const msg=json(event(m,1,last));assert.equal(msg.t,'station');
  remote=applyEvent(remote,msg);assert.ok(remote,op);
 };
 send('add',{id:t.bun});send('drop',{lot:t.lot,style:t.style,i:0});
 assert.deepEqual(remote.game.meatBook,m.game.meatBook);
 assert.ok(remote.game.meatBook.find(x=>x.draw===140));
 advance(m,9);send('flip',{i:0});advance(m,9);
 send('lift',{i:0});send('add',{id:t.cheese});
 const before=remote;
 advance(m,1.7);remote=applySample(remote,json(sample(m)));
 assert.ok(remote);const layer=remote.game.k.stack.at(-1);
 assert.equal(layer.type,t.cheese);assert.ok(layer.melt>0);
 assert.equal(layer.melt,m.game.k.stack.at(-1).melt);
 assert.ok(!before.game.k.stack.at(-1).melt,'merge leaves previous sample unchanged');
});

test('simultaneous ticket requests share the same cheese count even across different burners',()=>{
 const m=begin(2),s=m.game;perform(m,0,'open');
 const {lot,style,cheese:id}=s.ticket;
 assert.ok(id&&s.ticket.patties===1);
 for(const i of [0,1])perform(m,i,'drop',{i,lot,style});
 const a=[0,1].map(i=>payload(m,i,'season',{id,i,quick:true}));
 const original=s.stock[id];
 assert.equal(command(m,0,a[0]),'');
 assert.ok(command(m,1,a[1]));assert.equal(s.stock[id],original-1);
 perform(m,1,'season',{i:1,id});
 assert.equal(s.stock[id],original-2);
});

test('a remote spectator can miss entire mounting and stock-work sequences and still receive a consistent next sample',()=>{
 const m=begin(4,8);
 perform(m,0,'turnout');perform(m,0,'unlatch');
 for(let i=0;i<4;i++)perform(m,i,'saddle');
 const base=json(view(m,3));
 let remote=base;
 const pulse=(dt,previous=remote)=>{
  advance(m,dt);
  const packet=json(sample(m)),next=applySample(previous,packet);
  assert(next,'missed horse snapshot at '+m.game.outing.time);
  assert.deepEqual(json(next.game),json(m.game));
  assert.equal(applySample(next,packet),undefined);
  return remote=next;
 };
 for(let n=0;n<12;n++)pulse(.36);
 assert(remote.game.outing.riders.every(r=>r.horse.mode==='ride'));
 for(let i=0;i<4;i++)perform(m,i,'lead',{id:'guide',x:-18+i*3,z:-5});
 pulse(22,base);
 const tag=nearby(m.game,0).id;
 perform(m,0,'cutCow',{tag});
 const started=remote=applyEvent(remote,json(event(m,3,remote.revision)));
 const p=m.game.outing,r=p.riders[0];
 for(let i=0;i<36&&r.cut;i++){
  const q=cutInfo(p,r);
  const {x,z}=q.arrived&&q.d>2.43?r:q.behind;
  perform(m,0,'lead',{x,z});pulse(.81);
 }
 assert(!r.cut);pulse(.32,started);
 assert.equal(started.game.outing.riders[0].cut.tag,tag);
 assert.deepEqual(remote.game.today.herded,[tag]);assert.equal(remote.game.totals.herded,1);
 perform(m,0,'saddle');remote=applyEvent(remote,json(event(m,3,remote.revision)));
 pulse(.33);pulse(1.3);
 assert.equal(remote.game.outing.riders[0].horse.mode,'stay');
});
