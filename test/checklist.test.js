import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture,cook} from './recipe.js';
import {operate,itemCount,judge} from '../public/core/kitchen.js';
import {kitchenState,firstStation,counter} from '../public/ui/counter.js';
import {slip} from '../public/ui/slip.js';

test('completed tickets agree with the plate for all methods including doubles, chef’s choice and combinations',()=>{
 let custom=0,doubles=0;
 const styles=new Set();
 for(let seed=1;seed<=200;seed++){
  const s=fixture(seed,seed%39+2),t=s.ticket;
  custom+=Number(t.surprise);doubles+=Number(t.patties===2);styles.add(t.style);
  const before=slip(s.k,t);
  assert.equal(before.done,0);assert.ok(!before.ready);
  cook(s);
  const view=slip(s.k,t);
  assert.ok(view.top&&view.ready,JSON.stringify({view,t}));
  assert.equal(view.done,view.total);assert.equal(judge(s).accepted,true);
 }
 assert.ok(custom>0&&doubles>0);assert.equal(styles.size,7);
});

test('a toasted bun, melted cheese, a filled cup and fries do not count as plated early',()=>{
 const s=fixture(),k=s.k,t={...s.ticket,bun:'sesame',patties:2,cheese:'american',toast:'light',sides:['fries','cola']};
 s.ticket=t;
 const call=(op,id,i=0)=>assert.equal(operate(s,{op,i,id,lot:t.lot,style:t.style,quick:true}),'',op);
 call('toast',t.bun);call('side','fries');call('side','cola');call('drop');call('season',t.cheese);
 for(const id of [t.bun,t.cheese,...t.sides])assert.deepEqual(itemCount(k,id),{plated:0,working:1});
 const read=()=>slip(k,t);
 assert.equal(read().done,0);assert.equal(read().working,1);
 assert.equal(read().sides.length,2);
 call('takeToast');call('lift');
 assert.equal(read().done,3);assert.equal(read().working,0);assert.equal(read().left,1);
 call('drop');call('season',t.cheese);call('flip');call('lift');
 assert.equal(read().left,0);assert.deepEqual(itemCount(k,t.cheese),{plated:2,working:0});
 call('undo');assert.deepEqual(itemCount(k,t.cheese),{plated:1,working:1});
 assert.equal(read().done,3);assert.equal(read().working,1);
});

test('ticket taps are idempotent, intentional extras and incorrect choices appear on the check',()=>{
 const s=fixture(),{k,ticket:t}=s;
 const add=(id,quick=true)=>operate(s,{op:'add',id,quick});
 assert.equal(add('rye'),'');assert.ok(slip(k,t).extra.length);
 assert.equal(operate(s,{op:'undo'}),'');assert.equal(add(t.bun),'');
 const id=t.veg[0],before=s.stock[id];
 assert.equal(add(id),'');assert.ok(add(id));assert.equal(s.stock[id],before-1);
 assert.equal(add(id,false),'');assert.equal(s.stock[id],before-2);
 assert.match(slip(k,t).extra.join(' '),/多放/);
 assert.equal(operate(s,{op:'undo'}),'');assert.deepEqual(slip(k,t).extra,[]);
 assert.equal(operate(s,{op:'add',id:t.sauces[0],light:true}),'');
 assert.match(slip(k,t).extra.join(' '),/酱量/);
});

test('a charcoal order initially selects the grate but does not hijack a manual station change',()=>{
 const s=fixture(),u=kitchenState();s.today={orders:2};s.ticket.style='fire';
 firstStation(s,u);assert.equal(u.i,2);
 u.i=0;firstStation(s,u);assert.equal(u.i,0);
 const html=counter(s,u,null);
 assert.ok(html.includes('核对')&&html.includes('点菜单'));
 s.ticket=null;s.state='tasting';u.pantry=null;
 assert.ok(counter(s,u,null).includes('toppings expanded'));
});
