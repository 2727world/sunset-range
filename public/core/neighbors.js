import {crowd} from './community.js';
import {people,roll} from './catalog.js';

// The two ways of keeping a promise are ordinary actions in the simulation.
// No second source of truth, timers, extra orders, money or client claims.
export const neighbors={
 sam:{
  gift:'七号公路牌',ask:'以前跑夜车，天一亮就看见我爸在坡上喂牛。你家的牛爱吃什么？',
  ways:['让牛在草坡吃到鲜草，全群归栏','亲手喂完两头牛'],
  check:s=>[s.today.pasture?.full&&s.today.pasture.fresh,s.today.handFed>=2],
  answer:['远远看见你把吃饱的牛都带回来了。跟我爸当年的步子一样慢。','听说你一头一头地喂。牛记得那双递草的手，我小时候也试过。'],
  note:'陪我跑过四十万公里的小牌子。挂这儿，夜班的兄弟就知道家在哪儿了。'
 },
 jo:{
  gift:'初生铜铃',ask:'下次给小牛喂奶时替我看看胃口。大牛也一样，肯让你摸脑袋才算安心。',
  ways:['亲手喂完一头未满三个月的小牛','在山谷抚摸两头不同的牛'],
  check:s=>[s.herd.some(c=>c.age<3&&c.fed&&!c.manger),s.today.petted?.length>=2],
  answer:['你喂的那头小家伙胃口不错吧？第一瓶奶喝得好，我就放心了。','肯把额头放进你手心的牛，听诊的时候也会乖一些。'],
  note:'我接生的第一头小牛戴过这只铃。愿你每个春天都听见这样的声音。'
 },
 ray:{
  gift:'红色小皮卡',ask:'货厢最后那两根绑带，可比踩油门难学。哪天你也来搭把手？',
  ways:['开车完成一趟送货','帮邻场装完车并拉紧绑带'],
  check:s=>[s.today.freight,s.today.packed],
  answer:['山口的弯你也开过啦！遇见对向车，慢一点就好。','那车货一捆都没松。我们这行最怕下坡时听见后头响。'],
  note:'第一趟长途我开的就是这款皮卡。儿子说，该给它找个固定车位了。'
 },
 ida:{
  gift:'双眼相机',ask:'我等一张好照片，有时候得在草里蹲一上午。你在山谷拍过谁？',
  ways:['拍一张能登报的牧场照片','在手记收录一次野生动物观察'],
  check:s=>[s.today.picture,s.today.finds?.length],
  answer:['报上那张照片，光落在草尖上，真好。你等了多久？','见到野生的小家伙啦？学会在它们面前停下，照片就有了。'],
  note:'我用这台老相机拍下了小镇的第一场雪。取景器里藏着整个山谷。'
 },
 tom:{
  gift:'满载草车',ask:'我家牛挑床，非得是晒透的新草。你家的草是自己收的吗？',
  ways:['在草田收一捆草','清完牛舍并铺好新草'],
  check:s=>[s.today.bales,s.today.mucked],
  answer:['风吹过你家草田，连我这儿都闻到新草味了。','今晚牛舍铺得松松的。舒服的床，牛可比咱们更懂。'],
  note:'照爷爷的旧草车削出来的，轮子还能转。咱们两家共用过它好多年。'
 },
 mae:{
  gift:'松林搪瓷壶',ask:'巡山最好的时刻？跟狗跑累了，坐在山脊喝口热茶。你也该歇一歇。',
  ways:['在山脊喝一次茶','让麦粒接到两次飞盘'],
  check:s=>[s.today.tea,s.today.dogPlay?.caught>=2],
  answer:['山脊的风凉吧？那儿喝的茶，放凉了也甜。','麦粒接盘时耳朵一竖，我在瞭望塔上都认得出来。'],
  note:'这把壶在瞭望塔陪我熬过七个冬天。下次轮到你请我喝茶。'
 },
 ben:{
  gift:'车库活塞',ask:'好的铁板也要像发动机一样养。哪天让我看看你保养的炉子，或者自己绞的肉。',
  ways:['当天绞出至少 500 克肉馅','刮净烤台并紧好两颗螺栓'],
  check:s=>[s.today.made>=500,s.today.repaired],
  answer:['听见绞肉机匀匀地转，跟我车库里的老机器一样动听。','这炉子收拾得真漂亮。干净的铁板，受热才匀。'],
  note:'报废的第一台发动机里拆下来的，打磨了三晚。就摆在你那口铁板旁吧。'
 },
 lyn:{
  gift:'山谷号外',ask:'我在找一条马背上的新闻。是选手绕桶更难，还是把牛送进花甸更难？',
  ways:['完成一圈零碰桶的绕桶赛','骑马把一头牛温和赶入花甸'],
  check:s=>[s.today.barrels?.clear,s.today.herded?.length],
  answer:['三只桶都没碰！标题想好了，就叫《风从马蹄边擦过去》。','比跑得快更难的是慢下来，等牛自己进花甸。这才是好故事。'],
  note:'刚出印厂的第一份号外。头版是你的牧场，背面是咱们这家小店。'
 }
};
export const neighborsList=Object.keys(people);
export const promiseOf=(s,id)=>s.regulars[id]?.promise;
export const giftCount=s=>neighborsList.filter(id=>promiseOf(s,id)?.gift).length;
export function progress(s,id){
 const q=promiseOf(s,id);
 if(!q||s.day<=q.met)return -1;
 if(q.ready)return q.route;
 return neighbors[id].check(s).findIndex(Boolean);
}
export function readyToVisit(s,id){
 const q=promiseOf(s,id);
 return !!q&&!q.gift&&progress(s,id)>=0;
}
export function rememberWork(s){
 for(const id of neighborsList){
  const q=promiseOf(s,id);
  if(!q||q.ready)continue;
  const route=progress(s,id);
  if(route>=0)Object.assign(q,{route,ready:s.day});
 }
}
export function conversation(s,regular,r){
 if(!r.accepted||r.score<70)return;
 const q=regular.promise;
 if(!q){
  regular.promise={met:s.day};
  r.story='met';
 }else if(q.ready&&!q.gift){
  q.gift=s.day;r.story='gift';
 }
}
// Reserve the actual table first. Then the advertised walk-in, then pending
// visits, oldest first. Fill from the least recently served neighbors. Save the
// complete line at opening: ratings and depletion never reshuffle people.
export function featuredGuest(s){
 if(s.day===1)return 'sam';
 if(s.day%5===0)return 'lyn';
 if(s.day===2||s.day%4===0&&s.regulars.ben?.house)return 'ben';
}
export function guestLine(s,n){
 const first=s.today.letter?.id||(s.today.group?'ray':s.today.radio?.id),line=[];
 const add=id=>{if(id&&!line.includes(id))line.push(id)};
 add(first);add(featuredGuest(s));add(s.today.invited);
 const wait=id=>promiseOf(s,id)?.ready||s.day;
 const last=id=>s.regulars[id]?.day||0;
 const rest=s.day===1?['sam','jo','tom','mae','ray','lyn','ida','ben']:
  neighborsList.slice().sort((a,b)=>last(a)-last(b)||
    roll(s.seed+s.day*251+neighborsList.indexOf(a)*1877)-roll(s.seed+s.day*251+neighborsList.indexOf(b)*1877));
 rest.filter(id=>readyToVisit(s,id)).sort((a,b)=>wait(a)-wait(b)).forEach(add);
 crowd(s).forEach(v=>add(v.id));
 rest.forEach(add);
 // On the busiest nights two walk-ins can come back, never the reserved
 // table's guest or someone who is still seated from the last few orders.
 return [...line,...line.slice(first?1:0,(first?1:0)+2)].slice(0,n);
}
export function validPromise(q,day){
 if(q===undefined)return true;
 if(!Number.isInteger(q?.met)||q.met<1||q.met>day)return false;
 if(q.ready===undefined)return q.route===undefined&&q.gift===undefined;
 return Number.isInteger(q.ready)&&q.ready>q.met&&q.ready<=day&&(q.route===0||q.route===1)&&
  (q.gift===undefined||Number.isInteger(q.gift)&&q.gift>=q.ready&&q.gift<=day);
}
export function validLine(d){
 if(d.line===undefined)return true;
 const a=d.line;
 return Array.isArray(a)&&a.length===d.orders&&a.every(id=>neighborsList.includes(id))&&
  (!d.radio||a[0]===d.radio.id)&&(!d.group||a[0]==='ray')&&(!d.letter||a[0]===d.letter.id)&&
  new Set(a.slice(0,8)).size===Math.min(8,a.length)&&a.every((id,i)=>i<8||i-a.indexOf(id)>=6&&id!==a[i-1]);
}
