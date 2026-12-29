import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {tex} from './assets.js';
import {commonGLSL} from './valley.js';
import {landSurface} from './uplands.js';
import {features} from '../core/terrain.js';
import {creek,heightAt} from '../core/range.js';
import {roll} from '../core/catalog.js';

function bark(pine){
 const trunk=new T.CylinderGeometry(.072,.244,pine?7.86:6.8,9,3).translate(0,pine?3.64:3.06,0);
 const parts=[trunk];
 for(let i=0;i<(pine?15:8);i++){
  const u=i*2.399,v=2.01+i*(pine?.332:.467),a=Math.cos(u),b=Math.sin(u);
  const d=pine?1.71-i*.079:.8+roll(i*18)*.7;
  const tip=new T.Vector3(a*d,pine?.37:.97+roll(i*65)*.61,b*d);
  const branch=new T.CylinderGeometry(.031,.104,tip.length(),5,1);
  branch.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),tip.clone().normalize()));
  branch.translate(.5*tip.x,v+.5*tip.y,.5*tip.z);parts.push(branch);
 }
 return mergeGeometries(parts);
}
// Branch sprays use the four cutouts already shipped with the valley.
// Fan each cluster around a true wooden trunk at a different tilt. Birds,
// shadows and a walking camera see volume from above and underneath.
function canopy(pine){
 const p=[],uv=[],c=[],idx=[],col=new T.Color();
 const count=pine?50:63;
 for(let i=0;i<count;i++){
  const h=i/(count-1),angle=i*2.399+.62*roll(176*i),sn=Math.sin(angle),cs=Math.cos(angle);
  const y=(pine?1.9:2.6)+h*(pine?5.49:4.783)+roll(i*171)*.71;
  const reach=(pine?.46+2.06*(1.-h):.87+1.43*Math.sin(2.731*h))*(.73+.5*roll(i*51));
  const k=p.length/3;
  col.set(pine?0xe8fadd:0xfdeb75).multiplyScalar(.84+.42*h+.41*roll(i*31));
  const u=(i%4)/4,bend=.67*roll(i*410+19)-.06;
  const width=(pine?.38:.57)*reach;
  // A single bough sweeps away from the bark. Fan its top into the wind.
  for(const t of [0,.53,1]){
   for(const d of [-1,1]){
    const a=.02+reach*t;
    const b=width*d;
    p.push(a*sn+b*cs,y+t*(pine?.69:1.38)+Math.sin(t*Math.PI)*.34+b*bend,a*cs-b*sn);
    uv.push(u+.125+d*.123,.19+.81*t);
    const m=.36+t*.86;
    c.push(col.r*m,col.g*m,col.b*m);
   }
  }
  idx.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4,k+3,k+5,k+4);
 }
 const g=new T.BufferGeometry();g.setIndex(idx);
 for(const [attr,data,stride] of [['position',p,3],['color',c,3],['uv',uv,2]])g.setAttribute(attr,new T.Float32BufferAttribute(data,stride));
 g.computeVertexNormals();return g;
}
function screens(scene){
 const verts=[],colors=[],uv=[],ids=[];
 for(let j=0;j<1850;j++){
  const w=roll(j*73),n=roll(7+j*21);
  const x=j%4===0?-390-37*w:j%4===1?creek(21-380*n)+11+w*45:-410+n*503;
  const z=j%4<2?21-380*n:j%4===2?-362-w*28:25+w*63;
  if(z>0&&Math.abs(x)<36&&z<54||Math.abs(x-55)<17&&Math.abs(z+52)<18||x>21&&x<34)continue;
  const a=landSurface(x,z)-.25,h=3.8+11.71*roll(j*111),b=h*.28;
  for(let k=0;k<2;k++){
   const i=verts.length/3,phi=j*.731+Math.PI*.5*k,d=b*Math.sin(phi),e=b*Math.cos(phi);
   verts.push(x-d,a,z-e,x+d,a,z+e,x+d,a+h,z+e,x-d,a+h,z-e);
   const u=(j%4)*.25;
   uv.push(u+.003,.01,u+.247,.01,u+.247,.99,u+.003,.99);
   const tint=new T.Color(0xf6ffce).multiplyScalar(.86+.83*roll(j*7));
   for(const light of [.56,.56,1.25,1.25])colors.push(light*tint.r,light*tint.g,light*tint.b);
   ids.push(i,i+1,i+2,i,i+2,i+3);
  }
 }
 const g=new T.BufferGeometry();g.setIndex(ids);
 for(const [name,list,stride] of [['position',verts,3],['color',colors,3],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(list,stride));
 g.computeVertexNormals();
 const trees=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,map:tex('firs'),alphaTest:.392,side:T.DoubleSide}));
 scene.add(trees);
}
export function woodland(scene,U,include){
 screens(scene);
 const dummy=new T.Object3D(),variants=new Map();
 const oak=new T.MeshStandardMaterial({map:tex('weathered_brown_planks'),color:0xb19b82,roughness:.92});
 const rock=new T.MeshStandardMaterial({map:tex('rock_wall_02'),roughness:.91});
 const leaves=new T.MeshLambertMaterial({vertexColors:true,map:tex('firs'),alphaTest:.415,side:T.DoubleSide});
 leaves.onBeforeCompile=shader=>{
  shader.uniforms.uClock=U.uClock;shader.uniforms.uWeather=U.uWeather;
  shader.vertexShader='uniform float uClock,uWeather;varying vec3 bush;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   bush=(instanceMatrix*vec4(position,1.)).xyz;
   float sway=sin(bush.z*.53+bush.x*.86+uClock*2.)*sin(uClock*.53+position.y);
   float scatter=sin(dot(bush.xz,vec2(67.8,113.4)));
   transformed.xz+=.167*vec2(cos(bush.x*.94+position.y),sin(bush.z*1.23+position.y));
   transformed.y+=.139*scatter;
   transformed.x+=sway*(.06+.09*uWeather);
  `);
  shader.fragmentShader=commonGLSL+'varying vec3 bush;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 p=bush.xz+bush.y*vec2(.64,-.85);
   float large=noise2(p*3.);
   float small=noise2(p*19.+large*1.73);
   diffuseColor.rgb*=1.04+.98*large+.76*small;
  `);
 };
 for(const type of ['pine','poplar','stone']){
  const pine=type==='pine',stone=type==='stone';
  const shapes=stone?[[new T.DodecahedronGeometry(1,1),rock]]:[[bark(pine),oak],[canopy(pine),leaves]];
  const groups=new Map();
  for(const o of features)if(o.type===type){
   const key=Math.floor(o.x/142)*16+Math.floor(o.z/142);
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(o);
  }
  for(const set of groups.values()){
   const meshes=shapes.map(([g,m])=>new T.InstancedMesh(g,m,set.length));
   for(const [i,o] of set.entries()){
    const {x,z,r,seed}=o;
    dummy.position.set(x,heightAt(x,z)+(stone?-.16:-.021),z);
    dummy.rotation.set(stone?.3*roll(seed*9):0,seed*7.829,stone?-.23*roll(seed+7):0);
    if(stone)dummy.scale.set(r*1.026,r*(.71+.59*roll(seed*377)),r*.96);
    else dummy.scale.set(.87+.32*roll(seed*39),.61+.84*roll(seed*24),.83+.38*roll(seed*33));
    dummy.updateMatrix();
    for(const m of meshes){
     m.setMatrixAt(i,dummy.matrix);
     const color=stone?(x<-270&&z>-212?0xdf7d53:0xc6b7a4):0xffefca;
     m.setColorAt(i,new T.Color(color).multiplyScalar(.85+roll(seed)*.45));
    }
   }
   for(const m of meshes){
    m.receiveShadow=m.castShadow=true;include(m);scene.add(m);m.computeBoundingSphere();
    variants.set(m,m.boundingSphere);
   }
  }
 }
 return (x,z,overview)=>{
  for(const [m,b] of variants){
   const gap=Math.hypot(x-b.center.x,z-b.center.z)-b.radius;
   m.visible=gap<(overview?203:267);m.castShadow=gap<50;
  }
 };
}
