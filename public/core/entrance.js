// Blender jambs at ±1.062 m. Measure the panel and both chrome handles
// in leaf space. The two leaves share one angle and opposite hinges.
const hinge=1.062,threshold=4.78,swing=1.536;
export function doorContact(x,z,r,angle){
 if(Math.abs(z-threshold)>1.085+r||Math.abs(x)>1.237+r)return false;
 const c=Math.cos(angle),s=Math.sin(angle);
 for(const sign of [-1,1]){
  const dx=hinge-x*sign,dz=z-threshold;
  const u=dx*c+dz*s,v=Math.abs(dz*c-dx*s);
  if(Math.max(0,-u,u-1.061)**2+Math.max(0,v-.061)**2<=r*r)return true;
  if(Math.max(0,Math.abs(u-.896)-.028)**2+Math.max(0,v-.157)**2<=r*r)return true;
 }
 return false;
}
export function swingDoor(angle,people,dt,arrival=false){
 const near=people.filter(p=>Math.abs(p.x)<1.56&&Math.abs(p.z-threshold)<2.28);
 const open=arrival||near.length>0;
 // Swing away from the approaching person. Keep that direction while
 // anybody is in the doorway, including someone walking backwards.
 const direction=Math.abs(angle)>.181?Math.sign(angle):near.length&&near[0].z<threshold?1:-1;
 const target=open?direction*swing:0;
 let next=target+(angle-target)*Math.exp(-dt*(open?14:4.55));
 if(Math.abs(target-next)<.0004)next=target;
 if(near.length&&next!==angle){
  const steps=Math.max(1,Math.ceil(Math.abs(angle-next)/.043)),d=(next-angle)/steps;
  for(let j=1;j<=steps;j++){
   const a=angle+j*d;
   if(near.some(p=>doorContact(p.x,p.z,.39,a)&&!doorContact(p.x,p.z,.39,angle))){
    next=a-d;break;
   }
  }
 }
 return {open,angle:next};
}
// On a straight approach let the walker ease past the grip, without
// taking the wheel from a player who deliberately strafes or turns.
export function aisleDrift(x,z,dx,dz){
 if(!dz||Math.abs(dx)>Math.abs(dz)*.22||Math.abs(x)>.91||Math.abs(x)<.37||
    Math.abs(z-threshold)>2.04||Math.abs(z-threshold)>.29&&dz*(z-threshold)>0)return 0;
 return -Math.sign(x)*Math.min(Math.abs(x)-.37,Math.abs(dz)*.563);
}
