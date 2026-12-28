import * as T from 'three';

// Keep the camera on its smooth orbit. Only foreground fragments of the
// scenery give way. The untouched depth and distance materials still cast
// complete shadows. The same noise at a pixel across layers prevents a
// dozen overlapping leaves from closing the opening again.
const veil=`
 if(sight.w>0. && viewCover.z>sight.z){
  float depth=clamp(viewCover.z/sight.z,0.,1.);
  vec2 off=viewCover.xy-sight.xy*depth;
  off.y*=.73;
  float radius=sight.w+.68*(1.-depth);
  float nearFade=1.-smoothstep(1.8,3.85,-viewCover.z);
  float gap=1.-smoothstep(radius,radius+.92,length(off));
  float hide=max(nearFade,gap)*smoothstep(0.,.49,viewCover.z-sight.z);
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  // Keep a translucent rail visible even directly between the camera and
  // the player. A closed fence should never look like another way out.
  if(hide*coverAmount>grain)discard;
 }
`;
export function trailSight(){
 const sight={value:new T.Vector4(0,0,-1,0)};
 const cache=new WeakMap(),rails=new WeakMap(),focus=new T.Vector3();
 function shade(src,solid){
  const materials=solid?rails:cache;
  if(materials.has(src))return materials.get(src);
  const m=src.clone(),key=src.customProgramCacheKey();
  m.customProgramCacheKey=()=>key+'|foreground';
  m.onBeforeCompile=(program,renderer)=>{
   src.onBeforeCompile.call(m,program,renderer);
   program.uniforms.sight=sight;
   program.uniforms.coverAmount={value:solid?.835:1};
   program.vertexShader='varying vec3 viewCover;\n'+program.vertexShader.replace(
    '#include <project_vertex>','#include <project_vertex>\nviewCover=mvPosition.xyz;');
   program.fragmentShader='uniform vec4 sight;uniform float coverAmount;varying vec3 viewCover;\n'+program.fragmentShader.replace(
    '#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n'+veil);
  };
  materials.set(src,m);materials.set(m,m);return m;
 }
 function include(root,solid=false){
  root.traverse(o=>{
   if(o.isMesh&&o.material)o.material=Array.isArray(o.material)?o.material.map(m=>shade(m,solid)):shade(o.material,solid);
  });
 }
 function track(cam,close,lens,x,y,z,ride){
  if(lens?.focus){sight.value.set(0,0,-lens.focus-.26,1.4);return}
  if(!close){sight.value.w=0;return}
  focus.set(x,y+1.01+.37*ride,z).applyMatrix4(cam.matrixWorldInverse);
  sight.value.set(focus.x,focus.y,Math.min(-.6,focus.z-.24),1.07+.48*ride);
 }
 return {include,track};
}
