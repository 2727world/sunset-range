import * as T from 'three';
import {locals,addresses} from '../core/community.js';

// Canvas cut to a point, fixed to a rope along the whole upper seam.
// A five-point maker's mark and double stitched hem follow the cloth.
const cloth=new T.PlaneGeometry(1,1,9,12);
export function pennant(parent,id,x,y,z,size=1){
 const phase=addresses.indexOf(id)*2.14,t={value:phase};
 const color=new T.Color(locals[id].color);
 const mat=new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.18,roughness:.87,side:T.DoubleSide});
 mat.onBeforeCompile=s=>{
  s.uniforms.fly=t;
  s.vertexShader='varying vec2 vThread;uniform float fly;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vThread=uv;
   float k=1.-uv.y;
   transformed.y-=.5;
   transformed.x*=1.-.979*k;
   transformed.z+=k*(.126*sin(fly-4.*k)+.071*cos(fly*1.3+uv.x*4.+k));
   transformed.x+=k*k*.06*sin(fly*.82);
   transformed.y+=k*k*.04*(1.+cos(fly*1.35));
  `);
  s.fragmentShader='varying vec2 vThread;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 p=vec2((vThread.x-.5)*vThread.y,vThread.y-.733);
   float a=atan(p.x,p.y+1e-5);
   float star=cos(floor(.5+a/1.256637)*1.256637-a)*length(p);
   float r=length(p);
   float stamp=1.-smoothstep(.102,.118,star+.058*cos(5.*a+3.141593));
   float rim=1.-smoothstep(.01,.02,abs(r-.193));
   float edge=min((.5-abs(vThread.x-.5))*vThread.y,1.-vThread.y);
   float piping=1.-smoothstep(.008,.014,abs(edge-.042));
   vec3 thread=vec3(1.,.757,.29);
   diffuseColor.rgb=mix(diffuseColor.rgb,thread,clamp(stamp+rim+piping,0.,1.));
  `);
 };
 const m=new T.Mesh(cloth,mat);m.position.set(x,y,z);m.scale.set(size*.84,size,size);m.visible=false;
 m.frustumCulled=false;parent.add(m);
 return (s,clock)=>{m.visible=!!s.postcards?.[id];if(m.visible)t.value=phase+clock*(s.weather==='wind'?5.53:2.54)};
}
export function houseColours(root){
 const flags=addresses.map((id,i)=>pennant(root,id,(i<4?-1:1)*(1.78+(i%4)*1.47),2.872,5.993,.785));
 return (s,clock)=>{for(const f of flags)f(s,clock)};
}
