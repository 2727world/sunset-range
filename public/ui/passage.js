import {ico,set} from './kit.js';

export const passage=()=>'<button type="button" class="lane-call glass" hidden data-c="makeWay" id="laneCall">'+
 ico('Hand',17)+'<span id="laneLabel"></span><kbd>Z</kbd></button>';
export function crowdHint(point,herd,active){
 const el=document.getElementById('laneCall');if(!el)return;
 let n=0;
 if(point)for(const v of herd)if((v.x-point.x)**2+(v.z-point.z)**2<10.13)n++;
 el.hidden=!point||!active&&n<2;
 if(!el.hidden){
  set('laneLabel',active?'沿空隙走':'请牛让路');
  el.classList.toggle('helping',!!active);
 }
}

export const recenter=()=>'<button type="button" class="center-view glass" hidden data-c="centerView" id="centerView" title="镜头回正 · Home">'+
 ico('Focus',19)+'回正</button>';
export function showCenter(show){
 const el=document.getElementById('centerView');
 if(el)el.hidden=!show;
}
