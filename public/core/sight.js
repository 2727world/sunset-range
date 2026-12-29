import {street} from './street.js';
import {blocked,hitsCow,hitsTruck} from './navigation.js';
import {roadY,highwayStart} from './highway.js';
import {doorContact} from './entrance.js';

// Keep both feet and the bottom edge of the camera above the actual
// concrete, striped mat, and the three treads below the porch landing.
export function floorAt(x,z){
 if(z>=street.start&&Math.abs(x)<=street.end)return z>=street.rail?street.deck:street.walk;
 if(Math.abs(x)>highwayStart)return roadY(x)+.03;
 if(Math.abs(x)<7.704&&Math.abs(z)<5.48){
  if(Math.abs(x)<1.12&&z>=3.99&&z<=4.93||x>6.3&&x<7.5&&Math.abs(z+2.38)<.68)return .166;
  return Math.abs(x)<7.04&&Math.abs(z)<4.78?.153:.14;
 }
 if(Math.abs(x)<2.46&&z>=5.48&&z<6.047)return .105;
 if(Math.abs(x-15)<3.701&&Math.abs(z+6.806)<4.205)return .384;
 if(Math.abs(x-15)<1.267&&z> -2.61&&z< -1.411)return z<=-2.19?.351:z<=-1.806?.227:.107;
 if(Math.abs(x+22)<6.25&&Math.abs(z+11.46)<4.5)return .136;
 return Math.abs(z-23)<4?.025:.008;
}
const rail=.134;
function overhead(x,y,z){
 if(Math.abs(x)<7.71&&Math.abs(z)<6.15){
  // Canopy and scalloped valance. The wall-to-wall lintel is lower than
  // the ceiling. Lamp shades also hang below an unobstructed sightline.
  if(y>3.19||z>4.552&&y>2.49||x>6.57&&Math.abs(z+2.332)<.96&&y>2.39)return true;
  if(y>2.15){
   if(Math.abs(Math.abs(x)-5.83)<.57&&(Math.abs(z+.52)<.49||Math.abs(z-3.25)<.54))return true;
   if(Math.abs(x)<4.46&&Math.abs(z+.85)<.515)return true;
   if(Math.abs(x+2.614)<1.143&&Math.abs(z-4.37)<.29)return true;
  }
  if(y>1.12&&y<1.884&&z>-1.615&&z<-.416&&
    (Math.abs(Math.abs(x)-2.24)<.41||Math.abs(Math.abs(x)-3.68)<.39||Math.abs(x-1.717)<.43))return true;
 }
 if(x>17.94&&x<18.385&&Math.abs(z+7.558)<.49&&y>1.95&&y<2.81)return true;
 if(Math.abs(x-15)<3.93&&z< -2.3&&z> -11.5&&(y>2.793||
   y>2.61&&(z> -5.46||Math.abs(x-15)<.59&&Math.abs(z+8)<.6)))return true;
 if(Math.abs(x+22)<6.57&&z< -6.22&&z> -16.3&&
   (y>3.79||y>3.12&&Math.abs(z+13.866)<.48&&(Math.abs(x+22)<.438||Math.abs(Math.abs(x+22)-3.488)<.438)))return true;
 return Math.abs(x+8.6)<1.852&&Math.abs(z-10)<.57&&y>=2.51;
}
export function occluded(x,y,z,t,cows,door,crew){
 if(blocked(x,z,rail,y)||overhead(x,y,z)||y<floorAt(x,z)+.304)return true;
 if(door!=null&&y<2.87&&doorContact(x,z,rail,door))return true;
 if(t&&y<floorAt(t.x,t.z)+2.24&&hitsTruck(t,x,z,rail))return true;
 for(const c of cows)if(y<1.78*c.scale+rail&&hitsCow(c,x,z,rail))return true;
 if(crew?.size)for(const q of crew.values())if(y<q.y+2.02&&Math.hypot(x-q.x,z-q.z)<.456)return true;
 return false;
}
// Cast the boom as a small sphere. At a fence, look slightly over the
// rails if that preserves a useful view of the player or the cargo.
export function chase(center,yaw,tilt,length,t,cows,door,crew,lastLift=0,dt=0){
 const x=Math.sin(yaw),z=Math.cos(yaw);
 function test(angle){
  const f=Math.cos(angle),up=-Math.sin(angle);
  let range=length;
  for(let d=.087;d<length+.087;d+=.087){
   if(occluded(center.x+x*d*f,center.y+up*d,center.z+z*d*f,t,cows,door,crew)){
    range=Math.max(0,d-.113);break;
   }
  }
  return {tilt:angle,range};
 }
 const straight=test(tilt);
 let next=straight;
 if(straight.range<length-.52&&tilt>=-.695&&tilt<=.016){
  const lift=test(tilt-.21);
  if(lift.range>straight.range+.7)next=lift;
  if(next.range<=length*.78){
   const high=test(tilt-.381);
   if(high.range>straight.range+1&&high.range>lift.range+.5)next=high;
  }
 }
 const wanted=tilt-next.tilt;
 if(!dt||Math.abs(wanted-lastLift)<.003)return next;
 const eased=wanted+(lastLift-wanted)*Math.exp(-dt*(wanted>lastLift?18:7));
 // Re-check the intermediate arc. Interpolating positions directly can
 // otherwise pass through an overhang with two perfectly safe end poses.
 return test(Math.max(-1.26,tilt-eased));
}
