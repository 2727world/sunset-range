import {homeHerd} from '../core/nightpen.js';
import {traffic} from './crossing.js';
import {houseColours} from './pennant.js';
import {mainStreet} from './mainstreet.js';
import {square,neighborAt,doorstep} from '../core/street.js';
import {packedRolls} from './hay.js';
import {troughs} from './trough.js';
import {yardBarn} from './shed.js';
import {atBarn} from '../core/barn.js';
import {homestead} from './homestead.js';
import {appearance} from '../core/wardrobe.js';
import {stepCycle} from './feet.js';
import {localHands} from './staff.js';
import {swingDoor} from '../core/entrance.js';
import {chase,floorAt as height} from '../core/sight.js';
import {specialBoard} from './special.js';
import {clearView,safePoint,courtyard,dismount,pickup,driveable,driveStep,restartTruck} from '../core/navigation.js';
import {penSlot,resetPen,penStep,penWalk} from '../core/pens.js';
export {grazingSpot} from '../core/pens.js';
export {blocked} from '../core/navigation.js';
import {growth} from './herd-detail.js';
import {Farmland} from './farm.js';
import {steer,wrapAngle,followAngle} from '../core/steering.js';
import {Grooming,coat} from './care.js';
import * as T from 'three';
import {souvenirs} from './souvenirs.js';
import {dinerGallery} from './gallery.js';
import {buildHaul} from './haul.js';
import {haulStep,loading,legacy,fuelRate} from '../core/route.js';
import {vehicleStep} from '../core/pilot.js';
import {custom,atEnd,collecting,backHome} from '../core/freight.js';
import {roadY} from '../core/highway.js';
import {Highway} from './highway.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {sky,earth,landscape,precipitation} from './valley.js';
import {makeCow,makeHuman,loadWorld,blob,glow,tex,canvasMap} from './assets.js';
import {clamp} from '../core/catalog.js';
import {visitors} from './visitors.js';

const PI=Math.PI;
export const sites={
 town:square,
 farm:{label:'草田',at:[21.28,3.47],spot:[19.22,4.55],yaw:-1.13,target:1.35,reach:3.14},
 garden:{label:'菜园',at:[20.24,10.33],spot:[20.24,11.48],yaw:0,target:1.42,reach:5.76},
 barn:{label:'牛舍',at:[-22,-7],spot:[-21.18,-4.3],yaw:.28,target:1.54,reach:4.7},
 herd:{label:'围场',at:[-17.51,.38],spot:[-14.4,2.52],yaw:.76,target:1.57,reach:5.9},
 water:{label:'风车井',at:[-14.8,-3.76],spot:[-14.5,-1.96],yaw:.18,target:1.1,reach:3.2},
 prep:{label:'制饼台',at:[-3.11,-3.55],spot:[-3.12,-2.34],yaw:0,target:1.79,reach:2.25},
 cold:{label:'冷库',at:[-5.45,-3.48],spot:[-5.33,-2.18],yaw:.04,target:1.77,reach:2.42},
 start:{label:'餐厅',at:[0,-.33],spot:[.26,3.09],yaw:.064,target:1.51,reach:3.76},
 cook:{label:'铁板',at:[0,-3.54],spot:[0,-2.44],yaw:0,target:1.49,reach:2.15},
 sink:{label:'水槽',at:[3.17,-3.64],spot:[3.13,-2.34],yaw:0,target:1.58,reach:2.21},
 house:{label:'木屋',at:[15,-5.8],spot:[15,-2.78],yaw:0,target:1.94,reach:4.37},
 gas:{label:'车库',at:[11.6,6.66],spot:[11.6,8.71],yaw:.02,target:2.13,reach:3.41},
 road:{label:'集市',at:[2.24,8.22],spot:[1.28,12.2],yaw:.24,target:2.33,reach:4.25},
 office:{label:'账房',at:[16.92,-8.11],spot:[16.109,-7.555],yaw:-.84,target:1.69,reach:2.07}
};
export function newRenderer(canvas,quality='high'){
 const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:quality!=='low',powerPreference:'high-performance',preserveDrawingBuffer:false});
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.shadowMap.enabled=quality!=='low';renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.setPixelRatio(1);
 return renderer;
}
export function environment(renderer){
 const pre=new T.PMREMGenerator(renderer),room=new RoomEnvironment();
 const env=pre.fromScene(room,.035);pre.dispose();room.dispose();return env;
}
function sunRig(scene){
 const sun=new T.DirectionalLight(0xfff0ca,3);
 sun.castShadow=true;
 const c=sun.shadow.camera;
 c.near=1;c.far=125;c.left=c.bottom=-22;c.right=c.top=22;c.updateProjectionMatrix();
 sun.shadow.mapSize.set(2048,2048);
 sun.shadow.normalBias=.018;sun.shadow.bias=-.00019;sun.shadow.radius=2;
 sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true;
 const hemi=new T.HemisphereLight(0xb4d9ff,0x917153,1.28);
 scene.add(sun,sun.target,hemi);
 // Only four lights illuminate the room. Small bulbs use inexpensive camera-facing halos.
 const hidden=[];
 const point=(x,y,z,r,p,col)=>{
   const l=new T.PointLight(col,p,r,1.74);l.position.set(x,y,z);scene.add(l);hidden.push(l);return l;
 };
 const bulbs=[];
 for(const k of [-1,1]){
  point(k*4.55,2.19,2.07,7,5.3,0xffb674);
  for(const [x,z] of [[5.83,-.52],[5.63,3.25]])bulbs.push(glow(scene,k*x,2.386,z,1.42,1.31,0xff9e42,.32));
 }
 point(0,2.47,-2.41,8,10,0xfff1cd);
 point(0,2.76,5.52,9,5,0xff9f56);
 for(let i=-2;i<=2;i++)bulbs.push(glow(scene,i*1.85,2.362,-.85,1.112,1.17,0xffb363,.41));
 for(let i=-4;i<=4;i++)bulbs.push(glow(scene,i*1.158,5.03,4.313,2.2,2.67,0xff913d,.27));
 bulbs.push(glow(scene,-8.6,4.76,10.39,5.8,5.6,0xff5e25,.43));
 for(const s of [-1,0,1])bulbs.push(glow(scene,-22+s*3.8,4.041,-6.235,1.66,1.44,0xffbf70,.4));
 for(const s of [-1,1])bulbs.push(glow(scene,15+s*2.197,1.89,-4.608,3.82,3.42,0xff8f32,.48));
 return {sun,hemi,hidden,bulbs};
}
function addContacts(scene){
 blob(scene,0,.008,0,22,16,.87);
 blob(scene,-22,.008,-11.4,18,13,.74);
 blob(scene,15,.008,-8,13,12,.77);
 blob(scene,0,.163,-1,14,3,.7);
 for(const s of [-1,1]){
   blob(scene,s*5.67,.168,3.25,4,3.84,.87);
   for(const x of [3.09,2.17])blob(scene,x*s,.169,.09,1.014,1.04,.62);
 }
 for(const x of [-15,-26])for(const z of [5.9,-3.8])blob(scene,x,.013,z,5.42,1.91,.74);
}
// Both sides of the register share one emissive display. Keep a single
// canvas and upload only when the bill changes, even at high refresh rates.
function till(diner){
 const fixed=diner.getObjectByName('Counter_display');if(fixed)fixed.visible=false;
 const map=canvasMap(512,196,()=>{});
 const mat=new T.MeshBasicMaterial({map,toneMapped:false});
 for(const front of [true,false]){
  const display=new T.Mesh(new T.PlaneGeometry(.363,.137),mat);
  display.position.set(-.78,1.484,front?-.947:-1.154);
  display.rotation.set(front?-.19:0,front?0:PI,0);
  diner.add(display);
 }
 const ctx=map.image.getContext('2d');let previous=-1;
 return s=>{
  const amount=s.review?.earned??s.ticket?.price??s.today.income;
  if(previous===amount)return;
  previous=amount;
  ctx.fillStyle='#0c2021';ctx.fillRect(0,0,512,196);
  ctx.fillStyle='#bbffe1';ctx.shadowColor='#42e7a5';ctx.shadowBlur=22;
  ctx.font='bold 108px monospace';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText('$'+Number(amount).toFixed(2),256,104,465);map.needsUpdate=true;
 };
}
export class Range {
 constructor(renderer,env,assets){
   this.renderer=renderer;this.assets=assets;
   this.scene=new T.Scene();this.scene.environment=env.texture;this.scene.environmentIntensity=.57;
   this.scene.fog=new T.FogExp2(0xffecce,.0095);
   this.camera=new T.PerspectiveCamera(63,1,.033,350);
   this.camera.rotation.order='YXZ';
   this.atm=sky(this.scene);this.ground=earth(this.scene,this.atm);
   this.grass=landscape(this.scene,this.atm.U);
   this.weather=precipitation(this.scene);
   this.scene.add(assets.diner,assets.ranch);
   this.doors=['DoorL','DoorR','Chime'].map(k=>assets.diner.getObjectByName(k));
   this.home=homestead(this.scene);this.yardBarn=yardBarn(this.scene);this.troughs=troughs(this.scene);
   this.bales=packedRolls(this.scene,assets.ranch);
   this.gallery=dinerGallery(this.scene);this.shelf=souvenirs(this.scene);
   this.doorAngle=0;this.register=till(assets.diner);this.special=specialBoard(this.scene);
   this.rotor=assets.ranch.getObjectByName('Rotor');
   addContacts(this.scene);
   this.glowing=new Set();
   this.scene.traverse(obj=>{if(obj.isMesh&&obj.material.userData?.glow)this.glowing.add(obj.material)});
   this.lights=sunRig(this.scene);
   this.lamp=new T.PointLight(0xffddae,4.5,5.9,1.86);
   this.lamp.position.set(14.72,2.61,-7.04);this.scene.add(this.lamp);
   this.player=makeHuman(assets.rancher,0,true);this.scene.add(this.player.root);
   this.people=[this.player];this.partners=new Map();
   this.truck=assets.truck.clone();this.scene.add(this.truck);this.truck.position.set(6.77,.01,9.34);this.truck.rotation.y=-1.12;
   blob(this.truck,0,.016,0,3.98,7.42,.88);
   this.highway=new Highway(this.scene);this.traffic=traffic(this.scene,assets);
   this.colours=houseColours(this.scene);
   this.town=mainStreet(this.scene,assets.rancher);
   this.haul=buildHaul(this.scene,this.truck,assets.rancher);this.haul.update(null,0);
   this.wheels=['FL','FR','BL','BR'].map(n=>this.truck.getObjectByName('Wheel'+n));
   this.care=new Grooming(this.scene);this.guests=[];this.cows=new Map();this.bodies=[];this.person=new T.Vector3();
   this.view=1;this.yaw=0;this.pitch=-.09;this.wheel=0;this.speed=0;this.driving=false;
   this.cameraYaw=0;this.arm=3.31;this.lookTime=0;this.walk=0;
   this.breathe=0;this.clock=0;this.target=new T.Vector3();this.screen=new T.Vector3();this.sunset=-1;this.quality='high';
   this.farmland=new Farmland(this);
   this.travel('herd');
 }
 truckBody(){
  const {position:p,rotation:r}=this.truck;
  return pickup(p.x,p.z,r.y);
 }
 putTruck(t){
  this.truck.position.set(t.x,height(t.x,t.z),t.z);
  const grade=(roadY(t.x+1.73)-roadY(t.x-1.73))/3.46;
  this.truck.rotation.set(-Math.atan(grade*t.sn),t.angle,Math.atan(grade*t.cs),'YXZ');
 }
 handbrake(){
  this.speed=0;this.parkBrake=true;
 }
 park(){
  this.putTruck(restartTruck());this.speed=0;this.parkBrake=false;
 }
 resumeHaul(route){
  this.parkBrake=false;
  let t=pickup(route.x,route.z,route.angle);
  if(!driveable(t,this.bodies)){
   t=restartTruck(route);
   Object.assign(route,{x:t.x,z:t.z,angle:t.angle,parked:true});
   if(!legacy(route)&&!collecting(route))route.busy=0;
  }
  this.putTruck(t);this.yaw=wrapAngle(t.angle+PI);this.pitch=-.17;this.lookTime=0;
  this.person.copy(this.truck.position);this.driving=true;this.speed=0;this.view=3;
  this.routeEvent='';this.positionCamera(0);
 }
 recover(route){
  this.lookTime=0;this.speed=0;
  if(route){
   if(route.busy||(custom(route)?atEnd(route)||backHome(route):route.step===4))return '装卸中，请稍等';
   const {x,z,angle}=restartTruck(route);
   Object.assign(route,{x,z,angle,parked:!route.step});
   this.resumeHaul(route);
   return route.step>=2?'已扶正车身，沿公路继续送货':route.step&&legacy(route)?'已回到公路交叉口，继续送货':'已回到装货点，继续送货';
  }
  if(this.driving){
   this.park();this.person.copy(this.truck.position);this.yaw=PI+this.truck.rotation.y;
   this.pitch=-.12;this.positionCamera(0);return '皮卡已回到停车位';
  }
  const p=courtyard(this.truckBody(),this.bodies);
  this.place(p,0,-.09);return '已回到餐厅门前';
 }
 place({x,z},yaw,pitch){
  this.driving=false;this.speed=0;this.lookTime=0;
  this.yaw=wrapAngle(yaw);this.pitch=pitch;
  this.passage={};this.laneUntil=0;this.player.cycle=null;
  this.person.set(x,height(x,z),z);
  this.player.root.rotation.y=PI+this.yaw;
  this.positionCamera(0);
 }
 travel(key){
  const loc=sites[key];if(!loc)return;
  const spot=safePoint(...loc.spot,this.truckBody(),this.bodies);
  this.place(spot,key==='herd'&&this.camera.aspect<.82?1.087:loc.yaw,['cold','prep','cook','sink'].includes(key)?-.18:-.086);
 }
 visit(id){
  this.place(doorstep(id),PI,.046);
 }
 besideTruck(){
  const t=this.truckBody(),p=dismount(t,this.bodies)||safePoint(t.x,t.z,t,this.bodies);
  this.place(p,Math.atan2(p.x-t.x,p.z-t.z),-.12);
 }
 ride(){
  const t=this.truckBody();
  if(this.driving){
   const exit=dismount(t,this.bodies);
   if(!exit)return '旁边没有下车空间，点「脱困」回停车位';
   this.place(exit,t.angle+PI,-.09);return '';
  }
  if(this.truck.position.distanceTo(this.person)>4.1)return '先走到皮卡旁边';
  this.driving=true;this.yaw=wrapAngle(t.angle+PI);this.pitch=-.09;this.speed=0;this.lookTime=0;
  this.person.copy(this.truck.position);this.positionCamera(0);return '';
 }
 near(){
   if(this.driving)return 'truck';
   const x=this.person.x,z=this.person.z;
   if(neighborAt(x,z))return 'town';
   if(atBarn(this.person))return 'workroom';
   if(x>2.72&&x<4.56&&z>2.846&&z<4.31)return 'cabinet';
   const vals=Object.entries(sites).map(([id,s])=>[id,Math.hypot(x-s.at[0],z-s.at[1]),s.reach]);
   vals.push(['truck',this.truck.position.distanceTo(this.person),3.6]);
   for(const [i,w] of this.cows)vals.push(['cow'+i,this.person.distanceTo(w.ox.position),2.28]);
   const eye={x,y:this.person.y+1.676,z};
   const visible=([id,d,r])=>{
    if(d>r)return false;
    if(id==='truck')return clearView(eye,{x:this.truck.position.x,y:1.854,z:this.truck.position.z});
    const at=sites[id]?.at;
    if(!at){
     const c=this.cows.get(+id.slice(3))?.ox.position;
     return c&&clearView(eye,{x:c.x,y:c.y+1.621,z:c.z});
    }
    const insideDiner=Math.abs(x)<7.149&&Math.abs(z)<4.826;
    if(['start','cold','cook','prep','sink'].includes(id)&&!insideDiner)return false;
    if(id==='office'&&(x<11.76||x>18.25||z> -5.03||z< -10.84))return false;
    const distance=({water:.5,gas:.74,farm:1.27,garden:.29,office:.54,prep:.47,cold:.47,cook:.47,sink:.47})[id]||0;
    return clearView(eye,{x:at[0],y:height(...at)+1.72,z:at[1]},distance);
   };
   return vals.filter(visible).sort((a,b)=>(a[1]+(a[0]==='herd'?1.4:0))-(b[1]+(b[0]==='herd'?1.4:0)))[0]?.[0]??null;
 }
 look(x,y){
   this.yaw=wrapAngle(this.yaw-x*.0037);this.pitch=clamp(this.pitch-y*.0033,-1.36,1.08);
   this.cameraYaw=this.yaw;this.lookTime=.84;
 }
 syncHerd(s){
   const herd=homeHerd(s);
   const count=[0,0],sizes=[0,0],stock=[];
   const layout=s.seed+':'+herd.map(c=>c.id+'/'+c.field+'/'+c.breed).join(',');
   const change=this.layout!==layout;this.layout=layout;
   for(const c of herd)sizes[c.field]++;
   for(const [id,h] of this.cows){
     const c=herd.find(c=>c.id===id);
     if(!c||c.breed!==h.breed){
       h.ox.removeFromParent();h.dispose();this.cows.delete(id);
     }
   }
   for(const c of herd){
     const j=count[c.field]++;
     const crowded=sizes[c.field]>8;
     let cow=this.cows.get(c.id);
     if(!cow){
       cow=makeCow(this.assets.cattle,c);coat(cow);
       cow.breed=c.breed;
       this.cows.set(c.id,cow);this.scene.add(cow.ox);
     }
     cow.crowded=crowded;cow.home=penSlot(c.field,j,crowded);
     cow.c=cow.animal=c;cow.ox.visible=true;
     growth(cow,c);cow.size=cow.ox.scale.z;
     stock.push(cow);
     if(cow.coatU)cow.coatU.dust.value=clamp((100-c.clean)/60,0,.9);
   }
   this.bodies=resetPen(stock,change);
   for(const c of stock){
    const b=c.body;
    c.ox.position.set(b.x,.008,b.z);c.ox.rotation.y=Math.atan2(b.sn,b.cs);
   }
 }
 portrait(cow,brush=false){
   // Reserve the open strip beside the small gate in the selected pen for
   // close work. Restore each live body on the very next world step.
   const x=cow.c.field?(brush?-31.43:-28.58):(brush?-20.11:-18.31);
   const z=brush?-.42:-1.01;
   cow.ox.position.set(x,.008,z);
   this.player.root.visible=false;
   for(const h of this.people)if(h&&h!==this.player)h.root.visible=false;
   for(const c of this.cows.values())if(c!==cow){
    const b=c.body;
    c.ox.visible=Math.hypot(b.x-x,b.z-z)>3.85&&b.z<z+1.25;
   }
 }
 light(min,weather,t){
   const scene=this.scene,atm=this.atm.U;
   const dark=clamp((min-1103)/124,0,1),dusk=Math.max(clamp((min-870)/206,0,1),clamp((568-min)/218,0,1));
   const day=1-dark;
   const storm=weather==='rain'?1:weather==='frost'?.66:0;
   const {sun,hemi,bulbs,hidden}=this.lights;
   const h=Math.max(.044,Math.sin((min-344)*PI/816));
   const vector=new T.Vector3(min<746?1:-.63,h*1.51,.41).normalize();
   atm.uSun.value.set(vector.x,vector.y,-vector.z).normalize();
   atm.uClock.value=t;atm.uNight.value=dark;atm.uDusk.value=dusk;atm.uWeather.value=storm;
   const here=this.camera.position;
   if(sun.target.position.distanceTo(here)>5){sun.target.position.set(here.x,0,here.z);sun.shadow.needsUpdate=true}
   if(min<1120)sun.position.copy(sun.target.position).addScaledVector(vector,64);
   else sun.position.copy(sun.target.position).add(new T.Vector3(-28,43,37));
   sun.color.set(0xffe5c9).lerp(new T.Color(0xffb66f),dusk).lerp(new T.Color(0xaacbff),dark);
   sun.intensity=(3.66*day+.156)*(1-storm*.8);
   if(t-(this.lastShadow??-1)>.089){
    sun.shadow.needsUpdate=true;this.lastShadow=t;
   }
   const interior=Math.abs(here.x)<7.18&&Math.abs(here.z)<5.18;
   hemi.color.set(0xc2dfff).lerp(new T.Color(0xe2bebc),dusk).lerp(new T.Color(0x739be9),dark);
   hemi.intensity=(.46+(.44*storm))*(.31+.69*day);
   scene.environmentIntensity=.091+day*.16;
   const inBarn=here.x< -12&&here.z<1;
   if(inBarn)this.lamp.position.set(-22.163,3.09,-12.231);
   else this.lamp.position.set(14.72,2.61,-7.04);
   this.lamp.intensity=inBarn?9.24+6.17*dusk:3.16+3.14*dusk;
   if(this.crossing){
    this.lamp.position.set(1.437,2.774,this.crossing.z-2.03);
    this.lamp.intensity=8.311+5.2*dusk;
   }else if(this.person.z>26&&Math.abs(this.person.x)<40){
    this.lamp.position.set(this.person.x+.66,2.58,36.86);
    this.lamp.intensity=7.92+6.13*dusk;
   }
   hidden.forEach((l,i)=>{l.intensity=([8,8,18,9][i])*(.57+.43*dusk)});
   bulbs.forEach(b=>b.material.opacity=b.userData.base*(.16+.84*dusk));
   for (const m of this.glowing)m.emissiveIntensity=m.userData.glow*(.12+.62*dusk);
   scene.fog.color.set(0xc0d6e3).lerp(new T.Color(0xeab387),dusk).lerp(new T.Color(0xa3b6bd),storm).lerp(new T.Color(0x17263f),dark);
   scene.fog.density=.0136-.005*clamp((Math.abs(here.x)-42)/76,0,1)+.006*storm+.0015*dusk;
   this.ground.uniforms.uWet.value=Number(weather==='rain');this.ground.uniforms.uFrost.value=Number(weather==='frost');
   this.ground.m.roughness=weather==='rain'?.38:.94;
   this.weather.visible=!!storm;this.weather.material.uniforms.t.value=t;this.weather.material.uniforms.f.value=Number(weather==='frost');
   this.atm.m.position.copy(here);
   this.renderer.toneMappingExposure=interior?1.32:1.04+.135*dusk;
 }
 team(net,dt,field){
   const local=this.seat=net?.seat??0;
   this.partners.clear();
   for(let i=0;i<4;i++){
    const p=net?.players[i],pose=field&&p?.spot!=='shed'&&p?.pose;
    if((pose||i===local)&&!this.people[i]){
     const avatar=this.people[i]=makeHuman(this.assets.rancher,i,true);this.scene.add(avatar.root);
    }
    const h=this.people[i];if(!h)continue;
    if(i===local){this.player=h;continue}
    if(net?.game)h.wear(appearance(net.game,i));
    const root=h.root;
    if(!pose){root.visible=false;continue}
    const [x,z,angle]=pose;
    const dest=new T.Vector3(x,height(x,z),z);
    const t=!root.visible||root.position.distanceTo(dest)>4?1:1-Math.exp(-dt*15);
    root.position.lerp(dest,t);
    root.visible=root.position.distanceTo(this.person)>.73;
    const a=angle-root.rotation.y;root.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*t;
    h.dress(Math.abs(x)>7.32||Math.abs(z)>5.52);
    h.travel(this.clock,dt,height,true,p.spot==='herd'?.58:0);
    if(root.visible)this.partners.set(i,root.position);
   }
 }
 step(s,dt,move={},animate=true){
   this.clock+=dt;const t=this.clock;
   const running=move.run&&s.fatigue<88&&s.hunger>10;
   let walk=0,travel=0,impact=false,lane;const pos=this.person,truck=this.truck;
   this.gallery(s);this.syncHerd(s);
   let vehicle=this.truckBody();
   if(!driveable(vehicle,this.bodies)){
    if(s.today.route)this.recover(s.today.route);
    else this.park();
    vehicle=this.truckBody();
   }
   this.lookTime=Math.max(0,this.lookTime-dt);
   if(move.tilt){this.pitch=clamp(this.pitch+move.tilt*dt*1.25,-1.36,1.08);this.lookTime=.84}
   this.relevel=!this.lookTime&&Math.abs(move.forward)>.14&&(Math.abs(this.pitch)>.55||this.relevel&&Math.abs(this.pitch+.09)>.01);
   if(this.relevel)this.pitch+=(-.09-this.pitch)*(1-Math.exp(-dt*5.8));
   if(move.center){this.pitch=this.driving?-.17:-.09;this.lookTime=0;if(this.driving)this.yaw=wrapAngle(vehicle.angle+PI)}
   if(this.driving){
    if(!move.forward)this.parkBrake=false;
    const route=s.today.route,locked=this.parkBrake||route&&loading(route);
    const result=vehicleStep({t:vehicle,speed:this.speed,move,dt,animals:this.bodies,route,fuel:s.fuel,locked});
    this.speed=result.speed;
    // A saved single-drop job must keep the old coordinate bounds until it
    // is handed in. It cannot turn into a new route by driving past the depot.
    if(route&&legacy(route)&&Math.abs(result.t.x)>60.3){
     result.t=vehicle;result.travel=0;result.stopped=true;
    }
    const gas=Math.abs(result.travel)*fuelRate;
    if(s.fuel>=gas){
      travel=result.travel;impact=result.stopped&&Math.abs(result.speed)>6;
      s.fuel-=gas;s.today.km+=Math.abs(travel)*.001;
      this.yaw=wrapAngle(this.yaw+result.t.angle-vehicle.angle);
      vehicle=result.t;this.putTruck(vehicle);
      this.wheels.forEach((w,i)=>{w.rotation.x-=result.travel/.46;if(i<2)w.rotation.y=-result.steer*.28});
      if(result.stopped)this.speed=0;
    }else {this.speed=0;s.fuel=0}
    pos.copy(truck.position);
    if(!this.lookTime&&(move.center||Math.abs(this.speed)>.35))this.yaw=followAngle(this.yaw,truck.rotation.y+PI,dt,5.5);
   }else{
    const aim=steer(this.yaw,move,dt);
    this.yaw=aim.angle;this.player.root.rotation.y=wrapAngle(PI+aim.angle);
    const rate=(running?5.72:3.21)*(s.hunger<18?.75:1)*dt;
    const dx=aim.x*rate,dz=aim.z*rate;
    const mag=Math.hypot(aim.x,aim.z);
    if(this.bodies.length&&(mag>.05||this.laneUntil>t)){
     lane={step:mag>.05,hold:this.laneUntil>t,x:mag?aim.x/mag:-Math.sin(this.yaw),z:mag?aim.z/mag:-Math.cos(this.yaw)};
    }
    const start=safePoint(pos.x,pos.z,vehicle,this.bodies);
    const ox=pos.x=start.x,oz=pos.z=start.z;
    const stuck=penWalk(pos,dx,dz,dt,vehicle,this.bodies,this.doorAngle,this.passage??={});
    if(stuck&&lane&&!lane.hold){lane.hold=true;this.laneUntil=t+1.38}
    pos.y=height(pos.x,pos.z);
    const stride=rate?Math.hypot(pos.x-ox,pos.z-oz)/rate:0;
    walk=stride*(running?1.37:.9);
    if(running&&!move.shared) s.fatigue=clamp(s.fatigue+dt*.31*stride);
   }
   if(s.today.route&&this.driving)this.routeEvent=haulStep(s,truck.position.x,truck.position.z,truck.rotation.y,this.speed,dt,travel,impact);
   if(this.routeEvent==='homebound'&&s.today.route){this.resumeHaul(s.today.route);this.routeEvent='homebound'}
   this.colours(s,animate?t:0);
   this.keepers=this.town(s,animate?t:0,dt,pos,this.quality==='low',this.partners);
   this.highway.update(pos.x,t,s.minute);
   this.traffic(s.today.route,animate?t:0);
   this.haul.update(s.today.route,animate?t:0,dt);
   this.player.root.visible=!this.driving&&this.view===3;this.player.root.position.copy(pos);
   this.player.wear(appearance(s,this.seat??0));
   this.player.dress(Math.abs(pos.x)>7.32||Math.abs(pos.z)>5.52);
   this.walk=walk;
   if(this.player.root.visible)this.player.travel(t,dt,height,true,move.act||0);
   else if(!this.driving){
    // Keep timing while the player mesh is hidden, without solving its
    // joints. V can return to the same stride in the shoulder camera.
    const cycle=stepCycle(this.player,dt);
    cycle.shoes=null;cycle.plants.length=0;cycle.stop=null;
   }else this.player.cycle=null;
   this.rotor.rotation.z+=dt*(s.weather==='wind'?1.48:.42);
   for(const [id,c] of this.cows){
    const v=penStep(c,t,dt,pos,vehicle,this.bodies,this.partners,lane);
    c.ox.position.set(v.x,.008,v.z);c.ox.rotation.y=v.angle;
    c.update(t,v.pace,v.graze,v.look);
    if(v.look)c.rig.Head.rotation.y=v.glance+.023*Math.sin(t*1.79+id);
   }
   localHands(this,s,dt,animate?t:0);
   this.register(s);
   const arrivals=visitors(this,s,dt,animate);
   const near=s.state==='open'?arrivals:this.driving?[]:[pos,...this.partners.values()];
   const door=swingDoor(this.doorAngle,near,dt);
   this.bell=door.open&&!this.wasOpen;this.wasOpen=door.open;
   this.doorAngle=door.angle;
   this.doors[0].rotation.y=-this.doorAngle;
   this.doors[1].rotation.y=this.doorAngle;
   this.doors[2].rotation.x=Math.sin(t*13)*this.doorAngle*.28;
   this.positionCamera(animate,dt);
   this.light(s.minute,s.weather,t);
   this.home(s,animate?t:0,this.camera.position);
   this.yardBarn(s,animate?t:0,this.camera.position);
   this.troughs(s,animate?t:0,this.camera.position);
   this.bales(this.camera.position,this.quality==='low');
 }
 recenter(){
   this.pitch=this.driving?-.17:-.09;this.lookTime=0;
   if(this.driving)this.yaw=wrapAngle(this.truck.rotation.y+PI);
   this.positionCamera(0);
 }
 switchView(){
   this.view=this.view===1?3:1;
   if(this.driving)this.recenter();
   else this.positionCamera(0);
 }
 positionCamera(animate,dt=0){
   // Warps, changing seats and V invalidate the old boom and any lift.
   if(!dt){this.autoLift=0;this.tight=false;this.clearTime=0;this.relevel=false}
   this.player.root.visible=!this.driving&&this.view===3;
   const pos=this.person,cam=this.camera;
   const rot=this.cameraYaw=dt&&animate&&this.view===3?followAngle(this.cameraYaw,this.yaw,dt,17):this.yaw;
   const forward=new T.Vector3(-Math.sin(rot),0,-Math.cos(rot));
   cam.rotation.set(this.pitch,rot,0,'YXZ');
   const first=()=>{
    cam.position.copy(pos);
    cam.position.y+=this.driving?1.771:1.629+(animate&&dt?this.player.cycle?.bob||0:0);
    if(this.driving){
      const a=this.truck.rotation.y;
      cam.position.x+=-.41*Math.cos(a)-.063*Math.sin(a);
      cam.position.z+=.41*Math.sin(a)-.063*Math.cos(a);
    }
   };
   if(this.view===1)first();
   else{
    const center=pos.clone();center.y+=this.driving?1.55:1.26;
    const t=this.driving?null:this.truckBody(),length=this.driving?(cam.aspect<.72?8.151:6.7):3.31;
    const desired=clamp(this.pitch-.155,-1.26,1.02);
    let cast=this.partners;
    if(this.workers)for(const [id,h] of Object.entries(this.workers)){
     if(!h.root.visible||h.root.position.distanceToSquared(center)>121)continue;
     if(cast===this.partners)cast=new Map(cast);
     cast.set(id,h.root.position);
    }
    const view=chase(center,rot,desired,length,t,this.bodies,this.doorAngle,cast,this.autoLift,dt);
    this.autoLift=desired-view.tilt;
    const tilt=view.tilt,cos=Math.cos(tilt);
    let range=view.range;
    // A wall must push the camera in immediately. Ease the return, and
    // retain the player's true pitch when we switch to eyes/cab clearance.
    this.arm=dt&&range>this.arm?this.arm+(range-this.arm)*(1-Math.exp(-dt*9)):range;
    range=this.arm;
    // A passing shoulder must not flicker between eyes and chase. Only
    // release the close view when the full head has been clear for a beat.
    const span=range*cos,min=this.driving?2.98:.83;
    if(span<min){this.tight=true;this.clearTime=0}
    else if(this.tight){
     this.clearTime=span>=min+(this.driving?.43:.18)?this.clearTime+dt:0;
     if(this.clearTime>=.116)this.tight=false;
    }
    if(this.tight){
      first();this.player.root.visible=false;
    }else{
      cam.position.copy(center).addScaledVector(forward,-range*cos);
      cam.position.y=Math.max(.44,center.y-range*Math.sin(tilt));
      cam.lookAt(center.addScaledVector(forward,this.driving?2.44:2.07));
    }
   }
   cam.updateMatrixWorld();
 }
 draw(){this.renderer.render(this.scene,this.camera)}
 label(x,y,z){
   const marker=this.project(x,y,z);
   if(!marker||!clearView(this.camera.position,{x,y,z}))return null;
   return marker;
 }
 project(x,y,z){
   const p=this.screen.set(x,y,z).project(this.camera);
   return p.z<1&&p.z>-1?{x:p.x*.5+.5,y:.5-p.y*.5}:null;
 }
}
