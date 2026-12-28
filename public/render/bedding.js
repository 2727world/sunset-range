import * as T from 'three';
import {node,mesh,cable,oval} from './food.js';
import {batchStatic,blob} from './assets.js';
import {roll} from '../core/catalog.js';

const {PI,cos,sin,sqrt,pow,max,abs}=Math;
const chaff=[0xc58e3e,0xe2a74b,0xf6cb72,0xb37730,0xffda85,0xd2953c].map(n=>new T.Color(n));
const damp=[0x76431e,0x92602b,0x513321,0xbc8a41,0x9c6628,0x69471e].map(n=>new T.Color(n));
const stems=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.92});
const mulch=new T.MeshStandardMaterial({vertexColors:true,roughness:.72});
const core=new T.MeshStandardMaterial({vertexColors:true,roughness:.95});

// A strip is a kinked stalk, broad at the joint and thin at the cut. Use
// a single indexed geometry per movable layer, even for hundreds of stalks.
function surface(parent,material){
 const v=[],c=[],f=[];
 return {
  vertex(x,y,z,color,scale){
   v.push(x,y,z);c.push(color.r*scale,color.g*scale,color.b*scale);return v.length/3-1;
  },
  quad(a,b,d,e){f.push(a,b,d,b,e,d)},
  close(){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(v,3));
   g.setAttribute('color',new T.Float32BufferAttribute(c,3));
   g.setIndex(f);g.computeVertexNormals();
   return mesh(parent,g,material);
  }
 };
}
function stalk(g,x,y,z,a,l,w,rise,arch,colour){
 const u=cos(a),v=sin(a);
 let first;
 for(let i=-1;i<=1;i++){
  const k=i*.5*l,h=i?i*rise:y+arch;
  const dx=x+u*k,dz=z+v*k,level=i?max(.004,y+h):h;
  const r=w*(i>0?.36:i<0?.79:1);
  const id=g.vertex(dx-v*r,level-r*.22,dz+u*r,colour,.71);
  g.vertex(dx+v*r,level+r*.22,dz-u*r,colour,1.16);
  if(i===-1)first=id;
  else g.quad(first,first+1,id,id+1);
  first=id;
 }
}
// Irregular ridges of wet litter settle low. A dry bed has a light,
// springy crown with loose stems extending well past the darker heart.
export function mound(parent,w,d,h,seed,old=true,count=368,boxed=false){
 const base=surface(parent,old?mulch:core),layer=surface(parent,stems);
 const palette=old?damp:chaff;
 const dark=new T.Color(old?0x392216:0x80501e),light=new T.Color(old?0x774325:0xd69a3e);
 const height=(a,r)=>{
  const x=sin(a)*r,z=cos(a)*r;
  const wave=.46*sin(x*12+seed+cos(z*8))+.35*cos(z*11-x*7)+.19*cos(z*21+x*16);
  return .003+h*pow(max(0,1-r*r),boxed?.37:.84)*(.81+wave*(old?.33:.17));
 };
 const edge=a=>boxed?1/pow(sin(a)**6+cos(a)**6,1/6):
  1+.078*cos(5*a+seed)+.049*sin(9*a-seed)+.033*cos(17*a+seed);
 const segments=54;
 for(let row=0;row<=13;row++)for(let i=0;i<segments;i++){
  const j=seed+row*83+i*2.31;
  const a=i*2*PI/segments,r=row===0||row===13?row/13:(row+.68*(roll(j+7)-.5))/13;
  const dist=r*edge(a),y=height(a,r)*(1+(roll(j)-.5)*.24);
  const v=base.vertex(w*sin(a)*dist,y,d*cos(a)*dist,dark.clone().lerp(light,roll(j+296)),1-.32*r);
  const b=i===segments-1?v+1-segments:v+1;
  if(row)base.quad(v-segments,v,b-segments,b);
 }
 base.close();
 for(let i=0;i<count;i++){
  const j=seed*71.54+i*13.27;
  const r=sqrt(roll(j))*(boxed?.975:1.126),a=roll(j+14)*PI*2,dist=r*edge(a);
  const size=max(.38,Math.min(1,w*2));
  const x=w*sin(a)*dist,z=d*cos(a)*dist;
  const y=height(a,r)+(.004+roll(j+7)*.016)*size;
  const angle=roll(j+6)*PI*.91+cos(x*16+z+seed);
  const length=size*(.094+roll(j+11)*.248)*(old?.81:1);
  const spread=(.028+roll(j+5)*.023)*size;
  stalk(layer,x,y,z,angle,length,.0042+.0073*roll(j+1),spread*(roll(j+2)-.5),
    (.005+roll(j+91)*.018)*size,palette[Math.floor(roll(j+44)*palette.length)]);
 }
 layer.close().castShadow=false;
}
// A tied armful lifted from the visible front of the stack. The bands
// constrict the stems and have real knots and short loose ends.
export function armful(parent){
 const root=node(parent),g=surface(root,stems);
 for(let i=0;i<486;i++){
  const j=i*72.53,ang=roll(j+4)*2*PI;
  const radius=pow(roll(j+13),.36);
  const y=.146*radius*cos(ang),z=.174*radius*sin(ang);
  const half=.287+roll(j+1)*.091,thick=.0046+roll(j+29)*.008;
  const c=chaff[i%6];
  for(let k=-2;k<=2;k++){
   const x=k===0?0:Math.sign(k)*(abs(k)===1?.192:half);
   const scale=k===0?1.075:abs(k)===1?.932:1.05+roll(j+11)*.17;
   const dy=.162+y*scale-.011*x,dk=z*scale+(.5-roll(j+5))*.014;
   const a=ang+roll(j+8)*3;
   const id=g.vertex(x,dy+sin(a)*thick,dk+cos(a)*thick,c,.69+.13*cos(ang));
   g.vertex(x,dy-sin(a)*thick,dk-cos(a)*thick,c,1.12+.14*cos(ang));
   if(k>-2)g.quad(id-2,id-1,id,id+1);
  }
 }
 g.close().castShadow=false;
 oval(root,0,.162,0,.359,.133,.158,0x9b6522,14);
 for(const d of [-1,1]){
  const x=.192*d,rope=0x835932;
  const line=Array.from({length:27},(_,i)=>{
   const a=i*PI/13;
   return [x+.004*cos(2*a),.162+.147*cos(a),.177*sin(a)];
  });
  cable(root,line,.009,rope,40,6);
  oval(root,x,.308,0,.019,.016,.023,rope,8);
  cable(root,[[x,.31,0],[x-.041*d,.343,.02],[x-.063*d,.334,.068]],.005,rope,10,5);
  cable(root,[[x,.313,.006],[x+.053*d,.339,.024],[x+.083*d,.322,.01]],.005,rope,10,5);
 }
 return batchStatic(root,{all:true});
}
export function beddingModel(scene,i,light=false){
 const root=node(scene),dirty=node(root),fresh=node(root);
 const soil=blob(root,0,.013,0,1.86,1.64,.59);
 mound(dirty,.591,.473,.215,i+51,true,light?71:411);
 mound(fresh,.586,.488,.137,i+17,false,light?139:764);
 return {root,dirty,fresh,soil};
}
