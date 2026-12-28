import * as T from 'three';
import {clamp} from '../core/catalog.js';

// Solve the two arm segments in the Rancher's local frame, with the
// elbow biased away from the torso. The mug can tilt independently.
export function reach(rig,side,x,y,z,orientation=null){
 const sign=side==='R'?1:-1;
 const arm=rig['Arm'+side],elbow=rig['Elbow'+side],hand=rig['Hand'+side];
 const to=new T.Vector3(x,y+(orientation?0:.006),z).sub(arm.position);
 const wrist=hand.position.clone();
 if(!orientation)wrist.add(new T.Vector3(sign*.002,-.041,.006));
 const L=elbow.position.length(),M=wrist.length();
 const len=clamp(to.length(),.07,L+M-.001);
 to.normalize();
 const pole=new T.Vector3(sign*.95,-1,-.5);
 pole.addScaledVector(to,-pole.dot(to)).normalize();
 const a=(L*L-M*M+len*len)/(2*len);
 const upper=to.clone().multiplyScalar(a).addScaledVector(pole,Math.sqrt(Math.max(0,L*L-a*a)));
 const fore=to.multiplyScalar(len).sub(upper);
 arm.quaternion.setFromUnitVectors(elbow.position.clone().normalize(),upper.normalize());
 fore.applyQuaternion(arm.quaternion.clone().invert());
 elbow.quaternion.setFromUnitVectors(wrist.normalize(),fore.normalize());
 if(orientation){
  hand.quaternion.copy(arm.quaternion).multiply(elbow.quaternion).invert().multiply(orientation);
 }else hand.rotation.set(0,0,0);
}
