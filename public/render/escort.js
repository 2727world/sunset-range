import * as T from 'three';
import {node,oval} from './food.js';
import {batchStatic} from './assets.js';
import {incident,spot} from '../core/escort.js';
import {heightAt} from '../core/range.js';
import {roll} from '../core/catalog.js';

function quail(parent,i){
 const root=node(parent),body=node(root);
 const breast=i%2===0?0xb0875e:0x816e4b;
 oval(body,0,0,0,.096,.105,.184,breast,12);
 oval(body,0,.028,-.021,.094,.092,.164,0x5f4b38,12);
 oval(body,0,.065,.128,.072,.074,.077,0x42372d,11);
 oval(body,0,.039,.166,.055,.045,.047,0xeaedcc,10);
 oval(body,0,.069,.216,.027,.024,.045,0xc49a48,9);
 oval(body,0,.024,-.18,.067,.039,.097,0x3f352e,9);
 for(const sign of [-1,1]){
  oval(body,.058*sign,.089,.168,.009,.011,.011,0x1d170e,7);
  oval(body,.047*sign,.046,.162,.016,.012,.041,0xf9e2af,8);
 }
 batchStatic(body,{all:true});
 const wings=[-1,1].map(sign=>{
  const arm=node(root,sign*.054,.03,.027);
  oval(arm,.079*sign,.016,-.02,.143,.034,.104,0x977048,10);
  for(let j=0;j<6;j++){
   const tip=oval(arm,(.194+j*.012)*sign,.004,-.109+j*.031,.109,.013,.025,j===3?0xb39168:0x4c3826,7);
   tip.rotation.y=sign*(.52-j*.062);
  }
  batchStatic(arm,{all:true});return arm;
 });
 return {root,wings};
}
function clover(parent){
 const root=node(parent);
 for(let i=0;i<92;i++){
  const a=i*2.4,d=.22+1.54*roll(i*7.34),x=d*Math.cos(a),z=d*Math.sin(a);
  const r=.096+.036*roll(i*53.54),h=.17+roll(i*71.2)*.33;
  oval(root,x,h*.26,z,r*1.88,h*.7,r*1.4,[0x548329,0x759f3f,0x87ae39][i%3],7);
  if(i%3)continue;
  oval(root,x,h*.65,z,.016,h*.59,.012,0x508013,6);
  for(let j=0;j<5;j++)oval(root,x+.062*Math.cos(j*1.257),h+.02,z+.062*Math.sin(j*1.257),.059,.04,.059,i%2?0xf3be47:0xf4e5b4,6);
  oval(root,x,h+.046,z,.044,.036,.044,0xa86e31,7);
 }
 batchStatic(root,{all:true});return root;
}
export function covey(stage){
 const group=node(stage.scene),birds=Array.from({length:8},(_,i)=>quail(group,i)),brush=clover(group);
 return (p,motion)=>{
  const d=p.drive;
  group.visible=d?.phase==='trail';
  if(!group.visible)return;
  const active=incident(d),last=d.stops[d.passed-1];
  const e=last?.kind==='birds'&&p.time-last.at<5.3?last:active;
  brush.visible=active?.kind==='grass'&&active.atDistance-d.along<35;
  if(brush.visible){
   const v=spot(d,active.atDistance,active.side*8.4);
   brush.position.set(v.x,heightAt(v.x,v.z),v.z);
  }
  for(const [i,{root,wings}] of birds.entries()){
   root.visible=e?.kind==='birds'&&Math.abs(e.atDistance-d.along)<40;
   if(!root.visible)continue;
   const t=Math.max(0,(e.at==null?0:p.time-e.at)-i*.044);
   root.visible=t<5.3;
   const launch=spot(d,e.atDistance+5.4+Math.sin(6.12*i)*4.91,
    e.side*(2.1+2.64*Math.cos(i*2.51)));
   const a=Math.atan2(d.u,d.w)+e.side*(.45+.89*roll(i*67+5));
   const fast=4.49+roll(55*i)*4.81;
   const x=launch.x+t*fast*Math.sin(a),z=launch.z+t*fast*Math.cos(a);
   const h=heightAt(launch.x,launch.z)+.25+(1-Math.exp(-t*.98))*(2.97+1.04*(i%4))+t*.65;
   root.position.set(x,Math.max(h,heightAt(x,z)+.18),z);
   root.rotation.set(-.42*Math.exp(-t*.83),a,.064*Math.cos(2*t+i),'YXZ');
   const flap=t>0?motion?.07+.89*Math.sin((28+i*.62)*t):.08:-1.42;
   wings[0].rotation.z=-flap;wings[1].rotation.z=flap;
  }
 };
}
// Soft particles trail the back hooves. A point belongs to one finished
// stride. It stays behind in the air, never dragged along with the ox.
export function trailDust(stage){
 const cap=128,geo=new T.BufferGeometry(),motes=Array.from({length:cap},()=>({until:0}));
 const pos=new T.BufferAttribute(new Float32Array(cap*3),3),age=new T.BufferAttribute(new Float32Array(cap),1);
 geo.setAttribute('position',pos);geo.setAttribute('age',age);
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{scale:{value:1}},
  vertexShader:`attribute float age; uniform float scale; varying float life;
  void main(){
   vec4 v=modelViewMatrix*vec4(position,1.0);
   gl_Position=projectionMatrix*v;
   gl_PointSize=clamp(scale*(.203+.362*age)/max(.1,-v.z),1.,86.);
   life=age;
  }`,
  fragmentShader:`varying float life;
  void main(){
   vec2 d=gl_PointCoord*2.-1.;
   float f=1.-smoothstep(.07,.99,dot(d,d));
   float a=f*(1.-life)*.21;
   gl_FragColor=vec4(vec3(.73,.492,.263),a);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`});
 const cloud=new T.Points(geo,m);cloud.frustumCulled=false;stage.scene.add(cloud);
 let next=0,last=-1,at=-1;
 return (s,moving)=>{
  const p=s.outing;
  cloud.visible=moving&&s.weather!=='rain'&&s.weather!=='frost'&&!!p.drive;
  if(!cloud.visible)return;
  if(p.time<last||p.drive.at!==at){for(const q of motes)q.until=0;last=-1;at=p.drive.at}
  if(p.time-last>.076){
   last=p.time;
   for(const v of p.herd){
    if(v.speed<1.23||roll(v.id+Math.floor(p.time*11)*271)<.498)continue;
    const q=motes[next++%cap],sway=(next%2?1:-1)*.28;
    q.x=v.x-.73*Math.sin(v.angle)+sway*Math.cos(v.angle);q.z=v.z-.73*Math.cos(v.angle)-sway*Math.sin(v.angle);
    q.y=heightAt(q.x,q.z)+.135;q.t=p.time;q.until=q.t+.67;
   }
  }
  let n=0;
  for(const q of motes)if(q.until>p.time){
   const t=(p.time-q.t)/.67;
   pos.setXYZ(n,q.x+t*.39,q.y+t*.44,q.z+t*.16);age.setX(n++,t);
  }
  geo.setDrawRange(0,n);pos.needsUpdate=age.needsUpdate=true;
  m.uniforms.scale.value=Math.min(1160,innerHeight*(devicePixelRatio||1));
 };
}
// Keep the lateral controls aligned with the picture, even while a
// rider turns through 180 degrees to bring a straggler back.
export function driveView(stage,p,seat,a,dt,motion,snap){
 const d=p.drive,my=p.riders[seat],cam=stage.camera;
 const narrow=a<1,gate=d.phase==='gather';
 const dir=gate?Math.atan2(my.x,my.z-29.8):Math.atan2(d.u,d.w);
 const along=new T.Vector3(Math.sin(dir),0,Math.cos(dir)),right=new T.Vector3(-along.z,0,along.x);
 const focus=incident(d),loose=focus?.at!=null&&focus.kind!=='birds';
 const group=p.herd.map(v=>new T.Vector3(v.x,heightAt(v.x,v.z),v.z));
 const rider=new T.Vector3(my.x,heightAt(my.x,my.z),my.z);
 const centre=group.reduce((q,v)=>q.addScaledVector(v,1/group.length),new T.Vector3());
 const look=centre.clone().lerp(rider,gate?.3:.23);
 if(loose)look.lerp(group[focus.index],.25);
 let radius=0,spread=0;
 for(const v of [rider,...group]){
  const dif=v.clone().sub(look);
  radius=Math.max(radius,-dif.dot(along));
  spread=Math.max(spread,Math.abs(dif.dot(right))-.25*dif.dot(along));
 }
 const extra=Math.min(11,Math.max(0,spread-3.65));
 const space=narrow?Math.max(10.37,(spread+2.31)/a*1.25):Math.max(7.73,5+extra*.49);
 const horiz=Math.min(46,gate?space+7.2:space+Math.min(radius,11));
 const lift=gate?10.31:narrow?6.46+extra*1.16:4.08+extra*.81;
 look.y+=.41;
 const goal=look.clone().addScaledVector(along,-horiz).addScaledVector(right,gate?.32:1.13);
 goal.y+=lift;
 const alpha=snap||!motion?1:1-Math.exp(-dt*4.21);
 goal.y=Math.max(goal.y,heightAt(goal.x,goal.z)+3.4);
 for(let i=1;i<9;i++){
  const f=i/9;
  const y=heightAt(look.x+f*(goal.x-look.x),look.z+f*(goal.z-look.z))+.57;
  goal.y=Math.max(goal.y,look.y+(y-look.y)/f);
 }
 stage.target.lerp(look,alpha);cam.position.lerp(goal,alpha);
 cam.fov=narrow?62:53;cam.lookAt(stage.target);
}
