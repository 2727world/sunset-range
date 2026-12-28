import * as T from 'three';
import {tex,blob,canvasMap,batchStatic} from './assets.js';
import {node,mesh,box,oval,disc,rim,mat,cable} from './food.js';
import {loadCells,payloads} from '../core/yard.js';
import {roll} from '../core/catalog.js';

const pi=Math.PI,side=.364;
const metal=mat(0xb7bfc2,.32,.69),iron=mat(0x3b4345,.54,.45),black=0x1a1e1c;
const spot=i=>[(i%4-1.5)*side,(Math.floor(i/4)-1.5)*side];
const red=mat(0x9b301b,.34,.21),gold=0xffc452,ivory=0xffedbc;
function sign(parent,x,y,z,w,h,paint,angle=0){
 const map=canvasMap(512,222,paint);
 const o=mesh(parent,new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map,roughness:.61}),x,y,z);
 o.rotation.y=angle;return map;
}
function depot(scene){
 const g=node(scene);
 const wood=new T.MeshStandardMaterial({map:tex('worn_planks'),color:0xeead71});
 const walls=new T.MeshStandardMaterial({map:tex('red_brick'),color:0xd79870});
 const cement=new T.MeshStandardMaterial({map:tex('dirty_concrete'),color:0xc6b5a3});
 for(let i=-3;i<=3;i++){
  for(let j=-3;j<=3;j++)box(g,i*3,-.051,j*3,2.994,.102,2.994,cement);
  box(g,-3.92,1.62,i*3,.24,3.24,3,walls);
  box(g,-3.64,.123,i*3,.28,.249,2.994,wood);
  box(g,-3.76,5.12,i*3,.18,4.26,2.998,wood);
  box(g,-3.74,3.62,i*3-1.49,.25,7.24,.142,iron);
  box(g,i*2.96,1.71,-6.48,2.94,3.42,.22,wood);
 }
 for(const d of [-1,1]){
  for(const x of [1.44,1.56])box(g,d*x,.008,-1.38,.046,.012,6.075,ivory);
  for(let i=0;i<16;i++)box(g,d*2.24,.009,-4.93+i*.535,.55,.011,.089,gold).rotation.y=d*.67;
  box(g,0,.009,d*3.011-1.38,2.45,.01,.064,ivory);
  box(g,0,.076,d*2.278-1.38,1.616,.148,.151,black,.035);
  for(const x of [-.61,0,.61])box(g,x,.154,d*2.278-1.38,.235,.012,.129,0xe7ad31);
 }
 for(let j=0;j<4;j++){
  const v=node(g,-2.885,0,2.81-j*1.59);
  v.rotation.y=(roll(j*5)-.5)*.67;
  disc(v,0,.497,0,.354,.968,j%2?red:0x245649);
  for(const y of [.055,.274,.68,.971])rim(v,0,y,0,.356,.014,iron);
  disc(v,.18,.988,0,.046,.043,metal);
  box(v,.36,.461,0,.014,.209,.298,0xefc878);
 }
 for(let i=0;i<9;i++){
  const v=node(g,-1.93,.49,2.22-i*.425);
  for(const y of [.27,.56])box(v,0,y,0,.185,.22,.332,0xd5a76a);
 }
 batchStatic(g,{all:true});
 sign(g,-3.72,2.08,-.2,2.82,1.2,(c,w,h)=>{
  c.fillStyle='#124943';c.fillRect(0,0,w,h);c.fillStyle='#ffdf9c';c.textAlign='center';
  c.strokeStyle=c.fillStyle;c.lineWidth=5;c.strokeRect(11,11,w-22,h-22);
  c.font='bold 42px serif';c.fillText('SUNSET RANGE',w/2,72);
  c.font='bold 85px serif';c.fillText('SERVICE',w/2,157);
  c.font='bold 18px monospace';c.fillText('PETROL    /    FARM  SUPPLY',w/2,193);
 },pi/2);
}
function packageModel(i){
 const g=node(null),wood=new T.MeshStandardMaterial({color:0xc58b59,map:tex('wood_table')});
 const paint=mat(payloads[i].color,.51,.15);
 if(i===0){
  const m=new T.MeshStandardMaterial({map:tex('grass_ground'),color:0xffce58,roughness:.92});
  box(g,0,.143,0,.338,.28,.338,m,.029);
  for(let k=0;k<71;k++)box(g,(roll(k+4)-.5)*.24,.282+roll(k*15)*.007,(roll(k+8)-.5)*.31,.108,.007,.009,k%2?0xae7423:0xe9b84a).rotation.y=(roll(k*3)-.5)*.44;
  for(const d of [-1,1])box(g,0,.145,d*.089,.348,.294,.017,0x715132);
 }else if(i===5){
  box(g,0,.126,0,.335,.243,.332,paint,.024);
  box(g,0,.18,0,.342,.022,.336,iron,.008);
  for(const d of [-1,1])box(g,d*.119,.187,0,.039,.149,.344,metal,.008);
  cable(g,[[-.079,.25,0],[-.075,.291,0],[0,.296,0],[.075,.291,0],[.079,.25,0]],.014,iron);
 }else{
  box(g,0,.091,0,.336,.17,.336,wood,.015);
  for(const d of [-1,1]){
   box(g,d*.154,.182,0,.018,.079,.32,paint);
   box(g,0,.182,d*.154,.318,.079,.019,paint);
  }
  for(const d of [-1,1])for(const q of [-1,1]){
   const x=d*.073,z=q*.073;
   if(i===1){
    oval(g,x,.218,z,.071,.069,.071,0xd9361e,10);
    for(let n=0;n<3;n++)oval(g,x,.284,z,.038,.007,.013,0x5f7820,7).rotation.y=n;
   }else if(i===2){
    disc(g,x,.235,z,.058,.122,ivory,12);
    oval(g,x,.293,z,.057,.026,.057,ivory,12);
    disc(g,x,.318,z,.032,.029,0x3673b1,12);
   }else if(i===3){
    for(let k=0;k<5;k++)oval(g,x+.036*Math.cos(k*1.26),.217,z+.036*Math.sin(k*1.26),.043,.062,.043,k%2?0x7ca94c:0x92c34a,7);
   }else{
    oval(g,x,.197,z,.064,.094,.071,0xdeba8e,10);
    rim(g,x,.274,z,.032,.007,0x703d1c,10);
    disc(g,x,.291,z,.032,.032,0xb99568,8);
   }
  }
 }
 batchStatic(g,{all:true});return g;
}
function deck(scene){
 const g=node(scene,0,.895,0);
 const grid=[];
 const light=mat(0x7f948b),shade=mat(0x6a817b),invalid=mat(0xed5947),yes=mat(0xffc66b);
 const models=payloads.map((_,i)=>packageModel(i));
 for(let k=0;k<16;k++){
  const [x,z]=spot(k),tile=box(g,x,.006,z,side-.019,.027,side-.019,light,.011);
  const value=node(g,x,.017,z);
  grid.push({tile,value,index:-1,offset:0});
 }
 const straps=[];
 for(const v of [-1,1]){
  const strap=node(g,-.884,.413,v*side);
  box(strap,.886,0,0,1.792,.024,.062,0xff9e17,.007);
  box(strap,1.37,.008,0,.144,.047,.106,iron,.013);
  box(strap,1.37,.026,0,.089,.048,.078,metal,.013);
  for(const x of [-.884,.884])box(g,x,.36,v*side,.066,.081,.121,iron,.012);
  straps.push(strap);
 }
 return {root:g,step(s,u,dt,motion){
  const pick=loadCells(u.plan,u.select,u.hover,u.turn)||[],done=s.today.packed;
  for(const [i,k] of grid.entries()){
   const id=u.grid[i];
   if(k.index!==id){
    k.value.clear();k.index=id;
    if(id>=0){k.value.add(models[id].clone());k.offset=motion?.28:0}
   }
   k.offset*=Math.exp(-dt*16);k.value.position.y=.018+k.offset;
   const lit=u.grid.includes(u.select)?false:pick.includes(i);
   k.tile.material=lit?u.can?yes:invalid:i%2===Math.floor(i/4)%2?light:shade;
  }
  for(const [i,l] of straps.entries()){
   const f=done||s.today.load?.ties&(1<<i)?1:u.strap===i?u.level:0;
   l.visible=f>0;l.scale.x=Math.max(.001,f);
  }
 }};
}
const cradle=new T.Vector3(2.19,1.17,1.52),cap=new T.Vector3(1.11,1.17,.123);
function gasoline(scene){
 const g=node(scene),pillar=node(g,1.845,0,1.991);
 box(pillar,0,.094,0,.886,.189,1.074,metal,.055);
 box(pillar,0,.731,0,.574,1.184,.723,red,.057);
 box(pillar,0,1.382,0,.619,.67,.854,ivory,.065);
 box(pillar,0,1.725,0,.686,.11,.893,red,.042);
 box(pillar,.313,1.398,0,.036,.42,.706,iron,.024);
 box(pillar,.309,.702,0,.063,.372,.582,ivory,.028);
 for(const y of [1.067,.427])box(pillar,0,y,0,.601,.044,.769,metal,.02);
 disc(pillar,0,1.976,0,.213,.094,ivory).rotation.z=pi/2;
 rim(pillar,.061,1.976,0,.212,.021,red).rotation.y=pi/2;
 sign(pillar,.087,1.976,0,.35,.167,(c,w,h)=>{
  c.fillStyle='#9b301b';c.textAlign='center';c.font='bold 206px serif';c.fillText('87',w*.5,h*.83);
 },pi/2);
 sign(pillar,.354,.714,0,.551,.242,(c,w,h)=>{
  c.fillStyle='#9b301b';c.textAlign='center';c.font='bold 97px serif';c.fillText('SUNSET',w*.5,94);
  c.fillStyle='#194a42';c.font='bold 89px monospace';c.fillText('$0.30/L',w*.5,196);
 },pi/2);
 const dial=sign(pillar,.339,1.399,0,.652,.334,(c,w,h)=>{},pi/2);
 const {x,y,z}=cap;
 disc(g,x-.046,y,z,.123,.098,iron).rotation.z=pi/2;
 disc(g,x+.012,y,z,.093,.017,black).rotation.z=pi/2;
 rim(g,x+.024,y,z,.088,.013,metal).rotation.y=pi/2;
 box(g,x+.077,y,z-.153,.15,.232,.029,red,.013);
 const gun=node(g);
 cable(gun,[[0,0,0],[.117,.018,0],[.196,.052,0],[.265,.055,0]],.025,metal);
 box(gun,.342,.04,0,.241,.109,.116,0x237357,.036);
 for(const q of [-1,1])disc(gun,.331,.057,q*.062,.039,.009,metal,12).rotation.x=pi/2;
 cable(gun,[[.416,.04,0],[.446,-.044,0],[.497,-.213,0]],.049,0x205344);
 cable(gun,[[.312,.034,0],[.346,-.127,0],[.442,-.137,0],[.484,-.118,0]],.016,iron,10);
 const trigger=box(gun,.394,-.039,0,.019,.126,.033,metal,.006);
 const hose=[];
 for(let i=0;i<36;i++)hose.push(disc(g,0,0,0,.029,.1,black,9));
 let last='';
 const axis=new T.Vector3(0,1,0),temp=new T.Vector3();
 return {root:g,cap,cradle,step(s,u){
  const t=u.linked?1:u.level;
  gun.position.lerpVectors(cradle,cap,t);gun.position.y+=Math.sin(pi*t)*.234;
  gun.rotation.set(0,mix(1.2,.53,t),mix(-.89,-.126,t),'YXZ');
  trigger.rotation.z=u.giving?.55:.046;
  const curve=new T.CatmullRomCurve3([new T.Vector3(2.153,.934,1.666),new T.Vector3(2.19,.322,1.419),
    new T.Vector3(2.303,.132,1.041),new T.Vector3(2.14,.343,.694),gun.localToWorld(new T.Vector3(.546,-.345,0)),gun.localToWorld(new T.Vector3(.492,-.199,0))]);
  const pts=curve.getPoints(hose.length);
  hose.forEach((link,i)=>{
   link.position.lerpVectors(pts[i],pts[i+1],.5);temp.copy(pts[i+1]).sub(pts[i]);
   link.scale.y=temp.length()+.006;link.quaternion.setFromUnitVectors(axis,temp.normalize());
  });
  const bill=u.price.toFixed(2),added=u.poured.toFixed(1),str=added+'-'+bill;
  if(last!==str){
   last=str;
   const c=dial.image.getContext('2d');c.fillStyle='#172a28';c.fillRect(0,0,512,222);
   c.fillStyle='#eff0b9';c.textAlign='right';c.font='bold 85px monospace';
   c.fillText(added+' L',482,91);c.fillText('$'+bill,482,198);dial.needsUpdate=true;
  }
 }};
}
const mix=(a,b,t)=>a+(b-a)*t;
const deckPlane=new T.Plane(new T.Vector3(0,1,0),-.945);
export class Yard{
 constructor(assets,env){
  this.scene=new T.Scene();const s=this.scene;
  this.camera=new T.PerspectiveCamera(43,1,.04,72);
  s.environment=env.texture;s.environmentIntensity=.48;s.background=new T.Color(0xc2dce4);
  const truck=assets.truck.clone();truck.position.set(0,0,-1.394);truck.rotation.y=pi;
  s.add(truck);blob(truck,0,.018,0,3.91,7.31,.81);
  depot(s);this.gas=gasoline(s);this.deck=deck(s);
  this.ray=new T.Raycaster();
  const sun=new T.DirectionalLight(0xffdfaa,3.2);sun.position.set(5.4,8,-4.1);
  s.add(sun,new T.HemisphereLight(0xcfe8ff,0xfac58e,1.23));
  sun.castShadow=true;const sh=sun.shadow;sh.mapSize.set(1536,1536);sh.normalBias=.012;sh.bias=-.00026;
  Object.assign(sh.camera,{left:-5,right:5,top:5,bottom:-5,near:.1,far:28});sh.camera.updateProjectionMatrix();
 }
 screen(v){
  const p=v.clone().project(this.camera);return {x:(p.x*.5+.5)*innerWidth,y:(.5-p.y*.5)*innerHeight};
 }
 spot(i,y=.969){
  const [x,z]=spot(i);return this.screen(new T.Vector3(x,y,z));
 }
 hit(x,y){
  this.ray.setFromCamera({x:x*2/innerWidth-1,y:1-y*2/innerHeight},this.camera);
  const hit=this.ray.ray.intersectPlane(deckPlane,new T.Vector3());
  if(!hit)return -1;
  const col=Math.floor(hit.x/side+2),row=Math.floor(hit.z/side+2);
  return col<0||row<0||col>3||row>3?-1:row*4+col;
 }
 step(s,u,dt,aspect,motion){
  const cam=this.camera,fuel=u.kind==='gas';
  this.deck.root.visible=!fuel;this.gas.root.visible=fuel;
  cam.aspect=aspect;
  if(fuel){
   this.gas.step(s,u);
   const d=Math.max(3.53,4.09/aspect);
   cam.position.set(1.52+d,1.47+d*.161,1.03);
   cam.lookAt(1.54,1.025,1.03);
  }else{
   this.deck.step(s,u,dt,motion);
   const d=Math.max(3.26,2.58/aspect),off=aspect>=1.24?-.342:0;
   cam.position.set(off,.956+d*.989,d*.148);
   cam.lookAt(off,.956,aspect<.85?.05:0);
  }
  cam.updateProjectionMatrix();cam.updateMatrixWorld();
 }
}
