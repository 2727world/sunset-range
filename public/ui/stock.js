import {fieldLine} from '../core/grassfed.js';
import {inventory,portions} from '../core/stock.js';
import {styles,breeds,sum} from '../core/catalog.js';
import {button as b,esc,field,ico,kv,opt,title,tip} from './kit.js';

const digits=n=>n.toLocaleString('en-US');
export const mass=g=>digits(g)+' g';
const kilo=g=>Number((g/1000).toFixed(3))+' kg';
const stageNames={chilled:'鲜肉',pending:'制饼中',loose:'散绞',formed:'已成型',frozen:'代冻'};
const tones={chilled:'#f39365',pending:'#d895bd',loose:'#ffce79',formed:'#aed88f',frozen:'#93c5dc'};
const nav=(id,text,ic,cls='')=>b(id,text,ic,'slim '+cls);
const display=(name,value)=>'<span>'+name+'<b>'+value+'</b></span>';
export function stockLink(s){
 const v=inventory(s);
 return '<button class="stock-link" data-c="stockBook">'+ico('Beef',20)+'<span><b>牛肉账 · 余 '+mass(v.left)+'</b><small>能直接煎 '+v.ready+' 块经典 · 另有 '+v.fixed+' 块其他做法</small></span>'+ico('ChevronRight',17)+'</button>';
}

function details(s,v,style){
 const g=styles[style].g,order=s.record.find(x=>x.id===v.id);
 const place=v.own?(v.day?'合同自留':'开局库存'):'订购';
 const meta=v.own&&order?'出栏 '+order.kg+' kg · 净肉 '+mass(v.total):v.day?'第 '+v.day+' 天'+(v.own?'出栏':'订货'):'往期库存';
 const rows=Object.entries(stageNames).filter(([k])=>v[k]).map(([k,name])=>kv(name,mass(v[k]))).join('');
 const out=[['已售出 '+v.count+' 块',v.paid],['煎台、装盘和团餐备餐',v.cooking],['试煎、退单与丢弃',v.other],['直接转售',v.bulk],['修整和分装碎料',v.trim],['熟成失水',v.dry],['到期报损',v.expired],['旧记录未分类',v.unclassified]];
 const actions=[];
 const tray=v.cuts.filter(x=>sum(x.parts)>=90).sort((a,b)=>a.fresh-b.fresh)[0];
 if(v.pending)actions.push(nav('go/prep','继续制饼','Beef','prime'));
 else if(tray&&!s.prep)actions.push(nav('prepStock/'+tray.id,'用 '+esc(tray.id)+' 制饼','Beef','prime'));
 if(v.frozen)actions.push(nav('findBox/'+v.id,'取回冻肉','Snowflake'));
 if(v.ready)actions.push(nav('go/start','看菜单','Store'));
 return '<div class="balance-detail">'+
  '<p>'+esc(breeds[v.breed]?.name)+' · '+meta+'</p>'+
  (v.finish?kv('主牧地',fieldLine(v.finish)):'')+
  (v.total>v.grams?kv('合同分销',mass(v.total-v.grams)):'')+
  kv(v.partial?'可追溯起点':place,mass(v.grams)+' · '+kilo(v.grams))+
  (v.inbound?kv('在途 · 第 '+v.arrival+' 天到货',mass(v.inbound)):'')+
  (v.left?'<div class="ledger-rows">'+rows+'</div>':'')+
  (v.lots.length?'<div class="batch-lines">'+v.lots.map(l=>kv(esc(l.id)+' '+(l.form?styles[l.form.style].name:'散绞')+' · '+mass(l.grams),
    l.form?l.grams/l.form.g+' × '+l.form.g+' g':portions(l,style)+' 块，余 '+mass(l.grams%g))).join('')+'</div>':'')+
  out.filter(([,n])=>n).map(([label,n])=>kv(label,mass(n))).join('')+
  (v.partial?'<small>旧存档缺少整批起始记录，起点只包括能核实的重量。</small>':'')+
  (order?.sales?kv('归属餐费及小费','$'+order.sales.pay.toFixed(2)):'')+
  (actions.length?'<div class="bar">'+actions.join('')+'</div>':'')+'</div>';
}
function sourceCard(s,v,u){
 const open=u.origin===v.id,style=u.size;
 const desc=v.inbound?'第 '+v.arrival+' 天到货 · 约 '+v.ships+' 块':!v.left?'本批已用完':('可直接煎 '+v.ready+' 块 · 加工后共约 '+v.possible+' 块');
 const subtitle=(v.partial?'可核实 ':'原有 ')+mass(v.grams)+(v.expires?' · 今晚到期 '+mass(v.expires):'');
 return '<article class="stock-order'+(open?' expanded':'')+'" data-order="'+esc(v.id)+'">'+
 '<button class="open-origin" data-c="origin/'+esc(v.id)+'" aria-expanded="'+open+'">'+
 '<span><strong>'+esc(v.own?String(v.source||v.id).replace(/^自养 · /,''):breeds[v.breed].name)+' <em>'+esc(v.id)+'</em></strong>'+
 '<small>'+subtitle+'</small></span><span><b>'+(v.inbound?'在途 ':'余 ')+mass(v.inbound||v.left)+'</b><small>'+kilo(v.inbound||v.left)+'</small></span>'+ico('ChevronDown',18)+
 '<span class="line-count">'+desc+(v.fixed?' · 另有 '+v.fixed+' 块其他做法':'')+'</span></button>'+
 (open?details(s,v,style):'')+'</article>';
}
export function meatDesk(s,u){
 const v=inventory(s,u.size),recipe=styles[u.size];
 const rows=Object.entries(stageNames).filter(([k])=>v[k]);
 const groups={all:'全部',own:'自养',trade:'外采',past:'用完'};
 const filter=u.stockFilter||'all';
 const active=v.rows.filter(b=>b.left||b.inbound);
 const shown=filter==='past'?v.rows.filter(b=>!b.left&&!b.inbound):active.filter(b=>filter==='all'||(filter==='own')===b.own);
 return '<section class="meat-desk">'+
  '<div class="balance-head"><div><span>在手牛肉 · 含代冻</span><b id="stockMass">'+mass(v.left)+'</b></div><div><span>在途另计</span><strong>'+mass(v.inbound)+'</strong></div>'+
  '<div class="balance-meter">'+rows.map(([k])=>'<i style="background:'+tones[k]+';flex:'+v[k]+'"></i>').join('')+'</div>'+
  '<div class="balance-key">'+rows.map(([k,name])=>'<span><i style="background:'+tones[k]+'"></i>'+name+' '+mass(v[k])+'</span>').join('')+'</div></div>'+
  field('按做法换算','<select id="stockStyle">'+Object.values(styles).map(it=>opt(it.id,it.name+' · '+it.g+' g',u.size)).join('')+'</select>')+
  '<div class="beef-counts">'+display('可直接煎',v.ready+' 块')+display('其中已上架',v.listed+' 块')+display('加工后共约',v.possible+' 块')+'</div>'+
  '<p class="yield-hint">每块 '+recipe.g+' 克。散绞按包取整，成型肉饼按实重计数。估算含待加工和代冻，不计在途、修边和配料。'+
  (v.fixed?'另有 '+v.fixed+' 块其他做法。':'')+'</p>'+
  (v.expires?'<p class="expiry">'+ico('Clock',16)+'今夜到期 '+mass(v.expires)+'，优先使用。</p>':'')+
  title('每批还剩多少？','点开查去向')+
  '<div class="stock-filters">'+Object.entries(groups).map(([key,label])=>b('stockFilter/'+key,label,'',filter===key?'selected':'')).join('')+'</div>'+
  (shown.map(v=>sourceCard(s,v,u)).join('')||tip(filter==='trade'?'没有在库或待收的外采牛肉。':filter==='past'?'还没有用完的批次。':'没有符合条件的批次。','Boxes'))+
  '<p class="caption">牛肉账保留所有在库、在途和近期用完的批次。两块肉饼才能做一份双层堡。'+(filter==='past'?'未分类是旧存档中已经出库但未记录去向的部分。':'')+'</p>'+
  '<div class="bar">'+nav('coldTab/plan','按销量推算','Calculator')+nav('go/prep','去制饼','Beef')+'</div></section>';
}
