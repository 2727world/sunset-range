import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {cupLevel,drinks,isDrink} from '../core/sides.js';
import {clamp,roll} from '../core/catalog.js';
import {node,box,mesh,mat,rim,disc,lathe,serving,tinyTexture} from './food.js';
import {canvasMap} from './assets.js';
import {commonGLSL} from './valley.js';

// Rounded, tapered cuts with a little bend and a darker rind at the ends.
const strips=Array.from({length:7},(_,i)=>{
   const g=new RoundedBoxGeometry(.069,.067,.478,2,.012),pos=g.attributes.position;
   const colors=[];
   for(let n=0;n<pos.count;n++){
    const x=pos.getX(n),y=pos.getY(n),z=pos.getZ(n),h=z/.239;
    const taper=1-(.061+.087*roll(58*i))*h**4+.046*Math.sin(i+z*32);
    pos.setXYZ(n,x*taper+.007*Math.cos(z*13+i),y*taper+.021*h*h*Math.sin(i*21),z+.229*x*Math.sin(i+z));
    const v=1-.29*h**6-.101*Math.sin(117*x+71*y+i+z*44);
    colors.push(v,v**1.7,v**2.35);
   }
   g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
   g.computeVertexNormals();return g;
});
export const potato=i=>strips[i%7];
export function chipMaterial(){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.36,bumpMap:tinyTexture('iron'),bumpScale:.0025});
  m.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 chip;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nchip=position;');
    shader.fragmentShader='varying vec3 chip;\n'+commonGLSL+shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec2 uvChip=chip.zx+chip.y*vec2(1.1,-1.7);
     float grit=noise2(uvChip*492.);
     float caramel=noise2(uvChip*92.)*.45+grit*.55;
     diffuseColor.rgb*=mix(vec3(.49,.25,.051),vec3(1.096,1.06,.96),smoothstep(.11,.53,caramel));
    `);
  };
  return m;
}
const printed=new Map(),pieces=new Map(),tau=Math.PI*2;
function cache(key,build){
 if(!pieces.has(key))pieces.set(key,build());
 return pieces.get(key);
}
function label(kind){
 if(printed.has(kind))return printed.get(kind);
 const fry=kind==='fries';
 const stamp=canvasMap(512,320,(c,w,h)=>{
  c.fillStyle=fry?'#b81f18':'#'+drinks[kind].mark.toString(16).padStart(6,'0');
  c.fillRect(0,0,w,h);
  c.fillStyle='#ffedc4';
  for(const y of [12,26,283,297])c.fillRect(0,y,w,5);
  c.textAlign='center';c.textBaseline='middle';
  c.font='bold 68px Georgia, serif';c.fillText('SUNSET',256,fry?172:128,443);
  c.font='bold 40px sans-serif';c.fillText(fry?'★   FRIES   ★':drinks[kind].logo,256,fry?241:214,404);
  if(!fry)for(let i=0;i<5;i++){c.fillRect(26+i*12,204,6,28);c.fillRect(478-i*12,204,6,28)}
 });
 const ink=new T.MeshStandardMaterial({map:stamp,roughness:.56,side:T.DoubleSide});
 printed.set(kind,ink);return ink;
}
function sleeve(){
 return cache('carton',()=>{
  const pkg=node(),paper=mat(0xffe3ac,.74);
  for(const sign of [-1,1]){
   const face=new T.PlaneGeometry(1,1,24,9);
   const pt=face.attributes.position;
   for(let i=0;i<pt.count;i++){
    const x=pt.getX(i)*2,t=pt.getY(i)+.5,lip=sign===1?.237+.082*x*x:.359-.028*x*x;
    pt.setXYZ(i,x*(.167+.046*t),.008+t*lip,sign*(.068+.036*t+.032*t*(1-x*x)));
   }
   face.computeVertexNormals();mesh(pkg,face,label('fries'));
   const wall=new T.PlaneGeometry(1,1,9,8),p=wall.attributes.position;
   for(let i=0;i<p.count;i++){
    const h=p.getY(i)+.5,x=2*p.getX(i);
    p.setXYZ(i,sign*(.167+.046*h-.019*(1-x*x)),.008+h*(.325-.006*x),x*(.068+.036*h));
   }
   wall.computeVertexNormals();
   const card=paper.clone();card.side=T.DoubleSide;mesh(pkg,wall,card);
  }
  box(pkg,0,.009,0,.322,.014,.136,paper,.004);
  return pkg;
 }).clone();
}
function bag(item){
 const g=sleeve(),thin=item.cut==='thin',wide=item.cut==='wedge';
 const rows=thin?5:wide?3:4,cols=thin?9:wide?5:7;
 const salt=item.salt||0;
 for(let z=0;z<rows;z++)for(let x=0;x<cols;x++){
  const j=x+z*cols,f=x/(cols-1)-.5,l=z/(rows-1)-.5;
  const level=Math.round(clamp((item.crust+(roll(j*37+2)-.5)*.19)*14,0,30));
  const m=cache('chip'+level,()=>{
   const m=chipMaterial(),n=level/14;
   m.color.set(0xf6d881).lerp(new T.Color(0xf29a1d),Math.min(1,n)).lerp(new T.Color(0x4b1c08),clamp(n-1,0,1));
   m.roughness=.51;return m;
  });
  const fry=mesh(g,potato(j),m);
  fry.scale.set(thin?.464:wide?.9:.631,thin?.456:wide?.79:.589,.68+.351*roll(j*814+12)-l*.148);
  fry.position.set(.301*f+.009*Math.sin(j*33),.276+roll(41*j)*.061-.053*l,l*.154);
  const axis=new T.Vector3(f*.55+.162*Math.sin(j*3),1,l*.46+.113*Math.sin(j*8)).normalize();
  fry.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),axis);fry.rotateZ(j*1.36);
  if(salt&&j%3===0){
   const y=-.033,crystal=box(fry,0,y,.144,.01,.009,.01,0xfff3df);
   crystal.rotation.y=j*.93;
  }
 }
 return g;
}
function packedDrink(item){
 const kind=item.type,d=drinks[kind];
 const key=kind+'-'+(item.size==='large');
 const g=cache(key,()=>{
  const root=node(),seal=mat(0xfff4da,.26);
  const side=new T.MeshPhysicalMaterial({transparent:true,opacity:.13,depthWrite:false,color:0xe4ffff,roughness:.21,clearcoat:.88,side:T.DoubleSide});
  const shell=lathe(root,[[0,.123],[.024,.145],[.52,.183],[.55,.187]],side);
  shell.renderOrder=6;shell.castShadow=false;
  for(const y of [.018,.508,.526])rim(root,0,y,0,.144+y*.077,.005,seal);
  const wrap=new T.CylinderGeometry(.174,.157,.204,32,1,true,-.992,1.984);
  mesh(root,wrap,label(kind),0,.265,0);
  for(const y of [.161,.366])rim(root,0,y,0,.144+.082*y,.005,mat(d.mark));
  for(const [radius,y,h] of [[.196,.549,.022],[.183,.565,.022],[.145,.579,.011]]){
   disc(root,0,y,0,radius,h,seal);rim(root,0,y+h*.5,0,radius,.006,seal);
  }
  rim(root,0,.588,0,.119,.004,0xd4c6ab);
  const straw=node(root,0,.587,0);straw.rotation.z=-.196;
  disc(straw,0,.112,0,.014,.25,seal,18);
  for(let j=0;j<7;j++)disc(straw,0,.017+j*.032,0,.0146,.011,mat(d.mark),18);
  disc(straw,0,.238,0,.009,.002,mat(0x251914),18);
  return root;
 }).clone();
 const level=item.liquid==null?.9:clamp(cupLevel(item),0,1),h=.501*level;
 const liquid=cache('pour-'+Math.round(level*25),()=>new T.CylinderGeometry(.145+level*.036,.141,1,48));
 mesh(g,liquid,mat(d.tint,.32),0,.021+h*.5,0).scale.y=h;
 const foam=Math.min(.051,(item.foam||.018)*.51);
 disc(g,0,.02+h+.5*foam,0,.145+.033*level,foam,mat(d.foam,.87));
 const ice=cache('ice',()=>new T.MeshPhysicalMaterial({color:0xd2f5ff,opacity:.63,transparent:true,clearcoat:.93,roughness:.22,depthWrite:false}));
 for(let j=0;j<(item.ice||0)*3;j++){
  const a=j*2.43,q=box(g,.106*Math.cos(a),Math.min(.488,h+.021-.061*Math.floor(j/3)),.106*Math.sin(a),.093,.079,.089,ice,.013);
  q.rotation.set(j*.27,a,.46*j);q.renderOrder=5;
 }
 const dew=cache('dew',()=>new T.MeshPhysicalMaterial({color:0xddf7ff,opacity:.41,transparent:true,clearcoat:.9,roughness:.11,depthWrite:false}));
 const mist=new T.InstancedMesh(cache('drop',()=>new T.SphereGeometry(1,7,4)),dew,52),q=new T.Object3D();
 for(let j=0;j<52;j++){
  const y=roll(j*134+3)*.41+.066,a=roll(49*j+1)*tau,r=.151+.073*y;
  q.position.set(r*Math.cos(a),y,r*Math.sin(a));q.scale.set(.0046,.006,.0046).multiplyScalar(.51+roll(j+877));q.updateMatrix();mist.setMatrixAt(j,q.matrix);
 }
 mist.renderOrder=8;g.add(mist);
 const wrap=node();wrap.add(g);g.scale.y=item.size==='large'?1.18:1;
 return wrap;
}
export function plateSide(item){
 if(isDrink(item.type))return packedDrink(item);
 if(item.type==='fries')return bag(item);
 return serving(item.type,item.crust);
}
