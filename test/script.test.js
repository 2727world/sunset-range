import assert from 'node:assert/strict';
import test from 'node:test';
import {script,quote,guestQuote,replyQuote} from '../public/core/script.js';
import {people} from '../public/core/catalog.js';
import {applicants} from '../public/core/staff.js';
import {stories,dial} from '../public/core/stories.js';

test('every neighbor and employee has a speaking role, diner takes and both sides of a tape have captions',()=>{
 assert.deepEqual(Object.keys(script).sort(),Object.keys({...people,...applicants}).sort());
 const titles=new Set();
 for(const [id,lines] of Object.entries(script)){
  for(const v of Object.values(lines))assert.ok(v.length>3&&!v.includes('undefined'));
  assert(quote(id,'hello'));
  if(!(id in people))continue;
  for(const key of ['life','where','street','tip','dinner','ready','again','usual','raw','good','miss','ok','thanks','arrive','call','request','a','b'])assert(quote(id,key),id+': '+key);
  assert.equal(stories[id].paths.length,2);
  for(const p of stories[id].paths)titles.add(p.title);
  const s={today:{},regulars:{}},air={person:id,air:true};
  assert.equal(guestQuote(s,air),'request');
  assert.equal(guestQuote(s,{...air,rerun:true}),'usual');
  assert.equal(guestQuote(s,{person:id}),'arrive');
  assert.equal(replyQuote({unsafe:true,score:0}),'raw');
  for(const cut of [0,1])assert.equal(quote(id,replyQuote({air:{cut}})),stories[id].paths[cut].reply);
 }
 assert.equal(titles.size,16);
 assert.equal(dial.length,8);
 assert(dial.every((v,i)=>!i||stories[v].station>stories[dial[i-1]].station));
 assert.equal(quote('__proto__','hello'),'');
 assert.equal(quote('sam','constructor'),'');
});
