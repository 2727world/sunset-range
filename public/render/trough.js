import {homeHerd} from '../core/nightpen.js';
import * as T from 'three';
import {box,node,mesh,disc,oval} from './food.js';
import {blob,batchStatic} from './assets.js';
import {mound} from './bedding.js';
import {commonGLSL} from './valley.js';

function openWater(){
 const uniforms={tick:{value:0},rain:{value:0},sun:{value:1}};
 return new T.ShaderMaterial({
  uniforms,side:T.DoubleSide,
  vertexShader:`
   uniform float tick;
   varying vec3 world;
   varying vec2 p;
   void main(){
    p=position.xy;vec3 q=position;
    q.z+=.004*cos(p.x*7.+tick*1.4)*sin(p.y*13.+tick*1.57);
    vec4 at=modelMatrix*vec4(q,1.);
    world=at.xyz;gl_Position=projectionMatrix*viewMatrix*at;
   }`,
  fragmentShader:commonGLSL+`
   uniform float tick,rain,sun;
   varying vec3 world;
   varying vec2 p;
   void main(){
    vec3 eye=normalize(cameraPosition-world);
    float t=tick*.46;
    float ripple=sin(17.*p.x+t*2.3+sin(p.y*7.+t))*.024;
    float v=noise2(p*vec2(5.,16.)-t);
    float crossWave=noise2(p*vec2(14.,7.)+t*1.73);
    vec3 n=normalize(vec3((v-.5)*.082+ripple,1.,(crossWave-.5)*.097));
    vec3 ray=reflect(-eye,n);
    float f=pow(1.-clamp(dot(eye,n),0.,1.),3.);
    float tree=smoothstep(.23,.56,ray.y-.251*noise2(ray.xz*8.+world.xz*.91));
    vec3 reflected=mix(vec3(.12,.192,.111),vec3(.641,.869,.945),tree);
    vec3 color=mix(vec3(.027,.18,.176),vec3(.12,.418,.389),v*.65+crossWave*.35);
    color=mix(color,reflected,.24+.63*f);
    float rim=min(1.445-abs(p.x),.366-abs(p.y));
    color*=.48+.52*smoothstep(.024,.135,rim);
    float sparkle=smoothstep(.895,.98,crossWave*.76+v*.24);
    float ring=0.;
    if(rain>.0){
     vec2 cell=floor(p*3.);
     float salt=hash12(cell),age=fract(t*2.8+salt*6.1);
     float d=distance(fract(p*3.),vec2(.39+.22*salt,.64-.28*salt));
     ring=(1.-smoothstep(.01,.047,abs(d-age*.34)))*(1.-age)*rain;
    }
    color+=vec3(.65,.92,1.)*(sparkle+ring*.46+.22*(1.-smoothstep(.0,.009,rim)));
    gl_FragColor=vec4(color*sun,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
}
export function troughs(scene){
 const material=openWater(),water=new T.PlaneGeometry(2.893,.733,52,16);
 const posts=[-26,-15].map((x,i)=>{
  const group=node(scene,x,0,0),pan=node(group,0,0,-3.756);
  const pool=mesh(pan,water,material,0,.586,0);pool.rotation.x=-Math.PI/2;pool.castShadow=false;
  const auto=node(pan,1.141,.681,-.119);
  disc(auto,0,0,0,.069,.096,0x916334,12).rotation.x=Math.PI/2;
  const arm=node(auto);
  disc(arm,-.277,0,0,.013,.551,0xc79d4b,8).rotation.z=Math.PI/2;
  oval(arm,-.567,0,0,.107,.089,.091,0xe38c2f,18);
  batchStatic(arm,{all:true});
  const feed=node(group,0,0,5.97);
  const heap=node(feed,0,.568,0);
  box(heap,0,-.178,0,2.87,.391,.721,0xb28442);
  mound(heap,1.39,.334,.216,93+i,false,867,true);
  for(const z of [-3.756,5.97])blob(group,0,.017,z,4.967,1.745,.77);
  return {group,pool,arm,auto,heap};
 });
 return (s,t,cam)=>{
  const U=material.uniforms;
  U.tick.value=t;U.rain.value=Number(s.weather==='rain');
  U.sun.value=.21+.763*Math.max(0,Math.sin((s.minute-344)*Math.PI/816));
  const full=s.owns.pump?1:Math.min(1,Math.max(0,s.waterTank/24));
  const level=.265+.361*Math.sqrt(full);
  for(let i=0;i<posts.length;i++){
   const {group,pool,arm,auto,heap}=posts[i];
   group.visible=Math.abs(cam.x-group.position.x)<33&&Math.abs(cam.z)<31;
   if(!group.visible)continue;
   pool.visible=full>0;pool.position.y=level;
   auto.visible=!!s.owns.pump;
   arm.rotation.z=Math.asin((.681-level-.025)/.567)+.006*Math.sin(t*2.1);
   // Only allocated feed belongs in a manger. Stock in a silo is not an
   // extra meal, and grass from the valley is never shown as loose hay.
   const animals=homeHerd(s).filter(c=>c.field===1-i&&c.age>=3);
   const fed=animals.filter(c=>c.fed&&c.feed!=='pasture').length;
   heap.visible=!!fed;
   heap.position.y=.351+.218*fed/Math.max(1,animals.length);
  }
 };
}
