import * as T from 'three';
import {mat,node,mesh,box,lathe,rim,disc} from './food.js';
import {batchStatic,canvasMap,tex} from './assets.js';
import {barrels,finishZ,turnAt,onRing,racing,raceGoal,timeAt} from '../core/barrels.js';
import {heightAt,dist} from '../core/range.js';
import {read,write} from '../core/save.js';
import {clamp,roll} from '../core/catalog.js';

const {PI,sin,cos}=Math,tau=PI*2;
const basic=(color,opacity=1)=>new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:opacity<1,opacity,depthWrite:opacity===1,toneMapped:false});
const stamp=(x,y,z)=>new T.Vector3(x,heightAt(x,z)+y,z);

function casks(scene){
 const oak=new T.MeshStandardMaterial({map:tex('worn_planks'),roughness:.77,color:0xb97946});
 const iron=mat(0x464847,.34,.61),lid=mat(0x643b25,.65),bronze=mat(0xd4ae60,.31,.48);
 const tops=[];
 for(let n=1;n<=3;n++){
  const image=canvasMap(256,256,c=>{
   c.fillStyle=['#c2512f','#1f7868','#25486a'][n-1];c.fillRect(0,0,256,256);
   c.strokeStyle='#f8d595';c.lineWidth=9;c.beginPath();c.arc(128,128,116,0,tau);c.stroke();
   c.fillStyle='#fff2ca';c.font='bold 176px Georgia';c.textAlign='center';c.textBaseline='middle';c.fillText(n,128,134);
  });
  tops.push(new T.MeshBasicMaterial({map:image,toneMapped:false}));
 }
 return barrels.map(({x,z},i)=>{
  const pivot=node(scene,x,heightAt(x,z),z),wood=node(pivot);
  lathe(wood,[[-.04,.315],[.05,.349],[.29,.388],[.53,.394],[.8,.372],[.93,.35]],oak,24);
  for(let j=0;j<24;j++){
   const rib=node(wood);rib.rotation.y=tau*j/24;
   for(const [y,r,angle,h] of [[.146,.367,.154,.27],[.415,.391,.013,.27],[.736,.369,-.131,.388]]){
    box(rib,0,y,r,.007,h,.009,lid).rotation.x=angle;
   }
  }
  disc(wood,0,.915,0,.349,.034,oak,32);
  for(const [h,r] of [[.06,.357],[.278,.393],[.669,.391],[.899,.367]]){
   disc(wood,0,h,0,r,.064,iron,32);
   for(let j=0;j<10;j++){
    const a=j*tau/10;
    const nail=disc(wood,r*sin(a),h,r*cos(a),.013,.011,bronze,8);
    nail.rotation.set(PI/2,a,0,'YXZ');
   }
  }
  rim(wood,0,.937,0,.34,.011,bronze,32);
  disc(wood,0,.468,0,.405,.197,0xfce5ac,32);
  batchStatic(wood,{all:true});
  const emblem=mesh(pivot,new T.CircleGeometry(.294,40),tops[i],0,.943,0);emblem.rotation.x=-PI/2;
  const halo=mesh(pivot,new T.RingGeometry(.58,.69,48),basic(0xffde88,.87),0,.054,0);
  halo.rotation.x=-PI/2;halo.castShadow=false;
  return {pivot,emblem,halo,label:tops[i]};
 });
}
function line(root){
 const row=node(root);
 for(let i=-12;i<12;i++)for(let j=0;j<2;j++){
  const x=(i+.5)*.316,z=finishZ+(j-.5)*.25;
  box(row,x,heightAt(x,z)+.021,z,.316,.016,.25,(i+j)%2?0xfff3cf:0x303f38);
 }
 for(const side of [-1,1]){
  const x=side*3.85;box(row,x,.04,finishZ,.17,.018,1.37,0xd7502a);
  for(let j=0;j<3;j++)box(row,x+side*(j+1)*.28,.036,finishZ,.12,.018,1.02-.26*j,0xffd77d);
 }
 batchStatic(row,{all:true});
}
function arrowhead(size){
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute([-.84,0,-.84,0,0,-.256,.84,0,-.84,0,0,1.12],3));
 g.setIndex([0,1,3,1,2,3]);return g.scale(size,1,size);
}
function dots(root,color,count,size,cross=false){
 const geometry=cross?arrowhead(size):new T.CircleGeometry(size,10).rotateX(-PI/2);
 const m=new T.InstancedMesh(geometry,basic(color,.86),count);
 m.count=0;m.frustumCulled=false;root.add(m);
 const d=new T.Object3D();
 return (list,level=.071)=>{
  m.count=Math.min(count,list.length);
  for(let i=0;i<m.count;i++){
   const {x,z,yaw=0,weight=1}=list[i];
   d.position.set(x,heightAt(x,z)+level,z);d.rotation.y=yaw;
   d.scale.set(weight,cross?.27:1,weight);d.updateMatrix();m.setMatrixAt(i,d.matrix);
  }
  m.instanceMatrix.needsUpdate=true;
 };
}
function markerPath(id){
 const guide=[],add=(a,b)=>{
  const n=Math.floor(dist(a,b)/.87);
  for(let j=1;j<n;j++)guide.push({x:a.x+(b.x-a.x)*j/n,z:a.z+(b.z-a.z)*j/n,weight:.66});
 };
 let prev={x:0,z:finishZ};
 for(let i=0;i<3;i++){
  const turn=turnAt(id,i);
  add(prev,onRing(turn,0));
  for(let j=0;j<=18;j++)guide.push(onRing(turn,j/18*turn.arc));
  prev=onRing(turn,turn.arc);
 }
 add(prev,{x:0,z:finishZ});return guide;
}
// Replays are local visual aids, sampled at most 12.5 times a second.
// The authoritative result and splits are independent of a saved path.
function ghost(root){
 const path=dots(root,0x7de9eb,201,.08);
 const runner=node(root);
 const light=basic(0x75f8ff,.83);
 mesh(runner,new T.OctahedronGeometry(.218),light,0,.54,0).scale.y=1.49;
 mesh(runner,new T.RingGeometry(.239,.323,22),light,0,.06,0).rotation.x=-PI/2;
 let recording,prior,stampId,cursor;
 return (p,r,q,reset)=>{
  const key='clover-'+q.id,sig=q.at+'/'+q.id;
  if(stampId!==sig||reset){
   stampId=sig;recording=[];cursor=0;prior=read(key);
   const samples=prior?.samples;
   if(!Number.isInteger(prior?.time)||!Array.isArray(samples)||samples.length<5||samples.length>1500||
     !samples.every(a=>Array.isArray(a)&&a.length===3)||!samples.every(([t,x,z],i)=>Number.isFinite(t)&&t>=0&&t<=prior.time&&(!i||t>samples[i-1][0])&&
      Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x)<40&&Math.abs(z)<35))prior=null;
   path(prior?prior.samples.flatMap((a,i)=>i%Math.ceil(samples.length/190)?[]:[{x:a[1],z:a[2]}]):[],.087);
  }
  const now=timeAt(p,q);
  if(q.mode==='ready')recording=[[0,r.x,r.z]];
  if(recording?.length&&q.mode==='run'&&now-recording.at(-1)[0]>=8&&recording.length<1499){
   recording.push([now,Math.round(r.x*100)/100,Math.round(r.z*100)/100]);
  }
  if(q.result&&recording){
   if(recording.length>4&&now>recording.at(-1)[0]&&(!prior||prior.time>now)){
    recording.push([now,r.x,r.z]);write(key,{time:now,samples:recording});
   }
   recording=null;
  }
  runner.visible=!!prior&&q.mode==='run'&&now<=prior.time;
  if(runner.visible){
   const h=prior.samples;
   while(cursor<h.length-2&&h[cursor+1][0]<now)cursor++;
   const [t,x,z]=h[cursor],[end,a,b]=h[cursor+1];
   const f=clamp((now-t)/(end-t),0,1);
   runner.position.copy(stamp(x+(a-x)*f,.04,z+(b-z)*f));runner.rotation.y=p.time*3;
  }
  return prior?.time;
 };
}
function dust(parent){
 const count=48,mesh=new T.InstancedMesh(new T.IcosahedronGeometry(.11,0),basic(0xe4c389,.34),count);
 mesh.frustumCulled=false;mesh.count=0;parent.add(mesh);
 const d=new T.Object3D(),bits=[];
 let last=0;
 return (r,t,animate,wet)=>{
  if(last>t||t-last>1||!animate)bits.length=0;
  if(animate&&t-last>.029&&r.speed>2.93){
   last=t;
   const a=r.angle,slot=Math.floor(t*60),sign=cos(t*33)>.1?1:-1;
   const x=r.x-.64*sin(a)+.24*sign*cos(a),z=r.z-.64*cos(a)-.24*sign*sin(a);
   for(let i=0;i<2;i++)bits.push({x,z,t,angle:a,side:sign*(.16+roll(slot+i*.79)*.49),seed:slot*11+i*7});
  }
  mesh.material.color.set(wet?0x765035:0xe9c990);
  mesh.material.opacity=wet?.51:.26;
  while(bits.length&&(t-bits[0].t>.53||bits.length>count))bits.shift();
  mesh.count=bits.length;
  for(let i=0;i<bits.length;i++){
   const q=bits[i],u=(t-q.t)/.53;
   const x=q.x+u*(q.side*cos(q.angle)-.63*sin(q.angle)),z=q.z-u*(q.side*sin(q.angle)+.63*cos(q.angle));
   d.position.copy(stamp(x,.06+u*(wet?.38:.54)*(.72+roll(q.seed))*(wet?3.5*(1-u):1),z));
   d.rotation.set(q.seed,u*PI,q.angle);d.scale.setScalar((wet?.58:1)*sin(PI*(.21+.79*u))*(.37+roll(q.seed+41)));
   d.updateMatrix();mesh.setMatrixAt(i,d.matrix);
  }
  mesh.instanceMatrix.needsUpdate=true;
 };
}
export function barrelField(stage){
 const root=node(stage.scene),cask=casks(root),chalk=dots(root,0xffefc4,156,.112),chevrons=dots(root,0xff7316,9,.543,true),shadow=dots(root,0x573521,9,.708,true);
 const dustTrail=dust(stage.scene);
 const local=node(root),next=node(local),replay=ghost(local);
 line(root);
 const circle=mesh(next,new T.RingGeometry(.615,.744,48),basic(0xffe180,.91));circle.rotation.x=-PI/2;
 const stud=mesh(next,new T.CircleGeometry(.196,16),basic(0xffe799));stud.rotation.x=-PI/2;
 const routes={left:markerPath('left'),right:markerPath('right')};
 let last,active=false;
 return (s,r,animated,reset)=>{
  const p=s.outing,q=r.race;
  dustTrail(r,p.time,animated&&r.horse?.mode==='ride',s.weather==='rain');
  root.visible=racing(p);stage.atm.U.barrelsOn.value=Number(root.visible);
  if(!root.visible){active=false;return}
  const watch=q||p.riders.find(v=>v?.race).race;
  const turn=turnAt(watch.id,watch.index);
  for(const [i,b] of cask.entries()){
   const id=(i<2&&watch.id==='left'?1-i:i);
   b.emblem.material=cask[id].label;
   const strike=(i===watch.hit?Math.max(0,1-(p.time-watch.hitAt)*1.83):0);
   b.pivot.rotation.z=.19*strike*sin((p.time-watch.hitAt)*26);
   b.halo.material.color.set(strike?0xff6437:turn?.i===i?0xffce59:id<watch.index?0x59ffc1:0xfef3cf);
   b.halo.scale.setScalar(turn?.i===i?1.66+.071*cos(p.time*8):1.15);
  }
  local.visible=!!q;
  if(!q){active=false;chalk([]);chevrons([]);shadow([]);last=null;return}
  if(last!==q.id||!active){chalk(routes[q.id]);last=q.id}
  stage.bestGhost=replay(p,r,q,reset||!active);active=true;
  const goal=raceGoal(q);
  next.visible=q.mode!=='finish'&&q.mode!=='approach';
  next.position.copy(stamp(goal.x,.103,goal.z));next.scale.setScalar(1+.103*sin(p.time*5.7));
  const arrows=[];
  if(turn){
   for(let i=0;i<7;i++){
    const a=turn.arc*(i+.5)/7;
    if(a<=q.sweep)continue;
    const v=onRing(turn,a),w=onRing(turn,a+.07);
    arrows.push({...v,yaw:Math.atan2(w.x-v.x,w.z-v.z),weight:.84+.15*cos(5*p.time-i)});
   }
  }
  shadow(arrows,.116);chevrons(arrows,.149);
 };
}
export function arenaView(stage,p,r,aspect,dt,close,reset){
 const camera=stage.camera,q=r.race,goal=raceGoal(q);
 const wide=!close,approach=q.mode==='approach';
 const f=reset?1:1-Math.exp(-dt*6.1);
 const a=wide?1.14:1.017;
 const x=wide?0:approach?r.x:r.x*.72+goal.x*.28;
 const z=wide?4.7:approach?r.z-2:r.z*.695+goal.z*.305;
 const target=stamp(x,.61,z);
 if(!stage.ringFocus)stage.ringFocus=target;
 stage.ringFocus.lerp(target,f);
 const range=wide?Math.max(29.1,25.3/aspect):Math.max(16.72,13.3/aspect);
 const d=stage.ringDistance=reset?range:(stage.ringDistance??range)+(range-(stage.ringDistance??range))*f;
 camera.fov=56;
 camera.position.copy(stage.ringFocus);camera.position.y+=d*sin(a);camera.position.z+=d*cos(a);
 camera.lookAt(stage.ringFocus);
}
