import * as T from 'three';
import {box,cable,mat,disc,rim,oval,node,mesh} from './food.js';
import {batchStatic,blob} from './assets.js';
import {durationOf} from '../core/picnic.js';
import {clamp} from '../core/catalog.js';
import {heightAt} from '../core/range.js';

const pi=Math.PI,steel=mat(0xcfccc1,.26,.78),cream=mat(0xffefc9,.34);
const colours=[0xb33724,0x19604e,0xb5721f,0x524275];
function picnicMat(g,i){
 const cloth=new T.MeshStandardMaterial({roughness:.97,side:T.DoubleSide});
 // A woven check with thin accent threads and a cream selvedge. Use
 // geometry UVs so the pattern follows the folds when the rug tilts.
 cloth.onBeforeCompile=s=>{
  s.uniforms.weft={value:new T.Color(colours[i])};
  s.vertexShader='varying vec2 rug;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrug=uv;');
  s.fragmentShader='varying vec2 rug;uniform vec3 weft;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    vec2 n=rug*vec2(8.,6.);
    vec2 grid=step(vec2(.5),fract(n));
    vec3 col=mix(vec3(.98,.825,.567),weft,.43*(grid.x+grid.y));
    vec2 stripe=abs(fract(n*2.+.51)-.5);
    col=mix(col,weft*.44,.75*(1.-smoothstep(.007,.031,min(stripe.x,stripe.y))));
    vec2 edge=min(n,vec2(8.,6.)-n);
    col=mix(vec3(.89,.72,.45),col,smoothstep(.08,.095,min(edge.x,edge.y)));
    diffuseColor.rgb*=col;
  `);
 };
 const plane=new T.PlaneGeometry(2.04,1.53,36,28);plane.rotateX(-pi/2);
 const p=plane.attributes.position;
 for(let j=0;j<p.count;j++){
  const x=p.getX(j),z=p.getZ(j);
  p.setY(j,.006*Math.sin(x*9-z*4)+.009*Math.cos(z*7.1+x*3.28)+.004*Math.cos(x*31+z*22));
 }
 plane.computeVertexNormals();
 mesh(g,plane,cloth,0,.053,.25).castShadow=false;
 blob(g,0,.069,.14,1.15,.99,.67);
}
function kit(g,i){
 const props=node(g),walnut=mat(0x815336,.86);
 // Canvas stool with crossed hardwood legs.
 for(const side of [-1,1]){
  for(const tilt of [-1,1]){
   box(props,side*.201+(tilt>0?.017:0),.259,0,.028,.512,.038,walnut,.008).rotation.x=tilt*.716;
   disc(props,side*.233,.251,0,.019,.013,steel,12).rotation.z=pi/2;
  }
  box(props,0,.44,.159*side,.512,.044,.04,walnut,.011);
 }
 box(props,0,.445,0,.48,.04,.359,colours[i],.019);
 const flask=node(props,-.542,.068,.145);
 disc(flask,0,.152,0,.064,.29,0x2e6456);
 disc(flask,0,.018,0,.066,.032,steel);
 disc(flask,0,.306,0,.061,.031,steel);
 disc(flask,0,.339,0,.042,.047,0x313131);
 rim(flask,0,.252,0,.064,.0035,cream);
 rim(flask,0,.239,0,.064,.0035,cream);
 cable(flask,[[-.05,.301,0],[-.109,.271,0],[-.112,.135,0],[-.064,.119,0]],.009,0x33312e);
 const crate=node(props,.564,.064,.425);crate.rotation.y=-.33;
 box(crate,0,.054,0,.358,.102,.238,0xae5235,.021);
 box(crate,0,.11,0,.35,.012,.235,cream,.008);
 box(crate,.002,.216,-.128,.349,.213,.023,0xbc5839,.008).rotation.x=-.236;
 box(crate,.001,.216,-.11,.3,.175,.016,0xe0ab61,.009).rotation.x=-.236;
 for(const dx of [-.144,.144])box(crate,dx,.083,.122,.03,.043,.016,steel,.007);
 for(let j=0;j<4;j++)oval(crate,-.109+.026*Math.cos(j*3),.132+.018*(j%2),.057*Math.sin(j*2.2),.035,.032,.035,j===1?0xfbb051:0xbd3425);
 batchStatic(props,{all:true});
 blob(g,.58,.076,.44,.64,.42,.64);blob(g,-.542,.078,.145,.34,.3,.78);
}
function snack(group,green){
 const h=node(group);
 box(h,0,-.042,0,.154,.036,.132,green?0xcf863e:0x783617,.014);
 for(let i=0;i<4;i++)oval(h,.07*Math.sin(i*1.56),-.018,.052*Math.cos(i*1.56),.043,.016,.039,green?0x6caa3c:0xeaa433,11);
 disc(h,0,.002,0,.075,.022,green?0xbe351d:0xffefcc,18);
 box(h,0,.016,0,.159,.012,.139,green?0x9fc244:0xf5aa3e,.006).rotation.y=.29;
 box(h,0,.041,0,.157,.041,.135,green?0xe5ac62:0x9b542e,.016);
 for(let j=0;j<11;j++)oval(h,.054*Math.sin(j*21),.062,.042*Math.cos(j*43),.009,.002,.004,0xf5ddac,6);
 batchStatic(h,{all:true});return h;
}
function enamel(group,i){
 const cup=node(group);
 disc(cup,0,0,0,.059,.115,cream);
 disc(cup,0,.058,0,.054,.003,0x653412);
 rim(cup,0,.057,0,.059,.0048,colours[i]);
 rim(cup,0,-.036,0,.059,.0027,colours[i]);
 cable(cup,[[.053,.036,0],[.097,.032,0],[.102,-.009,0],[.055,-.036,0]],.009,cream);
 batchStatic(cup,{all:true});
 const steam=Array.from({length:6},()=>{
  const o=oval(cup,0,0,0,.012,.009,.016,new T.MeshBasicMaterial({transparent:true,depthWrite:false,color:0xfffbea}));
  o.castShadow=false;return o;
 });
 return {cup,steam};
}

// Solve the two arm segments in the Rancher's local frame, with the
// elbow biased away from the torso. The mug can tilt independently.
function reach(rig,side,x,y,z){
 const sign=side==='R'?1:-1;
 const arm=rig['Arm'+side],elbow=rig['Elbow'+side],hand=rig['Hand'+side];
 const to=new T.Vector3(x,y+.006,z).sub(arm.position);
 const L=elbow.position.length(),wrist=hand.position.clone().add(new T.Vector3(sign*.002,-.041,.006)),M=wrist.length();
 const len=clamp(to.length(),.07,L+M-.001);
 to.normalize();
 const pole=new T.Vector3(sign*.95,-1,-.5);
 pole.addScaledVector(to,-pole.dot(to)).normalize();
 const a=(L*L-M*M+len*len)/(2*len);
 const upper=to.clone().multiplyScalar(a).addScaledVector(pole,Math.sqrt(Math.max(0,L*L-a*a)));
 const fore=to.multiplyScalar(len).sub(upper);
 arm.quaternion.setFromUnitVectors(elbow.position.clone().normalize(),upper.normalize());
 fore.applyQuaternion(arm.quaternion.clone().invert());
 elbow.quaternion.setFromUnitVectors(wrist.normalize(),fore.normalize());
 hand.rotation.set(0,0,0);
}
const ramp=(v,lo,hi)=>{const u=clamp((v-lo)/(hi-lo),0,1);return u*u*(3-2*u)};
export function blanket(actor,i){
 const rug=node(actor.root),hip=actor.rig.Rancher,held=node(hip);
 picnicMat(rug,i);kit(rug,i);
 const {cup,steam}=enamel(held,i),lunch=node(held);
 const foods=[snack(lunch,true),snack(lunch,false)];
 return {rug,held,step(s,r,t,dt,contour,motion){
  const {rig,root}=actor,q=r.picnic;
  const time=s.outing.time;
  const sip=q.kind==='sip',bite=q.kind==='bite',food=s.today.lunch;
  const u=q.kind?clamp((time-q.at)/durationOf[q.kind],0,1):0;
  const hold=ramp(u,0,.27)-ramp(u,.76,1);
  const lift=hold-.28*(ramp(u,.416,.52)-ramp(u,.54,.64));
  contour(root,root.position.x,root.position.z,root.rotation.y);
  rug.visible=held.visible=true;
  hip.position.y=-.345;hip.rotation.x=.018+.014*Math.sin(t*1.85);
  hip.rotation.y=.037*Math.sin(t*.48);
  rig.Face.rotation.x=.045+.05*Math.sin(t*1.7)-lift*(sip?.173:.021);
  rig.Face.rotation.y=.137*Math.cos(t*.61)*(1-lift);
  for(const side of ['L','R']){
   rig['Thigh'+side].rotation.set(-1.483,0,side==='L'?-.214:.201);
   rig['Shin'+side].rotation.x=side==='R'?1.82:1.49;
  }
  // Set the mug down on the blanket while sharing the sandwich.
  cup.position.set(.225-.214*lift,1.11+.417*lift,.313-.116*lift);
  if(bite)cup.position.set(-.339,.486,.369);
  cup.rotation.x=sip?-.64*lift:-.027;
  steam.forEach((o,j)=>{
   o.visible=motion&&s.weather!=='heat'&&lift<.54;
   if(!o.visible)return;
   const phase=(t*.76+j/6)%1;
   o.position.set(.017*Math.sin(j*8+t*3)+.012*phase,.068+phase*.192,.021*Math.cos(j*7+phase*4));
   o.material.opacity=(1-phase)*.15;
   o.scale.setScalar(.011+phase*.026);
  });
  lunch.visible=!!food&&!food.eaten;
  foods[0].visible=food?.id==='garden';foods[1].visible=!foods[0].visible;
  if(!bite)lunch.position.set(.629,.57,.466);
  else{
   lunch.position.set(.211-.196*lift,1.11+.452*lift,.322-.118*lift);
   lunch.scale.setScalar(1-.43*ramp(u,.35,.94));
  }
  if(!bite)lunch.scale.setScalar(1);
  const item=bite?lunch:cup;
  reach(rig,'R',item.position.x+.09,item.position.y-.006,item.position.z-.013);
  reach(rig,'L',-.178,1.02,.318);
 },reset(){
  if(!rug.visible)return;
  rug.visible=held.visible=false;actor.root.rotation.set(0,actor.root.rotation.y,0,'YXZ');
  for(const s of ['L','R'])for(const k of ['Arm','Elbow','Thigh'])actor.rig[k+s].rotation.set(0,0,0);
 }};
}
// Keep the seated pair in view and try both shoulders before the shot
// begins. Scoring once avoids a jumping camera when a cow strolls by.
export function teaView(renderer,p,r,a){
 const cam=renderer.camera,portrait=a<.94;
 const radius=portrait?Math.min(6.2,2.56/a):3.25;
 if(renderer.resting!==r.picnic.since){
  renderer.resting=r.picnic.since;
  let best=Infinity;
  for(const offset of [.51,-.58,.14,-.23,.93,-1.14]){
   const angle=r.angle+offset;
   const sx=Math.sin(angle),sz=Math.cos(angle);
   let score=Math.abs(offset-.51)*.13;
   for(const ob of [...p.herd,...p.riders.flatMap(o=>o&&o!==r?[o,o.horse]:o?.horse?[o.horse]:[])]){
    if(!ob)continue;
    const along=(ob.x-r.x)*sx+(ob.z-r.z)*sz;
    if(along<-.42||along>radius+1.38)continue;
    const side=Math.abs((ob.x-r.x)*sz-(ob.z-r.z)*sx);
    score+=Math.max(0,1.72-side)*3.65;
   }
   if(score<best){best=score;renderer.sitAngle=angle}
  }
 }
 const angle=renderer.sitAngle+(renderer.pan||0);
 const x=r.x+Math.sin(angle)*radius,z=r.z+Math.cos(angle)*radius;
 const y=heightAt(r.x,r.z);
 cam.position.set(x,Math.max(heightAt(x,z)+.39,y+(portrait?2.01:1.67)+(renderer.tilt||0)*2.4),z);
 cam.fov=43;
 cam.lookAt(r.x+.124,y+(portrait?.565:.593),r.z+.084);
}
