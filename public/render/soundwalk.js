import * as T from 'three';
import {node,mat,box,disc,oval,rim,lathe,cable} from './food.js';
import {blob,makeCow} from './assets.js';
import {fitBell} from './bell.js';
import {marker,swing,walkScale} from '../core/soundwalk.js';

const pi=Math.PI,{sin,cos}=Math;
const brass=mat(0xd39b4e,.31,.66),dark=mat(0x242925,.62,.29),cream=mat(0xffdfab,.49,.37);
// A field recorder carried at the lower edge of the shot. The reflector
// rotates with the listening direction, the world camera doesn't drift.
function microphone(parent){
 const g=node(parent);
 const bowl=new T.MeshPhysicalMaterial({color:0xadd9cc,roughness:.14,metalness:.05,transparent:true,
  opacity:.16,depthWrite:false,side:T.DoubleSide,clearcoat:1,clearcoatRoughness:.18});
 const dish=lathe(g,Array.from({length:24},(_,i)=>[.096*(i/23)**2,.192*i/23]),bowl,56);
 dish.rotation.x=-pi/2;
 rim(g,0,0,-.096,.192,.0045,dark).rotation.x=0;
 rim(g,0,0,-.096,.186,.0018,brass).rotation.x=0;
 const barrel=(z,r,h,m)=>{const v=disc(g,0,0,z,r,h,m,32);v.rotation.x=pi/2;return v};
 barrel(-.092,.016,.245,brass);barrel(-.184,.031,.103,dark);
 for(let i=0;i<8;i++)barrel(-.197+i*.008,.033,.003,brass);
 const foam=mat(0x222624,.96);oval(g,0,0,-.25,.045,.045,.078,foam,24);
 barrel(.035,.053,.134,dark);barrel(.067,.054,.013,brass);
 for(let i=0;i<10;i++)barrel(-.03+i*.006,.056,.0025,dark);
 for(let j=0;j<4;j++){
  const a=pi*.3+j*pi*.5;
  const p=[.19*cos(a),.19*sin(a),-.096];
  cable(g,[[.04*cos(a),.04*sin(a),.024],[p[0]*.68,p[1]*.68,-.036],p],.0017,brass,8,5);
  oval(g,...p,.007,.007,.006,dark,9);
 }
 const handle=node(g,0,-.086,.052);
 handle.rotation.x=-.21;
 box(handle,0,-.076,0,.075,.252,.076,dark,.015);
 for(let i=0;i<9;i++)box(handle,0,-.055-.014*i,0,.078,.009,.081,mat(0x493323,.88),.004);
 box(g,0,-.021,.108,.146,.1,.05,mat(0x394b43,.51,.22),.012);
 box(g,0,-.021,.135,.121,.074,.007,brass,.006);
 box(g,0,-.019,.141,.107,.06,.01,dark,.004);
 const lit=new T.MeshBasicMaterial({color:0xff5c36,toneMapped:false});
 oval(g,-.036,-.02,.15,.007,.007,.006,lit,12);
 const signal=new T.MeshBasicMaterial({color:0xa9fcb2,toneMapped:false});
 const bars=Array.from({length:7},(_,i)=>box(g,-.018+i*.009,-.022,.15,.006,.023,.006,i<5?signal:lit));
 g.traverse(o=>{o.castShadow=false;o.receiveShadow=false;o.frustumCulled=false});
 return {g,update(cam,t,u,strength){
  const h=Math.tan(cam.fov*pi/360),a=cam.aspect,scale=Math.min(1,h/.37,1.35*a*h);
  g.position.set(.558*h*a,-h*(a<.86?.758:.841),-1);
  g.position.applyQuaternion(cam.quaternion).add(cam.position);
  g.scale.setScalar(.84*scale);
  g.rotation.set(Math.min(.84,h*.43)-.34*u.y,.24-.36*u.x,.06+.016*sin(t*3),'YXZ');
  g.quaternion.premultiply(cam.quaternion);
  lit.color.setHex(u.held?0xff5728:0x542d2b);
  bars.forEach((b,i)=>{b.visible=i<Math.round(strength*7+.47*cos(t*19));b.scale.y=.023*(.76+.41*cos(t*24+i))});
 }};
}

function goose(){
 const root=node(),ash=0x5d5147,jet=0x292526,ivory=0xf8e7c9;
 oval(root,-.03,0,0,.39,.109,.135,ash,14);
 oval(root,.055,-.032,0,.29,.089,.121,ivory);
 oval(root,-.309,.018,0,.19,.047,.107,jet);
 const neck=node(root,.194,.037,0);
 cable(neck,[[0,0,0],[.157,.036,0],[.366,.082,0],[.504,.085,0]],.045,jet,9);
 oval(neck,.528,.077,0,.092,.069,.062,jet);
 for(const dir of [-1,1]){
  oval(neck,.523,.058,.046*dir,.051,.026,.016,ivory);
  oval(neck,.57,.097,.055*dir,.012,.012,.011,0x0f0d0b,8);
 }
 oval(neck,.643,.065,0,.078,.023,.031,jet);
 const wings=[];
 for(const dir of [-1,1]){
  const shoulder=node(root,.021,.06,dir*.058);
  const wrist=node(shoulder,.058,0,dir*.428);
  oval(shoulder,-.046,0,.222*dir,.195,.054,.305,ash);
  for(let j=0;j<7;j++){
   const f=oval(shoulder,-.132,.006,.073*dir*j,.16,.019,.058,j%2?0x55473d:0x493d36,10);
   f.rotation.y=dir*.186;
  }
  oval(wrist,-.033,0,.158*dir,.153,.032,.255,0x4c413a);
  for(let j=0;j<8;j++){
   const primary=oval(wrist,.065-.039*j,.007,.304*dir,.048,.014,.372-j*.024,jet,10);
   primary.rotation.y=dir*(-.1-j*.089);
  }
  wings.push({dir,shoulder,wrist});
 }
 return {root,fly(t,bank){
  const flap=cos(t*16.64)*(.76+.21*sin(t*2.2));
  for(const {dir,shoulder,wrist} of wings){
   shoulder.rotation.x=-dir*(.19+.67*flap);
   wrist.rotation.x=dir*(.34+.46*cos(t*16.64-.92));
   wrist.rotation.y=dir*(.12+.144*flap);
  }
  neck.rotation.z=-flap*.05;
  root.rotation.z=.056*cos(t*16.64)+bank;
 }};
}
function flight(g){
 const flock=Array.from({length:5},(_,i)=>{
  const bird=goose();g.add(bird.root);bird.root.scale.setScalar(i?.88:1.13);return bird;
 });
 return (m,t)=>{
  for(const [i,bird] of flock.entries()){
   const row=Math.ceil(i/2),side=i%2?-1:1;
   bird.root.position.set(-21.45+m.x*7.4-m.rev*row*1.49,11.35-m.y*7.4+row*.25*side+sin(t*16.64+i)*.05,-4+side*row*1.9);
   bird.root.rotation.y=m.rev>0?-.19:pi+.19;
   bird.fly(t+i*.62,.126*cos(t*.71));
  }
 };
}
function convoy(g,assets){
 const trucks=[0x225455,0xa03c22,0xcea855].map((paint,index)=>{
  const car=assets.truck.clone();
  g.add(car);car.rotation.y=-pi/2;
  const wheels=['FL','FR','BL','BR'].map(n=>car.getObjectByName('Wheel'+n));
  const enamel=mat(paint,.41,.31);
  car.traverse(o=>{
   if(o.material?.name==='bodywork')o.material=enamel;
  });
  blob(car,0,.019,0,3.74,7.08,.8);
  for(const dir of [-1,1]){
   const glint=new T.MeshBasicMaterial({color:0xffebb5,toneMapped:false});
   const sign=disc(car,dir*.772,.84,2.436,.085,.048,glint,20);
   sign.rotation.x=pi/2;
  }
  // Three staggered vehicles, including returning produce and feed trucks.
  if(index===1){
   for(const z of [-1.88,-1.11]){
    box(car,0,1.139,z,1.504,.72,.71,0x835033,.017);
    for(let k=0;k<4;k++)box(car,0,.86+.194*k,z,1.564,.148,.728,k%2?0xbf8246:0xcb9459);
    for(const side of [-1,1])box(car,side*.607,1.12,z,.077,.756,.749,0x774420);
   }
  }
  if(index===2){
   for(let i=0;i<4;i++){
    const bale=node(car,(i%2-.5)*.724,1.091,-1.93+Math.floor(i/2)*.76);
    bale.rotation.z=pi/2;
    disc(bale,0,0,0,.357,.71,0xb78838,25);
    for(const d of [-1,1])rim(bale,0,d*.198,0,.355,.012,0xe4c984,30);
   }
  }
  return {car,wheels};
 });
 return (m,t)=>{
  for(const [i,{car,wheels}] of trucks.entries()){
   const x=2.1-(m.x+2.76*(m.part-i))*9.6;
   car.visible=Math.abs(x)<32;
   car.position.set(x,.019+.011*Math.cos(t*21+i),24.35);
   for(const wheel of wheels)wheel.rotation.x=t*6.624/.46;
  }
 };
}
function chimes(g){
 g.position.set(14.782,1.982,-4.044);
 const wood=mat(0x703e26,.67),bronze=mat(0xb35f38,.36,.62),cool=mat(0xadb5a3,.28,.77);
 box(g,0,.935,0,2.36,.085,.096,wood,.013);
 for(const d of [-1,1]){
  box(g,d*1.09,1.41,0,.082,1.028,.108,wood,.01);
  box(g,d*1.09,.932,0,.071,.091,.103,brass,.006);
  oval(g,d*1.09,.93,.057,.015,.015,.008,dark);
 }
 const strings=[];
 for(const i of [-1,0,1]){
  const x=.8234*i,dy=.095*cos(i*2.58)*1.15;
  const root=node(g,x,.902,0);
  const tone=[brass,bronze,cool][i+1];
  rim(root,0,-.042,0,.031,.006,brass).rotation.x=0;
  disc(root,0,-.121,0,.009,.099,dark,9);
  const crown=node(root,0,-.235,0);
  lathe(crown,[[-.018,.248],[.036,.248],[.052,.204],[.063,.176],[.145,.013]],wood);
  rim(crown,0,.002,0,.245,.006,brass);
  const pipes=[];
  for(let j=0;j<6;j++){
   const a=j*pi/3+.24,q=node(crown,.188*cos(a),-.02,.188*sin(a));
   const h=.532+.116*cos(j*1.26)+dy;
   disc(q,0,-.079,0,.006,.157,dark,8);
   const tube=node(q,0,-.15,0);
   lathe(tube,[[0,.041],[-h,.041],[-h,.032],[0,.032]],tone,24);
   for(const y of [-.027,-h+.046,-h+.068])rim(tube,0,y,0,.04,.003,brass,24);
   pipes.push(q);
  }
  const reed=node(crown);
  disc(reed,0,-.535,0,.004,1.073,dark,9);
  disc(reed,0,-.463,0,.113,.053,wood,24);
  oval(reed,0,-1.086,0,.029,.052,.029,brass);
  const sail=box(reed,0,-1.265,0,.119,.278,.009,[0xa03a25,0x236055,0xdda43d][i+1],.004);
  strings.push({i,root,pipes,reed,sail});
 }
 return (m,t)=>{
  for(const {i,root,pipes,reed,sail} of strings){
   const blow=m.slot===i&&m.active?1:.2;
   root.rotation.z=swing(t,i);
   root.rotation.x=.061*cos(t*2.34+i);
   reed.rotation.z=blow*.16*sin(t*7.2+i);
   sail.rotation.y=t*.78+i;
   pipes.forEach((q,j)=>{q.rotation.z=.054*blow*cos(13*t+1.2*j);q.rotation.x=.086*blow*sin(9*t+j)});
  }
 };
}
// The audible plane of each location is shared with the sight and the
// scorer, in CSS pixels. A phone gets the same aim tolerance as a monitor.
const setups={
 barn:[-18.91,.69,1.01,2.69,5.13],
 porch:[14.782,1.982,-4.044,1.15,2.13],
 sky:[-21.45,11.35,-4,7.4,12.16],
 road:[2.1,1.11,24.35,9.6,-10.52]
};
export class FieldDeck{
 constructor(w){
  this.world=w;this.camera=new T.PerspectiveCamera(50,1,.029,354);
  this.root=node(w.scene);this.root.visible=false;
  this.mic=microphone(this.root);
  this.shots={};this.cast=[];
 }
 cattle(s,g){
  const animals=s.herd.filter(c=>c.age>=3&&!s.today.camp?.tags.includes(c.id)).slice(0,3);
  const key=animals.map(c=>[c.id,c.breed,c.age,c.kg,c.fat].join('.')).join('/');
  if(key!==this.cattleID){
   for(const c of this.cast){g.remove(c.ox);c.dispose()}
   this.cattleID=key;
   this.cast=animals.map(c=>{
    // Performance props only. Never grant or change a real friendship.
    const show={...c,friend:{days:Math.max(3,c.friend?.days||0)}};
    const h=makeCow(this.world.assets.cattle,show);g.add(h.ox);return h;
   });
  }
  return (m,t)=>{
   for(const [j,v] of this.cast.entries()){
    const i=j-1,live=i===m.slot;
    const y=-.115-i*.131;
    const dx=.184*v.ox.scale.x,dz=.852*v.ox.scale.z;
    v.ox.rotation.y=y;
    v.ox.position.set(-18.91+2.69*.716*i-dx*cos(y)-dz*sin(y),.011,1.01-dz*cos(y)+dx*sin(y));
    v.update(t,0,!live,live);
    if(live){v.rig.Head.rotation.z+=sin(5*t)*.061;v.rig.Head.rotation.y+=sin(3.2*t)*.14}
    if(v.tack){
     fitBell(v);
     v.tack.bell.rotation.z+=live?sin(12*t)*.35:0;
     v.tack.bell.scale.setScalar(1.4);
    }
   }
  };
 }
 prepare(id,s){
  for(const v of Object.values(this.shots))v.g.visible=false;
  if(!this.shots[id]){
   const g=node(this.root);
   this.shots[id]={g,frame:id==='sky'?flight(g):id==='road'?convoy(g,this.world.assets):id==='porch'?chimes(g):null};
  }
  const shot=this.shots[id];shot.g.visible=true;
  if(id==='barn')shot.frame=this.cattle(s,shot.g);
  return shot;
 }
 render(stage,s,u,dt){
  const w=this.world,t=u.time,id=u.id,cam=this.camera,m=marker(s,id,t);
  const shot=this.prepare(id,s),[x,y,z,r,d]=setups[id],scale=walkScale(innerWidth,innerHeight);
  w.step(s,dt,{},stage.prefs.motion);
  // Back up within the shot, never cross the near fence or the diner.
  const limit=id==='barn'?5.94:id==='road'?10.52:32;
  const dist=Math.sign(d)*Math.min(limit,Math.abs(d)*Math.max(1,innerHeight/(scale*2.2)));
  cam.aspect=stage.aspect;
  cam.position.set(x,y,z+dist);cam.rotation.set(0,d<0?pi:0,0);
  cam.fov=Math.atan(r*innerHeight/(2*scale*Math.abs(dist)))*360/pi;
  cam.updateProjectionMatrix();cam.updateMatrixWorld();
  const hidden=[...w.people.filter(Boolean).map(p=>p.root),...(id==='road'?[w.truck]:[]),...(id==='barn'?[...w.cows.values()].map(v=>v.ox):[])].filter(o=>o.visible);
  for(const obj of hidden)obj.visible=false;
  const previous=w.camera;
  this.root.visible=true;
  try{
   w.camera=cam;w.light(s.minute,s.weather,w.clock);
   shot.frame(m,t);this.mic.update(cam,t,u,u.strength);
   stage.film.render(w.scene,cam,{bloom:.091,off:stage.prefs.quality!=='high'});
  }finally{
   w.camera=previous;this.root.visible=false;
   for(const obj of hidden)obj.visible=true;
  }
 }
}
