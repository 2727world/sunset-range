// One coordinate system for fences, paths, the water's edge and animal hooves.
import {extent} from './country.js';
import {uplandHeight,slidePast} from './terrain.js';
import {clamp} from './catalog.js';
export const grounds={
 west:{x:-19,z:-4,r:9.1,title:'西坡苜蓿',field:1},
 east:{x:3,z:-16.6,r:9.3,title:'东坡牧草',field:0},
 spring:{x:20.7,z:-1,r:7.95,title:'白石溪'},
 shade:{x:-19.6,z:-22.1,r:7.2,title:'松林山脊'},
 gate:{x:0,z:25.5,r:6.47,title:'木门归栏'}
};
export const near=(v,site)=>Math.hypot(v.x-site.x,v.z-site.z)<=site.r;
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const coursePosts=[{x:6.3,z:5.38},{x:-6.3,z:5.38},{x:0,z:-5.76}];
export const mouth=18.1,hinge=5.05;
export const bounds={...extent,right:31,bottom:32,pen:9.4};
export const creek=z=>25.5+1.47*Math.sin(z*.26)+1.42*Math.sin(z*.077);
export const heightAt=(x,z)=>{
 const hill=clamp((13-z)/27,0,1);
 const hill2=hill*hill*(3-2*hill);
 const shore=clamp((creek(z)-x)/6.5,0,1);
 const roll=.33*Math.cos(x*.195+z*.061)+.29*Math.sin(z*.264-x*.072);
 const bluff=3.28*Math.exp(-((x+22)**2+(z+23)**2)*.0043);
 const land=(roll+bluff+.41)*hill2*shore*shore*(3-2*shore);
 return uplandHeight(x,z,land)-.49*clamp((x-creek(z)+1.1)/1.65,0,1);
};
export const gateLift=p=>p.opened==null?0:clamp((p.time-p.opened)/1.34,0,1);
export const allowed=(x,z)=>Number.isFinite(x)&&Number.isFinite(z)&&x>=bounds.left&&x<=bounds.right&&z>=bounds.top&&z<=bounds.bottom;
export function boundPoint(x,z,r=.38){
 z=clamp(z,bounds.top,bounds.bottom);
 const width=z>mouth?bounds.pen-r:Infinity;
 return {x:clamp(x,Math.max(-width,bounds.left),Math.min(width,creek(z)-r)),z};
}
// Funnel an outside target through the real opening rather than sliding
// along the rail at an angle. Keep callers on their own side of a latched gate.
export function trailAim(p,v,x,z,radius){
 const inside=v.z>mouth,across=inside!==(z>mouth);
 const width=hinge-radius-.35;
 if(across||Math.abs(v.z-mouth)<1.18&&Math.abs(v.x)<hinge){
  if(gateLift(p)<.9&&inside)return boundPoint(x,Math.max(z,mouth+radius+.5),radius);
  if(across&&(Math.abs(v.x)>width||Math.abs(x)>width||Math.abs(v.z-mouth)>1.35)){
   // Near a jamb leave enough space to turn a full-length animal.
   // Asking it to reverse to a fixed staging line causes a back-and-forth
   // when a second animal is already waiting at the other end.
   const t=Math.abs(v.x)>width?clamp(Math.abs(v.z-mouth),radius+.89,2.4):-1.64;
   const margin=radius>.45?.91:.39;
   return {x:clamp(.22*x+.48*v.x,-width+margin,width-margin),z:mouth+(inside?t:-t)};
  }
 }
 return boundPoint(x,z,radius);
}
// The leaves fold against the outside of the fixed fence. Use the same
// hinge offset and travel in the meadow mesh and collision envelope.
export const gateOffset=.214,gateAngle=Math.PI-.054;
export const gateTurn=p=>{
 const t=gateLift(p);return gateAngle*t*t*(3-2*t);
};
// A slot in a fence has two blocking faces. Approaching along the fence
// should stop at its face; a traveller already IN the slot slides along
// the jamb. Projecting both coordinates at once can move a person across
// most of the meadow when the pointer lands just behind the timber.
export function constrain(p,v,x,z,r,front=0,back=0){
 const side=v.z>mouth?1:-1;
 const sx=front?Math.sin(v.angle):0,sz=front?Math.cos(v.angle):0;
 const left=Math.max(r,-sx*front,sx*back),right=Math.max(r,sx*front,-sx*back);
 const fore=Math.max(r,-sz*front,sz*back),aft=Math.max(r,sz*front,-sz*back);
 const open=gateLift(p)>=.9;
 const lo=-hinge+.209+left,hi=hinge-.209-right;
 if(!open||x<lo||x>hi){
  // Upper bound on an open gate leaf, including the projecting latch.
  const reach=Math.abs(x)+Math.max(left,right)-hinge;
  const over=side>0?.333:reach>-.21&&Math.abs(x)-Math.max(left,right)<hinge+5.25?
   gateOffset+.302+clamp(reach,0,5.05)*Math.sin(gateTurn(p)):.155;
  const pad=(side>0?fore:aft)+over;
  if((z-mouth)*side<pad){
   const toJamb=Math.max(lo-x,x-hi);
   if(open&&Math.abs(v.x)<hinge&&toJamb<pad-(z-mouth)*side&&
      (v.z-mouth)*side<pad+.001)x=clamp(x,lo,hi);
   else z=mouth+side*pad;
  }
 }
 z=clamp(z,Math.max(bounds.top,bounds.top-1.16+fore),Math.min(32,32.75-aft));
 if(z>mouth)x=clamp(x,-9.74+left,9.74-right);
 else {
  x=Math.max(x,bounds.left-1.27+left);
  return boundWithTimber(v,x,z,r,front,back);
 }
 return boundPoint(x,z,r);
}
function boundWithTimber(v,x,z,r,front,back){
 const pt=slidePast(v,x,z,r,front,back);
 return boundPoint(pt.x,pt.z,r);
}
export function safeTarget(p,x,z){
 if(p.opened===null)z=Math.max(z,mouth+.88);
 return boundPoint(x,z);
}

// Share the view of the creek from the slopes to either side. Stacking
// several riders on the centre of the approach blocks calves behind them.
export function waypoint(p,seat,id){
 const {x,z}=grounds[id];
 const team=p.riders.flatMap((v,i)=>v?[i]:[]);
 if(team.length<=1)return {x,z};
 const i=team.indexOf(seat);
 if(id==='spring')return {x:x-(i<2?1.74:4.63),z:z+(i%2?1:-1)*3.82};
 const a=i*Math.PI*2/team.length+.215;
 const span=id==='shade'?2.76:id==='gate'?1.98:1.83;
 return {x:x+span*Math.cos(a),z:z+span*Math.sin(a)};
}
