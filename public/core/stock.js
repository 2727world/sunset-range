import {sum,styles,has,breeds} from './catalog.js';

// Identity travels from a contract/import through thaw, repacking, prep and service.
export const originOf=b=>b?.originId||b?.parent||b?.batch||b?.id;
const moves=['draw','trim','dry','expired','bulk','paid','count'];
const activeOrigins=s=>new Set([...(s.shipments||[]),...(s.freezer||[]),...(s.cuts||[]),...(s.lots||[]),s.prep?.lot].filter(Boolean).map(originOf));
export function openSource(s,b,day=s.day,tag=null){
 const book=s.meatBook??=[];
 const id=originOf(b),match=book.find(x=>x.id===id);
 if(match)return match;
 const item={id,source:String(b.source||id),own:!!b.own,breed:b.breed,day:day??0,arrival:b.arrival??b.arrived??0,
  grams:b.grams,total:b.total??b.grams,tag:tag??b.tag??null};
 if(b.finish&&b.own)item.finish={...b.finish};
 book.unshift(item);
 // Retain every live source, even a box kept frozen for an entire season.
 if(book.length>64){
  const live=activeOrigins(s);let n=0;
  s.meatBook=book.filter(x=>x===item||live.has(x.id)||n++<60);
 }
 return item;
}
export function moveMeat(s,b,movement,g){
 if(!g)return;
 const id=originOf(b),entry=s.meatBook?.find(x=>x.id===id);
 if(entry)entry[movement]=(entry[movement]||0)+g;
}
// Migration does not recreate any ingredients. Historical contracts and sales
// are authoritative. Receipts older than those records must stay unclassified.
export function restoreBook(s){
 if(s.meatBook!==undefined)return;
 s.meatBook=[];
 for(const b of [...s.record].reverse()){
  const e=openSource(s,b,b.day);
  if(b.sales){e.draw=e.paid=b.sales.grams;e.count=b.sales.patties}
 }
 for(const b of [...s.shipments,...s.freezer,...s.cuts,...s.lots,...(s.prep?[s.prep.lot]:[])]){
  const id=originOf(b);
  if(!id||s.meatBook.some(x=>x.id===id))continue;
  const initial=id==='F07'&&b.source?.includes('#097')?10800:id==='F09'&&b.source?.includes('#099')?4800:0;
  const trusted=initial||(!b.own&&/^T\d+$/.test(id)?2400:s.shipments.includes(b)?b.grams:0);
  const box=openSource(s,{...b,grams:trusted,total:b.total||trusted},b.own?0:Math.max(0,(b.arrival||b.arrived||1)-1));
  if(!trusted)box.partial=true;
 }
 for(const row of stockRows(s)){
  const e=s.meatBook.find(v=>v.id===row.id);
  if(!e)continue;
  if(row.cooking){e.draw=(e.draw||0)+row.cooking}
  const accounted=row.left+row.inbound+(e.draw||0);
  if(e.grams<accounted){
   e.partial=true;e.grams=accounted;e.total=Math.max(e.total,e.grams);
  }
 }
}
export function validBook(book){
 if(book===undefined)return true;
 if(!Array.isArray(book)||book.length>196)return false;
 const ids=new Set();
 return book.every(e=>{
  if(!e||typeof e.id!=='string'||!/^[A-Za-z0-9_-]{1,24}$/.test(e.id)||ids.has(e.id))return false;
  ids.add(e.id);
  const nonnegative=x=>Number.isSafeInteger(x)&&x>=0&&x<=1e9;
  return typeof e.source==='string'&&e.source.length<=96&&typeof e.own==='boolean'&&
   has(breeds,e.breed)&&[e.grams,e.total,e.day].every(nonnegative)&&
   (e.tag==null||nonnegative(e.tag))&&Number.isSafeInteger(e.arrival)&&e.arrival>=-1000&&
   e.grams<=e.total&&moves.every(key=>e[key]==null||nonnegative(e[key]))&&
   (e.paid||0)<=(e.draw||0)&&['draw','trim','dry','expired','bulk'].reduce((v,k)=>v+(e[k]||0),0)<=e.grams;
 });
}
function kitchenMass(s){
 const amounts=new Map(),k=s.k||s.takeaway?.box;
 if(k){
  const add=(id,g)=>{
   const key=originOf(s.lots.find(l=>l.id===id));
   amounts.set(key,(amounts.get(key)||0)+g);
  };
  for(const p of [...(k.pans||[]),...k.stack])if(p?.type==='meat')add(p.lot,p.g);
  const g=s.today?.group;
  if(g&&s.ticket?.group)add(g.lot,g.g*(g.n-1));
 }
 return amounts;
}
// Loose lots are never pooled across labels. Formed patties have fixed
// weights and styles. Future yield is deliberately separate from ready food.
export function portions(lot,style='house'){
 if(lot.fresh<=0||lot.form&&lot.form.style!==style)return 0;
 return Math.floor(lot.grams/(lot.form?.g??styles[style].g));
}
export function stockRows(s,style='house'){
 const g=styles[style].g,byId=new Map(),hot=kitchenMass(s);
 const row=b=>{
  const id=originOf(b);
  if(!byId.has(id))byId.set(id,{id,source:b.source,breed:b.breed,own:b.own,grams:b.grams,total:b.total??b.grams,
   paid:0,count:0,draw:0,dry:0,trim:0,expired:0,bulk:0,...s.meatBook?.find(e=>e.id===id),
   chilled:0,loose:0,formed:0,pending:0,frozen:0,inbound:0,ready:0,listed:0,trays:0,fixed:0,
   cooking:hot.get(id)||0,lots:[],cuts:[],possible:0,ships:0,expires:0});
  return byId.get(id);
 };
 for(const b of s.meatBook||[])row(b);
 for(const b of s.shipments){
  const v=row(b);v.inbound+=b.grams;v.ships+=Math.floor(b.grams/g);v.arrival=b.arrival;
 }
 for(const b of s.freezer){
  const v=row(b);v.frozen+=b.grams;v.possible+=Math.floor(b.grams/g);
  if(b.frozen===1)v.expires+=b.grams;
 }
 for(const b of s.cuts){
  const v=row(b),grams=sum(b.parts);
  v.chilled+=grams;v.cuts.push(b);
  if(b.fresh+(s.owns.cold?6:0)===1)v.expires+=grams;
  const lean=grams-b.parts[5];
  v.possible+=Math.floor(Math.min(grams,Math.floor(lean*100/82))/g);
 }
 if(s.prep){
  const b=s.prep.lot,v=row(b);
  v.pending+=b.grams;v.possible+=Math.floor(b.grams/g);
  if(b.fresh===1)v.expires+=b.grams;
 }
 for(const b of s.lots)if(b.grams>0){
  const v=row(b),n=portions(b,style);v.lots.push(b);
  v.ready+=n;v.possible+=n;
  if(!s.menu?.length||s.menu.includes(b.id))v.listed+=n;
  if(b.form){
   v.formed+=b.grams;v.trays+=Math.floor(b.grams/b.form.g);
   if(b.form.style!==style)v.fixed+=Math.floor(b.grams/b.form.g);
  }else v.loose+=b.grams;
  if(b.fresh===1)v.expires+=b.grams;
 }
 return [...byId.values()].map(v=>{
  v.left=v.chilled+v.pending+v.loose+v.formed+v.frozen;
  v.other=Math.max(0,v.draw-v.paid-v.cooking);
  v.unclassified=Math.max(0,v.grams-v.left-v.inbound-v.draw-v.bulk-v.dry-v.trim-v.expired);
  return v;
 });
}
export function inventory(s,style='house'){
 const rows=stockRows(s,style),totals={};
 for(const k of ['chilled','pending','loose','formed','frozen','inbound','left','ready','listed','possible','trays','fixed','expires','ships']){
  totals[k]=sum(rows.map(x=>x[k]));
 }
 return {...totals,rows};
}
