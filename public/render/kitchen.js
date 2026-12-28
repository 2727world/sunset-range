import {hotOil} from './sear.js';
import * as T from 'three';
import {soften} from './cheese.js';
import {clamp,roll} from '../core/catalog.js';
import {commonGLSL} from './valley.js';
import {plateSide} from './portions.js';
import {node,mesh,box,oval,disc,rim,cable,lathe,mat,ingredient,burgerMeat,detach} from './food.js';
import {hotLine,pads} from './line.js';
import {batchStatic,blob} from './assets.js';
const pi=Math.PI;
const steel=mat(0xd9d9dc,.29,.91),black=mat(0x211d19,.4,.22),chrome=mat(0xdddddd,.11,.96);
function steam(parent,x,y,z,fryer=false) {
 const root=node(parent,x,y,z);
 const geo=new T.PlaneGeometry(1,1);
 const u={uClock:{value:0},uSmoke:{value:0},uSteam:{value:0}};
 const m=new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:u,side:T.DoubleSide,
  vertexShader:'varying vec2 st; void main(){st=uv; vec4 pos=modelViewMatrix*vec4(0.,.28,0.,1.);pos.xy+=position.xy*vec2(.881,.74);gl_Position=projectionMatrix*pos;}',
  fragmentShader:commonGLSL+`
   uniform float uClock,uSteam,uSmoke;
   varying vec2 st;
   void main(){
    vec2 coord=st*vec2(8.,4.);
    coord.x+=.7*sin(st.y*6.+uClock*1.517);
    coord.y-=uClock*1.84;
    float stream=fb(coord+fb(coord+1.)*2.1);
    float plume=smoothstep(.34,.77,stream);
    float f=1.-smoothstep(.15,.5,abs(st.x-.5));
    f*=smoothstep(.07,.23,st.y)*(1.-smoothstep(.35,1.,st.y));
    float opacity=f*plume*(uSteam*.24+uSmoke*.56);
    gl_FragColor=vec4(mix(vec3(.94,.89,.83),vec3(.29,.265,.22),uSmoke),opacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 const a=mesh(root,geo,m);
 a.castShadow=false;a.receiveShadow=false;a.renderOrder=4;
 const drops=fryer?new T.InstancedMesh(new T.SphereGeometry(1,6,4),mat(0xffd373,.09,.39),92):null;
 if(drops)root.add(drops);
 const o=new T.Object3D();
 return (clock,p,cue)=>{
  root.visible=!!p;if(!p)return;
  const sizzle=cue?.steam??.86;
  u.uClock.value=clock+x*91;u.uSteam.value=sizzle;u.uSmoke.value=cue?.smoke??0;
  a.visible=sizzle>.015||u.uSmoke.value>.05;
  if(!drops)return;
  const rad=.27;
  drops.count=Math.round(sizzle*92);
  for(let i=0;i<drops.count;i++){
   const t=(clock*(3.4+roll(i*162)*2)+roll(i*11+5))%1;
   const side=i*2.4+roll(i*3+5)*3,r=rad*(.715+.64*roll(i*121+1));
   const size=Math.sin(t*pi)*(.003+.008*roll(i*61));
   o.position.set(Math.cos(side)*r,.008+Math.max(0,Math.sin(t*pi)*.117-(i%7)*.052),Math.sin(side)*r);
   o.scale.set(size,.57*size,size);o.updateMatrix();drops.setMatrixAt(i,o.matrix);
  }
  drops.instanceMatrix.needsUpdate=true;
 };
}
function lid(scene,x,y,z){
 const g=node(scene,x,y,z);
 lathe(g,[[0,.348],[.002,.365],[.011,.37],[.024,.354],[.092,.341],[.148,.318],[.185,.274],[.22,.204],[.243,.138],[.252,.055],[.253,0]],steel);
 rim(g,0,.019,0,.354,.005,chrome);
 disc(g,0,.272,0,.031,.05,black);
 oval(g,0,.31,0,.078,.032,.078,black,32);
 return g;
}
function spade(scene){
 const g=node(scene);
 box(g,0,0,0,.32,.011,.412,steel,.005);
 for(let i=0;i<6;i++)box(g,(i-2.5)*.043,.006,-.025,.012,.003,.227,black,.004);
 cable(g,[[0,0,.151],[0,.012,.217],[0,.121,.348],[0,.122,.432]],.026,chrome,14);
 box(g,0,.121,.59,.089,.086,.429,mat(0x692e1b,.35),.027);
 for(const z of [.422,.716])disc(g,0,.165,z,.012,.004,steel);
 batchStatic(g,{all:true});return g;
}
function thermometer(scene){
 const g=node(scene);
 disc(g,0,0,0,.007,.523,chrome);
 disc(g,0,.23,0,.022,.083,steel);
 box(g,0,.325,0,.118,.162,.076,mat(0x9e2219,.36),.021);
 box(g,0,.354,.039,.096,.068,.01,0x201f27,.004);
 disc(g,0,.283,.039,.019,.012,black).rotation.x=pi/2;
 g.rotation.set(.58,0,-.76);
 batchStatic(g,{all:true});return g;
}
function studio(scene,env){
 scene.background=new T.Color(0x322924);
 scene.environment=env.texture;scene.environmentIntensity=.28;
 const key=new T.DirectionalLight(0xffe8c7,2.67);
 key.position.set(-2.3,4.1,-2.7);key.castShadow=true;
 Object.assign(key.shadow.camera,{left:-2.8,right:2.8,bottom:-2.6,top:2.6,near:.1,far:12});
 key.shadow.mapSize.set(1536,1536);key.shadow.bias=-.00035;key.shadow.normalBias=.0015;
 key.shadow.camera.updateProjectionMatrix();
 scene.add(key,key.target,new T.HemisphereLight(0xfff3e0,0xf1b890,.322));
 const fill=new T.DirectionalLight(0xe4eaff,.432);fill.position.set(2.1,1.32,2.98);scene.add(fill);
 const lamp=new T.PointLight(0xff9e46,.541,2.76,1.43);
 lamp.position.set(-.84,.83,-1.114);scene.add(lamp);
}
export class Kitchen {
 constructor(env){
  const scene=this.scene=new T.Scene();
  const camera=this.camera=new T.PerspectiveCamera(34,1,.03,18);
  studio(scene,env);
  this.line=hotLine(scene);
  this.steam=pads.map((x,i)=>i===3||i===4?null:steam(scene,...x,i===5));
  this.oil=pads.slice(0,3).map((v,i)=>hotOil(scene,...v,i===2));
  this.lids=pads.slice(0,3).map(v=>lid(scene,...v));
  this.stains=pads.slice(0,3).map(([x,y,z])=>blob(scene,x,y+.005,z,.71,.7,.7));
  this.board=blob(scene,0,.036,.67,.811,.81,.7);
  this.tools=spade(scene);this.probe=thermometer(scene);
  this.patties=new Map();this.layers=new Map();
  this.angle=0;this.inspect=-1;this.clock=0;this.foodHeight=.3;
  this._camera=new T.Vector3();this._at=new T.Vector3();
  this.target=new T.Vector3();this.camReady=false;
  this.ray=new T.Raycaster();this.plane=new T.Plane(new T.Vector3(0,1,0),-.009);
  this.show=new T.Vector3();
  this.slotMarks=pads.slice(0,3).map(([x,y,z])=>{
    const g=node(scene,x,y+.009,z);
    const hint=new T.MeshBasicMaterial({color:0xffd47b,toneMapped:false,transparent:true,opacity:.77,depthWrite:false});
    for(let i=0;i<4;i++){
     const sign=i%2?1:-1,j=i<2?1:-1;
     box(g,.344*sign,0,.294*j,.095,.003,.012,hint).castShadow=false;
     box(g,.384*sign,0,.255*j,.012,.003,.095,hint).castShadow=false;
    }
    return g;
  });
 }
 showCam(aspect,dt){
  const camera=this.camera;
  const [x,y,z]=pads[this.inspect]||[0,0,.012];
  const zoom=this.inspect>=0,plated=this.inspect===4;
  const fit=zoom?Math.max(1,1/aspect):Math.max(1,1.245/aspect);
  const h=Math.min(this.foodHeight,1.4);
  const elev=zoom?(plated?.195:.592):.938;
  const dist=(zoom?plated?1.82+Math.max(0,h-.58)*.92:1.607:4.615)*fit;
  const targetY=plated?h*.493+.055:zoom?.123+(this.flipFocus||0):0;
  const rot=zoom?this.angle:0;
  this._camera.set(x+dist*Math.cos(elev)*Math.sin(rot),targetY+Math.sin(elev)*dist,z+dist*Math.cos(elev)*Math.cos(rot));
  this._at.set(x,targetY,z);
  const blend=this.camReady?1-Math.exp(-dt*12.8):1;
  this.target.lerp(this._at,blend);
  camera.position.lerp(this._camera,blend);
  camera.aspect=aspect;camera.lookAt(this.target);camera.updateProjectionMatrix();camera.updateMatrixWorld();
  this.camReady=true;
 }
 hit(nx,ny){
  this.ray.setFromCamera({x:nx,y:ny},this.camera);
  const pt=this.ray.ray.intersectPlane(this.plane,this.show);
  if(!pt||Math.abs(pt.x)>1.59||pt.z< -1.31||pt.z>1.3)return -1;
  return (pt.z>.112?3:0)+(pt.x<-.494?0:pt.x>.494?2:1);
 }
 spot(i,yAdd=0){
  const vec=new T.Vector3(...pads[i]);
  vec.y+=yAdd;vec.project(this.camera);
  return [(vec.x*.5+.5)*100,(.5-vec.y*.5)*100];
 }
 reset(){
  for(const m of this.patties.values())m.free();
  for(const m of this.layers.values())detach(m);
  this.oil.forEach(o=>o.reset());
  this.patties.clear();this.layers.clear();this.grip=null;
  this.inspect=-1;this.angle=0;this.camReady=false;
 }
 step(k,dt,aspect,selected=0,motion=true){
  const now=this.clock+=dt,scene=this.scene;
  this.line.coals.update(now,k);
  [k.heat,k.coal].forEach((n,i)=>{this.line.dials[i].rotation.y=2-.8*n});
  this.slotMarks.forEach((o,i)=>{o.visible=i===selected&&this.inspect===-1});
  const used=new Set(),live=new Set();this.flipFocus=0;
  const layer=(name,item,x,y,z,size=1)=>{
   const key=name+item.type+(item.serial||'')+(item.bun||'')+(item.amount||'')+clamp(Math.round((item.brown??item.crust??0)*11),0,26);
   let o=this.layers.get(key);
   if(!o){
    o=name.startsWith('plated')?plateSide(item):ingredient(item);
    this.layers.set(key,o);scene.add(o);o.userData.at=now;
   }
   o.position.set(x,y+(name.startsWith('stack')?.192*Math.max(0,1-(now-o.userData.at)*4)**2:0),z);
   if(o.children[0]?.name.startsWith('Cheese_'))soften(o.children[0],item.melt,.258,.102);
   o.scale.setScalar(size);used.add(key);return o;
  };
  this.probe.visible=false;this.tools.visible=false;
  const burger=(p,x,y,z,i)=>{
   let o=this.patties.get(p.serial);
   if(!o){
    o=burgerMeat(scene,p.serial);
    o.flips=p.flips;o.press=p.pressed;o.flipAt=-5;o.pressAt=-5;o.start=now;
    this.patties.set(p.serial,o);
   }
   live.add(p.serial);
   if(o.flips!==p.flips){o.flips=p.flips;o.flipAt=now}
   if(o.press!==p.pressed){o.press=p.pressed;o.pressAt=now}
   const toss=clamp((now-o.flipAt)*2.73,0,1),smash=clamp((now-o.pressAt)*2.5,0,1);
   if(i===this.inspect&&toss<1)this.flipFocus=(p.cheese?.197:.108)*Math.sin(Math.min(1,toss*1.32)*pi);
   o.update(p,toss,Math.sin(smash*pi));
   if(toss<1||smash<1) {
    const motion=Math.sin((toss<1?toss:smash)*pi);
    this.tools.visible=true;
    this.tools.position.set(x+.261*(1-motion),y+(toss<1?.136*motion:o.height+.192*(1-motion)),z+.31*(1-motion));
    this.tools.rotation.set(toss<1?-.3*motion:0,.42,toss<1?motion*1.173:0);
   }
   const drop=.151*Math.max(0,1-(now-o.start)*4)**2;
   const dest=this.show.set(x,y+drop,z);
   if(o.i===undefined)o.root.position.copy(dest);
   else o.root.position.lerp(dest,1-Math.exp(-dt*17));
   o.i=i;
   if(k.probe?.serial===p.serial){
    this.probe.visible=true;this.probe.position.set(x+.258,y+o.height*.5+.126,z+.078);
   }
   return o.height;
  };
  for(let i=0;i<3;i++){
   const p=k.pans[i];this.lids[i].visible=!!p?.lid;
   this.stains[i].visible=!!p;
   if(p)burger(p,...pads[i],i);
   const cue=this.oil[i].update(now,p,k.plates[i],p&&this.patties.get(p.serial),dt,motion);
   this.steam[i](now,p,cue);
  }
  const grip=this.grip;
  if(grip&&k.pans[grip.i]?.serial===grip.serial&&this.inspect===-1){
   const [x,y,z]=pads[grip.i];
   this.tools.visible=true;
   this.tools.position.set(x+grip.dx*.126,y+.02-Math.min(0,grip.dy)*.087,z+grip.dy*.11);
   this.tools.rotation.set(-.13,-grip.dx*.44,.19*grip.dx);
   if(grip.to>=0&&grip.to<3&&!k.pans[grip.to])this.slotMarks[grip.to].visible=true;
  }
  this.steam[5](now,k.fryer?.down?k.fryer:null);
  if(k.toast)layer('toast',k.toast,...pads[3],1.161);
  this.line.pot(k,now,dt);
  let h=.032;
  this.board.visible=!!k.stack.length;
  for(const item of k.stack){
   const bias=roll(item.serial*59+3);
   const x=bias*.019-.009;
   if(item.type==='meat')h+=burger(item,x,h,.67,4);
   else {
    const o=layer('stack'+item.serial+'-',item,x,h,.67);
    o.rotation.y=(bias-.5)*.67;h+=o.userData.height;
   }
  }
  this.foodHeight=h;
  k.sides.forEach((s,i)=>layer('plated'+i,s,-.657+i*.363,-.046,1.324,.652));
  for(const [id,p] of this.patties)if(!live.has(id)){p.free();this.patties.delete(id)}
  for(const [key,o] of this.layers)if(!used.has(key)){detach(o);this.layers.delete(key)}
  this.showCam(aspect,dt);
 }
}
