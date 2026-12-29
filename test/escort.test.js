import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSave,action,tick} from '../public/core/life.js';
import {makeAnimal} from '../public/core/herd.js';
import {validSave,readSave} from '../public/core/save.js';
import {highlands} from '../public/core/country.js';
import {incident,canEscort} from '../public/core/escort.js';
import {dist} from '../public/core/range.js';
import {enter,advance,leave,newRoom,command,intent,view} from '../public/core/coop.js';
import {sample,applySample} from '../public/core/sync.js';

const ride=(s,task,id)=>assert.equal(action(s,{op:'escort',task,id}),'',task);
function saddle(s){
 for(const op of ['turnout','saddle'])assert.equal(action(s,{op}),'');
 tick(s,5);
}
function lead(s,ignore=false){
 const p=s.outing,d=p.drive;
 for(let i=0;i<1550&&d.phase!=='arrived';i++){
  const e=incident(d);
  if(!ignore&&d.phase==='trail'){
   if(e?.at!=null&&p.time>=e.at+.43){
    if(e.kind==='birds'&&d.pace!=='ease')ride(s,'ease');
    if(e.kind==='grass'&&d.crew[0].side!==e.side)ride(s,e.side>0?'right':'left');
    if(e.kind==='calf'&&e.dog==null)ride(s,'dog');
   }else{
    if(d.crew[0].side)ride(s,'behind');
    if(d.pace!=='jog')ride(s,'jog');
   }
  }
  tick(s,.32);
  if(i%17===0)assert(validSave(s),d.id+' '+p.time);
 }
 assert.equal(d.phase,'arrived',d.id);
 return d;
}
test('seven destinations share real hoof travel, move in from a flank, settle frightened cattle and retrieve tired calves',()=>{
 for(const [i,f] of highlands.entries()){
  const s=createSave(17+i);s.day=i+1;
  if(i===4){
   s.owns.field=true;s.herd[0].pregnant=0;
   while(s.herd.length<16)s.herd.push(makeAnimal(s.nextTag++,'angus','云朵',17,425));
  }
  saddle(s);
  ride(s,'start',f.id);const p=s.outing,before=s.money;
  assert(action(s,{op:'escort',task:'finish'}));assert(action(s,{op:'stable'}));
  const d=lead(s);
  assert.equal(d.helped,d.stops.length);
  assert(p.herd.every(v=>dist(v,f)<f.r+4&&v.walk>70));
  assert.equal(s.money,before);
  ride(s,'finish');
  assert.equal(s.money,before+7+d.stops.length*5);assert(s.trailBook[f.id].stars);
  assert(action(s,{op:'escort',task:'finish'}));
  assert(canEscort(s,highlands[(i+1)%7]));
  tick(s,85);
  assert(p.herd.every(v=>v.drank&&v.ate));assert(validSave(s));
 }
});
test('an unanswered incident is recoverable, a cancelled ride leaves ordinary grazing in control',()=>{
 const s=createSave(73);s.weather='rain';s.grass=[0,0];
 saddle(s);ride(s,'start','willow');tick(s,19);
 const other=readSave(JSON.stringify(s));
 assert.deepEqual(s.outing.drive,other.outing.drive);
 const d=lead(s,true);
 assert(d.helped<d.stops.length);ride(s,'finish');assert(!s.trailBook.willow.stars);
 assert.equal(s.money,540+7+d.helped*5);
 assert(!other.today.drive);
 assert(action(other,{op:'escort',task:'hurry'}));
 other.outing.drive.stops[0].index=16;assert(!validSave(other));
 other.outing.drive.stops[0].index=0;ride(other,'leave');
 assert(!other.outing.drive);assert.equal(other.money,540);
 tick(other,97);assert(other.outing.herd.every(v=>v.drank&&v.ate));assert(validSave(other));
});
test('companions flank the same stock, changing seats or losing a packet does not duplicate the job',()=>{
 const m=newRoom(312);
 for(let i=0;i<3;i++)enter(m,i,'牧人'+i);
 for(let i=0;i<3;i++)command(m,i,{op:'ready',value:true});
 advance(m,3.5);
 const send=(seat,task,id)=>command(m,seat,intent(view(m,seat),{op:'escort',task,id}));
 assert.equal(command(m,0,intent(view(m,0),{op:'turnout'})),'');
 assert(send(1,'start','willow'));assert.equal(send(0,'start','willow'),'');
 for(let i=0;i<90&&m.game.outing.drive.phase==='gather';i++)advance(m,.5);
 assert.equal(m.game.outing.drive.phase,'trail');
 assert.equal(send(2,'left'),'');assert.equal(send(1,'right'),'');
 const old=structuredClone(view(m,0));advance(m,3.3);
 const now=applySample(old,JSON.parse(JSON.stringify(sample(m))));
 assert.deepEqual(now.game.outing.drive,m.game.outing.drive);
 leave(m,1);assert(!m.game.outing.drive.crew[1]);assert(validSave(m.game));
 for(let i=0;i<250&&m.game.outing.drive.phase!=='arrived';i++)advance(m,.5);
 const win=intent(view(m,0),{op:'escort',task:'finish'});
 assert(send(2,'finish'));assert.equal(command(m,0,win),'');
 const after=m.game.money;assert(command(m,0,win));assert.equal(m.game.money,after);
 assert(m.game.today.drive);assert(validSave(m.game));
});
