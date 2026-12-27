import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {node,box,mat,oval,disc,rim,lathe,mesh,cable,burgerMeat,tinyTexture} from './food.js';
import {canvasMap,tex,batchStatic,blob} from './assets.js';
import {roll,clamp,styles} from '../core/catalog.js';
import {mold} from '../core/prep.js';
import {commonGLSL} from './valley.js';

const tau=2*Math.PI;
const steel=mat(0xc3cac9,.26,.79),chrome=mat(0xe5e1d8,.17,.9),iron=mat(0x212621,.45,.51);
const cherry=mat(0xa22a1d,.26,.36),ivory=mat(0xe8dcc4,.36,.18),forest=mat(0x16483f,.32,.25);
const dark=mat(0x261912,.64);
const face=(p,x,y,z,r,h,m)=>{const o=disc(p,x,y,z,r,h,m);o.rotation.x=Math.PI/2;return o};
const band=(p,x,y,z,r,t,m)=>{const o=rim(p,x,y,z,r,t,m);o.rotation.x=0;return o};
function label(p,x,y,z,w,h,txt,fg,bg){
 const map=canvasMap(512,128,c=>{
  c.fillStyle=bg;c.fillRect(0,0,512,128);c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';
  c.font='bold 78px Georgia,serif';c.fillText(txt,256,64,476);
  c.fillRect(16,9,480,3);c.fillRect(16,115,480,3);
 });
 return mesh(p,new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map,roughness:.49}),x,y,z);
}
function benchRoom(parent){
 const p=node(parent);
 const top=new T.MeshStandardMaterial({map:tex('wood_table'),normalMap:tex('wood_table_n'),normalScale:new T.Vector2(.34,.34),color:0xcf9c71,roughness:.43});
 const tile=mat(0xebdfc8,.32);
 for(let i=-2;i<=6;i++){
  const x=i*4.6;
  box(p,x,-.18,.25,4.61,.36,6,top,.025);
  box(p,x,-1.53,.04,4.61,2.41,6.1,forest);
  box(p,x,1.2,-2.705,4.61,6,.15,0x947e6c);
  for(let j=0;j<9;j++)for(let col=0;col<5;col++){
   box(p,x+(col-2)*.92+(j%2)*.46,.23+j*.46,-2.598,.91,.45,.062,j===2?forest:tile,.022);
  }
  box(p,x,.09,-2.45,4.61,.18,.27,steel,.016);
  box(p,x,2.78,-2.27,4.61,.17,.74,dark,.019);
  box(p,x,2.685,-2.13,4.605,.038,.05,new T.MeshBasicMaterial({color:0xffe4ac}));
  label(p,x,1.151,-2.562,1.24,.31,'SUNSET  ★  RANGE','#ffe3aa','#16483f');
  for(let j=0;j<3;j++){
   const jar=node(p,x+1.13+.317*j,0,-1.94);
   const h=.44+.32*roll(21*j);
   disc(jar,0,h*.5,0,.147,h,[ivory,iron,cherry][j]);
   disc(jar,0,h*.53,0,.148,.17,ivory);
   for(let k=0;k<2;k++)rim(jar,0,h*.53+(k-.5)*.13,0,.148,.008,forest);
   disc(jar,0,h+.04,0,.153,.09,steel);rim(jar,0,h+.088,0,.133,.009,chrome);
  }
 }
 batchStatic(p,{all:true});
}
function butcherBlock(p){
 const wood=new T.MeshStandardMaterial({map:tex('wood_table'),normalMap:tex('wood_table_n'),normalScale:new T.Vector2(.21,.21),color:0xecbb82,roughness:.52});
 const board=node(p);
 box(board,0,.10,0,3.69,.2,2.54,wood,.071);
 for(const x of [-1,1]){
  box(board,x*1.69,.2,0,.016,.003,2.252,0x73411e);
  box(board,0,.201,x*1.12,3.373,.002,.018,0x73411e);
  for(const z of [-1,1])disc(board,x*1.777,.201,z*1.193,.025,.006,0xaa8751);
 }
 label(board,-.94,.11,1.271,.81,.138,'S U N S E T','#472c12','#b98655');
 const knife=node(board,1.355,.232,.05);knife.rotation.y=-.158;
 const profile=new T.Shape();
 profile.moveTo(-.162,-.14);profile.lineTo(-.16,.79);profile.quadraticCurveTo(-.158,1.07,.185,1.34);profile.lineTo(.166,-.14);profile.closePath();
 const blade=mesh(knife,new T.ExtrudeGeometry(profile,{depth:.015,bevelThickness:.003,bevelSize:.004,bevelSegments:2}),steel);
 blade.rotation.x=-Math.PI/2;blade.position.z=.225;
 box(knife,.076,.01,.352,.199,.058,.082,chrome,.015);
 box(knife,.074,.011,.704,.177,.091,.703,dark,.04);
 box(knife,.074,.011,.705,.181,.016,.709,steel,.007);
 for(const z of [.487,.704,.93])disc(knife,.074,.059,z,.022,.009,chrome);
 return knife;
}
export function rawCut(fat,seed){
 const m=new T.MeshStandardMaterial({roughness:.46,bumpMap:tinyTexture('bun'),bumpScale:.004});
 m.onBeforeCompile=shader=>{
  shader.uniforms.uMarble={value:fat};shader.uniforms.uMark={value:seed};
  shader.vertexShader='varying vec3 slab;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nslab=position;');
  shader.fragmentShader=commonGLSL+`
   varying vec3 slab;
   uniform float uMarble,uMark;
  `+shader.fragmentShader.replace('#include <color_fragment>',`
   vec2 p=vec2(slab.x+slab.y*.36,slab.z+slab.y*.62)+uMark;
   float fibres=fb(p*vec2(55.,236.)+4.*fb(p*12.));
   float seams=fb(p*vec2(5.,12.)+1.36*fb(p*8.));
   float fine=noise2(p*195.);
   float stripe=abs(seams-.51)+fibres*.027;
   float seam=1.-smoothstep(.009+uMarble*.0006,.023+uMarble*.00062,stripe);
   float edge=smoothstep(.324,.359,slab.z+seams*.039+sin(slab.x*18.+uMark)*.013);
   float adipose=clamp(seam*.86+edge+.37*smoothstep(.6,.82,fibres)+step(75.,uMarble),0.,1.);
   vec3 red=mix(vec3(.172,.007,.014),vec3(.61,.048,.052),fibres+.47*seams-.27);
   vec3 pale=vec3(.895,.646,.473)*(.78+.31*fibres);
   diffuseColor.rgb=mix(red,pale,adipose)*(.78+.31*fine);
  `);
 };
 return m;
}
function board(p){
 const knife=butcherBlock(p);
 const pieces=[];pieces.knife=knife;
 for(let i=0;i<6;i++){
  const g=new RoundedBoxGeometry(.78,.277,.688,6,.119),v=g.attributes.position;
  for(let j=0;j<v.count;j++){
   const x=v.getX(j),y=v.getY(j),z=v.getZ(j);
   const lump=Math.sin(x*14+2*y+23*i)*.04+Math.sin(z*12+i*5)*.047;
   const radius=1-.28*Math.sin(2*i)*z;
   v.setXYZ(j,x*(1+lump+z*.48)*radius+z*.058,y*(1+lump*1.35-x*.29+.1*Math.sin(5*i)),z*(1+lump-1.35*x*x));
  }
  g.computeVertexNormals();
  const chunk=node(p,-1.195+(i%3)*.92,.204,-.466+Math.floor(i/3)*.928);
  const obj=mesh(chunk,g,rawCut([19,26,31,10,13,94][i],33.31+i*1.6),0,.15,0);
  obj.rotation.y=.38*(roll(24*i)-.5);
  blob(chunk,0,.001,0,1.075,.94,.49);
  pieces.push(chunk);
 }
 return pieces;
}
function patty(p,i,x,y,z){
 const m=burgerMeat(p,i);m.root.position.set(x,y,z);return m;
}
function refreshPatty(m,l,f){
 m.update({style:f.style,g:f.g,mm:f.mm,water:1,fat:l.fat,grind:l.grind,salt:0,pepper:0,brown:[0,0],skin:[4,4],face:0,oil:0,cheese:null,melt:0});
}
function platter(p,x,y,z,w,d){
 const pan=node(p,x,y,z);
 box(pan,0,.045,0,w,.09,d,steel,.042);
 for(const s of [-1,1]){
  box(pan,s*(w*.5-.029),.093,0,.052,.137,d-.02,chrome,.023);
  box(pan,0,.093,s*(d*.5-.029),w-.076,.137,.05,chrome,.022);
 }
 blob(pan,0,.001,0,w*1.29,d*1.24,.37);
 return pan;
}
function mill(p){
 const base=node(p,0,0,-.38);
 for(const side of [-1,1]){
  for(const z of [-.65,.21])disc(base,side*.65,.08,z,.137,.16,iron);
 }
 box(base,0,.198,-.217,1.76,.227,1.426,steel,.087);
 box(base,-.28,.75,-.246,1.14,1.216,1.17,cherry,.18);
 for(let i=0;i<7;i++)box(base,-.825,.47+.072*i,-.22,.087,.031,.67,iron,.014);
 box(base,.262,.616,-.218,.844,.728,.981,steel,.106);
 label(base,-.477,.693,.351,.576,.213,'RANGE','#fbdfad','#9c271d');
 for(const i of [0,1]){
  const x=-.634+.248*i;
  face(base,x,.471,.347,.097,.082,iron);face(base,x,.47,.394,.065,.044,i===1?cherry:0x3c9364);
 }
 const tube=node(base,.326,1.04,0);
 face(tube,0,0,.49,.354,1.32,steel);face(tube,0,0,1.083,.408,.235,iron);
 for(let i=0;i<5;i++)band(tube,0,0,.994+i*.042,.398,.018,chrome);
 face(tube,0,0,1.206,.352,.058,steel);
 band(tube,0,0,1.241,.32,.036,chrome);
 face(tube,0,0,1.248,.052,.028,iron);
 for(let j=1;j<4;j++)for(let i=0;i<j*7;i++){
  const x=.088*j*Math.cos(i*tau/(j*7)),y=.088*j*Math.sin(i*tau/(j*7));
  face(tube,x,y,1.239,.024,.01,0x25150f);
 }
 disc(tube,0,.436,.499,.237,.565,steel);
 const funnel=node(tube,0,.56,.499);
 lathe(funnel,[[0,.23],[.095,.29],[.316,.75],[.454,.759],[.475,.773],[.49,.738],[.35,.727],[.126,.273],[.013,.19]],steel);
 rim(funnel,0,.478,0,.762,.02,chrome);
 for(let i=0;i<9;i++){
  const o=box(funnel,Math.sin(i*5.2)*.386,.431+.025*Math.sin(i),Math.cos(i*5.2)*.371,.245,.199,.218,i%2?0x8c2721:0xa52e2b,.031);
  o.rotation.set(i,.2*i,.1*i);
 }
 const bowl=node(p,.314,0,1.151);
 lathe(bowl,[[0,.42],[.049,.48],[.09,.48],[.118,.533],[.22,.683],[.394,.762],[.408,.73],[.248,.662],[.139,.509],[.128,0]],steel);
 rim(bowl,0,.395,0,.746,.025,chrome);blob(bowl,0,.002,0,1.76,1.64,.62);
 const pink=[0x87221b,0xe58168,0xb93627,0x9f2822,0xcb5445].map(c=>mat(c,.41));
 const nest=node(bowl,0,.34,0);
 oval(nest,0,-.081,0,.57,.218,.56,0x86221b,26);
 for(let i=0;i<160;i++){
  const r=.572*Math.sqrt(roll(i+330)),a=i*1.618;
  const x=r*Math.cos(a),z=r*Math.sin(a),y=.246-r*r*.472;
  cable(nest,Array.from({length:6},(_,j)=>[x+.105*Math.cos(i+j),y+.032*Math.sin(i+j),z+.109*Math.sin(i+j)]),.017,pink[i%5],12,5);
 }
 batchStatic(nest,{all:true});
 batchStatic(base,{all:true});
 const feed=node(tube,0,0,1.244);
 for(let j=0;j<24;j++){
  const a=tau*(j<16?j/16:j/8),r=j<16?.212:.106;
  const x=r*Math.cos(a),y=r*Math.sin(a)-.06;
  cable(feed,[[x,y,0],[x,y,.083],[x,y-.08,.155],[x*.93,y-.26,.18],[x*1.08,y-.53,.237],[x*1.16,-.64,.34]],.017,pink[j%5],14,6);
 }
 batchStatic(feed,{all:true});
 return {feed,nest,bowl};
}
function scale(p){
 const machine=node(p,0,0,.098);
 for(const sign of [-1,1])for(const z of [-.715,.715])disc(machine,sign*1.04,.09,z,.139,.18,iron);
 box(machine,0,.324,0,2.64,.482,1.99,forest,.126);
 box(machine,0,.543,-.16,2.43,.103,1.352,iron,.039);
 platter(machine,0,.59,-.18,2.7,1.8);
 const display=node(machine,0,.47,.852);display.rotation.x=-.55;
 box(display,0,0,0,2.457,.462,.156,ivory,.041);
 box(display,-.333,0,.089,1.573,.365,.063,iron,.027);
 const screen=canvasMap(640,140,()=>{});
 mesh(display,new T.PlaneGeometry(1.454,.31),new T.MeshBasicMaterial({map:screen,toneMapped:false}),-.338,0,.126);
 for(let i=0;i<2;i++){
  face(display,.634+i*.324,0,.096,.135,.067,steel);
  face(display,.634+i*.324,0,.132,.108,.044,i?forest:cherry);
 }
 const ball=node(machine,0,.69,-.15);
 const flesh=[0xa22a24,0xb34736,0x872322,0xcf624f,0x9f3025,0xb92c23,0xcf8671,0xc04937].map(c=>mat(c,.47));
 oval(ball,0,.216,0,.511,.239,.436,flesh[0],36);
 for(let i=0;i<360;i++){
  const r=.548*Math.sqrt(roll(i*9+477)),a=i*2.41;
  const x=r*Math.cos(a),z=r*Math.sin(a),y=i%4===0?.077:.118+.373*Math.sqrt(Math.max(0,1-(r/.55)**2));
  const phi=4*i/13;
  const out=Array.from({length:8},(_,j)=>{
   const f=(j-3)*.045;
   return [x+f*Math.cos(phi)+.04*Math.sin(i+j*.9),Math.max(.048,y+.062*roll(17*i)+.047*Math.cos(i+j*1.128)-3*f*f),z+f*Math.sin(phi)+.041*Math.sin(i*2+j*.986)];
  });
  cable(ball,out,.017+.007*roll(i),flesh[i%8],12,5);
 }
 batchStatic(ball,{all:true});
 blob(machine,0,.684,-.15,1.63,1.351,.51);
 let prior=0;
 return (l,g,style)=>{
  if(prior!==g){
   const c=screen.image.getContext('2d');
   c.fillStyle='#101f17';c.fillRect(0,0,640,140);c.fillStyle='#c6faaf';c.font='bold 124px monospace';
   c.textAlign='right';c.fillText(g,486,109);c.font='bold 60px monospace';c.fillText('g',565,94);
   c.font='32px monospace';c.textAlign='left';c.fillText('NET',22,51);screen.needsUpdate=true;prior=g;
  }
  ball.scale.setScalar(.956*Math.cbrt(g/140));
 };
}
function press(p){
 butcherBlock(p);
 const pedestal=node(p,0,.2,-.15);
 disc(pedestal,0,.09,0,1.02,.18,iron);disc(pedestal,0,.2,0,.97,.09,steel);
 rim(pedestal,0,.239,0,.948,.041,chrome);
 disc(pedestal,0,.256,0,.856,.025,ivory);
 const pivot=node(pedestal,0,0,-.862);
 for(const x of [-.62,.62]){
  disc(pivot,x,.59,0,.064,1.015,chrome);disc(pivot,x,.19,0,.102,.22,iron);
  box(pivot,x,.146,.22,.185,.124,.48,steel,.034);
 }
 const piston=node(pedestal);
 for(const x of [-.62,.62]){
  box(piston,x,.07,-.687,.155,.116,.48,steel,.033);
  disc(piston,x,.089,-.861,.114,.207,iron);
  rim(piston,x,.191,-.861,.089,.019,chrome);
 }
disc(piston,0,.06,0,.886,.108,steel);rim(piston,0,.113,0,.874,.015,chrome);
 for(let j=0;j<4;j++)rim(piston,0,.119,0,.32+j*.128,.009,iron);
 for(const x of [-.412,.412]){
  disc(piston,x,.235,0,.06,.253,chrome);disc(piston,x,.14,0,.093,.065,iron);
 }
 box(piston,0,.411,0,1.153,.178,.208,0x642615,.066);
 const obj=patty(pedestal,2,0,.267,0);
 return (l,w,grip)=>{
  const f=mold(w.style,w.g,grip);
  refreshPatty(obj,l,f);
  const ball=styles[f.style].press;
  const width=ball?3.21+grip*.006:2.89;
  obj.root.scale.set(width,ball?2.7-grip*.009:3.22,width);
  piston.position.y=.29+(ball?.24:(.017+f.mm*.0065))*obj.root.scale.y+.58*Math.pow(1-grip/100,2);
 };
}
function wrapped(p){
 const pan=platter(p,0,0,0,3.61,2.483);
 const sheet=canvasMap(512,512,c=>{
  c.fillStyle='#ffedd2';c.fillRect(0,0,512,512);c.fillStyle='#99342732';
  for(let i=0;i<10;i+=2){c.fillRect(i*51,0,51,512);c.fillRect(0,i*51,512,51)}
 });
 box(pan,0,.101,0,3.448,.012,2.314,new T.MeshStandardMaterial({map:sheet,roughness:.88}));
 const stack=Array.from({length:12},(_,i)=>{
  const pile=node(pan);
  blob(pile,0,.002,0,1.17,1.11,.49);
  const obj=patty(pile,i+301,0,0,0);
  return {obj,pile};
 });
 return (l,w,f)=>{
  const n=Math.min(stack.length,w.n);
  const cols=Math.min(4,Math.ceil(Math.sqrt(n*1.4))),rows=Math.ceil(n/cols);
  const k=Math.min(3.2,5.7/cols,3.95/rows);
  stack.forEach(({obj,pile},i)=>{
   pile.visible=i<n;if(i>=n)return;
   pile.position.set((i%cols-(cols-1)/2)*k*.602,.108,(Math.floor(i/cols)-(rows-1)/2)*k*.592);
   pile.rotation.y=i*1.618;obj.root.scale.setScalar(k*(styles[f.style].press?1.46:1));refreshPatty(obj,l,f);
  });
 };
}

const positions=[[.66,3.61,3.55,.18],[2.11,2.18,4.59,.86],[.56,2.22,4.16,.531],[1.976,1.847,4.146,.722],[.686,4.28,3.202,.14]];
export class Butcher{
 constructor(env){
  const scene=this.scene=new T.Scene();scene.background=new T.Color(0x31271e);
  scene.environment=env.texture;scene.environmentIntensity=.55;
  this.camera=new T.PerspectiveCamera(38,1,.025,67);
  scene.add(new T.HemisphereLight(0xfff3db,0xe2aca4,.72));
  const light=this.light=new T.DirectionalLight(0xffe2c2,2.326);
  light.castShadow=true;light.shadow.mapSize.set(1024,1024);light.shadow.normalBias=.007;
  light.shadow.bias=-.00018;
  Object.assign(light.shadow.camera,{left:-3.2,right:3.2,top:3.2,bottom:-3.2,near:1,far:17});
  light.shadow.camera.updateProjectionMatrix();
  const edge=this.edge=new T.DirectionalLight(0xe4f0ff,1.418);
  scene.add(light,light.target,edge,edge.target);
  benchRoom(scene);
  this.stations=[board,mill,scale,press,wrapped].map((build,i)=>{
   const root=node(scene,i*4.6,0,0);
   return {root,parts:build(root)};
  });
  this.clock=0;this.cur=new T.Vector3();this.look=new T.Vector3();this.index=-1;
 }
 step(s,u,dt,motion,reset){
  const w=s.prep,i=[undefined,'cut','ground','weighed','formed'].indexOf(w?.step);
  const panel=document.querySelector('.prep-panel .sheet')?.getBoundingClientRect();
  const W=innerWidth,H=innerHeight;
  const width=panel&&panel.left>0?panel.left:W,height=panel&&panel.top>0?panel.top:H;
  const aspect=width/height;
  const cam=this.camera,center=i*4.6;
  cam.setViewOffset(width,height,0,0,W,H);
  const [x,y,z,h]=positions[i],d=Math.max(1,(i===1?.93:1.324)/aspect);
  const goal=new T.Vector3(center+x*d,h+(y-h)*d,z*d);
  const mix=reset||!motion?1:1-Math.exp(-dt*9.65);
  this.cur.lerp(goal,mix);this.look.lerp(new T.Vector3(center,h,0),mix);
  this.light.target.position.copy(this.look);this.light.position.copy(this.look).add(new T.Vector3(-3.66,5.49,2.51));
  this.edge.target.position.copy(this.look);this.edge.position.copy(this.look).add(new T.Vector3(2.86,4.25,-4.42));
  cam.position.copy(this.cur);cam.lookAt(this.look);
  if(this.index!==i){this.index=i;this.clock=0}
  this.clock+=dt;
  this.stations.forEach(({root},n)=>{root.visible=n===i||Math.abs(this.look.x-n*4.6)<4.45});
  const part=this.stations[i].parts;
  if(!i){
   const cut=u.slice||0;
   part.knife.position.set(1.355-2.684*cut,.232+Number(!!cut)*(.264+.26*Math.sin(cut*12.56)**2),.05);
   part.knife.rotation.z=cut?1.38:0;
   part.forEach((piece,j)=>{
    const ratio=u.recipe?.mix[j]||0;piece.visible=!!ratio&&!!s.cuts.length;
    const scale=clamp(Math.cbrt(ratio*u.grams/19000),.52,1.22);
    piece.scale.set(Math.min(1.026,scale),scale,Math.min(1.09,scale));
   });
  }else if(i===1){
   const run=u.drive||0;
   part.feed.visible=run>.08;part.nest.visible=run>.2;
   part.feed.scale.y=.74+Math.sin(run*12)*.064;
   part.nest.scale.setScalar(.38+.52*run);
   this.stations[2].parts(w.lot,140,'house');
  }else if(i===2){
   const p=this.stations[1].parts;
   p.feed.visible=true;p.nest.visible=true;
   if(motion&&!reset&&this.clock<1.55){
    const a=clamp((this.clock-.59)/.96,0,1);
    const b=a*a*(3-2*a);
    const v=positions[1];
    const mult=Math.max(1,.93/aspect);
    const h0=v[3];
    cam.position.set(center-4.6+v[0]*mult,h0+(v[1]-h0)*mult,v[2]*mult).lerp(this.cur,b);
    cam.lookAt(new T.Vector3(center-4.6,h0,0).lerp(this.look,b));
    this.stations[1].root.visible=true;
    p.feed.scale.y=.71+Math.min(1,this.clock*3)*.28+Math.sin(this.clock*19)*.06;
    p.nest.scale.setScalar(.55+.45*Math.min(1,this.clock*1.62));
   }
   part(w.lot,u.mass,u.shape);
  }else if(i===3)part(w.lot,w.weight,u.grip);
  else part(w.lot,w.weight,w.form);
 }
}
