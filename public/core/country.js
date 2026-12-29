// One continuous lease beyond the old home paddocks. The first two field
// numbers still identify the original plots in a travelling v0.7/v0.8 save.
import {clamp,one,weatherTable,roll} from './catalog.js';
export const extent={left:-386,top:-358};
const define=(id,title,english,x,z,r,wx,wz,cap,grass,rest,kind,neighbor,tint)=>({
 id,title,english,x,z,r,cap,grass,rest,kind,neighbor,tint,
 pool:{x:x+wx,z:z+wz,r:6.7},wind:{x:x+wx+(wx>0?12:-12),z:z+wz}
});
export const highlands=[
 define('willow','白杨湾','WILLOW BEND',-86,-68,28,22,-7,150,'白三叶','溪岸保水，热浪也能长草','brook','jo',0x8aba63),
 define('oats','金穗原','OAT FLATS',-215,-57,34,-23,18,182,'野燕麦','谷穗饱满，多长肉','grain','tom',0xd9ab46),
 define('mesa','红崖台地','RED MESA',-333,-128,35,-19,-23,188,'蓝格兰草','耐旱草种，保留肉汁','brook','ray',0xbf965b),
 define('cedar','冷杉谷','CEDAR HOLLOW',-83,-195,34,-16,-25,168,'林下羊茅','林荫避暑，缓解应激','shade','mae',0x5ba170),
 define('summit','雪顶花甸','ALPINE MEADOW',-283,-296,38,26,-19,215,'高山苜蓿','多花草甸，草饲风味足','bloom','ida',0xadbc64),
 define('lake','月牙湖畔','MOON LAKE',-49,-302,32,23,17,175,'冰草','凉爽湖风，催长嫩草','shade','lyn',0x87af77),
 define('mill','长风草海','LONG WIND',-205,-181,31,24,9,200,'黑麦草','亩产高，休牧后恢复快','grain','ben',0xb3be53)
].map((f,i)=>({...f,field:i+2}));
export const byField=j=>highlands[j-2];
export const highland=id=>highlands.find(f=>f.id===id);
export const farFromHome=(x,z)=>x< -38||z< -32;
export function initialRange(){
 return highlands.map((f,i)=>({left:one(f.cap*(.78+.17*roll(63+i))),last:0,watered:0}));
}
export const pastureUnits=(s,j)=>j<2?s.grass[j]:s.range[j-2].left;
export function spendGrass(s,p,j,amount){
 if(j<2){
  s.grass[j]=one(Math.max(0,s.grass[j]-amount));p.used[j]=one(p.used[j]+amount);
 }else{
  const plot=s.range[j-2];
  plot.left=one(Math.max(0,plot.left-amount));plot.last=s.day;
  p.cropped??=highlands.map(()=>0);
  p.cropped[j-2]=one(p.cropped[j-2]+amount);
 }
}
export function growthTonight(s,f){
 const plot=s.range[f.field-2];
 const rate=weatherTable[s.weather].growth;
 const rain=f.kind==='brook'?Math.max(.79,rate):rate;
 const rest=plot.last===s.day?.37:plot.last===s.day-1?.86:1.28;
 return one(Math.min(f.cap-plot.left,(f.id==='mill'?25:17)*rain*rest+(plot.watered>=s.day?12:0)));
}
export function newGrass(s){
 for(const f of highlands){
  const plot=s.range[f.field-2];
  plot.left=one(clamp(plot.left+growthTonight(s,f),0,f.cap));
 }
}
export function bestGrazing(s,v,need){
 let best=null,score=Infinity;
 for(const f of highlands){
  const left=pastureUnits(s,f.field);
  if(left<need)continue;
  const cost=Math.hypot(f.x-v.x,f.z-v.z)+49*(1-left/f.cap);
  if(cost<score){best=f;score=cost}
 }
 return best;
}
export const grassAt=v=>{
 if(!farFromHome(v.x,v.z))return null;
 for(const f of highlands)if((f.x-v.x)**2+(f.z-v.z)**2<=f.r*f.r)return f;
};
export function poolEdge(pool,x,z){
 // Break up a surveyed radius by less than one muzzle length.
 const a=Math.atan2(x-pool.x,z-pool.z),phase=pool.x*.37;
 return pool.r+.39*Math.sin(3*a+phase)+.31*Math.cos(5*a+phase)+.17*Math.sin(7*a-phase);
}
export const besidePool=v=>{
 if(!farFromHome(v.x,v.z))return null;
 for(const f of highlands){
  const a=(f.pool.x-v.x)**2+(f.pool.z-v.z)**2;
  if(a<81&&a<=(poolEdge(f.pool,v.x,v.z)+1.17)**2)return f;
 }
};
export function nearestWater(v){
 let w={x:20.7,z:-1},cost=Math.hypot(w.x-v.x,w.z-v.z);
 for(const {pool} of highlands){
  const d=Math.hypot(v.x-pool.x,v.z-pool.z);
  if(d<cost){cost=d;w=pool}
 }
 return w;
}
export const countryTitle=f=>({grain:'增重',bloom:'风味',brook:'肉汁',shade:'避暑'})[f.kind];
export function grassBenefits(c,f){
 if(!f)return;
 if(f.kind==='shade'){c.shade=true;c.calm=clamp(c.calm+7)}
 if(f.kind==='grain')c.kg=one(Math.min(790,c.kg+.8));
 if(f.kind==='brook')c.fat=one(Math.min(36,c.fat+.29));
}
export const flavourBonus=j=>j===1?11:j===0?7:byField(j)?.kind==='bloom'?18:13;
export function validRange(s){
 const field=s.range;
 if(!Array.isArray(field)||field.length!==highlands.length||!field.every((p,i)=>
   p&&Number.isFinite(p.left)&&p.left>=0&&p.left<=highlands[i].cap&&
   Number.isInteger(p.last)&&p.last>=0&&p.last<=s.day&&
   Number.isInteger(p.watered)&&p.watered>=0&&p.watered<=s.day+4))return false;
 return [s.outing,s.today.pasture,s.summary?.pasture].every(v=>v?.cropped===undefined||
    Array.isArray(v.cropped)&&v.cropped.length===highlands.length&&v.cropped.every((n,i)=>Number.isFinite(n)&&n>=0&&n<=highlands[i].cap));
}

// Plan for this rider's remaining animals. Prefer a single move that
// feeds everyone. Only fall back to a partial ration if nowhere can fit.
export function nextGrazing(s,r,report,current=null){
 if(!report.need||!report.smallest)return null;
 const full=bestGrazing(s,r,report.need);
 if(full)return full===current?null:full;
 let best=null,rank=Infinity;
 for(const f of highlands){
  if(f===current)continue;
  const amount=pastureUnits(s,f.field);
  if(amount<report.smallest)continue;
  const cost=Math.hypot(f.x-r.x,f.z-r.z)-Math.min(amount,report.need)*4;
  if(cost<rank){best=f;rank=cost}
 }
 return best;
}
