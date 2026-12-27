import * as T from 'three';
import {mesh,node,oval,tinyTexture} from './food.js';
import {roll,clamp} from '../core/catalog.js';
import {commonGLSL} from './valley.js';

const tau=Math.PI*2;
const shades=[0x761e24,0x962326,0x992422,0xb02d33,0x98252a,0xbe4141,0xcd5956,0xe6907d,0x832027].map(c=>new T.Color(c));
const pale=new T.Color(0xffdbb9);
function minceFinish(){
 const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.51,bumpMap:tinyTexture(),bumpScale:.0019});
 m.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 crumb;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncrumb=position;');
  s.fragmentShader=commonGLSL+'varying vec3 crumb;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 p=vec2(crumb.x+crumb.y*.49,crumb.z+crumb.y*.85);
    float speckle=noise2(p*225.);
    float fleck=smoothstep(.705,.886,noise2(p*52.)+.19*(speckle-.5));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.581,.46),fleck*.76)*(.78+.38*speckle);
  `);
 };
 return m;
}

// Many short, torn and compressed strands in one indexed draw. Vary the
// colour across (and within) each curl, so fat shows as scattered flecks.
function crumble(count,seed,fine){
 const xyz=[],rgb=[],uv=[],index=[],sides=6;
 let n=seed;
 const rnd=()=>roll(++n*1.3981);
 for(let i=0;i<count;i++){
  // Spread the centres across the dome and the low rolled edge separately.
  // Each curl has its own relatively flat tangent so there is no fringe of
  // long vertical strands when viewed at eye level on the scale.
  const theta=rnd()*tau,h0=rnd(),r=(.538+.033*Math.cos(theta*5)+.019*Math.sin(theta*11))*
    Math.sqrt(1-h0*h0)*(.89+.167*rnd()),cx=r*Math.cos(theta),cz=r*Math.sin(theta);
  let a=rnd()*tau;
  const segments=4+Math.floor(rnd()*4),length=(.056+rnd()*.139)*(fine?.81:1);
  const radius=(.015+rnd()*.0145)*(fine?.80:1);
  const curl=(rnd()-.5)*4.73,h=rnd()*.045,phase=rnd()*tau;
  const mound=.032+.339*h0+.033*Math.sin(cx*13+cz*4)+.023*Math.sin(cz*21-cx*2);
  const base=shades[Math.floor(rnd()*shades.length)];
  const start=xyz.length/3,light=.79+.29*rnd();
  for(let k=0;k<=segments;k++){
   const q=k/segments,offset=(q-.5)*length;
   const angle=a+(q-.5)*curl+.154*Math.sin(phase+q*tau);
   const x=cx+Math.cos(angle)*offset,z=cz+Math.sin(angle)*offset;
   const y=Math.max(.019,mound+h+.017*Math.sin(q*5+phase)+.018*Math.sin(q*3.14)-.016*Math.cos(theta-a)*offset*19);
   const cut=k===0||k===segments;
   const fat=rnd()<.071,bright=rnd();
   for(let j=0;j<sides;j++){
    const b=tau*j/sides+.41*q+phase;
    const rad=radius*(cut?.14:.79+.46*rnd());
    const u=Math.cos(b)*rad;
    xyz.push(x-u*Math.sin(angle),y+.91*Math.sin(b)*rad,z+u*Math.cos(angle));
    const t=fat?.17+bright*.36:rnd()*.018;
    const color=base.clone().lerp(pale,t).multiplyScalar(light*(cut?.64:.87+.19*rnd()));
    rgb.push(color.r,color.g,color.b);uv.push(q,j/sides);
    if(k){
     const a0=start+(k-1)*sides+j,b0=start+(k-1)*sides+(j+1)%sides;
     index.push(a0,a0+sides,b0,b0,a0+sides,b0+sides);
    }
   }
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(index);g.computeVertexNormals();
 return g;
}
const cache=new Map();
export function mince(parent,x,y,z,small=false,bowl=false){
 const root=node(parent,x,y,z);
 oval(root,0,.159,0,.467,.169,.468,0x7c2020,34);
 const variants=[false,true].map(fine=>{
  const key=String(fine)+'_'+small+'_'+bowl;
  if(!cache.has(key)){
   const g=crumble(small?240:fine?1130:870,small?377:211,fine);
   if(bowl){
    // Follow the inside curve of the catch bowl, including with a fine plate.
    const v=g.attributes.position;
    for(let i=0;i<v.count;i++){
     const x=v.getX(i),z=v.getZ(i),y=v.getY(i);
     const limit=.446+.157*(1-Math.exp(-Math.max(y,0)*6.9));
     const scale=Math.min(1,limit/Math.max(.001,Math.hypot(x,z)));
     v.setXYZ(i,x*scale,y,z*scale);
    }
    g.computeVertexNormals();
   }
   cache.set(key,g);
  }
  return mesh(root,cache.get(key),minceFinish());
 });
 root.amount=(mesh,volume,scale=1)=>{
  root.visible=volume>.0003;
  variants[1].visible=mesh<=4;variants[0].visible=!variants[1].visible;
  const r=Math.cbrt(clamp(volume,0,1));
  root.scale.setScalar(scale*r);
  root.scale.y*=(mesh<=4?.88:mesh>=8?1.13:1);
 };
 root.amount(6,1);
 return root;
}

// Each real opening has a short strand. Break it before the next one grows.
// Falling crumbs use the same wheel position and then settle under gravity.
export function extrusion(parent,holes){
 const group=node(parent);
 const metal=new T.MeshStandardMaterial({roughness:.46,vertexColors:true});
 const seg=6,sides=6,verts=holes.length*(seg+1)*sides;
 const g=new T.BufferGeometry(),v=new T.BufferAttribute(new Float32Array(verts*3),3);
 const colors=new T.BufferAttribute(new Float32Array(verts*3),3);
 const indices=[];
 holes.forEach((h,i)=>{
  const tone=shades[(i*7+4)%shades.length];
  for(let j=0;j<=seg;j++)for(let k=0;k<sides;k++){
   const ix=(i*(seg+1)+j)*sides+k,next=ix-k+(k+1)%sides;
   const c=roll(47*ix)>.946?pale:tone;
   colors.setXYZ(ix,c.r,c.g,c.b);
   if(j)indices.push(ix-sides,next-sides,ix,ix,next-sides,next);
  }
 });
 g.setAttribute('position',v);g.setAttribute('color',colors);g.setIndex(indices);
 v.setUsage(T.DynamicDrawUsage);
 const strands=mesh(group,g,metal);strands.frustumCulled=false;
 const particles=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshStandardMaterial({roughness:.43}),holes.length*2);
 particles.frustumCulled=false;particles.castShadow=true;
 const temp=new T.Object3D();group.add(particles);
 for(let i=0;i<holes.length*2;i++)particles.setColorAt(i,shades[(i+3)%shades.length]);
 let last=-1,fall=0;
 return (dial,size,full,filling,dt,portRadius)=>{
  const advance=last>=0&&dial>last&&dial-last<1.4;
  const active=filling&&(advance||fall>0);
  if(advance)fall=.208;else fall=Math.max(0,fall-dt);
  group.visible=filling&&dial>.012;
  if(!group.visible){last=-1;return}
  const changing=last!==dial;last=dial;
  const rad=.88*portRadius;
  if(changing){
   for(const [i,[x,y]] of holes.entries()){
    const phase=(roll(i*33)+dial*(.54+roll(i)*.66))%1;
    const length=.011+phase*(.062+.047*roll(i*9+27)+size*.0036);
    const angle=roll(i*11+2)*tau;
    for(let j=0;j<=seg;j++){
     const q=j/seg,z=q*length;
     const bend=Math.min(1,z*6.6);
     const cy=y-4.83*z*z+.013*Math.sin(angle+q*3.32)*q;
     const cx=x+.014*q*Math.sin(angle+q*3.73);
     for(let k=0;k<sides;k++){
      const a=k*tau/sides+angle,r=rad*(j===seg?.33:.82+.24*roll(i*597+j*8+k));
      v.setXYZ((i*(seg+1)+j)*sides+k,cx+r*Math.cos(a),cy+r*Math.sin(a)*Math.cos(bend),z+r*Math.sin(a)*Math.sin(bend));
     }
    }
   }
   v.needsUpdate=true;g.computeVertexNormals();
  }
  particles.visible=active;
  if(!active)return;
  let n=0;
  for(let i=0;i<holes.length;i++){
   const [x,y]=holes[i],phase=(roll(i*83)+dial*(.54+roll(i)*.66))%1;
   const q=advance?phase:phase+1-fall/.208;
   if(q>=1||i%3===0)continue;
   const drop=.873-.32*full+y;
   for(let k=0;k<2;k++){
    temp.position.set(x+.164*q*Math.sin(i*8.74)+k*.013,y-.054-q*q*drop+k*.012,.106+q*.236+.12*q*Math.sin(i*.57)+.02*k);
    temp.rotation.set(2*q+i*.88,3*q+i,q*6+i*.57+k*.94);
    temp.scale.set(rad*1.23,rad*1.13,rad*(1.44+roll(i)*.78));temp.updateMatrix();
    particles.setMatrixAt(n++,temp.matrix);
   }
  }
  particles.count=n;particles.instanceMatrix.needsUpdate=true;
 };
}
