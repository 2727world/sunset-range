import * as T from 'three';
import {surveyLevels} from './ground-detail.js';
import {highlands,extent,poolEdge} from '../core/country.js';
import {heightAt,creek} from '../core/range.js';
import {clamp,roll} from '../core/catalog.js';

// The texture shader, grass roots, troughs and minimap all read the same
// field centres. x,z,r,remaining grass are packed together to fit WebGL2.
export function fieldUniforms(U){
 U.fields={value:highlands.map(f=>new T.Vector4(f.x,f.z,f.r,1))};
 U.ponds={value:highlands.map(f=>new T.Vector4(f.pool.x,f.pool.z,f.pool.r,0))};
 U.dyes={value:highlands.map(f=>new T.Color(f.tint))};
 U.bank={value:new T.Vector3(0,0,-1)};
 U.haze={value:new T.Color(0xf6deb7)};
 U.mist={value:.005};
}
export const fieldGLSL=`
uniform vec4 fields[7],ponds[7];
uniform vec3 dyes[7];
void pasture(inout vec3 grass,inout float cut,inout float path,inout float bank,vec3 g,vec2 p,vec2 q,float patches,float fine){
 float outer=smoothstep(29.,51.,max(-p.x,-p.y));
 if(outer<.001)return;
 float mesa=(1.-smoothstep(-326.,-257.,q.x+patches*33.))*smoothstep(-238.,-178.,p.y);
 float alp=(1.-smoothstep(-306.,-230.,p.y+patches*29.));
 float shade=1.-smoothstep(36.,91.,length(q-vec2(-83.,-195.)));
 grass*=mix(vec3(1.),vec3(1.42,.77,.64),mesa*outer);
 grass*=mix(vec3(1.),vec3(.68,1.16,1.07),outer*max(shade,alp*.64));
 vec2 route=p+vec2(1.55*sin(p.y*.072)+patches,2.32*cos(p.x*.061)+patches);
 float d=road(route,vec2(-18.,-6.),vec2(-92.,-56.));
 d=min(d,road(route,vec2(-92.,-56.),vec2(-215.,-47.)));
 d=min(d,road(route,vec2(-215.,-47.),vec2(-330.,-126.)));
 d=min(d,road(route,vec2(3.,-15.),vec2(-47.,-297.)));
 d=min(d,road(route,vec2(-92.,-56.),vec2(-78.,-193.)));
 d=min(d,road(route,vec2(-78.,-193.),vec2(-214.,-177.)));
 d=min(d,road(route,vec2(-214.,-177.),vec2(-286.,-295.)));
 path=max(path,.68*outer*(1.-smoothstep(.12,2.47,d+.58*fine+.5*patches)));
 for(int i=0;i<7;i++){
  vec4 f=fields[i],w=ponds[i];
  vec2 a=q-f.xy;
  float r=f.z+5.;
  if(dot(a,a)<r*r){
   float mixIn=1.-smoothstep(f.z-6.,f.z+4.,length(a)+4.*patches-2.);
   vec3 turf=g*(vec3(.33,.68,.46)+dyes[i]*vec3(1.8,1.27,2.7));
   turf*=vec3(1.-w.w*.17,1.+w.w*.14,1.);
   grass=mix(grass,turf*(.88+.22*patches+.06*fine),mixIn);
   cut+=mixIn*(1.-f.w)*.97;
  }
  bank=min(bank,abs(length(p-w.xy)-w.z)+.14);
 }
}`;

// A shared, non-uniform grid. Edges are reused exactly on adjacent patches,
// including their normals. Only the gate and shallow banks need fine spacing.
function grid(axis,lo,hi){
 const out=[];
 for(let a=lo;a<hi;){
  out.push(a);
  const fine=highlands.some(f=>Math.abs(a-f.pool[axis])<10.4);
  const step=a<lo+55||a>hi-47?3.1:a>=-39&&a<42?.408:fine?.61:1.35;
  a+=step;
 }
 out.push(hi);return out;
}
export function landSurface(x,z){
 const shore=x-creek(z)-6.36;
 const base=shore<=0?heightAt(x,z):Math.min(2.15,shore*.239)-.49;
 const outside=Math.max(extent.left-x,extent.top-z,z-44,x-51,0);
 return base+Math.min(18,outside*outside*.0043)*(.77+.22*Math.cos(x*.163-z*.115));
}
export function rollingGround(scene,material){
 const X=grid('x',extent.left-92,143),Z=grid('z',extent.top-92,128),n=X.length;
 const Y=new Float32Array(n*Z.length);
 for(let j=0;j<Z.length;j++)for(let i=0;i<n;i++)Y[j*n+i]=landSurface(X[i],Z[j]);
 const levels=[],patch=78;
 for(let j=0;j<Z.length-1;j+=patch)for(let i=0;i<n-1;i+=patch){
  const sx=Math.min(patch,n-1-i),sz=Math.min(patch,Z.length-1-j);
  const geo=new T.PlaneGeometry(1,1,sx,sz),{position,normal,uv}=geo.attributes;
  for(let k=0;k<position.count;k++){
   const ix=i+k%(sx+1),iz=j+Math.floor(k/(sx+1)),x=X[ix],z=Z[iz];
   const l=Math.max(0,ix-1),r=Math.min(n-1,ix+1),a=Math.max(0,iz-1),b=Math.min(Z.length-1,iz+1);
   const dx=(Y[iz*n+l]-Y[iz*n+r])/(X[r]-X[l]),dz=(Y[a*n+ix]-Y[b*n+ix])/(Z[b]-Z[a]);
   const m=1/Math.hypot(1,dx,dz);
   position.setXYZ(k,x,Y[iz*n+ix],z);normal.setXYZ(k,dx*m,m,dz*m);uv.setXY(k,x*.18,z*.18);
  }
  geo.computeBoundingSphere();
  const level=surveyLevels(geo,sx,sz);if(level)levels.push(level);
  const land=new T.Mesh(geo,material);land.receiveShadow=true;scene.add(land);
 }
 return (x,z,overview)=>{for(const change of levels)change(x,z,overview)};
}
export function lakes(scene,U,mat){
 // Share the river shader with seven separate, level headwaters. Changing
 // the centre per draw also keeps the rings centred on drinking muzzles.
 scene.add(new T.Mesh(new T.PlaneGeometry(18,586).rotateX(-Math.PI/2).translate(28,-.143,-161),mat));
 for(const f of highlands){
  const {x,z,level,r}=f.pool;
  const water=new T.ShaderMaterial({uniforms:{...U,bank:{value:new T.Vector3(x,z,r)}},
   vertexShader:mat.vertexShader,fragmentShader:mat.fragmentShader});
  scene.add(new T.Mesh(new T.CircleGeometry(r+1.31,64).rotateX(-Math.PI/2).translate(x,level-.104,z),water));
 }
}

// The divide follows the perimeter rather than passing through the grazing
// ground. Warm horizontal sandstone shelves give way to high snow patches.
export function divide(scene){
 const position=[],colors=[],index=[];
 const center=new T.Vector2(-179,-170),v=new T.Color(),stone=new T.Color(0x886f5c),snow=new T.Color(0xf0eee1);
 const count=384,rows=15;
 for(let ring=0;ring<2;ring++)for(let i=0;i<=count;i++){
  const p=i%count,t=p*Math.PI*2/count,dx=Math.sin(t),dz=Math.cos(t);
  const red=clamp(-dx*1.82-.42)*clamp(.67+dz*1.16);
  const cold=clamp(-dz*1.7-.46);
  const d=Math.min(227/Math.max(.01,Math.abs(dx)),216/Math.max(.01,Math.abs(dz)))+ring*73;
  const m=(1+.19*Math.sin(11*t)+.19*Math.sin(21*t+ring)+.18*Math.sin(5*t)+.15*Math.cos(43*t+ring))*(39+27*ring+32*cold+13*red)+roll(p*271+ring)*7;
  for(let j=0;j<=rows;j++){
   const a=j/rows,k=position.length/3;
   const seed=(p+113*ring)*241+j*7;
   const r=d+11+69*a+roll(seed)*5.4;
   const x=center.x+r*dx,z=center.y+r*dz;
   const edge=heightAt(center.x+dx*(d-16),center.y+dz*(d-16));
   const h=-8*(1-a)+edge+a*m+roll(seed+77)*4.2;
   position.push(x,h,z);
   v.set(0x486b57).lerp(stone,clamp((a-.19)*1.8));
   v.lerp(new T.Color(0xa75231),red).multiplyScalar(.84+.32*roll(seed*7)+.13*Math.cos(h*1.9)*red);
   v.lerp(snow,clamp((h-69-11*roll(seed))*cold*.15));
   colors.push(v.r,v.g,v.b);
   if(i&&j){const b=k-rows-1;index.push(b-1,b,k-1,k-1,b,k)}
  }
 }
 const g=new T.BufferGeometry();g.setIndex(index);
 g.setAttribute('position',new T.Float32BufferAttribute(position,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
 const ridge=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));scene.add(ridge);
}

// All loose gravel is ankle high. The shale towers and tree line stay
// beyond the boundary rail, so no invisible wall is needed on a path.
export function banks(scene){
 const stone=new T.DodecahedronGeometry(1,0),mineral=new T.MeshLambertMaterial(),pebbles=[];
 const stem=new T.Object3D();
 for(const [n,{pool}] of highlands.entries()){
  const gravel=new T.InstancedMesh(stone,mineral,154);
  gravel.receiveShadow=true;scene.add(gravel);pebbles.push({gravel,pool});
  for(let i=0;i<154;i++){
   const a=roll(860*i+n*19)*6.283,b=roll(761*i+33)*2.14-.8;
   const u=Math.sin(a),v=Math.cos(a),r=poolEdge(pool,pool.x+u,pool.z+v)+b;
   const x=pool.x+u*r,z=pool.z+v*r;
   const d=.028+.197*Math.pow(roll(959*i+11),2.9);
   stem.position.set(x,heightAt(x,z)+d*.086,z);
   stem.scale.set(1.19*d,.59*d,d);stem.rotation.set(i*.24,a,i*.14);stem.updateMatrix();
   gravel.setMatrixAt(i,stem.matrix);gravel.setColorAt(i,new T.Color(0xae9a79).multiplyScalar(.44+roll(i*7)));
  }
 }
 const verts=[],tints=[],faces=[];
 function ridge(x,z,h,w,seed,red){
  const count=13,base=landSurface(x,z)-h*.24;
  const earth=new T.Color(),rock=new T.Color(red?0xc07a52:0x8a8279);
  for(let j=0;j<=13;j++){
   const t=j/13;
   const step=red?[1.3,1.18,.93,.87,.72,.74,.72,.72,.69,.66,.69,.61,.51,0][j]:1.41*(1-t**1.49);
   for(let i=0;i<=count;i++){
    const a=6.283185*(i%count)/count;
    const r=w*step*(.59+.35*roll((i%count+seed)*719)+.16*roll((j+seed)*433+i%count));
    const k=verts.length/3,drift=(red?.1:.24)*t*h;
    const top=base+h*t+roll(seed+i%count)*h*.062+roll(seed*73+i%count+j)*.24;
    verts.push(x+Math.cos(a)*r+drift,top,z+Math.sin(a)*r+drift*.684);
    const layer=red?(.72+.38*Math.sin(j*21+seed)+.17*roll(j*418)):.68+.55*roll(j*81+i%count);
    earth.copy(rock).multiplyScalar(layer);
    if(red&&j===9)earth.set(0xd49465);
    if(!red)earth.lerp(new T.Color(0xfffbf4),clamp((top-38-7*roll(seed+i%count))*.17));
    tints.push(earth.r,earth.g,earth.b);
    if(j&&i){
     const b=k-count-1;
     faces.push(b-1,k-1,b,b,k-1,k);
    }
   }
  }
 }
 for(let i=0;i<36;i++){
  const h=18+roll(i*51)*39;
  ridge(-426-roll(i*991)*22,-59-i*4.79,h,9+roll(i*57)*19,i,true);
 }
 for(let i=0;i<28;i++)ridge(-391+roll(i+27)*267,-408-roll(i*275)*34,31+roll(i*947)*63,21+roll(i*47)*19,i,false);
 const g=new T.BufferGeometry();g.setIndex(faces);
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('color',new T.Float32BufferAttribute(tints,3));
 g.computeVertexNormals();
 const buttes=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide}));
 scene.add(buttes);
 return (x,z)=>{
  for(const {gravel,pool} of pebbles)gravel.visible=(pool.x-x)**2+(pool.z-z)**2<91**2;
 };
}
