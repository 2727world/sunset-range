// The pasture has its own camera and materials. Simulation and scoring live in core/pasture.
import * as T from 'three';
import {commonGLSL,sky,horizon,precipitation} from './valley.js';
import {coat} from './care.js';
import {growth,herdDetail} from './herd-detail.js';
import {tex,blob,batchStatic,makeCow,makeHuman} from './assets.js';
import {box,node,disc,mat,cable} from './food.js';
import {roll,clamp} from '../core/catalog.js';
import {grounds} from '../core/pasture.js';

const pi=Math.PI,tau=2*pi;
const herb=[0xfac768,0x99e3d6,0xf6967c,0xc5b1ff];
const trails=`
float pathD(vec2 p,vec2 a,vec2 b){
 vec2 d=b-a;
 return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));
}
float nearPath(vec2 p){
 float d=pathD(p,vec2(-2.,17.),vec2(.5,5.2));
 d=min(d,pathD(p,vec2(-6.8,-2.),vec2(.5,5.2)));
 d=min(d,pathD(p,vec2(.5,5.2),vec2(6.9,.5)));
 d=min(d,pathD(p,vec2(.5,5.2),vec2(1.,-6.4)));
 return d;
}
float river(vec2 p){
 vec2 a=p-vec2(10.3,1.);
 float q=length(a*vec2(.72,1.))-.38*sin(a.x*1.7+a.y*.9)-3.12;
 return min(q,abs((p.x-12.8)-sin(p.y*.69)*1.241)-.883);
}`;
function ground(scene,U){
 const m=new T.MeshStandardMaterial({roughness:.97,normalMap:tex('dirt_n'),normalScale:new T.Vector2(.27,.27)});
 const soil={value:tex('dirt')},greens={value:tex('grass_ground')},shale={value:tex('gravel_road')};
 m.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{soil,greens,shale,...U});
  shader.vertexShader='varying vec2 where;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwhere=position.xz;');
  shader.fragmentShader=commonGLSL+trails+`
   varying vec2 where;
   uniform sampler2D soil,greens,shale;
   uniform float uClock,uWeather,frost;
   uniform vec2 feed;
   vec3 soilColor(vec2 p){
    float a=fb(p*.26), b=noise2(p*1.532), c=noise2(p*3.);
    vec2 q=p+vec2(.32*sin(p.y*.83)+.35*a,.53*sin(p.x*.94)+.16*b);
    float dist=nearPath(q)+.63*b+.28*c;
    float path=1.-smoothstep(.37,1.48,dist);
    path*=mix(.6,1.,smoothstep(2.,6.2,p.y));
    float west=1.-smoothstep(2.9,5.,length(q-vec2(-7.,-2.)));
    float east=1.-smoothstep(2.8,4.6,length(q-vec2(1.,-6.)));
    vec3 base=texture2D(greens,p*.209).rgb;
    vec3 sod=base*mix(vec3(1.21,1.14,.69),vec3(.54,1.,.38),a);
    sod=mix(sod,base*vec3(.59,1.36,.67),west*feed.y);
    sod=mix(sod,base*vec3(1.21,1.48,.43),east*feed.x);
    float cropped=west*(1.-feed.y)+east*(1.-feed.x);
    vec3 dirt=texture2D(soil,p*.272).rgb*vec3(1.46,1.27,1.01);
    vec3 grass=mix(sod*1.25,dirt*1.19,clamp(path+.71*cropped,0.,1.));
    float d=river(p)+.34*(b-.55);
    vec3 bank=texture2D(shale,p*.286).rgb*vec3(1.54,1.26,.96);
    grass=mix(bank,grass,smoothstep(-.32,.71,d+.28*c));
    grass*=.73+.35*a+.33*b;
    grass=mix(grass,vec3(.51,.54,.58),frost*smoothstep(.15,.87,a));
    return grass*(1.-uWeather*.21);
   }
  `+shader.fragmentShader.replace('#include <map_fragment>','diffuseColor.rgb *= soilColor(where);');
 };
 const floor=new T.Mesh(new T.PlaneGeometry(312,312).rotateX(-pi/2),m);floor.receiveShadow=true;scene.add(floor);
 const water=new T.ShaderMaterial({uniforms:U,
  vertexShader:`varying vec2 v;void main(){v=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:commonGLSL+trails+`
   varying vec2 v;uniform float uClock,uDusk;
   void main(){
    float t=uClock;
    float d=river(v)+.34*(noise2(v*1.532)-.55);
    if(d>0.)discard;
    vec2 q=v*vec2(3.6,8.7);
    float wave=fb(q*.28-vec2(.08,.43)*t);
    q+=vec2(wave*4.,.8*wave);
    float ripples=noise2(q*vec2(.92,1.7)-vec2(-.18,1.5)*t);
    float warp=noise2(q*vec2(.69,1.02)+vec2(.12,-.73)*t);
    float riffle=smoothstep(.865,.985,ripples+.07*warp);
    vec3 pale=vec3(.218,.359,.241),deep=vec3(.024,.089,.084);
    vec3 col=mix(deep,pale,smoothstep(-1.76,.46,d+.56*warp));
    float sky=clamp(.22+.74*(ripples-.51)+.56*(wave-.46),0.,1.);
    col=mix(col,vec3(.216,.531,.678),sky*.72);
    col+=.086*warp+.14*riffle;
    col*=mix(vec3(.91,1.,1.),vec3(1.46,.83,.66),uDusk);
    float sparkle=smoothstep(.97,1.065,ripples+.056*sin(v.y*53.+warp*3.+t));
    col+=vec3(1.8,1.58,1.2)*sparkle;
    col+=vec3(.24,.26,.21)*(1.-smoothstep(.002,.038,abs(d+.053+.043*sin(v.x*7.+t*2.))));
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
 const stream=new T.Mesh(new T.PlaneGeometry(21,180).rotateX(-pi/2).translate(12,.012,0),water);scene.add(stream);
}
function bank(x,z){
 return Math.min(Math.hypot((x-10.3)*.72,z-1)-.38*Math.sin((x-10.3)*1.7+(z-1)*.9)-3.12,
 Math.abs(x-12.8-Math.sin(z*.69)*1.241)-.883);
}
function plants(scene,U){
 // Batches of rooted blades, wildflowers and cattails. Depletion visibly lowers the sward.
 const p=[],rgb=[],idx=[],meta=[];
 const push=(x,y,z,c,f,w,e)=>{
  p.push(x,y,z);rgb.push(c.r*f,c.g*f,c.b*f);meta.push(w,e);
 };
 const blade=(x,z,a,h,r,c,w=0,e=0,flower=false)=>{
  const u=Math.sin(a),v=Math.cos(a),k=p.length/3;
  const dx=u*r,dz=v*r,wind=h*.31;
  push(x-dx,-.013,z-dz,c,.49,w,e);push(x+dx,-.013,z+dz,c,.46,w,e);
  push(x-dx*.58+wind*v*.34,h*.68,z-dz*.58-wind*u*.34,c,.99,w,e);
  push(x+dx*.58+wind*v*.34,h*.68,z+dz*.58-wind*u*.34,c,.93,w,e);
  push(x+wind*v,h,z-wind*u,c,1.48,w,e);
  idx.push(k,k+1,k+2,k+1,k+2,k+3,k+2,k+3,k+4);
  if(!flower)return;
  const col=new T.Color(flower===2?0xc4884e:flower===3?0xb489d5:flower===4?0xffd040:0xfff4c2);
  const xx=x+wind*v,zz=z-wind*u,sz=flower===2?.101:.069;
  for(let j=0;j<3;j++){
   const b=j*pi/3+a,wx=Math.sin(b)*sz,wz=Math.cos(b)*sz,n=p.length/3;
   push(xx+wx,h+.036,zz+wz,col,1.14,w,e);push(xx-wx,h+.036,zz-wz,col,1.14,w,e);
   push(xx,h-.026,zz,col,.86,w,e);push(xx,h+.07,zz,col,1.91,w,e);
   idx.push(n,n+1,n+2,n,n+1,n+3);
  }
 };
 for(let i=1;i<=16700;i++){
  const x=roll(i*13)*40-20,z=roll(i*773)*32-16;
  const d=bank(x,z);if(d<.16)continue;
  const w=Number(Math.hypot(x+7,z+2)<4.33),e=Number(Math.hypot(x-1,z+6)<4.06);
  const reeds=d<.52&&x>8;
  if(!reeds&&!w&&!e){
    if((z> -3&&Math.abs(x-.46)<1.46)||(z> -3&&z<6&&Math.abs(Math.abs(x-.3)+z-5.8)<1.21)||roll(174*i)<.4)continue;
  }
  const height=(reeds?.69:w?.317:e?.338:.185)*(.43+.9*roll(i*17));
  const c=new T.Color().setHSL((w?.244:e?.195:.166)+roll(i*51)*.055,.38+roll(i*9)*.29,.218+.205*roll(i*7));
  for(let j=0;j<4;j++){
   const a=j*2.4+i*.7;
   const fl=j===0&&roll(i*59)<(reeds?.39:w?.24:e?.22:.069);
   blade(x+.126*Math.sin(a),z+.126*Math.cos(a),a,height*(.71+.102*j),reeds?.031:.021,c,w,e,fl?reeds?2:w?3:e?4:1:0);
  }
 }
 const g=new T.BufferGeometry();
 for(const [name,arr,n] of [['position',p,3],['color',rgb,3],['field',meta,2]])g.setAttribute(name,new T.Float32BufferAttribute(arr,n));
 g.setIndex(idx);
 const m=new T.ShaderMaterial({uniforms:U,side:T.DoubleSide,vertexColors:true,
  vertexShader:`uniform vec2 feed;uniform float uClock,uDusk,uWeather,frost;
   attribute vec2 field;varying vec3 col;
   void main(){
    vec3 v=position;
    v.y*=1.-.78*dot(field,vec2(1.)-feed.yx);
    v.x+=(sin(v.x*.89+v.z*.82+uClock*1.6)+.32*cos(v.z*2.+uClock*3.1))*max(0.,v.y)*(.181+.22*uWeather);
    col=color*mix(vec3(.95,1.07,.83),vec3(1.15,.74,.37),uDusk);
    col=mix(col,vec3(.58,.62,.59),frost*.62);
    gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
   }`,fragmentShader:`varying vec3 col;
    void main(){gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`});
 scene.add(new T.Mesh(g,m));
 const rocks=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),new T.MeshStandardMaterial({roughness:.92}),384);
 let n=0;const d=new T.Object3D();
 for(let i=1;i<4000&&n<384;i++){
  const x=5+roll(i*131)*13,z=roll(i*73)*33-16.5;
  if(Math.abs(bank(x,z))>.46)continue;
  const r=.04+roll(11*i)**2*(x>9?.321:.109);
  d.position.set(x,r*.18,z);d.rotation.set(i*.57,i*.16,i*.18);d.scale.set(r*1.38,r*.8,r);d.updateMatrix();
  rocks.setMatrixAt(n,d.matrix);rocks.setColorAt(n++,new T.Color(0x958972).multiplyScalar(.35+.7*roll(i*7)));
 }
 rocks.count=n;rocks.receiveShadow=true;rocks.castShadow=true;scene.add(rocks);
}

function outskirts(scene,assets){
 const fence=node(scene);
 const timber=new T.MeshStandardMaterial({map:tex('weathered_brown_planks'),color:0xb28659,roughness:.88});
 const pale=new T.MeshStandardMaterial({map:tex('worn_planks'),color:0xebca86,roughness:.86});
 const iron=mat(0x4f5750,.42,.53);
 const side=(x,z,a,count,gate)=>{
  const parent=node(fence,x,0,z);parent.rotation.y=a;
  for(let j=0;j<=count;j++){
   const t=(j-count/2)*2.5,root=node(parent,t,0,0);
   if(gate&&t===0)continue;
   const special=gate&&Math.abs(t)===2.5;
   box(root,0,special?1.04:.745,0,.205,special?2.08:1.49,.205,timber);
   box(root,0,special?2.06:1.44,0,.226,.076,.226,iron);
   if(j===count)continue;
   if(special&&t<0){
    for(const m of [-1,1]){
     const g=node(parent,1.25*m,0,0);
     for(const y of [.24,.61,.98,1.37])box(g,0,y,0,2.37,.14,.082,pale);
     box(g,-1.1*m,.807,0,.14,1.4,.174,timber);
     box(g,0,.803,.082,2.576,.128,.079,timber).rotation.z=m*.48;
    }
    continue;
   }
   for(const y of [.39,.791,1.198])box(root,1.25,y,.118,2.49,.126,.087,timber);
  }
 };
 side(0,-12.5,0,12);side(0,12.5,pi,12,true);
 for(const m of [-1,1])side(m*15,0,-m*pi/2,10);
 // Footbridge and a weathered stockyard rail beside the creek.
 for(let j=0;j<16;j++){
  const x=9.53+j*.314,y=.218+Math.sin(j*pi/15)*.175;
  box(fence,x,y,-5.51,.302,.104,1.785,j%3?pale:timber).rotation.z=.116*Math.cos(j*pi/15);
 }
 for(const s of [-1,1]){
  const z=-5.51+s*.81,points=[];
  for(const x of [9.57,11.87,14.19]){
   const y=x===11.87?1.24:1.11;
   disc(fence,x,y*.5,z,.086,y,timber,8);points.push([x,y-.104,z]);
  }
  cable(fence,[points[0],[10.721,.899,z],points[1],[13.045,.899,z],points[2]],.033,pale,32);
 }
 batchStatic(fence,{all:true});
 const b=assets.ranch.getObjectByName('Barn').clone();
 b.position.set(14.15,0,-6.82);scene.add(b);blob(scene,-7.85,.009,-18.32,19,12,.84);
 const tower=node(scene,19.84,0,-8);
 for(const name of ['Mill','Rotor'])tower.add(assets.ranch.getObjectByName(name).clone());
 const silos=assets.ranch.getObjectByName('Silos').clone();silos.position.set(13,0,-6.82);scene.add(silos);
 const hay=assets.ranch.getObjectByName('Hay').clone();hay.position.set(15.4,0,-6.8);scene.add(hay);
 // A shelter belt of crossed, alpha-tested tree billboards, just behind the far fence.
 const trees=node(scene),material=new T.MeshLambertMaterial({map:tex('firs'),alphaTest:.39,side:T.DoubleSide});
 material.color.multiplyScalar(1.3);
 for(let i=1;i<103;i++){
  const x=(i%2?1:-1)*(15.9+roll(i*144)*11),z=-31+roll(i*671)*45,h=4+7*roll(i*783);
  const g=new T.PlaneGeometry(h*.512,h),uv=g.attributes.uv;
  for(let j=0;j<uv.count;j++)uv.setX(j,((i%4)+.01+uv.getX(j)*.98)/4);
  for(let j=0;j<2;j++){
   const t=new T.Mesh(g,material);trees.add(t);t.rotation.y=j*pi/2+i*.726;t.position.set(x,h*.495,z);
  }
 }
 batchStatic(trees,{all:true});
 return tower.getObjectByName('Rotor');
}
function band(parent,r,color,w=.054,arc=tau){
 const m=new T.Mesh(new T.RingGeometry(r-w,r,94,1,0,arc),new T.MeshBasicMaterial({color,transparent:true,opacity:.82,depthWrite:false,toneMapped:false,side:T.DoubleSide}));
 m.rotation.x=-pi/2;m.position.y=.043;parent.add(m);return m;
}
const base=new T.Plane(new T.Vector3(0,1,0),0);
export class Pasture{
 constructor(assets,env){
  this.assets=assets;this.scene=new T.Scene();this.scene.environment=env.texture;this.scene.environmentIntensity=.57;
  this.scene.fog=new T.FogExp2(0xfff0c9,.0052);
  this.camera=new T.PerspectiveCamera(42,1,.062,360);
  this.atm=sky(this.scene);
  const U=this.atm.U;
  U.feed={value:new T.Vector2(1,1)};U.frost={value:0};
  horizon(this.scene);ground(this.scene,U);plants(this.scene,U);
  this.rotor=outskirts(this.scene,assets);this.rain=precipitation(this.scene);
  this.sun=new T.DirectionalLight(0xffe6b6,3.31);this.sun.position.set(-23,26,-19);
  this.sun.castShadow=true;this.sun.shadow.mapSize.set(2048,2048);
  const sh=this.sun.shadow;sh.normalBias=.02;sh.bias=-.00015;sh.autoUpdate=false;sh.needsUpdate=true;
  Object.assign(sh.camera,{left:-22,right:22,top:22,bottom:-22,near:1,far:117});sh.camera.updateProjectionMatrix();
  this.scene.add(this.sun,this.sun.target,new T.HemisphereLight(0xc6e3ff,0xe0ba83,1.24));
  this.ray=new T.Raycaster();this.t=0;this.shadow=-1;this.cows=new Map();this.riders=[];
  this.target=new T.Vector3();this.ready=false;
  this.way=band(this.scene,.52,0xffe6a1,.092);
  for(const [id,point] of Object.entries(grounds)){
   const pin=node(this.scene,point.x,0,point.z);
   const ring=band(pin,point.r,id==='spring'?0xaceefc:id==='gate'?0xffd694:0xf2fcb4,.066);
   ring.material.opacity=.69;
   const index=ring.geometry.index.array;
   ring.geometry.setIndex(Array.from(index).filter((_,i)=>Math.floor(i/6)%3!==0));
  }
  for(let i=0;i<4;i++){
   const human=makeHuman(assets.rancher,i,true);
   this.scene.add(human.root);human.rig.Apron.visible=false;
   human.halo=band(this.scene,.59,herb[i],.092);human.call=band(this.scene,.83,herb[i],.058);
   this.riders.push(human);
  }
 }
 pickCow(x,y){
  this.ray.setFromCamera({x,y},this.camera);
  let id=null,best=Infinity;
  for(const [tag,cow] of this.cows){
   // Use the visible animal, never the much larger plane casting its shadow.
   const hit=this.ray.intersectObject(cow.ox,true).find(q=>q.object.visible&&q.object!==cow.shadow);
   if(hit&&hit.distance<best){best=hit.distance;id=tag}
  }
  return id;
 }
 point(x,y){
  this.ray.setFromCamera({x,y},this.camera);
  const p=this.ray.ray.intersectPlane(base,new T.Vector3());if(!p)return;
  if(Math.abs(p.x)>16.8||Math.abs(p.z)>14.2)return;
  return {x:clamp(p.x,-13.5,13.5),z:clamp(p.z,-10.9,10.9)};
 }
 project(x,y,z){
  const p=new T.Vector3(x,y,z).project(this.camera);
  return p.z>1||p.z< -1?null:{x:(1+p.x)*.5,y:(1-p.y)*.5};
 }
 step(s,dt,aspect,seat,close,motion){
  const U=this.atm.U,p=s.outing,my=p.riders[seat]||p.riders[0];
  const t=this.t+=dt,rain=s.weather==='rain',cold=s.weather==='frost';
  U.uClock.value=motion?t:0;U.uWeather.value=rain||s.weather==='wind'?1:0;
  U.uDusk.value=clamp((Math.abs(s.minute-780)-274)/202,0,.87);
  U.frost.value=Number(cold);U.feed.value.set(Math.min(1,s.grass[0]/75),Math.min(1,s.grass[1]/70));
  this.sun.intensity=rain?1.21:3.34;
  this.sun.position.set(s.minute<780?-22:22,31-19*U.uDusk.value,-16);
  this.sun.color.set(rain?0xcedff7:0xffefce).lerp(new T.Color(0xffb66a),U.uDusk.value);
  if(t-this.shadow>.085){this.sun.shadow.needsUpdate=true;this.shadow=t}
  if(motion)this.rotor.rotation.z+=dt*(s.weather==='wind'?1.61:.58);
  this.rain.visible=motion&&(rain||cold);
  this.rain.material.uniforms.t.value=t;this.rain.material.uniforms.f.value=Number(cold);
  const blend=!this.ready||!motion?1:1-Math.exp(-dt*22);
  const pose=(o,v)=>{
   o.position.y=-.143*clamp(-bank(v.x,v.z)*1.45,0,1);
   o.position.x+=(v.x-o.position.x)*blend;o.position.z+=(v.z-o.position.z)*blend;
   const a=v.angle-o.rotation.y;o.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*blend;
  };
  for(let i=0;i<4;i++){
   const actor=this.riders[i],r=p.riders[i];
   actor.root.visible=actor.halo.visible=!!r;actor.call.visible=!!r&&p.time-r.call<1.12;
   if(!r)continue;
   pose(actor.root,r);
   actor.update(t,Math.min(1.59,r.speed/3),Math.max(0,1-(p.time-r.call)));
   for(const m of [actor.halo,actor.call]){
    m.position.x=actor.root.position.x;m.position.z=actor.root.position.z;
   }
   if(actor.call.visible){
    const u=(p.time-r.call)/1.12;
    actor.call.scale.setScalar(1+u*7);actor.call.material.opacity=1-u;
   }
  }
  this.way.visible=Math.hypot(my.tx-my.x,my.tz-my.z)>.49;
  this.way.position.set(my.tx,.062,my.tz);this.way.scale.setScalar(1+.12*Math.cos(t*6.7));
  for(const [id,m] of this.cows)if(!p.herd.some(v=>v.id===id)){
   m.dispose();m.ox.removeFromParent();this.cows.delete(id);
  }
  for(const v of p.herd){
   const c=s.herd.find(c=>c.id===v.id),key=c.breed;
   let cow=this.cows.get(v.id);
   if(!cow||cow.key!==key){
    if(cow){cow.dispose();cow.ox.removeFromParent()}
    cow=makeCow(this.assets.cattle,c);coat(cow);cow.key=key;this.cows.set(v.id,cow);this.scene.add(cow.ox);
    cow.ox.position.set(v.x,0,v.z);cow.ox.rotation.y=v.angle;
   }
   cow.animal=c;growth(cow,c);
   if(cow.coatU)cow.coatU.dust.value=clamp((100-c.clean)/60,0,.9);
   pose(cow.ox,v);cow.update(t,Math.min(1.7,v.speed*.57),v.munch||v.drinking);
  }
  const a=aspect,portrait=a<1.06;
  const dist=close?Math.max(10.6,6.5/a):portrait?Math.min(53,Math.max(33,22.3/a)):Math.max(30.2,30.6/a);
  const elev=close?.495:portrait?1.04:.866;
  const follow=close?1:portrait?.79:.17;
  const yaw=close?my.angle-pi:0;
  const offset=yaw-(this.orbit||0);
  this.orbit=this.ready&&motion?(this.orbit||0)+Math.atan2(Math.sin(offset),Math.cos(offset))*(1-Math.exp(-dt*10)):yaw;
  const dir=new T.Vector3(Math.sin(this.orbit),0,Math.cos(this.orbit));
  const look=new T.Vector3(my.x*follow,close?.91:.63,my.z*follow).addScaledVector(dir,close?-.95:1.01);
  const lerp=this.ready&&motion?1-Math.exp(-dt*5.8):1;
  this.target.lerp(look,lerp);
  this.radius=this.ready?this.radius+(dist-this.radius)*lerp:dist;
  this.elevation=this.ready?this.elevation+(elev-this.elevation)*lerp:elev;
  this.camera.position.copy(this.target).addScaledVector(dir,this.radius*Math.cos(this.elevation));
  this.camera.position.y+=this.radius*Math.sin(this.elevation);
  this.camera.aspect=a;this.camera.lookAt(this.target);this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld();
  herdDetail(this.cows,this.camera);
  this.atm.m.position.copy(this.camera.position);this.ready=true;
 }
}
