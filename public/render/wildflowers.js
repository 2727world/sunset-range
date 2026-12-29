import * as T from 'three';
import {roll} from '../core/catalog.js';

// Fixed-size uniforms, no extra textures and no CPU updates per plant.
// Foreground blades bend away from a low wildlife lens only between its
// optical centre and subject. The animals' forage accounting is independent.
export const coverGLSL=`
 uniform vec3 crop[16],mats[4],traces[3];
 uniform vec4 sightLine;
 uniform vec3 signAt[11];uniform int nSign;
 uniform float barrelsOn;
 uniform int nCrop,nMats;
 float coverAt(vec2 xz){
  float g=1.;
  for(int i=0;i<16;i++){
   if(i>=nCrop)break;
   vec2 d=xz-crop[i].xy;
   g-=crop[i].z*(1.-smoothstep(.27,2.3,dot(d,d)))*.78;
  }
  for(int i=0;i<11;i++){
   if(i>=nSign)break;
   vec3 p=signAt[i];g=min(g,smoothstep(.64,1.,distance(xz,p.xy)/p.z));
  }
  for(int i=0;i<4;i++){
   if(i>=nMats)break;
   g-=1.-smoothstep(1.51,1.83,distance(xz,mats[i].xy));
  }
  for(int i=0;i<3;i++){
   vec2 delta=xz-traces[i].xy;
   g=min(g,1.-traces[i].z*(1.-smoothstep(.16,1.14,dot(delta,delta))));
  }
  vec2 axis=sightLine.zw-sightLine.xy;
  if(dot(axis,axis)>.001){
   vec2 v=xz-sightLine.xy;
   float t=clamp(dot(v,axis)/dot(axis,axis),0.,1.);
   float r=length(v-axis*t);
   g=min(g,mix(.09,1.,smoothstep(.45,.98,r)));
  }
  if(barrelsOn>.5){
   float bounds=max(abs(xz.x)-10.8,abs(xz.y-2.4)-12.24);
   g=min(g,mix(.098,1.,smoothstep(-.5,1.1,bounds)));
  }
  return clamp(g,.084,1.);
 }
`;
const {cos,sin,PI}=Math;
function spike(kind){
 const vertices=[],tints=[],index=[];
 const v=(x,y,z,col,light=1)=>{
  vertices.push(x,y,z);
  const c=new T.Color(col);
  tints.push(c.r*light,c.g*light,c.b*light);
  return (vertices.length/3)-1;
 };
 const umbel=kind===1,reed=kind===0;
 const stem=reed?.009:.0051;
 const green=reed?0x73803a:0x559b38;
 for(let i=0;i<3;i++){
  const a=PI*2*i/3,b=a+PI*2/3;
  const k=v(stem*cos(a),-.084,stem*sin(a),green,.43);
  v(stem*cos(b),-.084,stem*sin(b),green,.51);
  v(stem*cos(b),.95,stem*sin(b),green,1.41);
  v(stem*cos(a),.95,stem*sin(a),green,1.12);
  index.push(k,k+1,k+2,k,k+2,k+3);
  const d=i*2.4,y=.36+i*.134;
  const petal=(u,h,width,c,light=1)=>v(u*cos(d)-width*sin(d),h,u*sin(d)+width*cos(d),c,light);
  const j=petal(0,y,0,green,.73);
  petal(.037,y+.09,.021,green,.95);petal(.037,y+.09,-.021,green,1.12);
  petal(.093,y+.146,0,green,1.71);
  index.push(j,j+1,j+3,j,j+3,j+2);
 }
 if(reed){
  // Seed spike with a pale tip, aligned to its stalk.
  const rings=[[.72,.009,0x755527],[.756,.029,0x79401c],[.981,.025,0x924e21],[1.012,.016,0xcca16d],[1.066,.003,0xb78a42]];
  for(const [j,[y,r,col]] of rings.entries())for(let i=0;i<7;i++){
   const a=2*PI*i/7,k=v(r*cos(a),y,r*sin(a),col,1.12+.29*cos(a-.84));
   if(!j)continue;
   const n=k+(i===6?-6:1);
   index.push(k,n,k-7,k-7,n,n-7);
  }
 }else{
  const pollen=kind===2?0x8d460f:kind===3?0xf5b338:0xf4d2f2;
  const h=v(0,.984,0,pollen,1.64),count=umbel?17:kind===3?10:9;
  const col=umbel?0xcd84d3:kind===3?0xfff3d8:0xffb324;
  for(let i=0;i<count;i++){
   const a=umbel?i*2.4:i*2*PI/count;
   const row=umbel?i/count:0;
   const petal=(r,y,u,c,light)=>v(r*cos(a)-u*sin(a),y,r*sin(a)+u*cos(a),c,light);
   const width=umbel?.013:.017;
   const base=umbel?.892+.217*row:.94,rad=umbel?.052-.029*row:kind===3?.061:.073;
   const k=petal(.009,base,0,umbel?0x86398f:pollen,.66);
   petal(rad*.7,base+.014,width,col,1.04);
   petal(rad*.7,base+.023,-width,col,1.26);
   petal(rad,base+(umbel?.096:.026+.052*sin(i*5)),.002,umbel?0xefd3ef:col,1.67);
   index.push(k,k+1,k+2,k+3,k+2,k+1);
   if(!umbel)index.push(k,h,i? k-4: k+4*(count-1));
  }
 }
 const g=new T.InstancedBufferGeometry();
 g.setIndex(index);g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 g.setAttribute('tint',new T.Float32BufferAttribute(tints,3));
 g.boundingSphere=new T.Sphere(new T.Vector3(),64);
 return g;
}
export function wildflowers(scene,U,flowers){
 const material=new T.ShaderMaterial({side:T.DoubleSide,uniforms:U,
  vertexShader:coverGLSL+`
   uniform float uClock,uDusk,uWeather,frost;
   uniform vec2 feed;
   attribute vec4 root;attribute vec3 tint;attribute vec2 kind;
   varying vec3 col;
   void main(){
    float g=coverAt(root.xz);
    float angle=kind.x;
    vec3 v=position;
    v.y*=root.w*g*(1.-kind.y);
    v.xz=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*v.xz*min(1.,g*2.);
    float lean=sin(root.x*.47+root.z*.8+uClock*1.86)+.37*cos(root.z*1.21+uClock*3.41);
    v.x+=lean*max(0.,v.y)*(.21+.21*uWeather);
    v.z+=cos(angle)*v.y*.132;
    col=tint*(.91+.23*cos(angle))*mix(vec3(1.06,1.01,.94),vec3(1.18,.79,.48),uDusk);
    col=mix(col,vec3(.69,.71,.66),frost*.54);
    gl_Position=projectionMatrix*viewMatrix*vec4(root.xyz+v,1.);
   }
  `,
  fragmentShader:`varying vec3 col;
   void main(){gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
 const groups=[];
 for(let k=0;k<4;k++){
  const points=[],props=[];
  for(const [i,[x,y,z,h,type]] of flowers.entries()){
   if(k!==type)continue;
   points.push(x,y,z,h*(k?.89:1.03));
   props.push(i*2.39996,.13*roll(i*109));
  }
  const g=spike(k);
  g.setAttribute('root',new T.InstancedBufferAttribute(new Float32Array(points),4));
  g.setAttribute('kind',new T.InstancedBufferAttribute(new Float32Array(props),2));
  g.instanceCount=points.length/4;groups.push([g,g.instanceCount]);
  scene.add(new T.Mesh(g,material));
 }
 return density=>{for(const [g,n] of groups)g.instanceCount=Math.ceil(n*(.17+.83*density))};
}
