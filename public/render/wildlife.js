import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {blob,loadModel} from './assets.js';
import {node} from './food.js';
import {clamp} from '../core/catalog.js';
import {heightAt,dist} from '../core/range.js';
import {wildlife,kinds,behavior} from '../core/wildlife.js';
import {wrapAngle} from '../core/steering.js';

const {sin,cos,PI}=Math;
const unit=n=>clamp(n,0,1);
const feet=[['L',-1],['R',1]];

// A small fixed pool of paired impressions. Distance travelled, not elapsed
// render frames, determines stride. Each species adds a single draw call.
function prints(scene,id,contour){
 const pieces=[];
 function pad(x,z,w,h,angle=0){
  const sole=new T.CircleGeometry(1,10).rotateX(-PI/2).scale(w,1,h).rotateY(angle).translate(x,0,z);
  pieces.push(sole);
 }
 for(const [,sign] of feet){
  const off=(id==='Fox'?.071:.088)*sign,fore=id==='Hare'?0:sign*.132;
  if(id==='Fawn')for(const s of [-1,1])pad(off+s*.031,fore,.023,.07,-s*.14);
  if(id==='Hare'){pad(off,.094,.037,.092,sign*.14);pad(off*.51,-.087,.029,.04)}
  if(id==='Fox'){
   pad(off,fore-.026,.053,.044);
   for(let i=0;i<4;i++)pad(off+.038*(i-1.5),fore+.041-.027*Math.abs(i-1.5),.015,.021,(1.5-i)*.23);
  }
 }
 const material=new T.MeshBasicMaterial({color:0x51381f,transparent:true,opacity:.63,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
 const count=12,m=new T.InstancedMesh(mergeGeometries(pieces),material,count);
 for(const g of pieces)g.dispose();
 m.count=0;m.frustumCulled=false;scene.add(m);
 const dummy=new T.Object3D(),gap=id==='Hare'?.42:id==='Fox'?.51:.72;
 let cursor=0,x,z,last=-1;
 return (v,p,watch,lens)=>{
  if(p.time<last||x==null||Math.hypot(x-v.x,z-v.z)>7){
   m.count=cursor=0;x=v.x;z=v.z;
  }
  last=p.time;
  let d=Math.hypot(x-v.x,z-v.z);
  while(d>gap){
   const a=Math.atan2(v.x-x,v.z-z);
   dummy.position.set(x,heightAt(x,z)+.023,z);
   dummy.rotation.y=a;contour(dummy,x,z,a);dummy.updateMatrix();
   m.setMatrixAt(cursor,dummy.matrix);cursor=(cursor+1)%count;
   m.count=Math.min(count,m.count+1);m.instanceMatrix.needsUpdate=true;
   x+=gap*sin(a);z+=gap*cos(a);d-=gap;
  }
  m.visible=!lens&&!!m.count;
  material.color.set(watch?0xffd389:0x3b2d18);
  material.opacity=watch?.69+.17*cos(p.time*3):.57;
 };
}
function rabbit(q,g,t,pace,run,step){
 const {act:a}=q;
 const hop=pace*Math.max(0,sin(step));
 const lift=.74*a-.18*hop*cos(step);
 // Hocks pivot under the rump while the chest and paws come off the ground.
 g.Hare.rotation.x=-lift;
 g.Hare.position.set(0,.166*(1-cos(lift))+.131*sin(lift)+hop*(.073+.096*run),.166*sin(lift)-.131*(1-cos(lift)));
 g.Neck.rotation.x=.29*lift+.11*sin(t*4.1);
 g.Head.rotation.x=.68*lift+.065*sin(t*7.1)+.13*(1-a);
 g.Head.rotation.y=.29*sin(t*1.51)+.1*sin(t*2.32);
 g.Tail.rotation.x=.33*sin(t*8)+.43*hop;
 for(const [k,s] of feet){
  g['Ear'+k].rotation.x=lift-.28+.27*a+.096*cos(t*4.7+s)+.32*run*cos(step)-.29*run;
  g['Ear'+k].rotation.z=s*(.14+.11*sin(t*4.3+s));
  g['Ear'+k].rotation.y=s*.27*sin(t*4.4);
  g['Fore'+k].rotation.x=.51*a-.45*sin(step+.72)*pace+.11*s*a;
  g['Rear'+k].rotation.x=lift+.76*pace*sin(step-.36);
 }
}
function upright(q,g,id,t,pace,run,step){
 const {act:a,bounce:jump}=q,fox=id==='Fox';
 const grazing=fox?0:a,pounce=fox&&q.watch?(((q.v.phase/wildlife.Fox.span-.35)/.43*2)%1):0;
 const bow=fox?Math.max(0,sin(pounce*PI*4))*(1-jump)*a:0;
 const turn=fox?jump*clamp((pounce-.483)*4,-1,1):0;
 const stride=sin(step),body=g[id];
 body.position.y=.016*pace*cos(step*2)+.064*run*(1+stride)+.518*jump-.043*bow;
 body.position.z=fox?.148*turn:0;
 body.rotation.x=.065*run*sin(step-.27)+turn*.91+.24*bow;
 g.Neck.rotation.x=grazing*1.75+.034*sin(t*4.5)+.078*pace*stride+bow*.45+.49*jump;
 g.Head.rotation.x=-grazing*.55+.07*sin(t*3.12)+.19*pace+.32*jump;
 g.Head.rotation.y=(.26*sin(t*1.22)+.13*sin(t*2.73))*(1-.72*a);
 g.Head.rotation.z=(1-pace)*.054*sin(t*2.42);
 g.Tail.rotation.x=fox?.21+.15*sin(t*3.6)+.27*pace+.42*jump:.12+.21*cos(t*5.31)+run*1.23;
 g.Tail.rotation.y=(fox?.25:.42)*sin(t*(fox?2.67:5.4));
 for(const [k,s] of feet){
  const front=step+(s<0?0:PI-run*2.29);
  const back=front+PI-.42*run;
  g['Fore'+k].rotation.x=(.48+.25*run)*sin(front)*pace-.7*jump+.23*bow;
  g['KneeFore'+k].rotation.x=.65*Math.max(0,cos(front))*pace+1.53*jump+.59*bow;
  g['Rear'+k].rotation.x=.56*sin(back)*pace+.54*jump;
  g['KneeRear'+k].rotation.x=-.8*Math.max(0,-cos(back))*pace-.46*jump;
  g['Ear'+k].rotation.z=s*.16*cos(t*2.67+s);
  g['Ear'+k].rotation.y=.37*sin(t*3.81+s)+.2*s*sin(t*.91);
  g['Ear'+k].rotation.x=.13*cos(t*2.17+s)-run*.56+grazing*.16;
 }
}
function drake(q,g,t,pace,run){
 const a=q.act;
 g.Drake.rotation.x=.047*sin(t*3)+a*.94;
 g.Drake.rotation.z=.041*sin(t*4.38);
 g.Drake.position.y=.008*sin(t*2.8)+.014*a;
 g.Neck.rotation.x=.09*sin(t*4)+a*.54+.33*pace;
 g.Head.rotation.x=.092*sin(t*2.55)+a*.29-.17*pace;
 g.Head.rotation.y=.62*sin(t*1.87)*(1-a);
 g.Tail.rotation.x=.23*sin(t*(a?11.8:4))+.2*a;
 g.Tail.rotation.y=.23*cos(t*5.29);
 for(const [k,s] of feet){
  g['Foot'+k].rotation.x=s*(.83+.51*pace)*sin(t*(6+3.2*run));
  g['Wing'+k].rotation.z=s*(.05+.21*run+.12*a);
  g['Wing'+k].rotation.x=.05*cos(t*4)+run*.61*cos(t*18);
 }
}
export class Wilds{
 constructor(scene,U,contour){
  this.animals={};this.U=U;this.scene=scene;this.contour=contour;
  this.load();
 }
 load(){
  if(this.state==='loading'||this.state==='ready')return;
  this.state='loading';
  loadModel('wildlife').then(source=>{
   for(const id of kinds){
    const root=node(this.scene),model=source.getObjectByName(id).clone(),g={};
    root.add(model);model.traverse(o=>{if(!o.isMesh&&o.name)g[o===model?id:o.name.slice(id.length)]=o});
    const wet=id==='Drake';
    const shadow=wet?null:blob(root,0,.027,0,id==='Hare'?.58:.83,id==='Hare'?.73:1.42,.8);
    root.visible=false;
    this.animals[id]={root,g,step:0,shadow,pace:0,run:0,marks:wet?null:prints(this.scene,id,this.contour)};
   }
   this.state='ready';
  }).catch(()=>{this.state='failed'});
 }
 tick(p,observer,dt,lens,track,reset){
  const U=this.U,t=p.time;
  U.wake.value.w=0;U.sightLine.value.set(0,0,0,0);
  for(const m of U.traces.value)m.set(99,99,0);
  for(const [id,model] of Object.entries(this.animals)){
   const q=behavior(p,id),{root,g,shadow}=model;
   if(!q){root.visible=false;continue}
   const v=q.v,wet=id==='Drake',w=wildlife[id];
   const distance=dist(observer,v);
   root.visible=lens?.wild===id||distance<(lens?18:26);
   model.marks?.(v,p,track===id,lens);
   const snap=reset||!model.last||p.time<model.last||p.time-model.last>1;
   const blend=snap?1:1-Math.exp(-dt*20);
   model.last=p.time;
   root.position.x+=(v.x-root.position.x)*blend;root.position.z+=(v.z-root.position.z)*blend;
   const {x,z}=root.position;
   root.position.y=wet?-.145:heightAt(x,z)+.006;
   root.rotation.y+=wrapAngle(v.angle-root.rotation.y)*blend;
   if(wet){
    U.wake.value.set(x,z,root.rotation.y,root.visible?.29+q.act+.22*v.speed:0);
   }else{
    const i=id==='Hare'?0:id==='Fox'?1:2;
    U.traces.value[i].set(x,z,id==='Hare'?.91:id==='Fox'?.79:.42);
   }
   if(!root.visible)continue;
   model.pace+=(unit(v.speed/w.pace)-model.pace)*blend;
   model.run+=(unit((v.speed-w.pace)/(w.run-w.pace))-model.run)*blend;
   const pace=model.pace,run=model.run;
   model.step+=dt*pace*((id==='Hare'?14:8)+run*8);
   if(wet){drake(q,g,t,pace,run);continue}
   this.contour(root,x,z,root.rotation.y);
   if(id==='Hare')rabbit(q,g,t,pace,run,model.step);
   else upright(q,g,id,t,pace,run,model.step);
   shadow.material.opacity=(1-q.bounce*.75)*.84;
  }
 }
}

const look=new T.Vector3(),aim=new T.Vector3(),frame=new T.Vector3();
export function wildView(stage,p,seat,lens,aspect,swing){
 const id=lens.wild,v=behavior(p,id),w=wildlife[id];
 if(!v)return;
 const {camera:cam}=stage;
 const o=stage.wild.animals[id]?.root,bird=id==='Drake';
 const q=o?o.position:new T.Vector3(v.v.x,bird?-.145:heightAt(v.v.x,v.v.z),v.v.z);
 const target=id==='Fox'?v.bounce*.345:id==='Hare'?v.act*.052:id==='Fawn'?-v.act*.153:0;
 const angle=o?.rotation.y??v.v.angle;
 look.copy(q);look.y+=w.eye+target;
 if(id==='Hare'||id==='Fawn')look.addScaledVector(aim.set(sin(angle),0,cos(angle)),id==='Hare'?.042:.14);
 if(id==='Fox')look.addScaledVector(aim.set(sin(angle),0,cos(angle)),-.051);
 // Stable telephoto framing, with a closer optical pivot for small subjects.
 // World distance and calmness still gate every observation on the host.
 const d=id==='Hare'?2.6:bird?2.91:id==='Fox'?3.39:4.13;
 const angleTo=swing(lens,p,look,angle,d);
 const x=look.x+sin(angleTo)*d,z=look.z+cos(angleTo)*d;
 const base=bird?.53:.23;
 const floor=Math.max(bird?.16:-99,heightAt(x,z)+.46);
 cam.position.set(x,Math.max(floor,look.y+base+d*sin(lens.rise)),z);
 cam.lookAt(look);stage.atm.U.sightLine.value.set(x,z,look.x,look.z);
 const length=cam.position.distanceTo(look);
 const height=w.width/Math.min(1.37,aspect*.87)*(bird?.711:1);
 lens.focus=length;
 lens.fov=clamp(360/PI*Math.atan2(height*.5,Math.max(.37,length*lens.zoom)),6,71);
 cam.fov=lens.fov;
 lens.ready=!!o?.visible;
 lens.clear=lens.ready&&clearLine(stage,p,seat,look);
 // Project the centre of the head as well as the chest. The diving duck
 // is intentionally judged by the tail above the surface.
 if(lens.clear){
  const rig=stage.wild.animals[id].g;
  const part=bird&&v.act>.59?rig.Tail:rig.Head;
  part.getWorldPosition(frame);
  cam.updateMatrixWorld();
  frame.applyMatrix4(cam.matrixWorldInverse);
  const half=Math.tan(lens.fov*PI/360)*-frame.z;
  lens.clear=frame.z<0&&Math.abs(frame.x)<half*aspect*.97&&Math.abs(frame.y)<half*.975;
 }
}
function clearLine(stage,p,seat,to){
 const from=stage.camera.position;
 const dx=to.x-from.x,dz=to.z-from.z,dy=to.y-from.y,den=dx*dx+dz*dz;
 for(let i=1;i<13;i++){
  const u=i/13;
  if(heightAt(from.x+dx*u,from.z+dz*u)>from.y+dy*u-.075)return false;
 }
 function crosses(o,r,h){
  const x=o.x-from.x,z=o.z-from.z,t=(x*dx+z*dz)/den;
  return t>-.02&&t<.999&&Math.abs(x*dz-z*dx)<r*Math.sqrt(den)&&heightAt(o.x,o.z)+h>from.y+dy*t-.033;
 }
 if(crosses(p.dog,.36,.6))return false;
 for(const v of p.herd)if(crosses(v,.72,1.43*(stage.cows.get(v.id)?.ox.scale.y||1)))return false;
 for(let i=0;i<p.riders.length;i++){
  const r=p.riders[i];if(!r)continue;
  if(i!==seat&&crosses(r,.37,r.horse?.mode==='ride'?2.46:1.81))return false;
  if(r.horse&&(i!==seat||r.horse.mode!=='ride')&&crosses(r.horse,.79,1.69))return false;
 }
 return true;
}
