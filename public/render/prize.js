// The wooden base stays in the same spot as each course earns a rosette.
// Only the engraved type and metal change when a faster run arrives.
import * as T from 'three';
import {topMedal} from '../core/barrels.js';
import {batchStatic,canvasMap,tex,blob} from './assets.js';
import {node,box,disc,mesh,rim,cable} from './food.js';

const paint=[0,0xb46b42,0xd1dfeb,0xffbf4c];
const cast=()=>new T.MeshStandardMaterial({roughness:.234,metalness:.58});
function star(r){
 const outline=new T.Shape();
 for(let j=0;j<10;j++){
  const a=Math.PI*j/5,d=j%2?r*.456:r;
  outline[j?'lineTo':'moveTo'](d*Math.sin(a),d*Math.cos(a));
 }
 outline.closePath();
 return new T.ExtrudeGeometry(outline,{depth:.006,bevelSegments:2,bevelThickness:.003,bevelSize:.0025});
}
function shoe(base,alloy){
 const mount=node(base,0,.269,0),outline=new T.Shape();
 outline.moveTo(-.133,.139);
 outline.bezierCurveTo(-.139,.097,-.163,.056,-.163,.006);
 outline.bezierCurveTo(-.163,-.206,.163,-.206,.163,.006);
 outline.bezierCurveTo(.163,.056,.139,.097,.133,.139);
 outline.lineTo(.085,.139);
 outline.bezierCurveTo(.084,.083,.111,.056,.111,.006);
 outline.bezierCurveTo(.111,-.132,-.111,-.132,-.111,.006);
 outline.bezierCurveTo(-.111,.056,-.084,.083,-.085,.139);
 outline.closePath();
 mesh(mount,new T.ExtrudeGeometry(outline,{depth:.036,bevelSize:.005,bevelThickness:.004,bevelSegments:3,curveSegments:24}),alloy,0,0,-.018);
 const patina=0x492813;
 for(const side of [-1,1]){
  box(mount,side*.109,.139,0,.067,.022,.053,alloy,.006);
  const arc=[[.115,.105],[.137,.014],[.131,-.039],[.106,-.083],[.066,-.111]];
  for(const front of [-1,1]){
   cable(mount,arc.map(([x,y])=>[x*side,y,.022*front]),.003,patina,15,6);
   for(const [x,y] of [[.119,.088],[.137,.016],[.124,-.057],[.082,-.102]]){
    disc(mount,x*side,y,.022*front,.0088,.0029,patina,6).rotation.x=Math.PI/2;
   }
  }
 }
 box(mount,0,-.08,0,.009,.075,.016,alloy,.003);
 mesh(mount,star(.063),alloy,0,-.002,-.003);
 box(base,0,.12,0,.124,.034,.082,alloy,.011);
}
function cockade(base,side){
 const hub=node(base,side*.151,.193,.038),metal=cast();
 const fabric=side<0?0xad3322:0x206b67;
 for(const s of [-1,1]){
  const tail=node(hub,s*.014,0,-.006);
  tail.rotation.z=.219*s;
  box(tail,0,-.051,0,.031,.103,.008,fabric,.002);
  box(tail,s*.01,-.051,.004,.003,.098,.002,0xffdf94);
 }
 for(let i=0;i<14;i++){
  const fold=node(hub);fold.rotation.z=i*Math.PI/7;
  box(fold,0,.034,0,.021,.034,.011,fabric,.005).rotation.y=.32;
 }
 disc(hub,0,0,.008,.034,.009,metal,32).rotation.x=Math.PI/2;
 rim(hub,0,0,.013,.029,.002,0xffdb8a,22).rotation.x=0;
 mesh(hub,star(.018),0x58351d,0,0,.014);
 batchStatic(hub,{all:true});
 return grade=>{hub.visible=!!grade;metal.color.set(paint[grade])};
}
export function prize(scene){
 let object,update;
 return s=>{
  const left=s.bestRuns?.left,right=s.bestRuns?.right,won=!!(left||right);
  if(!won){if(object)object.visible=false;return}
  if(!object){
   object=node(scene,1.717,1.218,-.839);object.rotation.y=Math.PI+.526;
   const base=node(object);
   const wood=new T.MeshStandardMaterial({map:tex('wood_table'),roughness:.412,color:0x814527});
   const metal=cast();
   box(base,0,.014,0,.456,.028,.216,wood,.009);
   box(base,0,.029,0,.423,.008,.197,metal,.003);
   box(base,0,.063,0,.408,.061,.18,wood,.009);
   box(base,0,.097,0,.427,.014,.186,wood,.004);
   box(base,0,.106,0,.381,.006,.149,metal,.003);
   shoe(base,metal);
   batchStatic(base,{all:true});
   blob(object,0,.002,0,.654,.318,.76);
   const l=cockade(object,-1),r=cockade(object,1);
   const label=canvasMap(864,150,()=>{}),ctx=label.image.getContext('2d');
   const plaque=new T.MeshStandardMaterial({map:label,emissiveMap:label,emissive:0xffffff,emissiveIntensity:.31,metalness:.24,roughness:.36});
   for(const sign of [-1,1]){
    mesh(object,new T.PlaneGeometry(.312,.054),plaque,0,.063,.091*sign).rotation.y=sign>0?0:Math.PI;
    for(const side of [-1,1])disc(object,side*.17,.065,.09*sign,.006,.008,metal,8).rotation.x=Math.PI/2;
   }
   let last='';
   update=(a,b)=>{
    const la=topMedal(a),lb=topMedal(b);
    const time=Math.min(a?.time??Infinity,b?.time??Infinity);
    const key=time+'-'+la+'-'+lb;
    if(last===key)return;
    last=key;l(la);r(lb);metal.color.set(paint[Math.max(la,lb)]);
    ctx.fillStyle='#082521';ctx.fillRect(0,0,864,150);
    ctx.fillStyle=ctx.strokeStyle=['','#ffbc89','#e3f5ff','#ffd382'][Math.max(la,lb)];
    ctx.lineWidth=6;ctx.strokeRect(6,6,852,138);
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 93px Georgia';
    ctx.fillText('★   '+(time/100).toFixed(2)+' s   ★',432,76,798);label.needsUpdate=true;
   };
  }
  object.visible=true;update(left,right);
 };
}
