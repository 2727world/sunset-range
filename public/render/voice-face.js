import * as T from 'three';

// Coordinates in the Face joint follow tools/blender/rancher.py. Only the
// lip region is needed. Keeping its curvature avoids a flat sticker in
// the side view and keeps the corners attached while the mouth opens.
const bell=(x,c,w)=>Math.exp(-(((x-c)/w)**2));
function lipSurface(x,y){
 const w=.074+(y-.032)*.423;
 const depth=.0867+(y-.032)*.346;
 const cheek=.0078*bell(Math.abs(x),.055,.031)*bell(y,.087,.023);
 return .104-depth*(1-Math.pow(1-Math.pow(Math.abs(x)/w,2.27),1/2.27))+
  cheek+.006*bell(x,0,.033)*bell(y,.046,.011)+.006*bell(x,0,.033)*bell(y,.013,.013);
}

const steps=20,lanes=8;
const cavity=new T.Color(0x3b1919),deep=new T.Color(0x210e10);
const enamel=new T.Color(0xf5dec0),tongue=new T.Color(0x85403a);
function create(rig){
 const geometry=new T.BufferGeometry(),size=(steps+1)*lanes;
 const pos=new T.BufferAttribute(new Float32Array(size*3),3).setUsage(T.DynamicDrawUsage);
 const colors=new T.BufferAttribute(new Float32Array(size*3),3);
 const lip=rig.Smile.children.find(v=>v.material?.name==='lip')?.material.color||new T.Color(0x914a40);
 const light=lip.clone().multiplyScalar(1.16);
 const palette=[light,lip,tongue,cavity,deep,enamel,enamel,lip];
 const faces=[];
 for(let i=0;i<=steps;i++){
  for(let j=0;j<lanes;j++){
   const ix=i*lanes+j,c=palette[j];
   colors.setXYZ(ix,c.r,c.g,c.b);
   if(i===steps||j===lanes-1)continue;
   faces.push(ix,ix+lanes,ix+1,ix+1,ix+lanes,ix+lanes+1);
  }
 }
 geometry.setIndex(faces);geometry.setAttribute('position',pos);geometry.setAttribute('color',colors);
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.71});
 const mouth=new T.Mesh(geometry,material);
 mouth.frustumCulled=false;
 rig.Face.add(mouth);
 return {mouth,shape(amp,spread,happy){
  const width=.032*(1-amp*(.23-.26*spread));
  const gap=amp*(.0152-.0051*spread);
  for(let i=0;i<=steps;i++){
   const a=i*2/steps-1,z=1-a*a,v=Math.pow(z,.83),x=a*width;
   const y=.047+.00107*bell(x,0,.006)+(happy?.0058:-.0029)*a*a;
   const upper=y+.19*gap*v,lower=y-.81*gap*v;
   const thickness=.0015+.0024*v,tooth=gap*v*(.103+.159*spread)*v;
   const column=[lower-thickness,lower,lower+.0005*v,lower+.199*gap*v,upper-tooth-.00038*v,upper-tooth,upper,upper+thickness*.776];
   for(let j=0;j<lanes;j++){
    const yy=column[j];
    const forward=.0019+.0015*v+.0024*amp*(1-spread)*v;
    pos.setXYZ(i*lanes+j,x,yy,lipSurface(x,yy)+forward+(j===0||j===7?-.00054:.00018));
   }
  }
  pos.needsUpdate=true;geometry.computeVertexNormals();
 }};
}
export function faceMotion(rig){
 let detail=null;
 return {
  move(amp,spread){
   if(amp<.07){if(detail)detail.mouth.visible=false;return}
   if(!detail)detail=create(rig);
   detail.mouth.visible=true;
   detail.shape(amp,spread,rig.Smile.visible);
   rig.Smile.visible=rig.Frown.visible=false;
   rig.BrowL.position.y+=.00185*amp;
   rig.BrowR.position.y+=.0026*amp*spread;
  },
  reset(){if(detail)detail.mouth.visible=false},
  dispose(){
   if(!detail)return;
   detail.mouth.removeFromParent();
   detail.mouth.geometry.dispose();detail.mouth.material.dispose();detail=null;
  }
 };
}
