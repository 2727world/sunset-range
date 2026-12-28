import * as T from 'three';
import {prize} from './prize.js';
import {node,mesh,box,cable,disc,mat} from './food.js';
import {batchStatic,canvasMap,tex} from './assets.js';
import {framed,frameVersion,watchFrames} from '../core/prints.js';

const brass=()=>mat(0xd69952,.34,.54);
const walnut=()=>new T.MeshStandardMaterial({map:tex('wood_table'),color:0x935a33,roughness:.63});
function board(scene,x,title){
 const wall=node(scene,x,1.872,4.55),metal=brass();
 wall.rotation.y=Math.PI;
 const frame=node(wall),wood=walnut();
 box(frame,0,0,0,1.45,1.181,.069,wood,.025);
 box(frame,0,0,.036,1.393,1.126,.015,0x224640,.017);
 for(const edge of [-1,1]){
  box(frame,edge*.677,0,.046,.008,1.077,.008,metal);
  box(frame,0,edge*.533,.046,1.364,.008,.008,metal);
  for(const y of [-.505,.505])disc(frame,edge*.648,y,.049,.014,.009,metal,10).rotation.x=Math.PI/2;
  // Brass loops anchored to the lintel, outside both opening glass doors.
  cable(frame,[[edge*.534,.564,0],[edge*.534,.861,.005],[edge*.54,1.322,-.01],[edge*.54,1.367,-.104]],.012,metal,8,6);
  box(frame,.534*edge,.586,.019,.07,.063,.078,metal,.009);
 }
 const label=canvasMap(768,78,(c,w,h)=>{
  c.fillStyle='#21463e';c.fillRect(0,0,w,h);
  c.font='bold 46px Georgia';c.fillStyle='#ffda92';c.textAlign='center';c.textBaseline='middle';
  c.fillText('✦    '+title+'    ✦',w/2,h/2,w*.93);
 });
 mesh(frame,new T.PlaneGeometry(1.219,.119),new T.MeshBasicMaterial({map:label,toneMapped:false}),0,.452,.052);
 batchStatic(frame,{all:true});
 wall.visible=false;return wall;
}
function slot(wall,x,y,tilt){
 const mount=node(wall,x,y,.056),pin=brass();
 mount.rotation.z=tilt;
 const trim=new T.MeshStandardMaterial({color:0xfeedd2,roughness:.47});
 box(mount,0,0,.009,.56,.393,.019,trim,.007);
 const photo=new T.MeshBasicMaterial({toneMapped:false});
 const paper=mesh(mount,new T.PlaneGeometry(.517,.351),photo,0,.003,.02);
 paper.castShadow=false;
 disc(mount,0,.177,.024,.014,.018,pin,12).rotation.x=Math.PI/2;
 const ring=disc(mount,.242,-.157,.025,.032,.013,pin,24);ring.rotation.x=Math.PI/2;
 let prior=null;
 mount.visible=false;
 return shot=>{
  if((shot?.url??null)===prior)return;
  mount.visible=false;
  photo.map?.dispose();photo.map=null;
  prior=shot?.url??null;
  if(!shot)return;
  const {url,gold}=shot;
  ring.visible=gold;trim.color.set(gold?0xffce70:0xfff5d7);
  new T.TextureLoader().load(url,map=>{
   if(url!==prior){map.dispose();return}
   map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;photo.map=map;
   photo.needsUpdate=true;mount.visible=true;
  });
 };
}
export function dinerGallery(scene){
 const trophy=prize(scene);
 const wall=board(scene,2.099,'VALLEY   NOTES');
 const slots=[slot(wall,-.312,.173,.027),slot(wall,.312,.165,-.045),
  slot(wall,-.312,-.277,-.038),slot(wall,.312,-.275,.027)];
 let last=-1;
 watchFrames();
 return s=>{
  trophy(s);
  const version=frameVersion();
  if(version===last)return;
  last=version;
  const shots=framed();
  wall.visible=shots.some(Boolean);
  for(const [i,update] of slots.entries())update(shots[i]);
 };
}
