import {streetBounds,railBreaks,onStreet} from './street.js';
import {aisleDrift,doorContact} from './entrance.js';
import {custom,recoverPose} from './freight.js';
import {highwayStart,onCounty,countyNorth,countySouth,streetLimit,roadPose,safeRoadX} from './highway.js';
// Coordinates are the Blender footprints in metres (+Z faces the highway).
// The junction and both delivery bays are part of the walkable space.
export const bounds={west:-38,east:30,back:-18,front:13.5,road:23,outer:32,end:highwayStart};
// Low items carry a fifth value for camera height. A walking body still
// respects the full footprint, even when the lens can look over the top.
const walls=[
 [-7.17,7.17,-4.97,-4.55],[-7.17,-6.79,-4.88,4.75],[6.77,7.18,-4.88,-3.15],[6.77,7.18,-1.78,4.75],
 [-3.72,-1.5,3.82,4.58],[-7.17,-1.07,4.566,4.98],[1.07,7.17,4.566,4.98],[-4.996,4.996,-1.733,-.42,1.26],
 [-6.79,5.62,-4.61,-3.364],[-3.34,-1.92,-.43,.34,1.06],[1.92,3.34,-.43,.34,1.06],
 [-6.83,-4.56,2.08,4.41,1.41],[4.56,6.83,2.08,4.41,1.41],[-28.32,-23.91,-7.51,-6.671],[-20.09,-15.7,-7.51,-6.671],[-28.31,-27.8,-15.89,-7.38],[-16.19,-15.7,-15.89,-7.38],
 [-28.23,-15.7,-16.047,-15.64],
 // Four bays per side. The pump grip reaches closer than the stationary tank.
 [-27.89,-25.099,-15.69,-7.31,2.38],[-18.901,-15.87,-15.69,-7.31,2.38],
 [-25.33,-18.67,-15.69,-13.63,2.07],[-21.354,-20.861,-13.76,-13.358,2.05],
 [-34.1,-27.90,7.27,7.57,1.455],[-25.1,-16.89,7.27,7.57,1.455],[-14.1,-9.71,7.27,7.57,1.455],[-34.18,-33.84,-6,7.51,1.455],
 [-34.1,-23.91,-5.91,-5.68,1.455],[-20.09,-9.71,-5.91,-5.68,1.455],[-9.93,-9.68,1.817,7.49,1.455],[-9.93,-9.68,-5.93,-.175,1.455],
 [-22.15,-21.87,1.606,7.47,1.455],[-22.15,-21.87,-5.9,-1.016,1.455],[-33.9,-29,-5,-1.89,2.84],
 [-33.07,-29.08,-16.39,-7.52],[-13.38,-10.067,-10.78,-7.47],
 [40.2,47.8,26.94,31.97],[-52.8,-45.2,26.94,31.97],
 [-38,30,-18.2,-17.81,1.455],[-38.2,-37.81,-18.24,13.7,1.455],[29.79,30.22,-18.23,13.7,1.455],
 [-38,-29.9,13.39,13.64,1.455],[-26.1,-15.9,13.39,13.64,1.455],[9.9,20.1,13.39,13.64,1.455],[22.9,30,13.39,13.64,1.455],
 [11.29,14.18,-5.16,-4.68],[15.82,18.68,-5.16,-4.68],[11.42,11.78,-11,-4.91],[18.24,18.56,-11,-4.91],
 [11.47,18.52,-11.2,-10.84],[12,14,-10.063,-7.37,1.29],[16.89,18.16,-8.93,-5.81,1.45],
 // Walls, sill and curtain folds, the headboard, cedar chest, logs and hot stove.
 [11.72,14.095,-5.374,-5.05],[15.905,18.25,-5.374,-5.05],
 [11.74,14.17,-10.893,-10,1.686],[14.084,16.223,-10.89,-9.95,.927],
 [14.063,16.327,-10.89,-10.29],[15.94,17.94,-10.88,-9.24,1.53],
 [16.72,17.55,-10.53,-9.487],[16.864,18.205,-8.98,-5.804,1.817],
 [10.44,12.78,5.91,7.13,2.72],[-9.45,-7.744,9.666,10.34],
 // Bottles, till, trophy and the lanterns also provide lens clearance.
 // The counter itself already blocks the same footprints for pedestrians.
 [-1.09,-.47,-1.46,-.837,1.72],[-.22,.88,-.98,-.51,1.48],
 // The projecting display case and the hanging photo board inside the storefront.
 [2.88,4.475,4.303,4.598,2.492],[1.363,2.835,4.48,4.598,2.494],
 // Refrigerator pull handles and the foot rail project from the cabinets.
 [-6.41,-3.8,-3.42,-3.286,2.04],[-4.61,4.61,-.43,-.32,.43]
];
for(const x of [-26,-15])for(const z of [-3.756,5.97])walls.push([x-1.61,x+1.61,z-.45,z+.45,.97]);
for(const x of [17.2,20.24,23.28])for(const z of [6.68,9.31])walls.push([x-1.31,x+1.31,z-.94,z+.94,1.91]);
walls.push([25.14,26.83,7.73,8.82],[20.36,22.21,1.76,4.52]);
walls.push([11.76,13.65,-3.25,-2.92,1.31],[16.35,18.3,-3.25,-2.92,1.31],[-15.31,-12.23,-5.66,-4.31,1.51]);
for(const x of [44,-49])for(const side of [-3.36,3.36])walls.push([x+side-.13,x+side+.13,25.78,26.04]);
for(let x=-65;x<63;x+=18)walls.push([x-.16,x+.16,27.84,28.16]);
// No break between the pasture fence and the shoulder. Keep a visual rail
// on each side of the old highway as it joins the two winding routes.
const {west,east,back,front,outer,end}=bounds;
walls.push([-end,west,front-.11,front+.11,1.23],[east,end,front-.11,front+.11,1.23],
 ...railBreaks(end).map(([a,b])=>[a,b,outer-.1,outer+.1,1.23]),...streetBounds);

export const walkerRadius=.386;
export function inside(x,z,r=0){
 if(Math.abs(x)>end)return onCounty(x,z,r);
 return onStreet(x,z,r)||z>=back+r&&z<=outer-r&&
   (z>=front+r||x>=west+r&&x<=east-r);
}
export function blocked(x,z,r=walkerRadius,y=0){
 if(!inside(x,z,r))return true;
 for(const v of walls){
  if(x<v[0]-r||x>v[1]+r||z<v[2]-r||z>v[3]+r||v.length===5&&y>v[4]+r)continue;
  const dx=Math.max(v[0]-x,x-v[1],0),dz=Math.max(v[2]-z,z-v[3],0);
  if(dx*dx+dz*dz<=r*r)return true;
 }
 return false;
}

// Oriented body of the pickup, with clearance for fenders and bumpers.
// Cab mirrors are 2.447 m across. The frontal width used by the swept
// truck includes both mirrors. Feet may approach the narrower wheel arches.
const width=1.226,length=2.52;
export function pickup(x,z,angle){
 return {x,z,angle,sn:Math.sin(angle),cs:Math.cos(angle)};
}
export function hitsTruck(t,x,z,r){
 const dx=x-t.x,dz=z-t.z;
 if(Math.abs(dx)>2.8+r||Math.abs(dz)>2.8+r)return false;
 const side=Math.abs(dx*t.cs-dz*t.sn),along=dx*t.sn+dz*t.cs;
 const u=Math.max(0,side-1.136),v=Math.max(0,Math.abs(along)-length);
 if(u*u+v*v<=r*r)return true;
 return Math.max(0,side-width)**2+Math.max(0,Math.abs(along-.754)-.058)**2<=r*r;
}
// A growing rump, belly, shoulders, ear sweep and muzzle, measured on
// cattle.glb. The last radius is small so two calves can still touch noses.
const profile=[[-.914,.404],[-.647,.548],[-.246,.579],[.185,.58],[.603,.532],[1.097,.632],[1.421,.364]];
export function cowBody(x,z,angle,scale){
 return {x,z,sn:Math.sin(angle),cs:Math.cos(angle),scale};
}
export function hitsCow(c,x,z,r){
 const dx=x-c.x,dz=z-c.z,k=c.scale;
 if(Math.abs(dx)>1.81*k+r||Math.abs(dz)>1.81*k+r)return false;
 const u=dx*c.cs-dz*c.sn,v=dx*c.sn+dz*c.cs;
 if(Math.abs(u)>r+.634*k)return false;
 for(const [axis,radius] of profile)if(u*u+(v-axis*k)**2<=(radius*k+r)**2)return true;
 return false;
}
export function cowsTouch(a,b,gap=0){
 const span=(a.scale+b.scale)*1.81+gap;
 if((a.x-b.x)**2+(a.z-b.z)**2>span*span)return false;
 for(const [axis,radius] of profile){
  const d=axis*a.scale;
  if(hitsCow(b,a.x+a.sn*d,a.z+a.cs*d,radius*a.scale+gap))return true;
 }
 return false;
}
export function cowFits(c,t,others=[],self=null){
 for(const [axis,radius] of profile){
  const d=c.scale*axis,x=c.x+c.sn*d,z=c.z+c.cs*d,r=radius*c.scale;
  if(blocked(x,z,r)||t&&hitsTruck(t,x,z,r))return false;
 }
 for(const b of others)if(b!==self&&cowsTouch(c,b))return false;
 return true;
}
export function driveable(t,cows=[]){
 const {x,z,sn,cs}=t,a=Math.abs(sn),b=Math.abs(cs),ex=width*b+length*a,ez=width*a+length*b;
 if(!inside(x,z))return false;
 if(Math.abs(x)+ex>end){
  // Four corners plus side midpoints at the rail, even on tight bends.
  for(const u of [-width,width])for(const v of [-length,0,length]){
   const px=x+cs*u+sn*v,pz=z-sn*u+cs*v;
   if(!onCounty(px,pz,.035))return false;
  }
 }else if(z-ez<=back||z+ez>=outer)return false;
 // SAT on both sets of axes catches a corner clipping a gate while turning.
 for(const v of walls){
  if(x<v[0]-ex||x>v[1]+ex||z<v[2]-ez||z>v[3]+ez)continue;
  const dx=x-(v[0]+v[1])*.5,dz=z-(v[2]+v[3])*.5;
  const rx=(v[1]-v[0])*.5,rz=(v[3]-v[2])*.5;
  if(Math.abs(dx*cs-dz*sn)<=width+rx*b+rz*a&&Math.abs(dx*sn+dz*cs)<=length+rx*a+rz*b)return false;
 }
 for(const c of cows){
  if(Math.abs(x-c.x)>5||Math.abs(z-c.z)>5)continue;
  for(const [o,r] of profile){
   if(hitsTruck(t,c.x+c.sn*c.scale*o,c.z+c.cs*c.scale*o,c.scale*r))return false;
  }
 }
 return true;
}

export function free(x,z,t,cows=[],r=walkerRadius){
 if(blocked(x,z,r)||t&&hitsTruck(t,x,z,r))return false;
 for(const cow of cows)if(hitsCow(cow,x,z,r))return false;
 return true;
}
// Validate the start point as well as the destination. Herd changes, loading
// an old save or parking over a map marker can invalidate yesterday's pose.
export function safePoint(x,z,t,cows=[]){
 if(free(x,z,t,cows))return {x,z};
 if(Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x)<streetLimit(x)+6&&z>countyNorth-8&&z<countySouth+8){
  for(let i=1;i<=36;i++){
   const count=8+3*i,d=.158*i;
   for(let j=0;j<count;j++){
    const a=j*Math.PI*2/count,u=x+d*Math.cos(a),v=z+d*Math.sin(a);
    if(free(u,v,t,cows,walkerRadius+.021)&&(free(u+.49,v,t,cows)||free(u-.49,v,t,cows)||
     free(u,v-.49,t,cows)||free(u,v+.49,t,cows)))return {x:u,z:v};
   }
  }
 }
 return courtyard(t,cows);
}
export function courtyard(t,cows=[]){
 for(const x of [0,-4,4,-8])if(free(x,7,t,cows,.62))return {x,z:7};
 return {x:0,z:10.6};
}
export function dismount(t,cows=[]){
 // Check the path as well as the landing. Don't exit through the thin wall of a building.
 for(const [u,v] of [[-1.71,.1],[1.71,.1],[-1.71,-1.25],[1.71,-1.25],[0,-3.2],[0,3.2]]){
  const dx=u*t.cs+v*t.sn,dz=-u*t.sn+v*t.cs,x=t.x+dx,z=t.z+dz;
  if(!free(x,z,t,cows))continue;
  let ok=true;
  for(let i=1;i<=12;i++)if(!free(t.x+dx*i/12,t.z+dz*i/12,null,cows,.2)){ok=false;break}
  if(ok)return {x,z};
 }
 return null;
}
// Slide a boot along the rounded shoulder that stopped it. Testing only X
// then Z leaves a straight-ahead input with no way around a muzzle, even
// when there is a wide gap beside it. Never steer through walls or pickups.
function shoulder(pos,dx,dz,cows,clear){
 const len=Math.hypot(dx,dz);
 if(!len)return false;
 const x=pos.x+dx,z=pos.z+dz;
 let nx=0,nz=0,deepest=0;
 for(const c of cows){
  if(!hitsCow(c,x,z,walkerRadius))continue;
  for(const [offset,radius] of profile){
   const u=x-c.x-offset*c.scale*c.sn,v=z-c.z-offset*c.scale*c.cs;
   const d=Math.hypot(u,v),depth=walkerRadius+radius*c.scale-d;
   if(depth>deepest&&d>.001){nx=u/d;nz=v/d;deepest=depth}
  }
 }
 if(!deepest)return false;
 const sign=dx*nz-dz*nx>=0?1:-1;
 for(const side of [sign,-sign]){
  if(side!==sign&&Math.abs(dx*nz-dz*nx)>.18*len)break;
  const u=(nz*side+.118*nx)*len*.84,v=(-nx*side+.118*nz)*len*.84;
  if(clear(pos.x+u,pos.z+v)){pos.x+=u;pos.z+=v;return true}
 }
 return false;
}
export function walkStep(pos,dx,dz,t,cows,door){
 const clear=(x,z)=>free(x,z,t,cows)&&(door==null||!doorContact(x,z,walkerRadius,door));
 const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.085));
 dx/=n;dz/=n;
 for(let i=0;i<n;i++){
  const sx=dx+(door==null?0:aisleDrift(pos.x,pos.z,dx,dz));
  if(clear(pos.x+sx,pos.z+dz)){pos.x+=sx;pos.z+=dz}
  else if(cows?.length&&shoulder(pos,sx,dz,cows,clear))continue;
  else if(sx&&clear(pos.x+sx,pos.z))pos.x+=sx;
  else if(dz&&clear(pos.x,pos.z+dz))pos.z+=dz;
  else break;
 }
}
export function driveStep(start,distance,turn,cows){
 // Subdivide by the fastest moving corner, including reverse and pivoting.
 const n=Math.max(1,Math.ceil((Math.abs(distance)+2.8*Math.abs(turn))/.09)),step=distance/n;
 let t=start,travel=0;
 for(let i=0;i<n;i++){
  const angle=t.angle+turn/n;
  const next=pickup(t.x+Math.sin(angle)*step,t.z+Math.cos(angle)*step,angle);
  if(!driveable(next,cows))return {t,travel,stopped:true};
  t=next;travel+=step;
 }
 return {t,travel,stopped:false};
}

export function restartTruck(route){
 if(!route)return pickup(6.77,9.34,-1.12);
 const {east,step}=route;
 if(custom(route)){
  const {x,z,angle}=recoverPose(route);return pickup(x,z,angle);
 }
 if(route.v===2&&step>=2){
  const p=roadPose(safeRoadX(route),east);
  return pickup(p.x,p.z,p.angle);
 }
 if(route.v===2)return pickup(east?-12:4,10.8,0);
 return pickup(east?-12:4,step?bounds.road:10.8,step?(east?1:-1)*Math.PI/2:0);
}

// The field labels and nearby-action key should respect a closed building
// even if the station behind it happens to be within the interaction radius.
// A door leaf is transparent glass. Its jambs still occlude like any wall.
export function clearView(from,to,reach=0){
 const dx=to.x-from.x,dz=to.z-from.z,dy=to.y-from.y;
 const d=Math.hypot(dx,dz);
 if(d<=reach+.005)return true;
 const end=1-reach/d;
 for(const w of walls){
  if(w[0]>Math.max(from.x,to.x)||w[1]<Math.min(from.x,to.x)||w[2]>Math.max(from.z,to.z)||w[3]<Math.min(from.z,to.z))continue;
  let enter=0,exit=end;
  if(Math.abs(dx)>1e-8){
   const a=(w[0]-from.x)/dx,b=(w[1]-from.x)/dx;
   enter=Math.max(enter,Math.min(a,b));exit=Math.min(exit,Math.max(a,b));
  }
  if(Math.abs(dz)>1e-8){
   const a=(w[2]-from.z)/dz,b=(w[3]-from.z)/dz;
   enter=Math.max(enter,Math.min(a,b));exit=Math.min(exit,Math.max(a,b));
  }
  if(enter>=exit||w.length===5&&from.y+dy*(dy>0?enter:exit)>w[4])continue;
  return false;
 }
 return true;
}
