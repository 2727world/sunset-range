import * as T from 'three';
import {node,box,disc,oval,rim,mat,cable,lathe} from './food.js';
import {batchStatic,tex} from './assets.js';

const suede=mat(0xb16a29,.84),palm=mat(0xc98437,.92),leather=mat(0x78401d,.72);
const thread=mat(0xe1bf7d,.85);
const cuff=mat(0x3e5154,.87);

function supportingHand(target){
 const g=node(target);
 // Palm under the lip and the base. Fingers have different reaches and
 // roll towards the centre of the pail. The thumb steadies the near side.
 oval(g,.155,-.227,.143,.103,.045,.087,palm,20).rotation.z=.19;
 oval(g,.205,-.178,.177,.054,.066,.057,suede);
 for(let i=0;i<4;i++){
  const z=.067+.032*i;
  const l=[.05,.023,.017,.038][i];
  cable(g,[[.163,-.216,z+.009],[.113,-.233,z],[l,-.23,z],[l-.035,-.217,z]],.019-i*.0006,palm,13,8);
  oval(g,l-.034,-.218,z,.016,.015,.017,palm,10);
 }
 cable(g,[[.22,-.179,.182],[.207,-.122,.166],[.178,-.086,.172],[.144,-.065,.184]],.026,suede,14,8);
 oval(g,.144,-.066,.183,.028,.025,.026,palm);
 cable(g,[[.235,-.198,.201],[.235,-.139,.176],[.207,-.096,.171],[.175,-.069,.184]],.0022,thread,12,5);
 const wrist=node(target,.224,-.238,.21);
 oval(g,.229,-.238,.207,.081,.056,.069,suede,16).rotation.x=.43;
 batchStatic(g,{all:true});return wrist;
}
function nursingHand(target){
 const g=node(target);
 oval(g,.094,-.273,.031,.061,.094,.078,suede,18);
 // Curved fingertips wrap the far side, keeping the graduation marks clear.
 for(let i=0;i<4;i++){
  const y=-.199-i*.036;
  const end=2.73-.09*Math.abs(i-1.4);
  const path=Array.from({length:7},(_,j)=>{
   const a=end*j/6-.13;return [.107*Math.cos(a),y-.006*Math.sin(j*.7),-.107*Math.sin(a)];
  });
  cable(g,path,.021-.0014*i,palm,16,8);
  oval(g,...path.at(-1),.017,.016,.017,palm,10);
 }
 cable(g,[[.114,-.236,.047],[.089,-.211,.088],[.063,-.187,.101],[.018,-.168,.114]],.026,palm,14,8);
 oval(g,.018,-.168,.114,.025,.023,.023,palm,12);
 cable(g,[[.133,-.253,.072],[.099,-.218,.106],[.067,-.195,.123],[.029,-.176,.137]],.0016,thread,12,5);
 oval(g,.122,-.304,.062,.069,.078,.065,suede,18);
 const wrist=node(target,.141,-.328,.069);
 batchStatic(g,{all:true});return wrist;
}

export function glove(root,pail,bottle){
 const bowl=supportingHand(pail),milk=nursingHand(bottle);
 const arm=node(root),fixed=node(arm);
 const cloth=new T.MeshStandardMaterial({color:0x516e70,map:tex('plaid'),roughness:.89});
 lathe(fixed,[[-2.5,.118],[-.74,.12],[-.57,.126],[-.45,.109],[-.391,.118],[-.334,.097],[-.25,.099],
  [-.226,.109],[-.195,.096],[-.147,.09],[-.124,.094],[-.101,.089],[-.069,.081],[-.03,.071]],cloth,18);
 disc(fixed,0,-.159,0,.098,.06,cuff,20);
 lathe(fixed,[[-.141,.093],[-.125,.097],[-.095,.09],[-.042,.076],[.008,.061],[.029,.044]],suede,22);
 rim(fixed,0,-.131,0,.097,.006,leather,24);rim(fixed,0,-.109,0,.093,.002,thread,22);
 for(let j=0;j<6;j++)box(fixed,.082*Math.sin(j*.27),-.07,.082*Math.cos(j*.27),.016,.002,.002,thread).rotation.y=.27*j;
 rim(fixed,0,-.038,0,.077,.005,leather,22);
 batchStatic(fixed,{all:true});
 const axis=new T.Vector3(0,1,0),dir=new T.Vector3();
 return isMilk=>{
  const joint=isMilk?milk:bowl;
  joint.getWorldPosition(arm.position);root.worldToLocal(arm.position);
  // The sleeve exits through the lower right of the first-person camera.
  dir.set(-.89,.79,-.83).normalize();
  arm.quaternion.setFromUnitVectors(axis,dir);
 };
}
