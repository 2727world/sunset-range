import {atDesk,passOffer,program,fieldTrack} from '../core/relay.js';
import {soundscapes,sampleBonus} from '../core/soundwalk.js';
import {labels,section,people} from '../core/catalog.js';
import {stories} from '../core/stories.js';
import {signal,tasting,flavors,faceName,toneName,toneList,recipeText,minBroadcast} from '../core/radio.js';
import {button as b,iconBtn as ib,esc,ico,money,tip} from './kit.js';
import {spoken} from './speech.js';

const rerun=s=>s.ticket.rerun?s.tapes?.[s.ticket.person+s.today.radio.rerun]:null;
const carryInfo=s=>{
 const link=atDesk(s.today,s.ticket.id);
 if(!link.via)return '';
 return '<div class="carry-caption">接力 '+(s.ticket.id+1)+'/3　从'+people[link.from].name+'的汉堡接过「'+toneName(link.via)+'」，再多拿 $'+4*s.ticket.id+'。</div>';
};
export function airWelcome(s){
 const member=stories[s.ticket.person],tape=rerun(s);
 return '<div class="night-welcome"><b>'+ico('Radio',15)+' '+member.title+'</b>'+carryInfo(s)+
 (tape?'<div>复刻「'+esc(tape.title)+'」　'+esc(recipeText(tape.recipe))+'</div>':'')+
 member.paths.map((path,i)=>'<span><em>'+faceName(i)+'</em>'+toneList(path)+'</span>').join('')+
 '<small>做其中一面即可。自选面包和牛肉，'+minBroadcast+' 分起收录。点小票上的口味查看用料。</small></div>';
}
function suggestions(s,key,view){
 const k=s.k,pans=k.pans.filter(Boolean),count=view.layers.length;
 const kitchen=flavors[key],bread=k.toast?.type||s.ticket.bun;
 const pan=pans.some(m=>!m.cheese&&!m.lid);
 const picks=(key==='stretch'?flavors.cream[2].filter(x=>section(x)==='cheese'):kitchen[2]).map(id=>{
  const bun=section(id)==='bun',isCheese=section(id)==='cheese';
  const used=bun?!!view.bun||k.toast:isCheese?pans.some(p=>p.cheese===id)||view.layers.includes(id):view.layers.includes(id);
  const enabled=!used&&!!s.stock[id]&&(!isCheese||pan||key!=='stretch')&&(bun||count<4);
  return b(bun?'quick/'+id:'airAdd/'+id,(isCheese&&pan?'热铺 ':'')+labels[id]+(s.stock[id]?'':' · 缺'),'','air-plus',!enabled);
 });
 if(key==='pepper')picks.push(b('airSeason/black','磨黑胡椒','Plus','air-plus',!pans.some(p=>!p.lid&&!p.pepper)));
 if(key==='sweet')picks.push(b('airSeason/onion','铁板洋葱','Plus','air-plus',!pans.some(p=>!p.lid&&!p.onions)||!s.stock.onion));
 if(key==='toast'){
  if(!view.bun&&bread!=='wrap')picks.push(b('airToast',k.toast?'从烘架取回':labels[bread]+'送烘架','','air-plus',!k.toast&&!s.stock[bread]));
  if(view.bun||bread==='wrap')picks.push(b('category/bun','查看可烤面包','Sandwich','air-plus'));
 }
 const rel=pans.length?'':'先把肉饼下锅。';
 const action=key==='pepper'?rel+'调料在煎台上。':key==='stretch'?(pan?'点芝士直接铺在肉饼上。':rel+'揭开盖子，或把芝士放在热肉旁。'):
  key==='toast'&&view.bun?'已放面包，换底前需要先撤回上面的食材。':'';
 return '<div class="taste-picks"><p>'+kitchen[1]+'。'+action+'</p><div>'+picks.join('')+'</div></div>';
}
function instructions(s,view){
 if(view.excess)return '已超量。最多两块肉、四份夹层，别放重复的夹层。';
 if(view.mixed)return '两面都齐了！撤一味，只保留一面。';
 if(!view.bun)return s.k.toast?'面包正在烤。取回盘中，再放夹层。':'先放面包底。点下面的口味，自选食材。';
 if(!view.meat.length)return s.k.pans.some(Boolean)?'煎台上的味道要随肉饼装盘才算。':'点煎台下锅，做一种你喜欢的肉饼。';
 if(view.cut==null)return view.paths.some(p=>p.hits)?'还差一味，点口味查看搭配。':'点口味查看搭配，凑齐任一面。';
 if(view.via)return faceName(view.cut)+' 面口味已齐 · '+(view.carried?'接住了'+toneName(view.via):'再加'+toneName(view.via)+'能接上上一桌');
 return faceName(view.cut)+' 面口味已齐 · '+minBroadcast+' 分起收录';
}
export function mealSignal(s){
 const view=signal(s);
 const text=instructions(s,view);
 const ready=view.cut!=null&&!view.excess&&view.meat.length>0&&!!view.bun;
 return {view,text,ready};
}
export function airStub(s,u){
 const {view,text,ready}=mealSignal(s),k=s.k;
 const preview=tasting(k.stack.concat(k.pans.filter(Boolean)));
 const member=stories[s.ticket.person],tape=rerun(s),id=s.ticket.bun;
 const btm=view.bun?labels[view.bun]+' ✓':k.toast?'取回面包':'放'+labels[id];
 const bread=view.bun?'workTab/plate':k.toast?'takeToast':'quick/'+id;
 const meat=view.meat.length?'肉饼 × '+view.meat.length+' ✓':k.pans.some(Boolean)?'煎台上':'去煎台';
 const recipe=tape?'<p class="rerun-recipe">复刻「'+esc(tape.title)+'」 · '+esc(recipeText(tape.recipe))+'</p>':'';
 const inherited=view.via;
 const same=view.paths.some(p=>p.notes.includes(inherited));
 const carry=inherited?'<div class="pass-taste"><small>接力 '+(s.ticket.id+1)+'/3　再拿 $'+s.ticket.id*4+'</small>'+
  '<button class="taste-key'+(view.carried?' hit':preview.tags.has(inherited)?' near':'')+'" data-c="airNote/'+inherited+'">'+
   ico(view.carried?'Check':'Plus',14)+toneName(inherited)+'</button></div>'+
   (!same&&inherited===u.tone?suggestions(s,u.tone,view):''):'';
 const choices=view.paths.map((path,i)=>{
  const notes=path.notes.map((key,j)=>{
   const hit=path.hit[j],working=!hit&&preview.tags.has(key),picked=u.tone===key;
   return '<button class="taste-key'+(key===inherited?' inherited':'')+(hit?' hit':working?' near':'')+(picked?' chosen':'')+'" data-c="airNote/'+key+'" aria-expanded="'+picked+'">'+
    ico(hit?'Check':working?'Flame':'Plus',14)+toneName(key)+'</button>';
  }).join('');
  return '<div class="air-pair"><i class="face-tag">'+faceName(i)+'</i>'+notes+'</div>'+
    (path.notes.includes(u.tone)?suggestions(s,u.tone,view):'');
 }).join('');
 return '<section class="tasting-slip" data-cut="'+(view.cut??'')+'"><div class="tasting-heading">'+ico('Radio',16)+member.title+ib('hearWish','Volume2','重听客人的心愿','tiny clear')+'</div>'+
 recipe+'<div class="taste-start">'+b(bread,btm,'Sandwich','tiny')+b('workTab/tools',meat,'Beef','tiny')+'</div>'+
 carry+'<small>二选一 · 点口味加料</small>'+choices+
 '<p class="taste-status '+(view.excess||view.mixed?'mix':ready?'ok':'')+'">'+esc(text)+'</p>'+
  (u.hear?'<p class="hear-wish">'+spoken(s.ticket.person,'request')+'</p>':'')+
  (u.check?'<p>一至两块肉，最多四份不重复的夹层。只凑齐一面，别煎焦，达到 '+minBroadcast+' 分即可收录。普通汉堡也能结账。</p>':'')+
 '</section>';
}
export function airWarning(s){
 const v=signal(s);
 if(v?.mixed||v?.excess)return instructions(s,v);
 if(v&&v.cut==null)return '这份汉堡没有凑齐任何一面的两种味道。';
 if(v?.via&&!v.carried)return '故事口味已齐，但少了上一桌的'+toneName(v.via)+'。现在出餐，接力就到这里。';
 return '';
}
function relayButton(s,net){
 const next=passOffer(s),r=s.review.air;
 if(next){
  const {via,id,n,prize}=next,clip=fieldTrack(s,n);
  const caption='带上「'+toneName(via)+'」再赚 $'+prize+(clip?'　·　'+soundscapes[clip.source].label+' +$'+sampleBonus(clip):'');
  return '<button data-c="passAir" class="pass-invite" '+(net?.seat?'disabled':'')+'>'+ico('Radio',23)+
   '<span><small>留味接力　'+(n+1)+' / 3</small><b>'+(net?.seat?'等房主邀请':'把麦克风递给')+people[id].name+'</b><small>'+caption+'</small></span>'+ico('ChevronRight')+'</button>';
 }
 if(r.turn===3&&r.bridge){
  const bonus=program(s.today).reduce((v,x)=>v+x.bonus,0);
  return '<div class="pass-win">'+ico('Trophy',25)+'<span><b>三桌接力成功　节目小费 $'+bonus+'</b><small>'+
   (s.showcase?.day===s.day?'刷新纪录 · 磁带架上可以连播这一晚':'店内纪录 $'+s.showcase.reward+' · 去磁带架回听')+'</small></span></div>';
 }
 if(r.turn&&!r.bridge)return '<p class="pass-ended">这一面已经收录。少了'+toneName(r.via)+'，接力到此结束。</p>';
 return '';
}
export function airPrize(s,net){
 const r=s.review,a=r.air;if(!a)return '';
 if(a.why)return tip('本次没有收录。'+esc(a.why),'Radio');
 const key=r.person+a.cut,rec=s.tapes[key];
 const line=(a.fresh?'新故事 +$6':a.remake?'原配方 +$5':'再次播出')+(a.farm?'　自产 +$3':'')+(a.extra?'　拾音 +$'+a.extra:'')+(a.bridge?'　接力 +$'+a.bridge:'');
 return '<button data-c="tapes/'+key+'" class="tape-prize">'+ico('CassetteTape',29)+'<span><small>七号夜台　'+faceName(a.cut)+' 面 · '+(a.fresh?'首次收录':'再次播出')+'</small>'+
 '<strong>'+esc(rec.title)+'　'+ico('ChevronRight',15)+'</strong><small>节目 $8　'+line+'</small><em>回听 · 看配方 · 起菜名</em></span><b>+'+money(a.bonus)+'</b></button>'+relayButton(s,net);
}
export function airControls(app,op,id){
 const s=app.game,u=app.station,k=s.k,t=s.ticket;
 const focusPan=ok=>{
  const i=ok(k.pans[u.i])?u.i:k.pans.findIndex(ok);
  if(i>=0){u.i=i;if(u.inspect>=0)u.inspect=i}
  return i;
 };
 const ok=p=>p&&!p.lid&&!p.cheese;
 if(op==='airNote'){
  u.tone=u.tone===id?'':id;
  app.drawCounter();
  document.querySelector('.taste-picks')?.scrollIntoView({block:'nearest'});
  return;
 }
 if(op==='hearWish'){
  u.hear=true;app.drawCounter();app.voices.say(t.person,'request',app.prefs,true);
  document.querySelector('.hear-wish')?.scrollIntoView({block:'nearest'});return;
 }
 if(op==='airToast'){
  if(k.toast)return app.do({op:'takeToast'});
  return app.do({op:'toast',id:t.bun,quick:true});
 }
 if(op==='airSeason'){
  const i=focusPan(p=>p&&!p.lid&&(id==='black'?!p.pepper:!p.onions));
  if(i<0)return app.toast('先下肉，拿开锅盖');
  u.tone='';return app.do({op:'season',i,id});
 }
 if(op==='airAdd'){
  if(k.stack.at(-1)?.type==='top')return app.toast('先揭开面包盖，再调整口味');
  if(section(id)==='cheese'){
   const i=focusPan(ok);
   if(i>=0){u.tone='';return app.do({op:'season',i,id,quick:true})}
  }
  if(!k.stack.length)return app.toast('先点小票上方的面包，放好底再加料');
  u.tone='';app.do({op:'add',id,quick:true});
 }
}
export const orderOps=new Set(['airNote','airSeason','airAdd','airToast','hearWish']);
// The simulation melts cold cheese resting on hot meat without a click.
// Refresh just when the cheese crosses the pull threshold, keeping scroll.
export function refreshTaste(s,node){
 if(!node)return;
 const items=s.k.stack.concat(s.k.pans);
 const melt=items.some(item=>item&&item.melt>=.42&&(item.cheese||section(item.type)==='cheese'));
 const stamp=melt?'1':'0';
 if(node.dataset.melt===stamp)return;
 node.dataset.melt=stamp;
 const {view,text,ready}=mealSignal(s);
 const status=node.querySelector('.taste-status');
 if(status){status.textContent=text;status.classList.toggle('ok',ready);status.classList.toggle('mix',view.mixed||view.excess)}
 const buttonSummary=document.querySelector('.bill .tally');
 if(buttonSummary&&buttonSummary.textContent.includes('故事')&&buttonSummary.lastChild?.nodeType===3)
  buttonSummary.lastChild.textContent=ready?'故事口味已齐':'核对故事口味';
 for(const button of node.querySelectorAll('[data-c="airNote/stretch"]')){
  const hit=view.tags.has('stretch'),warm=melt&&!hit;
  button.classList.toggle('hit',hit);button.classList.toggle('near',warm);
  button.innerHTML=ico(hit?'Check':warm?'Flame':'Plus',14)+toneName('stretch');
 }
}
