import * as T from 'three';
import {node,mesh,mat,rim,disc,box,lathe,cable} from './food.js';
import {batchStatic,canvasMap,tex} from './assets.js';
import {commonGLSL} from './valley.js';
import {fixtures} from '../core/barn.js';
import {clamp,roll} from '../core/catalog.js';

const {PI,sin,cos}=Math;
const green=mat(0x2e6963,.35,.32),tin=mat(0x48535a,.41,.47),brass=mat(0xd89a4d,.29,.58);
const chrome=mat(0xc0c7c5,.27,.67),red=mat(0xbc3c23,.31,.48),ivory=0xffe6b3;
const enamel=mat(0x407c81,.25,.39);
function pool(parent,x,z){
 const uniforms={clock:{value:0},stream:{value:0}};
 const sheet=mesh(parent,new T.PlaneGeometry(1.862,.817,44,22),
  new T.ShaderMaterial({uniforms,side:T.DoubleSide,
   vertexShader:`
    uniform float clock,stream;
    varying vec2 point;
    void main(){
     point=position.xy;
     float d=length(point+vec2(.51,0.));
     vec3 q=position;
     q.z=.005*sin(q.x*8.+clock)*sin(q.y*14.-clock)+stream*.018*sin(52.*d-clock*13.)*exp(-d*3.);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
    }`,
   fragmentShader:commonGLSL+`
    uniform float clock,stream;
    varying vec2 point;
    void main(){
     float d=length(point+vec2(.51,0.));
     float wave=sin(52.*d-clock*13.)*exp(-d*3.);
     float grain=noise2(point*vec2(6.,16.)+clock*.35);
     float light=smoothstep(.54,.86,grain+.14*sin(point.x*17.+clock*.86)+wave*stream*.28);
     float lip=min(.931-abs(point.x),.409-abs(point.y));
     vec3 col=mix(vec3(.035,.192,.174),vec3(.269,.672,.649),.48*grain+.46*light);
     col+=vec3(.49,.68,.66)*(smoothstep(.24,.73,wave)+(1.-smoothstep(.0,.115,d))*grain)*stream;
     col=mix(col,vec3(.485,.813,.755),.55*(1.-smoothstep(.0,.011,lip)));
     gl_FragColor=vec4(col,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`
  }),x,.33,z);
 sheet.rotation.x=-PI*.5;sheet.castShadow=false;
 return (t,y,intensity)=>{sheet.position.y=y;uniforms.clock.value=t;uniforms.stream.value=intensity};
}
function jet(scene,x,z,top,radius){
 const group=node(scene,x,0,z);
 const colour=new T.MeshStandardMaterial({color:0x8ce2e6,emissive:0x154444,transparent:true,opacity:.67,depthWrite:false,roughness:.108,metalness:.16});
 const stream=mesh(group,new T.CylinderGeometry(.85,1,1,15),colour);
 const line=disc(group,radius*.39,0,radius*.59,radius*.14,1,0xc7ffff,6);
 const count=20,drops=new T.InstancedMesh(new T.IcosahedronGeometry(1),colour,count);
 drops.frustumCulled=false;group.add(drops);stream.castShadow=line.castShadow=false;
 const q=new T.Object3D();
 return (time,y,power)=>{
  group.visible=power>.002;if(!group.visible)return;
  line.position.y=stream.position.y=(top+y)*.5;
  stream.scale.set(radius*power,top-y+.007,radius*power);
  line.scale.y=stream.scale.y;line.position.z=radius*.59*power;
  for(let i=0;i<count;i++){
   const phase=(time*(2.92+roll(i*7)*1.16)+i*.493)%1,a=roll(i*193)*2*PI+time;
   const d=(.052+.132*phase)*power;
   q.position.set(d*sin(a),y+phase*(1-phase)*(.29+roll(i*19)*.38)*power,d*cos(a));
   q.scale.setScalar((.009+roll(731*i)*.013)*power);
   q.scale.y*=1.49;q.updateMatrix();drops.setMatrixAt(i,q.matrix);
  }
  drops.instanceMatrix.needsUpdate=true;
 };
}
function levelGlass(g,scene,x,z){
 box(g,x,.765,z+.547,.219,1.068,.048,tin,.008);
 const glass=box(scene,x,.77,z+.585,.166,1.003,.067,
  new T.MeshPhysicalMaterial({color:0xc8efff,transparent:true,opacity:.195,roughness:.09,depthWrite:false}),.026);
 glass.castShadow=false;
 for(const side of [-1,1]){
  box(g,x+side*.096,.77,z+.583,.022,1.058,.064,brass,.005);
  box(g,x,.77+side*.512,z+.576,.237,.032,.066,brass,.005);
 }
 const level=box(scene,x,.26,z+.59,.163,.985,.051,mat(0x42b7c1,.17,.1));
 const cork=box(scene,x,.269,z+.6,.166,.033,.057,0xe88c39,.009);
 const map=canvasMap(128,768,(ctx,w,h)=>{
  ctx.fillStyle='#fcdf9f';ctx.font='bold 59px Georgia';ctx.textAlign='right';ctx.textBaseline='middle';
  for(let i=0;i<=6;i++)ctx.fillText(i*4,116,h-34-i*(h-68)/6);
 });
 const marks=mesh(g,new T.PlaneGeometry(.182,1.061),new T.MeshBasicMaterial({map,alphaTest:.31}),x-.254,.765,z+.534);
 marks.castShadow=false;
 for(let j=0;j<=24;j++){
  box(g,x-.119,.278+j*.0406,z+.611,j%4?.044:.125,j%4?.008:.016,.019,ivory);
 }
 return value=>{
  level.scale.y=Math.max(.001,value);
  level.position.y=.278+.486*value;cork.position.y=.278+.973*value;
 };
}
export function waterHandles(scene){
 const {pumpWell:{x,z},fillTrough:{x:v}}=fixtures;
 const arm=node(scene,x,1.766,z),valve=node(scene,v-.928,1.035,z+.522);
 return {arm,valve,pose(op,t,valveTime=op==='fillTrough'?t:0){
  const pump=op==='pumpWell'?sin(PI*t)**1.36:0;
  const release=clamp(Math.min(valveTime/.32,(1-valveTime)/.24),0,1);
  const ease=release*release*(3-2*release);
  arm.rotation.x=-.048+pump*.748;valve.rotation.z=ease*1.168;
  return {pump,ease};
 }};
}
export function pipework(g,scene){
 const {pumpWell:{x,z},fillTrough:{x:v}}=fixtures;
 disc(g,x,.72,z,.56,1.46,green,42);
 for(const y of [.084,.217,1.317,1.435])rim(g,x,y,z,.556,.035,chrome);
 disc(g,x,1.45,z,.546,.046,tin);
 disc(g,x,1.653,z,.122,.389,green);
 for(const y of [1.51,1.831])disc(g,x,y,z,.149,.046,brass);
 for(let i=0;i<14;i++){
  const a=2*PI*i/14;
  disc(g,x+.471*sin(a),1.481,z+.471*cos(a),.026,.022,brass,6);
 }
 // A working lever pivots on its own pin. Both palm sockets are on
 // the moving crossbar, so the stroke can be reversed at any point.
 const {arm,valve,pose}=waterHandles(scene);
 const oak=new T.MeshStandardMaterial({color:0xecaf6e,map:tex('wood_table'),roughness:.5});
 cable(arm,[[0,0,.117],[0,.082,.288],[0,.049,.658],[0,.027,1.07]],.038,tin);
 disc(arm,0,.027,1.07,.036,.515,oak).rotation.z=PI/2;
 for(const side of [-1,1]){
  disc(arm,.265*side,.027,1.07,.042,.019,brass,18).rotation.z=PI/2;
  disc(arm,.053*side,.027,1.07,.044,.043,tin).rotation.z=PI/2;
 }
 batchStatic(arm,{all:true});
 disc(g,x,1.766,z,.063,.394,chrome).rotation.z=PI/2;
 for(const d of [-1,1])disc(g,x+d*.2,1.766,z,.056,.027,brass,6).rotation.z=PI/2;
 // Well spout, open brass funnel, drain into the storage tank.
 cable(g,[[x,1.665,z],[x-.39,1.655,z],[x-.678,1.629,z+.18],[x-.678,1.48,z+.24]],.062,green);
 disc(g,x-.678,1.475,z+.24,.068,.061,brass);
 const funnel=node(g,x-.678,1.092,z+.24);
 lathe(funnel,[[-.18,.048],[-.16,.057],[-.09,.129],[0,.16],[.017,.151],[-.062,.12],[-.14,.038]],brass,28);
 rim(funnel,0,0,0,.154,.014,chrome);
 disc(funnel,0,-.059,0,.117,.007,0x276566,24);
 cable(funnel,[[0,-.156,0],[0,-.238,0],[.067,-.312,-.02],[.272,-.322,-.12]],.046,tin);
 const gauge=levelGlass(g,scene,x,z);
 for(const q of [-1,1]){
  box(g,v+q*.976,.358,z,.09,.71,.989,tin,.024);
  box(g,v,.358,z+.46*q,1.97,.71,.09,enamel,.021);
  box(g,v,.72,z+.46*q,1.98,.064,.099,chrome,.019);
  box(g,v+q*.965,.72,z,.097,.064,.997,chrome,.022);
  for(const yy of [.13,.607])disc(g,v+.817*q,yy,z+.512,.023,.025,brass,6).rotation.x=PI/2;
 }
 box(g,v,.118,z,1.91,.177,.84,tin);
 const handleX=v-.928,handleY=1.035;
 cable(g,[[x+.46,.647,z],[x+.963,.64,z],[handleX,.677,z],[handleX,1.22,z],[v-.589,1.22,z],[v-.51,1.102,z]],.064,chrome);
 const axle=disc(g,handleX,handleY,z+.26,.047,.537,brass,19);
 axle.rotation.x=PI/2;
 rim(valve,0,0,0,.167,.024,red).rotation.x=0;
 for(let i=0;i<3;i++)box(valve,0,0,0,.024,.323,.026,red,.009).rotation.z=i*PI/3;
 disc(valve,0,0,0,.049,.081,brass,8).rotation.x=PI/2;
 disc(valve,.167,0,.051,.025,.131,red,16).rotation.x=PI/2;
 batchStatic(valve,{all:true});
 const basin=pool(scene,v,z),spout=jet(scene,x-.678,z+.24,1.47,.038),tap=jet(scene,v-.51,z,1.119,.049);
 let water=.35,litres=.5;
 return {arm,valve,step(s,r,p,t,time,dt,initial,stroke=p?.op==='pumpWell'?t:0){
  const {pump,ease}=pose('pumpWell',stroke,p?.op==='fillTrough'?t:0);
  const fraction=initial?1:1-Math.exp(-6.2*dt);
  const demand=Math.min(r.thirst,4,s.waterTank);
  const rise=4*clamp((stroke-.18)*1.42,0,1);
  const used=p?.op==='fillTrough'?demand*clamp((t-.12)*1.46,0,1):0;
  litres+=(clamp((s.waterTank+rise-used)/24,0,1)-litres)*fraction;
  water+=(.597-.329*(r.thirst-used)/Math.max(1,s.herd.length)-water)*fraction;
  gauge(litres);
  basin(time,water,ease);tap(time,water,ease);spout(time,1.041,clamp(pump*1.52,0,1));
 }};
}
