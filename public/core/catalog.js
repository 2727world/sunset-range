// Fictional suppliers and balance data. A breed is distinct from the origin of a lot.
export const clamp=(x,min=0,max=100)=>Math.min(max,Math.max(min,x));
export const one=x=>Math.round(x*10)/10;
export const sum=xs=>xs.reduce((a,b)=>a+b,0);
export function roll(n) {
  n=Math.imul(n^(n>>>16),0x7feb352d);
  n=Math.imul(n^(n>>>15),0x846ca68b);
  return ((n^(n>>>16))>>>0)/4294967296;
}
export function pick(items,n){return items[Math.floor(roll(n)*items.length)]}
export const idName=(s,n=14)=>String(s??'').trim().replace(/[\x00-\x1F<>]/g,'').slice(0,n);
export const has=(obj,key)=>typeof key==='string'&&Object.hasOwn(obj,key);
export const names=(list,key='id')=>Object.fromEntries(list.map(o=>[o[key],o]));
// Potential marbling, growth, adaptability to heat and purchase prices are game parameters.
export const breeds=names([
  ['angus','黑安格斯','蒙大拿 · 比格霍恩','牛油、烤榛子',83,1.07,61,260,'#362e29'],
  ['hereford','赫里福德','得州 · 潘汉德尔','干草、烤肉',71,1.12,72,235,'#99422a'],
  ['aka','美国和牛杂交','爱达荷 · 蛇河谷','焦糖、奶油',91,.91,60,390,'#504237'],
  ['wagyu','黑毛和种','日本 · 宫崎','甜脂、黄油',99,.76,55,560,'#2d2926'],
  ['shorthorn','短角牛','阿根廷 · 潘帕斯','青草、胡椒',69,1.09,69,285,'#91503a'],
  ['brahman','婆罗门','澳洲 · 昆士兰','草香、矿物',56,1.02,95,300,'#c1b5a3'],
  ['charolais','夏洛莱','法国 · 勃艮第','干净、扎实',64,1.25,66,330,'#e8cfb0'],
  ['simmental','西门塔尔','瑞士 · 西门谷','坚果、红肉',76,1.17,53,305,'#b87036'],
  ['highland','高地牛','苏格兰 · 斯凯岛','麦芽、野草',73,.88,37,315,'#bc6a2a'],
  ['hanwoo','韩牛','韩国 · 江原道','谷物、甜香',89,.93,61,425,'#b6844f']
].map(([id,name,origin,taste,marble,gain,heat,cost,coat])=>({id,name,origin,taste,marble,gain,heat,cost,coat})));
export const cuts=names([
  ['chuck','肩胛',19,1,'肉味扎实'],['brisket','牛胸',26,1.1,'浓缩肉香'],
  ['rib','牛小排',31,1.4,'丰厚油花'],['loin','西冷',10,1.55,'细嫩瘦肉'],
  ['flank','侧腹',13,.98,'粗纤维'],['tallow','牛脂',94,.6,'调整肥瘦']
].map(([id,name,fat,price,taste])=>({id,name,fat,price,taste})));
export const formulas=[
  {name:'公路经典',mix:[60,25,15,0,0,0],grind:6},
  {name:'篝火粗绞',mix:[25,35,5,25,10,0],grind:8},
  {name:'落日脆边',mix:[35,20,10,20,10,5],grind:4},
  {name:'山谷瘦选',mix:[30,0,0,45,25,0],grind:5}
];
export const styles=names([
  ['house','经典手拍',140,14,false,'手拍成饼，适合保留粗绞颗粒'],
  ['smash','薄脆压堡',90,17,true,'下锅后用铲背压出薄边'],
  ['thick','厚切肉堡',200,22,false,'厚饼受热较慢，适合加盖'],
  ['fire','炭烤肉堡',160,16,false,'在铸铁烤网上留下炭烤纹路'],
  ['okla','洋葱压堡',100,17,true,'放生洋葱丝一同压煎'],
  ['stuff','流心夹心',170,19,false,'包入一片切达，芝士在中心融化'],
  ['melt','黑麦煎堡',135,13,false,'黄油烤黑麦吐司，搭配炒洋葱']
].map(([id,name,g,mm,press,info])=>({id,name,g,mm,press,info})));
export const pantry={
  bun:{potato:'土豆包',sesame:'芝麻包',brioche:'布里欧修',rye:'黑麦吐司',whole:'全麦包',wrap:'生菜包'},
  cheese:{american:'美式芝士',cheddar:'切达',swiss:'瑞士芝士',blue:'蓝纹',jack:'胡椒杰克',gouda:'高达',mozz:'莫扎里拉'},
  veg:{lettuce:'生菜',tomato:'番茄',pickle:'酸黄瓜',onion:'紫洋葱',grilled:'焦糖洋葱',pepper:'墨西哥椒',bacon:'培根',egg:'煎蛋',avocado:'牛油果',mushroom:'蘑菇',slaw:'卷心菜丝'},
  sauce:{mustard:'黄芥末',ketchup:'番茄酱',mayo:'蛋黄酱',ranch:'牧场酱',bbq:'烧烤酱',chili:'烟熏辣酱',honey:'蜂蜜芥末',garlic:'蒜香酱',houseSauce:'自制酱'},
  side:{fries:'薯条',rings:'洋葱圈',salad:'沙拉',cola:'可乐',lemon:'柠檬汽水',orange:'橙子汽水',tea:'红茶',corn:'玉米脆棒'}
};
export const labels={...Object.assign({},...Object.values(pantry)),salt:'海盐',black:'黑胡椒',meat:'肉饼'};
export const section=id=>Object.keys(pantry).find(k=>has(pantry[k],id));
// Buy by the case, cost each serving at the same unit price.
export const caseCost=id=>({bun:9,cheese:6,veg:5,sauce:3,side:9}[section(id)]??0);
export const costOf=id=>caseCost(id)/6;
export function refill(stock){
 const ids=Object.keys(stock).filter(k=>stock[k]<4&&caseCost(k));
 return {ids,cost:sum(ids.map(caseCost))};
}
export const traits={bark:'偏爱焦香',juice:'在意多汁',fast:'赶时间',source:'讲究肉源',feel:'看重搭配',smoke:'喜欢炭香'};
export const people=names([
  ['sam','山姆','夜班司机','bark','跑了五小时山路，闻到你家铁板的味道就停下了。'],
  ['jo','乔伊','镇上兽医','source','今天是牧场自己的牛肉吗？我想尝尝。'],
  ['ray','雷蒙','货运司机','fast','我得赶在天黑前过山口，麻烦快一些。'],
  ['ida','艾达','公路摄影师','feel','喜欢配菜带点酸，别让酱盖住肉味。'],
  ['tom','汤姆','隔壁的牧场主','juice','我喜欢咬下去还有肉汁的那种。'],
  ['mae','梅','巡山员','smoke','今天有带点烟火味的吗？'],
  ['ben','班尼','汽修师','juice','今晚就吃你推荐的，让我尝尝店里的招牌。'],
  ['lyn','琳','当地报社编辑','feel','我在写公路餐厅专栏，今天想坐在窗边。']
].map(([id,name,job,trait,line])=>({id,name,job,trait,line})));
export const weatherTable=names([
  ['clear','晴朗',21,1,1,1],['wind','大风',16,.82,1.1,.97],
  ['rain','阵雨',12,1.35,.72,.76],['heat','热浪',37,.53,1.57,.9],['frost','霜冻',-2,.24,.85,.92]
].map(([id,name,temp,growth,water,demand])=>({id,name,temp,growth,water,demand})));
export const rations=names([
  ['pasture','自由放牧',.83,0,1.5,'亲自开门放养，在草坡采食，提升草饲风味'],
  ['hay','优质干草',.94,1,1,'不消耗鲜草，适合轮休草场'],
  ['mix','草谷混饲',1.12,2,.6,'平衡增重和油花'],
  ['grain','谷物育肥',1.2,3,.2,'油花潜力高，突然换料会增加压力']
].map(([id,name,growth,units,grass,info])=>({id,name,growth,units,grass,info})));
export const upgrades=names([
  ['pump','浮球饮水槽',130,'每天早上自动给在家牛只补满饮水'],
  ['awning','牧场遮阳棚',165,'减少热浪产生的压力'],
  ['silo','自动饲喂机',240,'收工时为未进食的断奶牛补干草，优先使用自收干草。可在牛舍关闭'],
  ['cold','低温熟成柜',330,'鲜肉额外保存 6 天，可延长熟成'],
  ['stove','加厚铸铁板',180,'下肉时温降更小，升温更快'],
  ['chairs','加设吧台椅',210,'每晚多接待一位顾客'],
  ['sign','路边霓虹灯',135,'名气和晚餐需求提升'],
  ['solar','后备电源',270,'暴雨时保护冷库，每日少付 4 美元'],
  ['field','扩建围场',350,'牛群上限提高到 16 头，牧草生长更快']
].map(([id,name,price,info])=>({id,name,price,info})));
export const seasons=['春','夏','秋','冬'];
export function dateOf(day){return {year:Math.floor((day-1)/112)+1,season:seasons[Math.floor((day-1)/28)%4],date:(day-1)%28+1}}
export function clock(minute) {
  const n=Math.floor(minute);
  return String(Math.floor(n/60)%24).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
}
