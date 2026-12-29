import * as T from 'three';
import {node,box,mat,disc,rim,cable} from './food.js';
import {tex,batchStatic,canvasMap} from './assets.js';
import {highlands} from '../core/country.js';
import {heightAt} from '../core/range.js';
import {running} from '../core/irrigation.js';
import {roll} from '../core/catalog.js';

function fountain(U){
 const g=new T.BufferGeometry(),v=[];
 for(let j=0;j<440;j++)v.push(roll(j*389),roll(j*87),roll(j*223));
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));
 g.boundingSphere=new T.Sphere(new T.Vector3(),7);
 const m=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,
  vertexShader:`uniform float uClock;
  varying float drop;
  void main(){
   float t=fract(position.x+uClock*1.17);
   float a=position.y*6.28+uClock*1.45;
   float r=(3.1+position.z*1.6)*t;
   vec3 pt=vec3(r*sin(a),1.18+t*(6.4-7.46*t),r*cos(a));
   vec4 p=modelViewMatrix*vec4(pt,1.);
   gl_Position=projectionMatrix*p;gl_PointSize=clamp(17./max(.5,-p.z),1.,5.);
   drop=(1.-t*.68)*(.52+.44*position.z);
  }`,
  fragmentShader:`varying float drop;
   void main(){gl_FragColor=vec4(.82,.969,1.,drop*(1.-smoothstep(.18,.5,length(gl_PointCoord-.5))));}`});
 return new T.Points(g,m);
}
export function windpumps(scene,assets,U,include){
 const rows=[];
 const blue=mat(0x487277,.46,.41),white=mat(0xf4ecd7,.65,.29),iron=mat(0x444948,.5,.67),brass=mat(0xd98c48,.31,.56);
 const concrete=new T.MeshStandardMaterial({map:tex('dirty_concrete'),color:0xa49985,roughness:.88});
 const plume=fountain(U);
 for(const f of highlands){
  const {x,z}=f.wind,y=heightAt(x,z);
  const hub=node(scene,x,y,z),tower=node(hub);
  hub.rotation.y=Math.sign(f.pool.x-x)*Math.PI*.5;
  tower.scale.setScalar(.686);
  // Anchor the original Blender assembly on its actual centre, preserving
  // its independent rotor pivot, ladder, blade profile and bearing.
  const house=assets.ranch.getObjectByName('Mill').clone(),rotor=assets.ranch.getObjectByName('Rotor').clone();
  const assembly=node(tower,-rotor.position.x,0,-rotor.position.z+1.079);
  assembly.add(house,rotor);rotor.rotation.z=f.field*.42;
  const base=node(hub);
  disc(base,0,-.234,0,1.566,.537,concrete,16);
  const paint=mat(f.tint,.55,.16);
  box(base,0,1.08,.56,1.4,1.98,.48,blue,.059);
  box(base,0,1.086,.815,1.25,1.81,.052,white,.021);
  box(base,0,1.764,.86,1.2,.355,.046,paint,.01);
  const map=canvasMap(512,152,(ctx,w,h)=>{
   ctx.fillStyle='#183530';ctx.fillRect(0,0,w,h);ctx.textAlign='center';
   ctx.fillStyle='#ffebaf';ctx.font='bold 62px Georgia';ctx.fillText(f.english,w/2,70,468);
   ctx.font='bold 39px monospace';ctx.fillText('No. '+String(f.field+3).padStart(2,'0')+'   /   WATER',w/2,122,475);
  });
  const board=new T.Mesh(new T.PlaneGeometry(1.15,.324),new T.MeshBasicMaterial({map,toneMapped:false}));
  board.position.set(0,1.763,.887);base.add(board);
  disc(base,0,3.02,0,.123,5.8,iron,12);
  for(const d of [-1,1]){
   cable(base,[[d*.43,.18,.616],[d*.43,.39,.903],[d*.432,.92,.903],[d*.291,1.38,.907]],.048,brass,10,7);
   for(const h of [.48,1.13])disc(base,.42*d,h,.907,.069,.094,iron,9);
   cable(base,[[d*.44,.53,.67],[d*.86,.33,.49],[d*1.22,.28,.14],[d*1.22,1.16,.14]],.061,blue,12);
   disc(base,d*1.22,1.155,.14,.123,.097,brass,10);
  }
  disc(base,0,1.14,.954,.232,.123,iron,18).rotation.x=Math.PI*.5;
  disc(base,0,1.14,1.027,.193,.038,white,18).rotation.x=Math.PI*.5;
  const needle=node(hub,0,1.14,1.055);
  box(needle,0,.059,0,.027,.183,.026,0xc04226);
  const wheel=node(base,0,.627,1.03);
  rim(wheel,0,0,0,.209,.028,0xae3a2a,20).rotation.x=0;
  for(let i=0;i<3;i++)box(wheel,0,0,0,.036,.424,.032,0xae3a2a).rotation.z=i*Math.PI/3;
  disc(wheel,0,0,.023,.055,.089,brass,8).rotation.x=Math.PI*.5;
  const jet=plume.clone();hub.add(jet);
  batchStatic(base,{all:true});include(hub);
  rows.push({f,base,hub,rotor,jet,needle});
 }
 return (s,dt,r,motion)=>{
  for(const {f,base,hub,rotor,jet,needle} of rows){
   const d=Math.hypot(f.wind.x-r.x,f.wind.z-r.z),active=running(s,f);
   hub.visible=d<240;
   base.visible=needle.visible=d<82;
   jet.visible=active&&d<60;
   needle.rotation.z=active?-.89+.16*Math.sin(U.uClock.value*4.3):1.23;
   if(hub.visible&&motion)rotor.rotation.z+=dt*(s.weather==='wind'?1.69:.721)*(active?1:.41);
   U.fields.value[f.field-2].w=Math.min(1,s.range[f.field-2].left/(f.cap*.71));
   U.ponds.value[f.field-2].w=Number(active);
  }
 };
}
