import {faceMotion} from './voice-face.js';
import {registerTrailModel} from './trail-detail.js';
import {stepCycle,walkFeet,stridePose} from './feet.js';
import {cowBell} from './bell.js';
import {sameClothes,threads} from '../core/wardrobe.js';
import {sew} from './embroidery.js';
import * as T from 'three';
import {growth,loadSilhouette} from './herd-detail.js';
import previews from './previews.json' with {type:'json'};
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {breeds,clamp,roll} from '../core/catalog.js';

const models={},images={},clones=new Map();
// Defer GLB and meshopt until the player actually enters the 3D world.
let loader;
function modelLoader(){
 return loader??=Promise.all([
   import('three/addons/loaders/GLTFLoader.js'),
   import('three/addons/libs/meshopt_decoder.module.js')
 ]).then(([{GLTFLoader},{MeshoptDecoder}])=>new GLTFLoader().setMeshoptDecoder(MeshoptDecoder))
   .catch(error=>{loader=null;throw error});
}
const maps=new Set(['weathered_brown_planks','oak_wood_planks','wood_table','wood_plank_wall','red_brick','grass_ground','gravel_road',
 'dirt','asphalt_01','leather_red_02','dirty_concrete','rock_wall_02','brown_leather','metal_plate','worn_planks','box_profile_metal_sheet','fabric_leather_01']);
const textured=new Set(['weathered_brown_planks','wood_table','red_brick','grass_ground','dirty_concrete','rock_wall_02',
 'brown_leather','metal_plate','leather_red_02','worn_planks','box_profile_metal_sheet','fabric_leather_01']);
const imageLoader=new T.ImageLoader();
// A cold CDN may deliver the models before any of their maps. Always give
// WebGL a valid texel: the average albedo, clear cutout, or a flat normal.
function swatch(color) {
 const c=document.createElement('canvas');c.width=c.height=1;
 const g=c.getContext('2d');g.fillStyle=color;g.fillRect(0,0,1,1);
 return c;
}
export function tex(k) {
 if(images[k])return images[k];
 const normal=k.endsWith('_n');
 const [base,small]=previews[k]??[normal?'#8080ff':'#999999'];
 const t=images[k]=new T.Texture(swatch(base));
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;
 if(!normal)t.colorSpace=T.SRGBColorSpace;
 t.needsUpdate=true;
 function replace(image){
  // Storage dimensions are immutable after the first GPU upload. Release
  // that allocation but keep all material/uniform references and UVs.
  t.dispose();t.image=image;t.needsUpdate=true;
 }
 let full=false;
 if(small)imageLoader.load('data:image/webp;base64,'+small,image=>{if(!full)replace(image)});
 imageLoader.load('./materials/'+k+'.webp',image=>{full=true;replace(image)},undefined,
   ()=>console.warn('Using material preview for '+k));
 return t;
}
export function canvasMap(w,h,paint) {
 const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
 return t;
}
export function radialMap(){
 return images.radial??=canvasMap(256,256,c=>{
  const gr=c.createRadialGradient(128,128,0,128,128,128);
  for(const [n,v] of [[0,1],[.19,.89],[.42,.56],[.7,.18],[1,0]])gr.addColorStop(n,'rgba(255,255,255,'+v+')');
  c.fillStyle=gr;c.fillRect(0,0,256,256);
 });
}
export function blob(parent,x,y,z,w,d,opacity=.5) {
 const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:radialMap(),transparent:true,depthWrite:false,color:0x1b0f0a,opacity}));
 m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.renderOrder=1;parent.add(m);return m;
}
export function glow(parent,x,y,z,w,h,color,opacity) {
 const m=new T.Sprite(new T.SpriteMaterial({map:radialMap(),transparent:true,color,opacity,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
 m.scale.set(w,h,1);m.position.set(x,y,z);parent.add(m);m.userData.base=opacity;
 return m;
}
const gray={red_brick:0xffe3c4,wood_table:0xede2cf,weathered_brown_planks:0xc2926c,oak_wood_planks:0xeba877,
 wood_plank_wall:0xe7aa7b,box_profile_metal_sheet:0xb6bfbb,brown_leather:0x946343,leather_red_02:0xe9cfc8,asphalt_01:0x8d8a86};
export function decorate(material) {
 const m=material,k=m.name;
 if(!k||m.userData.ready)return;
 m.userData.ready=true;
 if(maps.has(k)){
   m.map=tex(k);m.color.setHex(gray[k]??0xeeeeee);
   if(textured.has(k)){m.normalMap=tex(k+'_n');m.normalScale.set(.49,.49)}
 }else if(k==='glass'){
   m.transparent=true;m.depthWrite=false;m.opacity=.17;m.metalness=.7;m.roughness=.11;m.color.setHex(0xb3d2e2);
 }else if(k==='nose'){
   m.bumpMap=hairMap();m.bumpScale=.002;m.roughness=.38;
   m.onBeforeCompile=shader=>{
    // Soft, irregular pebbles break up the highlight on the wet muzzle.
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     vec2 skinCell=vBumpMapUv*195.;
     float skinD=1.;
     for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
      vec2 delta=vec2(float(x),float(y));
      vec3 h=fract(vec3((floor(skinCell)+delta).xyx)*vec3(.13718,.10999,.11988));
      h+=dot(h,h.yzx+21.7);
      vec2 shift=fract((h.xx+h.yz)*h.zy);
      skinD=min(skinD,length(delta+.16+.68*shift-fract(skinCell)));
     }
     float pore=1.-smoothstep(.29,.64,skinD);
     float nearMask=1.-smoothstep(.4,1.9,length(fwidth(skinCell)));
     diffuseColor.rgb*=1.+(pore-.58)*nearMask*.23;
     roughnessFactor+=(.58-pore)*nearMask*.25;
    `);
   };
 }else if(['sorrel','points','forelock','lock','sock','hide','facepatch','hair','tipHair','winterCoat','fawnFur','flankFur','foxFur','flameFur','blackFur','sableFur','hareFur','hareBib','hareMask','bellyFur','chestFur'].includes(k)){
   const shortCoat=['sorrel','points','sock'].includes(k);
   m.roughness=shortCoat?.78:.94;m.map=hairMap();m.bumpMap=m.map;
   m.bumpScale=shortCoat?.00083:k==='hair'?.0026:.0019;
   m.onBeforeCompile=shader=>{
    if(shortCoat)shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
     vec3 hairs=texture2D(map,vMapUv*1.786).rgb;
     diffuseColor.rgb*=mix(vec3(1.04),hairs,vec3(.48,.43,.35));`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     float fur=pow(1.0-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.6);
     outgoingLight+=fur*(0.08+diffuseColor.rgb)*vec3(0.5,0.31,0.17);
     #include <opaque_fragment>`);
   };
   m.customProgramCacheKey=()=>shortCoat?'summer-coat':'long-fur';
 }else if(k==='skin'){
   m.bumpMap=hairMap();m.bumpScale=.00023;m.roughness=.634;
   m.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     float rimWarm=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
     outgoingLight+=rimWarm*diffuseColor.rgb*vec3(.28,.117,.081);
     #include <opaque_fragment>`);
   };
 }else if(['baize','weft','kilim','duck','welt','hat','shirtDark','gingham','wool','jeans'].includes(k)){
   m.bumpMap=tex('fabric_leather_01_n');m.bumpScale=k==='wool'?.0031:.00115;
   m.roughness=k==='welt'?.75:.88;
   m.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec2 warp=vBumpMapUv*850.;
     float yarn=sin(warp.x*2.+.3*sin(warp.y))*sin(warp.y*2.-.5*cos(warp.x));
     float closeThreads=1.-smoothstep(.66,3.,length(fwidth(warp)));
     float wear=texture2D(bumpMap,vBumpMapUv*3.).g;
     diffuseColor.rgb*=.8+.40*wear+.157*closeThreads*yarn;
    `);
   };
 }else if(['crimson','signal','cream','garnet','petrol','iron','zinc','steel','chrome','shirt'].includes(k)){
   if(k==='shirt'){m.map=tex('plaid');m.map.repeat.set(2.2,2.2);m.color.multiplyScalar(1.48)}
   if(['crimson','signal','garnet','petrol','cream'].includes(k)){
    m.map=tex('weathered_brown_planks');
    m.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','diffuseColor.rgb*=vec3(.75)+texture2D(map,vMapUv).rgb*1.4;')};
   }
   if(k!=='chrome'){
     m.bumpMap=tex(k==='shirt'?'fabric_leather_01_n':'metal_plate_n');
     m.bumpScale=k==='shirt'?.0018:.00045;
   }
 }
 if(m.emissive?.getHex()){
  m.userData.glow=m.emissiveIntensity;
  m.emissiveIntensity*=.6;
 }
 m.needsUpdate=true;
}
function hairMap(){
 if(images.hair)return images.hair;
 const t=canvasMap(512,512,c=>{
   c.fillStyle='#f8f0e3';c.fillRect(0,0,512,512);
   for(let i=0;i<48000;i++){
    let x=roll(i*11)*512,y=roll(i*13)*512;
    c.strokeStyle=i%2?'rgba(69,47,31,.193)':'rgba(255,255,252,.448)';
    c.lineWidth=.4+roll(i*23);
    c.beginPath();c.moveTo(x,y);
    c.lineTo(x+Math.sin(x*.025+y*.008)*6+roll(i*43)*4,y+5+roll(i*31)*7);
    c.stroke();
   }
 });
 t.wrapS=t.wrapT=T.RepeatWrapping;images.hair=t;return t;
}
const modelNames={ranch:'牧场建筑',diner:'夜间餐厅',cattle:'牛群',rancher:'人物',truck:'皮卡',horse:'牧马',sheepdog:'牧犬',wildlife:'山谷动物'};
// A cold edge can return an error page (even with 200), or close midway.
// Retry only the interrupted GLB. Keep successful decodes and materials live.
async function modelBytes(key,onRetry){
 const file='./models/'+key+'.glb';
 for(let i=0;i<3;i++){
  const ctrl=new AbortController(),limit=setTimeout(()=>ctrl.abort(),[22000,33000,52000][i]);
  try{
   const response=await fetch(file,{cache:i?'reload':'default',signal:ctrl.signal});
   if(!response.ok)throw Error('HTTP '+response.status);
   const data=await response.arrayBuffer(),header=new DataView(data);
   if(data.byteLength<20||header.getUint32(0,true)!==0x46546c67||header.getUint32(4,true)!==2||
    header.getUint32(8,true)!==data.byteLength)throw Error('Incomplete glTF');
   return data;
  }catch(e){
   if(i===2)throw new Error('无法下载'+(modelNames[key]||'场景')+'模型。请检查网络，返回后可重试，已加载的模型会保留。',{cause:e});
  }finally{clearTimeout(limit)}
  onRetry?.(modelNames[key],i+1);
  await new Promise(ok=>setTimeout(ok,i?1600:470));
 }
}
export function loadModel(key,onRetry){
 return models[key]??=Promise.all([modelLoader(),modelBytes(key,onRetry)]).then(([reader,data])=>reader.parseAsync(data,'./models/')).then(g=>{
   g.scene.traverse(m=>{
    if(!m.isMesh)return;
    decorate(m.material);
    m.castShadow=!m.material.transparent&&!m.material.userData.glow;
    m.receiveShadow=true;
   });
   return g.scene;
 }).catch(e=>{
  delete models[key];
  if(!e.message?.startsWith('无法下载'))e=Error('未能读取'+(modelNames[key]||'场景')+'模型，请稍后重试。',{cause:e});
  e.model=key;throw e;
 });
}
let rangeModels;
export async function loadTrail(assets){
 const mounts=Promise.all(['horse','sheepdog'].map(async k=>{assets[k]??=await loadModel(k)}));
 // Lower detail models are optional. Never delay a ride on their transfer.
 rangeModels??=Promise.all(['horse','sheepdog','rancher'].map(async k=>{
  try{registerTrailModel(k,await loadModel(k+'-range'))}
  catch{console.warn('Using full '+k+' along the trail')}
 }));
 await mounts;
}
export async function loadWorld(progress) {
 const assets=['ranch','diner','cattle','truck','rancher'];let count=0,active=true;
 // Stream the foreground alongside the models.
 for(const key of ['grass_ground','dirt','dirt_n','gravel_road'])tex(key);
 const retry=(who,n)=>active&&progress?.(count/assets.length,'正在重试 · '+who+' '+n+'/2');
 try{
  await Promise.all(assets.map(async k=>{await loadModel(k,retry);if(active)progress?.(++count/assets.length)}));
 }finally{active=false}
 loadModel('cattle-far').then(loadSilhouette).catch(()=>console.warn('Using full cattle models at all distances'));
 return Object.fromEntries(await Promise.all(assets.map(async k=>[k,await models[k]])));
}
// Compact rigged meshes once per pivot and material. The pivot node remains live.
export function batchStatic(root,{all=false,exclude=[]}={}) {
 const groups=new Map();
 root.updateMatrixWorld(true);
 root.traverse(o=>{
   if(!o.isMesh||o.isInstancedMesh||o.geometry.attributes.color||o.material.transparent||exclude.includes(o.name)||!o.geometry.attributes.position)return;
   const key=(all?'all':o.parent.id)+'/'+o.material.id+'/'+Boolean(o.geometry.index);
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(o);
 });
 for(const set of groups.values()){
   if(set.length<2)continue;
   const parent=all?root:set[0].parent;
   const inv=parent.matrixWorld.clone().invert();
   const arr=set.map(obj=>{
    const g=obj.geometry;
    const geo=new T.BufferGeometry();
    for(const name of ['position','normal','uv']){
      const a=g.getAttribute(name);if(!a)continue;
      const sz=a.itemSize;const flat=new Float32Array(a.count*sz);
      for(let i=0;i<a.count;i++)for(let j=0;j<sz;j++)flat[i*sz+j]=a.getComponent(i,j);
      geo.setAttribute(name,new T.BufferAttribute(flat,sz));
    }
    if(g.index)geo.setIndex(g.index.clone());
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,obj.matrixWorld));return geo;
   });
   const result=mergeGeometries(arr);
   if(!result)continue;
   const m=new T.Mesh(result,set[0].material);
   m.name=set[0].name;m.castShadow=set[0].castShadow;m.receiveShadow=true;
   for(const obj of set)obj.removeFromParent();
   for(const a of arr)a.dispose();
   parent.add(m);
 }
 return root;
}
function dyed(original,color){
 if(color==null)return original;
 const key=original.uuid+':'+color;
 if(!clones.has(key)){
  const m=original.clone();m.color.set(color);m.onBeforeCompile=original.onBeforeCompile;
  clones.set(key,m);
 }
 return clones.get(key);
}
const paintRig=(root,colors,swatches)=>{
 const parts={};root.traverse(o=>{
  if(!o.isMesh){if(o.name)parts[o.name]=o;return}
  const m=o.material;
  if(swatches)swatches.push([o,m,o.parent.name]);
  o.material=dyed(m,colors[m.name]);
 });return parts;
};
const tagPlane=new T.PlaneGeometry(.072,.044);
function earTag(rig,id){
 const map=canvasMap(192,112,c=>{
  c.font='900 78px sans-serif';c.fillStyle='#221713';
  c.textAlign='center';c.textBaseline='middle';c.fillText(String(id),96,48,175);
  for(let i=0;i<21;i++)c.fillRect(14+i*8,90,i%3===0?4:2,14);
 });
 const material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false});
 for(const side of [-1,1]){
  const pivot=side<0?rig.EarL:rig.EarR;
  const mesh=new T.Mesh(tagPlane,material);
  mesh.position.set(side*.151,-.042,.078);mesh.rotation.z=.123*side;
  mesh.renderOrder=3;pivot.add(mesh);
 }
 return ()=>{map.dispose();material.dispose()};
}
export function makeCow(asset,c){
 const ox=asset.clone(),breed=breeds[c.breed];
 const pale=['hereford','charolais','simmental','shorthorn'].includes(c.breed);
 const coatTint=new T.Color(breed.coat).multiplyScalar(.913+.036*(c.id%6));
 const tail=coatTint.clone().multiplyScalar(pale?1.18:.54).getHex();
 const colors={hide:coatTint.getHex(),tipHair:tail,nose:pale?'#d78779':'#514244',lipHide:pale?'#8e5245':'#342926',guardHair:pale?'#ecd4ae':'#796250',
  lining:pale?'#cf9982':'#92614e',facepatch:['hereford','simmental'].includes(c.breed)?'#fff6e7':coatTint.getHex()};
 const rig=paintRig(ox,colors);
 growth({rig,ox},c);
 rig.Forelock.visible=c.breed!=='highland';
 rig.Shag.visible=c.breed==='highland';
 rig.Mantle.visible=c.breed==='highland';
 rig.Forelock.rotation.z=(roll(c.id*21)-.5)*.27;
 rig.Forelock.scale.y=.92+.28*roll(c.id*31);
 rig.Hump.visible=c.breed==='brahman';
 for(const side of ['L','R']){
  if(c.breed==='highland')rig['Horn'+side].scale.set(1.65,.82,.98);
  if(c.breed==='brahman')rig['Ear'+side].scale.set(1.31,1.34,1);
 }
 ox.name='cow-'+c.id;
 const freeTag=earTag(rig,c.id);
 const shadow=blob(ox,0,.017,0,2.2,3.65,.82);
 return {ox,rig,shadow,animal:c,dispose(){this.disposeHide?.();freeTag();shadow.geometry.dispose();shadow.material.dispose()},update(time,speed,graze,focus=false){
  cowBell(this,this.animal,time,speed);
  const f=c.id*3.6+tSlow(time),phase=time*4.82+c.id;
  const pace=clamp(speed,0,1.54),hind=phase+.74;
  const blink=Math.pow(Math.max(0,Math.cos(time*1.41+c.id*2)),246);
  const chewing=graze?.075:focus?.035:.012;
  rig.Mandible.rotation.x=(1+Math.sin(time*5.32+c.id))*.32*chewing;
  rig.Mandible.position.x=.009*Math.cos(time*5.32+c.id);
  for(const side of ['L','R']){
   const dir=side==='L'?1:-1;
   rig['Blink'+side].visible=blink>.07;
   rig['Blink'+side].scale.y=.14+.93*blink;
   rig['Knee'+side].rotation.x=Math.max(0,dir*Math.cos(phase))*.41*pace;
   rig['Hock'+side].rotation.x=Math.min(0,dir*Math.cos(hind))*.251*pace;
  }
  const head=graze&&!focus?1.02:Math.max(0,Math.sin(f)*.86-.24);
  const breath=Math.sin(f*1.81);
  rig.Head.rotation.x=(focus?-.04:head)+.051*Math.cos(f*2.1)+.024*pace*Math.cos(phase*2);
  rig.Neck.rotation.x=Math.max(0,rig.Head.rotation.x)*.91;
  rig.Head.rotation.z=0;
  rig.Head.rotation.y=(focus?.165:0)+.144*Math.sin(f*.79);
  rig.Head.position.y=1.271-Math.max(0,rig.Head.rotation.x)*.51;
  rig.Head.position.z=.908+Math.max(0,rig.Head.rotation.x)*.11;
  rig.ForeL.rotation.x=pace*Math.sin(phase)*.291;rig.ForeR.rotation.x=-rig.ForeL.rotation.x;
  rig.RearR.rotation.x=pace*Math.sin(hind)*.277;rig.RearL.rotation.x=-rig.RearR.rotation.x;
  rig.Shag.rotation.x=.044*Math.sin(f*1.93)+.031*pace*Math.cos(phase)-.079*head;
  rig.Forelock.rotation.x=.023*Math.cos(f*2.1)+.026*pace*Math.cos(phase);
  rig.EarL.rotation.z=(c.breed==='brahman'?.37:0)+.27*Math.sin(2*f)*Math.pow(Math.abs(Math.cos(1.5*f)),9);
  rig.EarR.rotation.z=(c.breed==='brahman'?-.37:0)+.24*Math.cos(1.4*f)*Math.pow(Math.abs(Math.sin(2.77*f)),9);
  rig.Tail.rotation.z=.24*Math.sin(f*3.13)+.42*Math.pow(Math.sin(f),9);
  rig.Tail.rotation.x=.052+.088*Math.pow(Math.sin(f),8);
  rig.Ox.scale.y=1+.004*breath;
  rig.Ox.scale.x=1+.007*breath;
 }};
}
function tSlow(t){return t*.74}
const shirts=[0x567780,0x9a3725,0x8a673b,0x286359,0x364457,0x944f40,0x3c6658,0xb78145];
const skins=[0xbe7852,0xd49a72,0x9b6245,0xebad87,0x75402d,0xdda27e,0xbb8159,0x8d513a];
export function makeHuman(asset,index,player=false){
 const root=asset.clone(),swatches=[],rig=paintRig(root,{},swatches);
 let i=Math.max(0,index)%8,last,outside=true;
 const dress=(outdoors=true)=>{
  outside=outdoors;
  rig.Apron.visible=player&&!outdoors;
  rig.FieldKit.visible=player&&outdoors;
  rig.Vest.visible=player?outdoors:[2,4,5].includes(i);
  rig.BreastPockets.visible=!rig.Vest.visible&&!rig.Apron.visible;
  rig.Bandana.visible=player?outdoors:[0,5].includes(i);
 };
 function wear(v){
  if(last&&sameClothes(last,v))return;
  last={face:v.face,hat:v.hat,coat:v.coat};i=v.face;
  root.userData.fitting=(root.userData.fitting||0)+1;
  const suit=player?threads[v.coat]:null;
  const hair=!player&&i===0?0x68625d:[0x482617,0x5f3621,0x33221d,0x241917,0x44342a,0x9c4928,0x51483e,0x1e1615][i];
  const skin=new T.Color(skins[i]);
  const darken=(c,f)=>new T.Color(c).multiplyScalar(f).getHex();
  const skinShade=(rgb,t)=>skin.clone().lerp(new T.Color(rgb),t).getHex();
  const shirt=suit?.shirt??(i===0?0x334a66:shirts[i]);
  const colors={
    hair,strand:darken(hair,1.39),lash:darken(hair,.48),skin:skins[i],lip:skinShade(0x8c291e,.72),
    lid:skinShade(0x46170f,.93),wrinkle:skinShade(0x781f12,.56),nail:skinShade(0xe5b798,.29),
    hat:[0x98262b,0x99542e,0x30445e,0x774329,0xb98d54,0x355842,0x7d4b34,0x674d41][i],
    iris:[0x578075,0x724323,0x472f1e,0x456b77,0x684130,0x58897f,0x7f5e36,0x513721][i],
    shirt,shirtDark:darken(shirt,.52),jeans:[0x364962,0x39444f,0x314153,0x455b6e,0x333839,0x4a5a78,0x283a4d,0x40506b][i],
    duck:[0xa05932,0x325059,0x375367,0x773829,0x663a26,0x486348,0x404157,0x764030][i],
    navy:i===1?0x176054:0x73322b,
    gingham:[0xac3022,0x38675b,0xa76126,0xa92b25,0x7b412e,0xae352c,0x2c5970,0x366560][i]};
  if(suit){
   Object.assign(colors,{duck:suit.vest,welt:darken(suit.vest,.48),hat:suit.hat,gingham:suit.apron});
   if(suit.icon)colors.stitch=suit.trim;
   sew(rig.Vest,suit);
  }
  // Reuse the original glTF material for every dye. Attached gloves, badges
  // and tools belong to other scenes and must never be tinted by a fitting.
  for(const [obj,m,group] of swatches){
    const apron=suit&&group==='Apron'&&m.name==='brown_leather';
    obj.material=dyed(m,apron?suit.apron:colors[m.name]);
  }
  const brim=player?v.hat===0:[4,5].includes(i),cap=player?v.hat===1:[0,2,6].includes(i);
  for(const [key,which] of [['HighwayCap',0],['Stethoscope',1],['Hauler',2],['Turquoise',4],['ForestPin',5],['PressPass',7]]){
   rig[key].visible=!player&&i===which;
  }
  rig.CapLetters.visible=player||i!==0;
  rig.Hat.visible=brim;rig.Cap.visible=cap;
  rig.Plume.visible=brim&&i!==4;
  rig.Rangefinder.visible=!player&&i===3;
  rig.ShopPatch.visible=!player&&(i===1||i===6);
  rig.Clinic.visible=i===1;rig.Garage.visible=i===6;
  dress(outside);
  rig.Beard.visible=i===4||player&&i===0;rig.Stache.visible=[0,2,4,6].includes(i);
  rig.Freckles.visible=[1,5].includes(i);
  rig.HairLong.visible=[3,5,7].includes(i);rig.Fringe.visible=!cap;
  rig.Crown.visible=!brim&&!cap;rig.SideLocks.scale.set(cap?.89:1,cap?.771:1,cap?.89:1);
  rig.Cap.scale.set(1.054,1.19,1.086);
  rig.Frames.visible=[1,6,7].includes(i);rig.Bun.visible=!player&&i===1;
  rig.Studs.visible=[1,3,7].includes(i);
  rig.Face.scale.set([1.05,.956,1.085,.962,1.119,.97,1.04,.94][i],1.019,1);
  root.scale.set(player?1:[1.03,.946,.98,.924,1.146,.975,.995,.965][i],player?1:[1.02,.955,1,1.024,1,.984,1.03,.967][i],player?1:i===4?1.084:1);
 }
 wear({face:i,hat:0,coat:i%4});
 const shadow=blob(root,0,.018,0,1.13,1.13,.73);
 const lips=faceMotion(rig);
 return {root,rig,dress,wear,shadow,talk:lips.move,dispose(){lips.dispose();shadow.geometry.dispose();shadow.material.dispose()},
  travel(t,dt,ground,stepped=false,act=0,happy=true,lookDown=0){
   const g=stepCycle(this,dt);
   this.update(t,g.power,act,false,happy,lookDown,g.swing);
   stridePose(this,act);walkFeet(this,ground,stepped);
  },
  update(t,speed=0,act=0,sitting=false,happy=true,lookDown=0,swing){
   if(sitting)this.cycle=null;
   shadow.visible=!sitting;
   rig.Rancher.position.x=rig.Rancher.position.z=rig.Rancher.rotation.x=0;
   rig.Rancher.rotation.order='XYZ';
   const blink=Math.min(1,1.77*Math.pow(Math.max(0,Math.cos(t*1.6+i*3.7)),219));
   lips.reset();rig.Smile.visible=happy;rig.Frown.visible=!happy;
   for(const side of ['L','R']){
    const dir=side==='L'?-1:1;
     const gaze=rig['Gaze'+side];
     const glance=Math.tanh(Math.cos(t*1.12+i)*3.6);
     gaze.position.x=dir*.038+.0014*glance;
     gaze.position.z=.104+.00036-.00048*glance*dir;
     gaze.position.y=.112-.00119*lookDown+.00028*Math.sin(t*1.43);
     gaze.visible=blink<.79;
    rig['Brow'+side].rotation.z=dir*(happy?.017:-.166);
    rig['Brow'+side].position.y=.138+(happy?.001:-.0015)+.0016*Math.cos(t*1.8+i);
    rig['Blink'+side].visible=blink>.17;rig['Blink'+side].scale.y=.28+.76*blink;
    rig['Hand'+side].rotation.set(.056*Math.cos(t*2+i)+act*.31,0,0);
    rig['Arm'+side].rotation.y=0;
    rig['Elbow'+side].rotation.y=rig['Elbow'+side].rotation.z=0;
    rig['Thigh'+side].position.x=.094*dir;
   }
   const stride=t*(speed>1.2?10.43:7.8)+i*.42;
   const walk=swing??Math.sin(stride)*Math.min(1.43,speed);
   rig.Rangefinder.rotation.x=-.054-.057*Math.abs(walk)-.018*Math.sin(t*2.3);
   rig.Rangefinder.rotation.z=.049*walk;
   rig.Plume.rotation.x=.041*Math.cos(t*2.91)+.055*walk;
   rig.Rancher.rotation.y=sitting?0:.061*walk+.009*Math.cos(t*1.33+i);
   rig.Rancher.scale.y=1+.0016*Math.sin(t*2.58+i);
   rig.Rancher.rotation.z=sitting?0:.019*walk;
   rig.HairLong.rotation.x=.025*Math.sin(t*2.31+i)+.079*Math.abs(walk);
   for(const side of ['L','R']){
    const q=side==='L'?1:-1;
    rig['Arm'+side].rotation.x=sitting?-.59:-.12+q*walk*.29-act*.56;
    rig['Elbow'+side].rotation.x=sitting?-.83:-.18-Math.abs(walk)*.133-act*.69;
    rig['Arm'+side].rotation.z=q*(.09+.033*Math.sin(t*2.1));
    rig['Thigh'+side].rotation.x=sitting?-1.46:-q*walk*.493;
    rig['Thigh'+side].rotation.y=rig['Thigh'+side].rotation.z=0;
    rig['Shin'+side].rotation.set(sitting?1.51:Math.max(0,Math.cos(stride)*q)*.574*speed,0,0);
    if(rig['Boot'+side])rig['Boot'+side].rotation.set(0,0,0);
   }
   rig.Face.rotation.y=.085*Math.sin(t*.814+i);
   rig.Face.rotation.x=.021*Math.cos(t*1.12+i)+act*.195+lookDown*.175;
   rig.Face.rotation.z=.026*Math.sin(t*1.34+i)+(!happy?.061:0);
   rig.Rancher.position.y=sitting?-.81:Math.abs(walk)*.034;
 }};
}
