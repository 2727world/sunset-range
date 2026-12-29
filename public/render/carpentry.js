import * as T from 'three';
import {shopGlass} from './shopglass.js';
import {canvasMap} from './assets.js';

const yAxis=new T.Vector3(0,1,0);
const shapes={
 block:()=>new T.BoxGeometry(),
 post:()=>new T.CylinderGeometry(.5,.5,1,12),
 taper:()=>new T.CylinderGeometry(.36,.5,1,12),
 round:()=>new T.IcosahedronGeometry(.5,1),
 ring:()=>new T.TorusGeometry(.408,.092,7,22),
 lit:()=>new T.BoxGeometry(),
 pane:()=>new T.BoxGeometry()
};
// Weathering follows the wall normal. The long fibres run along the board,
// never the screen. Glazing and lit signage use their own surface response.
function limewash(){
 const m=new T.MeshStandardMaterial({roughness:.84});
 m.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 vPlank;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 p=position;
   #ifdef USE_INSTANCING
     p*=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
     p+=instanceMatrix[3].xyz;
   #endif
   vPlank=p;`);
  s.fragmentShader='varying vec3 vPlank;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float run=vPlank.x*1.7+vPlank.z*1.123;
   float grain=sin(vPlank.y*121.+run+2.*sin(4.*run+vPlank.y*57.));
   float mottling=sin(6.4*run+3.*vPlank.y)*sin(vPlank.y*12.+run*3.);
   float fleck=fract(sin(dot(floor(vPlank*142.),vec3(13.12,31.83,72.054)))*1738.94);
   float closeBy=1.-smoothstep(7.,21.,length(vViewPosition));
   diffuseColor.rgb*=.97+.046*mottling+closeBy*(.031*grain+.119*(fleck-.46));`);
 };
 return m;
}
export function carpentry(parent){
 const batches={},pose=new T.Object3D(),tint=new T.Color(),along=new T.Vector3();
 function stamp(shape,color){
  pose.updateMatrix();
  (batches[shape]??=[]).push([pose.matrix.clone(),tint.set(color).clone()]);
 }
 function piece(shape){
  return (x,y,z,w,h,d,color,rx=0,ry=0,rz=0)=>{
   pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.rotation.set(rx,ry,rz,'YXZ');stamp(shape,color);
  };
 }
 function span(a,b,r,color,strut=false){
  const [x,y,z]=a,[u,v,w]=b;
  along.set(u-x,v-y,w-z);
  pose.position.set((x+u)*.5,(y+v)*.5,(z+w)*.5);
  pose.scale.set(r,along.length(),r);
  pose.quaternion.setFromUnitVectors(yAxis,along.normalize());
  stamp(strut?'block':'post',color);
 }
 // One strip of type for the district. UVs select the right sign and
 // independent ink, paper and border colours distinguish each address.
 const labels=[];
 function lettering(x,y,z,w,h,text,bg,ink='#ffefcd',angle=Math.PI,serif=false){
  labels.push({x,y,z,w,h,text,bg,ink,angle,serif});
 }
 function signs(){
  if(!labels.length)return;
  const height=128*labels.length,width=768;
  const map=canvasMap(width,height,c=>{
   c.textAlign='center';c.textBaseline='middle';
   labels.forEach(({text,bg,ink,serif},i)=>{
    const y=i*128;
    c.fillStyle='#'+new T.Color(bg).getHexString();c.fillRect(0,y,width,128);
    c.strokeStyle=ink;c.lineWidth=3;c.strokeRect(7,y+7,width-14,114);
    c.fillStyle=ink;c.font=serif?'bold 89px Georgia, serif':'bold 90px "Arial Black", Arial, sans-serif';
    c.fillText(text,width/2,y+68,width-51);
   });
  });
  const p=[],uv=[],idx=[];
  labels.forEach(({x,y,z,w,h,angle},i)=>{
   const a=Math.cos(angle)*w*.5,b=-Math.sin(angle)*w*.5;
   const v=1-(i+.019)/labels.length,q=1-(i+.981)/labels.length;
   p.push(x-a,y-h*.5,z-b,x+a,y-h*.5,z+b,x+a,y+h*.5,z+b,x-a,y+h*.5,z-b);
   uv.push(.002,q,.998,q,.998,v,.002,v);
   const j=i*4;idx.push(j,j+1,j+2,j,j+2,j+3);
  });
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  const m=new T.MeshStandardMaterial({map,roughness:.86,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.26});
  const sign=new T.Mesh(g,m);sign.receiveShadow=true;parent.add(sign);
  return m;
 }
 const finish=()=>{
  const timber=limewash(),parts={},letters=signs();
  for(const [shape,batch] of Object.entries(batches)){
   const mat=shape==='lit'?new T.MeshBasicMaterial({color:0xffffff}):
    shape==='pane'?shopGlass():timber;
   const m=new T.InstancedMesh(shapes[shape](),mat,batch.length);
   for(let i=0;i<batch.length;i++){m.setMatrixAt(i,batch[i][0]);m.setColorAt(i,batch[i][1])}
   m.castShadow=m.receiveShadow=shape!=='lit';parent.add(m);parts[shape]=m;
  }
  return {parts,letters,light(night){
   if(letters)letters.emissiveIntensity=.21+night*.51;
   if(parts.lit)parts.lit.material.color.setScalar(.68+night*1.67);
   if(parts.pane)parts.pane.material.userData.twilight.value=night;
  }};
 };
 return {...Object.fromEntries(Object.keys(shapes).map(k=>[k,piece(k)])),span,lettering,finish};
}
