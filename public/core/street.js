import {addresses,locals} from './community.js';

// The boardwalk, planter boxes, lit street furniture and pedestrian
// crossings share one survey with collision, map travel and the shopkeepers.
export const street={end:39.5,start:32,rail:38.34,front:40.7,keeper:39.31,walk:.143,deck:.328};
export const crossings=[[-24,1.72],[0,3.6],[32,1.75]];
export function railBreaks(end){
 const ends=[-end,...crossings.flatMap(([x,r])=>[x-r,x+r]),end];
 return ends.flatMap((x,i)=>i%2?[]:[[x,ends[i+1]]]);
}
export const trees=[-38.3,-29,-19,-9.5,9.5,19,29,38.3];
export const seats=[-34,-14,14,24];
export const lanterns=[-26.42,-4.2,4.2,34.42];
export const streetBounds=[
 [-street.end,street.end,street.rail,street.rail+.208,1.32],
 ...[-1,1].map(i=>[i*street.end-.12,i*street.end+.12,street.start,street.rail+.3,1.4]),
 ...trees.map(x=>[x-.782,x+.782,32.09,33.64]),
 ...seats.map(x=>[x-1.39,x+1.39,32.11,32.86,1.13]),
 ...lanterns.map(x=>[x-.29,x+.29,32,32.66]),
 ...crossings.flatMap(([x,r])=>[-1,1].map(k=>{
  const u=x+k*(r-.27);return [u-.073,u+.073,32.28,32.44,.968];
 })),
 ...addresses.map(id=>[locals[id].x-2.13,locals[id].x+2.13,38.114,street.rail,1.28]),
 ...addresses.flatMap(id=>[-1,1].map(k=>{
  const x=locals[id].x+k*3.42;
  return [x-.117,x+.117,street.rail-.072,street.rail+.24];
 }))
];
export const onStreet=(x,z,r=0)=>Math.abs(x)<=street.end-r&&z>=street.start-r&&z<=street.rail-r;
export function neighborAt(x,z){
 if(z<33||z>street.rail)return;
 return addresses.find(id=>Math.hypot(x-locals[id].x,(z-street.rail)*.77)<4.27);
}
export const doorstep=id=>({x:locals[id].x,z:35.8});
export const square={label:'七号街',at:[0,36.4],spot:[0,33.81],yaw:Math.PI,target:1.45,reach:5.28};

// Neighbours stop to window-shop. The two walking lanes have enough
// room to step aside for a passing farmhand without entering a planter.
export function pedestrian(i,t,day,walkers,n){
 const span=76/n,pace=i%2?1.24:1.47;
 const phase=t*pace+day*3.71+i*21.143;
 const length=span-1.54,leg=length+4.68,k=phase%(leg*2),dir=k>leg?-1:1;
 const u=k%leg;
 const x=-38+(i+.5)*span+dir*(Math.min(u,length)-length/2);
 const lane=i%2?36.28:35.375;
 const bend=Math.min(1,Math.max(0,(u-length)*1.63));
 const turn=Math.max(0,1-Math.max(0,leg-u)*1.63);
 let z=lane;
 for(const p of walkers){
  const d=Math.abs(p.x-x);
  if(d>3.4||Math.abs(p.z-lane)>1.09)continue;
  const side=p.z>lane?-1:1;
  const amount=(1.09-Math.abs(lane-p.z))*Math.min(1,(3.4-d)/2.4);
  z=Math.max(34.15,Math.min(37.481,lane+side*amount));
 }
 const space=walkers.every(p=>Math.hypot(x-p.x,z-p.z)>.862);
 return {x,z,space,yaw:dir*(1-bend-turn)*Math.PI/2,rest:bend-turn};
}
