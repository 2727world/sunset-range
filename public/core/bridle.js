import {clamp} from './catalog.js';
import {constrain,dist,coursePosts} from './range.js';

// Local steering for a chosen destination. The closest clear ray is used
// only for the next stride; the saved destination and keyboard heading
// remain untouched. This also works just after dismounting at a flank.
export function bypass(p,v,target,radius,owner){
 const dx=target.x-v.x,dz=target.z-v.z,d=Math.hypot(dx,dz);
 const horse=radius>.79;
 if(d<(horse?1.32:.77))return target;
 const look=Math.min(d,horse?3.24:2.15);
 const shapes=[];
 const obstacle=(o,rad,arm=0)=>{
  const x=o.x-v.x+arm*Math.sin(o.angle||0),z=o.z-v.z+arm*Math.cos(o.angle||0);
  const gap=rad+radius,dd=x*x+z*z;
  if(dd>(look+gap)**2)return;
  shapes.push({x,z,gap2:Math.min(gap*gap,dd-.0001)});
 };
 for(const r of p.riders)if(r){
  const h=r.horse;
  if(h&&h!==v&&!(r===v&&h.mode!=='stay')&&
     (h.mode==='stay'||h.mode==='up'||h.mode==='down'||h.speed<.41&&r!==owner)){
   obstacle(h,.581);obstacle(h,.556,-.76);obstacle(h,.556,.76);obstacle(h,.349,1.33);
  }
  if(r!==v&&r!==owner&&r.speed<.37&&h?.mode!=='ride')obstacle(r,r.picnic?1.38:.44);
 }
 for(const a of p.herd)if(a.parked){
  obstacle(a,.628);obstacle(a,.565,-.657);obstacle(a,.588,.633);obstacle(a,.32,1.398);
 }
 if(p.riders.some(r=>r?.race))for(const v of coursePosts)obstacle(v,.471);
 if(!shapes.length)return target;
 const angle=Math.atan2(dx,dz);
 let low=Infinity,best=target;
 for(let k=0;k<=20;k++){
  const a=angle+(k%2?1:-1)*Math.ceil(k/2)*Math.PI/12;
  const x=Math.sin(a),z=Math.cos(a);
  let cost=Math.ceil(k/2)*.011;
  if(cost>=low)break;
  for(const ob of shapes){
   const t=clamp(ob.x*x+ob.z*z,0,look);
   const pad=ob.gap2-(ob.x-x*t)**2-(ob.z-z*t)**2;
   if(pad>0)cost+=pad*1.8+.16;
  }
  if(!cost)return target;
  cost+=.053*(1-Math.cos(a-v.angle));
  if(cost>=low)continue;
  const pos={x:v.x+x*look,z:v.z+z*look};
  const valid=constrain(p,v,pos.x,pos.z,radius);
  cost+=dist(valid,pos)*1.06;
  if(cost<low){low=cost;best=valid}
 }
 return best;
}
