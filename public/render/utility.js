import * as T from 'three';
import {batchStatic,tex} from './assets.js';
import {node,mesh,box,oval,disc,rim,mat,cable,lathe} from './food.js';
import {clamp,roll} from '../core/catalog.js';

const pi=Math.PI,tau=pi*2,steel=mat(0xbcced4,.33,.68),nickel=mat(0xd2dbdc,.22,.79),
 iron=mat(0x435154,.64,.49),dark=mat(0x202825,.46,.39),paint=mat(0x226359,.38,.2),
 white=mat(0xfdf3d9,.29,.03),cobalt=mat(0x126b82,.34,.18),red=mat(0xb73925,.38,.15);
const dropMat=new T.MeshPhysicalMaterial({color:0x8cd1ea,roughness:.16,metalness:.24,transparent:true,opacity:.61,depthWrite:false});
const porcelain=()=>{
 const p=node();
 lathe(p,[[-.038,.004],[-.036,.239],[-.023,.292],[.009,.356],[.021,.371],[.026,.365],[.021,.327],
   [.014,.309],[-.014,.249],[-.018,.197],[-.018,0]],white,80);
 rim(p,0,.024,0,.353,.005,paint,80);
 rim(p,0,.018,0,.319,.003,paint,80);
 disc(p,0,-.018,0,.211,.002,white);
 return p;
};
function checker(parent){
 const g=node(parent);
 box(g,0,-.25,0,8,.05,7,iron);
 for(let i=-11;i<12;i++){
  for(let k=0;k<10;k++)box(g,i*.187,-.156+k*.185,-.787,.182,.18,.03,k===2?paint:k===3?0x9dc0b9:white,.006);
  for(let k=0;k<10;k++)box(g,i*.187,-.226,.68+k*.187,.185,.02,.185,(i+k)%2===0?0x69483a:0xc6a975);
 }
 box(g,0,-.141,0,5,.17,1.47,steel,.028);
 box(g,0,-.058,.598,4,.038,.044,nickel,.01);
 for(let j=0;j<3;j++){
  const x=-.912+j*.124,v=node(g,x,-.054,-.475+(j%2)*.045);
  const m=[paint,red,0xe4a434][j];
  lathe(v,[[0,0],[0,.045],[.012,.054],[.167,.054],[.184,.046],[.194,.032],[.207,.026],[.207,0]],m);
  disc(v,0,.205,0,.031,.028,white);
  disc(v,0,.228,0,.018,.035,m);
  for(const h of [.05,.134])rim(v,0,h,0,.055,.003,white);
 }
 for(let i=0;i<13;i++)box(g,.561+.055*i,-.046,.038,.017,.012,.82,nickel,.005);
 const cloth=node(g,.887,-.015,-.548);cloth.rotation.y=-.124;
 box(cloth,0,0,0,.57,.045,.242,0xf2dfbd,.014);
 for(let i=0;i<9;i++)box(cloth,.183+.009*i,.023,0,.005,.003,.224,i%2?red:0xf7b78e);
 batchStatic(g,{all:true});
}
function board(parent){
 const g=node(parent);
 const wood=new T.MeshStandardMaterial({map:tex('wood_table'),roughness:.71,color:0xe7ac6e});
 for(let i=-4;i<=4;i++)box(g,i*.087,-.027,0,.087,.055,.576,i%2?wood:0xbc7946,.006);
 for(const x of [-.344,.344]){
  box(g,x,.002,0,.007,.004,.504,0x92552d);
  for(const z of [-.251,.251])disc(g,x,.004,z,.009,.004,iron);
 }
 for(const z of [-.251,.251])box(g,0,.002,z,.689,.004,.007,0x92552d);
 for(let i=0;i<52;i++){
  const s=box(g,(roll(i+3)-.5)*.475,.0007,(roll(i+21)-.5)*.33,.03+.17*roll(i*3),.0004,.0012,i%3?0xc18b55:0xefc780);
  s.rotation.y=(roll(i+18)-.5)*1.87;
 }
 batchStatic(g,{all:true});return g;
}
function sponge(parent){
 const g=node(parent);
 box(g,0,.009,0,.169,.019,.119,0x134b41,.008);
 box(g,0,.043,0,.17,.057,.122,0xf7b72a,.017);
 for(let i=0;i<50;i++)oval(g,(roll(i+7)-.5)*.14,.071,(roll(i*3)-.5)*.09,.001+roll(i)*.004,.0015,.0024,0xc27f21,6);
 batchStatic(g,{all:true});return g;
}
function spots(parent,index){
 const root=node(parent),mess=node(root),foamy=node(root),sauces=[0xab3216,0xce7a19,0x8f3018,0x563320];
 const color=mat(sauces[index],.29,.06);
 for(let i=0;i<25;i++){
  const a=i*2.4,r=i<10?i*.005:.05+.05*roll(index+i+85),sz=i<10?.043-i*.002:.003+roll(i*3+28)*.012;
  oval(mess,r*Math.cos(a),.001+i*.00005,r*Math.sin(a)*.8,sz,.002+sz*.034,sz*.73,color,10);
 }
 for(let i=0;i<7;i++){
  const v=box(mess,.116*(roll(i+7)-.5),.005,.109*(roll(i*2)-.5),.005+i*.001,.004,.006,i%3?0x732914:0xffcc69);
  v.rotation.y=i;
 }
 for(let i=0;i<32;i++){
  const r=.089*Math.sqrt(roll(i+4)),sz=.006+.023*roll(i*7+11);
  oval(foamy,Math.cos(i*2.4)*r,.005+roll(i*3+89)*.012,Math.sin(i*2.4)*r,sz,sz*.79,sz,
   mat([0x9bd7e3,0x74b8d0,0xf1fafd][i%3],.21,.16),9);
 }
 batchStatic(mess,{all:true});batchStatic(foamy,{all:true});
 return {root,mess,foamy};
}
function spray(parent){
 const g=node(parent),sprinklers=[],splash=[];
 const mist=new T.MeshStandardMaterial({color:0x75cced,roughness:.19,metalness:.21,transparent:true,opacity:.72,depthWrite:false});
 for(let i=0;i<24;i++){
  const phi=i*2.4;
  const x=Math.cos(phi),z=Math.sin(phi);
  const r=Math.sqrt(roll(i+34));
  const jet=cable(g,[[.031*x*r,0,.032*z*r],[.048*x*r,-.106,.046+.05*z*r],[.095*x*r,-.247,.086+.086*z*r]],.0017,mist,9,4);
  sprinklers.push(jet);
 }
 for(let i=0;i<48;i++)splash.push(oval(g,0,0,0,.003,.006,.003,dropMat,6));
 return {root:g,step(t,px,pz){
  g.position.set(px,.247,pz-.089);
  for(const [i,v] of splash.entries()){
   const q=(t*3.64+i*.094)%1;
   v.position.set(Math.cos(i*2.4)*q*.159,-.243+Math.sin(q*pi)*(.016+roll(i)*.077),.096+Math.sin(i*2.4)*q*.131);
   v.scale.y=.006*(1.12-q);
  }
  for(let i=0;i<24;i++)sprinklers[i].visible=(i+Math.floor(t*28))%6!==1;
 }};
}
function sink(scene){
 const root=node(scene),g=node(root);
 box(g,0,-.046,0,.992,.028,.872,iron,.024);
 for(const d of [-1,1]){
  box(g,d*.493,-.03,0,.047,.087,.899,nickel,.014);
  box(g,0,-.03,d*.431,.98,.087,.041,nickel,.013);
 }
 for(let i=0;i<43;i++){
  const d=roll(i+34)*.006+.002;
  oval(g,(roll(i+91)-.5)*.913,-.031,(roll(i+6)-.5)*.791,d,d*.31,d,0x88a8b2,6);
 }
 disc(g,0,-.021,0,.085,.028,nickel);
 disc(g,0,-.006,0,.063,.004,iron);
 for(let i=0;i<8;i++)disc(g,Math.cos(i*.7854)*.041,-.002,Math.sin(i*.7854)*.041,.01,.003,dark,10);
 const x=0,z=-.527;
 disc(g,x,.081,z,.034,.253,nickel);
 disc(g,x,-.02,z,.074,.037,steel);
 for(const y of [.019,.195])rim(g,x,y,z,.035,.005,iron);
 for(const d of [-1,1]){
  disc(g,d*.138,-.01,z,.054,.045,steel);
  disc(g,d*.138,.034,z,.039,.058,iron,14);
  box(g,d*.138,.077,z,.105,.033,.028,nickel,.008);
  disc(g,d*.138,.096,z,.013,.01,d>0?cobalt:red);
 }
 const head=node(root);
 disc(head,0,.043,0,.044,.086,nickel);
 for(let i=0;i<4;i++)rim(head,0,.009+i*.007,0,.046,.0025,iron);
 disc(head,0,0,0,.038,.007,dark);
 const hose=Array.from({length:20},()=>disc(root,0,0,0,.017,.01,steel,12));
 const jets=spray(root);
 const bowl=porcelain();batchStatic(bowl,{all:true});
 const plate=node(root,0,.019,0);plate.add(bowl.clone());
 const stacks=[[],[]];
 for(let h=0;h<2;h++){
  const stand=node(root,(h?1:-1)*.842,0,.015);
  stand.scale.setScalar(.77);
  for(let i=0;i<7;i++){
   const item=node(stand,0,i*.033,0);item.add(bowl.clone());
   if(!h){
    for(let k=0;k<7;k++){
     const a=roll(i*17+k)*tau;
     oval(item,.185*Math.cos(a),-.014,.185*Math.sin(a),.032+.039*roll(i+k),.003,.044,k%3?0xb33919:0xe68e26,10);
    }
   }
   stacks[h].push(item);
  }
 }
 batchStatic(g,{all:true});
 const matBoard=board(root),foam=Array.from({length:4},(_,i)=>spots(root,i)),tool=sponge(root);
 const up=new T.Vector3(0,1,0),delta=new T.Vector3();
 let phase=-1;
 return {root,step(s,u,t,dt,motion){
  const q=u.q,done=q.done,isPlate=!!q.raw.first||done&&u.start>0;
  const watering=q.op==='rinseRack'&&u.level>0&&!done;
  if(phase!==q.key){phase=q.key;u.entry=motion?1:0}
  u.entry*=Math.exp(-dt*11);
  const rinsed=watering?u.level:0;
  plate.visible=isPlate&&!done;
  matBoard.visible=!isPlate;
  const px=watering?Math.sin(rinsed*tau*1.6)*.202:0,pz=watering?-.143+rinsed*.3:-.176;
  head.position.set(px,.247,pz-.089);jets.root.visible=watering;
  if(watering)jets.step(t,px,pz);
  const curve=new T.CatmullRomCurve3([new T.Vector3(0,.185,z),new T.Vector3(0,.317,z+.053),new T.Vector3(px*.69,.358,pz-.154),new T.Vector3(px,.319,pz-.089)]);
  const pts=curve.getPoints(20);
  hose.forEach((v,i)=>{
   v.position.lerpVectors(pts[i],pts[i+1],.5);delta.copy(pts[i+1]).sub(pts[i]);
   v.scale.y=delta.length()+.003;v.quaternion.setFromUnitVectors(up,delta.normalize());
  });
  plate.position.x=-u.entry*.16;
  for(let j=0;j<2;j++){
   const n=j?u.start-s.dishes:s.dishes-1;
   stacks[j].forEach((v,i)=>v.visible=i<n);
  }
  for(const [i,v] of foam.entries()){
   const on=q.marks[i]&&!done;
   v.root.visible=!!on;
   if(!on)continue;
   const [x,z]=q.marks[i];v.root.position.set(x+(isPlate?plate.position.x:0),.004,z);
   const f=q.bits&(1<<i)?1:u.progress[i]||0;
   v.mess.visible=f<1;v.mess.scale.setScalar(Math.max(.001,1-f*.84));
   const bubbles=f*(1-clamp((rinsed-(z+.29)*.835)*2,0,1));
   v.foamy.visible=bubbles>.013;v.foamy.scale.setScalar(Math.max(.001,Math.sqrt(bubbles)));
  }
  const glide=u.down&&q.op==='lather'&&!done;
  tool.position.set(glide?u.x:.548,glide?.009:.019,glide?u.z:.297);
  tool.rotation.y=glide?.09+Math.sin(t*18)*.11:-.23;
  tool.scale.y=glide?.74:1;
 }};
}

// A single physically lit plate. Each pass of the scraper exposes bare
// metal along its actual path, leaving a warm edge and an oily reflection.
function griddle(g){
 const surface=new T.MeshStandardMaterial({color:0xa3a9ab,roughness:.41,metalness:.67});
 const lanes={value:new T.Vector3()};
 surface.onBeforeCompile=p=>{
  p.uniforms.scraped=lanes;
  p.vertexShader='varying vec2 sheetUV;\n'+p.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n sheetUV=uv;');
  p.fragmentShader=`
   varying vec2 sheetUV;
   uniform vec3 scraped;
   float pepper(vec2 v){
    vec3 p=fract(vec3(v.xyx)*vec3(.1031,.1030,.0973));
    p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
   }
   float oil(vec2 p){
    vec2 o=floor(p),w=fract(p);
    w=w*w*(3.-2.*w);
    return mix(mix(pepper(o),pepper(o+vec2(1,0)),w.x),
     mix(pepper(o+vec2(0,1)),pepper(o+vec2(1)),w.x),w.y);
   }
   `+p.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 q=sheetUV;
    float lane=q.x<.33333?scraped.x:(q.x<.66667?scraped.y:scraped.z);
    float edge=1.-q.y-lane;
    float soot=smoothstep(-.004,.009,edge+.003*(pepper(floor(q*380.))-.5));
    float residue=oil(q*6.8)*.39+oil(q*23.)*.28+oil(q*82.)*.17+oil(q*224.)*.16;
    float line=pepper(vec2(floor(q.x*690.),.1));
    float grease=smoothstep(.27,.56,residue);
    float grain=oil(vec2(q.x*530.,q.y*8.))*.58+line*.26;
    vec3 steel=diffuseColor.rgb*(.61+grain*.45);
    vec3 crust=mix(vec3(.155,.066,.017),vec3(.015,.010,.006),grease);
    crust*=.36+grain*1.15;
    diffuseColor.rgb=mix(steel,crust,soot*smoothstep(.17,.37,residue));
   `).replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    roughnessFactor=mix(.27+grain*.33,.33+grease*.5,soot);
   `);
 };
 const plane=mesh(g,new T.PlaneGeometry(.741,.574),surface,0,0,0);plane.rotation.x=-pi/2;
 return lanes.value;
}
function blade(root){
 const g=node(root);
 box(g,0,.005,0,.247,.008,.02,nickel,.003);
 const lip=box(g,0,.025,.068,.246,.009,.137,steel,.006);lip.rotation.x=-.32;
 const shank=box(g,0,.059,.161,.034,.02,.074,nickel,.006);shank.rotation.x=-.32;
 box(g,0,.083,.239,.068,.049,.163,paint,.017).rotation.x=-.19;
 for(let k=0;k<6;k++)box(g,0,.098+k*.003,.198+k*.018,.056,.007,.006,dark,.003);
 for(const x of [-.092,.092])disc(g,x,.042,.093,.011,.007,nickel,10);
 batchStatic(g,{all:true});return g;
}
function ratchet(root){
 const g=node(root);
 rim(g,0,0,0,.049,.012,nickel,20);
 disc(g,0,0,0,.044,.02,iron);
 disc(g,0,.01,0,.019,.013,nickel);
 box(g,0,0,-.126,.031,.02,.19,steel,.008);
 box(g,0,0,-.246,.05,.039,.167,red,.014);
 for(let i=0;i<5;i++)box(g,0,.019,-.212-i*.021,.045,.005,.006,iron,.002);
 batchStatic(g,{all:true});return g;
}
function stove(scene){
 const root=node(scene),g=node(root);
 box(g,0,-.046,0,.966,.082,.759,iron,.021);
 box(g,0,-.023,-.361,.939,.176,.024,steel,.009);
 for(const d of [-1,1]){
  box(g,.476*d,.018,-.063,.031,.152,.644,steel,.012);
  box(g,d*.414,-.011,0,.082,.024,.593,steel,.006);
  box(g,d*.414,.003,0,.054,.006,.416,iron,.003);
 }
 box(g,0,.004,-.313,.887,.026,.049,iron,.01);
 box(g,0,-.016,.344,.876,.018,.091,dark,.006);
 for(let k=0;k<29;k++)box(g,(k-14)*.029,-.001,.339,.009,.007,.072,iron,.003);
 box(g,0,-.045,.418,.945,.118,.103,steel,.013);
 for(let i=-2;i<=2;i++){
  const x=i*.171;
  disc(g,x,.019,.417,.042,.019,iron);
  disc(g,x,.044,.417,.034,.045,i===-2?red:dark,20);
  box(g,x,.067,.402,.005,.005,.027,white);
 }
 const screws=[];
 for(let d=0;d<2;d++){
  const x=d?.393:-.393;
  disc(g,x,.009,.25,.046,.012,iron);
  rim(g,x,.017,.25,.045,.007,nickel,18);
  const v=node(root,x,.046,.25);
  disc(v,0,0,0,.036,.021,nickel,6);
  box(v,0,.011,0,.051,.003,.006,dark);
  screws.push(v);
 }
 const tub=node(g,-.817,-.039,.062);
 box(tub,0,0,0,.402,.023,.58,paint,.009);
 for(const dx of [-1,1]){
  box(tub,.193*dx,.041,0,.017,.082,.58,paint,.007);
  box(tub,0,.041,dx*.282,.4,.082,.017,paint,.007);
 }
 for(let i=0;i<9;i++){
  const x=i%3*.106-.106,y=Math.floor(i/3)*.127-.139;
  disc(tub,x,.042,y,.041,.049,steel,12);
  disc(tub,x,.069,y,.025,.005,iron,6);
 }
 batchStatic(g,{all:true});
 const lanes=griddle(root),scraper=blade(root),key=ratchet(root);
 const crumbs=[];
 for(let j=-1;j<=1;j++){
  const strip=node(root,j*.247,.012,0);
  for(let n=0;n<22;n++)oval(strip,(roll(n+3)-.5)*.228,roll(n+5)*.011,roll(n+18)*.03,.004+.009*roll(n*3),.005,.008,n%3?0x2b1812:0x87471e,6);
  batchStatic(strip,{all:true});crumbs.push(strip);
 }
 return {root,step(s,u,t,dt){
  const q=u.q,ready=q.done||q.op==='torque';
  for(let i=0;i<3;i++){
   const f=(ready||q.bits&(1<<i))?1:(u.progress[i]||0);
   lanes.setComponent(i,f);
   const v=crumbs[i];v.visible=f>.01&&f<1;v.position.z=-.29+f*.574-.012;v.scale.y=.5+f;
  }
  for(let i=0;i<2;i++){
   const f=q.done?1:ready?(q.bits&(1<<i)?1:u.progress[i]||0):0;
   screws[i].position.y=.046-.019*f;
   screws[i].rotation.y=-f*2.17;
  }
  if(!ready&&u.down&&u.focus>=0){
   scraper.position.set((u.focus-1)*.247,.002,-.287+(u.progress[u.focus]||0)*.574);
   scraper.rotation.y=0;
  }else{
   scraper.position.set(.734,.025,-.212);scraper.rotation.y=-.39;
  }
  if(!q.done&&ready&&u.down&&u.focus>=0){
   const f=u.progress[u.focus]||0;
   key.position.set(u.focus?.393:-.393,.066-.019*f,.25);
   key.rotation.y=(u.focus?2.21:-.052)-f*2.17;
  }else{
   key.position.set(.694,.021,.314);key.rotation.y=-.71;
  }
 }};
}
const floor=new T.Plane(new T.Vector3(0,1,0),0);
export class Utility{
 constructor(env){
  const scene=this.scene=new T.Scene();
  scene.environment=env.texture;scene.environmentIntensity=.59;scene.background=new T.Color(0x304043);
  this.camera=new T.PerspectiveCamera(42,1,.02,40);
  this.ray=new T.Raycaster();this.time=0;
  const light=new T.DirectionalLight(0xffebc7,2.28);light.position.set(-1.2,3.4,.6);
  const glow=new T.DirectionalLight(0xe0f5ff,.64);glow.position.set(1.4,.8,-.5);
  scene.add(light,glow,new T.HemisphereLight(0xd4e7ff,0xffd8ab,1.07));
  light.castShadow=true;const sh=light.shadow;sh.mapSize.set(1536,1536);
  Object.assign(sh.camera,{left:-1.35,right:1.35,top:1.35,bottom:-1.35,near:.01,far:9});
  sh.camera.updateProjectionMatrix();sh.normalBias=.002;sh.bias=-.00017;
  checker(scene);this.wash=sink(scene);this.repair=stove(scene);
 }
 point(x,z){
  const v=new T.Vector3(x,.007,z).project(this.camera);
  return [(v.x+1)*innerWidth/2,(1-v.y)*innerHeight/2];
 }
 hit(x,y){
  this.ray.setFromCamera({x:x*2/innerWidth-1,y:1-y*2/innerHeight},this.camera);
  return this.ray.ray.intersectPlane(floor,new T.Vector3());
 }
 step(s,u,dt,aspect,motion){
  this.time+=dt;
  this.wash.root.visible=u.id==='wash';this.repair.root.visible=u.id==='repair';
  this[u.id].step(s,u,this.time,dt,motion);
  const camera=this.camera;
  camera.aspect=aspect;
  const d=Math.max(innerHeight<510?1.81:1.675,1.52/aspect);
  camera.position.set(0,d*.934,d*.357);
  camera.lookAt(0,0,-.037);camera.updateProjectionMatrix();camera.updateMatrixWorld();
 }
}
