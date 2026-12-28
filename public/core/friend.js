// A temperament belongs to an ear number, never the animal's position
// in a line. A new name, change of pen or a new morning cannot reroll it.
const natures=[
 {kind:'clover',name:'挑嘴',field:1,spot:1,colour:0x297f70,habit:'爱往西坡钻，吃苜蓿特别快',cue:'把额头抵在你手边',reply:'眯着眼往你手心蹭'},
 {kind:'brook',name:'亲水',field:0,spot:2,colour:0x416daa,habit:'常先去溪边喝水，再往东坡去',cue:'微微仰起鼻梁',reply:'仰起鼻子，呼出一口热气'},
 {kind:'pal',name:'黏人',field:1,spot:0,colour:0xb94332,habit:'爱吃西坡苜蓿，听见你叫就跑得欢',cue:'低下头，露出头顶的绒毛',reply:'低下头，把绒毛送到你掌心'},
 {kind:'pine',name:'爱探路',field:0,spot:1,colour:0xc47728,habit:'偏爱东坡，吃饱喝足就去松林',cue:'把额头凑到你面前',reply:'歪歪脑袋，慢慢扇着耳朵'}
];
export const petPlaces=['绒顶','额头','鼻梁'];
export const nature=c=>natures[(c.id+3)%natures.length];
export const paired=c=>c.friend?.days||0;
export const keepsake=c=>paired(c)>=7?'四叶扣':paired(c)>=3?'小铜铃':paired(c)?'结绳':'';
export const petPlace=i=>Number.isInteger(i)&&i>=0&&i<petPlaces.length;
export function remember(c,day){
 if(c.friend?.last===day)return false;
 c.friend={first:c.friend?.first??day,last:day,days:paired(c)+1};
 return true;
}
export function validFriend(c,day){
 const f=c.friend;
 return f===undefined||!!f&&[f.days,f.first,f.last].every(Number.isSafeInteger)&&
  f.first>=1&&f.last<=day&&f.days>=1&&f.days<=f.last-f.first+1&&
  (f.days===1)===(f.first===f.last);
}
