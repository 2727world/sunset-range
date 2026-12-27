import * as T from 'three';
import {box,node,oval,disc,mat} from './food.js';
import {batchStatic,tex} from './assets.js';
import {clamp,roll} from '../core/catalog.js';
import {commonGLSL} from './valley.js';

// Create a per-animal hide uniform. The zone masks are in unscaled model
// coordinates, so a calf and a grown cow respond to the same brush distance.
export function coat(cow){
 const mats=[],dust={value:0},cleaned={value:new T.Vector3()};
 const {Ox,Mantle}=cow.rig;
 const meshes=Ox.children.filter(o=>o.isMesh&&o.material.name==='hide');
 if(Mantle.visible)meshes.push(...Mantle.children.filter(o=>o.isMesh));
 for(const o of meshes){
    const source=o.material;
    const m=source.clone();
    mats.push(m);
    // Meshopt may encode quantized vertices with a local scale and offset.
    // Match the raycast in the unquantized cow's local space.
    o.updateMatrix();
    const c=cow.animal;
    const pattern=({hereford:1,simmental:2,shorthorn:3,brahman:4})[c.breed]||0;
    const local=o.matrix.clone();
    if(o.parent===Mantle){Mantle.updateMatrix();local.premultiply(Mantle.matrix)}
    const U={marking:{value:new T.Vector2(pattern,roll(c.id*7)*44)},hideLocal:{value:local},dust,cleaned};
    m.onBeforeCompile=shader=>{
     source.onBeforeCompile(shader);
     Object.assign(shader.uniforms,U);
     shader.vertexShader='uniform mat4 hideLocal;varying vec3 vHide;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvHide=(hideLocal*vec4(position,1.)).xyz;');
     shader.fragmentShader=commonGLSL+'uniform float dust;uniform vec2 marking;uniform vec3 cleaned;varying vec3 vHide;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
       #include <color_fragment>
       float zone=mix(mix(cleaned.z,cleaned.y,smoothstep(-.45,-.13,vHide.z)),cleaned.x,smoothstep(.1,.44,vHide.z));
       vec2 st=vHide.zy+vHide.x*.23;
       float d=fb(st*8.+fb(st*4.5));
       float mottle=fb(3.5*st+marking.y+fb(9.*st)*.39);
       float isWhite=0.;
       if(marking.x==1.){
        isWhite=1.-smoothstep(.69,.725,vHide.y+.36*(mottle-.5));
        isWhite=max(isWhite,smoothstep(1.035,1.145,vHide.z-.51*(mottle-.5)));
       }else if(marking.x==2.){
        isWhite=1.-smoothstep(.44,.49,mottle+.017*(d-.5));
       }else if(marking.x==3.){
        float freckle=noise2(st*162.+fb(st*71.)*6.);
        isWhite=smoothstep(.84,.98,freckle+.32*mottle)*.63;
       }else if(marking.x==4.){
        diffuseColor.rgb*=1.-.54*smoothstep(.1,.85,vHide.z+.16*mottle);
       }
       vec3 naturalIvory=vec3(.89,.766,.565)*(.67+.53*d);
       diffuseColor.rgb=mix(diffuseColor.rgb*(.844+.316*mottle),naturalIvory,isWhite);
       float dirt=(1.-smoothstep(.75,1.7,vHide.y))*dust*(1.-zone);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.193,.092,.036)*(.24+d*1.42),smoothstep(.40,.66,d)*dirt*.69);
       diffuseColor.rgb*=.94+.23*zone;
     `);
    };
    cow.coatU=U;o.material=m;
 }
 cow.disposeHide=()=>mats.forEach(m=>m.dispose());
}
function brushModel(){
 const g=node();
 const wood=new T.MeshStandardMaterial({map:tex('wood_table'),color:0xf3bd8b,roughness:.61});
 box(g,0,0,.036,.222,.115,.043,wood,.019);
 box(g,0,0,.019,.212,.108,.014,mat(0x2b4434,.8),.006);
 box(g,0,0,.082,.178,.054,.05,wood,.021);
 for(const v of [-1,1])oval(g,.069*v,0,.104,.009,.009,.006,mat(0xffca75,.29,.7),10);
 for(let i=0;i<132;i++){
  const a=disc(g,(i%22-10.5)*.009,(Math.floor(i/22)-2.5)*.016,.004,.005,.044,mat(i%2?0x965d22:0xe5b774),5);
  a.rotation.x=Math.PI*.5;
 }
 batchStatic(g,{all:true});
 return g;
}
export class Grooming{
 constructor(scene){
  this.model=brushModel();this.model.visible=false;scene.add(this.model);
  this.ray=new T.Raycaster();this.norm=new T.Vector3();
  this.color=new T.Color(0xdbb576);
  this.particles=new T.InstancedMesh(new T.OctahedronGeometry(1,0),new T.MeshBasicMaterial({color:0xd2b275}),48);
  this.particles.visible=false;this.particles.frustumCulled=false;scene.add(this.particles);
  this.mote=new T.Object3D();
 }
 start(cow){
  this.cow=cow;this.last=null;this.brushed=[0,0,0];this.sweep=0;
  this.model.visible=this.particles.visible=false;
 }
 close(){
  this.last=null;this.model.visible=this.particles.visible=false;this.sweep=0;
  if(this.cow)this.cow.coatU?.cleaned.value.set(0,0,0);
  this.cow=null;
 }
 touch(camera,x,y,pressed){
  const cow=this.cow;if(!cow)return;
  this.ray.setFromCamera({x,y},camera);
  const hits=this.ray.intersectObject(cow.rig.Ox,true);
  const hit=hits.find(h=>h.object.visible&&h.object.material.name==='hide'&&h.object.parent===cow.rig.Ox);
  if(!hit){this.model.visible=false;this.last=null;return}
  const p=cow.ox.worldToLocal(hit.point.clone());
  if(p.y<.61||p.z>1.02){this.model.visible=false;this.last=null;return}
  const zone=p.z>.256?0:p.z>-.284?1:2;
  this.model.visible=true;
  this.norm.copy(hit.face.normal).transformDirection(hit.object.matrixWorld);
  const model=this.model;model.position.copy(hit.point).addScaledVector(this.norm,cow.rig.Mantle.visible?.056:.018);
  model.lookAt(hit.point.clone().add(this.norm));model.scale.setScalar(cow.ox.scale.y*1.33);
  if(!pressed){this.last=null;return}
  if(this.last){
   const run=p.distanceTo(this.last);
   if(run>.002&&run<.52){
    this.brushed[zone]=clamp(this.brushed[zone]+Math.min(.125,run)*.67,0,1);
    this.sweep=.32;this.origin=model.position.clone();this.origin.y+=.015;
    cow.coatU?.cleaned.value.fromArray(this.brushed);
   }
  }
  this.last=p;
  return this.brushed;
 }
 camera(world,dt,aspect){
  const cow=this.cow;
  const {ox}=cow,p=ox.position;
  const cam=world.camera,size=ox.scale.y;
  const d=Math.max(2.39,3.12/aspect)*size;
  ox.rotation.y=.055;
  const elevation=aspect<.89?.185:.105;
  cam.position.set(p.x+d,1.41*size,p.z+1.43*size);
  cam.lookAt(p.x,(1.08-elevation)*size,p.z+.374*size);cam.updateMatrixWorld();
  world.player.root.visible=false;
  cow.update(world.clock,0,false,true);
  cow.rig.Head.rotation.y+=.33+.15*Math.sin(world.clock*1.37);
  for(const c of world.cows.values())if(c!==cow&&c.ox.position.distanceTo(cam.position)<d+1)c.ox.visible=false;
  this.sweep=Math.max(0,this.sweep-dt);
  if(this.sweep>0){
   this.particles.visible=true;
   for(let i=0;i<48;i++){
    const v=roll(i*5+1),f=((world.clock*1.6+v)%1);
    this.mote.position.copy(this.origin);this.mote.position.x+=f*.18;
    this.mote.position.z+=(roll(i*51+1)-.5)*f*.548;
    this.mote.position.y+=(roll(i*3+2)-.42)*f*.29-f*f*.092;
    this.mote.scale.setScalar((.002+roll(i*17+37)*.005)*Math.sin(f*Math.PI)*this.sweep/.32);
    this.mote.updateMatrix();this.particles.setMatrixAt(i,this.mote.matrix);
   }
   this.particles.instanceMatrix.needsUpdate=true;
  }else this.particles.visible=false;
  return d;
 }
}
