import * as T from 'three';
import {node,box,oval,mesh,mat,burgerMeat,cutFace} from './food.js';
import {tex,blob,batchStatic} from './assets.js';
import {commonGLSL} from './valley.js';
import {clamp,roll} from '../core/catalog.js';

// Post-service only. The core keeps its cooked colour after cooling. A cut
// exposes fat, crumb size, asymmetric crusts and the centre of a stuffed patty.
function centre(p,mirror){
 const m=new T.MeshStandardMaterial({roughness:.48,side:T.DoubleSide});
 m.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{
   uPeak:{value:p.peak},uFat:{value:p.fat},uWater:{value:p.water},uGrind:{value:p.grind},
   uBrown:{value:new T.Vector2(...p.brown)},uDims:{value:new T.Vector2(mirror,p.mm)},
   uSeed:{value:p.serial*.37},uCheese:{value:p.style==='stuff'?1:0}
  });
  shader.vertexShader='varying vec2 vMeat;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvMeat=position.xy;');
  shader.fragmentShader=commonGLSL+`
   varying vec2 vMeat;
   uniform float uPeak,uFat,uWater,uGrind,uSeed,uCheese;
   uniform vec2 uBrown,uDims;
   // Each coarse fleck has an irregular border and a darker crease between grains.
   vec3 fleckCell(vec2 st){
    vec2 tile=floor(st),f=fract(st);
    float d1=5.,d2=5.,key=.0;
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
     vec2 o=vec2(float(i),float(j)),k=tile+o;
     vec2 diff=o+.1+.8*vec2(hash12(k),hash12(k+9.73))-f;
     float d=dot(diff,diff);
     if(d<d1){d2=d1;d1=d;key=hash12(k+21.27);}else d2=min(d2,d);
    }
    return vec3(sqrt(d1),sqrt(d2)-sqrt(d1),key);
   }
  `+shader.fragmentShader.replace('#include <color_fragment>',`
   vec2 a=vec2(vMeat.x*uDims.x,vMeat.y);
   vec2 mm=vec2(a.x*56.,a.y*uDims.y);
   vec2 st=mm*vec2(1.9,2.5)/uGrind+uSeed;
   float bands=fb(st*.53);
   float grain=fb(mm*vec2(1.48,2.4)+bands*3.);
   float fibre=noise2(mm*vec2(2.8,5.)+grain*2.);
   vec3 cell=fleckCell(st+vec2(bands,fb(st+8.))*1.6+grain*.4);
   float boundary=smoothstep(.015,.19,cell.y+grain*.12);
   float gristle=smoothstep(.94-uFat*.003,.99-uFat*.003,cell.z+.25*(grain-.5));
   float border=abs(a.y)*2.+.12*(grain-.5);
   float edge=max(border,abs(a.x)*1.04);
   float browning=mix(uBrown.x,uBrown.y,smoothstep(-.19,.19,a.y));
   float t=uPeak+pow(clamp(edge,0.,1.),2.)*(10.+browning*21.)+5.*(cell.z-.5)+6.*(bands-.5);
   vec3 inside=mix(vec3(.42,.028,.031),vec3(.535,.159,.115),smoothstep(34.,58.,t));
   inside=mix(inside,vec3(.28,.144,.094),smoothstep(57.,73.,t));
   inside=mix(inside,vec3(.146,.06,.024),smoothstep(82.,122.,t));
   inside=mix(inside,vec3(.69,.47,.292),gristle*(1.-.59*smoothstep(60.,97.,t)));
   float crack=smoothstep(.67,.86,cell.x+.4*(bands-.5)+.35*(grain-.5));
   float juice=uWater*smoothstep(.27,.75,grain*.6+fibre*.4);
   float heightMask=mix(.62,1.07,boundary)*(.34+grain*1.02+fibre*.24)*(1.-crack*.87);
   float ring=smoothstep(.88-.12*min(browning,1.1),1.,edge+grain*.11-.02);
   vec3 crust=mix(vec3(.169,.043,.011),vec3(.008,.003,.001),smoothstep(.67,1.98,browning));
   inside=mix(inside,crust,ring*smoothstep(.015,.39,browning));
   float filling=uCheese*(1.-smoothstep(.91,1.04,length(a*vec2(1.56,6.4))+grain*.33));
   diffuseColor.rgb=mix(inside*heightMask,vec3(.95,.374,.031)*(.78+.27*grain),filling);
  `).replace('#include <roughnessmap_fragment>',`
   float roughnessFactor=clamp(.62-.39*juice-.28*filling+.14*ring,.18,.9);
  `).replace('#include <normal_fragment_maps>',`
   vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
   vec3 across=cross(dy,normal),along=cross(normal,dx);
   float orient=dot(dx,across);
   float ht=(heightMask*.00136+fibre*.00015)*(1.-.91*filling);
   normal=normalize(max(1e-11,abs(orient))*normal-sign(orient)*(dFdx(ht)*across+dFdy(ht)*along));
  `);
 };
 return m;
}
function cuttingBoard(scene){
 const timber=new T.MeshStandardMaterial({color:0xf4c79b,roughness:.56,map:tex('wood_table'),normalMap:tex('wood_table_n')});
 timber.normalScale.set(.56,.56);
 box(scene,0,-.125,0,14,.116,15,new T.MeshStandardMaterial({map:tex('oak_wood_planks'),color:0x744c36}));
 const board=node(scene);
 box(board,0,-.033,.02,1.55,.066,1.41,timber,.034);
 const knife=node(board,-.47,.008,.16);
 knife.rotation.y=.33;
 const steel=mat(0xd0d7d2,.18,.87);
 const blade=new T.Shape();
 blade.moveTo(-.08,0);blade.lineTo(-.08,-.516);
 blade.quadraticCurveTo(.061,-.411,.084,-.12);blade.lineTo(.084,0);blade.closePath();
 const tool=mesh(knife,new T.ExtrudeGeometry(blade,{depth:.005,bevelThickness:.002,bevelSize:.003,bevelSegments:2}),steel);
 tool.rotation.x=-Math.PI*.5;tool.rotation.z=Math.PI;
 box(knife,.052,.009,.169,.076,.039,.36,mat(0x231a17,.36),.018);
 box(knife,.052,.01,.002,.079,.046,.03,steel,.009);
 for(let i=0;i<3;i++)oval(knife,.052,.027,.068+.109*i,.01,.0035,.01,steel);
 batchStatic(board,{all:true});
 blob(scene,-.49,.001,-.04,.31,1.07,.58).rotation.z=-.33;
 const crumbs=node(scene);
 for(let i=0;i<87;i++){
  const a=roll(i*100+2)*6.28,d=.276+roll(i*11+1)*.181;
  const r=.0017+.006*roll(i+5);
  const c=oval(crumbs,Math.cos(a)*d,.002,Math.sin(a)*d+.08,r*1.52,r*.53,r,
    mat([0xf5e3cf,0x462313,0x26160c,0xa15b2c][i%4],.54),7);
  c.rotation.y=a;
 }
 batchStatic(crumbs,{all:true});
 const juices=node(scene);
 for(let i=0;i<64;i++){
  const r=.0019+.024*roll(i+61)**5;
  const v=oval(juices,(roll(43*i+31)-.5)*.64,.0015,.307+(roll(59*i+72)-.5)*.11,r,.00077,r*.57,
   mat(0x663014,.156),18);
  v.rotation.y=roll(i+2);
 }
 batchStatic(juices,{all:true});return juices;
}
export class SampleBoard{
 constructor(env){
  this.focus=new T.Vector3();
  const scene=this.scene=new T.Scene();
  this.camera=new T.PerspectiveCamera(33,1,.015,20);
  scene.background=new T.Color(0x2b1911);scene.environment=env.texture;scene.environmentIntensity=.29;
  this.juices=cuttingBoard(scene);
  const key=new T.DirectionalLight(0xfff0d7,2.65);
  key.position.set(-1.7,2.4,-1.32);key.castShadow=true;
  Object.assign(key.shadow.camera,{left:-.86,right:.86,bottom:-.8,top:.8,near:.06,far:7});
  key.shadow.camera.updateProjectionMatrix();key.shadow.mapSize.set(1024,1024);
  key.shadow.normalBias=.0011;key.shadow.bias=-.00025;
  const fill=new T.DirectionalLight(0xffebd7,1.22);fill.position.set(1.1,.8,2.2);
  scene.add(key,key.target,fill,new T.HemisphereLight(0xfff2e2,0xd6a575,.48));
  this.pieces=[];
 }
 clear(){
  for(const {body,inside,shadow} of this.pieces){
   body.free();inside.dispose();shadow.removeFromParent();shadow.material.dispose();shadow.geometry.dispose();
  }
  this.pieces.length=0;
 }
 place(p,motion){
  this.clear();
  this.yaw=.09;this.elev=.41;this.elapsed=motion?0:1;
  this.juices.visible=p.water>.55&&p.oil>.006;
  this.height=p.mm;

  for(const side of [1,-1]){
   const body=burgerMeat(this.scene,p.serial,true);body.update({...p,cheese:null,onions:false});
   const inside=centre(p,side);
   mesh(body.spin,cutFace(),inside);
   const shadow=blob(this.scene,0,.002,0,.67,.39,.88);
   this.pieces.push({body,inside,shadow,side,face:p.face});
  }
 }
 drag(dx,dy){
  this.yaw=clamp(this.yaw-dx*.005,-.86,.86);
  this.elev=clamp(this.elev+dy*.004,.118,1.29);
 }
 step(dt,aspect){
  this.elapsed+=dt;
  const smooth=x=>x*x*(3-2*x);
  const ease=smooth(Math.min(1,this.elapsed*2.42));
  const pivot=smooth(clamp((this.elapsed-.245)*1.84,0,1));
  // Slide the two semicircles apart, then rotate the front portion about
  // its centre of mass. Keep both surfaces above the board, even on a flip.
  for(const {body,shadow,side,face} of this.pieces){
   const radius=body.spin.scale.x,off=radius*4/(3*Math.PI);
   const front=side===1;
   const x=(front?-.025:.139)*ease;
   const z=side*(off+(.11+off*.11)*ease);
   const turn=front?Math.PI*(1-pivot)-.075*pivot:.33*ease;
   body.root.position.set(x+off*Math.sin(turn),.002,z+off*Math.cos(turn));
   body.root.rotation.y=face*Math.PI+turn;
   shadow.position.set(x,.002,z);
   shadow.rotation.z=-turn;
  }
  const cam=this.camera,d=Math.max(.984,1.415/aspect),e=this.elev;
  const focus=this.focus.set(.014,.035+(this.height-14)*.002,.194);
  cam.position.set(d*Math.sin(this.yaw)*Math.cos(e),Math.sin(e)*d,d*Math.cos(this.yaw)*Math.cos(e)).add(focus);
  cam.aspect=aspect;cam.lookAt(focus);cam.updateProjectionMatrix();
  return d-.085;
 }
}
