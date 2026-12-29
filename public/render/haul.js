import * as T from 'three';
import {node,mat,box,rim} from './food.js';
import {canvasMap,batchStatic,tex} from './assets.js';
import {targetOf,transferTime,legacy} from '../core/route.js';
import {roadY} from '../core/highway.js';
import {consignments} from './consignments.js';
import {custom,headingEast,returning} from '../core/freight.js';
import {roll} from '../core/catalog.js';
// Crop stalk detail in UV space and loose geometry on exposed faces keep
// the load readable at cab distance without a separate downloaded model.
function straw(){
 const m=new T.MeshStandardMaterial({roughness:.95,color:0xebbc5b,map:tex('grass_ground')});
 m.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
    vec2 q=vMapUv;
    float bent=q.y+.017*sin(q.x*7.+q.y*35.)+.04*q.x;
    vec2 strip=vec2(q.x*5.,bent*116.);
    float blade=fract(strip.y);
    float id=fract(sin(dot(floor(strip),vec2(171.73,366.91)))*317.239);
    vec3 stalk=mix(vec3(.37,.147,.032),vec3(1.08,.784,.315),id);
    float lighting=.67+.41*smoothstep(.04,.72,blade);
    float fade=smoothstep(.18,1.21,fwidth(strip.y));
    diffuseColor.rgb=mix(stalk*lighting,vec3(.69,.438,.158),fade)*(.75+texture2D(map,q).g*.87);
  `);
 };
 return m;
}
let hay;
function bales(g,x,y,z,stack){
 hay??=straw();
 const cord=mat(0x6b5c36,.789);
 for(let k=0;k<stack;k++){
   const a=node(g,x+(k%2-.5)*.74,y+.221+Math.floor(k/4)*.443,z+(Math.floor(k/2)%2-.5)*.722);
   a.rotation.y=Math.sin(k)*.04;
   box(a,0,0,0,.728,.435,.709,hay,.07);
   for(const side of [-.174,.174])box(a,side,0,0,.019,.448,.722,cord,.009);
   if(stack===8){
    for(let j=0;j<51;j++){
     const face=j%2?1:-1;
     const v=box(a,(roll(j*31+k)-.5)*.63,(roll(j*7+3*k)-.5)*.39,.357*face,.08+.109*roll(j*47),.007,.008,mat(j%2?0xf2d788:0xcca251,.94));
     v.rotation.z=(roll(j*13+4*k)-.5)*.64;
    }
   }
   for(let j=0;j<27;j++){
    const v=box(a,(roll(j+74)-.5)*.61,.223,(roll(j*43)-.5)*.64,.006,.004,.103,mat(j%2?0xe1bc5a:0xc59630,.93));
    v.rotation.y=j*1.56;
   }
 }
}
export function buildHaul(scene,truck,asset){
 const freight=consignments(scene,truck,asset);
 const load=node(truck);bales(load,0,.871,-1.394,8);
 const cargo=load.children.map(a=>({root:batchStatic(a,{all:true}),at:a.position.clone()}));
 const barn=node(scene);
 for(const sign of [-1,1]){
   const site=node(barn,sign===1?44:-49,0,27.77);
   const brick=new T.MeshStandardMaterial({map:tex('red_brick'),normalMap:tex('red_brick_n'),color:0xffd5a5,roughness:.87});
   box(site,0,.352,1.79,7.6,.7,4.88,brick,.02);
   const wood=new T.MeshStandardMaterial({color:0xb5713c,map:tex('oak_wood_planks')});
   for(const q of [-1,1]){
    box(site,q*3.37,2.14,.03,.22,3.86,.21,wood);
    box(site,q*3.37,2.14,3.85,.22,3.86,.21,wood);
    box(site,q*3.36,.452,-1.86,.245,.906,.244,0xcf651d,.013);
    box(site,q*3.36,.67,-1.86,.251,.136,.251,0xffe0a6);
   }
   box(site,0,4.07,1.8,8.16,.226,5.23,0x632d1d);
   box(site,0,3.39,0,5.67,1.21,.177,0x1a473a);
   const texSign=canvasMap(768,192,c=>{
     c.fillStyle='#164239';c.fillRect(0,0,768,192);c.strokeStyle='#ffe2ad';c.lineWidth=6;c.strokeRect(10,10,748,172);
     c.font='80px Bevan, serif';c.fillStyle='#ffdda5';c.textAlign='center';c.fillText('FEED & SEED',384,122,719);
   });
   const signMesh=new T.Mesh(new T.PlaneGeometry(5.578,1.21),new T.MeshStandardMaterial({map:texSign}));
   signMesh.position.set(0,3.39,-.096);signMesh.rotation.y=Math.PI;site.add(signMesh);
   for(let j=-1;j<=1;j++)bales(site,j*1.72,.718,1.2,j?12:5);
 }
 batchStatic(barn,{all:true});
 const marker=node(scene);
 const material=new T.MeshBasicMaterial({color:0xffb638,transparent:true,opacity:.92,depthWrite:false,toneMapped:false});
 const circle=rim(marker,0,.05,0,3.28,.061,material,64);
 const flag=node(marker,0,2.88,0);
 for(const side of [-1,1]){
  box(flag,side*.332,.18,0,.913,.146,.153,material,.038).rotation.z=side*.52;
 }
 const flag2=flag.clone();marker.add(flag2);
 return {update(r,t,dt=0){
   freight(r,t,dt);load.visible=!!r&&!custom(r);marker.visible=!!r;
   if(!r)return;
   const old=legacy(r),progress=old?0:1-r.busy/transferTime;
   const amount=old?8:r.cargo+(r.busy?progress*(r.step?-4:8):0);
   if(load.visible)cargo.forEach(({root,at},i)=>{
    const f=Math.min(1,Math.max(0,amount-i));
    root.visible=f>0;
    if(!root.visible)return;
    root.position.copy(at);root.position.y+=Math.sin(f*Math.PI)*.71;
    root.position.x+=(1-f)*(r.step?-1:1)*2.67;
    root.rotation.z=(1-f)*.23;
   });
   if(!old&&!r.step){marker.visible=false;return}
   const [x,z]=targetOf(r);
   marker.position.set(x,roadY(x)+.063,z);
   const dock=!old&&r.step>=2;
   circle.visible=!dock;
   marker.rotation.y=dock?(headingEast(r)?-1:1)*Math.PI/2:0;
   flag.position.y=3.189+Math.sin(t*3)*.123;
   flag2.position.y=flag.position.y+.475;
   flag.visible=flag2.visible=!dock||Math.abs(r.x-x)>6;
   material.color.setHex(dock&&r.parked&&Math.hypot(r.x-x,r.z-z)<3.65?0x6aeca0:returning(r)?0x59dcff:0xffbe42);
 }};
}
