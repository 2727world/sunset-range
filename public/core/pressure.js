// X/Z metres shared by the stock simulation, haptic targets and the rails.
// Moving behind the shoulder creates pressure. Lying down releases it, so
// the dog can loop round instead of pushing the herd out of the corner.
import {clamp} from './catalog.js';

export const rail=11,gateZ=-6.25,shoulderZ=-2.21,backRail=-12.38;
const length=(x,z)=>Math.hypot(x,z);
const gap=(a,b)=>length(a.x-b.x,a.z-b.z);
const bearing=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const turn=(v,want,r)=>{v.angle+=clamp(wrap(want-v.angle),-r,r)};
const opening=(m,d)=>m.gate+d*m.width;
const slope=(m,d)=>(shoulderZ-gateZ)/(rail-d*opening(m,d));
export function fenceAt(m,x){
 const d=Math.sign(x-m.gate);
 return gateZ+Math.max(0,d*(x-opening(m,d)))*slope(m,d);
}
export function reachFence(m,v,r){
 const x=clamp(v.x,r-rail,rail-r);
 return {x,z:clamp(v.z,fenceAt(m,x)+r*1.22,rail-r)};
}
export function fromPost(m,h){
 let i=-1,best=Infinity;
 m.herd.forEach((v,j)=>{
  if(v.slot>=0)return;
  const d=gap(h,v)+v.z*.18;
  if(d<best){i=j;best=d}
 });
 return i;
}
export function stand(h){
 Object.assign(h,{mode:'down',i:-1,tx:h.x,tz:h.z,speed:0});delete h.arc;
}
export function behind(m,v,offset=2.52){
 const d=length(v.x-m.gate,v.z-gateZ);
 return reachFence(m,{x:v.x+(v.x-m.gate)*offset/d,z:v.z+(v.z-gateZ)*offset/d},.65);
}
// A cast is a short path round the outside of the stock. Build a visibility
// graph only on a new whistle, not once per frame. A pair shoulder to
// shoulder is a single obstacle: never send the dog through their gap.
function castRoute(m,h,v){
 const cows=m.herd.filter(c=>c.slot<0);
 const clear=(a,b)=>{
  const x=b.x-a.x,z=b.z-a.z,dd=x*x+z*z;
  if(!dd)return true;
  return cows.every(c=>{
   const u=c.x-a.x,w=c.z-a.z;
   const t=clamp((u*x+w*z)/dd,0,1);
   if(t<.001)return true;
   return (u-t*x)**2+(w-t*z)**2>=1.49**2;
  });
 };
 const aim=behind(m,v);
 if(clear(h,aim))return [aim];
 const open=a=>cows.every(c=>gap(c,a)>1.53);
 const points=[{x:h.x,z:h.z}];
 const goals=[];
 for(const off of [0,.39,-.39,.74,-.74,1.08,-1.08,1.44,-1.44]){
  const a=bearing(v,aim)+off;
  const u=reachFence(m,{x:v.x+Math.sin(a)*2.53,z:v.z+Math.cos(a)*2.53},.66);
  if(!open(u))continue;
  goals.push({j:points.length,cost:Math.abs(off)*4});points.push(u);
 }
 for(const c of cows)for(let i=0;i<12;i++){
  const a=i*Math.PI/6;
  const u=reachFence(m,{x:c.x+Math.sin(a)*1.69,z:c.z+Math.cos(a)*1.69},.66);
  if(open(u))points.push(u);
 }
 const d=points.map(()=>Infinity),prev=[],closed=[];
 d[0]=0;
 for(;;){
  let k=-1;
  for(let j=0;j<points.length;j++)if(!closed[j]&&d[j]<(k<0?Infinity:d[k]))k=j;
  if(k<0)break;
  closed[k]=true;
  for(let i=1;i<points.length;i++)if(!closed[i]){
   const l=d[k]+gap(points[i],points[k]);
   if(l<d[i]&&clear(points[k],points[i])){prev[i]=k;d[i]=l}
  }
 }
 let best=Infinity,j=0;
 for(const a of goals)if(d[a.j]+a.cost<best){best=d[a.j]+a.cost;j=a.j}
 const arc=[];
 while(j){arc.unshift(points[j]);j=prev[j]}
 return arc.length?arc:[aim];
}
export function flank(m,h,i){
 h.mode='round';h.i=i;h.until=m.time+5.6;
 h.arc=castRoute(m,h,m.herd[i]);h.last=m.time;
}
function cast(m,h,v,dog){
 if(h.mode==='round'){
  while(h.arc.length&&gap(h.arc[0],h)<.33)h.arc.shift();
  const t=h.arc[0];
  // The herd can close a gap while the dog is circling. Release the
  // stalemate with one walking approach, then let the handler reassess.
  if(t&&m.time-h.last<.36)return t;
  h.mode='push';h.until=m.time+(dog?1.84:2.18);delete h.arc;
 }
 return behind(m,v,dog?2.05:1.95);
}
function handler(m,h,dog,dt){
 const v=m.herd[h.i];
 if(h.mode==='down')return;
 if(h.i>=0&&(v.slot>=0||m.time>=h.until)){stand(h);return}
 const t=v?cast(m,h,v,dog):{x:h.tx,z:h.tz};
 h.tx=t.x;h.tz=t.z;
 const d=gap(t,h),speed=h.mode==='push'?(dog?2.64:2.27):dog?7.89:4.81;
 const move=Math.min(d,speed*dt);
 if(d>.036){
  turn(h,bearing(h,t),dt*(dog?12:8));
  if(h.mode==='walk')h.until=m.time+.73;
  h.x+=(t.x-h.x)*move/d;h.z+=(t.z-h.z)*move/d;h.speed=move/dt;
 }else{
  h.speed=0;
  if(v)turn(h,bearing(h,v),dt*6);
  else if(m.time>h.until)stand(h);
 }
}
function moveCow(m,v,dt){
 let fx=0,fz=0,hot=0,pressure=0;
 for(let i=0;i<m.hands.length;i++){
  const h=m.hands[i];if(!h)continue;
  const dog=m.lead===i,call=dog&&m.time-m.bark<.77;
  if(!call&&(h.mode==='down'||h.mode==='round'))continue;
  const d=Math.max(gap(v,h),.01),zone=(dog?4.24:3.58)*v.nerve+(call?2.2:0);
  if(d>zone)continue;
  const strength=clamp((zone-d)/(zone-1.82),0,1)*(dog?2.65:2.34)*(call?1.29:1);
  fx+=(v.x-h.x)/d*strength;fz+=(v.z-h.z)/d*strength;
  pressure+=strength;
  hot=Math.max(hot,call?(d<3?1.62:.49):d<1.67?1.77:d<1.96?.38:0);
 }
 // Passing quietly between animals is safe. A close chase or a nearby
 // bark can send one running, and it needs a few seconds to settle.
 v.fear=clamp(v.fear+dt*(hot||-.39),0,1);
 if(v.fear>.78)v.startled=true;
 let gx=0,gz=0,flock=0;
 for(const w of m.herd){
  if(v===w||w.slot!==-1)continue;
  const d=Math.max(gap(v,w),.01);
  if(d>6.75)continue;
  if(d<2.84){
   const spread=(2.84-d)*1.38;
   fx+=(v.x-w.x)/d*spread;fz+=(v.z-w.z)/d*spread;
  }else if(w.speed>.54){
   gx+=w.dx+(w.x-v.x)*.15;gz+=w.dz+(w.z-v.z)*.15;flock++;
  }
 }
 if(flock){
  const link=(pressure>.55?.19:.46)/flock;
  fx+=gx*link;fz+=gz*link;
 }
 // At the funnel, the familiar feed trough takes over for the last steps.
 const off=v.x-m.gate,marked=Math.abs(off)<m.width-1.1;
 if(marked&&v.z<gateZ+3.4){
  fx-=off*1.64;fz-=2.6;
 }else if(v.z<fenceAt(m,v.x)+1.65&&pressure>.22){
  fx-=Math.sign(off)*1.32;
 }
 const speed=length(fx,fz);
 const ratio=speed>.02?Math.min(1,(2.45+v.fear*1.58)/speed):0;
 const alpha=1-Math.exp(-dt*4.61);
 v.dx=clamp(v.dx+alpha*(fx*ratio-v.dx),-4.1,4.1);
 v.dz=clamp(v.dz+alpha*(fz*ratio-v.dz),-4.1,4.1);
 v.x+=dt*v.dx;v.z+=dt*v.dz;
}
function guide(m,v,dt){
 if(v.settled)return;
 const side=v.slot%2?-1:1,count=m.herd.length;
 // Fill the two outside bays first to leave the centre lane free.
 const bay=side*Math.max(0,(count-1)*1.42-Math.floor(v.slot/2)*2.84);
 const entry=v.z>gateZ-1.47;
 const target=entry?{x:clamp(v.x,m.gate-.88,m.gate+.88),z:gateZ-1.64}:{x:bay,z:-10.64};
 const d=gap(v,target),k=Math.min(1,dt*2.32/Math.max(.001,d));
 v.x+=(target.x-v.x)*k;v.z+=(target.z-v.z)*k;
 v.fear=Math.max(0,v.fear-dt*.75);
 if(!entry&&d<.19){v.settled=true;v.dx=v.dz=v.speed=0}
}
function border(m,v){
 if(v.slot>=0){
  if(v.z>gateZ-1.16)v.x=clamp(v.x,opening(m,-1)+1.13,opening(m,1)-1.13);
  v.z=clamp(v.z,backRail+1.37,gateZ+.36);
  return;
 }
 // Leave a dog-width lane between a full-grown animal and each side.
 v.x=clamp(v.x,-8.56,8.56);v.z=Math.min(v.z,8.14);
 if(Math.abs(v.x-m.gate)<m.width-1.08){
  if(v.z<gateZ+.33){
   v.slot=m.herd.reduce((n,w)=>n+Number(w.slot!==-1),0);v.dx=v.dz=0;
  }
 }else{
  const lo=fenceAt(m,v.x)+1.39;
  if(v.z<lo){
   v.x+=Math.sign(m.gate-v.x)*Math.min(lo-v.z,.18)*.71;
   v.z=fenceAt(m,v.x)+1.39;
  }
 }
}
function separate(a,b,limit,share){
 const d=gap(a,b);
 if(d>=limit)return;
 const dx=d?(a.x-b.x)*(limit-d)/d:limit,dz=d?(a.z-b.z)*(limit-d)/d:0;
 a.x+=dx*share;a.z+=dz*share;b.x-=dx*(1-share);b.z-=dz*(1-share);
}
function spacing(m){
 const active=m.hands.filter(Boolean),c=m.herd;
 for(let j=0;j<5;j++){
  for(let i=0;i<c.length;i++)for(let k=i+1;k<c.length;k++){
   const a=c[i],b=c[k];
   if(a.settled&&b.settled)continue;
   separate(a,b,2.27,a.settled?0:b.settled?1:a.slot>=0&&b.slot<0?.09:b.slot>=0&&a.slot<0?.91:.5);
  }
  for(const v of c)border(m,v);
  for(let i=0;i<active.length;i++){
   const h=active[i];
   for(const v of c)separate(h,v,1.48,1);
   for(let k=i+1;k<active.length;k++)separate(h,active[k],1.25,.5);
   Object.assign(h,reachFence(m,h,.64));
  }
 }
}
export function driveRound(m,dt){
 m.time+=dt;
 const before=m.hands.map(h=>h&&{x:h.x,z:h.z});
 m.hands.forEach((h,i)=>{if(h)handler(m,h,i===m.lead,dt)});
 const previous=m.herd.map(v=>({x:v.x,z:v.z}));
 for(const v of m.herd)if(v.slot>=0)guide(m,v,dt);else moveCow(m,v,dt);
 spacing(m);
 m.hands.forEach((h,i)=>{
  if(!h)return;
  h.speed=Math.min(9,gap(h,before[i])/dt);
  if(h.mode==='round'&&h.speed>.86)h.last=m.time;
 });
 m.herd.forEach((v,i)=>{
  const was=previous[i];
  v.speed=v.settled?0:Math.min(4.25,gap(was,v)/dt);
  if(v.speed>.065)turn(v,bearing(was,v),dt*4.12);
 });
}
