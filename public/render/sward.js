import * as T from 'three';
import {coverGLSL} from './wildflowers.js';
import {highlands,extent,poolEdge} from '../core/country.js';
import {outposts} from '../core/outposts.js';
import {heightAt,mouth,creek} from '../core/range.js';
import {roll} from '../core/catalog.js';

const span=16,count=2080,power=5;
function blade(bloom){
 const v=[],hues=[],index=[];
 function add(x,y,z,sh,petal=0){v.push(x,y,z);hues.push(sh,petal)}
 if(!bloom){
  for(let i=0;i<5;i++){
   const a=i*2.4,r=i?.128:0,u=Math.cos(a),w=Math.sin(a),k=v.length/3;
   const h=.71+.23*Math.cos(i*4.23);
   add(u*r-.024*w,-.072,w*r+.024*u,.43);add(u*r+.024*w,-.072,w*r-.024*u,.51);
   add(u*(r+.062)-.014*w,h*.68,w*(r+.062)+.014*u,.87);add(u*(r+.062)+.014*w,h*.68,w*(r+.062)-.014*u,1.02);
   add(u*(r+.18),h,w*(r+.18),1.57);
   index.push(k,k+1,k+2,k+2,k+1,k+3,k+3,k+4,k+2);
  }
 }else{
  add(-.009,-.06,0,.4);add(.009,-.06,0,.6);add(.046,.92,0,1.1);index.push(0,1,2);
  for(let i=0;i<7;i++){
   const a=i*2.399,k=v.length/3,s=Math.sin(a),c=Math.cos(a);
   const h=.90+.045*Math.cos(a*3.13);
   add(.042,.81,0,1,2);add(.042+.048*s-.042*c,h,.048*c+.042*s,1,1);
   add(.042+.048*s+.042*c,h,.048*c-.042*s,1,1);add(.042+.084*s,h+.084,.084*c,1.35,1);
   index.push(k,k+1,k+2,k+1,k+3,k+2);
  }
 }
 const geo=new T.InstancedBufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('shade',new T.Float32BufferAttribute(hues,2));
 geo.setIndex(index);
 const cap=bloom?412:count;
 for(const name of ['root','dye'])geo.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(4*cap),4).setUsage(T.DynamicDrawUsage));
 geo.boundingSphere=new T.Sphere(new T.Vector3(),16);geo.instanceCount=0;
 return geo;
}
const routes=[[-18,-6,-92,-56],[-92,-56,-215,-47],[-215,-47,-330,-126],[3,-15,-47,-297],[-92,-56,-78,-193],[-78,-193,-214,-177],[-214,-177,-286,-295]]
 .map(([x,z,a,b])=>({x,z,u:a-x,v:b-z,n:(a-x)**2+(b-z)**2}));
function worn(x,z){
 x+=1.55*Math.sin(z*.072)+.5;z+=2.32*Math.cos(x*.061)+.5;
 return routes.some(r=>{
  const a=x-r.x,b=z-r.z,k=Math.min(1,Math.max(0,(a*r.u+b*r.v)/r.n));
  return (a-r.u*k)**2+(b-r.v*k)**2<1.23;
 });
}
const palettes=[0x77a947,0xc3a143,0x9c874d,0x55935b,0xa3b757,0x7da766,0x96aa37];
const tints=palettes.map(col=>new T.Color(col));
function scatter(cell,i,j){
 cell.i=i;cell.j=j;
 const l=i*span,z0=j*span;
 let blades=0,petals=0;
 const base=cell.blades.geometry,buds=cell.buds.geometry;
 if(l<-39||z0<-34){
  const posts=outposts.filter(q=>Math.abs(q.x-l-span*.5)<15&&Math.abs(q.z-z0-span*.5)<15);
  const entries=highlands.filter(f=>Math.abs(f.x-l-span*.5)<f.r+30&&Math.abs(f.z-z0-span*.5)<f.r+30);
  const seed=(i+48)*74863+(j+41)*313;
  const color=new T.Color();
  for(let k=0;k<count;k++){
   const id=seed+k*37,x=l+span*roll(id),z=z0+span*roll(id+13);
   if(x>=-39&&z>=-34||x<extent.left-2||z<extent.top-2||z>mouth)continue;
   const shore=creek(z)-x;
   if(shore<.25||posts.some(q=>(x-q.x)**2+(z-q.z)**2<26))continue;
   let near=shore<1.62,field;
   for(const f of entries){
    if((f.x-x)**2+(f.z-z)**2<f.r*f.r)field=f;
    if((f.pool.x-x)**2+(f.pool.z-z)**2<(f.pool.r+1.3)**2){
     if((f.pool.x-x)**2+(f.pool.z-z)**2<(poolEdge(f.pool,x,z)-.17)**2){near=null;break}
     near=true;
    }
   }
   if(near===null||!near&&(!field&&roll(id+63)<.35||worn(x,z)&&roll(id+55)<.91))continue;
   const y=heightAt(x,z),h=(near?.78:field?.46:.29)*(.51+.85*roll(id+3));
   if(near)color.set(0x768843);
   else if(field)color.copy(tints[field.field-2]);
   else color.setHSL((x<-301&&z>-207?.112:z<-156?.189:.16)+.073*roll(id+8),.49,.21+.18*roll(id+5));
   color.multiplyScalar(.41+.72*roll(id+17));
   const patch=field?field.field-2:-1;
   base.attributes.root.setXYZW(blades,x,y,z,h);
   base.attributes.dye.setXYZW(blades++,color.r,color.g,color.b,patch);
   if(petals<buds.attributes.root.count&&roll(id+29)<(near?.32:field?.kind==='bloom'?.216:field?.13:.023)){
    color.set(near?0x985626:field?.id==='oats'||field?.id==='mill'?0xffdb76:
     field?.id==='willow'?0xffebdd:roll(id+21)<.53?0xc594e3:roll(id+12)<.61?0xffbe43:0xffedde);
    buds.attributes.root.setXYZW(petals,x,y,z,h*(near?1.34:1.12));
    buds.attributes.dye.setXYZW(petals++,color.r,color.g,color.b,patch);
   }
  }
 }
 for(const [geo,n] of [[base,blades],[buds,petals]]){
  geo.full=n;
  if(!n)continue;
  geo.boundingSphere.center.set(l+8,heightAt(l+8,z0+8),z0+8);
  geo.attributes.root.needsUpdate=true;geo.attributes.dye.needsUpdate=true;
 }
}
// Twenty-five fixed buffers circulate under the rider. Crossing a 16 m
// boundary replaces a single row. There is no geometry allocation per frame.
export function sward(scene,U){
 const material=new T.ShaderMaterial({uniforms:U,side:T.DoubleSide,
  vertexShader:coverGLSL+`
   uniform vec4 fields[7];
   uniform vec2 pastureEye;
   uniform vec3 haze;
   uniform float uClock,uWeather,frost,uDusk,uNight;
   attribute vec4 root,dye;attribute vec2 shade;varying vec3 col;
   void main(){
    float distSq=dot(root.xz-pastureEye,root.xz-pastureEye);
    if(distSq>1024.){col=vec3(0.);gl_Position=vec4(0.,0.,2.,1.);return;}
    float g=coverAt(root.xz);
    if(dye.w>=0.)g*=.19+.81*fields[int(dye.w)].w;
    g*=1.-smoothstep(21.,32.,sqrt(distSq));
    vec3 v=position;
    float a=dot(root.xz,vec2(43.42,18.394));
    vec2 arm=vec2(sin(a),cos(a));v.xz=mat2(arm,vec2(-arm.y,arm.x))*v.xz;
    v.y*=root.w*g;
    float sway=sin(root.x*.47+root.z*.8+uClock*1.86)+.38*cos(root.z*1.21+uClock*3.41);
    v.xz+=vec2(.28,.084)*sway*max(0.,v.y)*(1.+1.08*uWeather);
    v.y-=.12*(1.-g);
    col=(shade.y>1.5?vec3(.82,.41,.057):dye.rgb)*shade.x*(.88+.18*cos(root.z*.72+root.x*.54)+.03*sway);
    col=mix(col,vec3(.53,.57,.54),frost*.58);
    col*=mix(vec3(1.,1.,.87),vec3(1.14,.8,.47),uDusk)*(1.-.67*uNight-.11*uWeather);
    gl_Position=projectionMatrix*viewMatrix*vec4(root.xyz+v,1.);
   }`,
  fragmentShader:`varying vec3 col;
   void main(){gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
 U.pastureEye={value:new T.Vector2()};
 const blank=kind=>{
  const m=new T.Mesh(blade(kind),material);m.visible=false;scene.add(m);return m;
 };
 const cells=Array.from({length:power*power},()=>({blades:blank(false),buds:blank(true)}));
 return (x,z,density,close)=>{
  U.pastureEye.value.set(x,z);
  const ix=Math.floor(x/span),iz=Math.floor(z/span);
  for(let i=ix-2;i<=ix+2;i++)for(let j=iz-2;j<=iz+2;j++){
   const c=cells[((i+50)%power)*power+(j+50)%power];
   if(close&&(i!==c.i||j!==c.j))scatter(c,i,j);
   // On a distant tile a smaller fan still covers the same ground.
   // Use the closest edge so no nearby tuft loses even a single blade.
   const dx=Math.max(0,i*span-x,x-(i+1)*span),dz=Math.max(0,j*span-z,z-(j+1)*span);
   const d2=dx*dx+dz*dz;
   const blades=d2>24**2?1:d2>17**2?2:d2>11**2?3:5;
   const leaves=c.blades.geometry,flowers=c.buds.geometry;
   c.blades.visible=!!(close&&leaves.full&&d2<32**2);
   c.buds.visible=!!(close&&flowers.full&&d2<27**2);
   if(c.blades.visible){
    leaves.setDrawRange(0,blades*9);
    leaves.instanceCount=Math.ceil(leaves.full*density);
   }
   if(c.buds.visible)flowers.instanceCount=Math.ceil(flowers.full*density);
  }
 };
}
