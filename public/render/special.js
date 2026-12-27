import * as T from 'three';
import {labels,styles} from '../core/catalog.js';
import {patrons} from '../core/letters.js';
import {canvasMap,tex,blob} from './assets.js';
import {node,box,disc,mesh} from './food.js';

// A small, two-sided chalkboard sits on the actual diner counter. Edits
// are previews only. A reservation reaches partners in the normal save.
export function specialBoard(scene){
 const stand=node(scene,.967,1.218,-1.327);
 stand.rotation.y=Math.PI+.28;
 const wood=new T.MeshStandardMaterial({color:0xbb8456,map:tex('wood_table'),roughness:.55});
 for(const x of [-.33,.33]){
  box(stand,x,.06,0,.036,.121,.032,wood,.006);
  box(stand,x,.025,0,.062,.042,.256,wood,.012);
  for(const sign of [-1,1])box(stand,x,.005,sign*.098,.051,.012,.039,0x42271c,.003);
 }
 box(stand,0,.354,0,.868,.584,.046,wood,.013);
 const map=canvasMap(960,640,()=>{}),c=map.image.getContext('2d');
 const slate=new T.MeshStandardMaterial({map,roughness:.84,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.31});
 for(const side of [-1,1]){
  const front=node(stand,0,.354,side*.024);front.rotation.y=side===1?0:Math.PI;
  mesh(front,new T.PlaneGeometry(.811,.535),slate);
  for(const x of [-.412,.412])for(const y of [-.271,.271])disc(front,x,y,.003,.007,.009,0xc48b44,12).rotation.x=Math.PI/2;
  box(front,0,-.274,.025,.412,.015,.052,wood,.004);
  disc(front,.111,-.261,.023,.006,.106,0xffedc5,8).rotation.z=Math.PI/2;
 }
 blob(stand,0,.003,0,1.128,.59,.64);
 let previous='';
 return (s,preview)=>{
  const cards=Object.values(s.postcards||{}),picked=preview||s.today.letter;
  const a=picked||cards.reduce((best,v)=>!best||v.day>best.day?v:best,null);
  stand.visible=!!a&&s.state==='ranch';
  if(!stand.visible)return false;
  const key=[a.id,a.title,a.bun,a.cheese,a.veg,a.sauce,a.lot,!!picked,cards.length].join('|');
  if(previous===key)return true;
  previous=key;
  c.fillStyle='#0b2d2c';c.fillRect(0,0,960,640);
  c.lineWidth=4;c.strokeStyle='#78978b';c.strokeRect(16,16,928,608);
  c.textAlign='center';c.textBaseline='middle';
  const line=(text,y,size,color='#fff3cf',face='sans-serif')=>{
   c.font='bold '+size+'px '+face;
   c.fillStyle=color;c.fillText(text,480,y,862);
  };
  line(picked?'★  TONIGHT’S SPECIAL  ★':'★  HOUSE FAVOURITE  ★',92,54,'#fcb450','serif');
  line(a.title||'今日招牌',223,123);
  line(styles[patrons[a.id].style].name+'  /  '+labels[a.cheese],358,69,'#e1c382');
  line(labels[a.bun]+' · '+labels[a.veg]+' · '+labels[a.sauce],455,56,'#def4e4');
  line('ROUTE 07    •    '+cards.length+' / 8    •    '+a.lot,554,43,'#8ec6b2','monospace');
  map.needsUpdate=true;return true;
 };
}
