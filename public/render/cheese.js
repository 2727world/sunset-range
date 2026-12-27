import * as T from 'three';
import {commonGLSL} from './valley.js';

const colors={american:0xffae22,cheddar:0xf68712,jack:0xffdfa0,swiss:0xffdf91,gouda:0xf1af35,mozz:0xfff0c7,blue:0xe6dfb6};
const shapes=new Map(),finishes=new Map();
const saturate=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=saturate(x);return x*x*(3-2*x)};

// The same closed slice is morphed from a stiff square through a softened
// lip to a rounded skirt. Heights and radii are relative to the actual patty.
// A half slice gets a sealed straight cut, even on an odd number of flips.
function shape(half){
 if(shapes.has(half))return shapes.get(half);
 const n=48,rows=half?n/2:n,cols=n+1,count=cols*(rows+1);
 const surfaces=[[],[],[]],uv=[],indices=[];
 for(let side=0;side<2;side++)for(let j=0;j<=rows;j++)for(let i=0;i<=n;i++){
  const a=i/n*2-1,b=half?half*j/rows:j/n*2-1;
  const radius=Math.hypot(a,b)||.00001,t=Math.atan2(b,a);
  const corner=smooth((Math.min(Math.abs(a),Math.abs(b))-.86)/.14);
  const edge=smooth((radius-.72)/.44);
  const wrinkle=.012*Math.sin(a*8+b*3)+.01*Math.sin(b*11-a*5);
  const ripple=.014*Math.sin(t*11)+.01*Math.cos(t*17)+.014*Math.sin(t*6);
  // Narrow runs of longer melt on the draped rim, not a uniform cone.
  let drip=0;
  for(const [az,s,w] of [[1.25,.59,.13],[1.87,.4,.1],[.12,.65,.14],[-1.7,.53,.19],[-2.87,.64,.14],[2.96,.44,.094]]){
   drip+=s*Math.exp(-(1-Math.cos(az-t))*2/(w*w));
  }
  const r0=radius*(.846-.022*corner);
  const r1=Math.min(1.132+.035*(radius-1),radius*(.886-.031*corner))+.43*ripple*edge;
  const r2=Math.min(1.088+.036*(radius-1),radius*(.925-.04*corner)+.229*drip*edge)+ripple*edge;
  const sag1=smooth((r0-.81)/.47)*.345;
  const bend=smooth((radius-1.016)/.405),run=smooth((r2-.963)/.114)*drip;
  const sag2=Math.min(.958,Math.max(0,bend*(.913+.06*Math.sin(7*t))+.99*run));
  const lift=.161+wrinkle;
  const radii=[r0,r1,r2];
  const heights=[lift-.039*edge,.143+wrinkle*1.6-sag1,.128+wrinkle*1.37-sag2];
  for(let m=0;m<3;m++){
   const R=radii[m]-(side&&m?(.027*edge*m):0);
   const y=heights[m]-side*(.095-.019*edge*m);
   surfaces[m].push(a*R/radius,y,b*R/radius);
  }
  uv.push(.5+a*.5,.5+b*.5);
  if(i&&j){
    const d=side*count+j*cols+i,c=d-1,B=d-cols,A=B-1;
    const reverse=(half===-1)!==!!side;
    if(reverse)indices.push(A,B,c,B,d,c);else indices.push(A,c,B,B,c,d);
  }
 }
 const wall=(a,b)=>{
  if(half===-1)[a,b]=[b,a];
  indices.push(a,b,a+count,b,b+count,a+count);
 };
 for(let i=0;i<n;i++){wall(i,i+1);wall(rows*cols+i+1,rows*cols+i)}
 for(let j=0;j<rows;j++){wall((j+1)*cols,j*cols);wall(j*cols+n,(j+1)*cols+n)}
 const g=new T.BufferGeometry();
 g.setIndex(indices);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 const pts=[],normals=[];
 for(const pos of surfaces){
  const temp=new T.BufferGeometry();
  temp.setIndex(g.index);temp.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  temp.computeVertexNormals();
  pts.push(temp.attributes.position);normals.push(temp.attributes.normal);
 }
 g.setAttribute('position',pts[0]);g.setAttribute('normal',normals[0]);
 g.morphAttributes.position=pts.slice(1);g.morphAttributes.normal=normals.slice(1);
 g.computeBoundingSphere();shapes.set(half,g);return g;
}

function finish(type){
 if(finishes.has(type))return finishes.get(type);
 const material=new T.MeshStandardMaterial({color:colors[type],roughness:.34});
 material.side=T.DoubleSide;
 material.onBeforeCompile=shader=>{
  shader.uniforms.uVariety={value:({swiss:1,jack:2,blue:3}[type]||0)};
  shader.vertexShader='varying vec2 sliceUv; varying float folded;\n'+shader.vertexShader
   .replace('#include <begin_vertex>','#include <begin_vertex>\nsliceUv=uv;')
   .replace('#include <morphtarget_vertex>','#include <morphtarget_vertex>\nfolded=smoothstep(.0,.66,.19-transformed.y);');
  shader.fragmentShader=commonGLSL+`
    varying vec2 sliceUv;
    varying float folded;
    uniform float uVariety;
  `+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float grain=noise2(sliceUv*91.);
    float cream=fb(sliceUv*6.1+11.);
    float blister=noise2(sliceUv*32.+cream*4.);
    vec3 dairy=diffuseColor.rgb*(.889+cream*.176+grain*.057);
    dairy=mix(dairy,dairy*vec3(1.,.48,.24),smoothstep(.86,.965,blister)*.71);
    if(uVariety>.5){
     float dots=noise2(sliceUv*(uVariety<1.5?8.:21.)+cream*.97);
     vec3 veins=uVariety<1.5?vec3(.62,.305,.078):uVariety<2.5?vec3(.34,.062,.019):vec3(.084,.139,.133);
     dairy=mix(dairy,veins,smoothstep(.8,.85,dots+.072*(grain-.5))*.87);
    }
    diffuseColor.rgb=dairy*(1.07-.137*folded);
  `).replace('#include <roughnessmap_fragment>',`
    float roughnessFactor=clamp(.39-.082*folded+.118*(cream-.5)-.095*smoothstep(.56,.78,blister),.18,.47);
  `);
 };
 finishes.set(type,material);return material;
}
export function cheeseSheet(parent,type,half=0){
 const obj=new T.Mesh(shape(half),finish(type));
 obj.castShadow=true;obj.receiveShadow=true;obj.name='Cheese_'+type;
 parent.add(obj);
 return obj;
}
export function soften(obj,melt,r,h){
 const flow=saturate(melt||0);
 const end=smooth((flow-.19)/.81);
 const warm=smooth(flow/.53);
 obj.morphTargetInfluences[0]=warm*(1-end);obj.morphTargetInfluences[1]=end;
 obj.scale.set(r,h,r);
}
