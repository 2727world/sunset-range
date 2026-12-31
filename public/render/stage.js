import {Receiver} from './receiver.js';
import {FieldDeck} from './soundwalk.js';
import {interview} from './staff.js';
import {LunchTable} from './takeaway.js';
import {atEnd,custom,returning,nextDrop} from '../core/freight.js';
import {locals} from '../core/community.js';
import {Utility} from './utility.js';
import {Yard} from './yard.js';
import {Barn} from './barn.js';
import {FeedingStation} from './offering.js';
import {herdDetail} from './herd-detail.js';
import {Chiller} from './chiller.js';
import {Butcher} from './butcher.js';
import {CollectingYard} from './workingdog.js';
import {Pasture} from './pasture.js';
import {SideBench} from './sidebench.js';
import {SampleBoard} from './slice.js';
import {ServiceCounter} from './pass.js';
import {Range,newRenderer,environment} from './world.js';
import {loadWorld,loadTrail,makeHuman} from './assets.js';
import {Film} from './film.js';
import {Kitchen} from './kitchen.js';

export class Stage{
 constructor(canvas,prefs){
  this.canvas=canvas;this.holder=canvas.parentNode;this.prefs=prefs;
  this.renderer=newRenderer(canvas,prefs.quality);
  this.env=environment(this.renderer);this.film=new Film(this.renderer);
  this.aspect=1;this.factor=1;this.lastTarget=null;
 }
 get trailReady(){return !!(this.world?.assets.horse&&this.world.assets.sheepdog)}
 trailAssets(){return loadTrail(this.world.assets)}
 async load(progress,onlyKitchen=false,needTrail=false){
  if(!this.world&&!onlyKitchen){
   const assets=await loadWorld((f,task)=>progress(task||'正在搭建牧场',12+f*48));
   this.world=new Range(this.renderer,this.env,assets);
   this.pass=new ServiceCounter(this.world.scene);
   this.receiver=new Receiver(this);
  }
  // A new solo game enters the ranch without waiting for the trail.
  // Restores and shared sessions need both companions before the first tick.
  if(!onlyKitchen&&!this.trailReady){
   if(needTrail){progress('正在备好马鞍',64);await this.trailAssets()}
   else this.trailAssets().catch(()=>{});
  }
  if(!this.bench){progress('正在预热铁板',73);this.bench=new Kitchen(this.env)}
  this.quality();
  progress('正在整理工作台',93);
 }
 // Material compilation and texture upload can block both tabs when two
 // fresh players see the ranch for the first time. Finish a real frame on
 // the loading screen before we open either multiplayer connection.
 async primeRanch(initial){
  const key=this.prefs.quality;
  if(this.warmQuality===key)return;
  this.world.team(null,0,false);
  this.ranch(initial,.001,{},'');
  const gl=this.renderer.getContext(),fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
  if(!fence)return;
  const deadline=performance.now()+25000;
  try{
   gl.flush();
   while(!gl.isContextLost()&&performance.now()<deadline){
    const state=gl.clientWaitSync(fence,0,0);
    if(state!==gl.TIMEOUT_EXPIRED)break;
    await new Promise(resolve=>setTimeout(resolve,20));
   }
  }finally{gl.deleteSync(fence)}
 }
 quality(){
  this.renderer.shadowMap.enabled=this.prefs.quality!=='low';
  this.renderer.shadowMap.needsUpdate=true;
  if(this.world)this.world.lights.sun.shadow.needsUpdate=true;
  // Changing rooms on the same device shouldn't discard a useful
  // resolution estimate. Explicit quality changes get a new estimate.
  if(this.previousQuality!==this.prefs.quality)this.factor=1;
  this.previousQuality=this.prefs.quality;this.resize();
 }
 resize(){
  const target=document.getElementById('lineView'),box=target?.getBoundingClientRect();
  const w=box?.width||innerWidth,h=box?.height||innerHeight;
  Object.assign(this.holder.style,{left:(box?.left||0)+'px',top:(box?.top||0)+'px',width:w+'px',height:h+'px'});
  const mode=this.prefs.quality;
  const dpr=Math.min(mode==='low'?1:mode==='high'?2:1.4,devicePixelRatio);
  const budget=mode==='high'?2680000:mode==='low'?520000:1330000;
  const size=Math.min(dpr,Math.sqrt(budget/Math.max(1,w*h)))*this.factor;
  const width=Math.max(1,Math.round(w*size)),height=Math.max(1,Math.round(h*size));
  if(width!==this.canvas.width||height!==this.canvas.height)this.renderer.setSize(width,height,false);
  this.aspect=w/h;
  // HUD and hit testing stay in CSS pixels. Vary only the density of
  // decorative geometry, never the food, paths or physics of the herd.
  this.detail=mode==='low'?0:mode==='medium'?1:2;
  this.density=[.26,.68,1][this.detail]*(mode==='low'?this.factor:1);
  if(this.world){
   const grass=this.world.grass.geometry;
   grass.setDrawRange(0,36*Math.floor(grass.index.count/36*this.density));
   this.world.camera.aspect=this.aspect;this.world.camera.updateProjectionMatrix();
  }
 }
 handover(s,dt,hand){
  this.lastTarget='world';
  const w=this.world;
  w.step(s,dt,{},this.prefs.motion);
  this.pass.set(null);
  const table=this.lunch??=new LunchTable(w);
  table.update(s,dt,this.prefs.motion,hand,this.aspect);
  w.truck.visible=false;
  try{this.film.render(w.scene,w.camera,{bloom:.058,off:this.prefs.quality!=='high'})}
  finally{w.truck.visible=true}
 }
 record(s,u,dt){
  this.lastTarget='world';
  (this.deck??=new FieldDeck(this.world)).render(this,s,u,dt);
 }
 interview(s,id,dt){interview(this,s,id,dt)}
 ranch(s,dt,motion,panel,cowId,land,net,offer,preview){
  this.lastTarget='world';
  const w=this.world,cam=w.camera;
   this.receiver.idle(s);
   w.step(s,dt,motion,this.prefs.motion);
   if(s.today.route?.hot)(this.lunch??=new LunchTable(w)).update(s,dt,this.prefs.motion,null,this.aspect);
   else if(this.lunch?.key)this.lunch.clear();
   const board=w.special(s,panel==='start'?preview:null);
   w.shelf.step(s,panel==='regulars'?preview:null);
  const served=s.review&&s.served;
  this.pass.update(served,dt,this.prefs.motion);
  const greeting=s.awaitGuest||s.review;
  const fov=offer?47:served?47:greeting?(this.aspect<=1?46:38):63;
  if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix()}
   w.farmland.step(s,land,dt,net,this.prefs.motion);
  let focus=0;
  if(this.feeder)this.feeder.root.visible=false;
  const offered=offer&&w.cows.get(offer.tag);
  if(panel==='regulars'&&preview){
   w.player.root.visible=false;
   const area=document.getElementById('cabinet')?.getBoundingClientRect();
   const d=w.shelf.camera(cam,preview,area);
   w.renderer.toneMappingExposure=1.18;
   w.scene.environmentIntensity=.54;
   try{this.film.render(w.scene,cam,{focus:d,bloom:.051,off:this.prefs.quality!=='high'})}
   finally{cam.clearViewOffset()}
   return;
  }
  if(panel==='wardrobe'&&preview){
   w.player.root.visible=false;
   const form=this.mannequin??=makeHuman(w.assets.rancher,0,true);
   if(!form.root.parent)w.scene.add(form.root);
   form.wear(preview);form.dress(!preview.apron);form.root.visible=true;
   form.root.position.set(15.28,.385,-8.24);form.root.rotation.y=preview.angle;
   form.update(this.prefs.motion?w.clock:0);
   const area=document.getElementById('mirror')?.getBoundingClientRect();
   const cw=innerWidth,ch=innerHeight,d=preview.near?1.42:2.86;
   const target=preview.near?1.807:1.333;
   cam.position.set(15.28,target+.078,-8.24+d);cam.lookAt(15.28,target,-8.24);
   const height=preview.near?1.123:2.194;
   cam.fov=Math.atan(height*ch/(2*d*(area?.height||ch)))*360/Math.PI;
   cam.setViewOffset(cw,ch,cw/2-(area?.x||0)-(area?.width||cw)/2,ch/2-(area?.y||0)-(area?.height||ch)/2,cw,ch);
   cam.updateMatrixWorld();
   w.home(s,this.prefs.motion?w.clock:0,cam.position,true);
   w.lamp.position.set(14.56,2.52,-6.33);w.lamp.intensity=6.91;
   w.scene.environmentIntensity=.36;
   w.renderer.toneMappingExposure=1.18;
   try{this.film.render(w.scene,cam,{focus:d-.06,bloom:.082,off:this.prefs.quality!=='high'})}
   finally{cam.clearViewOffset();form.root.visible=false;w.lamp.position.set(14.72,2.61,-7.04)}
   return;
  }
  if(offered){
   w.portrait(offered);this.feeder??=new FeedingStation(w.scene);
   this.feeder.root.visible=true;
   focus=this.feeder.camera(w,offer,offered,this.aspect,this.prefs.motion);
  }else if(w.care.cow){w.portrait(w.care.cow,true);focus=w.care.camera(w,dt,this.aspect)}
  else if(panel==='herd'&&innerWidth>740){
   const cow=w.cows.get(cowId);
   if(cow){
    w.portrait(cow);const {ox}=cow,p=ox.position;
    const size=ox.scale.y,a=.61;
    const dist=3.34*size;
    cam.position.set(p.x+dist*Math.sin(a),1.485*size,p.z+dist*Math.cos(a));
    const bias=Math.atan(.59*this.aspect*Math.min(.79,508/innerWidth));
    cam.rotation.set(-.155,a-bias,0,'YXZ');
    cam.updateMatrixWorld();w.player.root.visible=false;
    ox.rotation.y=.18;
    cow.update(w.clock,0,false,true);
    if(motion.act)cow.rig.Head.rotation.x+=.4*motion.act;
    focus=dist*.86;
   }
  }else if(custom(s.today.route)&&w.driving&&w.view===3&&
   (s.today.route.busy||atEnd(s.today.route)||!s.today.route.step)&&this.prefs.motion){
   // Cut to the tailgate for the handoff. The overhead doors always
   // face the road, even if the driver parked a little out of square.
   const r=s.today.route,p=w.truck.position,d=r.east?1:-1;
   const wide=this.aspect>1.17;
   if(!r.step){
    cam.position.set(p.x-(wide?2.11:2.42),p.y+2.838,p.z-(wide?3.875:5.53));
    cam.lookAt(p.x+.285,p.y+1.48,p.z-1.457);
   }else{
    const front=returning(r)?-d:d;
    const corner=atEnd(r);
    const gap=corner?(wide?7.211:10.297):wide?3.476:6.567;
    cam.position.set(p.x-front*(corner?5.84:3.181),p.y+(corner?3.023:2.868),p.z-front*gap);
    if(corner){
     const site=nextDrop(r);
     cam.lookAt(site.x-front*(wide?1.364:.789),p.y+(wide?2.115:1.854),site.z+front*9.23);
    }else cam.lookAt(p.x-front*(wide?1.403:.65),p.y+1.528,p.z+front*(wide?1.284:1.954));
   }
   cam.updateMatrixWorld();
  }else if(panel==='town'&&s.state==='ranch'){
   const v=locals[preview],portrait=innerWidth<720&&innerHeight>innerWidth,ratio=Math.min(innerWidth*.465,421)/innerWidth;
   const frame=portrait?0:Math.atan(.62*ratio*this.aspect);
   if(v){
    const guest=w.keepers?.[preview];
    cam.position.set((guest?.x??v.x)+.184,1.887,(guest?.z??39.31)-(portrait?2.48:1.93));
    cam.rotation.set(portrait?-.349:-.107,Math.PI-frame-.093,0,'YXZ');
    focus=2.15;
   }else{
    cam.position.set(4.49,3.31,26.328);
    cam.rotation.set(portrait?-.346:-.06,Math.PI-.241-frame,0,'YXZ');
   }
   cam.updateMatrixWorld();w.player.root.visible=false;
   w.renderer.toneMappingExposure=1.17;
  }else if(panel==='house'&&s.state==='ranch'&&innerWidth>740){
   cam.position.set(15.526,2.042,-5.382);
   cam.rotation.set(-.153,-.128,0,'YXZ');cam.updateMatrixWorld();
   w.home(s,this.prefs.motion?w.clock:0,cam.position,true);
   w.player.root.visible=false;w.renderer.toneMappingExposure=1.23;
  }else if(panel==='start'&&s.state==='ranch'){
   if(s.bestRuns?.right||s.bestRuns?.left){
    const tight=this.aspect<1.32;
    cam.position.set(tight?1.264:.435,1.74,-3.253);
    cam.lookAt(tight?1.069:.046,1.459,1.55);
   }else if(board){
    const tight=this.aspect<1.5;
    cam.position.set(tight?.53:.132,1.699,-3.32);
    cam.lookAt(tight?.095:-.493,1.494,1.55);
   }else{
    cam.position.set(-.19,1.69,-3.24);
    cam.lookAt(this.aspect>1?-1.62:-.4,1.44,1.55);
   }
   cam.updateMatrixWorld();
   w.player.root.visible=false;
   w.renderer.toneMappingExposure=1.07;
  }else if(served){
    const portrait=this.aspect<=1;
    const bias=Math.atan(.435*this.aspect*.319);
    const extra=served.sides.length;
    const distance=portrait?Math.max(1.474,(extra?1.046:.77)/this.aspect):
     extra?Math.max(.944,1.65/this.aspect):.804;
    cam.position.set(.025,portrait?1.496:1.421,-1.248-distance);
    cam.rotation.set(portrait?-.14-.106/distance:.003,Math.PI-(portrait?0:bias),0,'YXZ');
    cam.updateMatrixWorld();w.player.root.visible=false;
    focus=distance+.19;
    w.renderer.toneMappingExposure=1.01;
    w.lights.hidden[2].intensity*=.34;
    const g=w.guests[0];
    if(g){
     g.rig.Face.rotation.x+=.077;
     g.rig.Face.rotation.y+=.021;
    }
  }else if(greeting&&w.crossing){
    const v=w.crossing,portrait=this.aspect<=1;
    const angle=portrait?-.042:Math.atan(.151*this.aspect);
    const d=portrait?4.13:3.93;
    cam.position.set(v.x+.296,1.313,v.z-d);
    cam.rotation.set(portrait?-.201:-.047,Math.PI-angle-.071,0,'YXZ');
    cam.updateMatrixWorld();w.player.root.visible=false;
    focus=d;w.renderer.toneMappingExposure=1.21;
  }else if(greeting){
    // Stay on the till side of the counter. Frame the face beside the
    // ticket on desktop and above it when the receipt docks at the bottom.
    const portrait=this.aspect<=1,g=w.guests[0];
    if(g)g.rig.Face.rotation.y+=portrait?-.006:-.122;
    cam.position.set(portrait?.09:.124,1.735,portrait?-2.118:-1.99);
    const bias=portrait?0:Math.atan(.344*this.aspect*.35)+Math.atan(.04/1.814);
    cam.rotation.set(portrait?-.169:-.07,Math.PI-bias,0,'YXZ');
    cam.updateMatrixWorld();w.player.root.visible=false;
    focus=(g?.root.position.z??.181)+1.92;
    w.renderer.toneMappingExposure=1.12;
    w.lights.hidden[2].intensity*=.57;
  }
  herdDetail(w.cows,cam,offered||w.care.cow||(panel==='herd'&&w.cows.get(cowId)),this.detail===0?.69:1);
  this.film.render(w.scene,cam,{focus,bloom:.164,off:this.prefs.quality!=='high'});
  if(!panel&&!s.k&&!greeting&&!s.today.route)this.warmQuality=this.prefs.quality;
 }
 chill(s,u,dt){
  this.chiller??=new Chiller(this.env);
  const fridge=this.chiller;
  fridge.step(s,u,dt,this.prefs.motion);
  this.lastTarget='chiller';this.renderer.toneMappingExposure=.97;
  this.film.render(fridge.scene,fridge.camera,{bloom:.06,off:this.prefs.quality!=='high'});
 }
 prepare(s,u,dt){
  this.butcher??=new Butcher(this.env);
  const board=this.butcher;
  board.step(s,u,dt,this.prefs.motion,this.lastTarget!=='butcher');
  this.lastTarget='butcher';this.renderer.toneMappingExposure=.98;
  this.film.render(board.scene,board.camera,{bloom:.064,off:this.prefs.quality!=='high'});
 }
 backroom(s,u,dt){
  this.utility??=new Utility(this.env);
  const room=this.utility;
  room.step(s,u,dt,this.aspect,this.prefs.motion);
  this.lastTarget='utility';this.renderer.toneMappingExposure=.947;
  this.film.render(room.scene,room.camera,{bloom:.048,off:this.prefs.quality!=='high'});
 }
 garage(s,u,dt){
  this.yard??=new Yard(this.world.assets,this.env);
  const shop=this.yard;
  shop.step(s,u,dt,this.aspect,this.prefs.motion);
  this.lastTarget='yard';this.renderer.toneMappingExposure=.982;
  this.film.render(shop.scene,shop.camera,{bloom:.074,off:this.prefs.quality!=='high'});
 }
 shed(s,u,net,dt){
  this.barn??=new Barn(this.world.assets,this.env);
  const room=this.barn;
  room.step(s,u,net,dt,this.aspect,this.prefs.motion,this.lastTarget!=='shed');
  herdDetail(room.cows,room.camera,null,this.detail===0?.63:1);
  this.lastTarget='shed';this.renderer.toneMappingExposure=1;
  this.film.render(room.scene,room.camera,{bloom:.088,off:this.prefs.quality!=='high'});
 }
 gather(s,dt,seat){
  const yard=this.collect??=new CollectingYard(this.world.assets,this.env);
  yard.step(s,dt,this.aspect,seat,this.prefs.motion,this.lastTarget!=='muster');
  this.lastTarget='muster';this.renderer.toneMappingExposure=.956;
  this.film.render(yard.scene,yard.camera,{bloom:.083,off:this.prefs.quality!=='high'});
 }
 pasture(s,dt,seat,close,lens,aim,track,controlYaw){
  this.meadow??=new Pasture(this.world.assets,this.env);
  if(this.lastTarget!=='pasture'){this.meadow.ready=false;this.meadow.pan=this.meadow.tilt=0}
  this.lastTarget='pasture';
  const m=this.meadow;
  m.track=track;m.controlYaw=controlYaw;m.chat=this.chat;
  m.land.grass(this.density);m.land.foliage(this.detail);
  m.step(s,dt,this.aspect,seat,close,this.prefs.motion,lens,aim);
  this.renderer.toneMappingExposure=.98;
  this.film.render(m.scene,m.camera,{bloom:.116,focus:lens?.focus||0,off:this.prefs.quality!=='high'});
 }
 showCut(patty){
  this.board??=new SampleBoard(this.env);
  this.board.place(patty,this.prefs.motion);
  this.lastTarget='cut';this.resize();
 }
 cut(dt){
  const focus=this.board.step(dt,this.aspect);
  this.renderer.toneMappingExposure=1.01;
  this.film.render(this.board.scene,this.board.camera,{focus,bloom:.09,strength:.74,off:this.prefs.quality!=='high'});
 }
 cook(s,dt,u){
  if(u.bay){
   this.side??=new SideBench(this.env);
   this.lastTarget=u.bay;this.renderer.toneMappingExposure=.995;
   this.side.step(s.k,u,dt,this.aspect,this.prefs.motion);
   this.film.render(this.side.scene,this.side.camera,{bloom:.086,off:this.prefs.quality!=='high'});
   return;
  }
  const bench=this.bench;
  if(this.lastTarget!=='kitchen'){bench.camReady=false;this.lastTarget='kitchen'}
  this.renderer.toneMappingExposure=1;
  if(bench.inspect!==u.inspect){bench.angle=u.inspect===4?.105:0;bench.inspect=u.inspect;if(!this.prefs.motion)bench.camReady=false}
  bench.step(s.k,dt,this.aspect,u.i,this.prefs.motion);
  const inspect=u.inspect===4;
  this.film.render(bench.scene,bench.camera,{bloom:.117,focus:inspect?1.72:0,strength:1.15,off:this.prefs.quality!=='high'});
 }
}
