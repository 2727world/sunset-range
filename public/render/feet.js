import * as T from 'three';
import {clamp} from '../core/catalog.js';

// Only for a stationary stance. Keep the boot on the same patch of ground
// while the shoulders move. Hip, knee and ankle keep their authored lengths.
export function plantFeet({root,rig},ground=null,spread=.11){
 if(!rig.BootL)return;
 const waist=rig.Rancher;
 root.updateWorldMatrix(true,false);waist.updateWorldMatrix(true,false);
 const frame=waist.getWorldQuaternion(new T.Quaternion()).invert();
 const yaw=root.getWorldQuaternion(new T.Quaternion());
 const point=(x,z)=>{
  const p=new T.Vector3(x,.125,z).applyMatrix4(root.matrixWorld);
  if(ground)p.y=ground(p.x,p.z)+.125;
  return p;
 };
 for(const side of ['L','R']){
  const sign=side==='R'?1:-1;
  const thigh=rig['Thigh'+side],shin=rig['Shin'+side],boot=rig['Boot'+side];
  const x=sign*spread,z=spread>.115?sign*.044:0;
  const target=point(x,z);
  const facing=yaw.clone();
  if(ground){
   const pitch=Math.atan2(point(x,z-.075).y-point(x,z+.185).y,.26);
   const tilt=Math.atan2(point(x+.07,z).y-point(x-.07,z).y,.14);
   const up=new T.Vector3(0,1,0).applyEuler(new T.Euler(pitch,0,tilt,'YXZ'));
   const off=up.multiplyScalar(.125);
   target.add(off.applyQuaternion(yaw));target.y-=.125;
   facing.multiply(new T.Quaternion().setFromEuler(new T.Euler(pitch,0,tilt,'YXZ')));
  }
  const dir=waist.worldToLocal(target).sub(thigh.position);
  const a=shin.position.length(),b=boot.position.length();
  const d=clamp(dir.length(),.12,a+b-.00005),along=(d*d+a*a-b*b)/(2*d);
  dir.normalize();
  const bend=new T.Vector3(sign*.128,0,1).applyQuaternion(yaw).applyQuaternion(frame);
  bend.addScaledVector(dir,-dir.dot(bend)).normalize();
  const top=dir.clone().multiplyScalar(along).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-along*along)));
  const bottom=dir.multiplyScalar(d).sub(top);
  thigh.quaternion.setFromUnitVectors(shin.position.clone().normalize(),top.normalize());
  bottom.applyQuaternion(thigh.quaternion.clone().invert());
  shin.quaternion.setFromUnitVectors(boot.position.clone().normalize(),bottom.normalize());
  boot.quaternion.copy(thigh.quaternion).multiply(shin.quaternion).invert().multiply(frame).multiply(facing);
 }
}
