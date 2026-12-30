import {clamp} from './catalog.js';
import {constrain,mouth,hinge,gateLift,dist} from './range.js';
import {horseSpace,mounted,boarding} from './horse.js';

// A short capsule for chest to haunches, with a narrower, offset head.
// The forward extent matters at a fence as much as at another shoulder.
function body(v,radius,shaft,nose=0,cheek=0){
 return {v,radius,shaft,nose,cheek,x:v.x,z:v.z,u:0,w:0,mass:1,locked:false};
}
export function bodies(s){
 return s.outing.herd.map(v=>{
  const c=s.herd.find(c=>c.id===v.id);
  const f=clamp((c.kg/520)**.335,.56,1.16);
  const b=body(v,.334+.221*f,.684*f,1.392*f,.311*f);
  b.stock=c;b.front=f*1.742;b.back=f*1.182;
  return b;
 });
}
function align(b){
 b.u=Math.sin(b.v.angle);b.w=Math.cos(b.v.angle);return b;
}
export function handlers(p){
 const all=[];
 for(const r of p.riders)if(r){
  const h=r.horse;
  if(h){
   const b=body(h,.538,.765,1.33,.301);
   b.kind='horse';b.owner=r;b.mass=4;b.riding=mounted(r);
   b.locked=boarding(r)||h.mode==='stay'||r.race?.mode==='ready';
   all.push(b);
  }
  if(!mounted(r)){
   const b=body(r,r.picnic?1.284:.387,0);
   b.kind='human';b.owner=r;b.locked=!!(r.picnic||r.hello||boarding(r)||h?.mode==='call');b.mass=2;
   all.push(b);
  }
 }
 if(p.seek){
  const {calf,dam}=p.seek;
  const small=body(calf,.421,.414,.84,.242),large=body(dam,.558,.69,1.39,.32);
  small.kind=large.kind='guest';large.locked=true;small.mass=3;all.push(small,large);
 }
 if(p.helper&&!p.drive&&!p.fold){
  const b=body(p.helper,.395,0);
  b.kind='hand';b.mass=.6;all.push(b);
 }
 const dog=body(p.dog,.265,.296,.536,.153);
 dog.kind='dog';all.push(dog);
 return all;
}
function project(p,b,x,z){
 const v=b.v;
 let q;
 if(b.stock)q=constrain(p,v,x,z,.62,b.front,b.back);
 else if(b.kind==='horse')q=horseSpace(p,v,x,z);
 else if(b.kind==='guest')q=constrain(p,v,x,z,.472,1.09,.75);
 else q=constrain(p,v,x,z,b.kind==='dog'?.289:.39,b.nose+b.cheek,b.kind==='dog'?.538:0);
 v.x=q.x;v.z=q.z;
}
// Find the signed penetration along the shortest separating direction.  A
// normal component left over at a rail is transferred to the other body.
function settle(p,a,b,nx,nz,depth){
 if(a.locked&&b.locked)return false;
 // The hired trail hand steps aside even for a parked animal or a dog.
 const f=a.kind==='hand'?1:b.kind==='hand'?0:
  a.locked||b.kind==='dog'?0:b.locked||a.kind==='dog'?1:
  a.stock&&!b.stock?1:!a.stock&&b.stock?0:b.mass/(a.mass+b.mass);
 const amount=Math.min(.18,depth+.0008);
 const dx=nx*amount,dz=nz*amount;
 if(f>0){
  const x=a.v.x,z=a.v.z;
  project(p,a,x+dx*f,z+dz*f);
  if(f===1&&!b.locked&&a.kind!=='dog'&&a.kind!=='hand'){
   const held=amount-(a.v.x-x)*nx-(a.v.z-z)*nz;
   if(held>.002)project(p,b,b.v.x-nx*held,b.v.z-nz*held);
  }
 }
 if(f<1)project(p,b,b.v.x-dx*(1-f),b.v.z-dz*(1-f));
 return true;
}
function muzzle(p,a,b,x,z){
 // The hand is the intended contact for the animal being greeted.
 // Keep both torsos solid and permit only that muzzle to reach the palm.
 if(!a.nose||a.stock&&b.kind==='human'&&b.v.hello?.tag===a.v.id)return false;
 x+=a.u*a.nose;z+=a.w*a.nose;
 const t=clamp(x*b.u+z*b.w,-b.shaft,b.shaft);
 const gap=a.cheek+b.radius;
 let dx=x-t*b.u,dz=z-t*b.w;
 let d2=dx*dx+dz*dz;
 if(d2<gap*gap){
  const d=Math.sqrt(d2);
  return settle(p,a,b,d?dx/d:a.w,d?dz/d:-a.u,gap-d);
 }
 if(!b.nose)return false;
 dx=x-b.u*b.nose;dz=z-b.w*b.nose;
 d2=dx*dx+dz*dz;
 const heads=a.cheek+b.cheek;
 if(d2>=heads*heads)return false;
 const d=Math.sqrt(d2);
 return settle(p,a,b,d?dx/d:a.w,d?dz/d:-a.u,heads-d);
}
function separate(p,a,b){
 const x=a.v.x-b.v.x,z=a.v.z-b.v.z,d2=x*x+z*z;
 if(d2>16||a.locked&&b.locked)return false;
 if(a.owner&&a.owner===b.owner&&(boarding(a.owner)||mounted(a.owner)))return false;
 if((a.v.z-mouth)*(b.v.z-mouth)<0&&(gateLift(p)<.9||Math.abs(a.v.x)>hinge||Math.abs(b.v.x)>hinge))return false;
 const span=a.radius+b.radius,max=span+a.shaft+b.shaft;
 if(d2<max*max){
  const cross=Math.abs(a.u*b.w-a.w*b.u);
  const p1=x*a.w-z*a.u,p2=x*b.w-z*b.u;
  let depth=span+cross*b.shaft-Math.abs(p1);
  const second=span+cross*a.shaft-Math.abs(p2);
  let nx=a.w,nz=-a.u,sign=p1<0?-1:1;
  if(second<depth){depth=second;nx=b.w;nz=-b.u;sign=p2<0?-1:1}
  if(depth>0&&d2>.00001){
   const d=Math.sqrt(d2);
   const radial=span+(Math.abs(x*a.u+z*a.w)*a.shaft+Math.abs(x*b.u+z*b.w)*b.shaft)/d-d;
   if(radial<depth){depth=radial;nx=x/d;nz=z/d;sign=1}
  }
  if(depth>0)return settle(p,a,b,nx*sign,nz*sign,depth);
 }
 return muzzle(p,a,b,x,z)||muzzle(p,b,a,-x,-z);
}
// Ease a path through a bunch *before* solid-body contact. Give way
// perpendicular to the direction of travel instead of pushing a cow
// endlessly in front of the rider. This never changes an ear tag, owner,
// ration or the instruction to stay. Another team's parked cow stays put.
function leaveLane(p,b,hands,dt){
 const v=b.v;
 let best=0,x=0,z=0;
 for(const h of hands){
  if(h.kind!=='human'&&!(h.kind==='horse'&&h.riding)||h.locked)continue;
  const r=h.owner;
  if(r.race||r.picnic||r.hello||r.cut||p.fold||p.drive||p.muster?.hands[p.riders.indexOf(r)])continue;
  const call=r.spaceUntil>p.time;
  if(!call&&(r.heading==null||Math.hypot(r.tx-r.x,r.tz-r.z)<.115))continue;
  if(v.parked&&(!call||p.riders[v.leader]!==r))continue;
  const u=v.x-r.x,w=v.z-r.z,d2=u*u+w*w;
  if(d2>23||(r.z-mouth)*(v.z-mouth)<0&&(gateLift(p)<.9||Math.abs(v.x)>hinge))continue;
  const forward=r.heading==null||Math.sin(r.angle)*(r.tx-r.x)+Math.cos(r.angle)*(r.tz-r.z)>=-.02?1:-1;
  const along=forward*(h.u*u+h.w*w),side=h.w*u-h.u*w;
  if(along< -1.22||along>2.52+h.shaft+(call?.88:0))continue;
  const width=h.radius+b.radius+Math.abs(h.u*b.w-h.w*b.u)*b.shaft+(call?.81:.48);
  if(Math.abs(side)>width)continue;
  const weight=(call?1.94:1.62)*Math.min(1,(width-Math.abs(side))*2.2)*Math.min(1,(along+1.22)*1.6);
  if(weight<=best)continue;
  const sign=Math.abs(side)>.03?Math.sign(side):(v.id%2?1:-1);
  best=weight;x=h.w*sign;z=-h.u*sign;
 }
 if(best){
  const amount=Math.min(.095,dt*best);
  const goal=constrain(p,v,v.x+x*amount,v.z+z*amount,.62,b.front,b.back);
  if(Math.hypot(goal.x-v.x,goal.z-v.z)<amount+.027){
   v.x=goal.x;v.z=goal.z;
   b.locked=false;
  }
 }
}
export function spaceHerd(p,animals,hands,dt){
 for(const b of hands){
  align(b);
  // An approach may become a mount after handlers() took its snapshot.
  // Keep the actual step and saddle fixed even on that first frame.
  if(b.kind==='horse'&&boarding(b.owner))b.locked=true;
  if(b.kind==='horse'&&!b.locked)project(p,b,b.v.x,b.v.z);
 }
 for(const b of animals){
  align(b);
  const v=b.v,rider=p.riders[v.leader];
  b.locked=!!v.parked;
  if(!b.driven&&dt>0)leaveLane(p,b,hands,dt);
  b.mass=rider.hello?.tag===v.id?57:v.waiting?16:rider.cut?.tag===v.id?9:1;
  if(!b.locked&&(Math.abs(v.z-mouth)<2.94||v.z<-29||v.z>30||v.x<-35))project(p,b,v.x,v.z);
 }
 for(let pass=0;pass<5;pass++){
  let collisions=0;
  for(let i=0;i<hands.length;i++)for(let j=i+1;j<hands.length;j++)if(separate(p,hands[i],hands[j]))collisions++;
  for(let i=0;i<animals.length;i++){
   const v=animals[i];
   for(let j=i+1;j<animals.length;j++)if(separate(p,v,animals[j]))collisions++;
   for(const rider of hands)if(separate(p,v,rider))collisions++;
  }
  if(!collisions)break;
 }
 for(const b of hands)if(b.kind==='horse'&&mounted(b.owner)){
  b.owner.x=b.v.x;b.owner.z=b.v.z;
 }
}
// Only completed movement winds the odometer. A blocked horse no longer
// accumulates distance or kicks up dust by pushing against a barrel.
export function measureStride(animals,hands,dt){
 if(!(dt>0))return;
 for(const b of animals){
  const v=b.v,moved=dist(v,b);
  v.speed=moved<.04*dt?0:Math.min(7.5,moved/dt);
  if(!v.waiting)v.walk+=v.speed*dt;
  b.x=v.x;b.z=v.z;
 }
 for(const b of hands){
  const v=b.v,moved=dist(v,b);
  if(b.kind==='horse'&&mounted(b.owner)){
   const actual=b.riding?Math.min(v.speed*dt,moved):0;
   // Mounted acceleration starts with a step of a*dt². A distance dead
   // zone cancels every stride at high refresh rates or on a short substep.
   v.speed=b.owner.speed=actual/dt;
   v.metres+=actual;
  }else if(!b.locked)v.speed=moved<.02*dt?0:Math.min(v.speed,moved/dt);
 }
}
