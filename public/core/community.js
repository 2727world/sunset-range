import {clamp,has} from './catalog.js';

// Storefronts face the diner from across the county road. The occupational
// address explains an arrival even on days when nobody called in a favour.
export const locals={
 tom:{x:-34,shop:'谷仓合作社',en:'GRAIN & FEED',sign:'FEED',home:'西边的红檐农舍',color:0xb84b35,
  reason:'小牛都安顿好了。我家隔着条街，香味早就飘到谷仓了。',
  hello:'天晴要把草翻两遍。哪天手上缺草，尽管过街来借。',gift:'合作社干草 · 5 份'},
 jo:{x:-24,shop:'白杨动物诊所',en:'WILLOW VET',sign:'VET',home:'诊所后院的蓝房子',color:0x347a70,
  reason:'刚给隔壁农场接生完，回诊所前来吃点热乎的。',
  hello:'过几天就该添小牛了吧？我从这儿就能看见你的围场。',gift:'上门巡诊 · 最虚弱的一头恢复 18 点健康'},
 ben:{x:-14,shop:'班尼汽修',en:'BEN’S GARAGE',sign:'AUTO',home:'修车铺二楼',color:0x365f78,
  reason:'收工了。今晚不用开车，从修车铺走过来就两分钟。',
  hello:'送货时慢一点，别把悬挂跑散了。要出远门我给你留点油。',gift:'车行结余 · 汽油 8 升'},
 lyn:{x:-5,shop:'山谷报社',en:'VALLEY NEWS',sign:'PRESS',home:'邮局后面的白屋',color:0x9b4936,
  reason:'马路对面的报社刚截稿。今天的头条我可带来了。',
  hello:'报社橱窗里那张风景照，是艾达天没亮就去蹲来的。',gift:'刊登一次小店广告 · 名气 +2'},
 sam:{x:5,shop:'七号驿馆',en:'ROUTE 7 MOTEL',sign:'MOTEL',home:'七号驿馆的长租房',color:0xb97732,
  reason:'今晚在对面的驿馆歇脚。跑了一整天，就想吃个焦边的。',
  hello:'我每回下山都认你门口那块霓虹招牌。驿馆一直给我留七号房。',gift:'捎来的早餐篮 · 芝麻包 4 个'},
 ida:{x:14,shop:'暗房照相馆',en:'GOLDEN HOUR',sign:'PHOTO',home:'河边木屋',color:0x655780,
  reason:'等洗好的相片晾干，正好过来吃一顿。窗边还空着吗？',
  hello:'太阳刚从冷杉树梢露面那会儿，白杨湾的水像金子一样。',gift:'照片换午餐 · 带走 4 份沙拉'},
 mae:{x:24,shop:'林务站',en:'PINE RANGER',sign:'RANGER',home:'瞭望塔下的护林屋',color:0x366348,
  reason:'巡完最后一条防火道，回林务站交钥匙，顺路来一份。',
  hello:'沿溪水一直往北就能看见月牙湖。找小牛时别骑马冲上去。',gift:'松针茶与点心 · 精力恢复 22，饱腹 +16'},
 ray:{x:34,shop:'山口货栈',en:'RIDGE FREIGHT',sign:'CARGO',home:'货栈旁的褐色平房',color:0x93492b,
  reason:'送完货正好赶上你开门。车就停在货栈边，吃完还得走。',
  hello:'这条路送奶怕耽搁，送陶器又怕颠。去车库看今天的运单。',gift:'货栈回程货 · 切达芝士 5 份'}
};
export const addresses=Object.keys(locals);
export const crowd=s=>s.today.contacts||[];
export const known=(s,id)=>s.village?.[id];
export const goodNeighbor=(s,id)=>!!(known(s,id)?.work&&s.regulars[id]?.visits);
export const friends=s=>addresses.filter(id=>goodNeighbor(s,id));
export const streetFair=s=>s.day%3===0&&friends(s).length>=3;
export function communityWork(s,id,reason){
 if(!has(locals,id))return;
 const f=(s.village??={})[id]??={work:0,last:0};
 if(f.last!==s.day){f.work++;f.last=s.day}
 const contacts=s.today.contacts??=[];
 if(!contacts.some(v=>v.id===id))contacts.push({id,reason});
}
export function meetAtDiner(s,id){
 const job=crowd(s).find(v=>v.id===id);
 if(job)return ({calf:'小家伙已经跟妈妈睡在一起了。今天多亏你和麦粒，这顿我来捧场！',
  drive:'我在坡上看见你和麦粒带着牛群走过来了，来给你们送一碗热汤。',
  camp:'你搭的围栏已经交给我家的夜班牧手了。安心开店，天亮我们再见！',
  muster:'我给麦粒留了块肉干。它绕到牛群背后的那一下，比我老练多了！',
  wind:'水管又能出水了。等青草长起来，带你家的牛再来。',
  lease:'看见你带牛把草地啃得正好。我来尝尝你家的手艺。',
  crossing:'小牛过公路时慢了半拍，多亏你提早停了车。今晚给我来个招牌！',
  takeaway:'中午在外头忙得走不开，收到你送的汉堡，下午干活都有劲了。今晚带了朋友过来！',
  delivery:'我托你运的货已经送到了，特地过来跟你说声谢谢。',
  stand:'早上的东西刚好卖完。今晚换我来尝尝你做的汉堡。'})[job.reason];
 if(s.today.invited===id)return '白天说好了来捧场。我把手头的活干完就过来了。';
 return locals[id]?.reason;
}
export function callOn(s,a){
 const id=a.id;
 if(!has(locals,id)||s.minute>=1340)return '邻居已经收摊了，明天再来吧';
 if(a.task==='invite'){
  if(s.today.invited)return '今天已经约过一位邻居了';
  s.today.invited=id;return '';
 }
 if(a.task!=='share')return '先跟邻居聊聊天';
 if(!goodNeighbor(s,id))return '先帮一次忙，再接待这位邻居吃顿饭';
 if(s.today.shared)return '今天已经领过邻里回礼';
 const bin=(key,n,max=100,bag=s.stock)=>{
  const give=Math.max(0,Math.min(max-bag[key],n));
  if(!give)return false;
  bag[key]+=give;return true;
 };
 if(id==='tom'&&!bin('feedStock',5,180,s))return '料仓已经装满了';
 if(id==='ben'&&!bin('fuel',8,60,s))return '油箱已满';
 if(id==='sam'&&!bin('sesame',4)||id==='ida'&&!bin('salad',4)||id==='ray'&&!bin('cheddar',5))return '仓库已经放满了';
 if(id==='lyn'&&!bin('rep',2,100,s))return '名气已经达到最高';
 if(id==='mae'){
  if(s.fatigue<=0&&s.hunger>=100)return '已经休息好了';
  s.fatigue=clamp(s.fatigue-22);s.hunger=clamp(s.hunger+16);
 }
 if(id==='jo'){
  if(!s.herd.length)return '牛舍里暂时没有牛';
  const c=s.herd.reduce((a,b)=>a.health<=b.health?a:b);
  if(!bin('health',18,100,c))return '大家都很健康，改天再来';
 }
 s.today.shared=id;
 return '';
}
export function validCommunity(s){
 const valid=id=>has(locals,id);
 if(s.village!==undefined&&(!s.village||typeof s.village!=='object'||Array.isArray(s.village)||
  !Object.entries(s.village).every(([id,v])=>valid(id)&&Number.isSafeInteger(v?.work)&&
   Number.isInteger(v.last)&&v.work>=1&&v.work<=v.last&&v.last<=s.day)))return false;
 const a=s.today.contacts;
 return (s.today.shared===undefined||goodNeighbor(s,s.today.shared)&&valid(s.today.shared))&&(s.today.invited===undefined||valid(s.today.invited))&&
  (a===undefined||Array.isArray(a)&&a.length<=8&&new Set(a.map(v=>v.id)).size===a.length&&a.every(v=>valid(v.id)&&
   s.village?.[v.id]?.last===s.day&&['calf','camp','drive','wind','muster','lease','takeaway','delivery','stand','crossing'].includes(v.reason)));
}
