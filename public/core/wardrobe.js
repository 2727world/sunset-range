import {collection} from './wildlife.js';
import {topMedal} from './barrels.js';

// Stable indices are used on the wire and in v1 saves. The first four also
// match the original farmhands, so an older room keeps its familiar faces.
export const hats=['牧场帽','棒球帽','不戴帽'];
export const looks=['络腮胡','雀斑眼镜','短髭','黑长发','浓须','赤褐卷发','细框胡须','长发眼镜'];
export const threads=[
 // name, vest, plaid, hat, apron, piping, embroidery, unlock, target, measure
 ['赤岩',0xa05932,0x567780,0x67422c,0x73322b,0xf0c48c],
 ['海松',0x325059,0x9a3725,0x99542e,0x176054,0xf9ca8c],
 ['蓝岭',0x375367,0x8a673b,0x30445e,0x344768,0xc4e5f0],
 ['陶红',0x773829,0x286359,0x774329,0x79362e,0xffdeab],
 ['长风',0x207260,0xe0b65c,0xe4c18b,0x27554f,0xffde92,'peak','带牛群吃饱喝足再归栏',1,s=>s.totals.outings],
 ['麦香',0xd7953e,0x345142,0x8c4f2a,0xaf6324,0xfff4cc,'wheat','清完牛舍，铺回新草',1,s=>s.totals.barns],
 ['丰收',0x6c7939,0xd95835,0xbf713a,0x5a652d,0xffec9d,'sprout','采收自种蔬菜',12,s=>s.totals.picked],
 ['老位置',0xa5253e,0xf2ce9d,0x362327,0x982537,0xffe5a5,'heart','让同一位客人满意两次',2,s=>Math.max(0,...Object.values(s.regulars).map(r=>r.visits||0))],
 ['林间来信',0x344168,0xb57741,0x463852,0x414d73,0xf6cd78,'antlers','拍齐四种野生动物',4,s=>collection(s).found],
 ['疾驰',0x383144,0x914765,0x211d2b,0x432d52,0xffcd65,'shoe','在任一绕桶路线摘金',1,s=>Number(Object.values(s.bestRuns||{}).some(r=>topMedal(r)===3))],
 ['麦粒搭档',0x557ea3,0xededcb,0xc4a161,0x304261,0xffe1a3,'paw','和麦粒完成飞盘接球',6,s=>s.totals.catches],
 ['炉火',0x472322,0xaa3523,0x422622,0xa42c21,0xffad54,'flame','售出自养牛肉汉堡',8,s=>s.totals.own]
].map(([name,vest,shirt,hat,apron,trim,icon,goal='',target=0,measure])=>({name,vest,shirt,hat,apron,trim,icon,goal,target,measure}));

const within=(v,n)=>Number.isInteger(v)&&v>=0&&v<n;
const originals=Array.from({length:4},(_,i)=>Object.freeze({face:i,hat:0,coat:i}));
export const appearance=(s,seat=0)=>s.outfits?.[seat]??originals[seat];
export const sameClothes=(a,b)=>a.face===b.face&&a.coat===b.coat&&a.hat===b.hat;
export function goalProgress(s,i){
 const item=threads[i];
 const old=s.keepsakes?.includes(i)===true;
 const amount=old?item.target:Math.min(item.target,item.measure?.(s)||0);
 return {amount,goal:item.goal,target:item.target,unlocked:amount>=item.target,old};
}
export const earned=s=>threads.flatMap((v,i)=>v.icon&&goalProgress(s,i).unlocked?[i]:[]);
export const clothingGuard=(s,i)=>{
 const v=appearance(s,i);return [v.face,v.hat,v.coat].join('/');
};
const valid=v=>v&&within(v.face,looks.length)&&within(v.hat,hats.length)&&within(v.coat,threads.length);
export function wear(s,a,seat){
 const v={face:a.i,hat:a.style,coat:a.id};
 if(!within(seat,4)||!valid(v))return '请选择衣橱里的款式';
 if(!goalProgress(s,v.coat).unlocked)return '这件纪念工装还没解锁，可以先试穿';
 s.outfits??=originals.slice();
 s.outfits[seat]=v;
 return '';
}
// Reopening a bankrupt farm carries the handmade souvenirs, never cash,
// livestock, recipes, records or economic benefits over to the next run.
export function keepClothes(next,s){
 const past=earned(s);
 if(past.length)next.keepsakes=past;
 if(s.outfits)next.outfits=s.outfits.map(v=>({...v}));
}
export function validClothes(s){
 const a=s.keepsakes,b=s.outfits;
 if(a!==undefined&&(!Array.isArray(a)||a.length>threads.length-4||new Set(a).size!==a.length||
   !a.every(i=>within(i,threads.length)&&threads[i].icon)))return false;
 return b===undefined||Array.isArray(b)&&b.length===4&&Array.from(b).every(v=>valid(v)&&goalProgress(s,v.coat).unlocked);
}
