import * as T from 'three';
import {mesh,node,oval} from './food.js';
import {roll,clamp} from '../core/catalog.js';
import {commonGLSL} from './valley.js';

const tau=Math.PI*2;
// The coordinates live on the meat, not the bowl. Fat streaks and fine grain
// travel along with the cut instead of sliding across it like a projection.
function minceFinish(){
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.57});
 const fat={value:.4};
 material.userData.fat=fat;
 material.onBeforeCompile=s=>{
  s.uniforms.uFat=fat;
  s.vertexShader='attribute vec3 grain;varying vec3 vGrain;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGrain=grain;');
  s.fragmentShader=commonGLSL+'uniform float uFat;varying vec3 vGrain;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 a=vec2(vGrain.x+.45*vGrain.z,vGrain.y+vGrain.z*.7);
    float vein=noise2(a*vec2(.88,1.95));
    float torn=noise2(a*vec2(6.8,8.7)+vein);
    float threads=noise2(a*vec2(3.21,12.68)+vein*1.31);
    float island=noise2(a*vec2(3.9,4.82)+vein*2.17);
    float edge=.803-.198*uFat;
    float pearl=smoothstep(edge-.069,edge+.098,island*.52+vein*.32+torn*.247);
    vec3 fatLight=mix(vec3(.356,.089,.074),vec3(.714,.399,.296),pearl);
    diffuseColor.rgb*=.34+.44*vein+.368*torn+.23*threads;
    diffuseColor.rgb=mix(diffuseColor.rgb,fatLight,pearl*.826);
    diffuseColor.rgb+=vec3(.031,.009,.006)*uFat*(.27+.81*vein);
  `).replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    roughnessFactor=clamp(roughnessFactor+(threads-.5)*.24-pearl*.08,.38,.75);
  `).replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    normal=normalize(normal+vec3(torn-.5,threads-.5,island-.5)*.69);
  `);
 };
 return material;
}
const hues=[0x751820,0x8a1b23,0x7b1a24,0xa53535,0xa5242f,0x861621,0xac3b38,0x841523,0xa52e2a].map(v=>new T.Color(v));

// Indexed, softly ridged, closed lengths of minced meat. Only positions and
// normals need to change while a length is hanging off the actual die.
class Fibres{
 constructor(count,steps,sides,live=false){
  this.sides=sides;this.steps=steps;
  const n=count*(steps+1)*sides;
  const g=this.g=new T.BufferGeometry();
  this.xyz=new Float32Array(n*3);this.norm=new Float32Array(n*3);
  this.grain=new Float32Array(n*3);this.rgb=new Float32Array(n*3);
  this.radii=new Float32Array(n);this.points=new Float64Array(3*(steps+1));
  const index=new (n<=65535?Uint16Array:Uint32Array)(count*steps*sides*6);
  let off=0;
  for(let i=0;i<count;i++){
   const seed=41+(live?i%(count/2):i)*1.798,shade=hues[Math.floor(roll(seed*75)*hues.length)],k=roll(seed)*86;
   const gloss=.77+.31*roll(k*29);
   for(let j=0;j<=steps;j++){
    const t=j/steps,l=.81+.335*roll(seed+1.966*j)+.129*Math.sin(k+18*t);
    const light=gloss*(.897+.19*Math.sin(k+t*21)+.137*roll(seed*17+j));
    const tip=j===0||j===steps;
    for(let h=0;h<sides;h++){
     const u=(i*(steps+1)+j)*sides+h,m=3*u,a=h*tau/sides;
     const wav=.864+.144*Math.sin(3*a+4.7*t+k)+.205*roll((live?u%(n/2):u)*1.13);
     this.radii[u]=l*wav*(tip?0:j===1||j===steps-1?.855:1);
     this.grain[m]=k+16.4*t;this.grain[m+1]=Math.cos(a);this.grain[m+2]=Math.sin(a);
     const tone=light*(.932+.091*roll(66*u));
     this.rgb[m]=shade.r*tone;this.rgb[m+1]=shade.g*tone;this.rgb[m+2]=shade.b*tone;
     if(j===steps)continue;
     const v=h===sides-1?u-h:u+1;
     index[off++]=u;index[off++]=v;index[off++]=u+sides;
     index[off++]=v;index[off++]=v+sides;index[off++]=u+sides;
    }
   }
  }
  for(const [name,data] of [['position',this.xyz],['normal',this.norm],['color',this.rgb],['grain',this.grain]]){
   const attr=new T.BufferAttribute(data,3);
   if(live&&(name==='position'||name==='normal'))attr.setUsage(T.DynamicDrawUsage);
   g.setAttribute(name,attr);
  }
  g.setIndex(new T.BufferAttribute(index,1));
 }
 strand(i,radius,flat){
  const {steps,sides,xyz,norm,grain,radii,points}=this;
  let nx=1,ny=0,nz=0,jx=i*(steps+1)*sides;
  for(let j=0;j<=steps;j++){
   const p=j*3,b=j?p-3:p,e=j===steps?p:p+3;
   let dx=points[e]-points[b],dy=points[e+1]-points[b+1],dz=points[e+2]-points[b+2];
   const d=1/Math.max(1e-7,Math.sqrt(dx*dx+dy*dy+dz*dz));
   dx*=d;dy*=d;dz*=d;
   // Project the previous normal onto the new tangent plane, to avoid
   // tube twists where a horizontal extrusion bends under its own weight.
   if(!j&&Math.abs(dx)>.84){nx=0;ny=1}
   const dot=nx*dx+ny*dy+nz*dz;
   nx-=dx*dot;ny-=dy*dot;nz-=dz*dot;
   const m=1/Math.max(1e-7,Math.sqrt(nx*nx+ny*ny+nz*nz));
   nx*=m;ny*=m;nz*=m;
   const bx=dy*nz-dz*ny,by=dz*nx-dx*nz,bz=dx*ny-dy*nx;
   const end=j===steps?1:j===0?-1:0;
   for(let h=0;h<sides;h++,jx++){
    const q=jx*3,cs=grain[q+1],sn=grain[q+2],r=radii[jx]*radius;
    const x=nx*cs+bx*sn,y=ny*cs+by*sn,z=nz*cs+bz*sn;
    xyz[q]=points[p]+r*x;xyz[q+1]=points[p+1]+r*y*flat;xyz[q+2]=points[p+2]+r*z;
    norm[q]=end?dx*end:x;norm[q+1]=end?dy*end:y/flat;norm[q+2]=end?dz*end:z;
   }
  }
 }
 upload(n){
  const g=this.g;
  g.setDrawRange(0,n*this.sides*this.steps*6);
  for(const k of ['position','normal'])g.attributes[k].needsUpdate=true;
 }
}

// A folded ribbon contains neighbouring strands from a single sweep of the
// auger. Lay sweeps in overlapping fans, with shorter torn ends around the rim.
const cache=new Map();
function settled(tier,small){
 const key=tier+(small?10:0);
 if(cache.has(key))return cache.get(key);
 const radius=(small?.028:.0226)*[.752,1,1.23][tier];
 const bundles=small?[46,34,29][tier]:[89,66,53][tier];
 const steps=small?10:17;
 const mat=new Fibres(bundles*3,steps,small?6:8);
 let value=207.14;
 const rnd=()=>roll(value+=17.723);
 for(let b=0;b<bundles;b++){
  const a=2.39996*b,edge=b<bundles*.20;
  const dist=edge?.526:.514*Math.sqrt(rnd());
  const cx=Math.cos(a)*dist,cz=Math.sin(a)*dist;
  const axis=edge?a+Math.PI*.5:a+rnd()*3.36;
  const tx=Math.cos(axis),tz=Math.sin(axis);
  const span=(edge?.264+rnd()*.11:.23+.292*rnd())*(tier===0?.85:1);
  const phase=rnd()*tau,slope=rnd()-.5,curve=(rnd()-.5)*.239;
  const compress=.8+.34*rnd();
  const lift=(.5+rnd())*radius+(b/bundles)*radius;
  for(let k=0;k<3;k++){
   const id=b*3+k,taper=.81+.32*rnd(),yOffset=(rnd()-.38)*radius;
   const offset=(k-1)*radius*1.74,phase2=phase+k*.38;
   const tear=rnd()-.5;
   for(let j=0;j<=steps;j++){
    const t=(j/steps-.5)*taper+.137*tear,f=t*tau;
    const x0=span*t+.045*Math.sin(f+phase2)+.017*Math.sin(2.2*f+phase);
    const y0=offset+.052*Math.sin(1.34*f+phase2)+.011*Math.sin(2.51*f+phase)+curve*(1-4*t*t);
    let x=cx+tx*x0-tz*y0,z=cz+tz*x0+tx*y0;
    // The rounded lower edge sits inside the sloped steel wall.
    const d=Math.hypot(x,z),rr=d>.476?.476+.089*Math.tanh((d-.476)/.116):d;
    const u=rr/Math.max(.00001,d);x*=u;z*=u;
    const dome=.306*Math.max(0,1-(rr/.57)**2)**.72;
    const fold=.023*Math.sin(f+phase2)+.022*Math.cos(2.4*f+phase)+.008*Math.sin(f*5.5+phase2)+slope*t*.066;
    const shape=.022*Math.cos(15*x+7*z)+.019*Math.cos(16*z-4*x);
    const h=Math.max(radius+.006,.015+dome+lift+fold+shape+yOffset);
    const p=3*j;
    mat.points[p]=x;mat.points[p+1]=h;mat.points[p+2]=z;
   }
   mat.strand(id,radius*compress*(.918+.178*rnd()),.886);
  }
 }
 // The base has to clear the 0.13–0.254 m fillet inside the catch bowl
 // even under the flattest second pass. This also rounds off the pile on
 // the flat weighing tray. Fit it once per cached mesh, not every frame.
 const g=mat.g,v=g.attributes.position;
 for(let i=0;i<v.count;i++){
  const x=v.getX(i),y=Math.max(.003,v.getY(i)),z=v.getZ(i),r=Math.hypot(x,z);
  const max=.47+1.03*y;
  const scale=r>max?max/r:1;
  v.setXYZ(i,x*scale,y,z*scale);
 }
 g.computeBoundingSphere();cache.set(key,g);return g;
}
function fatLevel(fat,passes){
 return clamp((fat-4)/43+.076*(passes-1),.04,1);
}
export function mince(parent,x,y,z,small=false,bowl=false){
 const root=node(parent,x,y,z);
 // The shadowed centre is always inside the outer layer, even when the
 // first small portion has just landed. Only the surface needs detail.
 oval(root,0,.144,0,.502,.139,.498,0x65151a,32);
 oval(root,0,.197,0,.411,.119,.41,0x812126,24);
 const m=minceFinish(),pile=mesh(root,settled(1,small),m);
 root.amount=(size,volume,scale=1,fat=21,passes=1)=>{
  root.visible=volume>.0003;
  if(!root.visible)return 0;
  const tier=size<=4||passes>1&&size<=6?0:size>=8&&passes===1?2:1;
  m.userData.fat.value=fatLevel(fat,passes);
  pile.geometry=settled(tier,small);
  const r=scale*Math.cbrt(clamp(volume,0,1));
  root.scale.set(r,r*(.87+.032*(size-3))*(passes>1?.9:1),r);
  if(bowl)root.scale.y*=1.078;
  return .365*root.scale.y;
 };
 root.amount(6,1);
 return root;
}

// Detach a whole length, retaining its bend and colour until it settles.
// Hanging fibres advance with wheel travel only. Gravity continues after
// releasing the handle, including the end of the last scoop.
export function extrusion(parent,holes){
 const count=holes.length,steps=18;
 const fibres=new Fibres(count*2,steps,8,true),material=minceFinish();
 const skin=mesh(parent,fibres.g,material);skin.frustumCulled=false;skin.visible=false;
 const rest=holes.map(([x,y],i)=>({
  x,y,phase:tau*roll(17+31*i),speed:.79+.46*roll(13+i*5.87),
  reach:.19+.305*roll(31+i*61.3),lean:.38*(roll(83+i*21.01)-.5),
  spread:roll(i*64.1+11)-.5,tip:0,age:0,fall:0,cut:0
 }));
 let last=0,batch='',draining=0,wasLoaded=false;
 const curve=new Float64Array(steps+1);
 for(let i=0;i<=steps;i++)curve[i]=i/steps;
 function path(id,row,len,r,land,drop=0,stretch=1){
  const {x,y,lean,spread,phase}=row;
  const drift=Math.min(1,drop*.94);
  for(let j=0;j<=steps;j++){
   const a=curve[j],s=a*len,k=Math.min(1,s*4.8);
   const arch=1-Math.exp(-s*9.4);
   const angle=phase+21*s;
   let px=x+s*lean+k*(.021*Math.sin(angle)+.009*Math.sin(2.14*angle));
   let py=y+.101*arch-s*.991-.011*k*Math.cos(angle);
   let pz=.136*arch+.117*s+.018*k*Math.sin(angle*1.21);
   if(drop){
    const next=py-drop,over=Math.max(0,land-next);
    // The lower end arrives first. Curl that end across the top of the
    // pile while the trailing end is still falling vertically.
    px+=drift*(spread*.253-x*.45)+over*(.177*Math.cos(phase+a*3.4)-.202*spread);
    py=Math.max(land-.024,next)+Math.min(.034,over)*Math.sin(a*8.21+phase);
    pz+=drift*(.211+.062*Math.sin(phase))+Math.min(over,.329)*(.34+.31*Math.sin(angle*.61));
   }
   fibres.points[3*j]=px;fibres.points[3*j+1]=py;fibres.points[3*j+2]=pz;
  }
  fibres.strand(id,r*stretch,.953);
 }
 return (dial,size,height,loaded,dt,portRadius,fat,passes,key)=>{
  const change=batch!==key;
  const rewind=change||dial<last-.001;
  if(rewind){
   batch=key;last=dial;draining=0;
   for(const row of rest){
    row.tip=loaded&&dial%4>.002?(dial*row.speed*.333)%row.reach:0;
    row.fall=0;
   }
  }
  const delta=clamp(dial-last,0,1.65);
  last=dial;
  if(!delta&&!draining&&!rewind&&loaded===wasLoaded)return;
  wasLoaded=loaded;
  const rad=portRadius*(passes>1?.845:.927);
  material.userData.fat.value=fatLevel(fat,passes);
  let hanging=false,falling=false;
  draining=0;
  for(let i=0;i<count;i++){
   const row=rest[i];
   const floor=-.977+height*(.827+.124*Math.sin(row.phase)-.41*row.x*row.x);
   const max=Math.min(row.reach,row.y-floor+.064);
   if(delta>0){
    row.tip+=delta*.333*row.speed;
    row.cut=.032+.088*row.speed+.02*Math.sin(row.phase);
   }
   if(row.tip>0&&(!loaded||row.tip>=max)){
    row.cut-=dt;
    if(row.tip>=max||row.cut<=0){
     row.fall=Math.min(max,row.tip);row.age=0;row.tip=Math.max(0,row.tip-row.fall);
    }else draining=1;
   }
   const h=(i*(steps+1))*8*3,off=count*(steps+1)*8*3;
   if(row.tip>.008){
    hanging=true;path(i,row,row.tip,rad,floor,0,Math.min(1,row.tip/.041));
   }else fibres.xyz.fill(0,h,h+(steps+1)*24);
   if(row.fall>.006){
    const drop=5.47*row.age**2+.185*row.age;
    const scale=clamp((row.y-drop-floor+.068)/.124,0,1);
    if(scale>.01){
     path(i+count,row,row.fall,rad,floor,drop,scale);
     row.age+=Math.min(.068,dt);draining=1;falling=true;
     continue;
    }
    row.fall=0;
   }
   fibres.xyz.fill(0,off+h,off+h+(steps+1)*24);
  }
  skin.visible=hanging||falling;
  if(skin.visible)fibres.upload(falling?2*count:count);
 };
}
