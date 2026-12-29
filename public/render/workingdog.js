import * as T from 'three';
import {people,clamp,roll} from '../core/catalog.js';
import {highland} from '../core/country.js';
import {appearance} from '../core/wardrobe.js';
import {homeSafe,emblemCount} from '../core/muster.js';
import {behind,fromPost,gateZ,reachFence} from '../core/pressure.js';
import {makeCow,makeHuman} from './assets.js';
import {collie} from './collie.js';
import {hurdles} from './hurdles.js';
import {coat} from './care.js';

const pi=Math.PI;
const playerColor=[0xffca55,0x7df8d1,0xff9567,0xc5a7ff];
const floor=new T.Plane(new T.Vector3(0,1,0),0);
const projected=new T.Vector3();
function line(parent,r,width,color,opacity=.91){
 const obj=new T.Mesh(new T.RingGeometry(r-width,r,72),new T.MeshBasicMaterial({color,opacity,side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false}));
 obj.rotation.x=-pi/2;obj.position.y=.042;obj.renderOrder=2;
 parent.add(obj);return obj;
}
// The prints and silt are stamped in world space and fade where they fell.
function footprints(scene){
 const n=240,g=new T.BufferGeometry(),arr=new Float32Array(n*3),data=new Float32Array(n*2);
 g.setAttribute('position',new T.BufferAttribute(arr,3));
 g.setAttribute('stamp',new T.BufferAttribute(data,2));
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:{value:0},wet:{value:0}},
  vertexShader:`
  uniform float time;attribute vec2 stamp;varying vec2 mark;
  void main(){
   float t=time-stamp.x;
   mark=vec2(t,stamp.y);
   vec3 p=position+vec3(.34,.47,.05)*min(t,1.);
   vec4 v=modelViewMatrix*vec4(p,1.);
   gl_PointSize=(.23+.65*min(t,1.))*1120./max(14.,-v.z);
   gl_Position=t>=1.||t<0.?vec4(2.,2.,2.,1.):projectionMatrix*v;
  }`,
  fragmentShader:`
  varying vec2 mark;uniform float wet;
  void main(){
   vec2 q=gl_PointCoord-.5;
   float soft=1.-smoothstep(.07,.493,length(q));
   gl_FragColor=vec4(mix(vec3(.88,.69,.43),vec3(.435,.32,.223),wet),soft*mark.y*.43*(1.-mark.x));
   #include <colorspace_fragment>
  }`});
 const dust=new T.Points(g,mat);dust.frustumCulled=false;scene.add(dust);
 const marks=new T.InstancedMesh(new T.PlaneGeometry(.046,.143),new T.MeshBasicMaterial({color:0x623714,opacity:.39,transparent:true,depthWrite:false}),n*2);
 marks.frustumCulled=false;marks.count=0;scene.add(marks);
 let top=0;
 const stamp=new T.Object3D();
 return {reset(){top=0;marks.count=0;data.fill(0);g.attributes.stamp.needsUpdate=true},
  step(t,wet){mat.uniforms.time.value=t;mat.uniforms.wet.value=wet},
  track(v,t,isDog){
   const j=top++%n,q=Math.sin(v.angle),c=Math.cos(v.angle);
   const side=(j%2?1:-1)*(isDog?.123:.224),offset=isDog?.236:.415;
   const x=v.x+side*c-q*offset,z=v.z-side*q-c*offset;
   arr.set([x,.035,z],j*3);data.set([t,isDog?.382:clamp(v.speed*.39,0,1)],j*2);
   g.attributes.position.needsUpdate=true;g.attributes.stamp.needsUpdate=true;
   for(let k=0;k<2;k++){
    const d=k-.5;
    stamp.position.set(x+d*.069*c,.016,z-d*.069*q);
    stamp.rotation.set(-pi/2,v.angle+d*.52,0,'YXZ');stamp.scale.setScalar(isDog?.61:1);
    stamp.updateMatrix();marks.setMatrixAt(j*2+k,stamp.matrix);
   }
   marks.count=Math.min(top,n)*2;marks.instanceMatrix.needsUpdate=true;
  }};
}

export class CollectingYard{
 constructor(assets,env){
  this.assets=assets;
  const scene=this.scene=new T.Scene();
  scene.environment=env.texture;scene.environmentIntensity=.49;
  scene.fog=new T.Fog(0xfce0b3,155,199);
  this.camera=new T.PerspectiveCamera(28,1,.18,205);
  this.ray=new T.Raycaster();
  this.sun=new T.DirectionalLight(0xffe4b4,3.16);
  this.sun.castShadow=true;
  const sh=this.sun.shadow;sh.mapSize.set(2048,2048);sh.normalBias=.014;sh.bias=-.000086;
  Object.assign(sh.camera,{left:-20,right:20,top:20,bottom:-20,near:1,far:86});sh.camera.updateProjectionMatrix();
  this.sky=new T.HemisphereLight(0xe9f4ff,0xcb996b,1.13);
  scene.add(this.sun,this.sun.target,this.sky);
  this.lamp=new T.PointLight(0xffbc6a,0,29,1.41);this.lamp.position.set(0,8.41,-3.74);scene.add(this.lamp);
  this.dog=collie(scene,assets.sheepdog);
  this.dog.root.scale.setScalar(1.18);
  this.herders=Array.from({length:4},(_,i)=>{
   const h=makeHuman(assets.rancher,i,true);
   scene.add(h.root);
   h.ring=line(scene,.87,.146,playerColor[i]);h.shade=line(scene,.939,.29,0x14372f,.66);h.shade.renderOrder=1;return h;
  });
  this.selected=line(scene,1.24,.088,0xffec92,.91);
  this.outline=line(scene,1.293,.196,0x214039,.66);this.outline.renderOrder=1;
  this.mark=line(scene,.562,.229,0x16392c,.76);this.mark.renderOrder=1;
  this.goal=line(scene,.494,.126,0xfff0ae);
  this.wave=line(scene,1,.033,0xffe996);
  this.dots=Array.from({length:12},()=>line(scene,.097,.095,0x1b443f,.71));
  this.cows=[];this.t=0;this.marks=footprints(scene);
 }
 field(m){
  const f=highland(m.field);
  this.farm?.dispose();
  if(this.farmer){this.farmer.dispose();this.scene.remove(this.farmer.root)}
  this.farm=hurdles(this.scene,m,f);
  this.farmer=makeHuman(this.assets.rancher,Object.keys(people).indexOf(f.neighbor));
  this.scene.add(this.farmer.root);
  this.farmer.root.position.set(m.gate+m.width+1.13,0,gateZ-.84);
  this.farmer.root.rotation.y=-.512;
  for(const c of this.cows){c.dispose();this.scene.remove(c.ox)}
  this.cows=m.herd.map((v,i)=>{
   const cow=makeCow(this.assets.cattle,{breed:v.breed,id:200+f.field*10+i,age:13,kg:314+22*i,fat:17,sex:'F',clean:88});
   coat(cow);this.scene.add(cow.ox);
   return cow;
  });
  this.key=[m.field,m.gate].join('/');this.reset();
 }
 reset(){
  this.done=0;this.marks.reset();this.watch=-1;this.dog.step=0;
  this.cows.forEach((c,i)=>{c.stride=roll(i)*3;c.step=0});
 }
 pick(nx,ny,m,ground=false){
  const cam=this.camera;
  if(!ground){
   let i=-1,distance=Infinity;
   m.herd.forEach((v,j)=>{
    if(v.slot>=0)return;
    const pos=this.project(v.x,.74,v.z);
    const p=this.project(v.x+1.49,.74,v.z);
    const d=Math.hypot((pos.x-(nx+1)*.5)*cam.aspect,pos.y-(1-ny)*.5);
    if(d<Math.max((p.x-pos.x)*cam.aspect,17/innerHeight)&&d<distance){distance=d;i=j}
   });
   if(i>=0)return {i};
  }
  this.ray.setFromCamera({x:nx,y:ny},cam);
  const pt=this.ray.ray.intersectPlane(floor,projected);
  if(pt)return reachFence(m,pt,.65);
 }
 project(x,y,z){
  projected.set(x,y,z).project(this.camera);
  return {x:(projected.x+1)*.5,y:(1-projected.y)*.5};
 }
 frame(aspect){
  const cam=this.camera,tilt=aspect<.94?1.144:aspect>1.91?.76:.868;
  const sn=Math.sin(tilt),cs=Math.cos(tilt),focus=1.59;
  const field=aspect<1.15?21:30.7;
  const tan=Math.tan(field*pi/360),bottom=innerHeight<515?.691:.724;
  let d=0;
  for(const [x,y,z,margin] of [[11.11,0,10.43,bottom],[11.18,1.52,-12.4,.896]]){
   const q=z-focus;
   d=Math.max(d,cs*q+sn*y+Math.max(x/(aspect*.968),Math.abs(sn*q-cs*y)/margin)/tan);
  }
  cam.fov=field;cam.aspect=aspect;cam.position.set(0,sn*d,cs*d+focus);cam.lookAt(0,0,focus);
  cam.updateMatrixWorld();cam.updateProjectionMatrix();
 }
 step(s,dt,aspect,seat,motion,fresh){
  const m=s.outing.muster,h=m.hands[seat],scene=this.scene;
  if(this.key!==[m.field,m.gate].join('/'))this.field(m);
  if(fresh||this.watch!==m.at)this.reset();
  this.watch=m.at;
  this.frame(aspect);
  const dark=clamp((s.minute-1034)/111,0,1),wet=Number(s.weather==='rain');
  const t=this.t+=dt;
  const ready=homeSafe(m);
  this.done=ready?Math.min(1,this.done+(motion?dt*1.34:1)):0;
  const close=this.done*this.done*(3-2*this.done);
  this.farm.update(dark,wet,close);
  this.sun.position.set(Math.cos((s.minute-372)/737*pi)*17,21,-13);
  this.sun.intensity=2.63-1.93*dark-1.09*wet*(1-dark);
  this.sky.intensity=1.13-.42*dark;this.sky.color.set(dark>.48?0xa0baf8:0xcce9ff);
  scene.environmentIntensity=.42-.18*dark;
  this.lamp.intensity=dark*82;
  this.marks.step(t,wet);
  const foot=(o,v,isDog)=>{
   if(!motion)return;
   o.step+=dt*v.speed;
   if(o.step>(isDog?.56:.731)){o.step=0;this.marks.track(v,t,isDog)}
  };
  const pose=(root,v)=>{
   root.position.set(v.x,0,v.z);root.rotation.y=v.angle;
  };
  const id=h.i>=0?h.i:fromPost(m,h);
  const who=m.herd[id],guide=m.hands[m.lead];
  this.farmer.update(t,0,ready?1:.11,false,true);
  const b=this.farmer.rig;
  b.ArmR.rotation.x-=ready?.943:.34;b.ElbowR.rotation.x-=ready?1.12:.83;
  b.ArmR.rotation.z+=ready?.7:.3;b.HandR.rotation.z=ready?.48*Math.sin(t*7):0;
  this.cows.forEach((model,j)=>{
   const v=m.herd[j];
   pose(model.ox,v);foot(model,v,false);
   model.stride+=dt*Math.max(.61,v.speed*.77);
   model.update(model.stride,v.speed*.56,v.settled||v.speed<.06&&v.fear<.16&&Math.sin(.86*t+j*7)>.35,v.fear>.36);
  });
  pose(this.dog.root,guide);
  this.dog.update({...guide,bark:m.bark},m.herd[guide.i]||this.farmer.root.position,m.time,dt,emblemCount(s));
  const low=guide.mode==='down'?.78:guide.mode==='push'?.31:0;
  this.dog.rig.Collie.rotation.x+=low*.337;
  for(const side of ['L','R']){
   this.dog.rig['Shoulder'+side].rotation.x-=low*.96;
   this.dog.rig['Wrist'+side].rotation.x+=low*.72;
  }
  foot(this.dog,guide,true);
  this.herders.forEach((actor,j)=>{
   const other=m.hands[j];actor.root.visible=!!other&&j!==m.lead;actor.shade.visible=actor.ring.visible=!!other;
   if(!other)return;
   actor.ring.position.set(other.x,.046,other.z);actor.shade.position.copy(actor.ring.position);
   actor.ring.material.opacity=j===seat?.94:.54;
   if(!actor.root.visible)return;
   actor.wear(appearance(s,j));pose(actor.root,other);
   actor.travel(t,dt,()=>0);
  });
  const pulse=m.time-m.bark;
  this.wave.visible=pulse>=0&&pulse<.793;
  if(this.wave.visible){
   this.wave.position.set(guide.x,.057,guide.z);
   this.wave.scale.setScalar(1.06+pulse*6.87);this.wave.material.opacity=.81-pulse;
  }
  const aim=h.mode==='walk'?{x:h.tx,z:h.tz}:who&&(h.mode==='down'?behind(m,who):h.arc?.at(-1)||behind(m,who,2.05));
  this.outline.visible=this.selected.visible=!ready&&!!who&&who.slot<0;
  if(this.selected.visible){
   this.selected.position.set(who.x,.036,who.z);this.outline.position.copy(this.selected.position);
   this.selected.material.color.set(who.fear>.42?0xff7045:0xffdd7b);
  }
  this.mark.visible=this.goal.visible=!ready&&!!aim&&h.mode!=='push';
  if(aim){
   this.goal.position.set(aim.x,.065,aim.z);this.goal.scale.setScalar(1+.11*Math.cos(t*5));
   this.mark.scale.copy(this.goal.scale);this.mark.position.copy(this.goal.position);
  }
  const course=h.arc??(aim?[aim]:[]);
  let k=0,at=h;
  if(this.goal.visible)for(const to of course){
   const count=Math.floor(Math.hypot(to.x-at.x,to.z-at.z)/.55);
   for(let j=0;j<count&&k<this.dots.length;j++){
    const u=(j+.55)/count,dot=this.dots[k++];dot.visible=true;dot.position.set(at.x+(to.x-at.x)*u,.062,at.z+(to.z-at.z)*u);
   }
   at=to;
  }
  while(k<this.dots.length)this.dots[k++].visible=false;
 }
}
