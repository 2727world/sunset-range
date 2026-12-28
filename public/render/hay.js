import * as T from 'three';
import {roll} from '../core/catalog.js';

const centres=[
 [-33,.753,-4],[-31.46,.753,-4],[-29.92,.753,-4],[-32.26,2.031,-4],[-30.74,2.031,-4],
 [-32.23,.753,-2.68],[-30.52,.753,-2.68],[-13,.753,-5],[-14.56,.753,-5]
];
// Local roll coordinates also work when several bales have been welded
// into one Blender mesh. No additional image or material download.
const stalks=new T.MeshStandardMaterial({roughness:.93});
stalks.onBeforeCompile=program=>{
 program.vertexShader='attribute vec3 spool;varying vec3 fibre;\n'+program.vertexShader.replace('#include <begin_vertex>',`
  #include <begin_vertex>
  fibre=spool;`);
 program.fragmentShader='varying vec3 fibre;\n'+program.fragmentShader.replace('#include <color_fragment>',`
  #include <color_fragment>
  float a=atan(fibre.x+.00001,fibre.y);
  float side=1.-smoothstep(.943,.996,abs(fibre.z));
  float r=length(fibre.xy);
  float bend=.019*sin(8.*a+r*18.)+.014*sin(13.*a-r*3.);
  float coil=(r+bend*.35)*8.-a*.159155;
  float packedLayer=.5+.5*cos(6.2831853*coil);
  float openEnd=mix(.66,1.,smoothstep(.02,.87,packedLayer));
  vec2 axis=mix(vec2(r+bend*.47,a*.159155),vec2(.6*fibre.z+.07*sin(a*2.),a*.159155),side);
  float strand=axis.x*173.+.43*sin(69.*axis.y+axis.x*19.);
  float speck=sin(axis.y*251.)*sin(strand*1.71)+.5*cos(strand*5.2+axis.y*26.);
  float fade=1.-smoothstep(.5,3.2,fwidth(strand));
  float bands=.923+.057*cos(31.*axis.x+a*3.)+.037*cos(70.*axis.x-a*6.);
  float fine=.51+.188*speck*fade+.31*fade*sin(strand*3.4);
  float thread=mix(openEnd,1.,side);
  float shade=mix(.724,1.,smoothstep(.005,.061,abs(abs(fibre.z)-.674)))*mix(.79,1.,smoothstep(0.,.15,r));
  diffuseColor.rgb=mix(vec3(.276,.097,.021),vec3(.96,.638,.197),fine)*thread*shade*bands;
 `);
};
let stems;
const husk=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.95});
function blades(){
 if(stems)return stems;
 const xyz=[],col=[],tri=[],normals=[];
 const paint=[0x8c4a18,0xc78a30,0xf5c165,0xffce77,0xc47821,0xe8ad4f,0xe7b553].map(x=>new T.Color(x));
 const {cos,sin}=Math;
 for(let i=0;i<2400;i++){
  // Clip straw where the two twine bands press it down.
  const a=roll(31.58*i+4)*Math.PI*2,onCap=i<1710;
  const b=(roll(i+.24)-.5)*1.895;
  if(!onCap&&Math.abs(Math.abs(b)-.674)<.043)continue;
  const tone=paint[i%paint.length];
  const start=xyz.length/3,w=.0031+.0063*roll(i*13);
  const f=onCap?Math.sqrt(roll(i*17+6))*.959:1;
  const length=.026+roll(i*101)*.088;
  const tilt=(roll(1.73*i+3)-.5)*1.35;
  for(let j=-1;j<=1;j++){
   const q=j*length,rough=.011*roll(i+5*j);
   const taper=j===0?1:j===1?.133:.72;
   const r=f+rough+.019*roll(i+6)*Math.abs(j)+(onCap?q*tilt:0);
   const angle=a+q/(f+.11);
   for(const s of [-1,1]){
    const delta=w*taper*s;
    const z=onCap?(i%2?1:-1)*(1+rough+.027*roll(i+7)*Math.abs(j)):b+delta+q*tilt;
    const radius=r+(onCap?delta:0);
    xyz.push(radius*sin(angle),radius*cos(angle),z);
    normals.push(onCap?0:sin(angle),onCap?0:cos(angle),onCap?Math.sign(z):0);
    col.push(tone.r,tone.g,tone.b);
   }
  }
  for(let k=start;k<start+4;k+=2){
   if(onCap&&i%2)tri.push(k,k+2,k+1,k+1,k+2,k+3);
   else tri.push(k,k+1,k+2,k+1,k+3,k+2);
  }
 }
 stems=new T.BufferGeometry();
 stems.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 stems.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
 stems.setAttribute('color',new T.Float32BufferAttribute(col,3));stems.setIndex(tri);
 return stems;
}
export function packedRolls(scene,ranch){
 const group=ranch.getObjectByName('Hay'),v=new T.Vector3();
 group.updateWorldMatrix(true,true);
 group.traverse(o=>{
  if(!o.isMesh||o.material.name!=='baledHay')return;
  const g=o.geometry,attr=g.getAttribute('position'),local=[];
  for(let i=0;i<attr.count;i++){
   v.fromBufferAttribute(attr,i).applyMatrix4(o.matrixWorld);
   let cx=0,cy=0,cz=0,d=Infinity;
   for(const [x,y,z] of centres){
    // An end cap can be closer to the centre of the staggered roll
    // behind it than its own. Match the spun edge and depth, not centres.
    const axis=Math.abs(z-v.z),radial=Math.hypot(x-v.x,y-v.y);
    const edge=axis>.63?.673:axis>.606?.729:Math.abs(axis-.43)<.012?.723:.746;
    const metric=Math.abs(radial-edge)+Math.max(0,axis-.642)*10;
    if(metric<d){d=metric;cx=x;cy=y;cz=z}
   }
   local.push((v.x-cx)/.746,(v.y-cy)/.746,(v.z-cz)/.641);
  }
  g.setAttribute('spool',new T.Float32BufferAttribute(local,3));o.material=stalks;
 });
 const bunches=[centres.slice(0,7),centres.slice(7)].map(points=>{
  const tuft=new T.InstancedMesh(blades(),husk,points.length);
  points.forEach((p,i)=>tuft.setMatrixAt(i,new T.Matrix4().makeScale(.746,.746,.641).setPosition(...p)));
  tuft.receiveShadow=true;scene.add(tuft);return tuft;
 });
 return (cam,low)=>{
  for(const [i,v] of bunches.entries()){
   const d=Math.hypot(cam.x+(i?13.78:31.46),cam.z+4);
   v.visible=d<(low?6.2:13);
  }
 };
}
const field=new T.CylinderGeometry(.561,.561,1.08,48);
const pos=field.attributes.position,local=[];
for(let i=0;i<pos.count;i++)local.push(pos.getX(i)/.561,-pos.getZ(i)/.561,pos.getY(i)/.54);
field.setAttribute('spool',new T.Float32BufferAttribute(local,3));
export function fieldRoll(parent){
 const roll=new T.Mesh(field,stalks);roll.castShadow=roll.receiveShadow=true;
 const tuft=new T.Mesh(blades(),husk);tuft.rotation.x=-Math.PI*.5;
 tuft.scale.set(.561,.561,.54);tuft.receiveShadow=true;
 parent.add(roll,tuft);
}
