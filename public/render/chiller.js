import * as T from 'three';
import {box,mat,node,mesh,disc} from './food.js';
import {batchStatic,canvasMap,blob,tex} from './assets.js';
import {rawCut} from './butcher.js';
import {sum,breeds} from '../core/catalog.js';

const metal=mat(0xbdc8c7,.29,.74),trim=mat(0xe3e4d9,.21,.89);
const enamel=mat(0x0e4139,.32,.31),rubber=mat(0x182226,.67),cream=mat(0xeee2c7,.45,.08);
const light=new T.MeshBasicMaterial({color:0xe1f8ff});
const film=new T.MeshPhysicalMaterial({color:0xb0deed,roughness:.21,metalness:.21,opacity:.088,transparent:true,depthWrite:false});
function sign(parent,w,h,x,y,z,res=640){
 const map=canvasMap(res,Math.round(res*h/w),()=>{});
 const m=new T.MeshBasicMaterial({map,toneMapped:false});
 mesh(parent,new T.PlaneGeometry(w,h),m,x,y,z);
 return paint=>{
  const c=map.image.getContext('2d');
  paint(c,map.image.width,map.image.height);
  map.needsUpdate=true;
 };
}
function cabinet(scene){
 const p=node(scene);
 const wall=new T.MeshStandardMaterial({map:tex('metal_plate'),color:0x8e9c9c,metalness:.49,roughness:.52});
 box(p,0,0,-1.98,33,25,.4,wall);
 box(p,0,0,-1.3,7.83,5.8,.34,enamel,.12);
 box(p,0,-.08,-1.091,7.41,4.34,.18,rubber,.04);
 box(p,0,-.08,-1.027,7.28,4.21,.17,metal,.05);
 box(p,0,2.041,-.09,7.74,.148,2.08,metal,.028);
 box(p,0,2.412,.324,7.77,.724,1.35,enamel,.092);
 for(const side of [-1,1]){
  const x=3.752*side;
  box(p,x,-.056,0,.282,4.79,2.18,enamel,.064);
  box(p,x,-.01,1.067,.175,4.52,.094,trim,.037);
  box(p,x-.16*side,-.06,.82,.061,4.09,.103,light,.02);
  for(const y of [-1.67,-.51,.55,1.68]){
   box(p,x,y,1.113,.194,.221,.06,metal,.023);
   disc(p,x,y,1.151,.046,.037,rubber,12).rotation.x=Math.PI/2;
  }
  for(let j=0;j<11;j++)box(p,side*(2.52+.092*j),2.416,1.002,.04,.308,.026,rubber,.013);
 }
 for(const y of [-2.126,-.077]){
  box(p,0,y,0,7.35,.15,2.12,metal,.036);
  box(p,0,y-.078,.62,7.274,.027,.082,light);
  box(p,0,y+.343,.986,7.28,.61,.071,rubber,.027);
  box(p,0,y+.694,.98,7.28,.072,.086,trim,.021);
  box(p,0,y-.028,1.038,7.31,.088,.129,trim,.028);
  for(let j=-24;j<=24;j++)box(p,j*.148,y+.096,0,.037,.038,1.81,metal,.014);
  for(const side of [-1,1])box(p,side*1.19,y+.62,-.06,.041,1.13,1.71,trim,.017);
  for(let j=-8;j<=8;j++)box(p,j*.37,y+1.38,-.927,.219,.072,.044,rubber,.024);
 }
 box(p,0,1.957,.81,7.1,.048,.094,light);
 box(p,0,-2.513,.061,7.75,.762,2.131,enamel,.1);
 for(let j=-18;j<=18;j++)box(p,j*.178,-2.546,1.117,.079,.313,.057,rubber,.021);
 box(p,0,2.415,1.01,4.64,.523,.094,cream,.048);
 batchStatic(p,{all:true});
 return sign(scene,4.492,.422,0,2.419,1.061,1280);
}
function bin(scene,i){
 const x=(i%3-1)*2.38,y=i<3?-.077:-2.126;
 const deck=node(scene,x,y,0),tray=node(deck,0,.24,0);
 box(tray,0,0,0,2.195,.199,1.672,cream,.079);
 box(tray,0,.073,0,2.22,.066,1.706,trim,.029);
 for(let j=0;j<3;j++){
  const m=rawCut(19+(i+j)%4*3,41.72+i*6.31+j*.93);
  const cut=box(tray,.044*Math.sin(i*13+j),.282+j*.381,.024,.78,.28,.688,m,.128);
  cut.scale.set(2.48-j*.043,4.99,.612);
  cut.rotation.x=-Math.PI/2;
  cut.rotation.y=Math.sin(7*i+j*3.33)*.061;
  cut.rotation.z=Math.sin(j*13+i*5)*.052;
 }
 box(tray,0,.668,.02,2.182,1.218,1.63,film,.169);
 blob(deck,0,.122,0,2.83,2.28,.72);
 box(deck,0,.354,1.038,2.25,.584,.064,enamel,.032);
 const print=sign(deck,2.16,.51,0,.348,1.075);
 let previous;
 return {deck,tray,refresh(b,cold,extra){
  const grams=b?.parts?sum(b.parts):b?.grams;
  const days=b&&(cold?b.frozen:b.fresh+extra);
  const k=[b?.id,b?.breed,b?.source,b?.quality,b?.aging,grams,days,cold].join('/');
  if(previous===k)return;
  previous=k;tray.visible=!!b;
  if(b){
   tray.scale.y=cold?1:Math.min(1,.58+Math.sqrt(grams/8400)*.41);
  }
  print((c,w,h)=>{
   c.fillStyle=b?'#f9efdb':'#1d332e';c.fillRect(0,0,w,h);
   if(!b){
    c.fillStyle='#89a19b';c.font='bold 55px monospace';c.textAlign='center';c.fillText('0'+(i+1)+'    —',w*.5,h*.61);return;
   }
   c.fillStyle=days<3?'#a3291c':cold?'#255a77':b.aging?'#843517':'#1c5041';c.fillRect(0,0,167,h);
   c.textAlign='center';c.fillStyle='#fff5c9';c.font='bold 58px monospace';c.fillText(b.id,83,69,146);
   c.font='bold 34px sans-serif';c.fillText(cold?'代冻':b.aging?'熟成':'冷藏',83,118);
   c.fillStyle='#172922';c.textAlign='left';c.font='bold 41px sans-serif';c.fillText(breeds[b.breed].name,188,56,273);
   c.font='bold 38px monospace';c.textAlign='right';c.fillText(Number((grams/1000).toFixed(3))+'kg',w-15,56,158);
   c.fillStyle='#c59d6a';c.fillRect(189,74,w-211,2);
   c.fillStyle='#554334';c.font='bold 32px sans-serif';c.textAlign='left';c.fillText(b.source,189,122,277);
   c.textAlign='right';c.fillStyle=days<3?'#b1201c':'#1c5041';c.fillText('余 '+days+' 天',w-15,122,147);
  });
 }};
}

export class Chiller{
 constructor(env){
  this.scene=new T.Scene();
  this.scene.background=new T.Color(0x293135);
  this.scene.environment=env.texture;this.scene.environmentIntensity=.53;
  this.camera=new T.PerspectiveCamera(34,1,.1,62);
  this.scene.add(new T.HemisphereLight(0xe9fdff,0xc19683,1.32));
  const light=new T.DirectionalLight(0xffe8c8,1.78);
  light.position.set(1,3,4);this.scene.add(light);
  for(let i=0;i<2;i++){
   const led=new T.PointLight(0xfff0e2,4.1,4.8,1.33);
   led.position.set(0,1.68-2.05*i,1.31);this.scene.add(led);
  }
  this.sign=cabinet(this.scene);
  this.bins=Array.from({length:6},(_,i)=>bin(this.scene,i));
 }
 step(s,u,dt,motion){
  const area=document.querySelector('.rack-area');
  if(!area)return;
  const cam=this.camera,w=area.clientWidth,h=area.clientHeight;
  const cold=u.cold==='vault',page=u.rack||0;
  const src=cold?s.freezer:s.cuts;
  const W=innerWidth,H=innerHeight;
  const size=[w,h,W,H].join('/');
  if(this.viewport!==size){
   this.viewport=size;
   cam.setViewOffset(w,h,0,0,W,H);
   cam.position.set(0,1.92,1.3+Math.max(10.49,13.36*h/w));
   cam.lookAt(0,-.141,0);cam.updateMatrixWorld();
  }
  if(cold!==this.cold){
   this.cold=cold;
   this.sign((c,w,h)=>{
    c.fillStyle='#143e39';c.fillRect(0,0,w,h);
    c.textAlign='center';c.font='bold 72px Georgia,serif';c.fillStyle='#f5d390';
    c.fillText(cold?'S U N S E T    ★    F R O Z E N':'S U N S E T    ★    C H I L L E D',w*.5,h*.71,w-70);
   });
  }
  const buttons=area.querySelectorAll('.rack-pick');
  const layout=area!==this.last||this.size!==size;this.last=area;this.size=size;
  this.bins.forEach(({deck,tray,refresh},i)=>{
   const b=src[6*page+i],btn=buttons[i];
   refresh(b,cold,s.owns.cold?6:0);
   if(layout&&btn){
    const {x,y}=deck.position;
    const p=new T.Vector3(x-1.14,y+1.84,1.04).project(cam);
    const q=new T.Vector3(x+1.14,y,1.04).project(cam);
    Object.assign(btn.style,{left:(p.x+1)*W/2+'px',top:(1-p.y)*H/2+'px',width:(q.x-p.x)*W/2+'px',height:(p.y-q.y)*H/2+'px'});
   }
   const target=btn?.matches(':hover,:focus-visible')?.168:0;
   tray.position.z+=(target-tray.position.z)*(motion?1-Math.exp(-dt*11):1);
  });
 }
}
