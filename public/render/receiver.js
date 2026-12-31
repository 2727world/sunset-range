import * as T from 'three';
import {people} from '../core/catalog.js';
import {locals} from '../core/community.js';
import {stories,dial} from '../core/stories.js';
import {speakingPose,levelOf} from '../voice.js';
import {makeHuman,canvasMap,tex,blob,batchStatic} from './assets.js';
import {mat,mesh,node,box,disc,rim,cable,oval} from './food.js';

const pi=Math.PI;
const brass=mat(0xd4a260,.35,.63),ebony=mat(0x201917,.49,.12),ink=mat(0x181816,.43,.24);
const mint=mat(0x447765,.49,.12),cream=mat(0xf2dfad,.42,.18),cherry=mat(0xaf4025,.39,.23);
function circle(g,x,y,z,r,d,m,segs=36){
 const wheel=disc(g,x,y,z,r,d,m,segs);wheel.rotation.x=pi/2;return wheel;
}
function ring(g,x,y,z,r,d,m){
 const wheel=rim(g,x,y,z,r,d,m);wheel.rotation.x=0;return wheel;
}
function lit(color){return new T.MeshBasicMaterial({color,toneMapped:false})}
function type(g,x,y,z,width,height,paint){
 const map=canvasMap(768,Math.max(64,Math.round(768*height/width)),paint);
 const face=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.72,roughness:.7});
 return mesh(g,new T.PlaneGeometry(width,height),face,x,y,z);
}
function title(c,w,h,text,back,front){
 c.fillStyle=back;c.fillRect(0,0,w,h);
 c.font='bold '+(.73*h)+'px Georgia, sans-serif';c.textAlign='center';c.textBaseline='middle';
 c.fillStyle=front;c.fillText(text,w/2,h*.535,w*.95);
}

// Render a live talking model into a small second camera. The CRT below
// samples this texture; neither a video nor a browser webcam is involved.
function studio(stage){
 const scene=new T.Scene();
 scene.environment=stage.env.texture;scene.environmentIntensity=.3;
 const camera=new T.PerspectiveCamera(31,4/3,.06,6);
 camera.position.set(0,1.612,1.24);camera.lookAt(0,1.62,0);
 const feed=new T.WebGLRenderTarget(576,432,{samples:stage.prefs.quality==='high'?2:0,depthBuffer:true});
 const guest={},glow=new T.MeshStandardMaterial({color:0x154637,roughness:.8});
 const wall=node(scene,0,1.618,-.427);
 box(wall,0,0,-.033,2.5,1.73,.05,glow);
 for(let i=-21;i<=21;i++){
  const k=i%4===0;
  box(wall,i*.039,0,0,k?.014:.007,1.48,.016,k?0x472d21:0x382a22);
 }
 const badge=node(wall,.401,.077,.044);
 circle(badge,0,0,0,.151,.032,ink,48);
 ring(badge,0,0,.022,.13,.007,lit(0xfac075));
 type(badge,0,.008,.027,.16,.17,(c,w,h)=>title(c,w,h,'7','#151916','#ffcc82'));
 const oldGold=lit(0xffdc91);
 for(const x of [-.446,.53])box(wall,x,0,.031,.011,1.336,.024,oldGold);
 const mic=node(scene,-.248,1.392,.233);
 const steel=mat(0xab9675,.35,.52);
 disc(mic,0,-.137,0,.009,.147,steel);
 for(const x of [-1,1]){
  box(mic,x*.057,-.014,0,.006,.103,.012,steel,.002);
  disc(mic,x*.053,.016,0,.011,.021,ink).rotation.z=pi/2;
 }
 box(mic,0,-.067,0,.119,.006,.012,steel,.002);
 const grille=node(mic,0,.033,0);grille.rotation.x=-.26;
 box(grille,0,0,0,.089,.155,.065,steel,.024);
 for(let i=-5;i<=5;i++)box(grille,0,i*.011,.016,.091,.006,.036,ink,.0025);
 box(grille,0,0,.034,.012,.126,.004,steel,.002);
 mic.rotation.y=-.86;mic.rotation.z=-.29;
 scene.add(new T.HemisphereLight(0xfff6dc,0xf2d5cf,1.19));
 const key=new T.DirectionalLight(0xffe6c2,1.87),fill=new T.DirectionalLight(0xbbe2ff,.96);
 key.position.set(-2,2.88,3);fill.position.set(1.8,.2,3);scene.add(key,fill);
 const lamp=new T.PointLight(0xffbf7e,.53,1.04,1.6);lamp.position.set(.26,1.91,-.167);scene.add(lamp);
 batchStatic(wall,{all:true});batchStatic(mic,{all:true});
 function update(renderer,id,t,amount){
  let h=guest[id];
  if(!h){h=guest[id]=makeHuman(stage.world.assets.rancher,Object.keys(people).indexOf(id));scene.add(h.root)}
  for(const k in guest)guest[k].root.visible=id===k;
  const mod=Object.keys(people).indexOf(id);
  glow.color.setHex(locals[id].color);
  h.root.rotation.y=-.018+.04*Math.cos(t*.84+mod);
  h.update(t+.27*mod);
  h.rig.Face.rotation.y=.057*Math.sin(t*1.28+mod);
  h.rig.Face.rotation.x+=.033*Math.cos(t*1.32);
  speakingPose(h,id,t);
  // Nods settle between syllables. Hold shoulders still during pauses.
  h.rig.Face.rotation.z=.044*Math.sin(.91*t+mod)*(.33+amount);
  const prev=renderer.getRenderTarget();
  try{renderer.setRenderTarget(feed);renderer.render(scene,camera)}
  finally{renderer.setRenderTarget(prev)}
 }
 return {feed,update};
}
const screenVertex=/* glsl */`
 varying vec2 vUv;
 void main(){
  vUv=uv;
  vec3 p=position;
  vec2 st=uv*2.0-1.0;
  p.z+=.019*(1.0-st.x*st.x)*(1.0-st.y*st.y);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`;
const phosphor=/* glsl */`
 varying vec2 vUv;
 uniform sampler2D feed;
 uniform float t,live,tune;
 void main(){
  vec2 st=vUv*2.0-1.0;
  vec2 q=abs(st)-vec2(.866,.802);
  if(length(max(q,0.))>.178)discard;
  float d=dot(st,st);
  vec2 uv=.5+.479*st*(1.+.036*d);
  float stripe=sin(uv.y*1080.);
  float grain=fract(sin(dot(floor(uv*350.+vec2(0.,floor(t*18.))),vec2(84.243,27.51)))*7394.53);
  uv.x+=(grain-.5)*.029*tune;
  float offset=.0012*(.22+d);
  vec3 c=texture2D(feed,uv).rgb;
  c.r=texture2D(feed,uv+vec2(offset,0.)).r;
  c.b=texture2D(feed,uv-vec2(offset,0.)).b;
  c=mix(c,c.ggg,.064);
  c*=vec3(1.11,1.04,.97)*(.99+.045*stripe);
  c+=(grain-.5)*(.009+.27*tune);
  c=mix(vec3(.008,.023,.018),c,live);
  c*=1.-.196*d;
  c+=vec3(.032,.048,.039)*smoothstep(.44,1.71,st.y-st.x);
  gl_FragColor=vec4(max(c,vec3(0.)),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`;
function consoleBody(g){
 const wood=new T.MeshStandardMaterial({map:tex('wood_table'),color:0x8f5833,roughness:.49});
 for(const side of [-1,1]){
  box(g,side*.324,.028,0,.062,.056,.289,ebony,.008);
  box(g,side*.324,.035,0,.064,.006,.292,brass,.002);
 }
 box(g,0,.274,0,.845,.469,.371,wood,.032);
 box(g,0,.276,.18,.808,.432,.018,brass,.009);
 box(g,0,.276,.192,.792,.414,.013,ink,.006);
 box(g,-.135,.277,.2,.511,.402,.01,ebony,.005);
 box(g,-.135,.277,.202,.483,.37,.024,brass,.012);
 box(g,-.135,.277,.214,.468,.357,.022,ink,.011);
 const right=node(g,.254,.274,.203);
 box(right,0,0,0,.256,.393,.02,0x4b3826,.006);
 const rows=22;
 for(let i=0;i<rows;i++){
  const x=(i-10.5)*.0107;
  box(right,x,.153,.014,.0054,.064,.008,i%2?0xc49259:0x9b724e,.002);
 }
 box(right,0,.09,.016,.238,.061,.012,brass,.004);
 type(right,0,.09,.023,.231,.054,(c,w,h)=>{
  c.fillStyle='#112e26';c.fillRect(0,0,w,h);
  c.font='bold 47px monospace';c.textAlign='center';c.fillStyle='#e1efb7';
  for(let i=0;i<=40;i++){
   const x=w*(.05+.9*i/40);
   c.fillRect(x,h*.46,3,i%8?i%2?22:39:52);
   if(i%8===0)c.fillText(88+i/2,x,h*.37);
  }
 });
 for(const dir of [-1,1]){
  const k=node(right,.078*dir,.013,.024);
  circle(k,0,0,0,.043,.031,brass);
  for(let j=0;j<32;j++){
   const a=j*pi/16;
   box(k,.042*Math.cos(a),.042*Math.sin(a),0,.004,.003,.031,ebony).rotation.z=a;
  }
  circle(k,0,0,.017,.034,.008,ebony);
  ring(k,0,0,.019,.027,.0013,brass);
  box(k,.006,.017,.022,.003,.022,.002,cream).rotation.z=-.4;
 }
 box(right,0,-.082,.023,.233,.091,.022,ebony,.01);
 box(right,0,-.081,.033,.209,.076,.009,0x806645,.004);
 box(right,0,-.085,.038,.157,.051,.006,ink,.003);
 for(let i=0;i<6;i++){
  box(right,(i-2.5)*.0356,-.157,.022,.0319,.036,.028,i===0?cherry:i===5?mint:cream,.004);
  box(right,(i-2.5)*.0356,-.167,.038,.024,.003,.001,ebony);
 }
 for(const dir of [-1,1]){
  ring(right,.051*dir,-.085,.041,.018,.0027,cream);
  circle(right,.051*dir,-.085,.041,.009,.01,brass);
 }
 for(const x of [-.39,.39])for(const y of [.08,.469])circle(g,x,y,.2,.004,.004,brass,9);
 box(g,-.135,.066,.198,.153,.023,.017,brass,.004);
 type(g,-.135,.066,.208,.144,.021,(c,w,h)=>title(c,w,h,'S U N S E T    •    7','#b58f56','#291d16'));
 // Faux leather handle and brass end caps.
 for(const x of [-.163,.163]){
  box(g,x,.513,0,.056,.019,.051,brass,.006);
  circle(g,x,.522,.024,.006,.008,ebony,12);
 }
 cable(g,[[-.163,.519,0],[-.131,.552,0],[0,.56,0],[.131,.552,0],[.163,.519,0]],.011,ebony,28,8);
 batchStatic(g,{all:true});
}
function player(scene){
 const g=node(scene,-1.525,1.218,-1.281);
 g.rotation.y=pi-.059;
 const shell=node(g);
 consoleBody(shell);
 blob(g,0,.002,0,1.05,.646,.57);
 const screen=new T.ShaderMaterial({
  uniforms:{feed:{value:null},t:{value:0},live:{value:0},tune:{value:0}},
  vertexShader:screenVertex,fragmentShader:phosphor
 });
 const glass=mesh(g,new T.PlaneGeometry(.454,.343,40,32),screen,-.135,.277,.227);
 glass.castShadow=false;
 const needle=box(g,.234,.364,.229,.003,.047,.002,lit(0xff7536));
 const light=lit(0xff653b);
 oval(g,.254,.292,.226,.012,.006,.006,light);
 const spools=[];
 for(const side of [-1,1]){
  const wheel=node(g,.254+.051*side,.189,.247);
  for(let j=0;j<3;j++){
   const a=j*pi/3;
   box(wheel,0,0,0,.033,.0035,.0035,cream).rotation.z=a;
  }
  spools.push(wheel);
 }
 // Two brass dots per listener are filled as the two sides are unlocked.
 const lamps=dial.map((id,i)=>[0,1].map(cut=>{
  const bulb=lit(0x462f1b);
  oval(g,.197+.016*i,.211-cut*.043,.252,.0038,.0038,.0038,bulb,9);
  return {key:id+cut,bulb,cut};
 })).flat();
 const record=mat(0xf3c67a,.27,.58);
 const badge=node(g,.298,.522,.042);
 const star=new T.Shape();
 for(let j=0;j<10;j++){
  const a=(.5+.2*j)*pi,r=j%2?.016:.036;
  star[j?'lineTo':'moveTo'](r*Math.cos(a),r*Math.sin(a));
 }
 star.closePath();
 mesh(badge,new T.ExtrudeGeometry(star,{depth:.004,bevelThickness:.001,bevelSize:.001,bevelSegments:2}),record,0,.031,0);
 box(badge,0,-.008,0,.122,.019,.071,brass,.005);
 badge.visible=false;
 return {root:g,screen,spools,needle,lamps,light,badge};
}
export class Receiver{
 constructor(stage){
  this.scene=stage.world.scene;this.object=player(this.scene);
  this.clock=0;this.cam=new T.PerspectiveCamera(36,1,.032,360);
 }
 idle(s){
  const p=this.object;
  p.root.visible=true;p.screen.uniforms.live.value=0;p.light.color.setHex(0x5c2c16);
  p.badge.visible=!!s.showcase;
  if(this.lastTapes===s.tapes&&this.total===Object.keys(s.tapes||{}).length)return;
  this.lastTapes=s.tapes;this.total=Object.keys(s.tapes||{}).length;
  for(const {key,bulb,cut} of p.lamps)bulb.color.setHex(s.tapes?.[key]?cut?0x94f1c6:0xffab64:0x462f1b);
 }
 show(stage,s,u,dt,rect,line){
  const w=stage.world,cam=this.cam,o=this.object;
  if(!this.studio)this.studio=studio(stage);
  this.idle(s);
  const last=Object.keys(s.tapes||{}).sort((a,b)=>s.tapes[b].last-s.tapes[a].last)[0];
  const id=u.id||last?.slice(0,-1)||s.today.radio?.id||'sam';
  const moving=stage.prefs.motion;
  if(id!==this.active){this.tuned=this.clock;this.active=id}
  this.clock+=dt;
  const t=moving?this.clock:0;
  const strength=levelOf(line);
  this.studio.update(w.renderer,id,t,strength);
  const uniforms=o.screen.uniforms;
  uniforms.feed.value=this.studio.feed.texture;
  uniforms.t.value=t;uniforms.live.value=1;
  uniforms.tune.value=moving?Math.max(0,1-(this.clock-this.tuned)*5.1):0;
  o.needle.position.x=.254+.207*(stories[id].station-98)/20;
  o.light.color.setHex(line&&!line.done?0xff643e:0x9eeeb4);
  for(const wheel of o.spools)if(moving&&line&&!line.done)wheel.rotation.z-=dt*3.2;
  const cw=innerWidth,ch=innerHeight,d=1.288;
  const focus=o.root.position.clone().add(new T.Vector3(0,.278,-.111));
  const span=Math.max(.747*ch/rect.height,1.078*ch/rect.width);
  cam.position.copy(focus).add(new T.Vector3(.194+.031*Math.sin(t*.67),.194+.01*Math.cos(t*.56),-d));
  cam.lookAt(focus);
  cam.fov=Math.atan(span/(2*d))*360/pi;
  cam.setViewOffset(cw,ch,cw/2-rect.x-rect.width/2,ch/2-rect.y-rect.height/2,cw,ch);
  cam.updateMatrixWorld();
  const hidden=w.people.filter(a=>a?.root.visible);
  const old=w.lamp.position.clone(),power=w.lamp.intensity,env=w.scene.environmentIntensity,exposure=w.renderer.toneMappingExposure;
  try{
   hidden.forEach(a=>a.root.visible=false);
   w.lamp.position.set(-1.17,2.61,-2.433);w.lamp.intensity=3.5;
   w.scene.environmentIntensity=.39;w.renderer.toneMappingExposure=1.056;
   stage.film.render(w.scene,cam,{focus:d-.035,bloom:.044,off:stage.prefs.quality!=='high'});
  }finally{
   hidden.forEach(a=>a.root.visible=true);
   w.lamp.position.copy(old);w.lamp.intensity=power;w.scene.environmentIntensity=env;
   w.renderer.toneMappingExposure=exposure;
  }
 }
}
