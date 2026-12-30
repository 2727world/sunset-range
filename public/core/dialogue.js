import {people} from './catalog.js';
import {locals,addresses,goodNeighbor,crowd} from './community.js';
import {highlands,highland} from './country.js';
import {nearPorch,station,inviteReady,porchPoint} from './outposts.js';
import {patrons} from './letters.js';
import {grazingNote} from './lease.js';
import {lostNotice} from './stray.js';
import {dist} from './range.js';
import {jobInfo} from './trailguide.js';

const chatter={
 jo:['我听见小牛叫了两声，倒像是在问路。你家那几头，今天有谁走在最后？','幼犊先留栏喂奶。临产前一天就别在山里过夜了，我得能找得到你们。'],
 tom:['听，风打在谷仓顶上像下雨。牛倒是不急，嚼完这一口才肯回头。','想接控草的活儿，早上先别喂干草。饱肚子的牛看见再嫩的草也懒得低头。'],
 ray:['路边那家店的霓虹灯，是跑夜路的人认家的记号。','车快到交叉口就收油。遇见牛过街先停车，货送到了我再给你算运费。'],
 mae:['早上数过三只鹿。等你忙完手上的活，去林缘看看有没有新脚印。','夏天带牛去松林里待一会儿。树荫底下凉快，等它们歇好了再出发。'],
 lyn:['你家麦粒又追着我的送报车跑了。哪天让它上个头版？','在牧场按 P 举相机，先读清我今天要的画面。拍到牛低头吃草那一瞬才叫漂亮。'],
 ida:['我喜欢看牛尾巴扫过草尖，拍得再清楚，也拍不到那股青草味。','山脊上有野花。记得别让你的马挡住牛，去侧面找个角度。'],
 ben:['有人说风车响得像旧皮卡。我拿扳手敲了半天，才发现是只啄木鸟。','修分水箱就从进水口往外接，两个出口都得通。看见漏水的管口，再转一下。'],
 sam:['七号房的窗正对着你家的招牌。半夜饿醒，想装没看见都难。','菜园里有熟菜时记得给驿馆留一点，选卖给驿馆就行。']
};
export function resident(id){return highlands.find(f=>f.neighbor===id)}
export function topicFor(s,id){
 const n=lostNotice(s),g=grazingNote(s);
 if(n.who===id&&!s.today.reunited)return 'calf';
 if(g?.who===id&&!g.done)return 'lease';
 return resident(id)?'wind':null;
}
// The owner of a lost animal can live a long way from the place it
// was last seen. Give a name, a real address and a separate work site.
export function contacts(s,key,field,seat=0){
 const p=s.outing,r=p?.riders[seat],job=jobInfo(s,key,field,seat);
 const busy=p&&((p.seek&&p.seek.mode!=='home'&&p.seek.seat===seat)||r.race||r.cut||r.picnic||r.hello);
 return addresses.map(id=>{
  const data=people[id],f=resident(id),post=f&&station(f);
  const close=!!(r&&post&&nearPorch(post,r));
  const open=p?s.minute<1380:s.minute<1340;
  const distance=r&&post?Math.round(dist(r,porchPoint(post,seat))):null;
  const place=p?(post?f.title+' · '+post.name:'七号街 · '+locals[id].shop):'七号街 · '+locals[id].shop;
  const location=!open?'已打烊':close?'就在眼前':p&&!f?'回镇再找':busy?'先结束互动':r?'带路 '+distance+' 米':'去店门口';
  const goal=job.who===id;
  const task=goal?job:topicFor(s,id)==='calf'?jobInfo(s,'calf',null,seat):null;
  const message=task?.key==='calf'&&!task.done?'小牛走失在'+highland(task.field).title:goal?'当前牧务 · '+job.title:'';
  return {id,name:data.name,job:data.job,shop:locals[id].shop,place,location,field:f?.id,close,goal,message,
   canVisit:!!(open&&(!p||post&&!busy)),task:task?.key};
 }).sort((a,b)=>Number(b.goal)-Number(a.goal)||Number(b.close)-Number(a.close));
}
export function salutation(s,id,here){
 const n=lostNotice(s),f=resident(id),job=crowd(s).find(q=>q.id===id);
 const visits=s.regulars[id]?.visits||0;
 if(f&&s.today.porch===f.id)return '便签给你啦。回店翻开食客来信，选「'+patrons[id].title+'」，咱们晚饭见。';
 if(job)return ({
  calf:'它又贴着妈妈走了。麦粒也辛苦了，替我给它挠挠耳朵。',
  muster:'全进栏了！我把工钱放进你账里。麦粒守住侧翼的样子，真像个老牧手。',
  wind:'听见没？水顺着管子到了草场。下回带牛来，草能长到你靴筒上。',
  lease:'草留得刚刚好，工钱已经结清。要是今晚开店，我也来尝尝。',
  drive:'转弯那几次我都看到了。把这一大群平平安安送过来，辛苦了。',
  camp:'夜栏交给我吧，你回店忙。等天亮，牛群还在这里。',
  takeaway:'午餐收到了。那会儿忙得走不开，有你这顿热饭可真好。'
 })[job.reason]||'白天那趟活儿帮了我大忙，辛苦你了。';
 if(s.today.invited===id)return '说好了今晚去店里。我收工就过街，等我啊。';
 if(here&&f&&inviteReady(s,f))return s.today.porch?'听说你今晚有约了。坐一会儿再赶路吧。':station(f).line;
 if(n.who===id&&!s.today.reunited)return n.name+'没跟上大群，我最后在'+highland(n.field).title+'见过它。能借麦粒的鼻子用用吗？';
 if(goodNeighbor(s,id))return '老朋友，算上之前的 '+visits+' 顿饭，我都快把你家菜单背下来了。今天要帮什么忙？';
 return here?chatter[id][0]:locals[id].hello;
}
export function talkLines(s,id,topic,seat=0,town=false,key=topicFor(s,id)){
 if(!Object.hasOwn(locals,id))return;
 const f=resident(id),r=s.outing?.riders[seat],post=f&&station(f);
 const here=!!(post&&r&&nearPorch(post,r)&&s.minute<1380),atStreet=town&&s.minute<1340;
 const work=key&&jobInfo(s,key,f?.id,seat);
 const task=work?.who===id?work:null;
 const job=topic==='dinner'&&f?jobInfo(s,'letter',f.id,seat):task;
 const place=here?post.name:atStreet?locals[id].shop:'牧场电台';
 let line=salutation(s,id,here);
 if(topic==='dinner'){
  if(here&&s.today.porch===f.id)line=salutation(s,id,here);
  else if(s.today.invited===id)line='那今晚就说好了。'+patrons[id].line;
  else line=patrons[id].line+(here&&!s.today.porch&&!inviteReady(s,f)?' 先在附近放牧，或者帮我做件事。我给你写便签。':'');
 }
 if(topic==='tip')line=chatter[id][1];
 if(topic==='life')line=chatter[id][0];
 if(topic==='where')line=f?'在镇上就去七号街的'+locals[id].shop+'。出牧时来'+f.title+'的'+post.name+'，我在门廊等你。':'过马路来七号驿馆，门口就能见到我。';
 if(topic==='work'&&task){
  line=task.detail;
  if(!task.blocked&&!task.done&&!task.i){
   const n=lostNotice(s),g=grazingNote(s);
   if(key==='calf'&&!s.outing?.seek){
    line='我家的'+n.name+'在'+task.where+'走散了。记住这几个特征，'+n.hint+'。'+
     (task.act==='searchCalf'?'你到地方了，叫麦粒闻闻蹄印。':'带麦粒去草地上找，找到后送回它妈妈身边。');
   }
   if(key==='lease'&&task.act&&g)line='不用专程来找我。带 '+g.min+' 头牛到'+task.where+'吃饱，记得让全群喝足水。归栏或搭好夜栏，我就把 $'+g.pay+' 给你。';
   if(key==='pen')line='我在'+task.where+'给你留了收牛栏。让麦粒绕到牛后头，你站在侧面看着门，别惊了它们。';
   if(key==='wind')line=task.act==='pumpBox'?'就是这儿。打开水箱，把水接到两个喷头，最后再开阀。':'我这边的草根都干了。去'+task.where+'找风车，走到塔底就能打开分水箱。';
   if(key==='letter')line='等你帮我放过牛、收过牛或修好风车，就来'+post.name+'拿便签吧。回店在「食客来信」里给我留座。';
  }
  if(key==='calf'&&task.done)line='我看见'+lostNotice(s).name+'跟在妈妈后头了。工钱收到了吧？替我摸摸麦粒！';
  if(key==='lease'&&task.done)line='草压下去了，工钱也结清了。下回我还找你。';
 }
 return {id,name:people[id].name,job:people[id].job,field:f?.id,here,atStreet,place,line,task:job,
  note:here&&!s.today.porch&&inviteReady(s,f)&&s.outing.opened!=null,
  invite:atStreet&&!s.today.invited,work:!!task};
}
