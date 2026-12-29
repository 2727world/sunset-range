import * as T from 'three';
import {direction,trip,shoulder,roadY,roadZ,highwayStart,chainage,widthsAt,nearestLane,laneZ,sideRoads} from '../core/highway.js';
import {depots,branchSites} from '../core/freight.js';
import {clamp,roll} from '../core/catalog.js';
import {node,box,disc,oval,rim} from './food.js';
import {batchStatic,canvasMap,tex} from './assets.js';
import {commonGLSL} from './valley.js';
import {carpentry} from './carpentry.js';
import {cattleGrid} from '../core/crossing.js';
import {stockGate} from './crossing.js';
import {branchDepot} from './depot.js';

const pi=Math.PI;
const onBridge=x=>x>=480&&x<=552;
const dock=(x,r=16)=>depots.some(d=>Math.abs(x-d.x)<r);
const farmGap=x=>Math.abs(x-cattleGrid(x>0));
const gravel=()=>new T.MeshStandardMaterial({map:tex('asphalt_01'),roughness:.91});
function pavement(){
 const m=gravel();
 m.onBeforeCompile=shader=>{
  shader.uniforms.shingle={value:tex('gravel_road')};
  shader.vertexShader='attribute vec2 branches; varying vec2 vBranches;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vBranches=branches;`);
  shader.fragmentShader='uniform sampler2D shingle; varying vec2 vBranches;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   vec2 lane=vMapUv;
   float fork=lane.y<0.?vBranches.x:vBranches.y;
   float span=abs(fork),other=abs(lane.y-fork);
   float branch=step(other+.001,abs(lane.y));
   lane.y-=branch*fork;
   float side=abs(lane.y);
   if(side>9.)discard;
   vec3 aggregate=texture2D(map,lane/7.).rgb;
   vec3 shale=texture2D(shingle,lane/2.7).rgb;
   float dirt=smoothstep(3.9,4.23,side+(shale.r-.2)*.52);
   vec3 base=mix(aggregate*.86,shale*vec3(.95,.87,.7),dirt);
   float local=branch*smoothstep(.0,15.,span);
   vec3 gravelPath=shale*vec3(1.19,.99,.763);
   base=mix(base,gravelPath,local*.51);
   float track=abs(abs(side-1.86)-.765);
   base*=.78+.22*smoothstep(.0,.36,track);
   float fade=clamp(.84+shale.r*.82,0.,1.);
   float aa=clamp(fwidth(lane.y),.012,.09);
   float white=1.-smoothstep(.052,.052+aa,abs(side-3.63));
   float centre=1.-smoothstep(.053,.053+aa,abs(side-.123));
   float meeting=1.-smoothstep(5.21,9.08,other+branch*(abs(vMapUv.y)-other));
   float joint=smoothstep(.2,4.,span)*meeting;
   float dash=smoothstep(.38,.436,fract(lane.x*.187));
   base=mix(base,vec3(.92,.87,.67),white*fade*(1.-.96*joint));
   base=mix(base,vec3(.95,.53,.049),centre*fade*mix(1.,dash,max(joint,local)));
   diffuseColor.rgb*=base;
  `);
 };
 return m;
}
function terrainY(x,side){
 const z=roadZ(x)+side;
 const d=Math.abs(z-laneZ(nearestLane(x,z),x)),a=Math.abs(x),m=roadY(x);
 if(onBridge(x)&&d>=shoulder)return -2.4;
 if(d<=26&&farmGap(x)<9||d<=11||d<=23&&dock(x,16))return m;
 const n=Math.sin(x*.037+side*.041)*.57+Math.sin(x*.11-side*.04)*.21+Math.cos(side*.41)*.11;
 const valley=Math.min(1,(d-10)/18);
 const rise=Math.max(0,d-19);
 return m+valley*(n+.21)+rise*(.21+.145*n+.09*Math.sin(x*.034+side*.014))+
  Math.max(0,a-trip(x>0).end-9)*(.25+.14*n);
}
// Cross sections have a common 1 m x-grid. UV.x is arc length so road texture
// and lane markings continue across chunk boundaries, including the bends.
function strip(root,mat,from,to,lanes,road=false){
 const pos=[],uv=[],idx=[],forks=[],step=from<to?1:-1;
 for(let x=from;x!==to+step;x+=step){
  const [low,high]=widthsAt(x);
  // One surface covers the union of all three driveable corridors. Its
  // shader paints around the median, without coplanar duplicate asphalt.
  const near=[-13,-9,0,9,13];
  const cross=road?[low-9,0,high+9]:[...lanes,...near.map(v=>low+v),...near.map(v=>high+v)].sort((a,b)=>a-b);
  const w=cross.length;
  for(let j=0;j<w;j++){
   const z=roadZ(x)+cross[j],y=road?roadY(x)+.018:terrainY(x,cross[j])-.027;
   const i=pos.length/3;
   pos.push(x,y,z);
   if(road){uv.push(chainage(x),cross[j]);forks.push(low,high)}
   else uv.push(x*.143,z*.143);
   if(x!==from&&j){
    if(step>0)idx.push(i-w-1,i-w,i,i-w-1,i,i-1);
    else idx.push(i-w-1,i,i-w,i-w-1,i-1,i);
   }
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 if(road)g.setAttribute('branches',new T.Float32BufferAttribute(forks,2));
 g.setIndex(idx);g.computeVertexNormals();
 const ground=new T.Mesh(g,mat);ground.receiveShadow=true;root.add(ground);
}

const blockGeo=new T.BoxGeometry(),rockGeo=new T.DodecahedronGeometry(1,0);
const acrossGeo=new T.PlaneGeometry(1,1);acrossGeo.translate(0,.5,0);
const atlas=acrossGeo.attributes.uv;
for(let i=0;i<atlas.count;i++)atlas.setX(i,.252+atlas.getX(i)*.246);
class Scatter{
 constructor(){this.o=new T.Object3D();this.bins=[[],[],[]]}
 add(k,x,y,z,w,h,d,col,ry=0,rz=0,rx=0){
  const o=this.o;o.position.set(x,y,z);o.scale.set(w,h,d);
  o.rotation.set(rx,ry,rz,'YXZ');o.updateMatrix();
  this.bins[k].push([o.matrix.clone(),new T.Color(col)]);
 }
 beam(x,y,z,X,Y,Z,w,h,color){
  const l=Math.hypot(X-x,Z-z);
  this.add(0,(x+X)/2,(y+Y)/2,(z+Z)/2,Math.hypot(l,Y-y)+.04,h,w,color,
   -Math.atan2(Z-z,X-x),Math.atan2(Y-y,l));
 }
 finish(root,materials){
  this.bins.forEach((items,i)=>{
   if(!items.length)return;
   const mesh=new T.InstancedMesh([blockGeo,rockGeo,acrossGeo][i],materials[i],items.length);
   items.forEach(([pose,color],j)=>{mesh.setMatrixAt(j,pose);mesh.setColorAt(j,color)});
   mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);
  });
 }
}
function rail(sc,x,X,side,offset,far){
 const a=roadY(x),b=roadY(X),z=roadZ(x)+side*shoulder+offset,Z=roadZ(X)+side*shoulder+far;
 if(farmGap((x+X)/2)<5.98)return;
 if(depots.some(p=>Math.abs(p.x-x)<7.59&&Math.abs(p.bay-z)<8))return;
 const bridge=onBridge(x)&&onBridge(X);
 const metal=bridge||Math.abs(x)>170&&Math.abs(x)<245;
 const lamp=bridge?0xffdf98:0xff8f1b;
 sc.add(0,x,a+.56,z,.159,1.225,.137,metal?0x666861:0x6c4024);
 sc.add(0,x,a+1.174,z,.191,.078,.173,0xe9d9a5);
 sc.add(0,x,a+1.054,z,.19,.103,.156,lamp);
 if(metal){
  sc.beam(x,a+.731,z,X,b+.731,Z,.16,.226,0x919593);
  sc.beam(x,a+.782,z,X,b+.782,Z,.183,.04,0xd9dad2);
  if(bridge){
   sc.beam(x,a+.113,z,X,b+.113,Z,.36,.396,0xb3a791);
   sc.beam(x,a-.235,z,X,b-.235,Z,.66,.38,0x625853);
  }
 }else{
  for(const h of [.394,.932])sc.beam(x,a+h,z,X,b+h,Z,.092,.146,0x8b5d36);
 }
}
function rails(sc,x,X){
 const a=widthsAt(x),b=widthsAt(X);
 for(let i=0;i<2;i++){
  const side=i?1:-1;
  rail(sc,x,X,side,a[i],b[i]);
  // Leave both mouths open. Two inside fences only start on the island.
  if(Math.min(Math.abs(a[i]),Math.abs(b[i]))>18.33){
   rail(sc,x,X,side,0,0);
   rail(sc,x,X,-side,a[i],b[i]);
  }
 }
}
function outOfWay(x,z,r){
 if(farmGap(x)<10+r&&Math.abs(z-roadZ(x))<24+r)return false;
 for(const u of [x-r,x-r*.5,x,x+r*.5,x+r]){
  if(Math.abs(laneZ(nearestLane(u,z),u)-z)<10.17+r)return false;
 }
 return !depots.some(p=>Math.abs(p.x-x)<21+r&&Math.abs(p.z-z)<36+r);
}
function wilds(sc,east,i){
 const d=direction(east),x=d*i;
 for(const side of [-1,1]){
  const v=i*43+side*13+(east?9:7),rand=n=>roll(v*41+n*796.3);
  for(let j=0;j<6;j++){
   const depth=side*(12.9+rand(j+4)**1.7*105);
   if(dock(x,25)&&Math.abs(depth)<32||onBridge(x)&&Math.abs(depth)<85||!east&&Math.abs(x+268)<8&&side===1)continue;
   const z=roadZ(x)+depth,y=terrainY(x,depth);
   if(j<2&&Math.abs(depth)>13&&rand(22+j)<(east?.78:.42)){
    const h=3.71+11.6*rand(j+18),w=h*(.384+.225*rand(j+12));
    if(!outOfWay(x,z,Math.min(w*.32,2.1)))continue;
    const tint=new T.Color(east?0x9cbc87:0xd8b668).multiplyScalar(1.5+rand(j+21));
    for(const a of [0,pi/2])sc.add(2,x,y-.39,z,w,h,1,tint,a+v*.062);
   }else if(j===2||!east&&j===3){
    const tall=!east&&Math.abs(depth)>27&&(i<240||i>378&&i<676);
    const r=tall?4+rand(37)*9:.35+rand(34)*2.5;
    if(!outOfWay(x,z,r*1.22))continue;
    sc.add(1,x,y-.33*r,z,r*1.14,tall?r*(1.09+rand(26)):r*.83,r,
     east?0xa9a391:[0xba7055,0x9a614d,0xc98c53,0xa95940][i%4],v,rand(31)*.35);
   }
  }
  if(!onBridge(x)&&!dock(x,15)&&farmGap(x)>10){
   const n=10+rand(113)*2.56;
   if(Math.abs(laneZ(nearestLane(x,roadZ(x)+n*side),x)-roadZ(x))>1)continue;
   sc.add(1,x,terrainY(x,n*side),roadZ(x)+n*side,.24+rand(32),.21+rand(23)*.61,.35+rand(31),
    east?0x74813e:0xb4853d,i*.46);
  }
 }
}
function enamel(root,x,y,z,width,h,line,sub,angle,bg='#134a44'){
 const map=canvasMap(768,320,c=>{
  c.fillStyle=bg;c.fillRect(0,0,768,320);c.strokeStyle='#ffe5b8';c.lineWidth=9;c.beginPath();
  c.roundRect(12,12,744,296,24);c.stroke();
  c.fillStyle='#ffdda0';c.textAlign='center';c.font='68px Anton,sans-serif';c.fillText(sub,384,104,692);
  c.font='101px Bevan,serif';c.fillStyle='#fff6db';c.fillText(line,384,242,687);
 });
 const sign=new T.Mesh(new T.PlaneGeometry(width,h),new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0x74684f,roughness:.86}));
 sign.position.set(x,y,z);sign.rotation.y=angle;root.add(sign);
}
function directionBoard(g,x,side,sub,name,bg){
 const root=node(g,x,roadY(x),roadZ(x)+side*12.16+widthsAt(x)[side>0?1:0]);
 root.rotation.y=-side*pi/2;
 for(const i of [-1,1])box(root,i*1.39,1.456,0,.104,2.93,.157,0x725237);
 box(root,0,2.916,0,4.68,1.868,.127,0x5f6761);
 enamel(root,0,2.916,.069,4.652,1.84,name,sub,0,bg);
}
// Each sign stands above the last straight leading into a fork. With
// outbound +X, +Z is right. Reverse both axes for westbound traffic.
function gantry(root,x){
 const east=x>0,d=direction(east),post=node(root,x,roadY(x),roadZ(x));
 const forks=sideRoads.filter(f=>f.east===east&&f.from>=Math.abs(x)&&f.from-Math.abs(x)<58);
 post.rotation.y=-d*pi/2;
 const b=carpentry(post),steel=0x4d5b5b,edge=0xefe5ba;
 for(const k of [-1,1]){
  b.post(k*9.5,3.72,0,.244,7.924,.244,steel);
  b.post(k*9.5,.429,0,.666,1.899,.666,0x837f72);
  b.span([k*9.5,4.458,0],[k*7.217,7.483,0],.18,steel);
  b.block(0,6.574+k*.91,0,19.27,.145,.215,steel);
 }
 for(let i=-9;i<=9;i++)b.block(i,6.537,0,2.11,.092,.094,steel,0,0,(i%2?1:-1)*1.058);
 const label=(x,code,name,colour)=>{
  b.block(x,6.519,.178,5.28,2.438,.189,edge);
  b.lettering(x,7.102,.285,5.11,1.078,name,colour,'#ffeac0',0);
  b.lettering(x,5.944,.285,5.11,1.149,code,colour,'#fff9e8',0);
 };
 label(0,'↑   07   '+(east?'E':'W'),east?(x>500?'LAKE RANCH':'PINE POST'):(x< -300?'RED ROCK':'WINDMILL'),0x1e554a);
 for(const f of forks){
  const sign=f.side*d,sites=branchSites.filter(s=>s.road===f.id);
  const name=sites.length===1?sites[0].sign:sites.map(p=>p.code).join('   /   ');
  label(sign*5.64,(sign>0?'↗':'↖')+'   '+f.code+'   •   '+sites[0].code,name,0x744121);
 }
 b.lettering(0,6.56,-.16,7.59,1.874,'↑   SUNSET   07',0x234e47);
 return b.finish();
}
function lake(root){
 const m=new T.MeshStandardMaterial({color:0x377780,roughness:.17,metalness:.17});
 const time={value:0};
 m.onBeforeCompile=shader=>{
  shader.uniforms.waterClock=time;
  shader.vertexShader='varying vec2 river;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nriver=position.xy;');
  shader.fragmentShader=commonGLSL+'varying vec2 river;uniform float waterClock;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
   float a=noise2(river*vec2(.72,2.)+waterClock*.33);
   float b=noise2(river*vec2(.31,1.71)-waterClock*.27);
   normal=normalize(normal+vec3((a-.5)*.36,(b-.5)*.37,.01));
  `);
 };
 const water=new T.Mesh(new T.PlaneGeometry(71.91,294),m);
 water.position.set(516,-.44,63);water.rotation.x=-pi/2;root.add(water);
 return time;
}
function trestle(root){
 const base=node(root,480,roadY(480),63);
 const red=0x93412b,orange=0xc86a44;
 for(const side of [-1,1]){
  const z=side*8.87;
  box(base,36,-.35,z,72,.62,.707,red);
  for(let j=0;j<=8;j++){
   const x=9*j;
   box(base,x,3.476,z,.335,7.71,.388,red);
   box(base,x,7.061,0,.37,.5,18.12,red);
   box(base,x,6.786,side*8.859,.586,1.125,.52,orange);
   for(const y of [.7,1.16,6.43,7.1])box(base,x,y,z,.459,.145,.452,0xe48756);
   if(j%2===0)box(base,x,-2.33,z,.96,4.48,1.48,0x878382);
   if(j<8){
    const ry=j%2?1:-1;
    box(base,x+4.5,3.493,z,11.159,.26,.245,orange).rotation.z=ry*.609;
    box(base,x+4.5,7.17,z,9.25,.344,.442,red);
    box(base,x+4.5,7.253,0,19.804,.124,.136,red).rotation.y=ry*1.1;
   }
  }
 }
 batchStatic(base,{all:true});
}
function depot(root,east,index){
 const d=direction(east),road=trip(east),[x,,name]=road.stops[index];
 const site=node(root,x,roadY(x),roadZ(x)+d*9.22);
 site.rotation.y=east?0:pi;
 const siding=east?index?0x20524f:0xa44330:index?0x854725:0xd5ac59;
 const cream=0xf3deac,iron=0x444546,oak=0x805233;
 const wood=new T.MeshStandardMaterial({color:0xf6be85,map:tex('worn_planks'),roughness:.875});
 box(site,0,.052,4.87,23,.59,9.85,0x797672);
 box(site,0,2.548,5.41,19,4.628,7.82,siding);
 for(let j=0;j<56;j++)box(site,9.347-j*.34,2.47,1.463,.073,4.22,.093,siding);
 for(const s of [-1,1]){
  box(site,0,5.667,5.38+s*2.51,20.1,.288,5.72,iron).rotation.x=s*.318;
  box(site,0,4.816,5.38+s*5.155,20.24,.288,.173,cream);
  for(let n=0;n<2;n++){
   const k=s*(5.35+n*2.65);
   box(site,k,2.869,1.379,2.163,1.975,.185,cream);
   box(site,k,2.869,1.259,1.98,1.81,.088,0x2b4648);
   box(site,k,2.869,1.201,2.133,.078,.107,cream);
   for(const u of [-1,1])box(site,k+.34*u,2.869,1.207,.059,1.917,.105,cream);
  }
  box(site,s*3.532,2.158,1.316,.178,4.066,.21,cream);
  box(site,s*3.57,2.113,.27,.2,3.92,.2,oak);
  box(site,s*2.036,1.972,1.354,2.746,3.22,.137,wood);
  for(const t of [-1,1])box(site,s*2.049,2.053,1.221,3.828,.142,.104,cream).rotation.z=.858*t;
  for(let k=0;k<3;k++){
   const a=s*(8.361-k*1.16);
   box(site,a,.86,.73,1.12,1.02,.987,wood);
   for(const h of [.512,1.235])box(site,a,h,.734,1.145,.089,1,iron);
  }
 }
 box(site,0,1.997,1.396,6.952,3.39,.12,0x32251d);
 box(site,0,4.04,.34,8.565,.19,2.36,iron).rotation.x=-.092;
 box(site,0,4.404,-.643,7.917,2.155,.164,cream);
 enamel(site,0,4.404,-.737,7.754,2.025,name,'DELIVERY   /   0'+(index+1),pi,east?'#164a43':'#813b23');
 for(let k=0;k<6;k++){
  const a=k%3;
  box(site,1.055+a*.724,.643+(k>2?.56:0),.51,.702,.551,.957,0xc59444);
  for(const b of [-.2,.2])box(site,1.055+a*.724+b,.643+(k>2?.56:0),.507,.026,.574,.99,oak);
 }
 // Bright corner posts and painted loading bay along the right shoulder.
 for(const s of [-1,1]){
  for(const a of [-1,1])box(site,s*5.89,.044,-4.32+a*3.62,1.53,.025,.132,0xffc24d);
  box(site,s*6.534,.044,-4.32,.152,.025,7.246,0xffc24d);
  disc(site,s*6.638,.501,-.378,.111,1.02,0xd27726,12);
  for(const h of [.43,.787])disc(site,s*6.638,h,-.378,.12,.133,cream,12);
  for(let k=0;k<3;k++)box(site,s*(4.467+k*.611),.051,-4.318,.173,.019,6.42,0xffc658).rotation.y=s*.129;
 }
 const tower=node(site,14,0,8.43);
 if(!index){
  for(const s of [-1,1]){
   disc(tower,s*2.46,4.826,0,2.27,10,0x8b9390,24);
   for(let j=1;j<15;j++)rim(tower,s*2.46,j*.664,0,2.263,.047,0x576462,24);
   const roof=new T.Mesh(new T.ConeGeometry(2.432,1.992,24),new T.MeshStandardMaterial({color:siding}));
   roof.position.set(s*2.46,10.806,0);tower.add(roof);
  }
 }else{
  for(const p of [-1,1])for(const q of [-1,1]){
   box(tower,p*1.66,4,q*1.66,.19,8,.19,oak);
   box(tower,0,4,q*1.665,8.537,.121,.133,oak).rotation.z=p*1.179;
  }
  disc(tower,0,9.48,0,2.61,3.84,wood,24);
  for(const y of [7.78,8.42,10.7,11.23])rim(tower,0,y,0,2.615,.063,iron,24);
  disc(tower,0,11.475,0,2.932,.327,iron);
 }
 batchStatic(site,{all:true});
}
function windmill(root,x,side){
 const g=node(root,x,roadY(x),roadZ(x)+side*14);
 const fan=node(g,0,11.78,-1.655);
 const fixed=node(g);
 for(const k of [-1,1]){
  const a=box(fixed,1.157*k,5.75,0,.345,11.834,.344,0x907756);
  a.rotation.z=k*.163;
  for(let j=0;j<7;j++)box(fixed,0,.994+j*1.48,0,4.1-j*.437,.136,.189,0xd6c5a2).rotation.z=k*(.32+.04*j);
 }
 box(fixed,0,11.654,0,1.175,1.213,2.579,0x852e24);
 rim(fan,0,0,0,2.989,.056,0x93563c,42).rotation.x=0;
 oval(fan,0,0,0,.623,.621,.689,0xcb582a);
 for(let i=0;i<16;i++){
  const pivot=node(fan);pivot.rotation.z=i*pi/8;
  box(pivot,1.36,0,0,2.67,.063,.066,0x927562);
  box(pivot,2.29,0,0,1.856,.61,.028,0xdadace).rotation.x=.38;
  box(pivot,3.127,0,0,.161,.614,.035,0x963622).rotation.x=.38;
 }
 batchStatic(fixed,{all:true});batchStatic(fan,{all:true});return fan;
}
function endFence(sc,end){
 const y=roadY(end),z=roadZ(end);
 for(let i=-9;i<=9;i+=3)sc.add(0,end,y+.651,z+i,.191,1.461,.183,0x806146);
 for(const h of [.491,1.108]){
  sc.add(0,end,y+h,z,.152,.313,18.112,0xffeee1);
  for(let j=-9;j<9;j++)sc.add(0,end,y+h,z+j+.47,.166,.325,.398,0xa63822,0,0,.45);
 }
}

// The central diner and pens are unchanged. Build scenery in short sections as
// the player approaches, then reuse it for later trips. No model downloads.
export class Highway{
 constructor(scene){
  this.scene=scene;this.sections=new Map();this.near=NaN;
  this.pavement=pavement();
  this.turf=[0xd9ac71,0xc0d796].map(color=>new T.MeshStandardMaterial({map:tex('grass_ground'),color,roughness:.96}));
  this.materials=[new T.MeshStandardMaterial({roughness:.79}),new T.MeshLambertMaterial({map:tex('rock_wall_02'),flatShading:true}),
   new T.MeshLambertMaterial({map:tex('firs'),alphaTest:.4,side:T.DoubleSide})];
  this.materials[1].color.multiplyScalar(2.65);
  this.materials[2].color.multiplyScalar(2.48);
 }
 section(i){
  const east=i>0,road=trip(east),d=direction(east);
  const from=highwayStart+(Math.abs(i)-1)*80,to=Math.min(from+80,road.end+160);
  const root=node(this.scene),sc=new Scatter(),segment={root,from:d*from,to:d*to,lights:[]};
  root.name='Highway '+i;
  for(let x=from;x<to;x++){
   if(x<road.end&&(x-highwayStart)%3===0){
    rails(sc,d*x,d*Math.min(road.end,x+3));
   }
   if(x>=105)wilds(sc,east,x);
  }
  const lanes=[0,8,10,13,17,21,25,34,48,64,83,104,129,158,193,247,310];
  strip(root,this.turf[+east],d*from,d*to,[...lanes.slice(1).reverse().map(k=>-k),...lanes]);
  if(from<road.end)strip(root,this.pavement,d*Math.max(91,from),d*Math.min(to,road.end),[-9,0,9],true);
  if(from<=road.end&&road.end<to)endFence(sc,d*road.end);
  sc.finish(root,this.materials);
  const owns=x=>x>=from&&x<to;
  for(const m of (east?[87,554]:[83,351]))if(owns(m))segment.lights.push(gantry(root,d*m));
  if(owns(Math.abs(cattleGrid(east))))segment.lights.push(stockGate(root,east));
  for(const p of branchSites)if(p.east===east&&owns(Math.abs(p.x)))segment.lights.push(branchDepot(root,p));
  if(!east&&owns(287))segment.rotor=windmill(root,-287,1);
  if(east&&owns(480)){
   trestle(root);segment.water=lake(root);
   directionBoard(root,466,1,'BRIDGE  /  72 m','CEDAR RIVER','#693826');
  }
  road.stops.forEach(([x,,name],n)=>{
   if(owns(Math.abs(x)))depot(root,east,n);
   if(owns(Math.abs(x)-61))directionBoard(root,x-61*d,d,'60 m    /    RIGHT',name,'#845119');
  });
  this.sections.set(i,segment);return segment;
 }
 update(x,t,minute=720){
  // Haze has reached full opacity before the next section is hidden.
  const zone=Math.floor(x/32);
  if(this.near!==zone){
   this.near=zone;
   for(const sign of [-1,1]){
    const end=trip(sign===1).end;
    for(let i=1;i<=Math.ceil((end+160-highwayStart)/80);i++){
     const a=highwayStart+(i-1)*80;
     const where=sign*(zone*32+16);
     const visible=where>=a-269&&where<=a+349;
     const piece=this.sections.get(sign*i)||(visible&&this.section(sign*i));
     if(piece)piece.root.visible=visible;
    }
   }
  }
  for(const section of this.sections.values())if(section.root.visible){
   for(const piece of section.lights)piece.light(clamp((minute-1038)/149,0,1));
   if(section.water)section.water.value=t;
   if(section.rotor)section.rotor.rotation.z=t*.752;
  }
 }
}
