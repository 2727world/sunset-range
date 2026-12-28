import * as T from 'three';
import {box,node,mesh,mat,disc,oval,rim,cable} from './food.js';
import {batchStatic,blob,tex,glow} from './assets.js';
import {roll} from '../core/catalog.js';
import {mound,beddingModel} from './bedding.js';
import {pipework} from './well.js';
import {fixtures,barnSpace,litter,barnReport} from '../core/barn.js';

const pi=Math.PI;
const red=0x9c3926,paint=0x285959,cream=0xffdfa5,oak=0x855130;
const steel=mat(0xa2adb0,.38,.57),tin=mat(0x50636a,.5,.42),brass=mat(0xc18a4e,.33,.55);
const blade=[0xb68e44,0xa87133,0xdfbf6a,0xc09c55];
const rough=(name,color)=>new T.MeshStandardMaterial({map:tex(name),color,roughness:.87});
const random=(seed,n)=>(roll(seed)-.5)*n;
function span(parent,a,b,r,m,n=10){
 const v=new T.Vector3(...a),w=new T.Vector3(...b),delta=w.clone().sub(v);
 const o=disc(parent,...v.lerp(w,.5),r,delta.length(),m,n);
 o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
 return o;
}
export function straw(parent,n,w,h,d,seed=67,old=false){
 const g=node(parent),colors=old?[0x5c321b,0x684021,0x89582c,0xa37330]:blade;
 for(let i=0;i<n;i++){
  const j=seed+i*19.82,x=random(j,w),z=random(j+2,d);
  if(x*x/(w*w)+z*z/(d*d)>.27)continue;
  const stalk=box(g,x,.019+roll(j+1)*h,z,.099+roll(j+5)*.22,.007,.014,colors[i%4]);
  stalk.rotation.set(random(j+7,.43),j*1.63,random(j+6,h>.05?.76:.06));
  stalk.castShadow=false;
 }
 batchStatic(g,{all:true});return g;
}
function bale(parent,x,y,z,size,grain){
 const g=node(parent,x,y,z);
 g.scale.setScalar(size);
 box(g,0,.315,0,1.31,.61,.84,grain,.052);
 for(let i=0;i<245;i++){
  const z=.416+random(i+4,.039);
  box(g,random(i*31+55,1.14),.03+roll(i*95)*.569,z,.09+roll(i+3)*.19,.014,.019,blade[i%4]).rotation.z=random(i+83,.47);
 }
 for(const x of [-.386,.386]){
  for(const z of [-.428,.428])box(g,x,.32,z,.037,.59,.018,0x6e4c2d);
  box(g,x,.624,0,.037,.018,.85,0x725032);
 }
 straw(g,96,1.27,.052,.78).position.y=.591;return g;
}
function lamp(g,x,y,z){
 disc(g,x,y+.66,z,.021,1.32,tin);
 disc(g,x,y+.092,z,.126,.23,mat(red,.4,.21));
 mesh(g,new T.CylinderGeometry(.106,.39,.165,28,1,true),mat(paint,.34,.22),x,y-.089,z);
 rim(g,x,y-.17,z,.39,.022,brass);
 const light=oval(g,x,y-.158,z,.24,.102,.24,new T.MeshBasicMaterial({color:0xffedb9}));
 light.castShadow=false;
 glow(g,x,y-.233,z,1.26,1.3,0xffbf62,.39);
}
function windowFrame(g,x,y,width,height,wood){
 const z=-4.662;
 for(let i=-1;i<=1;i++){
  box(g,x+i*.5*width,y,z,.11,height+.23,.14,wood);
  box(g,x,y+i*.5*height,z,width+.24,.094,.156,wood);
 }
 box(g,x,y-height*.5,z+.07,width+.32,.13,.34,cream);
}
function rearWall(g,wood,boards){
 for(let k=-3;k<=3;k++){
  const x=k*2.51;
  box(g,x,.91,-4.75,2.51,1.83,.153,boards);
  box(g,x,4.58,-4.75,2.51,1.58,.153,boards);
  box(g,x,3.77,-4.75,2.51,.16,.17,wood);
  for(const q of [-1,1])box(g,x+q*1.092,2.8,-4.74,.38,2,.185,red);
  windowFrame(g,x,2.74,1.83,1.77,wood);
  box(g,x-1.255,2.55,-4.52,.225,5.13,.254,wood);
  for(const t of [1.42,3.73]){
   box(g,x-1.255,t,-4.515,.246,.165,.272,tin);
   disc(g,x-1.255,t,-4.373,.036,.046,brass,6).rotation.x=pi/2;
  }
 }
 for(const y of [.15,1.61,4.47])box(g,0,y,-4.58,17.66,.184,.27,wood);
 for(let i=0;i<5;i++){
  const x=(i-2)*4.3;
  box(g,x,4.49,-2.84,.158,.23,3.54,wood);
  box(g,x+.58,4.05,-4.36,.145,1.563,.16,wood).rotation.z=-.763;
 }
 for(const x of [-5.16,0,5.16])lamp(g,x,3.45,-2.87);
 for(const x of [-1,1]){
  const wall=node(g,x*8.36,0,0);
  wall.rotation.y=-x*pi/2;
  for(const z of [-3.2,0,3.2]){
   box(wall,z,.85,0,3.2,1.72,.16,boards);
   box(wall,z,3.93,0,3.2,1.53,.16,boards);
   box(wall,z+1.55,2.38,.086,.21,4.84,.241,wood);
   for(const y of [1.62,2.48,3.19])box(wall,z,y,.086,3.2,.124,.181,wood);
  }
 }
}
function outdoors(g){
 const hill=new T.MeshBasicMaterial({color:0x94b374}),ridge=new T.MeshBasicMaterial({color:0x95b7bf});
 for(let i=0;i<22;i++){
  oval(g,-38+i*3.55,-1.64,-26,8.6,5.8+roll(7*i)*5,5.6,ridge,9);
  oval(g,-38+i*3.47,-2.16,-14,7.32,3.63+roll(i+7)*3.35,5.8,hill,10);
 }
 for(let i=0;i<43;i++){
  const x=random(i*21.05,42),z=-10.1-roll(i+33)*3.6,y=2.12+roll(i+43)*4.76;
  disc(g,x,y/2,z,.11,y,oak,7);
  for(let j=0;j<3;j++)mesh(g,new T.ConeGeometry(1.145-.24*j,y*.55,8),[0x447352,0x719052,0x517e57][i%3],x,y*(.56+.175*j),z);
 }
}
function pens(g,wood,grain){
 for(const d of [-1,1]){
  box(g,d*6.53,.012,.1,3.74,.074,9.3,grain);
  for(let i=0;i<5;i++){
   const z=-4.54+i*2.38;
   box(g,d*4.94,.771,z,.192,1.54,.211,wood);
   box(g,d*4.94,1.49,z,.209,.105,.22,tin);
   for(const y of [.41,.91,1.35])box(g,d*6.56,y,z,3.1,.101,.1,wood);
   if(i===4)continue;
   // Stanchions leave a full head opening. A continuous mid-height
   // crossbar used to cut through the cheek as a cow lifted her muzzle.
   const center=z+1.19;
   for(const y of [.32,2.127])span(g,[d*4.95,y,z],[d*4.95,y,z+2.38],.055,tin);
   for(const q of [-1,1]){
    const edge=center+q*1.083;
    span(g,[d*4.95,.32,center+q*.888],[d*4.95,2.128,edge],.044,steel);
    span(g,[d*4.95,1.33,edge],[d*4.95,2.128,edge],.069,wood);
    disc(g,d*4.95,2.128,edge,.076,.129,tin,16);
   }
   box(g,d*4.88,.18,center,.47,.33,2.1,wood,.025);
   straw(g,135,.42,.041,1.21,18+i).position.set(d*4.88,.332,center-.359);
   const bowl=node(g,d*4.925,.38,center+.456);
   disc(bowl,0,0,0,.27,.124,paint,22);
   rim(bowl,0,.067,0,.269,.016,steel,28);
   disc(bowl,0,.058,0,.251,.014,mat(0x5fbbbf,.174,.26),26);
   span(g,[d*4.71,.191,z],[d*4.71,.191,z+2.38],.027,steel);
   disc(g,d*4.71,.25,center+.456,.038,.168,brass,12);
  }
 }
}
function compost(g,wood,grain){
 const {tipCart:{x,z},takeStraw:{x:s}}=fixtures;
 box(g,x,.199,z-.212,1.99,.392,1.094,0x3f3224);
 for(const d of [-1,1]){
  box(g,x+d*.963,.53,z-.13,.139,1.1,1.33,wood);
  box(g,x+d*.85,.365,z+.54,.167,.74,.15,wood);
  box(g,x+d*.85,.666,z+.535,.175,.081,.168,tin);
 }
 for(let j=0;j<3;j++){
  if(j<2)box(g,x,.117+j*.186,z+.48,1.99,.173,.082,paint);
  if(j===1)box(g,x,.401,z+.48,2.01,.048,.105,tin,.012);
  box(g,x,.22+j*.336,z-.689,1.99,.309,.082,wood);
 }
 mound(node(g,x,.39,z-.197),.828,.484,.183,19,true,518,true);
 // The loose sheaf sits on a small rack at the front of the bales.
 box(g,s+.08,1.106,z+.41,.973,.064,.538,wood,.013);
 for(const side of [-1,1]){
  const q=s+.08+.417*side;
  box(g,q,.542,z+.311,.071,1.096,.08,wood);
  span(g,[q,.76,z+.327],[q,1.088,z+.634],.021,tin);
  disc(g,q,.773,z+.36,.026,.042,brass,6).rotation.x=pi/2;
 }
 for(const d of [-1,1]){
  bale(g,s+.55*d,0,z-.13,.782,grain);
  bale(g,s+.55*d,.498,z-.13,.79,grain);
 }
 bale(g,s+.08,1.003,z-.156,.85,grain).rotation.y=-.078;
 for(const side of [-1,1]){
  const q=node(g,side*6.77,0,-3.68);
  for(let j=0;j<3;j++)bale(q,0,j*.68,0,1.09,grain);
  for(const y of [1.66,1.74,1.82])rim(g,side*5.04,y,-4.127,.3,.026,0xc48746).rotation.set(.289,0,0);
 }
}
function motes(scene){
 const xyz=[];
 for(let i=0;i<474;i++)xyz.push(random(i*7,11),.3+roll(i+41)*3.5,random(i,7));
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 const m=new T.ShaderMaterial({
  uniforms:{tick:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
   uniform float tick;varying float v;
   void main(){
    float t=tick*.72+position.x*8.+position.z*11.;
    vec3 p=position+.16*vec3(cos(t),sin(.61*t),cos(.82*t));
    v=.14*pow(.5+.5*cos(t*1.07),2.);
    vec4 view=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*view;gl_PointSize=clamp(13./max(.1,-view.z),1.,5.);
   }`,
  fragmentShader:`
   varying float v;
   void main(){
     gl_FragColor=vec4(1.,.86,.51,v*(1.-smoothstep(.12,.5,length(gl_PointCoord-.5))));
   }`
 });
 const cloud=new T.Points(geo,m);scene.add(cloud);return m.uniforms.tick;
}
export function timberBarn(scene){
 const g=node(scene);
 const wood=rough('oak_wood_planks',0xffe4c6),grain=rough('grass_ground',0xffc959);
 const boards=rough('weathered_brown_planks',0xe27350),floor=rough('dirty_concrete',0xd8b890);
 const geo=new T.PlaneGeometry(17.22,10.5);
 const uv=geo.attributes.uv;
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*4.25,uv.getY(i)*2.6);
 mesh(g,geo,floor,0,0,.2).rotation.x=-pi/2;
 // A portrait or pulled-back camera can look down across the threshold.
 const verge=rough('grass_ground',0xcbb378),drive=rough('gravel_road',0xc9ad8c);
 const land=new T.PlaneGeometry(48,42);
 const lu=land.attributes.uv;
 for(let i=0;i<lu.count;i++)lu.setXY(i,lu.getX(i)*8,lu.getY(i)*8);
 mesh(g,land,verge,0,-.078,6).rotation.x=-pi/2;
 for(let k=0;k<4;k++)box(g,0,-.061,8.37+k*6,5.94,.098,6,drive);
 box(g,0,0,5.18,17.2,.104,.39,wood);
 for(const q of [-1,1]){
  box(g,q*5.866,.175,5.01,5.36,.42,.23,boards);
  for(let k=0;k<5;k++){
   const z=5.3+k*2.57;
   box(g,3.244*q,.339,z,.178,.858,.18,wood);
   box(g,3.244*q,.547,z+1.27,.086,.151,2.59,wood);
  }
 }
 for(const d of [-1,1]){
  const x=4.499*d;
  box(g,x,.012,.15,.136,.022,10.12,tin);
  for(let j=0;j<99;j++)box(g,x,.023,-4.72+j*.1,.126,.006,.034,0x2e2520);
  straw(g,416,1,.016,10.54,71*d).position.x=d*4.18;
 }
 straw(g,634,10.9,.012,9.82,34);
 rearWall(g,wood,boards);pens(g,wood,grain);compost(g,wood,grain);
 const pipes=pipework(g,scene);
 // Sky and mountains outside the openings must not shadow the interior.
 batchStatic(g,{all:true});
 const far=node(scene);outdoors(far);batchStatic(far,{all:true});
 far.traverse(v=>{v.castShadow=false});
 return {...pipes,dust:motes(scene)};
}
// A single wheel rotates about a steel axle. The bin tilts on that same
// axle, with two rear props landing together when the barrow is parked.
export function barrow(scene){
 const cart=cartFrame(scene,rough('wood_table',0xe9a25f));
 blob(cart.root,0,.027,-.411,1.36,2.071,.63);
 blob(cart.root,0,.021,0,.52,.893,.8);
 return cart;
}
export function cartFrame(scene,wood=oak){
 const root=node(scene),wheel=node(root,0,.252,0),bin=node(root,0,.252,0);
 const tyre=mat(0x282321,.78),paint=mat(0x9e3524,.339,.286);
 const band=rim(wheel,0,0,0,.191,.057,tyre,40);band.rotation.set(0,pi/2,0);
 for(let j=0;j<27;j++){
  const cleat=node(wheel);cleat.rotation.x=j*pi*2/27;
  for(const d of [-1,1])
   box(cleat,d*.026,.242,0,.051,.016,.021,tyre).rotation.y=d*.427;
 }
 disc(wheel,0,0,0,.166,.093,tin,32).rotation.z=pi/2;
 for(const d of [-1,1]){
  const trim=rim(wheel,d*.051,0,0,.147,.014,steel,32);
  trim.rotation.set(0,pi/2,0);
  disc(wheel,d*.047,0,0,.13,.019,paint,32).rotation.z=pi/2;
  disc(wheel,d*.061,0,0,.053,.094,steel).rotation.z=pi/2;
  for(let j=0;j<6;j++){
   const a=j*pi/3;
   disc(wheel,d*.059,.089*Math.cos(a),.089*Math.sin(a),.012,.016,brass,6).rotation.z=pi/2;
  }
 }
 disc(bin,0,0,0,.03,.393,tin).rotation.z=pi/2;
 for(const d of [-1,1]){
  disc(bin,d*.207,0,0,.043,.031,brass,6).rotation.z=pi/2;
  const arm=d*.279;
  span(bin,[d*.141,0,0],[arm,.111,-.886],.035,wood);
  span(bin,[arm,.11,-.889],[arm,.446,-1.224],.032,wood);
  span(bin,[arm,.446,-1.224],[arm,.446,-1.405],.032,wood,16);
  for(const z of [-1.225,-1.401])span(bin,[arm,.446,z],[arm,.446,z-.018],.036,brass,16);
  span(bin,[arm,.105,-.86],[arm,-.226,-.711],.026,tin);
  span(bin,[arm,-.226,-.711],[arm,-.226,-.95],.026,tin);
  span(bin,[arm,-.226,-.711],[arm,.157,-.55],.019,tin);
  span(bin,[arm,.122,-.545],[arm,.248,-.545],.031,tin);
  span(bin,[d*.161,.015,-.089],[arm,.343,-.146],.032,tin);
 }
 // Flared pressed-steel tray, rolled lip, side seams and carriage bolts.
 box(bin,0,.265,-.408,.593,.062,.892,paint,.016);
 for(const d of [-1,1]){
  box(bin,d*.333,.467,-.412,.035,.416,1.032,paint,.012).rotation.z=-d*.215;
  span(bin,[d*.385,.669,-.942],[d*.385,.669,.136],.021,steel,16);
  for(const z of [-.81,-.198]){
   const brace=node(bin,d*.352,.453,z);
   brace.rotation.z=-d*.215;
   box(brace,0,0,0,.018,.338,.036,paint,.007);
   for(const y of [-.109,.127])disc(brace,d*.012,y,0,.016,.014,brass,8).rotation.z=pi/2;
  }
 }
 for(const d of [-1,1]){
  const z=-.404+.473*d;
  box(bin,0,.467,z,.671,.418,.038,paint,.012).rotation.x=.267*d;
  span(bin,[-.383,.669,z+.056*d],[.383,.669,z+.056*d],.022,steel,16);
 }
 batchStatic(wheel,{all:true});batchStatic(bin,{all:true});
 const load=node(bin,0,.302,-.388);
 mound(load,.282,.426,.471,19,true,402,true);
 const drop=node(root);
 const bits=Array.from({length:33},(_,j)=>{
  const q=oval(drop,0,0,0,.066+.04*roll(j),.069,.101,j%2?0x734824:0x593922,7);
  q.rotation.set(j*.16,j,.7*j);q.userData.rest=q.scale.clone();return q;
 });
 function spill(t,angle){
  drop.visible=t>.44&&t<.994;
  if(!drop.visible)return;
  for(const [i,o] of bits.entries()){
   const u=(t-.44-.179*roll(i+31))/.36;
   o.visible=u>=0&&u<1;
   if(!o.visible)continue;
   const y=.252+.717*Math.cos(angle)-.113*Math.sin(angle);
   const z=.113*Math.cos(angle)+.717*Math.sin(angle);
   o.position.set(random(i+76,.483),y+(.511-y)*u+.163*Math.sin(pi*u),z+u*(.291+.391*roll(i+32)));
   o.rotation.x=u*6.71+i;o.scale.copy(o.userData.rest).multiplyScalar(Math.min(1,u*6,(1-u)*4));
  }
 }
 return {root,bin,wheel,load,spill};
}
export function fork(scene){
 const root=node(scene);
 disc(root,0,.755,0,.025,1.45,oak);
 disc(root,0,.18,0,.041,.255,steel);
 for(let j=0;j<7;j++){
  const x=(j-3)*.076;
  cable(root,[[x,.161,0],[x,.077,.014],[x,.013,.16],[x,.019,.328]],.012,steel,8,5);
 }
 span(root,[-.225,.135,0],[.225,.135,0],.018,steel);
 cable(root,[[-.11,1.632,0],[-.083,1.55,0],[0,1.442,0],[.083,1.55,0],[.11,1.632,0]],.018,tin);
 span(root,[-.11,1.632,0],[.11,1.632,0],.035,oak);
 batchStatic(root,{all:true});return root;
}

// Seen through the open barn door from the field. Reuse the same station
// models, water gauges, feed bowls and seeded litter as the work scene.
export function yardBarn(scene){
 const room=node(scene),g=node(room);
 const wood=rough('oak_wood_planks',0xffe4c6),grain=rough('grass_ground',0xffc959);
 const panes=new T.MeshStandardMaterial({color:0xc7e2e4,emissive:0xffe9b5,emissiveIntensity:.33});
 for(let k=-3;k<=3;k++){
  const x=k*2.51;
  box(g,x,2.744,-4.737,1.849,1.824,.053,panes);
  windowFrame(g,x,2.74,1.83,1.77,wood);
  box(g,x-1.255,2.11,-4.728,.171,4.152,.164,wood);
 }
 box(g,0,4.726,-2.87,14.306,.158,.186,wood);
 for(const x of [-5.16,0,5.16])lamp(g,x,3.45,-2.87);
 for(const y of [.19,1.601,3.825])box(g,0,y,-4.787,17.04,.151,.18,wood);
 for(const x of [-3.096,3.096]){
  box(g,x,.013,.413,.159,.026,8.71,tin);
  for(let i=0;i<53;i++)box(g,x,.03,4.67-i*.157,.138,.009,.05,0x282121);
 }
 pens(g,wood,grain);compost(g,wood,grain);
 const pipe=pipework(g,room);
 straw(g,298,8.78,.008,8.415,34);
 batchStatic(g,{all:true});
 const beds=Array.from({length:6},(_,i)=>beddingModel(room,i,true));
 room.position.set(barnSpace.x,.132,barnSpace.z);
 room.scale.set(barnSpace.sx,1,barnSpace.sz);
 let last='';
 return (s,t,cam)=>{
  room.visible=Math.abs(cam.x+22)<12&&cam.z>-16.4&&cam.z<8.57;
  if(!room.visible)return;
  const r=barnReport(s),status=[s.seed,s.day,s.today.bedding?.cleared,s.today.bedding?.laid,r.n].join('/');
  pipe.step(s,r,null,0,t,0,true);
  panes.emissiveIntensity=s.minute>1170?.043:s.weather==='rain'?.277:.64;
  if(last===status)return;
  last=status;
  const slots=litter(s);
  beds.forEach((b,i)=>{
   const p=slots[i];b.root.visible=!!p;if(!p)return;
   b.root.position.set(p.x,0,p.z);b.root.rotation.y=i*1.23;
   b.dirty.visible=p.op==='fork';b.fresh.visible=p.op==='done';
   b.soil.material.opacity=b.dirty.visible?.6:b.fresh.visible?.35:.13;
  });
 };
}
