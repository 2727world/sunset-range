import {driveView,covey,trailDust} from './escort.js';
import {incident} from '../core/escort.js';
import {nightKit,foldView} from './nightpen.js';
import {tracking} from './tracker.js';
import {bounds,mouth} from '../core/range.js';
import {besidePool,farFromHome,highlands,poolEdge} from '../core/country.js';
import {whichPorch} from '../core/outposts.js';
import {nearFeatures} from '../core/terrain.js';
import {appearance} from '../core/wardrobe.js';
import * as T from 'three';
import {barrelField,arenaView} from './barrels.js';
import {animal} from '../core/wildlife.js';
import {Wilds,wildView} from './wildlife.js';
import {portraitCast,clearPortrait,clearHandler,restorePortrait} from './portrait.js';
import {resetReach,meet,greetView} from './greet.js';
import {blanket,teaView} from './picnic.js';
import {stockMarkers} from './stockwork.js';
import {cutInfo} from '../core/stockwork.js';
import {stockHorse} from './horse.js';
import {mounted,saddleHeight} from '../core/horse.js';
import {throwingDisc} from './disc.js';
import {sky,precipitation} from './valley.js';
import {coat} from './care.js';
import {fieldDetail} from './trail-detail.js';
import {growth,herdDetail} from './herd-detail.js';
import {makeWorker,signal} from './staff.js';
import {makeCow,makeHuman} from './assets.js';
import {collie} from './collie.js';
import {emblemCount} from '../core/muster.js';
import {makeMeadow} from './meadow.js';
import {clamp} from '../core/catalog.js';
import {creek,heightAt,gateTurn,dist,safeTarget} from '../core/range.js';
import {followAngle,wrapAngle} from '../core/steering.js';

const pi=Math.PI,herb=[0xfac768,0x99e3d6,0xf6967c,0xc5b1ff];
function band(parent,r,color,w=.059){
 const m=new T.Mesh(new T.RingGeometry(r-w,r,68),new T.MeshBasicMaterial({color,transparent:true,opacity:.73,depthWrite:false,toneMapped:false,side:T.DoubleSide}));
 m.rotation.x=-pi/2;m.position.y=.046;parent.add(m);return m;
}
function contour(obj,x,z,yaw){
 const c=Math.cos(yaw)*.58,s=Math.sin(yaw)*.58;
 obj.rotation.order='YXZ';
 obj.rotation.x=Math.atan2(heightAt(x-s,z-c)-heightAt(x+s,z+c),1.16);
 obj.rotation.z=Math.atan2(heightAt(x+c,z-s)-heightAt(x-c,z+s),1.16);
}
// Start a portrait on the face side, checking both shoulders for a
// foreground cow (or parked horse) before selecting the viewing angle.
function swing(lens,p,subject,facing,d){
 if(lens.base==null){
  let best=Infinity;
  for(const side of [1,-1])for(const bearing of [1.016,.704,1.36,.38]){
   const a=facing+bearing*side,dx=Math.sin(a),dz=Math.cos(a);
   let cost=Math.abs(bearing-1.016)*.74;
   const obstruction=(o,radius)=>{
    const x=o.x-subject.x,z=o.z-subject.z;
    const fraction=(x*dx+z*dz)/d;
    if(fraction<.022||fraction>1.16)return;
    const side=Math.abs(x*dz-z*dx);
    cost+=Math.max(0,1-side/(radius+.47*(1-fraction)))*(2.7+fraction);
   };
   for(const v of p.herd)if(v.id!==lens.tag)obstruction(v,1.24);
   for(const rider of p.riders)if(rider?.horse)obstruction(rider.horse,1.37);
   if(lens.wild){
    obstruction(p.dog,.64);
    for(const rider of p.riders)if(rider)obstruction(rider,.44);
   }
   const cx=subject.x+d*dx,cz=subject.z+d*dz;
   if(cx<bounds.left+1||cx>creek(cz)+(lens.wild==='Drake'?5:1)||cz<bounds.top+1||cz>30)cost+=lens.wild?4:.8;
   for(const o of nearFeatures(cx,cz))obstruction(o,o.r+1.21);
   if(Math.abs(cz-18.1)<1.46&&Math.abs(cx)>4.6)cost+=2;
   if(cost<best){best=cost;lens.base=a}
  }
 }
 return lens.base+lens.pan;
}
export class Pasture{
 constructor(assets,env){
  this.assets=assets;this.scene=new T.Scene();this.scene.environment=env.texture;this.scene.environmentIntensity=.57;
  this.scene.fog=new T.FogExp2(0xfff0cf,.0076);
  this.camera=new T.PerspectiveCamera(49,1,.073,845);
  this.atm=sky(this.scene);
  const U=this.atm.U;
  this.land=makeMeadow(this.scene,assets,U);this.stockWork=stockMarkers(this.scene);
  this.arena=barrelField(this);
  this.wild=new Wilds(this.scene,U,contour);
  this.rain=precipitation(this.scene);
  this.sun=new T.DirectionalLight(0xffe6b6,3.31);
  this.sun.castShadow=true;this.sun.shadow.mapSize.set(2048,2048);
  const sh=this.sun.shadow;sh.normalBias=.023;sh.bias=-.00018;sh.autoUpdate=false;sh.needsUpdate=true;
  Object.assign(sh.camera,{left:-32,right:32,top:32,bottom:-32,near:.3,far:147});sh.camera.updateProjectionMatrix();
  this.scene.add(this.sun,this.sun.target,new T.HemisphereLight(0xc6e3ff,0xe0ba83,1.31));
  this.ray=new T.Raycaster();this.t=0;this.shadow=-1;this.cows=new Map();this.riders=[];this.horses=[];
  this.target=new T.Vector3();this.ready=false;
  this.dog=collie(this.scene,assets.sheepdog);this.toy=throwingDisc(this.scene);
  this.tracking=tracking(this,U,contour);
  this.way=band(this.scene,.52,0xffe6a1,.092);
  for(let i=0;i<4;i++){
   const human=makeHuman(assets.rancher,i,true);
   this.scene.add(human.root);
   human.halo=band(this.scene,.49,herb[i],.071);human.call=band(this.scene,.83,herb[i],.058);
   this.riders.push(human);
  }
 }
 pickCow(x,y){
  this.ray.setFromCamera({x,y},this.camera);
  let id=null,best=Infinity;
  for(const [tag,cow] of this.cows){
   const hit=this.ray.intersectObject(cow.ox,true).find(q=>q.object.visible&&q.object!==cow.shadow);
   if(hit&&hit.distance<best){best=hit.distance;id=tag}
  }
  return id;
 }
 point(x,y,p){
  this.ray.setFromCamera({x,y},this.camera);
  const ray=this.ray.ray;
  // Find the first hillside in front of the lens, including an uphill
  // click above the horizon. Iterating a horizontal plane skips ridges.
  const pos=new T.Vector3();
  let lo=.04;
  for(let t=.3;t<=490;t+=Math.min(1.07,.28+.024*t)){
   ray.at(t,pos);
   if(pos.y>heightAt(pos.x,pos.z)){lo=t;continue}
   for(let k=0;k<12;k++){
    const m=(lo+t)*.5;ray.at(m,pos);
    if(pos.y>heightAt(pos.x,pos.z))lo=m;else t=m;
   }
   if(pos.x<bounds.left-1||pos.x>creek(pos.z)+2||pos.z<bounds.top-1||pos.z>bounds.bottom+2||
    pos.z>mouth+1&&Math.abs(pos.x)>bounds.pen+2)return;
   return safeTarget(p,pos.x,pos.z);
  }
 }
 project(x,y,z){
  const p=new T.Vector3(x,y+heightAt(x,z),z).project(this.camera);
  return p.z>1||p.z< -1?null:{x:(1+p.x)*.5,y:(1-p.y)*.5};
 }
 step(s,dt,aspect,seat,close,motion,lens,aim){
  restorePortrait(this);
  const U=this.atm.U,p=s.outing,my=p.riders[seat]||p.riders[0];
  const t=this.t+=dt,rain=s.weather==='rain',cold=s.weather==='frost';
  U.uClock.value=motion?t:0;U.uWeather.value=rain||s.weather==='wind'?1:0;
  U.uDusk.value=clamp((Math.abs(s.minute-780)-248)/221,0,.91);
  U.uNight.value=clamp((s.minute-1150)/175,0,.77);
  U.frost.value=Number(cold);U.feed.value.set(Math.min(1,s.grass[0]/75),Math.min(1,s.grass[1]/70));
  this.sun.intensity=rain?1.28:3.19-U.uNight.value*1.9;
  const groundY=heightAt(my.x,my.z);
  this.sun.target.position.set(my.x,groundY,my.z);
  this.sun.position.set(my.x+(s.minute<780?-32:32),groundY+42-21*U.uDusk.value,my.z-26);
  U.uSun.value.subVectors(this.sun.position,this.sun.target.position).normalize();
  this.rain.material.uniforms.altitude.value=groundY;
  this.land.update(s,dt,my,motion,close||!!lens);
  this.sun.color.set(rain?0xcedff7:0xffefce).lerp(new T.Color(0xffb66a),U.uDusk.value);
  if(t-this.shadow>.093){this.sun.shadow.needsUpdate=true;this.shadow=t}
  if(motion)this.land.rotor.rotation.z+=dt*(s.weather==='wind'?1.61:.58);
  this.land.birds(t,!!my.race);this.stockWork(p,seat,lens,t);
  const lift=gateTurn(p);
  for(const {pivot,side} of this.land.gates)pivot.rotation.y=-side*lift;
  this.rain.visible=motion&&(rain||cold)&&(close||!!lens);
  this.rain.material.uniforms.t.value=t;this.rain.material.uniforms.f.value=Number(cold);
  const blend=!this.ready||!motion?1:1-Math.exp(-dt*18);
  const pose=(o,v,ground=true)=>{
   o.position.x+=(v.x-o.position.x)*blend;o.position.z+=(v.z-o.position.z)*blend;
   o.position.y=heightAt(o.position.x,o.position.z);
   const a=v.angle-o.rotation.y;o.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*blend;
   if(ground)contour(o,o.position.x,o.position.z,o.rotation.y);
  };
  U.nMats.value=0;
  for(let i=0;i<4;i++){
   const actor=this.riders[i],r=p.riders[i];
   actor.root.visible=!!r&&(!lens||i!==seat);actor.halo.visible=!!r&&!lens&&!close;
   actor.call.visible=!!r&&!lens&&p.time-r.call<1.12;
   if(!r?.picnic)actor.break?.reset();
   if(!r?.hello)resetReach(actor);
   if(r?.picnic)U.mats.value[U.nMats.value++].set(r.x,r.z,1);
   if(!r){if(this.horses[i])this.horses[i].root.visible=false;continue}
   actor.wear(appearance(s,i));
   pose(actor.root,r,false);
   actor.root.rotation.x=actor.root.rotation.z=0;
   const call=Math.max(0,1-(p.time-r.call));
   if(!r.hello&&!r.picnic&&(!r.horse||r.horse.mode==='stay'||r.horse.mode==='call'))actor.travel(t,dt,heightAt,false,call);
   else{actor.cycle=null;actor.update(t,0,call,!!r.picnic)}
   if(r.horse){
    const h=this.horses[i]??=stockHorse(this.scene,this.assets.horse,i);
    h.step(p,r.horse,actor,dt,t,!lens||i!==seat||!mounted(r),motion,pose);
   }else if(this.horses[i])this.horses[i].root.visible=false;
   if(r.picnic){
    actor.break??=blanket(actor,i);
    actor.break.step(s,r,t,dt,contour,motion);
   }
   for(const m of [actor.halo,actor.call]){
    m.position.copy(actor.root.position);m.position.y+=.076;
   }
   if(actor.call.visible){
    const u=(p.time-r.call)/1.12;
    actor.call.scale.setScalar(1+u*7);actor.call.material.opacity=1-u;
   }
  }
  if(this.hand)this.hand.root.visible=false;
  if(p.helper&&!p.drive&&!p.fold&&!p.muster){
   const h=this.hand??=makeWorker(this.assets.rancher,'cole');
   if(!h.root.parent)this.scene.add(h.root);
   if(!h.visit||h.visit!==s.day||Math.hypot(h.root.position.x-p.helper.x,h.root.position.z-p.helper.z)>8){
    h.visit=s.day;h.cycle=null;
    h.root.position.set(p.helper.x,0,p.helper.z);h.root.rotation.y=p.helper.angle;
   }
   h.root.visible=true;pose(h.root,p.helper,false);
   h.travel(t,dt,heightAt,false,0,true,p.helper.task==='rear'?0:.31);
   signal(h,t,motion?Math.sin(Math.PI*Math.min(1,(p.time-p.helper.call)/1.18))**2:0);
  }
  this.dog.root.visible=!p.muster;
  pose(this.dog.root,p.dog);this.dog.update(p.dog,p.riders[p.dog.seat],p.time,dt,emblemCount(s));
  this.tracking(s,dt,pose,t,!this.ready);
  this.toy(p,this.riders,this.dog,seat,aim,lens);
  this.way.visible=!p.drive&&!p.fold&&!lens&&!my.race&&Math.hypot(my.tx-my.x,my.tz-my.z)>1.72;
  this.way.position.set(my.tx,.16+heightAt(my.tx,my.tz),my.tz);this.way.scale.setScalar(1+.12*Math.cos(t*6.7));
  for(const [id,m] of this.cows)if(!p.herd.some(v=>v.id===id)){
   m.dispose();m.ox.removeFromParent();this.cows.delete(id);
  }
  U.nCrop.value=0;U.nRings.value=0;
  for(const [i,v] of p.herd.entries()){
   const c=s.herd.find(c=>c.id===v.id),key=c.breed;
   let cow=this.cows.get(v.id);
   if(!cow||cow.key!==key){
    if(cow){cow.dispose();cow.ox.removeFromParent()}
    cow=makeCow(this.assets.cattle,c);coat(cow);cow.key=key;this.cows.set(v.id,cow);this.scene.add(cow.ox);
    cow.ox.position.set(v.x,0,v.z);cow.ox.rotation.y=v.angle;
    cow.low=0;cow.stride=0;
   }
   cow.animal=c;growth(cow,c);
   if(cow.coatU)cow.coatU.dust.value=clamp((100-c.clean)/60,0,.9);
   pose(cow.ox,v);
   cow.stride+=dt*(v.speed>.15?Math.max(1,v.speed*.55):1);
   const turn=p.drive&&incident(p.drive);
   const bow=v.munch||v.drinking||!!(turn?.at&&turn.index===i&&turn.kind==='grass'&&v.speed<.7);
   cow.update(cow.stride,Math.min(1.7,v.speed*.57),bow);
   const rig=cow.rig;
   cow.low+=(Number(bow)-cow.low)*(1-Math.exp(-dt*4.8));
   const relaxed=.078+.081*Math.sin(t*1.7+v.id);
   const h=relaxed+(1.04-relaxed)*cow.low+.032*Math.sin(t*5.52+i);
   rig.Head.rotation.x=h;rig.Neck.rotation.x=h*.916;rig.Head.position.y=1.271-Math.max(0,h)*.51;
   rig.Head.position.z=.908+Math.max(0,h)*.11;
   if(!v.speed&&!bow&&dist(v,my)<4.96){
    const a=Math.atan2(my.x-v.x,my.z-v.z)-v.angle;
    rig.Head.rotation.y+=.39*Math.sin(a);
   }
   if(v.field>=0)U.crop.value[U.nCrop.value++].set(v.forageX,v.forageZ,1);
   else if(v.munch)U.crop.value[U.nCrop.value++].set(v.x,v.z,v.graze);
   if(v.drinking&&U.nRings.value<8){
    const f=besidePool(v);
    const ring=U.noses.value[U.nRings.value++];
    if(!f)ring.set(creek(v.z)-.16,v.z,cow.low);
    else {
     const d=Math.max(0,Math.min(poolEdge(f.pool,v.x,v.z)-.31,dist(v,f.pool)-1.44*cow.ox.scale.z))/Math.max(1,dist(v,f.pool));
     ring.set(f.pool.x+(v.x-f.pool.x)*d,f.pool.z+(v.z-f.pool.z)*d,cow.low);
    }
   }
  }
  this.arena(s,my,motion,!this.ready);
  this.wild.tick(p,my,dt,lens,this.track,!this.ready);
  meet(this,s,seat,t,dt);
  if(p.drive){this.covey??=covey(this);this.cloud??=trailDust(this)}
  this.covey?.(p,motion);this.cloud?.(s,motion);
  if(p.fold)this.nightKit??=nightKit(this);
  this.nightKit?.(p,t,dt);
  this.frame(p,my,aspect,seat,close,lens,dt,motion,aim);
  const talk=this.chat&&s.minute<1380&&whichPorch(my);
  if(talk&&talk.owner===this.chat){
   // The porch is an actual scene socket. Frame the keeper in the free
   // space beside the dialogue without altering the stored riding camera.
   const cam=this.camera,a=talk.yaw,u=Math.sin(a),v=Math.cos(a),vertical=aspect<1;
   const beside=aspect*Math.min(.465,421/innerWidth);
   const d=vertical?2.48:1.72,x=.791,z=2.731;
   const over=vertical?0:d*beside*Math.tan(44*pi/360);
   const where=(j,k,h)=>new T.Vector3(talk.x+j*v+k*u,talk.level+.323+h,talk.z+k*v-j*u);
   cam.position.copy(where(x-.16,z+d,1.63));
   cam.fov=vertical?52:44;
   cam.lookAt(where(x+over,z,vertical?.915:1.401));
   cam.updateProjectionMatrix();cam.updateMatrixWorld();
   this.riders[seat].root.visible=false;
   if(this.horses[seat])this.horses[seat].root.visible=false;
  }
  if(lens?.focus){
   const subject=new T.Vector3(0,0,-lens.focus).applyMatrix4(this.camera.matrixWorld);
   clearPortrait(this,portraitCast(this,lens.wild?null:lens.tag),subject);
  }
  if(this.hand?.root.visible&&close&&!lens){
   const who=this.riders[seat].root.position;
   clearHandler(this,this.hand,who.clone().add(new T.Vector3(0,1.26,0)));
  }
  this.land.track(this.camera,close,lens,my.x,heightAt(my.x,my.z),my.z,saddleHeight(p,my.horse));
  fieldDetail(this);
  herdDetail(this.cows,this.camera,lens&&this.cows.get(lens.tag));
  this.scene.fog.color.set(rain?0xc4cace:0xc1deec).lerp(new T.Color(0xffd39c),U.uDusk.value)
   .lerp(new T.Color(0x243954),U.uNight.value);
  if(rain)this.scene.fog.density*=1.34;
  U.haze.value.copy(this.scene.fog.color);U.mist.value=this.scene.fog.density;
  this.atm.m.position.copy(this.camera.position);
  this.ready=true;
 }
 frame(p,my,a,seat,close,lens,dt,motion,aim){
  const cam=this.camera,portrait=a<.94;
  // A single held key sends discrete network poses. Hold the camera in
  // chase mode across those samples and across the -PI / PI seam.
  const turning=Math.abs(wrapAngle(my.angle-(this.lastHeading??my.angle)))>.002;
  this.lastHeading=my.angle;
  const manual=my.heading!=null;
  const input=this.controlYaw!=null;
  const moving=input||my.speed>.18||manual&&turning;
  if(!this.ready){this.sinceStep=1;this.lookHold=0;this.faceForward=false}
  this.sinceStep=moving?0:this.sinceStep+dt;
  this.lookHold=Math.max(0,(this.lookHold||0)-dt);
  const walking=this.sinceStep<.31;
  if(input)this.faceForward=true;
  if(!manual&&!input&&my.speed>.24)this.faceForward=false;
  if(moving&&!this.lookHold){
   this.pan=followAngle(this.pan||0,0,dt,10);
   this.tilt=(this.tilt||0)*Math.exp(-dt*5.5);
   if(Math.abs(this.pan)<.001)this.pan=0;
  }
  const transition=this.ready&&this.wasClose!==close;
  this.wasClose=close;
  this.scene.fog.density=close||lens?.00488:.00163;
  const group=p.herd.filter(v=>v.leader===seat);
  const mine=group.length?group:p.herd;
  const centre=mine.reduce((u,v)=>({x:u.x+v.x/mine.length,z:u.z+v.z/mine.length}),{x:0,z:0});
  const far=dist(my,centre),pen=my.z>17;
  const snap=transition||!!p.drive!==!!this.inDrive||!!p.fold!==!!this.inFold||!!my.race!==this.inArena||!this.ready||!motion||!!lens!==this.lens||!!my.picnic!==(this.resting!=null)||!!my.hello!==(this.browTime!=null);
  if(!my.hello)this.browTime=null;
  if(!my.picnic)this.resting=null;
  this.lens=!!lens;this.inArena=!!my.race;this.inFold=!!p.fold;this.inDrive=!!p.drive;
  const lerp=snap?1:1-Math.exp(-dt*(input||manual?13.6:8.2));
  if(p.drive){
   driveView(this,p,seat,a,dt,motion,snap);
  }else if(p.fold){
   foldView(this,p,seat,a,dt,motion,snap);
  }else if(my.race){
   arenaView(this,p,my,a,dt,close,snap);
  }else if(lens?.wild){
   wildView(this,p,seat,lens,a,swing);
  }else if(lens){
   const model=this.cows.get(lens.tag);
   const q=model.ox.position;
   const d=Math.max(a<1?4.9:3.94,Math.min(15,Math.hypot(q.x-my.x,q.z-my.z)));
   const angleTo=swing(lens,p,q,model.ox.rotation.y,d);
   const x=q.x+Math.sin(angleTo)*d,z=q.z+Math.cos(angleTo)*d;
   const floor=heightAt(x,z);
   const from=new T.Vector3(x,Math.max(floor+.44,
    Math.max(floor+1.26,q.y+.84)+d*.68*Math.sin(lens.rise)),z);
   const target=q.clone();target.y+=model.ox.scale.y*.93;
   const delta=target.clone().sub(from);
   const angle=Math.atan2(delta.x,delta.z);
   const h=Math.atan2(delta.y,Math.hypot(delta.x,delta.z));
   cam.position.copy(from);cam.lookAt(from.x+Math.sin(angle)*Math.cos(h),from.y+Math.sin(h),from.z+Math.cos(angle)*Math.cos(h));
   cam.fov=lens.fov;lens.focus=delta.length();
  }else if(my.hello){
   greetView(this,p,my,a);
  }else if(my.picnic){
   teaView(this,p,my,a);
  }else{
   const ride=saddleHeight(p,my.horse),cut=close&&cutInfo(p,my);
   const fov=close?portrait?62:53:45;
   const yaw=close?(input&&!mounted(my)?this.controlYaw:my.angle-pi):0;
   const seek=p.seek?.seat===seat&&(p.seek.mode!=='home'||p.time-p.seek.at<6)?p.seek:null;
   const outside=farFromHome(my.x,my.z);
   const flight=close&&(aim||(p.dog.seat===seat?p.dog.disc:null));
   const guided=close&&!my.free&&!manual&&p.opened!=null;
   // A destination can frame its porch when we arrive on autopilot.
   // Stopping on foot does not hand the view back to the herd or a mill.
   const auto=close&&!manual&&!input&&!walking&&!this.faceForward&&!this.lookHold&&!this.pan;
   const sideView=guided&&my.drove?clamp((16-my.z)*.19,0,1)*.38:0;
   const porch=auto&&my.drove&&outside&&!seek&&!this.track&&whichPorch(my);
   const wind=auto&&my.drove&&outside&&!seek&&highlands.find(f=>dist(my,f.wind)<8);
   const watch=seek?.mode==='trail'?p.dog:seek?.mode==='follow'?seek.dam:seek?.calf;
   const groupShot=auto&&watch&&seek.mode!=='trail'&&dist(my,watch)<13;
   const watching=auto&&(watch||animal(p,this.track));
   const bearing=porch?porch.yaw+(portrait?.29:.51):wind?Math.atan2(my.x-wind.wind.x,my.z-wind.wind.z)+.69:watching?Math.atan2(my.x-watching.x,my.z-watching.z)+(groupShot?1.28:seek?.mode==='trail'?.45:0):yaw+sideView*.43;
   const want=cut?my.cut.angle:flight?flight.angle-pi:(close?bearing:0)+(this.pan||0);
   // V changes scale, never steer with the map's north while returning.
   if(snap)this.orbit=want;
   else this.orbit=followAngle(this.orbit??0,want,dt,this.lookHold||input?18:manual?14:walking?8.9:4.2);
   const dir=new T.Vector3(Math.sin(this.orbit),0,Math.cos(this.orbit));
   let distance=cut?clamp(10.4+cut.d*.81,12,portrait?30:25):flight?(portrait?9.31:8.1):close?(portrait?10.84:8.41)+(pen?.82:0)+1.34*sideView+.89*ride:Math.max(98,Math.min(137,66/a));
   const elev=cut?.697:flight?.314:groupShot?.315:close?(porch?.166:pen?.422:wind?.18:.281)+(this.tilt||0):1.13;
   const ahead=flight?2.8:close?(portrait?2.65:1.81)*(1-sideView)+sideView*.51:0;
   const mapMix=clamp((Math.max(-my.x,-my.z)-19)/19,0,1);
   const look=close?new T.Vector3(my.x,heightAt(my.x,my.z)+.84+ride*.456,my.z).addScaledVector(dir,-ahead):
    new T.Vector3((portrait?my.x*.5:-5)*(1-mapMix)+mapMix*my.x,1.2+mapMix*heightAt(my.x,my.z),3+(my.z-3)*mapMix);
   if(cut){
    // Frame the animal, both possible approaches and the rider, not
    // just a centre point that would put the flank off a portrait screen.
    const pts=[my,cut.v,cut.behind],dx=Math.sin(my.cut.angle),dz=Math.cos(my.cut.angle);
    const across=v=>v.x*dz-v.z*dx,along=v=>v.x*dx+v.z*dz;
    const range=fn=>.5*(Math.min(...pts.map(fn))+Math.max(...pts.map(fn)));
    const u=range(across),v=range(along)-.65;
    look.x=u*dz+v*dx;look.z=v*dz-u*dx;
    look.y=heightAt(look.x,look.z)+.82;
    const f=Math.tan(fov*pi/360);
    for(const pt of pts){
     const down=along(pt)-v,near=down*Math.cos(elev);
     distance=Math.max(distance,(Math.abs(across(pt)-u)+.94)/(f*a*.705)+near,
      (Math.abs(down)*Math.sin(elev)+1.46)/(f*.612)+near);
    }
   }else if(flight){
    const follow=p.dog.disc&&p.dog.seat===seat?clamp((p.time-flight.start)*1.11,0,1):0;
    const trail=p.dog.disc?.phase==='return'?p.dog:flight;
    look.x+=follow*(trail.x-my.x)*.52;look.z+=follow*(trail.z-my.z)*.52;
    look.y+=follow*(heightAt(trail.x,trail.z)-heightAt(my.x,my.z))*.52;
   }else if(porch){
    const tall=porch.id==='cedar';
    look.set((my.x+porch.x)*.5,porch.level+(tall?3.21:1.967),(my.z+porch.z)*.5);
    distance=(portrait?14.7:10.4)+(tall?3.28:0);
   }else if(close&&wind){
    look.x+=(wind.wind.x-look.x)*.36;look.z+=(wind.wind.z-look.z)*.36;
    look.y+=1.21;distance+=2.28;
   }else if(groupShot){
    const w=seek.mode==='home'?.64:.56;
    look.set(my.x*(1-w)+watch.x*w,1.032+ride*.17,my.z*(1-w)+watch.z*w);
    look.y+=heightAt(look.x,look.z);
    distance=Math.max(7.92,(dist(my,watch)+4.3)/Math.min(1.28,a*.81));
   }else if(auto&&watch&&dist(my,watch)<18){
    const share=.29;
    look.x+=(watch.x-look.x)*share;look.z+=(watch.z-look.z)*share;
    look.y+=(heightAt(watch.x,watch.z)-heightAt(my.x,my.z))*share;
    distance+=.34*dist(my,watch);
   }else if(guided&&far<11){
    look.x+=.5*sideView*(centre.x-my.x);look.z+=.5*sideView*(centre.z-my.z);
   }
   const zoom=snap?1:1-Math.exp(-dt*13.5);
   // Cut directly between map and ground. Ease smaller changes (porch,
   // mounting, focus) in log space, preserving the horizon during a turn.
   this.target.lerp(look,lerp);
   this.radius=snap||!this.radius?distance:this.radius*Math.pow(distance/this.radius,zoom);
   this.elevation=snap?elev:(this.elevation??elev)+(elev-(this.elevation??elev))*lerp;
   cam.position.copy(this.target).addScaledVector(dir,this.radius*Math.cos(this.elevation));
   cam.position.y+=this.radius*Math.sin(this.elevation);
   cam.position.y=Math.max(cam.position.y,heightAt(cam.position.x,cam.position.z)+1.15);
   if(close)for(let i=1;i<7;i++){
    const u=i/7,q=this.target;
    const floor=heightAt(q.x+u*(cam.position.x-q.x),q.z+u*(cam.position.z-q.z))+.27;
    cam.position.y=Math.max(cam.position.y,q.y+(floor-q.y)/u);
   }
   cam.fov=fov;cam.lookAt(this.target);
  }
  cam.aspect=a;cam.updateProjectionMatrix();cam.updateMatrixWorld();
 }
 drag(lens,dx,dy){
  if(lens){
   lens.pan-=dx*.008;
   lens.rise=clamp(lens.rise+dy*.003,-.75,.75);
  }else{
   if(this.wasClose===false)return;
   this.lookHold=.69;this.pan=wrapAngle((this.pan||0)-dx*.005);
   this.tilt=clamp((this.tilt||0)+dy*.004,-.18,.84);
  }
 }
}
