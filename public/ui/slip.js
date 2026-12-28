import {styles,section,labels} from '../core/catalog.js';
import {itemCount,plateCheeses} from '../core/kitchen.js';
import {preference} from '../core/sides.js';

// Inventory and ticket counts are separate. In particular, a slice on a
// patty in a pan has been paid for, but is not ready to serve.
export function slip(k,t){
 const rows=[],extra=[],stack=k.stack;
 const custom=!t||t.surprise;
 const matches=p=>p?.type==='meat'&&(custom||p.style===t.style&&p.lot===t.lot);
 const meat=stack.filter(p=>p.type==='meat');
 const placed=meat.filter(matches).length,working=k.pans.filter(matches).length;
 const required=custom?1:t.patties;
 const bread=section(stack[0]?.type)==='bun';
 const top=stack.at(-1)?.type==='top';
 const row=(id,detail='',need=1)=>{
  const {plated,working}=itemCount(k,id);
  rows.push({id,kind:section(id),detail,plated,working,need,done:plated>=need});
 };
 if(!custom){
  row(t.bun,({light:'微烤',dark:'烤脆'})[t.toast]);
  if(t.cheese)row(t.cheese,'',t.patties);
  for(const id of t.veg)row(id);
  for(const id of t.sauces)row(id,t.amount==='light'?'少量':'');
  if(meat.some(p=>p.lot!==t.lot))extra.push('牛肉批次不同');
  if(meat.some(p=>p.style!==t.style))extra.push('肉饼做法不同');
  if(placed>required)extra.push('肉饼多了 '+(placed-required)+' 块');
  if(bread&&stack[0].type!==t.bun)extra.push('面包不同');
  if(stack.some(x=>section(x.type)==='sauce'&&x.amount!==t.amount))extra.push('酱量不同');
 }
 for(const id of t?.sides||[])row(id,preference(t,id));
 if(t){
  const toppings=custom?[]:stack.filter(x=>['sauce','veg'].includes(section(x.type)))
   .concat(plateCheeses(k)).map(x=>x.cheese||x.type);
  const remaining=new Map(rows.map(r=>[r.id,r.need]));
  const excess=[];
  for(const id of [...toppings,...k.sides.map(x=>x.type)]){
   if(remaining.get(id))remaining.set(id,remaining.get(id)-1);
   else excess.push(id);
  }
  if(excess.length)extra.push('多放了'+excess.map(id=>labels[id]).join('、'));
 }
 const left=Math.max(required-placed,0);
 const missing=rows.filter(r=>!r.done).map(r=>labels[r.id]+(r.need>1?' × '+(r.need-r.plated):''));
 if(custom&&!bread)missing.unshift('面包底');
 if(left)missing.unshift((custom?'肉饼':styles[t.style].name)+' × '+left);
 const total=required+(custom?1:0)+rows.reduce((n,r)=>n+r.need,0);
 const done=Math.min(placed,required)+(custom&&bread?1:0)+rows.reduce((n,r)=>n+Math.min(r.need,r.plated),0);
 const ready=!missing.length&&!extra.length;
 const sides=rows.filter(r=>r.kind==='side'&&!r.done);
 return {rows,total,done,ready,missing,extra,top,bread,sides,custom,placed,working,required,left};
}
