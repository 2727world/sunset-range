import {highland,highlands} from './country.js';

// Positions leave the livestock lanes open, including the runs between
// neighbouring plots. Local +Z is the porch looking towards its pasture.
const sites=[
 [-66,-106,'巡诊小屋','WILLOW VET','妈妈和小牛都好。我把今晚想吃的写在背面了。'],
 [-256,-66,'燕麦谷仓','OAT BARN','新打的燕麦堆满了仓。收工要吃个有分量的。'],
 [-365,-169,'山口中转站','MESA EXPRESS','最后一班车刚走。趁下个车队到之前，咱们吃一口。'],
 [-132,-204,'防火瞭望塔','PINE WATCH','山里一缕炊烟也看得见。今晚能不能让我闻见炭火香？'],
 [-320,-323,'山脊暗房','ALPINE FILM','山顶的光只等人一小会儿。我想拍下你家拉丝的芝士。'],
 [-41,-341,'湖畔报亭','LAKE PRESS','明天的版面留了一块，等你把手作的两层薄饼端上来。'],
 [-238,-204,'风车修理棚','WIND WORKS','风车的轴承转起来了。今晚试试双份芝士，里面也藏一层。']
];
export const outposts=highlands.map((f,i)=>{
 const [x,z,name,sign,line]=sites[i];
 const yaw=Math.atan2(f.x-x,f.z-z);
 return {x,z,yaw,name,sign,line,id:f.id,owner:f.neighbor,r:4.85};
});
export const station=f=>outposts[f.field-2];
export function porchPoint(t,seat=0){
 const u=Math.sin(t.yaw),v=Math.cos(t.yaw),x=[-.87,2.42,-4.03,5.58][seat],z=8.07;
 return {x:t.x+x*v+z*u,z:t.z+z*v-x*u};
}
export function nearPorch(t,r){
 const x=r.x-t.x,z=r.z-t.z;
 const d=x*Math.sin(t.yaw)+z*Math.cos(t.yaw);
 return d>=4&&d<=12.44&&x*x+z*z<13.4**2;
}
export const whichPorch=r=>outposts.find(o=>nearPorch(o,r));
export const tableGuest=s=>highland(s.today?.porch)?.neighbor;
export const mealExtra=(s,id)=>tableGuest(s)===id?6:0;
export function inviteReady(s,f){
 const k=f.field-2;
 return !!(s.today.reunited===f.id||s.range[k].last===s.day||s.range[k].watered>=s.day||s.trailBook?.[f.id]||
  s.dogBook?.[f.id]||s.village?.[f.neighbor]?.work);
}
export function collectNote(s,r,id){
 const f=highland(id);
 if(!f||s.outing.opened==null||!nearPorch(station(f),r))return '要到门廊当面收下便签';
 if(s.today.porch)return '今天已经从牧站带回一封便签';
 if(!inviteReady(s,f))return '先领牛来这里吃草，或帮忙收牛、找牛、修风车';
 if(s.minute>=1380)return '今天来不及开店了，明天再来吧';
 // A third choice in the inbox. Never disturb a pre-existing reservation.
 s.today.porch=f.id;
 return '';
}
