import {isSave} from './life.js';
import {breeds,weatherTable,styles,people,pantry,rations,has,section} from './catalog.js';
import {validateRecipe} from './herd.js';
export const MAX_BYTES=512*1024;
const list=(x,max=128)=>Array.isArray(x)&&x.length<=max;
const num=(x,lo=-1e10,hi=1e10)=>Number.isFinite(x)&&x>=lo&&x<=hi;
const nums=(xs,n)=>list(xs,n)&&xs.length===n&&xs.every(x=>num(x));
const str=(x,n=160)=>typeof x==='string'&&x.length<=n&&!/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(x);
const record=x=>x!=null&&typeof x==='object'&&!Array.isArray(x);
function scalarTree(x,depth=0){
 if(depth>13)return false;
 if(typeof x==='string')return str(x,500);
 if(typeof x==='number')return Number.isFinite(x);
 if(!x||x===true)return true;
 if(typeof x!=='object'||Object.keys(x).length>180)return false;
 return Object.entries(x).every(([key,v])=>str(key,42)&&!Object.hasOwn(Object.prototype,key)&&key!=='prototype'&&scalarTree(v,depth+1));
}
function order(q){
 return record(q)&&has(styles,q.style)&&has(pantry.bun,q.bun)&&[1,2].includes(q.patties)&&
  (!q.cheese||has(pantry.cheese,q.cheese))&&list(q.sides,3)&&q.sides.every(id=>has(pantry.side,id))&&
  list(q.sauces,4)&&q.sauces.every(id=>has(pantry.sauce,id))&&list(q.veg,6)&&q.veg.every(id=>has(pantry.veg,id));
}
const beef=p=>p?.type==='meat'&&has(styles,p.style)&&nums(p.skin,2)&&nums(p.brown,2)&&nums(p.contact,2)&&
 [0,1].includes(p.face)&&num(p.mm,1,32)&&num(p.grind,3,10)&&num(p.water,0,1)&&num(p.core)&&num(p.peak)&&num(p.oil)&&
 num(p.serial)&&(!p.cheese||has(pantry.cheese,p.cheese));
function validKitchen(k){
 return record(k)&&nums(k.plates,3)&&[k.heat,k.coal].every(v=>Number.isInteger(v)&&num(v,0,5))&&
  k.pans.every(p=>p===null||beef(p))&&num(k.time,0)&&list(k.stack,24)&&list(k.history,24)&&
  k.stack.every(it=>it?.type==='meat'?beef(it):it?.type==='top'?has(pantry.bun,it.bun):!!section(it?.type))&&
  list(k.sides,5)&&k.sides.every(x=>has(pantry.side,x?.type))&&(!k.fryer||has(pantry.side,k.fryer.type))&&
  (!k.toast||has(pantry.bun,k.toast.type));
}
export function validSave(s){
 try{
  const r=s?.today?.route;
  if(r&&(!record(r)||![0,1].includes(r.step)||typeof r.east!=='boolean'||!num(r.x,-63,63)||!num(r.z,-30,36)||!num(r.angle)||!num(r.elapsed,0)||s.state!=='ranch'))return false;
  return isSave(s)&&scalarTree(s)&&num(s.seed)&&has(weatherTable,s.weather)&&num(s.rep,0,100)&&
   ['fuel','condition','hygiene','dishes','hunger','fatigue','debt','price','barn','waterTank','feedStock','serial','nextTag'].every(k=>num(s[k]))&&
   nums(s.grass,2)&&list(s.log,32)&&list(s.reviews,24)&&list(s.records,35)&&list(s.record,25)&&list(s.badges,12)&&list(s.menu,15)&&
   record(s.regulars)&&Object.entries(s.regulars).every(([person,r])=>has(people,person)&&record(r)&&(!r.last||order(r.last)))&&
   record(s.owns)&&record(s.today)&&record(s.totals)&&list(s.today.scores,10)&&num(s.today.orders,0,10)&&
   Object.values(pantry).every(g=>Object.keys(g).every(key=>Number.isInteger(s.stock[key])&&num(s.stock[key],0,100)))&&
   s.herd.every(c=>has(breeds,c.breed)&&str(c.name,16)&&num(c.kg,25,850)&&num(c.age,0)&&num(c.id,1)&&list(c.history,14)&&
     [0,1].includes(c.field)&&has(rations,c.feed)&&['food','water','clean','fat','calm','health','trust'].every(k=>num(c[k],0,100)))&&
   list(s.recipes,16)&&s.recipes.length>=4&&s.recipes.every(r=>!validateRecipe(r))&&
   list(s.shipments,64)&&s.shipments.every(b=>has(breeds,b.breed)&&num(b.grams)&&num(b.arrival))&&
   s.cuts.every(b=>has(breeds,b.breed)&&nums(b.parts,6)&&str(b.id,24)&&num(b.age)&&num(b.fresh))&&
   list(s.lots,14)&&s.lots.every(b=>has(breeds,b.breed)&&str(b.name,24)&&str(b.id,24)&&nums(b.mix,6)&&num(b.grams)&&num(b.fat)&&num(b.grind,3,10))&&
   (!s.k||validKitchen(s.k))&&
   (s.state!=='open'||(s.review?has(people,s.review.person)&&list(s.review.notes):order(s.ticket)&&has(people,s.ticket.person)))&&
   (s.state!=='report'||record(s.summary)&&list(s.summary.logs)&&list(s.summary.scores,10));
 }catch{return false}
}
export function readSave(raw){
 if(typeof raw!=='string'||raw.length>MAX_BYTES||new TextEncoder().encode(raw).length>MAX_BYTES)throw Error('存档太大');
 const parsed=JSON.parse(raw);
 if(!validSave(parsed))throw Error('存档损坏，或版本与当前游戏不兼容');
 return parsed;
}
export function read(key,fallback=null){
 try{return JSON.parse(localStorage.getItem('sunset.v1.'+key))??fallback}catch{return fallback}
}
export function write(key,value){
 try{localStorage.setItem('sunset.v1.'+key,JSON.stringify(value));return true}catch{return false}
}
