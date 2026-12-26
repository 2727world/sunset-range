import * as T from 'three';
import {potato,chipMaterial} from './portions.js';
import {roll,clamp} from '../core/catalog.js';
import {node,mesh,box,cable,mat,serving,detach} from './food.js';
import {batchStatic} from './assets.js';
import {commonGLSL} from './valley.js';

const pi=Math.PI;
const steel=mat(0xaeb3b3,.27,.81),chrome=mat(0xe8e3da,.13,.92),red=mat(0xb51d13,.26,.32),cream=mat(0xffedc5,.37,.09);
// Scrolling noise in two directions breaks up the oil reflection. Bubble
// geometry intersects the same surface as the moving basket.
function oilSurface(g){
 const u={clock:{value:0},boil:{value:0}};
 const m=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,
 vertexShader:`varying vec2 st;
 void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:commonGLSL+`varying vec2 st;
 uniform float clock,boil;
 void main(){
  vec2 p=st*14.;
  float t=clock*(.36+boil*1.89);
  float rip=noise2(p*2.2+vec2(t,-t))+noise2(p+t);
  vec2 q=p+sin(t+p)*.34;
  float rough=fb(q*3.+rip*.63+t*.77);
  float glint=pow(clamp(rough*1.47,0.,1.),12.);
  float ring=max(0.,1.-abs(length(fract(q*1.3)-.5)-.21-.051*sin(t+rough*21.))*24.);
  float rim=pow(1.-min(min(st.x,1.-st.x),min(st.y,1.-st.y)),17.);
  vec3 oil=mix(vec3(.25,.084,.006),vec3(.85,.48,.039),rough);
  oil+=glint*vec3(1.3,1.27,.74)*(.2+boil)+vec3(.84,.73,.34)*ring*boil+rim*.31;
  gl_FragColor=vec4(oil,clamp(.315+ring*boil*.44+rim*.28+glint*.26,0.,.83));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`});
 const layer=mesh(g,new T.PlaneGeometry(1.376,1.29),m,0,.344,-.026);
 layer.rotation.x=-pi/2;layer.castShadow=false;layer.renderOrder=2;
 return u;
}
// This unit is shared by the griddle overview and the close-up station.
export function fryPot(root){
 const moving=node(root),net=node(moving);
 for(const side of [-1,1]){
  for(const y of [0,.397,.428]){
   box(net,side*.61,y,0,.019,.019,1.137,chrome,.006);
   box(net,0,y,side*.569,1.235,.019,.019,chrome,.006);
  }
  for(let j=1;j<=6;j++){
   box(net,0,.061*j,side*.57,1.218,.005,.005,steel);
   box(net,side*.61,.061*j,0,.005,.005,1.143,steel);
  }
  for(let j=0;j<=22;j++){
   box(net,(j-11)*.0553,.21,side*.57,.006,.42,.006,chrome);
   box(net,side*.61,.21,(j-11)*.0517,.006,.42,.006,chrome);
  }
  cable(net,[[side*.22,.31,.574],[side*.134,.434,.667],[side*.065,.531,.787],[side*.062,.554,1.44]],.018,chrome,12);
 }
 for(let j=0;j<24;j++){
  box(net,(j-11.5)*.052,0,0,.007,.007,1.14,steel);
  box(net,0,0,(j-11.5)*.049,1.214,.007,.007,steel);
 }
 const grip=box(net,0,.57,1.251,.188,.109,.736,red,.04);grip.rotation.x=-.048;
 for(let j=0;j<5;j++)box(net,0,.619,1.456+j*.028,.143,.018,.014,mat(0x741e11),.006);
 batchStatic(net,{all:true});
 const oil=oilSurface(root);
 const meal=node(moving);
 const fries=Array.from({length:46},(_,j)=>mesh(meal,potato(j),chipMaterial()));
 const other=node(meal);
 let otherKey='';
 const group=(geo,m,parent,count)=>{
  const list=new T.InstancedMesh(geo,m,count);list.frustumCulled=false;parent.add(list);return list;
 };
 const bubbleMat=new T.MeshStandardMaterial({color:0xffe69e,transparent:true,opacity:.73,metalness:.27,roughness:.15,depthWrite:false});
 const bubbles=group(new T.SphereGeometry(1,7,5),bubbleMat,root,264);
 const dummy=new T.Object3D();
 function put(obj,i,x,y,z,r,h=r){
   dummy.position.set(x,y,z);dummy.scale.set(r,h,r);dummy.updateMatrix();obj.setMatrixAt(i,dummy.matrix);
 }
 const grains=group(new T.BoxGeometry(1,1,1),cream,moving,135);
 const drips=group(new T.SphereGeometry(1,7,4),mat(0xffbb3a,.19,.23),root,62);
 bubbles.renderOrder=3;
 const straw=new T.Color(0xe7b364),gold=new T.Color(0xf39a1d),brown=new T.Color(0x411307);
 let salt=-1,saltTime=-1,serial=null;
 function step(k,t,dt,drag=null){
  const f=k.fryer;
  const hot=f?.down?clamp(.26+f.moisture*.81,.1,1):.015;
  const down=f?.down;
  const held=f&&drag?.serial===f.serial?drag:null;
  const y=clamp((down?.119:.482)-(held?.y||0)*.36,.119,.482);
  const sway=(held?.x||0)*.066;
  const shake=f?.shakes?k.time-f.shakeAt:3;
  const pulse=Math.max(0,1-shake*2.4);
  const jolt=Math.sin(shake*37)*pulse;
  moving.position.set(.054*jolt+sway,(moving.position.y||y)+(y-(moving.position.y||y))*(1-Math.exp(-dt*12))+.014*Math.abs(jolt),-.026+jolt*.047);
  moving.rotation.z=jolt*.096-sway;moving.rotation.x=down?0:.031;
  oil.clock.value=t;oil.boil.value=hot;
  meal.visible=!!f;
  if(f){
   if(f.serial!==serial){serial=f.serial;salt=f.salt;saltTime=-1}
   const fried=f.type==='fries',thin=f.cut==='thin',thick=f.cut==='wedge';
   const nf=thin?46:thick?23:35;
   const color=clamp(f.crust,0,2.2);
   for(const [j,p] of fries.entries()){
    p.visible=fried&&j<nf;if(!p.visible)continue;
    const seed=113+j+f.shakes*271;
    const mix=clamp((shake-.04)*3.3,0,1),from=seed-(f.shakes?271:0);
    const shift=n=>mix===1?roll(seed*n):roll(from*n)*(1-mix)+roll(seed*n)*mix;
    const toss=Math.sin(pi*mix)*(.07+.135*roll(j*9));
    const layer=Math.floor(j/(thin?11:thick?6:9)),width=thin?.69:thick?1.55:1;
    p.scale.set(width,thin?.75:thick?1.3:1,.76+roll(109*j)*.47);
    const lift=down?.018+Math.sin(3*t+j)*.012:0;
    p.position.set((shift(37)-.5)*.748,.055+lift+layer*(down?.038:.055)+toss,(shift(81)-.5)*.567);
    p.rotation.set(.54*(shift(317)-.5)+toss*2.4,shift(59)*3.14,shift(29)*pi);
    const shade=clamp(color+(roll(173*j+1)-.5)*f.even*.74,0,2.16);
    p.material.color.copy(straw).lerp(gold,clamp(shade,0,1)).lerp(brown,clamp((shade-1)*.94,0,1)).multiplyScalar(.684+.36*roll(91*j+1));
    p.material.roughness=.54-.32*f.oil;
   }
   other.visible=!fried;
   const key=f.type+Math.round(f.crust*10);
   if(!fried&&otherKey!==key){
    for(const mesh of [...other.children])detach(mesh);
    otherKey=key;
    const v=serving(f.type,f.crust);v.scale.setScalar(1.9);other.add(v);
   }
   other.position.y=down?-.027:0;
   if(f.salt!==salt){salt=f.salt;saltTime=t}
  }
  grains.count=f?Math.min(135,f.salt*45):0;
  for(let j=0;j<grains.count;j++){
    const rise=j>grains.count-46?clamp(1-(t-saltTime)*2.27+roll(33*j)*.152,0,1):0;
    put(grains,j,(roll(53*j)-.5)*.876,.221+.08*roll(79*j)+rise*.942,(roll(19*j)-.5)*.667,.009);
  }
  grains.instanceMatrix.needsUpdate=true;
  bubbles.count=Math.round(260*hot);
  for(let j=0;j<bubbles.count;j++){
   const q=(roll(j*73)+t*(1.7+roll(j*17)*2.39))%1;
   const r=(.01+.026*roll(j*41))*Math.sin(q*pi);
   put(bubbles,j,(roll(j*57)-.5)*1.327,.344+q*q*.027,(roll(j*133)-.5)*1.25-.026,r);
  }
  bubbles.instanceMatrix.needsUpdate=true;
  drips.count=f&&!down?Math.round(60*f.oil):0;
  for(let j=0;j<drips.count;j++){
   const q=(roll(j*81)+t*3.36)%1;
   put(drips,j,(roll(j*23)-.5)*1.127,.546-q*q*.206,(roll(j*117)-.5),.006,.015);
  }
  drips.instanceMatrix.needsUpdate=true;
 }
 return step;
}
