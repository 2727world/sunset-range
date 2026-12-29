import * as T from 'three';
import {node,mesh,box,disc,rim,oval,mat,cable} from './food.js';
import {batchStatic,makeHuman} from './assets.js';
import {heightAt,dist} from '../core/range.js';
import {clamp} from '../core/catalog.js';
import {highland} from '../core/country.js';
import {pegPlace,pegCount,penCenter,tension,counted,postsSet} from '../core/nightpen.js';
const pi=Math.PI;
const up=new T.Vector3(0,1,0);
const ground=(v,h=0)=>new T.Vector3(v.x,heightAt(v.x,v.z)+h,v.z);
const iron=mat(0x39454a,.4,.36),brass=mat(0xd2a353,.51,.36);
function peg(root){
 const base=node(root),post=node(base),mast=node(post);
 disc(mast,0,.422,0,.072,1.394,0x80502d,10);
 for(let j=0;j<7;j++){
  const a=j*pi*2/7;
  box(mast,.069*Math.sin(a),.56,.069*Math.cos(a),.028,1.06,.008,j%2?0x995e39:0xa56f3a).rotation.y=a;
 }
 for(const h of [.382,.813,1.076])disc(mast,0,h,0,.082,.072,iron,12);
 for(const y of [.414,.762,.946])rim(mast,0,y,0,.086,.013,0xe7bf84,18);
 disc(mast,0,1.119,0,.086,.026,brass,16);
 disc(mast,0,1.14,0,.061,.016,iron,16);
 for(const x of [-1,1])for(const y of [.41,.792])oval(mast,.077*x,y,.009,.036,.023,.023,brass,8);
 for(let j=0;j<6;j++){
  const a=j*2.4;
  oval(base,.138*Math.sin(a),.034,.138*Math.cos(a),.105,.064,.084,j%2?0x795137:0xa46638,7);
 }
 batchStatic(mast,{all:true});
 const ribbon=node(post,.024,.926,0);
 for(let j=0;j<4;j++)box(ribbon,.078+j*.137,-.047-j*.016,0,.14,.169-j*.034,.008,j%2?0xcf3320:0xff5421);
 const ring=rim(base,0,.089,0,.52,.037,0xffdb86,30);
 return {base,post,ribbon,ring};
}
function mallet(root){
 const tool=node(root);
 disc(tool,0,.19,0,.024,.6,0xb9763e,10);
 disc(tool,0,.006,0,.029,.193,0x492c20,12);
 for(const h of [-.094,.092,.366,.471])disc(tool,0,h,0,.033,.028,brass,13);
 box(tool,0,.453,0,.122,.108,.237,iron,.023);
 for(const k of [-1,1]){
  disc(tool,0,.453,.144*k,.069,.071,0x21272c,12).rotation.x=pi/2;
  disc(tool,0,.453,.183*k,.065,.018,0xc8b07a,12).rotation.x=pi/2;
 }
 batchStatic(tool,{all:true});
 tool.visible=false;
 return tool;
}
function hammer(p,seat,actor,tool){
 const q=p.fold,h=q.hands[seat],strike=q.hits?.[seat];
 const age=strike?p.time-strike.at:99;
 tool.visible=!!(h?.at!=null||age<.58);
 if(!tool.visible||!actor.root.visible)return;
 const peg=pegPlace(q,h?.i??strike.i);
 const lift=h?(.37+.63*tension(p,h).force):clamp(Math.abs(age-.15)*(age<.15?6.67:2.63),0,1);
 const rig=actor.rig;
 rig.Rancher.rotation.x=.127*(1-lift);
 rig.ArmR.rotation.x=-1.12-.721*lift;rig.ElbowR.rotation.x=-.42-.591*lift;
 rig.ArmR.rotation.z=-.136;rig.ArmR.rotation.y=-.206;
 rig.ArmL.rotation.x=-.743;rig.ElbowL.rotation.x=-.289;
 rig.Rancher.rotation.y=-.1;rig.Rangefinder.rotation.x=.25;
 rig.HandR.getWorldPosition(tool.position);
 const to=ground(peg,1.388);
 to.y-=.241*clamp((age-.13)*14,0,1)*(h?0:1);
 to.x-=tool.position.x;to.y-=tool.position.y;to.z-=tool.position.z;
 const a=p.riders[seat].angle;
 to.lerp(new T.Vector3(.158*Math.cos(a),.475,-.158*Math.sin(a)),lift);
 const direction=to.clone().normalize();
 const tangent=new T.Vector3(Math.cos(a),0,-Math.sin(a));
 const n=tangent.cross(direction).normalize();
 const basis=new T.Matrix4().makeBasis(direction.clone().cross(n),direction,n);
 tool.scale.y=clamp(to.length()/.453,.82,1.29);
 tool.quaternion.setFromRotationMatrix(basis);
}
function nightDuty(parent){
 // A portable canvas cot, blanket roll, kerosene lamp and the kit on a
 // raised box. Set these on the open, dry side of the pasture.
 const g=node(parent);
 for(const x of [-.96,.96]){
  disc(g,x,.91,0,.038,2.35,0x74442a,10);
  for(const sign of [-1,1]){
   const rod=disc(g,x,1.12,.786*sign,.023,2.392,iron,8);
   rod.rotation.x=-sign*.696;
   cable(g,[[x,1.954,0],[x+.153*Math.sign(x),.936,sign*1.078],[x+.33*Math.sign(x),.068,2.23*sign]],.011,0xf0d691,8,5);
  }
 }
 for(const sign of [-1,1]){
  const shade=box(g,0,1.224,.769*sign,2.09,.034,2.19,sign===-1?0x87622c:0xc7954b);
  shade.rotation.x=.776*sign;
  for(const x of [-.853,.853])box(g,x,1.229,.768*sign,.038,.04,2.19,0xe1bb79).rotation.x=shade.rotation.x;
 }
 box(g,0,.096,-.03,1.87,.099,1.893,0x685338,.034);
 box(g,-.34,.209,.023,.892,.18,1.634,0x3b5d58,.067);
 disc(g,-.34,.365,.552,.135,.888,0x76937a).rotation.z=pi/2;
 for(const x of [-.681,-.054])disc(g,x,.365,.552,.145,.068,0x5b381c,16).rotation.z=pi/2;
 box(g,1.492,.251,.104,.753,.528,.546,0x774224,.034);
 box(g,1.492,.566,.104,.796,.086,.596,0xa76c3a,.023);
 for(const x of [1.24,1.753])box(g,x,.323,.104,.048,.594,.601,iron);
 const x=1.465,z=.127;
 for(const h of [.648,.957])disc(g,x,h,z,.135,.072,iron,13);
 for(const dx of [-.11,.11])disc(g,x+dx,.792,z,.016,.291,brass,8);
 oval(g,x,.8,z,.098,.139,.098,new T.MeshBasicMaterial({color:0xffdd8f}),12);
 rim(g,x,1.054,z,.106,.009,iron,14).rotation.x=0;
 barrel(g,-1.626,-.036);
 batchStatic(g,{all:true});
 return g;
}
function barrel(g,x,z){
 disc(g,x,.345,z,.283,.7,0x78412b,12);
 for(const y of [.079,.492,.668])rim(g,x,y,z,.274,.025,iron,20);
 disc(g,x,.719,z,.302,.058,0xc5985d,12);
}
function ropes(root){
 const mesh=new T.InstancedMesh(new T.CylinderGeometry(.5,.5,1,6),new T.MeshStandardMaterial({roughness:.77}),pegCount*24);
 mesh.frustumCulled=false;mesh.castShadow=true;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 root.add(mesh);
 const unit=new T.Object3D(),color=new T.Color(),dir=new T.Vector3();
 return (q,points,lift)=>{
  let n=0;
  for(let j=0;j<points.length;j++){
   const a=points[j],b=points[(j+1)%points.length];
   for(const k of [0,1]){
    if(!k&&lift<.08)continue;
    const high=k?.793:.409;
    let start;
    for(let l=0;l<=12;l++){
     const f=l/12,pt=a.clone().lerp(b,f);
     const floor=heightAt(pt.x,pt.z)+.062;
     const level=Math.max(floor+.1,pt.y+high-.166*Math.sin(f*pi));
     pt.y=floor+(level-floor)*lift;
     if(start){
      dir.copy(pt).sub(start);unit.position.copy(start).lerp(pt,.5);
      unit.scale.set(.041,dir.length()+.006,.041);
      unit.quaternion.setFromUnitVectors(up,dir.normalize());unit.updateMatrix();
      mesh.setMatrixAt(n,unit.matrix);mesh.setColorAt(n,color.setHex(!k?0xd6bb86:l%4===0?0xce4521:0xffe5aa));
      n++;
     }
     start=pt;
    }
   }
  }
  mesh.count=n;mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;
 };
}
export function nightKit(stage){
 const group=node(stage.scene),lines=ropes(group);
 const posts=Array.from({length:pegCount},()=>peg(group)),tools=Array.from({length:4},()=>mallet(group));
 const canvas=nightDuty(group),guardian=makeHuman(stage.assets.rancher,1);group.add(guardian.root);
 let key='',points,raised=0;
 return (p,t,dt)=>{
  const q=p.fold;
  group.visible=!!q;if(!q)return;
  const f=highland(q.id),today=q.id+'/'+q.angle+'/'+q.at;
  if(key!==today){
   const a=Math.atan2(f.pool.x-f.x,f.pool.z-f.z)+pi*.63;
   const x=f.x+Math.sin(a)*17,z=f.z+Math.cos(a)*17;
   canvas.position.set(x,heightAt(x,z),z);canvas.rotation.y=a;
   const centre=penCenter(f);
   const pos=ground({x:x-3.1*Math.sin(a),z:z-3.1*Math.cos(a)});
   guardian.root.position.copy(pos);guardian.root.rotation.y=Math.atan2(centre.x-pos.x,centre.z-pos.z);
   points=posts.map(({base},i)=>{
    const spot=ground(pegPlace(q,i));base.position.copy(spot);base.rotation.y=q.angle+i*pi/3;return spot;
   });
   key=today;raised=0;lines(q,points,0);
  }
  const done=postsSet(q)===pegCount&&counted(p)===p.herd.length;
  for(const [i,{post,ribbon,ring}] of posts.entries()){
   const hit=q.hits?.find(h=>h?.i===i),age=hit?p.time-hit.at:9;
   post.position.y=q.marks[i]?.24*clamp((.208-age)/.09,0,1):.24;
   ribbon.rotation.z=.086*Math.sin(5.36*t+i*.138)-.1;ribbon.rotation.y=.407*Math.cos(3.17*t+i);
   ring.visible=!q.marks[i];
   ring.scale.setScalar(.91+.15*Math.sin(t*5.41+i));
  }
  for(let i=0;i<4;i++)hammer(p,i,stage.riders[i],tools[i]);
  const value=done?1:0;
  if(raised!==value){
   raised+=clamp(value-raised,-dt*4,dt*2.87);
   lines(q,points,raised);
  }
  guardian.update(t,0,done?.94:.14);
  if(done){
   guardian.rig.ArmR.rotation.x-=.991;
   guardian.rig.ElbowR.rotation.x-=.83+.45*Math.sin(6*t);
  }
 };
}
export function foldView(stage,p,seat,aspect,dt,motion,snap){
 const q=p.fold,h=q.hands[seat],last=q.hits?.[seat];
 const focus=h?.i??(last&&p.time-last.at<.67?last.i:null);
 const cam=stage.camera;
 const portrait=aspect<.96;
 const base=penCenter(highland(q.id)),center=ground(base,.26);
 const full=postsSet(q)===pegCount;
 const goal=new T.Vector3(),look=new T.Vector3();
 if(focus!=null){
  const peg=pegPlace(q,focus),r=p.riders[seat],near=dist(peg,r);
  const a=q.angle+focus*pi/3;
  const away=Math.min(1,Math.max(0,(near-1.4)/6));
  look.copy(ground(peg,.79)).lerp(ground(r,.79),.51);
  const range=(portrait?4.14:3.5)+away*(4.42+Math.min(13,near)*(portrait?1.5:.64));
  const angle=a-.925;
  goal.set(Math.sin(angle)*.89,.276+away*.583,Math.cos(angle)*.89).multiplyScalar(range).add(look);
 }else{
  const scale=Math.max(1,1.03/aspect);
  look.copy(center);look.y-=1.1;
  goal.copy(center).add(new T.Vector3(0,full?14.89:24.6,full?20.17:21.86).multiplyScalar((full?1.06:1.085)*scale));
 }
 // A short cut when a stake is selected avoids dragging the camera through
 // an adjacent horse. Damping follows the walk as the rancher approaches.
 const cut=snap||!motion||stage.pegFocus!==focus||stage.foldKey!==q.at;
 const f=cut?1:1-Math.exp(-dt*5.85);
 stage.foldKey=q.at;stage.pegFocus=focus;
 stage.target.lerp(look,f);cam.position.lerp(goal,f);
 cam.position.y=Math.max(heightAt(cam.position.x,cam.position.z)+1.18,cam.position.y);
 cam.fov=portrait?57:51;cam.lookAt(stage.target);
}
