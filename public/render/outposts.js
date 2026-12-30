import {speakingPose} from '../voice.js';
import * as T from 'three';
import {outposts,nearPorch} from '../core/outposts.js';
import {people,roll,clamp} from '../core/catalog.js';
import {locals} from '../core/community.js';
import {carpentry} from './carpentry.js';
import {blob,makeHuman} from './assets.js';
import {trailDetail} from './trail-detail.js';
import {pennant} from './pennant.js';

const pi=Math.PI,cream=0xffebbd,coal=0x2b3637,oak=0x945733,brass=0xd79329,steel=0x748787;
const halves=[-1,1],hue=(v,k)=>new T.Color(v).multiplyScalar(k);
const scheme={
 willow:[0xdac399,0x356c67,3.07,.48],
 oats:[0xaa3c27,0x324945,4.38,.76],
 mesa:[0xc69360,0x804530,3,.21],
 summit:[0x955b38,0x542c32,3.37,.94],
 lake:[0x7497a2,0xad4b34,3.34,.42],
 mill:[0x45686b,0xd7983e,3.5,.15]
};
function sash(b,x,y,z,w,h,color=cream,side=0){
 const basis=side*pi/2,c=Math.cos(basis),s=Math.sin(basis);
 const put=(fn,u,v,d,width,height,depth,paint,turn=0)=>fn(x+c*u+s*d,y+v,z-s*u+c*d,width,height,depth,paint,0,basis+turn);
 put(b.block,0,0,0,w+.175,h+.164,.175,color);
 put(b.pane,0,0,.104,w,h,.052,0x35616c,pi);
 for(const k of [-1,1])put(b.block,k*w/6,0,.145,.046,h,.047,color);
 put(b.block,0,.084,.143,w,.056,.06,color);
 put(b.block,0,-h*.5-.096,.091,w+.313,.093,.29,oak);
}
function roof(b,w,h,d,slate,slope,wall){
 const run=w/2+.276,rise=run*slope,diagonal=Math.hypot(run,rise);
 for(let j=0;j<15;j++){
  const t=(j+.43)/15;
  b.block(0,h+t*rise,0,2*(run-.12)*(1-t),rise/15+.037,d,hue(wall,.88+.21*roll(j+55)));
 }
 for(const s of halves){
  const turn=-s*Math.atan(slope),y=h+rise*.5;
  b.block(s*run*.5,y,0,diagonal+.084,.171,d+.739,slate,0,0,turn);
  for(let i=-7;i<=7;i++)b.block(s*run*.5,y+.107,i*(d+.724)/15,diagonal+.084,.074,.043,hue(slate,1.18),0,0,turn);
  b.block(s*run*.5,y-.057,d*.5+.401,diagonal+.18,.221,.114,cream,0,0,turn);
  b.block(s*run,h-.134,0,.126,.224,d+.874,cream);
 }
 b.post(0,h+rise+.073,0,.229,d+.949,.229,slate,pi/2);
}
function door(b,x,paint){
 b.block(x,1.398,1.895,1.455,2.405,.184,cream);
 b.block(x,1.372,2.006,1.237,2.202,.09,paint);
 b.pane(x,1.836,2.061,.99,.958,.044,0x486869,0,pi);
 b.block(x,1.836,2.099,.063,.96,.033,paint);
 b.block(x,1.857,2.093,1.024,.056,.048,paint);
 for(const h of [.564,.998])b.block(x,h,2.058,.986,.342,.056,hue(paint,1.34));
 b.round(x+.513,1.235,2.154,.121,.117,.132,brass);
}
function plinth(b){
 b.block(0,-.119,0,5.589,.761,3.773,0x988779);
 b.block(0,.021,2.49,5.787,.436,1.483,0x653d2a);
 for(let i=0;i<20;i++)b.block((i-9.5)*.29,.273,2.466,.283,.09,1.671,hue(oak,.8+.52*roll(i*11+4)));
 for(let i=0;i<2;i++)b.block(0,.192-i*.107,3.423+i*.226,2.711,.14,.254,oak);
 for(const s of halves){
  b.block(s*2.586,1.534,3.083,.172,2.49,.18,cream);
  b.block(s*2.586,.619,3.083,.264,.589,.26,oak);
  b.span([s*2.586,2.17,3.083],[s*2.024,2.718,3.083],.121,cream,true);
  b.block(s*2.32,.974,3.137,.991,.105,.124,cream);
  b.block(s*1.882,.645,3.137,.11,.688,.121,cream);
 }
}
function canopy(b,color,striped){
 for(let k=-7;k<=7;k++){
  const x=k*.402,c=striped&&k%2?cream:hue(color,.92+.155*roll(k*13+83));
  b.block(x,2.973,2.647,.406,.09,1.919,c,.21);
  b.block(x,2.709,3.563,.41,.169,.097,c);
 }
 b.block(0,2.725,3.067,5.79,.171,.18,oak);
 for(const s of halves){
  b.block(s*2.185,2.579,3.092,.232,.093,.247,coal);
  b.lit(s*2.185,2.469,3.092,.159,.204,.178,0xffd384);
 }
}
function cottage(b,t){
 const id=t.id,[wall,top,h,pitch]=scheme[id],paint=locals[t.owner].color;
 const roller=id==='mill'||id==='mesa',barn=id==='oats';
 plinth(b);
 b.block(0,(h+.23)*.5,0,5.521,h-.21,3.621,hue(wall,.655));
 for(let i=0;i<24;i++){
  const value=roller?steel:wall,c=hue(value,.748+roll(i*77+14)*.461);
  if(roller||barn){
   b.block((i-11.5)*.23,h*.5+.114,1.821,.219,h-.224,.09,barn?c:wall);
   for(const s of halves)b.block(s*2.764,h*.5+.114,(i-11.5)*.15,.096,h-.224,.136,c);
  }else{
   const step=(h-.195)/24;
   b.block(0,.231+(i+.5)*step,0,5.597,step-.005,3.737,c);
  }
 }
 roof(b,5.734,h,3.689,top,pitch,wall);
 for(const s of halves){
  for(const end of halves)b.block(s*2.766,h*.5+.073,end*1.809,.137,h-.087,.186,cream);
  sash(b,s*2.806,1.861,.799,1.112,.946,cream,s);
 }
 if(barn){
  b.block(0,1.566,1.913,3.961,2.691,.149,cream);
  for(const k of halves){
   const x=k*.943;
   b.block(x,1.552,2.021,1.768,2.467,.103,wall);
   for(const s of halves)b.span([x-s*.884,.342,2.09],[x+s*.884,2.786,2.09],.089,cream,true);
   b.block(x,1.557,2.108,.087,2.459,.047,cream);
  }
  sash(b,0,4.747,1.89,1.306,.93);
  b.post(-2.938,2.989,-1.76,1.832,6.4,1.832,steel);
  for(let j=0;j<13;j++)b.post(-2.938,.24+j*.474,-1.76,1.876,.061,1.876,coal);
  b.round(-2.938,6.187,-1.76,1.848,1.74,1.848,steel);
  b.post(-2.938,7.084,-1.76,.337,.337,.337,coal);
 }else if(roller){
  door(b,1.857,paint);
  b.block(-.718,1.56,1.91,3.628,2.59,.154,coal);
  for(let j=0;j<17;j++)b.block(-.718,.36+j*.143,2.005,3.451,.126,.078,0x99a09d);
  for(let j=0;j<3;j++)sash(b,-1.879+j*1.142,1.915,2.102,.863,.397,coal);
 }else{
  door(b,0,paint);
  for(const k of halves)sash(b,k*1.735,1.798,1.907,1.349,1.209);
  b.block(1.771,h+.72,-.819,.581,2.87,.612,0x874336);
  b.block(1.771,h+2.097,-.819,.736,.242,.746,0x493435);
 }
 canopy(b,top,id==='lake'||id==='willow');
 if(id==='willow'){
  b.round(0,3.918,1.968,1.236,1.236,.136,cream);
  for(let i=0;i<2;i++)b.block(0,3.918,2.053,.248,.846,.052,paint,0,0,i*pi/2);
 }
 if(id==='summit')sash(b,0,4.556,1.874,1.566,1.234);
}
function watch(b){
 plinth(b);canopy(b,0x435c49,false);
 b.block(0,1.67,.5,4.22,3.11,2.83,0x856046);
 door(b,0,0x254839);sash(b,1.459,1.879,1.907,.734,.889);
 for(const sx of halves)for(const sz of halves){
  b.block(sx*2.46,3.12,sz*2.197,.292,6.42,.27,0x643d27);
  b.span([sx*2.46,.52,sz*2.197],[sx*2.46,5.958,-sz*2.197],.15,oak,true);
  b.span([sx*2.46,3.349,sz*2.197],[0,5.995,sz*2.197],.18,oak,true);
  b.span([sx*2.46,4.624,sz*2.197],[sx*3.11,6.11,sz*2.82],.182,cream,true);
 }
 b.block(0,6.141,0,6.66,.294,5.94,oak);
 for(const s of halves){
  for(let i=-8;i<=8;i++)b.block(i*.399,6.775,s*2.87,.063,1.086,.071,cream);
  for(let i=-6;i<=6;i++)b.block(s*3.198,6.775,i*.435,.071,1.086,.065,cream);
  for(const h of [6.42,7.305]){
   b.block(0,h,s*2.87,6.6,.086,.114,cream);
   b.block(s*3.198,h,0,.117,.086,5.817,cream);
  }
  b.post(-2.821,3.279,s*.326,.064,6.843,.068,steel);
 }
 for(let j=0;j<21;j++)b.block(-2.821,.28+j*.296,0,.088,.054,.677,steel);
 b.block(0,7.51,0,4.492,2.59,3.633,0xb97346);
 for(const k of [-1,0,1])sash(b,k*1.412,7.863,1.823,1.29,1.442);
 for(const s of halves)sash(b,s*2.273,7.863,0,3.247,1.442,cream,s);
 roof(b,4.952,8.834,4.107,0x3a5c53,.32,oak);
 b.post(-1.6,9.76,-1.09,.075,4.613,.075,coal);
 b.post(-1.6,11.983,-1.09,.252,.214,.252,0xb03524);
 b.lit(-1.599,12.129,-1.089,.122,.136,.122,0xfe4929);
}
function equipment(b,id){
 // Unique tools on the open side of the porch, clear of the host.
 if(id==='willow'){
  const x=-2.456;
  b.block(x,.756,2.679,.799,.852,.582,0xbac8b9);
  b.block(x,1.228,2.679,.888,.118,.65,cream);
  for(let j=-1;j<=1;j++){
   b.post(x+j*.229,1.432,2.679,.153,.32,.154,j?0x685545:0xbbd6b1);
   b.taper(x+j*.229,1.619,2.679,.153,.062,.154,cream);
  }
  for(const k of halves){
   b.block(x+k*.146,.786,2.977,.198,.062,.051,steel);
  }
 }else if(id==='oats'){
  for(const i of [0,1,2]){
   const x=3.512,y=i===2?1.469:.581,z=.649+(i===2?.557:i*1.094);
   for(let j=0;j<7;j++)b.post(x+(j-3)*.177,y,z,1.15,.177,1.148,hue(0xd6a348,.9+.3*roll(j+10)),0,0,pi/2);
   for(const k of halves)b.post(x+k*.36,y,z,1.159,.052,1.159,0x72502b,0,0,pi/2);
   b.post(x+.626,y,z,.39,.027,.39,0x946126,0,0,pi/2);
  }
 }else if(id==='lake'){
  // Newsprint bundles with two straps, below a hanging brass ship's bell.
  for(let j=0;j<3;j++){
   b.block(-1.995,.457+.254*j,2.669,1.24,.234,.762,cream);
   for(const k of halves)b.block(-1.995+k*.399,.456+.254*j,2.67,.077,.247,.773,0x4b6b7e);
  }
  b.post(-2.094,2.287,2.84,.045,.877,.045,coal);
  b.taper(-2.094,1.956,2.84,.317,.264,.317,brass);
  b.round(-2.094,1.786,2.84,.12,.122,.12,brass);
 }else if(id==='summit'){
  for(let j=0;j<3;j++){
   const a=j*pi*2/3;
   b.span([-1.698,1.421,2.737],[-1.698+.622*Math.sin(a),.293,2.737+.514*Math.cos(a)],.046,brass);
  }
  b.block(-1.698,1.615,2.737,.563,.483,.331,oak);
  for(let j=0;j<6;j++)b.post(-1.698,1.615,2.924+.047*j,j%2?.31:.394,.055,j%2?.31:.394,coal,pi/2);
  b.post(-1.698,1.615,3.245,.31,.172,.31,brass,pi/2);
  b.post(-1.698,1.615,3.331,.244,.02,.244,0x17364b,pi/2);
 }else if(id==='mill'){
  for(let i=0;i<4;i++)b.ring(3.349,.193+.277*i,.81,1.18,1.18,1.51,0x28292a,pi/2);
  b.ring(3.26,.685,1.96,1.379,1.379,1.58,0x222626,.14);
  b.post(3.26,.685,1.989,.965,.335,.965,steel,pi/2+.14);
  b.block(-1.933,.78,2.529,1.219,.95,.91,0x9e3122);
  for(let j=0;j<5;j++)b.block(-1.933,.45+.179*j,2.995,1.11,.033,.071,steel);
 }else if(id==='mesa'){
  for(let j=0;j<3;j++){
   const x=3.459,y=j===1?1.61:.549,z=j===2?1.481:.173;
   b.block(x,y,z,1.334,1.054,1.182,oak);
   for(const k of halves)b.block(x+k*.381,y,z,.086,1.067,1.204,coal);
   b.block(x,y,z+.631,.32,.218,.062,cream);
  }
 }else{
  for(let j=0;j<3;j++)for(let k=0;k<4-j;k++){
   const z=-.874+(k+j*.5)*.72;
   b.post(3.381,.343+j*.602,z,.694,1.771,.68,oak,0,0,pi/2);
   b.post(4.267,.343+j*.602,z,.548,.076,.551,0xc8975e,0,0,pi/2);
  }
 }
}
function home(t,scene,include){
 const root=new T.Group(),body=new T.Group();
 root.position.set(t.x,t.level,t.z);root.name=t.sign;
 root.rotation.y=t.yaw;
 scene.add(root);root.add(body);
 const b=carpentry(body);
 if(t.id==='cedar')watch(b);else cottage(b,t);
 const color=locals[t.owner].color;
 b.block(0,3.043,3.597,3.633,.774,.119,cream);
 b.lettering(0,3.043,3.663,3.574,.714,t.sign,color,'#fff0cb',0,true);
 equipment(b,t.id);
 const paint=b.finish();include(body);
 const flag=pennant(root,t.owner,2.266,2.783,3.669,1.124);
 blob(root,0,.071,0,9.848,8.248,.753);
 return {root,paint,flag,t};
}
export function farmsteads(scene,asset,U,include){
 const places=outposts.map(t=>home(t,scene,include));
 return (s,dt,r,motion)=>{
  const time=U.uClock.value,night=clamp((s.minute-920)/190,0,1);
  for(const p of places){
   const {root,paint,t,flag}=p;
   const dx=r.x-t.x,dz=r.z-t.z,d=Math.hypot(dx,dz);
   root.visible=d<(t.id==='cedar'?264:196);
   if(!root.visible){if(p.host)p.host.root.visible=false;continue}
   paint.light(night);flag(s,time);
   if(d>49||s.minute>1380){if(p.host)p.host.root.visible=false;continue}
   const welcome=nearPorch(t,r);
   if(!p.host){
    p.host=makeHuman(asset,Object.keys(people).indexOf(t.owner));
    // Boot IK takes world coordinates. Transform the deck socket once,
    // then animate the guest directly in the same frame as the rider.
    scene.add(p.host.root);
    p.host.root.rotation.y=t.yaw;
    p.host.root.position.copy(root.localToWorld(new T.Vector3(.791,.323,2.731)));
   }
   const h=p.host;
   h.root.visible=true;trailDetail(h,'rancher',d,17.5);
   const yaw=Math.atan2(dx*Math.cos(t.yaw)-dz*Math.sin(t.yaw)-.791,dx*Math.sin(t.yaw)+dz*Math.cos(t.yaw)-2.731);
   h.root.rotation.y+=(t.yaw+clamp(yaw,-.786,.786)-h.root.rotation.y)*(motion?1-Math.exp(-dt*5.4):1);
   h.travel(time+t.z,dt,()=>t.level+.323,false,0,true,0);
   speakingPose(h,t.owner,motion?time:0);
   if(!welcome){p.at=null;continue}
   p.at??=time;
   const rig=h.rig,hi=clamp(1-(time-p.at-1.16)*.91,0,1);
   rig.ArmR.rotation.x-=.515+hi*.997;
   rig.ArmR.rotation.z+=hi*.457;
   rig.ElbowR.rotation.x-=.784+hi*.828;
   rig.HandR.rotation.z=Math.sin(time*9.3)*.46*hi;
   rig.Face.rotation.x-=.078*Math.sin(time*4.23);
  }
 };
}
