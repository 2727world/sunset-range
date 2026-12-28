import {clamp} from './catalog.js';
import {constrain,mouth,hinge,gateLift} from './range.js';

// In plan view the heavy part of each animal is a short rounded capsule.
// Scale by live weight, using the same cube-root curve as its mesh.
function body(v,radius,shaft,stock=null){
 return {v,radius,shaft,stock,x:v.x,z:v.z,u:0,w:0,mass:1};
}
export function bodies(s){
 return s.outing.herd.map(v=>{
  const c=s.herd.find(c=>c.id===v.id);
  const f=clamp((c.kg/520)**.335,.56,1.16);
  return body(v,.334+.221*f,.684*f,c);
 });
}
function align(b){
 b.u=Math.sin(b.v.angle);b.w=Math.cos(b.v.angle);return b;
}
function push(p,b,x,z){
 const v=b.v,q=constrain(p,v,v.x+x,v.z+z,.62);
 v.x=q.x;v.z=q.z;
}
// Project two centre lines onto each perpendicular and the line between
// their centres. The shortest separating direction lets cattle pass side
// by side. Keep the bank and rails solid on every pass.
function separate(p,a,b,free){
 const x=a.v.x-b.v.x,z=a.v.z-b.v.z,d2=x*x+z*z;
 const span=a.radius+b.radius,max=span+a.shaft+b.shaft;
 if(d2>=max*max)return false;
 if((a.v.z-mouth)*(b.v.z-mouth)<0&&(gateLift(p)<.89||Math.abs(a.v.x)>hinge||Math.abs(b.v.x)>hinge))return false;
 const cross=Math.abs(a.u*b.w-a.w*b.u);
 let p1=x*a.w-z*a.u,p2=x*b.w-z*b.u;
 let depth=span+cross*b.shaft-Math.abs(p1);
 const second=span+cross*a.shaft-Math.abs(p2);
 if(depth<=0||second<=0)return false;
 let nx=a.w,nz=-a.u,sign=p1<0?-1:1;
 if(second<depth){depth=second;nx=b.w;nz=-b.u;sign=p2<0?-1:1}
 if(d2>.00001){
  const d=Math.sqrt(d2);
  const radial=span+(Math.abs(x*a.u+z*a.w)*a.shaft+Math.abs(x*b.u+z*b.w)*b.shaft)/d-d;
  if(radial<=0)return false;
  if(radial<depth){depth=radial;nx=x/d;nz=z/d;sign=1}
 }
 if(a.v.parked&&(!free||b.v.parked))return false;
 const weight=a.v.parked?0:!free||b.v.parked?1:b.mass/(a.mass+b.mass);
 const offset=sign*Math.min(.171,depth+.001);
 if(weight)push(p,a,nx*offset*weight,nz*offset*weight);
 if(free&&weight<1)push(p,b,-nx*offset*(1-weight),-nz*offset*(1-weight));
 return true;
}
export function spaceHerd(p,animals,dt){
 const anchors=[];
 for(const r of p.riders)if(r){
  const h=r.horse;
  if(h)anchors.push(align(body(h,.566,.811)));
  if(!h||h.mode!=='ride')anchors.push(align(body(r,r.picnic?1.34:.388,0)));
 }
 for(const b of animals){
  align(b);
  const rider=p.riders[b.v.leader];
  b.mass=b.v.waiting||b.v.parked?16:rider.hello?.tag===b.v.id?24:rider.cut?.tag===b.v.id?9:1;
 }
 for(let pass=0;pass<4;pass++){
  let collisions=0;
  for(let i=0;i<animals.length;i++){
   const v=animals[i];
   for(let j=i+1;j<animals.length;j++)if(separate(p,v,animals[j],true))collisions++;
   for(const rider of anchors)if(separate(p,v,rider,false))collisions++;
  }
  if(!collisions)break;
 }
 for(const b of animals){
  const v=b.v;
  // A blocked cow can lower its head. Count the route actually covered,
  // not steps attempted into the back of the animal in front.
  const moved=Math.hypot(v.x-b.x,v.z-b.z);
  v.speed=moved<.002?0:Math.min(7.5,moved/dt);
  if(!v.waiting)v.walk+=v.speed*dt;
  b.x=v.x;b.z=v.z;
 }
}
