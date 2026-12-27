import * as T from 'three';
import {node,mat,mesh,box,disc,tinyTexture} from './food.js';
import {blob,batchStatic} from './assets.js';
import {commonGLSL} from './valley.js';
import {clamp,roll} from '../core/catalog.js';
import {knifePlan} from '../core/handwork.js';

const width=2.84,depth=1.69,top=.534,boardY=.205;
const uX=n=>width*(n/1000-.5),uZ=n=>depth*(n/1000-.5);
const v=(x,y,z)=>new T.Vector3(x,y,z);

// A single coordinate system runs through the whole piece. The fat cap,
// seams and muscle fibres line up across every newly exposed face.
function beef(){
 const marbling={value:22},seed={value:1},incision={value:new T.Vector4(0,0,1,-1)};
 const m=new T.MeshStandardMaterial({roughness:.43,bumpMap:tinyTexture(),bumpScale:.003});
 m.onBeforeCompile=s=>{
  s.uniforms.marble=marbling;s.uniforms.seed=seed;s.uniforms.incision=incision;
  s.vertexShader='uniform vec4 incision;varying vec3 cutP;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   cutP=position;
   vec2 atBlade=mix(position.zx,position.xz,incision.x);
   float pressure=1.-smoothstep(.0,.073,abs(atBlade.x-incision.y));
   pressure*=step(incision.z,atBlade.y)*step(atBlade.y,incision.w);
   transformed.y-=.032*pressure*smoothstep(.135,.31,position.y);
  `);
  s.fragmentShader=commonGLSL+`
   varying vec3 cutP;
   uniform float marble,seed;
   uniform vec4 incision;
  `+s.fragmentShader.replace('#include <color_fragment>',`
   vec2 base=vec2(cutP.x+.47*cutP.y,cutP.z+cutP.y*.75);
   vec2 p=mat2(.84,.54,-.54,.84)*base+seed;
   float swirl=fb(2.1*p);
   p.y+=.38*swirl;
   float hair=fb(p*vec2(24.,215.)+.91*noise2(p*22.));
   float meat=fb(p*vec2(4.,23.)+vec2(swirl,.71*hair));
   float grains=noise2(p*290.);
   float branch=fb(p*vec2(3.,8.)+swirl+meat*.52);
   float seam=abs(branch-.49)+hair*.022;
   float veins=1.-smoothstep(.003+marble*.00051,.019+marble*.00064,seam);
   float muscle=abs(cutP.z+.15*sin(2.7*cutP.x+.85)+swirl*.26-.34*cutP.y);
   float divider=1.-smoothstep(.005,.022+.022*meat,muscle+.03*hair);
   float rim=abs(cutP.z-.053)+.044*cos(cutP.x*2.87+.5)+.064*branch+.029*grains;
   float fat=smoothstep(.793,.829,rim+marble*.00086+.037*(swirl-.5));
   float t=clamp(fat+veins*.78+divider*.66+.19*smoothstep(.57,.84,hair),0.,1.);
   vec3 red=mix(vec3(.116,.003,.009),vec3(.536,.043,.051),.61*meat+.48*hair+.46*swirl-.31);
   vec3 pale=vec3(.923,.698,.497)*(.61+.43*grains+.16*hair);
   vec2 knife=mix(cutP.zx,cutP.xz,incision.x);
   float slit=(1.-smoothstep(.002,.015,abs(knife.x-incision.y)))*
    smoothstep(incision.z-.032,incision.z,knife.y)*(1.-smoothstep(incision.w,incision.w+.032,knife.y));
   diffuseColor.rgb=mix(red,pale,t)*(.71+.46*grains)*(.61+.39*smoothstep(.0,.14,cutP.y))*(1.-.89*slit);
  `);
 };
 return {m,marbling,seed,incision};
}

function cell(x0,x1,z0,z1){
 const w=x1-x0,d=z1-z0,h=top-boardY;
 const g=new T.BoxGeometry(w,h,d,Math.ceil(w*18)+3,8,Math.ceil(d*18)+3);
 const v=g.attributes.position;
 const r=Math.min(w*.32,d*.32,.041);
 for(let i=0;i<v.count;i++){
  let a=v.getX(i),b=v.getY(i),c=v.getZ(i);
  // Round just the cut edges. The outer silhouette is a softer irregular
  // superellipse, independent of how many columns have already been cut.
  const off=(a,w)=>a-clamp(a,-w/2+r,w/2-r);
  const u=off(a,w),j=off(b,h),k=off(c,d),l=r/Math.max(.00001,Math.hypot(u,j,k))-1;
  a+=u*l;b+=j*l;c+=k*l;
  const x=(x0+x1)*.5+a,z=(z0+z1)*.5+c,y=b+h*.5;
  const sx=x/(width*.5),sz=z/(depth*.5);
  const warp=Math.sin(x*7+z*6)*.015+.008*Math.cos(z*24-x*11)+.005*Math.sin(x*43+z*33);
  // Deform only the outside skin. The sawed faces keep the measured
  // position of the knife even close to the tip of a narrow strip.
  const ease=t=>{const q=clamp((Math.abs(t)-.76)/.24,0,1);return q*q*(3-2*q)};
  const X=x+ease(sx)*(x*(-.065*sz**4+.016*Math.sin(9*z+1)+.009*Math.cos(22*z))+.027*sz+warp*.69);
  const Z=z+ease(sz)*(z*(-.085*sx**4+.047*Math.cos(5*x)+.017*Math.sin(16*x))+.033*Math.sin(x*2.1)+warp);
  const Y=y*(.963+.066*Math.sin(x*3+z*2)+.046*Math.sin(z*7-x)+warp*2.3-.105*(sx**6+sz**6));
  v.setXYZ(i,X,Y,Z);
 }
 g.computeVertexNormals();return g;
}

function blade(parent){
 const rig=node(parent),steel=mat(0xd7d9d4,.17,.87),silver=mat(0xe5e8e3,.105,.86);
 const wood=mat(0x432114,.38),bronze=mat(0xcc8a36,.27,.61);
 const edge=new T.Shape();
 edge.moveTo(-.69,.012);edge.lineTo(.19,.012);edge.quadraticCurveTo(.498,.023,.79,.225);
 edge.quadraticCurveTo(.32,.322,-.695,.316);edge.closePath();
 mesh(rig,new T.ExtrudeGeometry(edge,{depth:.027,bevelThickness:.004,bevelSize:.005,bevelSegments:2}),steel,0,0,-.0135);
 const bevel=new T.Shape();
 bevel.moveTo(-.691,.008);bevel.lineTo(.19,.008);bevel.quadraticCurveTo(.498,.019,.79,.224);
 bevel.quadraticCurveTo(.477,.058,.19,.053);bevel.lineTo(-.691,.053);bevel.closePath();
 mesh(rig,new T.ExtrudeGeometry(bevel,{depth:.035,bevelEnabled:false}),silver,0,0,-.0175);
 box(rig,-.739,.224,0,.116,.197,.161,silver,.031);
 box(rig,-1.169,.226,0,.78,.192,.183,wood,.065);
 box(rig,-1.158,.226,0,.796,.194,.023,steel,.01);
 for(const x of [-.824,-1.485])box(rig,x,.226,0,.02,.192,.181,bronze,.008);
 for(const x of [-.935,-1.156,-1.373]){
  disc(rig,x,.227,0,.029,.19,silver,18).rotation.x=Math.PI/2;
  disc(rig,x,.227,0,.012,.194,bronze,16).rotation.x=Math.PI/2;
 }
 for(let i=0;i<8;i++){
  const mark=disc(rig,-.566+.146*i,.123,0,.043,.036,mat(0xa7aaa7,.42,.78),18);
  mark.rotation.x=Math.PI/2;mark.scale.x*=.51;
 }
 batchStatic(rig,{all:true});
 return rig;
}

export class CutBoard{
 constructor(parent){
  this.root=node(parent);this.pieces=node(this.root,0,boardY,0);this.beef=beef();
  this.knife=blade(this.root);
  this.contact=blob(this.root,0,boardY,0,3.9,2.3,.58);
  this.last='';this.elapsed=0;this.boxes=[];
 }
 rebuild(w){
  const {x,z}=w.knife,xx=[0,...x,1000].map(uX),zz=[0,...z,1000].map(uZ);
  this.beef.marbling.value=w.lot.fat;this.beef.seed.value=roll(Number(w.lot.id.slice(1))||3)*22;
  for(const o of this.boxes)o.geometry.dispose();
  this.pieces.clear();this.boxes=[];
  for(let i=1;i<xx.length;i++)for(let j=1;j<zz.length;j++){
   const g=cell(xx[i-1],xx[i],zz[j-1],zz[j]);
   const piece=mesh(this.pieces,g,this.beef.m);
   piece.userData={i,j};this.boxes.push(piece);
  }
 }
 step(w,u,dt,motion){
  const k=knifePlan(w),id=w.lot.id+'-'+w.knife.x+'-'+w.knife.z;
  if(this.last!==id){
   this.last=id;this.rebuild(w);
   this.elapsed=motion&&k.done?0:1;
  }
  this.elapsed+=dt;
  const split=clamp(this.elapsed*5.6,0,1),{x,z}=w.knife;
  const opened=x.length<k.cols-1||!z.length?'x':'z';
  for(const p of this.boxes){
   const {i,j}=p.userData;
   const gap=(count,index,axis)=>{
    const age=opened===axis?split:1;
    return (index-1-count*.5+(index>count?-.63:.37)*(1-age))*.056;
   };
   p.position.set(gap(x.length,i,'x'),0,gap(z.length,j,'z'));
  }
  const last=k.done>0&&this.elapsed<.15;
  const drag=u.stroke?.index===k.done?u.stroke:null;
  const axis=last?opened:k.axis,vertical=axis==='x';
  const aim=last?w.knife[axis].at(-1):drag?.value??k.aim;
  const step=vertical?x.length:z.length;
  const cut=vertical?uX(aim):uZ(aim);
  const lead=cut+(step-(last?1:0))*.028;
  const along=drag?.progress??0;
  const incision=this.beef.incision.value;
  if(drag&&!last){
   const length=vertical?1.88:2.98;
   incision.set(Number(vertical),cut,((drag.reverse?along:0)-.5)*length,((drag.reverse?1:along)-.5)*length);
  }else incision.set(0,0,1,-1);
  const tool=this.knife;
  const travel=last?.59:drag?clamp(along,.08,.92):.03;
  const lift=last?.236+this.elapsed*1.55:drag?.415-.177*Math.sin(travel*Math.PI):.645;
  const longitudinal=(travel-.5)*(vertical?1.26:2.21);
  const held=drag||last;
  const target=lead+(held?0:vertical?-.117:-.125);
  tool.position.set(vertical?target:longitudinal,lift,vertical?longitudinal:target);
  tool.rotation.order='YXZ';
  tool.rotation.set(last?-.032:drag?-.087:.19,vertical?Math.PI/2:Math.PI,drag?-.019:.11,'YXZ');
  tool.visible=k.done<k.total||last;
  const off=drag?.value??k.aim;
  const ux=uX(off)+x.length*.028,uz=uZ(off)+z.length*.028;
  const a=k.axis==='x'?v(ux,top,-.94):v(-1.49,top,uz);
  const b=k.axis==='x'?v(ux,top,.94):v(1.49,top,uz);
  this.line={a,b,k};
 }
}
