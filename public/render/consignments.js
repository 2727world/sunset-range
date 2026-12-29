import * as T from 'three';
import {foodCarrier} from './takeaway.js';
import {palletHoist,receiver} from './handling.js';
import {roadY,direction} from '../core/highway.js';
import {node} from './food.js';
import {carpentry} from './carpentry.js';
import {depot,products,custom,returning,collecting,nextDrop,dropCount,loadCount,returnBay} from '../core/freight.js';
import {transferTime} from '../core/route.js';

const iron=0x343e42,cream=0xffecd0,orange=0xd45829,wood=0xbd8241,ice=0x5babc3,green=0x276b53;
function pack(d){
 const root=node(null),b=carpentry(root),{block,post,lettering}=b;
 const kind=d?.kind||'pantry';
 if(kind==='chill'){
  block(0,-.04,0,.669,.339,.654,ice);
  block(0,.148,0,.699,.101,.689,0xd2edeb);
  block(0,.098,0,.695,.022,.681,0x184151);
  for(const sign of [-1,1]){
   block(sign*.342,0,0,.037,.079,.197,iron);
   for(const z of [-.142,.142])block(.351*sign,.003,z,.027,.088,.043,cream);
   for(const x of [-.218,.218])block(x,.087,sign*.341,.062,.121,.025,iron);
   block(.222*sign,.197,0,.042,.023,.652,0x9ac7ce);
  }
  for(let i=0;i<3;i++)block(0,.207,0,.331,.013,.038,0x236689,0,i*Math.PI/3);
 }else if(kind==='mail'){
  block(0,-.011,0,.681,.398,.667,0xc9934e);
  block(0,-.011,0,.114,.401,.671,0xf4ca7f);
  for(const x of [-.236,.236])block(x,-.004,0,.032,.418,.678,0x6e4730);
  for(const z of [-.221,.221])block(0,-.014,z,.688,.414,.041,0x81522a);
  block(.112,.198,.091,.159,.011,.175,cream,0,.12);
  for(let i=0;i<6;i++)block(.135-i*.011,.205,.122,.006,.004,.066,iron,0,.12);
  block(-.077,.199,-.118,.267,.008,.122,cream);
  for(let j=0;j<4;j++)block(-.174+j*.062,.205,-.118,.038,.006,.107,j%2?0x305a7d:0xb94024,0,.178);
 }else{
  const glass=kind==='glass',panel=glass?wood:green;
  block(0,-.189,0,.679,.038,.672,panel);
  for(const x of [-.297,.297])for(const z of [-.296,.296])block(x,0,z,.063,.428,.062,panel);
  for(const k of [-1,1]){
   for(let j=0;j<3;j++){
    const y=-.149+j*.125;
    block(0,y,.331*k,.681,.099,.029,panel);
    block(.333*k,y,0,.031,.098,.646,panel);
   }
   for(const z of [-.132,.132])block(0,-.062,z,.573,.218,.022,cream);
   for(const x of [-.131,.131])block(x,.001,0,.033,.415,.697,iron);
   block(k*.299,.131,0,.079,.096,.653,panel);
  }
  for(let j=0;j<9;j++){
   const x=(j%3-1)*.188,z=(Math.floor(j/3)-1)*.195;
   if(d?.id==='apple'){
    post(x,-.018,z,.139,.274,.139,j%2?0xb95520:0xc98331);
    b.taper(x,.112,z,.128,.056,.129,0x825423);
    post(x,.154,z,.073,.07,.073,0x743723);
    post(x,.193,z,.087,.023,.087,cream);
   }else if(d?.id==='clay'){
    b.round(x,.024,z,.149,.211,.151,j%2?0xad442a:0x58a5a4);
    b.ring(x,.135,z,.092,.092,.098,cream,Math.PI/2);
   }else if(d?.id==='chapel'){
    b.round(x,.042,z,.15,.149,.15,j%2?0xf8bd57:0xef9156);
    post(x,.143,z,.083,.054,.083,iron);
   }else{
    block(x,-.003,z,.168,.324,.174,glass?0xf6dfba:0xc8a666);
    block(x,.17,z,.161,.029,.176,glass?0xcebb99:0x8ab267);
    if(glass)block(x,.187,z,.162,.01,.033,orange);
   }
  }
 }
 // Code on the tail of each package matches the painted receiving sign.
 const tint=d?products[kind].color:green;
 block(0,-.019,-.346,.327,.185,.015,cream);
 lettering(0,-.019,-.357,.311,.166,d?.code||'07',tint,'#fff7d9');
 b.finish();
 return root;
}
function paintedBay(parent,east){
 const [x,z]=returnBay(east),root=node(parent,x,.052,z);
 const b=carpentry(root);
 const c=0x47c6ee;
 for(const k of [-1,1]){
  b.block(0,0,3.036*k,11.09,.019,.163,c);
  b.block(k*5.517,0,0,.157,.021,6.055,c);
  for(let j=0;j<4;j++)b.block(k*(3.367+j*.528),0,0,.159,.022,5.053,c,0,.18);
 }
 // A stencil double chevron points to the central drop zone.
 for(const k of [-1,1])for(const i of [-1,1])b.block(k*.689,0,i*.669,.214,.022,1.633,0xfff1c2,0,-k*i*.592);
 b.finish();return root;
}
const clamp01=x=>Math.min(1,Math.max(0,x));
const cache=new Map();
function shipment(id){
 if(!cache.has(id))cache.set(id,pack(depot(id)));
 return cache.get(id).clone();
}
export function consignments(scene,truck,asset){
 const hoist=palletHoist(truck),handler=receiver(scene,asset);
 const stand=node(scene),to=new T.Vector3(),temp=new T.Vector3();
 let receipt='';
 function destination(p,slot){
  const height=p.road?.41:.352,sign=direction(p.east);
  return to.set(p.x+sign*((p.road?-1.96:.112)+slot*.722),roadY(p.x)+height+.213,p.z+sign*(p.road?9.931:9.587));
 }
 const cargo=node(truck),bays=[false,true].map(east=>paintedBay(scene,east));
 let last=null,bag;
 return function update(r,t,dt){
  hoist.close();
  if(r?.hot||bag)(bag??=foodCarrier(truck))(r);
  handler(r?.hot?null:r,t,dt);
  stand.visible=false;
  const enabled=custom(r)&&!r.hot,inbound=enabled&&(collecting(r)||returning(r));
  cargo.visible=enabled;
  for(let i=0;i<2;i++)bays[i].visible=inbound&&i===+r.east;
  if(!enabled)return;
  const key=inbound?'pantry':r.stops.join('.');
  const dock=r.step>1&&!returning(r)&&!collecting(r)&&r.busy?nextDrop(r):null;
  const previous=r.grade.length?depot(r.stops[r.grade.length-1]):null;
  const site=dock||previous;
  if(site&&Math.hypot(site.x-r.x,site.z-r.z)<39){
   if(site.id!==receipt){
    stand.clear();receipt=site.id;
    for(let j=0;j<site.amount;j++){
     const pack=shipment(site.id);
     pack.position.copy(destination(site,j));
     pack.rotation.y=site.east?0:Math.PI;
     stand.add(pack);
    }
   }
   stand.visible=true;
   const handed=dock?Math.floor((1-r.busy/transferTime)*site.amount):site.amount;
   stand.children.forEach((child,j)=>child.visible=j<handed);
  }
  if(last!==key){
   cargo.clear();
   last=key;
   const order=inbound?Array(4).fill('pantry'):[...r.stops].reverse().flatMap(id=>Array(depot(id).amount).fill(id));
   for(const id of order)cargo.add(shipment(id));
  }
  const prog=r.busy?1-r.busy/transferTime:0;
  const amount=r.cargo+prog*(!r.step?loadCount(r.stops):collecting(r)?4:-dropCount(r));
  const handover=r.step?-1:1;
  cargo.children.forEach((pack,i)=>{
   const f=Math.min(1,Math.max(0,amount-i)),a=1-f;
   pack.visible=f>0;
   if(!pack.visible)return;
   // Lift clear of the bed and the side rail before reaching out.
   const x=(i%2-.5)*.74,y=1.092+Math.floor(i/4)*.443,z=-1.394+(Math.floor(i/2)%2-.5)*.722;
   pack.position.set(x,y,z);pack.rotation.z=0;
   if(f>=1)return;
   const reach=clamp01((a-.239)/.553),smooth=reach*reach*(3-2*reach);
   if(dock){
    // Each crate lands in the very spot where the next frame shows it.
    temp.copy(destination(dock,r.cargo-1-i));
    truck.worldToLocal(temp);
   }else temp.set(handover*3.579,.637,z-.492);
   pack.position.lerp(temp,smooth);
   const lift=a<.29?a/.29:a>.72?(1-a)/.28:1;
   pack.position.y+=(1.981-pack.position.y)*Math.sin(lift*Math.PI/2);
   hoist.lift(pack.position,handover);
  });
 };
}
