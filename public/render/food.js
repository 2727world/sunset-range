import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {section,roll,clamp,styles} from '../core/catalog.js';
import {commonGLSL} from './valley.js';
import {canvasMap} from './assets.js';

const pi=Math.PI,tau=pi*2;
const pool=new Map(),geometry=new Map(),prefabs=new Map();
function cached(k,f){if(!geometry.has(k))geometry.set(k,f());return geometry.get(k)}
export function mat(col,rough=.52,metal=0) {
 if(col?.isMaterial)return col;
 const key=[col,rough,metal].join('-');
 if(!pool.has(key))pool.set(key,new T.MeshStandardMaterial({color:col,roughness:rough,metalness:metal}));
 return pool.get(key);
}
export function node(parent,x=0,y=0,z=0){
 const root=new T.Group();root.position.set(x,y,z);parent?.add(root);return root;
}
export function mesh(parent,geo,material,x=0,y=0,z=0){
 const o=new T.Mesh(geo,mat(material));o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;
}
export function box(parent,x,y,z,w,h,d,m,r=0){
 const g=r?cached('b'+[w,h,d,r],()=>new RoundedBoxGeometry(w,h,d,2,r)):cached('unitBox',()=>new T.BoxGeometry());
 const v=mesh(parent,g,m,x,y,z);if(!r)v.scale.set(w,h,d);return v;
}
export function oval(parent,x,y,z,w,h,d,m,segs=16){
 const v=mesh(parent,cached('o'+segs,()=>new T.SphereGeometry(1,segs,Math.ceil(segs*.63))),m,x,y,z);
 v.scale.set(w,h,d);return v;
}
export function disc(parent,x,y,z,r,h,m,n=36){
 const o=mesh(parent,cached('d'+n,()=>new T.CylinderGeometry(1,1,1,n)),m,x,y,z);o.scale.set(r,h,r);return o;
}
export function rim(parent,x,y,z,r,t,m,n=48) {
 const o=mesh(parent,cached('rim'+[r,t,n],()=>new T.TorusGeometry(r,t,8,n)),m,x,y,z);o.rotation.x=-pi/2;return o;
}
export function cable(parent,points,r,m,steps=24,n=7){
 const g=new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),steps,r,n,false);
 return mesh(parent,g,m);
}
export function lathe(parent,profile,m,n=56) {
 return mesh(parent,new T.LatheGeometry(profile.map(([y,x])=>new T.Vector2(x,y)),n),m);
}
function scatter(parent,g,m,count,pose) {
 const instances=new T.InstancedMesh(g,mat(m),count);
 const d=new T.Object3D();
 for(let i=0;i<count;i++){pose(i,d);d.updateMatrix();instances.setMatrixAt(i,d.matrix)}
 instances.castShadow=true;instances.receiveShadow=true;parent.add(instances);return instances;
}
export function tinyTexture(mode='bun') {
 const key='noise:'+mode;
 if(pool.has(key))return pool.get(key);
 const map=canvasMap(512,512,(c,w)=>{
   c.fillStyle=mode==='iron'?'#736a5e':'#eadfc3';c.fillRect(0,0,w,w);
   for(let n=0;n<32100;n++){
     const x=roll(n*21+2)*512,y=roll(n*41+7)*512;
     c.fillStyle=n%2?'rgba(255,254,227,.59)':'rgba(32,15,8,.23)';
     if(mode==='iron')c.fillRect(x,y,1+roll(n*7)*33,.42+roll(n*19));
     else {c.beginPath();c.ellipse(x,y,1.6*roll(n*37),.56+roll(n*32),n,0,tau);c.fill()}
   }
 });
 map.wrapS=map.wrapT=T.RepeatWrapping;
 pool.set(key,map);return map;
}
function colored(geo,shade) {
 const p=geo.attributes.position;
 const out=new Float32Array(p.count*3);
 const u=new T.Vector3();
 for(let i=0;i<p.count;i++){
  u.fromBufferAttribute(p,i);const c=shade(u,i,p);
  p.setXYZ(i,u.x,u.y,u.z);out.set([c.r,c.g,c.b],i*3);
 }
 geo.setAttribute('color',new T.BufferAttribute(out,3));geo.computeVertexNormals();return geo;
}
function brio(parent,type,top=true,brown=0){
 const dark=type==='whole'||type==='rye';
 const crust=new T.Color(dark?0x703315:type==='potato'?0xcc721c:0xa65412);
 const crumb=new T.Color(dark?0xc4965a:0xf2bb6a);
 const toasted=new T.Color(0x683011).lerp(new T.Color(0x150906),Math.max(0,brown-1.1));
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:type==='brioche'?.32:.52,bumpMap:tinyTexture(),bumpScale:.0062});
 material.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 loafPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nloafPoint = position;');
   shader.fragmentShader=commonGLSL+'varying vec3 loafPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 p=loafPoint.xz+vec2(loafPoint.y*1.4,loafPoint.y*.75);
    float r=length(loafPoint.xz);
    float malt=fb(p*14.+fb(p*6.));
    float bubble=noise2(p*364.);
    float grain=noise2(p*148.+malt*3.);
    float crack=smoothstep(.68,.93,grain)*smoothstep(.3,.66,bubble);
    diffuseColor.rgb*=(.66+.58*malt)*(.83+bubble*.33-crack*.54);
    diffuseColor.rgb*=vec3(1.,.86+malt*.18,.89);
   `).replace('#include <roughnessmap_fragment>',`
    float roughnessFactor=.49-.17*malt+.45*crack;
   `).replace('#include <normal_fragment_maps>',`
    vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
    vec3 aa=cross(dy,normal),bb=cross(normal,dx);
    float dir=dot(dx,aa);
    float h=.0032*malt+.00025*bubble+.00024*grain-.00049*crack;
    normal=normalize(max(1e-11,abs(dir))*normal-sign(dir)*(dFdx(h)*aa+dFdy(h)*bb));
   `);
 };
 const profile=top?[[0,0],[.002,.196],[.004,.249],[.011,.275],[.027,.286],[.045,.291],[.062,.289],[.081,.278],[.104,.258],[.124,.232],[.144,.199],[.155,.165],[.166,.127],[.174,.08],[.178,.04],[.179,.001]]:
 [[0,.001],[.003,.184],[.009,.242],[.021,.268],[.044,.277],[.077,.276],[.086,.269],[.089,.228],[.089,.001]];
 const subdivided=[profile[0]];
 for(let i=1;i<profile.length;i++){
   const [y,x]=profile[i-1],[yy,xx]=profile[i],n=1+Math.floor(Math.hypot(y-yy,x-xx)*40);
   for(let j=1;j<=n;j++)subdivided.push([y+(yy-y)*j/n,x+(xx-x)*j/n]);
 }
 const geo=lathe(parent,subdivided,material,94).geometry;
 colored(geo,(v,i)=>{
   const a=Math.atan2(v.z,v.x),r=Math.hypot(v.x,v.z);
   const x=v.x*148,y=v.y*186,z=v.z*182;
   const grain=Math.sin(a*7+v.y*41)*.003+Math.cos(x*1.3+z)*.0016+Math.sin(x+z*3-y)*.0014;
   const f=1+grain+Math.sin(a*3)*.009;
   v.x*=f;v.z*=f;v.y+=grain*.47*clamp(r*4,0,1);
   if(type==='rye'){
    const sign=q=>Math.sign(q)*Math.pow(Math.abs(q),.56);
    v.x=r*sign(Math.cos(a));v.z=r*sign(Math.sin(a))*.9;
    if(top)v.y*=.53;
   }
   const cr=top?clamp((v.y-.008)*10.81,0,1):clamp((.079-v.y)*17.7,0,1);
   const col=crumb.clone().lerp(crust,cr);
   const burn=clamp(brown*.75,0,1)*(top?.313:(r<.26&&v.y>.075?1:.33));
   return col.lerp(toasted,burn).multiplyScalar(.96+Math.sin(x+y-z)*.045+Math.sin(a*8)*.031-1.9*grain);
 });
 if(top&&['sesame','whole','potato'].includes(type)){
  const count=type==='potato'?32:112;
  scatter(parent,cached('seed',()=>new T.SphereGeometry(1,7,5)),0xffdfa2,count,(i,d)=>{
    const a=roll(i*651+5)*tau,r=Math.sqrt((i+.3)/count)*.264;
    const y=.022+.158*Math.sqrt(Math.max(.01,1-(r/.291)**2));
    d.position.set(Math.cos(a)*r,y+.003,Math.sin(a)*r);
    d.rotation.set(0,0,0);d.rotateY(-a);d.rotateZ(-r*1.97);d.rotateY(i*.84);
    d.scale.set(.005+.002*roll(i),.0028,.0108);
  });
 }
 return top?(type==='rye'?.095:.177):.087;
}
const cheeseColors={american:0xeb8d13,cheddar:0xe4750b,jack:0xffe1a7,swiss:0xffe59f,gouda:0xf1bb57,mozz:0xfff5d6,blue:0xe2e0c1};
function cheese(parent,type,melt=0){
 const material=mat(cheeseColors[type],.285);material.side=T.DoubleSide;
 const g=new T.PlaneGeometry(.466,.467,30,30).rotateX(-pi/2);
 const p=g.attributes.position;
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),r=Math.hypot(x,z);
   const slope=clamp((r-.218)*10,0,1);
   const drip=Math.exp(-Math.pow((x-.044)*33,2))*Math.max(0,z-.194)*.48;
   const y=.026-slope*slope*(.025+.078*melt)-drip*melt+.006*Math.sin(x*11)*Math.cos(z*7);
   p.setXYZ(i,x*(1-melt*slope*.11),y,z*(1-melt*slope*.11));
 }
 g.computeVertexNormals();const obj=mesh(parent,g,material);obj.rotation.y=.34;
 const base=mesh(parent,g,material);base.rotation.y=.34;base.position.y=-.007;
 if(type==='swiss'||type==='jack'||type==='blue'){
  for(let i=0;i<17;i++){
   const a=i*2.634,r=roll(487*i+3)*.2;
   oval(parent,Math.cos(a)*r,.025,Math.sin(a)*r,.012,.003,.009,type==='swiss'?0xe9bb5e:type==='jack'?0xaf5119:0x677b72,7);
  }
 }
 return .029;
}
function leaf(parent,n=4){
 for(let i=0;i<n;i++){
   const angle=tau*i/n+.48;
   const g=new T.RingGeometry(.001,.198,85,9);
   const o=mesh(parent,g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.43}),
    Math.cos(angle)*.113,.005+i*.005,Math.sin(angle)*.113);
   colored(g,(v,j)=>{
    const a=Math.atan2(v.y,v.x),r=v.length();
    const jitter=1+.065*Math.sin(a*9+i)+.068*Math.sin(a*21+i);
    const m=(.15*Math.sin(a*9)+.056*Math.sin(a*17+i)+.09*Math.cos(a*31))*(r/.19);
    v.set(v.x*jitter,m*.187-.009*Math.sin(3*a),v.y*jitter);
    const veins=Math.pow((1+Math.cos(a*12+Math.sin(r*38)))*.5,20);
    return new T.Color(0xcbdc62).lerp(new T.Color(0x348607),Math.min(1,r*5.6)*(1-veins*.46)).multiplyScalar(.76+.19*Math.sin(a*12)+roll(j*91)*.29);
   });
   o.rotation.y=-i*.63;
 }
 return .051;
}
function tomato(parent,pickle=false){
 const n=pickle?5:3,rad=pickle?.09:.149;
 for(let i=0;i<n;i++){
  const a=i*tau/n+.49;
  const tmp=node(parent,Math.cos(a)*.122,.024+i*.008,Math.sin(a)*.122);
  const skin=lathe(tmp,[[-.02,0],[-.018,rad*.95],[-.015,rad],[.017,rad],[.021,rad*.96],[.021,0]],
    new T.MeshStandardMaterial({color:pickle?0x425414:0x8f1809,roughness:.32,bumpMap:tinyTexture(),bumpScale:.003}),42);
   skin.scale.z=.96;tmp.rotation.x=.051*Math.sin(i*3.2+a);
  disc(tmp,0,.021,0,rad*.935,.004,mat(pickle?0x9b9e3f:0xc53211,.32));
  for(let j=0;j<4;j++){
   const sub=j*pi/2+a;
   oval(tmp,Math.sin(sub)*rad*.49,.023,Math.cos(sub)*rad*.49,rad*.214,.002,rad*.33,pickle?0xb2a943:0xda2912,9).rotation.y=sub+.51;
   for(let v=0;v<3;v++){
    const q=sub+.234*(v-1);
    oval(tmp,Math.sin(q)*rad*.613,.025,Math.cos(q)*rad*.613,.0041,.002,.0098,pickle?0xf4db91:0xffb258,6).rotation.y=q;
   }
  }
 }
 return pickle?.045:.046;
}
function strips(parent,type){
 if(type==='bacon'){
  for(let j=0;j<3;j++){
    const g=new T.PlaneGeometry(.54,.08,40,9).rotateX(-pi/2);
    colored(g,(v,i)=>{
     v.y=.013+.019*Math.sin(37*v.x+j)+.009*Math.sin(v.z*122+j*4)+.005*Math.sin(75*v.x+v.z*70+j);
     return new T.Color(Math.sin(v.z*162+Math.cos(v.x*33))>.51?0xf1a856:0x7a1f13).multiplyScalar(.63+roll(i*51)*.48);
    });
    const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.363});
    const o=mesh(parent,g,m,0,.01*j,(j-1)*.124);o.rotation.y=-.18+j*.083;
   }
   return .036;
 }
 for(let i=0;i<(type==='slaw'?19:7);i++){
  const r=Math.sqrt(roll(i*11))* .183,a=i*2.39;
  const o=oval(parent,Math.sin(a)*r,.015+i*.0018,Math.cos(a)*r,type==='slaw'?.013:.037,.019,type==='avocado'?.133:.102,
    {avocado:0xa8bd44,mushroom:0xb98349,slaw:i%2?0xbcd574:0xeedebb,grilled:0xad5f22}[type]||0xb55321,12);
  o.rotation.y=a+1.34;
 }
 return .032;
}
const sauces={mustard:0xffb400,ketchup:0xbc2715,mayo:0xfff5da,ranch:0xfaf1c5,bbq:0x70260e,chili:0xc12a11,honey:0xf1a837,garlic:0xf2bb6a,houseSauce:0xf47735};
function sauce(parent,type,light){
 const turns=light?1.35:2.72,points=[];
 for(let i=0;i<=48;i++){
   const a=i*tau/48*turns,r=.02+.214*i/48;
   points.push([Math.cos(a)*r,.013+.008*Math.sin(a*4),Math.sin(a)*r]);
 }
 cable(parent,points,light?.014:.022,mat(sauces[type],.223),96,8);
 return .02;
}
export function ingredient(item,melt=0){
 const id=item.type;
 const key=[id,item.bun,Math.min(27,Math.round((item.brown||0)*12)),item.amount,Math.round(melt*6)].join('-');
 if(prefabs.has(key))return prefabs.get(key).clone();
 const root=node();let h;
 if(section(id)==='bun'||id==='top'){
   const name=id==='top'?item.bun:id;
   h=name==='wrap'?leaf(root,6):brio(root,name,id==='top',item.brown||0);
 }else if(section(id)==='cheese')h=cheese(root,id,melt);
 else if(section(id)==='sauce')h=sauce(root,id,item.amount==='light');
 else if(id==='tomato'||id==='pickle')h=tomato(root,id==='pickle');
 else if(id==='lettuce')h=leaf(root);
 else if(id==='egg'){
   oval(root,0,.017,0,.259,.026,.238,0xfff6df,28);oval(root,.011,.039,.034,.119,.055,.121,mat(0xffa309,.237),22);h=.075;
 }else if(id==='onion'||id==='pepper'){
   const n=id==='onion'?4:7;
   for(let i=0;i<n;i++){
    const a=i*tau/n,r=id==='onion'?.117:.153;
    const ring=rim(root,Math.cos(a)*r,.013+i*.007,Math.sin(a)*r,n===4?.138:.063,n===4?.013:.019,id==='onion'?0x9d3865:0x406c20,24);
    ring.rotation.y=.112*i;
    if(n===4)rim(root,Math.cos(a)*r,.021+i*.007,Math.sin(a)*r,.131,.008,0xf9dae7,24);
   }
   h=.058;
 }else h=strips(root,id);
 // Compress soft layers slightly under the weight of the bun.
 root.userData.height=section(id)==='veg'?Math.max(.016,(h||.05)-.007):(h||.05);
 prefabs.set(key,root);
 return root.clone();
}

// Object coordinates stay fixed when a patty is turned. The bottom and top
// crusts accumulate independently, even after taking a burger off the grill.
function pattyGeometry(split=false){
 return cached(split?'cut-beef':'ground-beef',()=>{
  const outline=[[0,-.47],[.23,-.474],[.53,-.485],[.79,-.5],[.91,-.49],[.966,-.435],[.99,-.33],[1,-.12],[1,.035],[.995,.225],[.98,.345],[.94,.449],[.89,.486],[.78,.502],[.55,.51],[.325,.515],[.12,.515],[0,.51]];
  const points=[];
  for(let i=1;i<outline.length;i++){
   const [x,y]=outline[i-1],[x1,y1]=outline[i];
   const samples=Math.ceil(Math.hypot(x1-x,y1-y)*22);
   for(let j=0;j<samples;j++)points.push(new T.Vector2(x+(x1-x)*j/samples,y+(y1-y)*j/samples));
  }
  points.push(new T.Vector2(0,.51));
  const geo=split?new T.LatheGeometry(points,72,pi/2,pi):new T.LatheGeometry(points,137);
  const p=geo.attributes.position;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),y=p.getY(i),a=Math.atan2(x,z);
   const f=1+.014*Math.sin(a*11)+.021*Math.cos(a*15)+.011*Math.cos(a*47+y*5)+.009*Math.sin(a*63);
   const grind=.012*Math.sin(x*51+z*7+y*9)+.014*Math.sin(z*67+x*3)+.016*Math.sin(31*x+28*z);
   p.setXYZ(i,x*f,y+grind,z*f);
  }
  geo.computeVertexNormals();return geo;
 });
}
export function detach(group){
 group.traverse(o=>{if(o.isInstancedMesh)o.dispose()});
 group.removeFromParent();
}
// Close the half-lathe with the same deformed rim, including its craggy edges.
export function cutFace(){
 return cached('cut-face',()=>{
  const geo=pattyGeometry(true),p=geo.attributes.position;
  const edge=[],n=geo.parameters.points.length;
  for(let i=0;i<n;i++)edge.push(new T.Vector2(p.getX(i),p.getY(i)));
  for(let i=p.count-2;i>p.count-n;i--)edge.push(new T.Vector2(p.getX(i),p.getY(i)));
  return new T.ShapeGeometry(new T.Shape(edge));
 });
}
export function burgerMeat(parent,serial,split=false) {
 const root=node(parent),spin=node(root),grind=node(spin);
 const u={uCrust:{value:new T.Vector2()},uSurface:{value:new T.Vector2()},uGrate:{value:new T.Vector2()},
  uFat:{value:0},uDry:{value:0},uGround:{value:serial*.618},uRender:{value:0},uGrind:{value:6}};
 const m=new T.MeshStandardMaterial({roughness:.54});
 m.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,u);
  shader.vertexShader='varying vec3 vCut;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCut=position;');
  shader.fragmentShader=commonGLSL+`
    varying vec3 vCut;
    uniform vec2 uCrust,uSurface,uGrate;
    uniform float uFat,uDry,uGround,uRender,uGrind;
  `+shader.fragmentShader.replace('#include <color_fragment>',`
    vec2 st=vCut.xz+uGround+vec2(vCut.y*.31,vCut.y*.75);
    vec2 strand=st*vec2(88.,147.)/uGrind;
    float base=fb(strand+fb(strand*.7)*4.);
    float minced=noise2(st*vec2(69.,131.)+base*5.);
    float bits=noise2(st*138.);
    float fat=smoothstep(.67,.78,base+minced*.095+uFat*.00074);
    float upper=smoothstep(-.42,.42,vCut.y+minced*.08-.04);
    float temp=mix(uSurface.x,uSurface.y,upper);
    float sear=mix(uCrust.x,uCrust.y,upper);
    float stripe=smoothstep(.47,.93,cos((vCut.x*.82+vCut.z*.044)*31.+minced*.51));
    float charred=sear*(.55+base*.91)+(stripe*1.65-.31)*mix(uGrate.x,uGrate.y,upper);
    float cook=smoothstep(38.,93.,temp+15.*(base-.5)+uDry*55.+sear*103.);
    vec3 meat=mix(vec3(.356,.018,.019),vec3(.162,.056,.027),cook);
    meat=mix(meat,vec3(.535,.324,.221),fat*(.85-.51*cook));
    vec3 bark=mix(vec3(.176,.044,.009),vec3(.064,.015,.003),smoothstep(.35,1.1,charred));
    bark=mix(bark,vec3(.008,.004,.003),smoothstep(1.12,2.15,charred));
    meat=mix(meat,bark,smoothstep(.05,.72,charred));
    float fleck=smoothstep(.25,.61,base*.62+.48*minced);
    float wet=smoothstep(.19,.78,base*.52+minced*.4+bits*.16);
    diffuseColor.rgb=meat*(.19+1.06*fleck+.15*bits)*(.84+.29*bits);
  `).replace('#include <roughnessmap_fragment>',`
    float roughnessFactor=clamp(.61+.21*uDry-wet*(.41+uRender*.11)+sear*.017,.19,.89);
  `).replace('#include <normal_fragment_maps>',`
    vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
    vec3 across=cross(dy,normal),along=cross(normal,dx);
    float orientation=dot(dx,across);
    float textureH=.0024*base+.00048*minced+.00011*bits;
    normal=normalize(max(1e-11,abs(orientation))*normal-sign(orientation)*(dFdx(textureH)*across+dFdy(textureH)*along));
  `);
 };
 const geo=mesh(grind,pattyGeometry(split),m);
 const dots=[0x1e1715,0xf4ebdb].map((col,j)=>scatter(spin,cached('salt-grains',()=>new T.OctahedronGeometry(1,0)),col,84,(i,d)=>{
  const a=i*2.39+j*3.2,r=.904*Math.sqrt(roll(i*164+67+j));
  d.position.set(Math.cos(a)*r,.54+roll(i*16)*.026,Math.sin(a)*r);
  d.rotation.set(i*.98,i*.94,i*2.149);d.scale.set(.016,.028,.014).multiplyScalar(.62+roll(i*.7));
 }));
 const toppings=node(root);
 let cheeseKey='',cheddar,onion;
 return {root,spin,geo,serial,get height(){return root.userData.height},
  update(p,toss=1,pressing=0){
    const ball=styles[p.style].press&&!p.pressed,expanded=p.pressed?1.07:1;
    const r=(ball?.166:clamp(.26*(p.g/140*14/p.mm)**.22,.21,.284))*expanded*(1-.126*(1-p.water));
    const h=(ball?.24:(.017+p.mm*.0065))*(1-(1-p.water)*.21)*(1-pressing*.255);
    spin.scale.set(r,h,r);spin.position.y=h*.5+Math.sin(toss*pi)*.233;
    spin.rotation.x=p.face*pi-(1-toss)*pi;
    const turn=p.face===1;
    dots.forEach((o,j)=>{
      o.count=Math.min(84,(j?p.salt:p.pepper)*28);
      o.rotation.x=turn?pi:0;o.visible=!split&&!!o.count;
    });
    u.uCrust.value.fromArray(p.brown);u.uSurface.value.fromArray(p.skin);
    u.uGrate.value.fromArray(p.marks??(p.grill?p.brown:[0,0]));u.uFat.value=p.fat;u.uDry.value=1-p.water;
    u.uRender.value=p.oil;u.uGrind.value=p.grind;
    const key=p.cheese+'-'+Math.round(p.melt*6);
    if(key!==cheeseKey) {
      if(cheddar)detach(cheddar);
      cheeseKey=key;cheddar=null;
      if(p.cheese){cheddar=ingredient({type:p.cheese},p.melt);toppings.add(cheddar)}
    }
    if(p.onions&&!onion){
     onion=ingredient({type:'onion'});onion.scale.set(.85,.71,.9);toppings.add(onion);
    }
    if(onion)onion.visible=p.onions;
    toppings.position.y=h-.006;toppings.visible=!split&&toss>=.85;
    root.userData.height=h+(p.cheese?.017:0)+(p.onions?.019:0);
  },
  free(){detach(root);m.dispose()}
 };
}
const straw=new T.Color(0xf3d883),gold=new T.Color(0xe8971d),burnt=new T.Color(0x43210d);
export function serving(kind,browning=0){
 const n=clamp(Math.round(browning*10),0,23);
 const key='side-'+kind+'-'+n;
 if(prefabs.has(key))return prefabs.get(key).clone();
 const g=node();
 const color=straw.clone().lerp(gold,Math.min(n/10,1)).lerp(burnt,clamp((n-10)/12,0,1));
 if(kind==='fries'){
  for(let j=0;j<27;j++){
    const size=.029+roll(j*13)*.015;
    const a=roll(j*157+51)*pi*2;
    const f=box(g,Math.sin(a)*.136,.038+.013*Math.floor(j/3),Math.cos(a)*.166,size,size,.233+.12*roll(j*22+3),
     mat(color.clone().multiplyScalar(.81+.3*roll(j*6)).getHex(),.34),.007);
    f.rotation.set(.46*roll(j*17),a+pi/3,.76*j);
  }
 }else if(kind==='rings'){
  for(let i=0;i<10;i++){
    const a=i*2.4;
    const o=rim(g,Math.sin(a)*.142,.038+.016*i,Math.cos(a)*.157,.11,.029,mat(color.getHex(),.46),26);
    o.rotation.x+=Math.sin(i*2.14)*.22;
  }
 }else if(kind==='corn'){
   const o=node(g,0,.113,0);o.rotation.z=pi/2;
   disc(o,0,0,0,.096,.446,0xebbd71);
   scatter(o,cached('kernel',()=>new T.SphereGeometry(1,6,4)),mat(color.getHex(),.35),252,(i,ob)=>{
    const a=i*tau/18;
    ob.position.set(Math.sin(a)*.1,(Math.floor(i/18)-6.5)*.033,Math.cos(a)*.1);
    ob.scale.set(.023,.019,.024);
   });
 }else if(kind==='salad'){
   disc(g,0,.025,0,.248,.051,0xd7d7c8);
   leaf(g,7);tomato(g);
 }else{
   const red=kind==='cola',tint=({cola:0xaa3021,tea:0x2d5468,orange:0xe66e16,lemon:0x208870})[kind];
   lathe(g,[[0,.11],[.02,.115],[.352,.148],[.36,.14]],tint??0xe4a519);
   disc(g,0,.195,0,.142,.095,0xf9eaca);
   disc(g,0,.364,0,.156,.032,0xf6eee5);rim(g,0,.382,0,.13,.008,0xe2d5bc);
   disc(g,.03,.45,0,.014,.184,red?0xe93828:0x2b9867).rotation.z=-.2;
 }
 prefabs.set(key,g);return g.clone();
}
