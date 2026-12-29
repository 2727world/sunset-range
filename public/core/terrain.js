import {extent,highlands,farFromHome,poolEdge} from './country.js';
import {outposts} from './outposts.js';
import {roll,clamp} from './catalog.js';
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const hill=(x,z,r)=>Math.exp(-(x*x+z*z)/(r*r));
// Long contours from a river terrace to the high divide. Keep the cut at
// the old paddock smooth and put each shallow stock pond on level ground.
function relief(x,z){
 const w=smooth((-x-1)/70);
 const rolls=1.39*Math.sin(.049*x+.016*z)+1.77*Math.cos(.051*z-.012*x)+.47*Math.sin(.109*x-.057*z);
 return (3.2+rolls+9.7*hill(x+147,z+102,61)+13*hill(x+309,z+86,65)+
  23*hill(x+286,z+322,115)+7*hill(x+72,z+239,63)+6.9*hill(x+248,z+208,48)+
  8*hill(x+353,z+226,34)-4*hill(x+196,z+53,52))*w;
}
for(const f of highlands)f.pool.level=relief(f.pool.x,f.pool.z);
for(const t of outposts)t.level=relief(t.x,t.z);
export function uplandHeight(x,z,home){
 const beyond=Math.max(-x-36,-z-31);
 if(beyond<=0)return home;
 const t=smooth(beyond/26);
 let h=home*(1-t)+t*relief(x,z);
 for(const {pool} of highlands){
  const dx=x-pool.x,dz=z-pool.z;
  if(Math.abs(dx)>28||Math.abs(dz)>28)continue;
  const d=Math.hypot(dx,dz),u=smooth((d-11)/17);
  // A shallow, hoof-deep watering hole. Its grassy margin stays walkable.
  h=h*u+(pool.level-.24+.24*smooth((d-(d<9?poolEdge(pool,x,z):pool.r)+1.29)/2))*(1-u);break;
 }
 for(const post of outposts){
  const dx=x-post.x,dz=z-post.z;
  // Ease from a level foundation back to the hill before reaching any bank.
  if(dx*dx+dz*dz<169){
   const u=smooth((Math.hypot(dx,dz)-4.7)/8.3);
   return h*u+post.level*(1-u);
  }
 }
 return h;
}
export const features=[];
const cells=new Map(),stride=1024,empty=[];
const cell=(i,j)=>Math.floor(i/12)*stride+Math.floor(j/12);
function plant(x,z,r,type,seed){
 const o={x,z,r,type,seed};features.push(o);
 const b=r+7.25;
 for(let i=Math.floor((x-b)/12);i<=Math.floor((x+b)/12);i++)
  for(let j=Math.floor((z-b)/12);j<=Math.floor((z+b)/12);j++){
   const id=i*stride+j;
   if(!cells.has(id))cells.set(id,[]);
   cells.get(id).push(o);
  }
}
export const nearFeatures=(x,z)=>cells.get(cell(x,z))||empty;
for(const [i,f] of highlands.entries())plant(f.wind.x,f.wind.z,1.58,'mill',i);
for(const [i,t] of outposts.entries())plant(t.x,t.z,t.r,'post',i);
// Keep all the country roads between the gate and grazing clear. Out of
// the livestock corridors every trunk and boulder is solid, including for
// the dog, and the map, navigation and scene use these same positions.
function besideTrail(x,z){
 for(const f of highlands){
  const z0=11,dz=f.z-z0;
  const u=clamp((x*f.x+(z-z0)*dz)/(f.x*f.x+dz*dz),0,1);
  if(Math.hypot(x-u*f.x,z-z0-u*dz)<7.5)return true;
  if(Math.hypot(x-f.x,z-f.z)<f.r+3||Math.hypot(x-f.pool.x,z-f.pool.z)<12)return true;
 }
 return false;
}
for(let i=1;i<=760;i++){
 const x=extent.left+8+roll(83*i)*391,z=extent.top+8+roll(417*i)*358;
 if(x> -49&&z> -49||besideTrail(x,z)||outposts.some(t=>(t.x-x)**2+(t.z-z)**2<15**2))continue;
 const upland=z< -136,red=x< -273&&z> -206;
 const type=red||roll(i*511)<.19?'stone':upland||roll(i*847)<.36?'pine':'poplar';
 if(type==='pine'&&!upland&&roll(i*139)<.38)continue;
 if(nearFeatures(x,z).some(o=>(o.x-x)**2+(o.z-z)**2<54))continue;
 plant(x,z,type==='stone'?.73+roll(i*451)*1.31:.27,type,i);
}
export function clearOfTimber(x,z,r){
 return !nearFeatures(x,z).some(o=>(x-o.x)**2+(z-o.z)**2<(r+o.r)**2);
}
export function slidePast(v,x,z,r,front,back){
 if(!farFromHome(x,z))return {x,z};
 const sn=Math.sin(v.angle||0),cs=Math.cos(v.angle||0);
 for(const o of nearFeatures(x,z)){
  const dx=x-o.x,dz=z-o.z;
  const gap=r+o.r+.016;
  if(dx*dx+dz*dz>(gap+Math.max(front,back))**2)continue;
  const axis=clamp(-dx*sn-dz*cs,-Math.max(0,back-r),Math.max(0,front-r));
  const u=dx+sn*axis,w=dz+cs*axis,d=Math.hypot(u,w);
  if(d>=gap)continue;
  const ang=Math.atan2(v.x-o.x,v.z-o.z);
  x+=(d>.0001?u/d:Math.sin(ang))*(gap-d);
  z+=(d>.0001?w/d:Math.cos(ang))*(gap-d);
 }
 return {x,z};
}
// Steer toward a tangent when a tree lies in the current path. The chosen
// side survives small heading corrections because it comes from the cross
// product of the target vector and the trunk, not a fresh random choice.
export function timberAim(v,goal,arm){
 const rows=nearFeatures(v.x,v.z);
 if(!rows.length)return goal;
 const dx=goal.x-v.x,dz=goal.z-v.z,d=Math.hypot(dx,dz);
 if(d<.25)return goal;
 const sn=dx/d,cs=dz/d;
 let nearest=Infinity,target=goal;
 for(const o of rows){
  const x=o.x-v.x,z=o.z-v.z,t=x*sn+z*cs;
  if(t<=.02||t>=nearest||t>d+.16)continue;
  const side=x*cs-z*sn,gap=o.r+arm;
  if(Math.abs(side)>=gap)continue;
  nearest=t;
  const q=(side>0?-1:1)*(gap+.28);
  target={x:o.x+cs*q,z:o.z-sn*q};
 }
 return target;
}
