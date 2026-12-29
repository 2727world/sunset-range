import * as T from 'three';
import {rail,shoulderZ,gateZ,backRail} from '../core/pressure.js';
import {roll} from '../core/catalog.js';
import {carpentry} from './carpentry.js';

const pi=Math.PI;
const oak=0x80472b,milk=0xffe3ac,iron=0x394044,straw=0xe6b853,cedar=0xb37443;
function silt(g,m,f){
 // A path of bare earth at the gate, trampled bays, tractor ruts and
 // wet soil. Local XZ coordinates follow the same posts as the animals.
 const ground=new T.MeshStandardMaterial({color:0xffffff,roughness:.96});
 const gate={value:m.gate},grass={value:new T.Color(f.tint).multiplyScalar(.56)},rain={value:0};
 ground.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{gate,grass,rain});
  s.vertexShader='varying vec2 earth;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   earth=vec2(position.x,-position.y);`);
  s.fragmentShader=`
  varying vec2 earth;uniform float gate,rain;uniform vec3 grass;
  float grit(vec2 x){
   vec3 p=fract(vec3(x.xyx)*vec3(.1031,.11369,.13787));
   p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);
  }
  float humus(vec2 x){
   vec2 n=floor(x),d=fract(x);d=d*d*(3.-2.*d);
   return mix(mix(grit(n),grit(n+vec2(1.,0.)),d.x),
    mix(grit(n+vec2(0.,1.)),grit(n+vec2(1.)),d.x),d.y);
  }
  `+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 q=earth;
   float p=humus(q*.47)*.54+humus(q*1.42)*.24+humus(q*6.3)*.14+.08*grit(floor(q*33.));
   float drive=abs(q.x-gate+sin(q.y*.56)*.63);
   float used=1.-smoothstep(.7,4.1,drive-1.77*p);
   used*=1.-smoothstep(-5.,4.,q.y);
   used=max(used,1.-smoothstep(-7.,-4.,q.y+p));
   float siding=min(abs(abs(q.x)-10.5),abs(q.y-10.52));
   float field=smoothstep(10.8,11.3,max(abs(q.x),abs(q.y+.67)-.67));
   used=max(used,(1.-smoothstep(.21,1.29,siding))*.62)*(1.-field);
   float r=abs(q.x-15.3-.053*q.y);
   float road=1.-smoothstep(1.52,2.19,r+p*.82);
   used=max(road,used);
   float print=.17*(1.-smoothstep(.095,.19,abs(r-.84)))*(.67+.33*sin(q.y*31.));
   float sand=clamp(smoothstep(.12,.86,used+.74-p*1.23),0.,1.);
   vec3 moss=mix(vec3(.076,.159,.032),grass,.19+humus(q*.26)*.81);
   vec3 clay=mix(vec3(.193,.072,.031),vec3(.526,.289,.13),p);
   vec3 ground=mix(moss,clay,sand);
   ground*=.48+.8*p+.27*(grit(floor(q*81.))-.47)-print;
   ground*=1.-.19*exp(-2.3*siding*siding);
   ground*=1.-rain*(.12+sand*.27);
   diffuseColor.rgb*=ground;`);
 };
 const plane=new T.Mesh(new T.PlaneGeometry(170,170),ground);
 plane.rotation.x=-pi/2;plane.receiveShadow=true;g.add(plane);
 return rain;
}

function splitRail(b,x,z,u,w,k,lower=false){
 for(let i=0;i<=k;i++){
  const a=x+(u-x)*i/k,c=z+(w-z)*i/k,y=lower?.83:1.32;
  b.post(a,y*.5,c,.197,y,.197,oak);
  b.taper(a,y-.008,c,.189,.105,.189,0xefc583);
  if(i===k)continue;
  for(const level of lower?[.31,.653]:[.347,.742,1.121]){
   b.span([a,level,c],[a+(u-x)/k,level+.013,c+(w-z)/k],.111,level>.9?0xe4b279:cedar,true);
  }
  if(!lower)b.post(a,1.11,c,.217,.084,.217,iron);
 }
}
function strawRoll(b,x,z,r,angle){
 const h=r*1.63;
 b.post(x,r,z,r*2,h,r*2,straw,pi/2,angle);
 const sine=Math.sin(angle),cos=Math.cos(angle);
 for(const k of [-1,1]){
  const u=x+sine*h*.5*k,w=z+cos*h*.5*k;
  b.post(u,r,w,r*1.9,.035,r*1.9,0xe3a54c,pi/2,angle);
  for(const q of [.23,.51,.73]){
   b.ring(u+sine*k*.019,r,w+cos*k*.019,2*r*q,2*r*q,.13,0xf6c767,0,angle);
  }
  b.post(x+sine*h*.32*k,r,z+cos*h*.32*k,r*2.041,.052,r*2.041,0xb28541,pi/2,angle);
 }
}
function ranchTrees(b,x,z,i,f){
 const a=roll(i+3057);
 b.taper(x,1.76,z,.485,3.67,.485,0x573b2c);
 if(f.kind==='shade'||i%4===0){
  for(let j=0;j<5;j++){
   const r=3.52-.51*j+a;
   b.taper(x,2+j*.877,z,r,2.32,r,j<2?0x2e563a:j<4?0x497140:0x7f963f,0,j*1.37);
  }
 }else{
  for(let j=0;j<8;j++){
   const u=x+Math.cos(j*2.4)*a*1.88,w=z+Math.sin(j*2.4)*1.65;
   const y=2.59+j*.39+a*.49;
   if(j<4)b.span([x,1.81,z],[u,y,w],.179,0x704f37);
   const r=1.88+1.83*roll(j*142+i);
   b.round(u,y,w,r,r*.92,r,[0x57702c,0x7f9236,0x859739,0x667b2e,0x789137,0x8ea739,0xb3b945,0x9db143][j]);
  }
 }
}
function keeperShed(b,f){
 const wall=f.id==='mesa'?0xd78755:f.kind==='shade'?0x3a7259:0xa93828;
 // Feed store. Glazed fanlight, braced doors, metal ridge, battens.
 const x=-7,z=backRail-5.71;
 b.block(x,1.78,z,9.7,3.56,5.2,wall);
 for(let i=-14;i<15;i++)b.block(x+i*.33,1.73,z+2.61,.06,3.48,.071,0x772d1e);
 for(let j=0;j<2;j++){
  const d=j?1:-1;
  b.block(x+d*4.82,1.81,z+2.667,.17,3.62,.173,milk);
  b.block(x+d*1.31,1.45,z+2.67,2.59,2.9,.142,wall);
  for(const q of [0,2.52])b.block(x+d*q,1.43,z+2.779,.12,2.84,.08,milk);
  for(const h of [.19,2.74])b.block(x+d*1.31,h,z+2.772,2.58,.113,.095,milk);
  b.span([x+d*.15,.24,z+2.78],[x+d*2.47,2.71,z+2.78],.113,milk,true);
  const roof=d*-.245;
  b.block(x,3.96,z-1.53*d,10.6,.19,3.268,0x36565a,roof);
  for(let k=-13;k<14;k++)b.block(x+k*.392,4.072,z-1.55*d,.052,.091,3.222,0x66817b,roof);
 }
 b.block(x,4.43,z,10.64,.153,.395,0x99a798);
 b.block(x,3.34,z+2.821,6.738,.819,.147,0x193e36);
 b.lettering(x,3.34,z+2.904,6.665,.754,f.english,0x16463b,'#ffdf99',0);
 for(let i=0;i<2;i++){
  const u=x+4.32-i*8.61;
  b.block(u,2.14,z+2.67,1.06,1.35,.108,0x323c37);
  for(const q of [-1,0,1]){
   b.block(u+q*.512,2.14,z+2.741,.069,1.36,.085,milk);
   b.block(u,2.14+q*.644,z+2.74,1.1,.066,.085,milk);
  }
 }
}
function woodwork(g,m,f){
 const b=carpentry(g);
 splitRail(b,-rail,backRail,rail,backRail,9);
 // Eating rail on the far side of the boards, with straw spilling into it.
 b.block(0,.271,backRail-.321,14.9,.424,.57,cedar);
 for(let k=0;k<43;k++){
  const x=(k-21)*.339;
  b.round(x,.518,backRail-.293,.734,.33+roll(k*11)*.284,.57,roll(11+k)<.5?straw:0xd79640,0,k*.1);
 }
 b.block(0,.468,backRail-.03,14.94,.103,.059,milk);
 splitRail(b,-rail,rail,rail,rail,8,true);
 for(const d of [-1,1]){
  const x=d*rail,u=m.gate+m.width*d;
  splitRail(b,x,backRail,x,rail,10);
  splitRail(b,x,shoulderZ,u,gateZ,Math.ceil(Math.abs(x-u)/2.88));
  b.post(u,.846,gateZ,.324,1.72,.324,0x994228);
  for(let i=0;i<3;i++)b.post(u,.5+i*.489,gateZ,.33,.142,.33,0xffc44f);
  b.lit(u,1.74,gateZ,.265,.164,.265,0xffd772);
  const way=m.gate+2.55*d;
  // Visual lane markers: not floating arrows or a solid bar across the mouth.
  b.span([way,1.1,backRail],[way,2.661,backRail],.108,oak);
  b.span([way,2.63,backRail],[m.gate,2.63,backRail],.12,cedar,true);
  for(let j=0;j<3;j++){
   const x=m.gate+d*(.55+j*.868);
   b.taper(x,2.416,backRail,.424,.451,.119,j%2?milk:0xec982a,pi,0,d*.054);
  }
  for(let k=0;k<7;k++)strawRoll(b,d*(12.55+roll(k*113)*.4),4.59-k*2.31,.69+.276*roll(k+46),1.49+k*.46);
  for(let j=0;j<9;j++)ranchTrees(b,d*(19+roll(j*72)*5),9-j*4.3,j*10+d,f);
  for(let k=0;k<67;k++){
   const x=d*(11.48+roll(k*31+d)*1.16),z=-6.79-roll(k*59+d)*6.19;
   const size=.15+.39*roll(77*k+82);
   b.round(x,size*.42,z,size*1.4,size,size*1.3,k%3===0?0x6f7f23:0x466222);
   if(k%2===0)b.round(x,size*.921,z,.15,.139,.125,f.kind==='bloom'?0xffb4c9:milk);
  }
  // Long shadows of the tall porch lights at the evening shift.
  for(const z of [-9.32,8.12]){
   b.post(d*11.45,2.11,z,.164,4.22,.164,oak);
   b.block(d*11.45,3.89,z,.61,.104,.646,iron);
   b.lit(d*11.45,3.591,z,.336,.415,.302,0xffdfa4);
   b.block(d*11.45,3.31,z,.459,.146,.416,iron);
  }
  for(let j=0;j<3;j++){
   const x=d*(6.63+j*1.38);
   b.post(x,.267,-13.42,.799,.543,.799,iron);
   b.post(x,.531,-13.42,.824,.091,.824,0x7d989e);
   b.post(x,.536,-13.42,.741,.101,.741,0x469bb4);
  }
 }
 keeperShed(b,f);
 for(let i=0;i<14;i++)ranchTrees(b,i*3.64-21,-24-roll(i)*6,i*211,f);
 // A gate repair kit outside the south fence, a stool and aluminium cans.
 const a=-6.65;
 for(let j=0;j<6;j++)b.block(a+roll(j)*.39,.11+j*.143,12,4.433,.113,.448,cedar,0,.1*roll(j*173));
 b.post(-3.19,.557,12,.649,1.115,.649,0x568382);
 for(const y of [.151,.818,1.097])b.post(-3.19,y,12,.661,.066,.661,iron);
 for(let i=0;i<6;i++)strawRoll(b,2+i*1.92,14.1+Math.sin(i)*.36,.62+i%2*.21,i*.41);
 splitRail(b,-30,17.06,33,17.06,21);
 return b.finish();
}
function stubbleField(g,f){
 const tint=new T.Color(f.tint);
 const colours=[0xeaba68,0xe3ab51,0xc18d45,0xf7d883,0xb2b652,0x9eac4e,0xc8c465],rows=[];
 for(let i=1;i<17900;i++){
  const x=roll(i*19)*52-26,z=roll(i*31)*43-22,outer=Math.abs(x)>10.1||z< -6.35||z>10.11;
  if(Math.abs(x-15.3-.053*z)<1.66||!outer&&roll(i*13)<.65)continue;
  const crop=outer&&z> -5.94;
  const y=crop?.11+roll(i*23)*.31:.019;
  const c=colours[(i%(crop?3:4))+(crop?4:0)];
  rows.push([x,y,z,c,i*3.717]);
 }
 const o=new T.Object3D(),tone=new T.Color();
 const geo=new T.PlaneGeometry(.042,.257);
 const mat=new T.MeshLambertMaterial({side:T.DoubleSide});
 const stubble=new T.InstancedMesh(geo,mat,rows.length);
 rows.forEach(([x,y,z,c,a],i)=>{
  o.position.set(x,y*.457,z);
  if(y<.03)o.rotation.set(-pi/2,a,0,'YXZ');else o.rotation.set(.28,a,.17,'YXZ');
  o.scale.set(.49+roll(i),y<.03?.4+roll(i):y*5,1);
  o.updateMatrix();stubble.setMatrixAt(i,o.matrix);
  stubble.setColorAt(i,tone.set(c).lerp(tint,y>.03?.57:.12));
 });
 stubble.receiveShadow=true;g.add(stubble);
}
export function hurdles(scene,m,f){
 const g=new T.Group();scene.add(g);
 const rain=silt(g,m,f),yard=woodwork(g,m,f);
 stubbleField(g,f);
 const gates=[];
 for(const d of [-1,1]){
  const gate=new T.Group();gate.position.set(m.gate+m.width*d,0,gateZ);g.add(gate);
  const b=carpentry(gate),x=-d*(m.width-.132);
  for(let i=0;i<5;i++)b.span([0,.239+i*.237,0],[x,.239+i*.237,0],.073,0x9d3529);
  for(const k of [0,.5,1])b.post(x*k,.704,0,.085,1.061,.085,0xb14226);
  b.span([0,1.193,0],[x,.243,0],.071,0xa23a26);b.finish();gates.push({gate,d});
 }
 return {update(night,wet,close){
  rain.value=wet;yard.light(night);
  for(const {gate,d} of gates)gate.rotation.y=-d*(1-close)*(pi-.23);
 },dispose(){
  scene.remove(g);
  const mats=new Set();
  g.traverse(o=>{o.geometry?.dispose();if(o.isInstancedMesh)o.dispose();if(o.material)mats.add(o.material)});
  for(const mat of mats){mat.map?.dispose();mat.dispose()}
 }};
}
