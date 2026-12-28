// One coordinate system for fences, paths, the water's edge and animal hooves.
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
export const mouth=18.1,hinge=5.05;
export const bounds={left:-36,right:31,top:-31,bottom:32,pen:9.4};
export const creek=z=>25.5+1.47*Math.sin(z*.26)+1.42*Math.sin(z*.077);
export const heightAt=(x,z)=>{
 const hill=clamp((13-z)/27,0,1);
 const hill2=hill*hill*(3-2*hill);
 const shore=clamp((creek(z)-x)/6.5,0,1);
 const roll=.33*Math.cos(x*.195+z*.061)+.29*Math.sin(z*.264-x*.072);
 const bluff=3.28*Math.exp(-((x+22)**2+(z+23)**2)*.0043);
 return (roll+bluff+.41)*hill2*shore*shore*(3-2*shore)-.49*clamp((x-creek(z)+1.1)/1.65,0,1);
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
  if(gateLift(p)<.89&&inside)return boundPoint(x,Math.max(z,mouth+radius+.5),radius);
  if(across&&(Math.abs(v.x)>width||Math.abs(x)>width||Math.abs(v.z-mouth)>1.35)){
   const t=Math.abs(v.x)>width?2.4:-1.64;
   return {x:clamp(.22*x+.48*v.x,-width+.17,width-.17),z:mouth+(inside?t:-t)};
  }
 }
 return boundPoint(x,z,radius);
}
export function constrain(p,v,x,z,r){
 const before=v.z>mouth?1:-1;
 if((gateLift(p)<.89||Math.max(Math.abs(v.x),Math.abs(x))>hinge-r-.18)&&
   (z-mouth)*before<r+.13)z=mouth+before*(r+.13);
 if(Math.abs(z-mouth)<r+.15)x=clamp(x,-hinge+r+.19,hinge-r-.19);
 return boundPoint(x,z,r);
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
