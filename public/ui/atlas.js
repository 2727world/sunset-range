import {outposts,station,inviteReady,nearPorch} from '../core/outposts.js';
import {patrons} from '../core/letters.js';
import {canEscort} from '../core/escort.js';
import {canFold} from '../core/nightpen.js';
import {emblemCount,yardAt,wages} from '../core/muster.js';
import {creek,dist,heightAt,grounds} from '../core/range.js';
import {highlands,highland,countryTitle,growthTonight,grassAt} from '../core/country.js';
import {features} from '../core/terrain.js';
import {herdReport} from '../core/pasture.js';
import {grazingNote,progressAt} from '../core/lease.js';
import {lostNotice,rescuePay} from '../core/stray.js';
import {running,pumpReach} from '../core/irrigation.js';
import {stockCount,driveField} from '../core/droving.js';
import {people,weatherTable,clock} from '../core/catalog.js';
import {button as b,dialog,ico,weatherIcons} from './kit.js';

const pen={id:'home',x:0,z:24,title:'木门'};
const project=(x,z)=>'left:'+((x+410)/4.62).toFixed(2)+'%;top:'+((z+376)/4.37).toFixed(2)+'%';
const ink=n=>'#'+n.toString(16).padStart(6,'0');
const nameOf=id=>people[id].name;
const route='M0 22L0 11L-19 -4L-93 -56L-215 -47L-330 -126M-92 -56L-78 -193L-214 -177L-286 -295M0 11L3 -15L-47 -297M3 -15L-20 -22L-19 -4';
const river=Array.from({length:100},(_,i)=>[creek(i*4-373).toFixed(1),i*4-373].join(' ')).join(' ');
// Five-metre contour lines sampled directly from the same height field
// the player rides. Compute this survey once, not every time a pin changes.
let survey;
function contours(){
 if(survey)return survey;
 const paths=Array(8).fill(''),h=5;
 const V=(x,z)=>[x,z,heightAt(x,z)];
 for(let z=-359;z<18;z+=h)for(let x=-387;x<16;x+=h){
  const v=[V(x,z),V(x+h,z),V(x+h,z+h),V(x,z+h)],ys=v.map(q=>q[2]);
  for(let n=Math.max(1,Math.ceil(Math.min(...ys)/5));n<=Math.max(...ys)/5;n++){
   const pts=[];
   for(let k=0;k<4;k++){
    const a=v[k],b=v[(k+1)%4];
    if((a[2]>=5*n)===(b[2]>=5*n))continue;
    const t=(n*5-a[2])/(b[2]-a[2]);
    pts.push([0,1].map(j=>(a[j]+(b[j]-a[j])*t).toFixed(1)).join(' '));
   }
   for(let i=1;i<pts.length;i+=2)paths[n]+='M'+pts[i-1]+'L'+pts[i];
  }
 }
 survey=paths.map((d,i)=>d?'<path stroke-width="'+(i%2?.67:1.07)+'" d="'+d+'"/>':'').join('');
 return survey;
}
function mapBase(big){
 const trees=[],stones=[];
 for(const o of features){
  if(o.type==='mill'||o.type==='post')continue;
  if(o.type==='stone')stones.push('M'+Math.round(o.x)+' '+Math.round(o.z)+'l2-2 2 2z');
  else trees.push('M'+Math.round(o.x)+' '+Math.round(o.z)+'l1.6 -3.4 1.7 3.4z');
 }
 return `<path fill="#a7b374" d="M-386-358H27V18H-386Z"/>
  <path d="M-387 -208Q-271 -236 -293 -148T-237 -27L-386 12Z" fill="#bd965b" opacity=".68"/>
  <path d="M-386 -358H23L20 -265Q-142 -260 -205 -218T-387 -231Z" fill="#83aa83"/>
  <path d="M-386 -358H-167Q-223 -345 -248 -316T-386 -260Z" fill="#c1c9a1"/>
  <path d="M-385 -357H-332L-337 -349L-318 -351L-340 -318L-354 -311L-385 -299Z" fill="#eeead1"/>
  ${big?'<g fill="none" stroke="#4b592c" opacity=".31">'+contours()+'</g>':''}
  <path d="${trees.join('')}" fill="#325e46" opacity=".67"/><path d="${stones.join('')}" fill="#6d463a" opacity=".62"/>
  <path d="${route}" stroke="#ffe0a3" stroke-width="2.1" opacity=".84" stroke-dasharray="3.3 1.4" fill="none"/>
  <polyline points="${river}" fill="none" stroke="#71c8cc" stroke-width="5.7"/>
  <path fill="#cfa86c" stroke="#634e32" stroke-width="1.2" d="M-10 18H10V33H-10Z"/>
  <path fill="none" stroke="#503d24" stroke-width="1" d="M-386 18H-5M5 18H26M-386 18V-358H24"/>
  ${outposts.map(t=>`<path transform="translate(${t.x} ${t.z})" d="M-5.2 -.4L0 -5.4L5.2 -.4V4.4H-5.2Z" fill="#994431" stroke="#fff2c8" stroke-width="1.33"/>`).join('')}
  <circle cx="-19" cy="-4" r="9.1" fill="#6b9853"/><circle cx="3" cy="-16.6" r="9.3" fill="#d2ba59"/>
  <path d="M-27-20l4-9 4 9h-8M-20-17l5-11 5 11" fill="#3c5e3c"/>
  ${highlands.map(f=>`<circle cx="${f.x}" cy="${f.z}" r="${f.r}" fill="${ink(f.tint)}" opacity=".72" stroke="#fce3a9" stroke-width="1.3" stroke-dasharray="3 3"/>
  <circle cx="${f.pool.x}" cy="${f.pool.z}" r="6.7" stroke="#e4e9bb" stroke-width="1" fill="#4297ac"/>
  <path transform="translate(${f.wind.x} ${f.wind.z})" fill="none" stroke="#72452e" stroke-width="1.2" d="M-2 3L0 -2L2 3M-2 0L2 -4M-2 -4L2 0"/>`).join('')}`;
}
let miniature;
export function miniCountry(){
 miniature??=mapBase(false);
 return `<g class="map-uplands">${miniature}
 <path d="" id="routePath" stroke="#fff6b4" stroke-dasharray="2 1.4" stroke-width=".94" fill="none"/>
 <g id="calfDots" fill="#ed563c"></g></g>`;
}
export function tourDefault(s,seat){
 const r=s.outing.riders[seat];
 return driveField(r.drove)||grassAt(r)||highland(grazingNote(s)?.id)||highlands[0];
}
export function ledgerMap(app){
 const s=app.game,p=s.outing,seat=app.net?.seat||0,r=p.riders[seat],today=grazingNote(s);
 const f=highland(app.parcel)||tourDefault(s,seat),g=s.range[f.field-2];
 const herd=herdReport(s,seat),n=Math.floor(g.left/6.2);
 const owner=nameOf(f.neighbor),active=running(s,f),notice=lostNotice(s);
 const home=p.opened!=null,local=dist(r,f)<f.r+3,atMill=dist(r,f.wind)<pumpReach;
 const working=p.seek?.seat===seat&&p.seek.mode!=='home',task=notice.field===f.id;
 const leased=f.id===today?.id,herdTask=leased&&!p.walk;
 const canSearch=task&&local&&!s.today.reunited&&!p.seek&&!p.muster;
 const u=yardAt(s,f),mark=s.dogBook?.[f.id],help=p.muster?.field===f.id;
 const canPen=home&&grassAt(r)===f&&!working&&(!p.muster||help)&&(!p.seek||p.seek.mode==='home');
 const dest=dist(r,f),crowd=p.riders.map((v,i)=>v?`<circle cx="${v.x}" cy="${v.z}" r="${i===seat?5:3.6}" fill="${i===seat?'#ffedba':'#ffeea0'}" stroke="#372718" stroke-width="1.42"/>`:'').join('');
 const tips=active?'灌溉还剩 '+(g.watered-s.day+1)+' 晚':g.last===s.day?'今天已放牧':g.last?'已休牧 '+(s.day-g.last-1)+' 天':'草地未动';
 const projected=Math.round(dest/(r.horse?.mode==='ride'?3.1:2.85)*.67);
 const label=local?'让牛在这里吃草':home?'带队去'+f.title:'开门去'+f.title;
 const post=station(f),enabled=inviteReady(s,f),visit=nearPorch(post,r),card=s.postcards?.[f.neighbor];
 const drive=!seat&&!canEscort(s,f),story=s.trailBook?.[f.id];
 const recommend=drive&&r.horse?.mode==='ride'&&!s.trailBook?.[f.id]?.stars;
 const launch=(working?b('back','继续带小牛','PawPrint','prime'):b('routeTo/'+f.id,label,'Route',recommend?'slim':'prime'));
 return dialog('远牧地图','OPEN RANGE   /   第 '+s.day+' 天 · '+clock(s.minute),`
 <div class="atlas-spread">
  <div class="atlas-paper">
   <svg viewBox="-410 -376 462 437" aria-label="七片外牧地和木门，用虚线标示牧道">
    <rect width="462" height="437" x="-410" y="-376" fill="#4d6953"/>${mapBase(true)}
    <path d="M${r.x} ${r.z}L${f.x} ${f.z}" stroke="#753b28" stroke-width="1.86" stroke-dasharray="4 4" fill="none"/>
    ${p.herd.map(v=>`<circle cx="${v.x}" cy="${v.z}" r="2.84" stroke="#675134" stroke-width=".68" fill="#fff3ce"/>`).join('')}${crowd}
    <path d="M-391 32V38H-341V32M-366 34V38" stroke="#e5deab" stroke-width="1.2" fill="none"/>
    <g fill="#fff6ca" font-size="10" font-family="Mono, monospace"><text x="-392" y="51">50 m</text><text x="-391" y="-340">N</text><text x="-304" y="47" letter-spacing="2">SUNSET  ·  RANGE</text></g>
    <path d="M-389 -365l-5 14 5-3 5 3z" fill="#fff5bf"/>
   </svg>
   ${[...highlands,pen].map(v=>`<button type="button" data-c="${v===pen?'returnGate':'parcel/'+v.id}" class="atlas-pin ${f===v?'chosen':''} ${today?.id===v.id?'leased':''}" style="${project(v.x,v.z)}" ${v===pen&&!home?'disabled':''}>
    ${today?.id===v.id?ico(today.done?'Check':'Star',13):v===pen?ico('Fence',15):''}${v.title}
   </button>`).join('')}
   <div class="atlas-weather">${ico(weatherIcons[s.weather],16)}${weatherTable[s.weather].name} · ${weatherTable[s.weather].temp}°C</div>
  </div>
  <div class="atlas-info">
   <div class="atlas-heading"><div><small>#0${f.field-1}　${f.english}</small><strong>${f.title}</strong></div><span>${Math.round(dest)} m<small>${local?'已在附近':'约 '+Math.max(1,projected)+' 分钟路程'}</small></span></div>
   <p><b>${f.grass}</b>　${f.rest} · ${countryTitle(f)}</p>
   <div class="atlas-crop">
    <div><strong>${g.left}<small> / ${f.cap} 份鲜草</small></strong><span>够约 ${n} 头成年牛</span></div>
    <i><s style="width:${100*g.left/f.cap}%"></s></i>
    <div><span>${tips}</span><b>今夜 +${growthTonight(s,f)} 份</b></div>
   </div>
   ${p.walk?'<p>散步不扣草量，也能寻牛、灌溉。</p>':`<p>${herd.need?'你带的牛还要 '+herd.need+' 份。'+(herd.need<=g.left?'这里够吃，吃完到水塘喝水。':'草量偏少，可分群、转场或铺草网。'):'你带的牛都已吃饱，可以在这儿歇脚。'}</p>`}
   <div class="ranch-post">
    <div class="post-name">${ico(herdTask?'Star':'Wind',17)}${herdTask?owner+'的控草委托':owner+'的风车'}<strong>${herdTask?(today.done?'已收 ':'')+'$'+today.pay:active?'供水中':'可检修'}</strong></div>
    <p>${herdTask?'至少 '+today.min+' 头在这里吃鲜草，全群吃饱喝足后归栏或驻牧。已吃 '+progressAt(s)+' 头。':'转通分水管，接下来三晚各多长 12 份草，长满为止。'}</p>
    ${task?`<div class="post-name">${ico('Dog',17)}${notice.owner}在找「${notice.name}」<strong>${s.today.reunited?'已团聚':'$'+rescuePay}</strong></div><p>${s.today.reunited?'小牛已经跟妈妈回去了。':notice.hint+'。到了草地，让麦粒带你去找。'}</p>`:''}
    <div class="post-name">${ico('PawPrint',17)}收牛栏 · ${u.n} 头 <strong>${help?'伙伴在等你':s.today.penned?'可练习':'最高 $'+wages(u.n,u.n)}</strong></div>
    <p>${mark?'安稳 '+mark.quiet+'/'+u.n+' 头 · '+mark.time.toFixed(1)+' 秒':'带麦粒从牛群侧后方合围'}　牧犬足迹 ${emblemCount(s)}/7</p>
   </div>
   <div class="atlas-ctas">
    ${canSearch?b('searchCalf','麦粒，去找'+notice.name,'Dog','prime'):launch}
    ${drive?b('guardTo/'+f.id,'亲自赶场','Footprints',recommend?'prime':'slim'):''}
    ${canPen?b('penStart/'+f.id,help?'去守侧翼':s.today.penned?'练习收牛':'帮忙收牛','Fence','slim'):''}
    ${!working&&home&&atMill&&!active?b('pumpBox/'+f.id,'检查分水箱','Wind'):!working&&!active?b('rideMill/'+f.id,'去风车','Wind'):''}
   </div>
   ${drive||story?`<p class="escort-brief">${story?'赶场 '+story.trips+' 次 · '+(story.stars?'全程照应过':'最好照应 '+story.best+' 次')+'。 ':''}${drive?'从后面护住牛群，惊鸟时缓行，左右换位拢牛。每次照应 +$5。':''}</p>`:''}
   <div class="post-trip">
    <div><b>${owner} · ${post.name}</b><small>${card?'已挂旗 · 最高 '+card.best+' 分':'招牌「'+patrons[f.neighbor].title+'」'} · ${s.today.porch===f.id?'已收便签':s.today.porch?'明天再来':enabled?'取便签，今晚盖章多 $6':'来放牧或帮忙能取便签'}</small></div>
    ${working?'':b(visit?'back':'porch/'+f.id,visit?'在门前':'去牧站','MapPin','tiny')}
   </div>
   <div class="atlas-foot">
    ${!seat&&home&&local&&!canFold(s,f)?b('campAt/'+f.id,'搭夜栏','Hammer','clear'):''}
    ${home&&!working?b('returnGate','原路归栏','Fence','clear'):''}
    ${home&&!working&&!p.walk&&herd.ate<herd.total?b('hayNet','就地补草 · '+stockCount(s),'Wheat','clear',!stockCount(s)||r.z>15.1):''}
    ${!home?b('back','回木门 · 就近放养','ArrowLeft','clear'):''}
   </div>
  </div>
 </div>`,{cls:'atlas',icon:'MapPinned',side:b('parcel/'+notice.field,'今日牧地','Star','slim')});
}
