import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {growth,loadSilhouette,detail} from '../public/render/herd-detail.js';
import {coat} from '../public/render/care.js';

async function rig(name){
 const file=await readFile(new URL('../public/models/'+name+'.glb',import.meta.url));
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
 const {scene}=await loader.parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'');
 const parts={};
 scene.traverse(o=>{if(!o.isMesh&&o.name)parts[o.name]=o});
 return {ox:scene,rig:parts};
}

test('packed cattle keep brushing masks and growth across both viewing distances',async()=>{
 const [cow,far]=await Promise.all([rig('cattle'),rig('cattle-far')]);
 const animal=cow.animal={age:19,kg:537,fat:23,sex:'F',id:135,breed:'highland'};
 growth(cow,animal);coat(cow);loadSilhouette(far.ox);
 assert.equal(cow.rig.HornL.visible,true);assert.equal(cow.rig.Udder.visible,true);
 const hide=cow.rig.Ox.getObjectByName('Ox_hide');
 assert.ok(hide&&cow.rig.Mantle.children.length);
 cow.coatU.cleaned.value.set(.41,.06,.23);
 detail(cow,32);assert.equal(cow.far,true);
 assert.ok(hide.visible);
 assert.ok(cow.layers.low.length>0);
 for(const obj of cow.layers.low)assert.ok(obj.visible&&obj.parent);
 detail(cow,1.3);assert.equal(cow.far,false);
 assert.ok(cow.rig.Mantle.children.every(m=>m.visible));
 assert.equal(cow.coatU.cleaned.value.x,.41);
 const adultScale=cow.ox.scale.y;
 growth(cow,{...animal,kg:130,age:3});
 assert.ok(cow.ox.scale.y<adultScale);
 assert.equal(cow.rig.HornL.visible,false);assert.equal(cow.rig.Udder.visible,false);
 cow.disposeHide();
});

test('the packed rancher keeps separate layers for work clothes and guest reactions',async()=>{
 const {rig:parts}=await rig('rancher');
 for(const name of ['Vest','FieldKit','Apron','BreastPockets','ShopPatch','Rangefinder']){
  assert.equal(parts[name].parent,parts.Rancher,name);
 }
 for(const name of ['BlinkL','BlinkR','BrowL','BrowR','GazeL','GazeR','Hat'])assert.equal(parts[name].parent,parts.Face,name);
 assert.equal(parts.Plume.parent,parts.Hat);
 assert.equal(parts.Garage.parent,parts.ShopPatch);
 assert.equal(parts.Clinic.parent,parts.ShopPatch);
});

test('the 3 to 10 mm grinder dies fit the retaining ring without intersecting the axle or each other',async()=>{
 const {dieLayout}=await import('../public/render/mill.js');
 let prev=Infinity;
 for(let size=3;size<=10;size++){
  const {holes,radius}=dieLayout(size);
  assert(holes.length<=prev);prev=holes.length;
  const edge=radius*1.076;
  for(let i=0;i<holes.length;i++){
   const [x,y]=holes[i];const r=Math.hypot(x,y);
   assert(r+edge<.342&&r-edge>.047);
   for(const [a,b] of holes.slice(0,i))assert(Math.hypot(a-x,b-y)>2*edge);
  }
 }
});

test('packed arms meet all moving grips, the fork clears the floor and the tipped tray clears the compost lip',async()=>{
 const T=await import('three');
 const {fixtures,standAt}=await import('../public/core/barn.js');
 const {barnAct}=await import('../public/render/barn-actions.js');
 const {cartFrame,fork}=await import('../public/render/shed.js');
 const {waterHandles}=await import('../public/render/well.js');
 const {armful}=await import('../public/render/bedding.js');
 const {ox:root,rig:parts}=await rig('rancher');
 const scene=new T.Scene();scene.add(root);
 const add=()=>{const g=new T.Group();scene.add(g);return g};
 const model={t:5.7,bar:cartFrame(scene),tool:fork(scene),pile:add(),bundle:armful(scene),barn:waterHandles(scene),scatter(){}};
 const h={root,rig:parts,update(){
  parts.Rancher.position.y=0;
  for(const id of ['ThighL','ThighR','ShinL','ShinR'])parts[id].rotation.x=0;
 }};
 const point=new T.Vector3();
 const check=(obj,read)=>{
  obj.updateWorldMatrix(true,true);
  obj.traverseVisible(o=>{
   if(!o.isMesh)return;
   const pos=o.geometry.attributes.position;
   for(let i=0;i<pos.count;i++)read(point.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld));
  });
 };
 let floor=Infinity,clearance=Infinity;
 for(const op of ['fork','bedStall','pumpWell','fillTrough','takeStraw','tipCart']){
  const p=fixtures[op]||{x:-2,z:1.4,i:0,op};
  for(const angle of p.i==null?[Math.PI]:[Math.PI,.5,1.26,-.42]){
   const pt=p.i==null?standAt(p):{x:p.x-Math.sin(angle)*1.032,z:p.z-Math.cos(angle)*1.032};
   const u={...pt,angle,speed:0,motion:true};
   for(let j=0;j<=64;j++){
    const t=j/64;
    const r={n:4,laid:0,cart:op==='tipCart'?4:0,straw:op==='bedStall'?4:0,next:op};
    model.barn.pose(op,t);
    barnAct(model,u,h,r,p,t,1/60,true,[]);
    assert(h.gripGap<.002,op+' @ '+t+' residual '+h.gripGap);
    if(op!=='bedStall'||j<16)for(const id of ['L','R'])assert(h.mitts.hands[id].visible);
    if(op==='fork'&&angle===Math.PI)check(model.tool,v=>{floor=Math.min(floor,v.y)});
    if(op==='tipCart'){
     model.bar.load.visible=false;
     check(model.bar.bin,v=>{
      if(v.y<.441&&Math.abs(v.x-p.x)<.82)clearance=Math.min(clearance,v.z-(p.z+.54));
     });
    }
   }
  }
 }
 assert(floor>.003&&floor<.05,'scoop height '+floor);
 assert(clearance>.01&&clearance<.07,'compost lip '+clearance);
});

test('embroidery follows the packed back panel and stays below the shoulder yoke',async()=>{
 const {seam}=await import('../public/render/embroidery.js');
 const {rig:{Vest}}=await rig('rancher');
 const shape=seam(Vest);
 assert.equal(seam(Vest.clone()),shape);
 const pos=shape.getAttribute('position'),uv=shape.getAttribute('uv');
 assert.ok(pos.count>100);
 let width=0,height=0;
 for(let i=0;i<pos.count;i++){
  assert.ok(pos.getZ(i)<-.078);
  if((uv.getX(i)-.5)**2+(uv.getY(i)-.5)**2>.25)continue;
  const x=pos.getX(i),y=pos.getY(i);
  assert.ok(y<.061&&y>-.164&&Math.abs(x)<.112);
  width=Math.max(Math.abs(x),width);height=Math.max(Math.abs(y+.052),height);
 }
 assert.ok(width>.081&&height>.086);
});

test('the actual soles stay planted throughout a turn and a crouch on flat ground and hillside',async()=>{
 const T=await import('three');
 const {heightAt}=await import('../public/core/range.js');
 const {plantFeet}=await import('../public/render/feet.js');
 const {ox:root,rig:parts}=await rig('rancher');
 for(let i=0;i<160;i++){
  const x=Math.cos(i*2)*13-14,z=Math.sin(i*4)*16-11;
  const slope=i%2===1,ground=slope?heightAt:()=>0;
  root.position.set(x,ground(x,z),z);root.rotation.y=i*1.93;
  const bend=.048+(i%8)*.051,flex=(i%5)*.18;
  const hip=parts.Rancher;hip.rotation.set(bend,-.19,0);hip.scale.y=.998+(.004*(i%13)/12);
  hip.position.z=-.897*Math.sin(bend);hip.position.y=.897*(1-Math.cos(bend))-.78*(1-Math.cos(flex))-.036;
  plantFeet({root,rig:parts},slope?ground:null,.126);root.updateMatrixWorld();
  for(const id of ['BootL','BootR']){
   const obj=parts[id];let min=1;
   const point=new T.Vector3();
   obj.traverse(o=>{
    if(!o.isMesh)return;
    const a=o.geometry.attributes.position;
    for(let k=0;k<a.count;k++){
     point.fromBufferAttribute(a,k).applyMatrix4(o.matrixWorld);
     min=Math.min(min,point.y-ground(point.x,point.z));
    }
   });
   assert(min>=-.001&&min<.004,id+' at '+x+','+z+' clearance '+min);
  }
 }
});

test('authored hand follows all three touch targets while the moving muzzle clears the torso and both ear tags remain visible',async()=>{
 const T=await import('three');
 const {heightAt}=await import('../public/core/range.js');
 const {createSave,action}=await import('../public/core/life.js');
 const {armLength}=await import('../public/core/greet.js');
 const {nature}=await import('../public/core/friend.js');
 const {meet,resetReach}=await import('../public/render/greet.js');
 const [cow,actor]=await Promise.all([rig('cattle'),rig('rancher')]);
 cow.root=cow.ox;actor.root=actor.ox;
 const {rig:ox}=cow,{rig:h}=actor;
 const renderer={riders:[actor],cows:new Map([[101,cow]])};
 const s=createSave();action(s,{op:'turnout'});
 const p=s.outing,r=p.riders[0],c=s.herd[0],v=p.herd[0];
 r.hello={tag:101,since:0,n:1,last:1,spot:1};p.time=1.3;
 const pnt=new T.Vector3();
 const profile=[];
 for(const ob of [ox.Head,ox.Mandible])for(const n of ob.children)if(n.isMesh&&(/nose|lipHide/.test(n.name))){
  const a=n.geometry.attributes.position;
  n.updateWorldMatrix(true,false);
  for(let i=0;i<a.count;i++){
   const pt=ox.Head.worldToLocal(n.localToWorld(pnt.fromBufferAttribute(a,i))).clone();
   if(pt.z>.679)profile.push(pt);
  }
 }
 const delta=new T.Matrix4();
 assert(profile.length>500);
 for(const kg of [72,118,217,366,492,527,640,790]){
  for(let i=0;i<36;i++)for(const spot of [0,1,2]){
   Object.assign(c,{kg,age:kg<120?3:kg<280?7:kg<420?12:22,breed:['angus','charolais','highland','hereford'][i%4]});
   growth(cow,c);const x=i<9?0:-14+Math.cos(i*2)*13,z=i<9?10:-11+Math.sin(i*3)*14;
   const reach=armLength(c);
   const a=i*2.8141,pad=[-.065,.059,0][Math.floor(i/3)%3];
   const len=reach+pad;
   Object.assign(r,{x,z,angle:a});
   Object.assign(v,{x:x+len*Math.sin(a),z:z+len*Math.cos(a),angle:a+Math.PI-.157});
   actor.root.position.set(x,heightAt(x,z),z);actor.root.rotation.y=a;actor.palm=1;
   cow.root.position.set(v.x,heightAt(v.x,v.z),v.z);cow.root.rotation.set(0,v.angle,0,'YXZ');
   const u=Math.cos(v.angle)*.58,b=Math.sin(v.angle)*.58;
   cow.root.rotation.x=Math.atan2(heightAt(v.x-b,v.z-u)-heightAt(v.x+b,v.z+u),1.16);
   cow.root.rotation.z=Math.atan2(heightAt(v.x+u,v.z-b)-heightAt(v.x-u,v.z+b),1.16);
   Object.assign(r.hello,{spot,n:i%3===0?3:i%3,found:spot===nature(c).spot});
   if(!r.hello.found)delete r.hello.found;
   p.time=1+i%8/10;
   for(const k of ['EarL','EarR'])ox[k].rotation.z=0;
   meet(renderer,s,0,i*.39,.05);
   assert.ok(renderer.greetAim&&actor.palm>.99);
   actor.root.updateMatrixWorld();cow.root.updateMatrixWorld();
   const tip=h.HandR.localToWorld(new T.Vector3(-.032,-.064,.016));
   const error=renderer.greetAim.distanceTo(tip);
   delta.copy(h.Rancher.matrixWorld).invert().multiply(ox.Head.matrixWorld);
   let clearance=99;
   for(const point of profile){
    const pt=pnt.copy(point).applyMatrix4(delta);
    const width=pt.y>1.06?.17:.15;
    const forward=pt.y>1.06?.131:.148;
    const lateral=Math.max(0,Math.abs(pt.x)-.045);
    clearance=Math.min(clearance,Math.hypot(lateral/width,pt.z/forward)*forward-forward);
   }
   const label=kg+' kg / '+spot+' / '+i;
   assert(error<.017,label+' palm gap '+error);
   assert(clearance>0,label+' muzzle clearance '+clearance);
   for(const joint of [ox.EarL,ox.EarR,h.HandR])assert(joint.matrixWorld.elements.every(Number.isFinite));
  }
 }
 resetReach(actor);assert.equal(h.Rancher.position.x,0);
});

test('a knotted band, bell and clover stay fitted through grazing, distance switches and a new save',async()=>{
 const {cowBell}=await import('../public/render/bell.js');
 const far=await rig('cattle-far');loadSilhouette(far.ox);
 for(const [id,breed] of ['highland','brahman','angus','hereford'].entries()){
  const cow=await rig('cattle'),c=cow.animal={id:101+id,kg:210+117*id,breed,age:19,fat:18};
  growth(cow,c);
  let first,plain;
  for(const days of [0,1,2,3,6,7,9,0]){
   if(days)c.friend={first:1,last:days,days};
   else delete c.friend;
   const prev=cow.tack;
   cowBell(cow,c,9.35,1.27);
   if(prev&&prev!==cow.tack)assert.equal(prev.root.parent,null);
   if(!days){assert.ok(!cow.tack);continue}
   const {strap,bell,root,tier}=cow.tack;
   assert.equal(!!bell,days>=3);assert.equal(tier,days>=7?3:days>=3?2:1);
   if(first)assert.equal(first,strap.geometry);
   if(days===3)plain=bell.geometry.attributes.position.count;
   if(days>=7)assert(bell.geometry.attributes.position.count>plain);
   first=strap.geometry;
   for(const bend of [0,.67,1.04]){
    cow.rig.Neck.rotation.x=bend;
    detail(cow,41);assert.equal(root.visible,false);
    detail(cow,1);assert.equal(root.visible,true);
    assert.ok(strap.visible&&!cow.layers.near.includes(strap));
    root.updateWorldMatrix(true,true);
    for(const part of root.children)assert.ok(part.matrixWorld.elements.every(Number.isFinite));
    if(bell){
     assert.ok(bell.position.y>.49&&bell.position.y<.72);
     assert.ok(Math.abs(bell.rotation.z)<.25);
    }
   }
  }
 }
});

test('a portrait temporarily hides only intruding bodies, including a head extending beyond the centre line',async()=>{
 const T=await import('three');
 const {portraitCast,clearPortrait,restorePortrait,handSide}=await import('../public/render/portrait.js');
 const node=(x,z)=>{const n=new T.Group();n.position.set(x,0,z);return n};
 const cow=node(0,0),intruder=node(-1.52,1.7),horse=node(0,2.6),absent=node(0,2.32);
 const subject={root:node(0,1)},other={root:node(-3,2.2)},dog=node(0,-1.5);
 absent.visible=false;intruder.rotation.y=Math.PI/2;
 const scene={camera:{position:new T.Vector3(0,1.26,3)},cows:new Map([[1,{ox:cow}],[2,{ox:intruder}]]),
  riders:[subject,other],horses:[{root:horse},{root:absent}],dog:{root:dog}};
 const cast=portraitCast(scene,1,subject);
 const aim=new T.Vector3(0,1.25,0);
 assert.ok(Number.isFinite(handSide(cast,{angle:0},aim,3)));
 clearPortrait(scene,cast,aim);clearPortrait(scene,cast,aim);
 assert.equal(scene.masked.length,2);
 for(const item of [horse,intruder])assert.equal(item.visible,false);
 for(const item of [cow,subject.root,other.root,dog])assert.equal(item.visible,true);
 restorePortrait(scene);restorePortrait(scene);
 assert.equal(scene.masked.length,0);assert.equal(absent.visible,false);
 for(const item of [horse,intruder])assert.equal(item.visible,true);
});

test('walking and backing up: real soles clear the porch, door mat, hillside and all three treads',async()=>{
 const T=await import('three');
 const {heightAt}=await import('../public/core/range.js');
 const {floorAt}=await import('../public/core/sight.js');
 const {stepCycle,walkFeet,stridePose}=await import('../public/render/feet.js');
 const {ox:root,rig:parts}=await rig('rancher');
 const h={root,rig:parts},q=new T.Vector3(),dt=1/60;
 const soles=['BootL','BootR'].map(key=>{
  const vertices=[];
  parts[key].traverse(obj=>{
   if(!obj.isMesh)return;
   const v=obj.geometry.attributes.position;
   for(let i=0;i<v.count;i++){
    const pt=parts[key].worldToLocal(obj.localToWorld(q.fromBufferAttribute(v,i)));
    if(pt.y<-.06)vertices.push(pt.clone());
   }
  });
  assert.ok(vertices.length>80);return {boot:parts[key],vertices};
 });
 for(const [x,z,floor] of [[15,-2.1,floorAt],[0,5.5,floorAt],[-21,-18,heightAt]]){
  for(const pace of [1.32,3.21,-2.14,5.72])for(const angle of [0,-.217]){
   let plant=null,touches=0;h.cycle=null;
   root.rotation.y=angle;
   for(let i=0;i<96;i++){
    const d=(i-48)*pace*dt,X=x+d*Math.sin(angle),Z=z+d*Math.cos(angle);
    root.position.set(X,floor(X,Z),Z);
    const g=stepCycle(h,dt);
    parts.Face.rotation.set(0,0,0);
    parts.HandL.rotation.set(0,0,0);parts.HandR.rotation.set(0,0,0);
    stridePose(h);
    parts.Rancher.scale.y=1+.0016*Math.sin(i*.04);
    walkFeet(h,floor,floor===floorAt);
    root.updateMatrixWorld();
    for(const {boot,vertices} of soles){
     let y=1;
     for(const pt of vertices){
      q.copy(pt).applyMatrix4(boot.matrixWorld);
      y=Math.min(y,q.y-floor(q.x,q.z));
     }
     assert(y>=-.001,'embedded '+boot.name+' '+y+' at '+[X,Z]);
    }
    // During the flat part of stance no forward sliding, even in reverse.
    if(i>34&&g.phase>.07&&g.phase<g.support*.64){
     const now=parts.BootL.getWorldPosition(q);
     if(plant){
      assert(Math.hypot(now.x-plant.x,now.z-plant.z)<.00025);
      touches++;
     }
     plant=now.clone();
    }else plant=null;
   }
   assert(touches>2);
  }
 }
});

test('four packed horse shoes follow uneven ground while banking, including very small strides',async()=>{
 const T=await import('three');
 const {heightAt}=await import('../public/core/range.js');
 const {hoofIK}=await import('../public/render/horse.js');
 const {ox:body,rig:parts}=await rig('horse');
 const q=new T.Vector3();
 for(const front of [true,false])for(const side of ['L','R']){
  const leg=hoofIK(parts,front,side);
  const shoe=parts[(front?'FrontFoot':'BackFoot')+side];
  const iron=shoe.children.find(m=>m.material?.name==='iron');
  const pos=iron.geometry.attributes.position;assert(pos.count>50);
  for(let i=0;i<140;i++){
   const a=i*.37,x=-21+8*Math.cos(a),z=-17+9*Math.sin(a),c=.58*Math.cos(a),s=.58*Math.sin(a);
   const trot=(i%7)/6;
   body.position.set(x,heightAt(x,z),z);
   body.rotation.set(Math.atan2(heightAt(x-s,z-c)-heightAt(x+s,z+c),1.16),a,
    Math.atan2(heightAt(x+c,z-s)-heightAt(x-c,z+s),1.16)+.126*trot*Math.cos(i),'YXZ');
   parts.Mustang.position.y=-.057*trot;
   parts.Mustang.updateWorldMatrix(true,false);
   const stride=i%5/5;
   leg(stride,trot,.421*trot,trot,.46);
   body.updateMatrixWorld();
   let low=Infinity;
   for(let j=0;j<pos.count;j++){
    q.fromBufferAttribute(pos,j).applyMatrix4(iron.matrixWorld);
    low=Math.min(low,q.y-heightAt(q.x,q.z));
   }
   assert(low>-.0004&&low<(stride<.46?.0035:.29),shoe.name+' at '+i+': '+low);
  }
 }
});

test('the stirrup follows the actual tread from both flanks and the free leg clears the roll behind the saddle',async()=>{
 const T=await import('three');
 const {heightAt}=await import('../public/core/range.js');
 const {saddleTime}=await import('../public/core/horse.js');
 const {ridePose}=await import('../public/render/saddle.js');
 const [rider,horse]=await Promise.all([rig('rancher'),rig('horse')]);
 rider.root=rider.ox;rider.shadow=new T.Group();
 const q=new T.Vector3(),toLocal=new T.Matrix4(),map=new T.Matrix4();
 for(const sign of [-1,1])for(const mode of ['up','down']){
  const x=-18,z=-12,angle=1.23*sign;
  const h={x,z,angle,mode,side:sign,at:0,footX:x+1.09*sign*Math.cos(angle),footZ:z-1.09*sign*Math.sin(angle)};
  horse.ox.position.set(x,heightAt(x,z),z);horse.ox.rotation.set(.072,angle,.076,'YXZ');
  horse.ox.updateMatrixWorld();
  toLocal.copy(horse.rig.Mustang.matrixWorld).invert();
  for(let j=1;j<100;j++){
   const p={time:saddleTime*j/100},u=mode==='up'?j:100-j;
   ridePose(horse.rig,h,rider,p,.19,0,0);
   rider.root.updateMatrixWorld();horse.ox.updateMatrixWorld();
   for(const key of ['L','R']){
    const boot=rider.rig['Boot'+key],ring=horse.rig['Stirrup'+key],side=key==='L'?-1:1;
    if(u>=(side===sign?36:99)){
     const tread=ring.worldToLocal(boot.localToWorld(q.set(0,-.108,.106)));
     assert.ok(tread.distanceTo(new T.Vector3(-side*.01,-.165,-.013))<.00021);
    }
    for(const joint of [boot,rider.rig['Shin'+key],rider.rig['Thigh'+key]]){
     for(const o of joint.children)if(o.isMesh){
      const pos=o.geometry.attributes.position;
      map.multiplyMatrices(toLocal,o.matrixWorld);
      for(let k=0;k<pos.count;k+=3){
       q.fromBufferAttribute(pos,k).applyMatrix4(map);
       const outside=Math.max(0,Math.abs(q.x)-.297);
       const radius=Math.hypot(outside,q.y-1.572,q.z+.468);
       if(radius<.09)assert.fail('caught bedroll '+[sign,key,u,radius]);
       if(q.z>-.49&&q.z<.34&&q.y>1.05&&Math.hypot(q.x/.392,(q.y-1.105)/.391)<.992)
        assert.fail('leg inside saddle '+[sign,key,u,q.toArray()]);
      }
     }
    }
   }
  }
 }
});

test('walking, strafing, turning and sprinting: a planted boot stays still, elbows bend and stops settle one step at a time',async()=>{
 const {ox:root,rig:parts}=await rig('rancher');
 const {stepCycle,walkFeet,stridePose}=await import('../public/render/feet.js');
 const {Vector3}=await import('three');
 for(const [forward,side,turn] of [[1.44,0,0],[-2.14,0,0],[0,-2.56,0],[0,0,2.6],[5.72,0,0]]){
  const h={root,rig:parts};
  root.position.set(0,0,0);root.rotation.set(0,0,0);
  let pin,last,height=0,hits=0;
  for(let i=0;i<220;i++){
   if(i<173){
    root.position.x+=side/60;root.position.z+=forward/60;root.rotation.y+=turn/60;
   }
   for(const id of ['HandL','HandR','Face'])parts[id].rotation.set(0,0,0);
   const g=stepCycle(h,1/60);stridePose(h);walkFeet(h,()=>0);
   const pt=parts.BootL.getWorldPosition(new Vector3());
   height=Math.max(height,pt.y);
   if(i>37&&i<173&&g.phase>.055&&g.phase<g.support*.62){
    if(pin){
     hits++;assert(Math.hypot(pin.x-pt.x,pin.z-pt.z)<.0002);
    }
    pin=pt;
   }else pin=null;
   const hip=parts.ThighL.getWorldPosition(new Vector3());
   if(last&&i>4)assert(Math.abs(last-hip.y)<.045,'pelvis popped at '+[forward,side,i]);
   if(i===146&&forward>4)assert(parts.ElbowL.rotation.x<-.98);
   last=hip.y;
   if(i>211)assert(Math.abs(pt.z-root.position.z)<.107&&pt.y<.129);
  }
  assert(hits>3);assert(height>.163);
 }
});
