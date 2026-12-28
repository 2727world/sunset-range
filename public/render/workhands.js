// Articulated work gloves. The line through the four knuckles is parallel
// to the gripped shaft, with the wrist socket 85 mm behind its centre.
import * as T from 'three';
import {batchStatic} from './assets.js';
import {mat,box,disc,oval,node,cable} from './food.js';
import {clamp} from '../core/catalog.js';

const leather=mat(0xb9672a,.71),welt=mat(0x6d371d,.67),hide=mat(0xd78a41,.72);
const linen=0xe2c18f;
function glove(root,d){
 const g=node(root);
 // The palms wrap a 50–70 mm handle. A thumb crosses under the grip.
 oval(g,0,.017,-.042,.051,.035,.058,leather);
 oval(g,0,.032,-.012,.052,.025,.045,hide);
 box(g,0,.051,-.027,.079,.015,.045,leather,.007);
 for(let j=0;j<4;j++){
  const x=(j-1.5)*.023;
  const r=j===3?.0127:.014;
  cable(g,[[x,.031,-.014],[x,.04,.009],[x,.029,.032],[x,.003,.042],[x,-.016,.035]],r,hide,11,8);
  oval(g,x,-.016,.035,r,r,r,leather,10);
  oval(g,x,.04,.008,r*1.1,.013,.016,hide,9);
 }
 cable(g,[[-d*.034,.011,-.045],[-d*.047,-.012,-.035],[-d*.039,-.033,-.015],[-d*.015,-.038,.012]],.018,leather,10,8);
 oval(g,-d*.015,-.038,.012,.018,.018,.018,hide,10);
 for(const [z,r,length,col] of [[-.084,.046,.051,leather],[-.104,.049,.016,welt],[-.069,.047,.004,linen]]){
  disc(g,0,0,z,r,length,col,16).rotation.x=Math.PI/2;
 }
 for(let i=-3;i<=3;i++)box(g,i*.01,.059,-.038,.005,.002,.003,linen);
 return batchStatic(g,{all:true});
}

const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const across=vec(),up=vec(),aim=vec(),local=vec(),wrist=vec(),dir=vec(),pole=vec(),fore=vec(),upper=vec(),axis=vec();
const basis=new T.Matrix4(),inv=new T.Matrix4();
const X=vec(1,0,0),Y=vec(0,1,0),Z=vec(0,0,1);
const direction={x:X,y:Y,z:Z};

export function mitts(actor){
 const {rig}=actor,hip=rig.Rancher;
 const hands={R:glove(hip,1),L:glove(hip,-1)};
 // Both the hand and grip come into the actor's frame before the solve.
 // An unreachable handle stays attached to the implement. Clamp the wrist
 // to its anatomical reach and expose the residual for pose diagnostics.
 function reset(){
  actor.gripGap=0;
  for(const id of ['L','R']){
   hands[id].visible=false;
   rig['Hand'+id].visible=true;
   for(const name of ['Arm','Elbow','Hand'])rig[name+id].rotation.set(0,0,0);
  }
 }
 function grip(side,part,x,y,z,along='x',roll=0){
  const sign=side==='R'?1:-1;
  const arm=rig['Arm'+side],elbow=rig['Elbow'+side],hand=rig['Hand'+side],g=hands[side];
  hip.updateWorldMatrix(true,false);part.updateWorldMatrix(true,false);
  inv.copy(hip.matrixWorld).invert();
  local.set(x,y,z).applyMatrix4(part.matrixWorld).applyMatrix4(inv);
  across.copy(direction[along]).transformDirection(part.matrixWorld).transformDirection(inv);
  if(across.x<-.14)across.negate();
  aim.subVectors(local,arm.position);
  aim.addScaledVector(across,-aim.dot(across));
  if(aim.lengthSq()<.0001)aim.set(0,-1,0);
  aim.normalize();
  if(roll)aim.applyAxisAngle(across,roll);
  up.crossVectors(aim,across).normalize();aim.crossVectors(across,up);
  g.quaternion.setFromRotationMatrix(basis.makeBasis(across,up,aim));
  wrist.copy(local).addScaledVector(aim,-.085);
  dir.subVectors(wrist,arm.position);
  const L=elbow.position.length(),M=hand.position.length(),span=dir.length();
  const n=clamp(span,Math.abs(L-M)+.001,L+M-.0001);
  actor.gripGap=Math.max(actor.gripGap,Math.abs(span-n));
  dir.normalize();
  pole.set(.75*sign,-1,-.72).addScaledVector(dir,-pole.dot(dir)).normalize();
  const a=(L*L-M*M+n*n)/(2*n);
  upper.copy(dir).multiplyScalar(a).addScaledVector(pole,Math.sqrt(Math.max(0,L*L-a*a)));
  fore.copy(dir).multiplyScalar(n).sub(upper);
  arm.quaternion.setFromUnitVectors(axis.copy(elbow.position).normalize(),upper.normalize());
  fore.applyQuaternion(elbow.quaternion.copy(arm.quaternion).invert());
  elbow.quaternion.setFromUnitVectors(axis.copy(hand.position).normalize(),fore.normalize());
  hand.visible=false;g.visible=true;
  g.position.copy(local).addScaledVector(dir,n-span);
 }
 return {reset,grip,hands};
}
