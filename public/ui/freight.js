import {countyPlanner,dispatchSlip,runHUD,updateRun} from './runs.js';
import {custom} from '../core/freight.js';
import {trip,direction,roadZ,routeLength,joinAt} from '../core/highway.js';
import {atBay,distance,legacy,navigation,transferTime,fuelNeeded} from '../core/route.js';
import {button as b,ico,iconBtn as ib,dialog,kv,money,set,tip,title} from './kit.js';

function overview(e){
 const road=trip(e),d=direction(e),origin=joinAt(e),end=road.stops[1][0];
 const x0=x=>9+294*(x-origin)/(end-origin),z0=z=>31+(z-23)*.38*d;
 const points=[];
 for(let x=origin;d*x<d*end;x+=d*3)points.push(x0(x).toFixed(1)+','+z0(roadZ(x)).toFixed(1));
 points.push('303,'+z0(roadZ(end)));
 return `<svg class="journey" viewBox="0 0 312 58" aria-hidden="true">
 <path d="M${points.join(' L')}" fill="none" stroke="#97bc9b" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>
 <circle cx="9" cy="31" r="4" fill="#cee1bd"/>
 ${road.stops.map(([x],i)=>`<circle id="stop${i}" cx="${x0(x)}" cy="${z0(roadZ(x))}" r="5" stroke="#ffc976" stroke-width="2.5" fill="#21463c"/>`).join('')}
 <circle id="routeDot" cx="9" cy="31" r="5.3" stroke="#203a34" stroke-width="2.25" fill="#ffbd56"/></svg>`;
}
export function freightBoard(s,u={}){
 if(s.today.packed)return tip('今天已帮邻场完成装车，收到 $58。明天可以再选自驾送货。','PackageCheck');
 const available=!s.today.job&&s.minute<=1260;
 const order=countyPlanner(s,u);
 if(!available)return order;
 return order+title('整车干草 · 可改选一条固定线')+
  ([true,false].map(e=>{
   const road=trip(e),need=fuelNeeded(e);
   return `<div class="haul-job">
    <div><b>${road.name}</b><small>${road.code}　·　约 ${routeLength(e)} m</small><strong>${money(road.base)} 起</strong></div>
    ${overview(e).replace(/ id="[^"]+"/g,'')}
    <div><span>牧场</span>${road.stops.map(([,n])=>'<span>'+n+'</span>').join('')}</div>
    <p>${e?'穿过松林，走钢桥送到湖边':'途经风车粮仓，绕过红岩峡谷'}。${road.limit} 秒内送达加 $18，平稳驾驶最多再奖 $18。</p>
    ${b('startHaul/'+(e?'east':'west'),s.fuel<need?'请先加油 · 需要 '+need+' L':'接单 · 至少 '+need+' L','Truck','full '+(e?'hot':''),s.fuel<need)}
   </div>`;
  }).join(''))+
  tip('装上 8 捆，每站靠右停进黄框，停稳再卸 4 捆。最后一站签收后自动回车库。','Package');
}
export function receipt(f){
 if(custom(f))return dispatchSlip(f);
 const road=trip(f.east);
 return dialog(road.name+' · 已签收','DELIVERY   /   '+road.code,
  '<div class="revenue">'+ico('PackageCheck',32)+'<b>+'+money(f.pay)+'</b><small>已计入今天的运费收入</small></div>'+
  road.stops.map(([,n],i)=>kv('0'+(i+1)+'　'+n,'4 捆 · 已送达')).join('')+
  title('行车记录')+kv('行驶里程 / 燃油',f.metres+' m　/　'+f.litres.toFixed(1)+' L')+
  kv('用时 / 准时目标',f.seconds+' 秒　/　'+road.limit+' 秒')+kv('基础运费',money(f.base))+
  kv('准时奖',money(f.prompt))+kv('平稳奖',money(f.smooth))+
  tip('已返回牧场。重新接单要等到明天。','Truck'),
  {cls:'small',dismiss:'back',foot:b('back','收好回执','Check','prime full')});
}
export function dashboard(r){
 if(custom(r))return runHUD(r);
 return `<div class="haul glass">
 <div class="directions"><span id="turn">${ico('ArrowRight',25)}</span><div class="flex"><b id="waypoint"></b><small id="metres"></small></div>
 ${ib('quitTrip','X','取消送货','tiny clear')}</div>
 ${legacy(r)?'':overview(r.east)+'<div class="haul-foot"><span id="cargo"></span><span id="tripTime"></span></div>'}
 <span class="drive-help"><span class="key-help">W 前进 · S 倒车 · A / D 转向 · 空格制动</span><span class="pad-help">摇杆前后行驶、左右转向 · 点制动停车</span></span>
 </div>`;
}
export function updateDash(r,world,fuel){
 if(custom(r))return updateRun(r,world,fuel);
 const arrow=document.getElementById('turn');
 if(!arrow)return '';
 const {angle,left,hint,name}=navigation(r,world.speed);
 arrow.closest('.haul').querySelector('.drive-help').hidden=r.step>1;
 arrow.style.transform='rotate('+angle+'rad)';
 arrow.style.visibility=r.busy||!r.step&&!legacy(r)||atBay(r)?'hidden':'visible';
 set('waypoint',name);
 set('metres',legacy(r)?Math.round(left)+' m · '+Math.floor(r.elapsed)+' 秒':
  !r.step?hint:!fuel?'油已耗尽 · 退出委托去加油':hint+' · '+Math.ceil(left)+' m');
 if(legacy(r))return r.step&&distance(r)<5.1?'制动交货':'';
 const road=trip(r.east),d=direction(r.east),home=joinAt(r.east);
 const dot=document.getElementById('routeDot');
 const progress=(r.x-home)/(road.stops[1][0]-home);
 dot.setAttribute('cx',9+294*Math.min(1,Math.max(0,progress)));
 dot.setAttribute('cy',31+(roadZ(r.x)-23)*.38*d);
 document.getElementById('stop0').setAttribute('fill',r.step>=3?'#ffbe68':'#21463c');
 set('cargo',r.busy?(r.step?'卸货 ':'装车 ')+Math.floor((1-r.busy/transferTime)*100)+'%':'干草 '+r.cargo+'/8　平稳奖 $'+(18-r.bumps*6));
 set('tripTime',Math.floor(r.elapsed)+' / '+road.limit+' 秒');
 if(r.busy)return '';
 if(!r.step)return '装车 · 8 捆';
 if(!fuel&&!atBay(r))return '退单回车库';
 if(atBay(r))return r.parked?'卸货 · 4 捆':'制动停车';
 return '';
}
