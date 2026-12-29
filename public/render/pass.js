import * as T from 'three';
import {plateSide} from './portions.js';
import {disc,rim,ingredient,burgerMeat,node,mat,detach} from './food.js';
import {blob,canvasMap} from './assets.js';
import {clamp,roll} from '../core/catalog.js';

function liner(){
 const map=canvasMap(512,512,(c,w,h)=>{
  c.fillStyle='#fff4db';c.fillRect(0,0,w,h);
  for(let i=0;i<16;i++){
   c.fillStyle='#be2d19a4';c.fillRect(i*64,0,32,512);c.fillRect(0,i*64,512,32);
  }
 });
 return new T.MeshStandardMaterial({map,roughness:.68});
}
// Rebuild the submitted dish directly from its immutable serving snapshot.
// A fresh scene or reload at the review shows the same layers and char marks.
export class ServiceCounter{
 constructor(scene,packed=false){
  this.packed=packed;
  const tray=this.tray=node(scene);
  this.items=node(tray);
  this.meat=[];
  const cream=mat(0xffedc8,.21);
  disc(tray,0,.014,0,.463,.028,cream,80);
  rim(tray,0,.033,0,.451,.022,cream,80);
  rim(tray,0,.044,0,.433,.006,mat(0x21503d),80);
  disc(tray,0,.035,0,.413,.009,liner(),80).rotation.y=.44;
  blob(tray,0,.044,0,.77,.76,.75);
  blob(tray,0,.002,0,1.38,1.37,.69);
  tray.visible=false;
  this.lamp=new T.PointLight(0xffd6a2,0,1.64,2);this.lamp.position.set(-.21,1.88,-.62);
  scene.add(this.lamp);
 }
 set(dish){
  if(this.dish===dish)return;
  this.dish=dish;
  for(const p of this.meat)p.free();
  this.meat.length=0;
  for(const o of [...this.items.children])detach(o);
  this.tray.visible=!!dish;this.time=0;this.lamp.intensity=dish?.62:0;
  if(!dish)return;
  let h=.044;
  for(const item of dish.stack){
   const bias=roll(item.serial*59+3);
   if(item.type==='meat'){
    const p=burgerMeat(this.items,item.serial);
    p.update(item);p.root.position.set(bias*.019-.009,h,0);this.meat.push(p);h+=p.height;
   }else{
    const o=ingredient(item);
    o.position.set(bias*.019-.009,h,0);o.rotation.y=(bias-.5)*.67;
    this.items.add(o);h+=o.userData.height;
   }
  }
  // Keep the tray on the counter even for unusually tall creations.
  const size=clamp(.85/h,.56,1);
  this.items.scale.y=size;
  this.tray.scale.setScalar(.389);
  dish.sides.forEach((s,i)=>{
    const o=plateSide(s);o.rotation.y=Math.PI+(i%2?.126:-.078);
    const place=this.packed?[1.086,.04]:[[.786,.091],[-.786,.091],[.58,.726],[-.58,.726],[0,.855]][i];
    o.position.set(place[0],.04/size,place[1]);
    o.scale.set(.936,.936/size,.936);this.items.add(o);
    const base=disc(this.items,o.position.x,.018,o.position.z,.313,.029,mat(0xf6eed9,.32));
    base.scale.y*=1/size;
    rim(this.items,o.position.x,.033/size,o.position.z,.294,.008,mat(0x205346),60);
  });
 }
 update(dish,dt,motion){
  this.set(dish);
  if(!dish)return;
  this.time+=dt;
  const f=motion?Math.pow(Math.max(0,1-this.time*1.46),3):0;
  this.tray.position.set(.032+f*.021,1.219,-1.248-f*.21);
  this.tray.rotation.y=-.1+f*.26;
 }
}
