import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {nature,paired} from '../core/friend.js';

const {cos,sin,PI}=Math;
const straps=new Map(),lockets=new Map();
const brass=new T.MeshStandardMaterial({vertexColors:true,metalness:.63,roughness:.34});
const weave=new T.MeshStandardMaterial({vertexColors:true,roughness:.9});
const amber=0xf9bc54,leather=0x6a361e,gold=0xffdd8c;
// Assemble all fixed parts of one fitting as a single draw. Four colours,
// two choices of buckle and one shared bell cover an entire herd.
function kit(){
 const parts=[];
 function add(g,hex,x=0,y=0,z=0){
  g.translate(x,y,z);
  const c=new T.Color(hex),n=g.attributes.position.count;
  const tint=new T.BufferAttribute(new Float32Array(3*n),3);
  for(let j=0;j<n;j++)tint.setXYZ(j,c.r,c.g,c.b);
  g.setAttribute('color',tint);parts.push(g);return g;
 }
 const bead=(x,y,z,r,col,sy=1,sz=1)=>add(new T.SphereGeometry(r,10,7).scale(1,sy,sz),col,x,y,z);
 const lace=(pts,r,col,steps=12)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a))),steps,r,6,false),col);
 function done(){
  const g=mergeGeometries(parts);
  for(const geo of parts)geo.dispose();
  return g;
 }
 return {add,bead,lace,done};
}
// A flattened, slightly wider top clears the shoulder throughout a bite.
// The throat is narrower and the bell hangs to one side of the dewlap.
function band(colour,variant){
 const key=colour+'-'+variant;
 if(straps.has(key))return straps.get(key);
 const {add,bead,lace,done}=kit();
 function around(a,w,pad=0){
  const side=sin(a),h=cos(a);
  const hump=variant==='hump'?.048*Math.max(0,h)**3:0;
  return [(.307+.013*h+pad+(variant==='shag'?.031:0))*Math.sign(side)*Math.abs(side)**.82,
   1.039+(.459+pad)*Math.sign(h)*Math.abs(h)**.79+hump,.852+.031*h+w];
 }
 const vs=[],ids=[],uv=[];
 const ring=[[-.033,-.004],[-.037,.004],[-.032,.011],[.032,.011],[.037,.004],[.033,-.004]];
 for(let i=0;i<=56;i++)for(let j=0;j<ring.length;j++){
  vs.push(...around(i*PI/28,...ring[j]));uv.push(i/56,j/6);
  if(i===56)continue;
  const k=i*6+j,n=i*6+(j+1)%6;
  ids.push(k,n,k+6,k+6,n,n+6);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(vs,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(ids);g.computeVertexNormals();add(g,colour);
 for(const dir of [-1,1]){
  for(let j=0;j<86;j++){
   const a=j*PI/43;
   lace([around(a,.025*dir,.012),around(a+.037,.025*dir,.012)],.0026,0xffda8e,1);
  }
  const [x,y,z]=around(dir*1.93,0,.012);
  for(let i=0;i<3;i++){
   const [u,v,w]=around(dir*(1.42+i*.14),0,.014);
   bead(u,v,w,.0095,amber,.97);
  }
  // A tied length of waxed cord, with a pair of brass tips.
  for(const j of [-1,1]){
   lace([[x,y,z],[x+dir*.024,y+.029,z+j*.064],[x+dir*.025,y-.008,z+j*.068],[x,y,z]],
    .009,0xf9d8a4);
   const tip=[x+dir*.024,y-.094+j*.017,z+j*.037];
   lace([[x,y,z],[x+dir*.019,y-.049,z+j*.016],tip],.008,0xf9d8a4,6);
   bead(...tip,.01,amber,1.7);
  }
  bead(x+dir*.011,y,z,.027,leather,.77,.91);
 }
 const piece=done();straps.set(key,piece);return piece;
}
function locket(clover){
 if(lockets.has(clover))return lockets.get(clover);
 const {add,bead,lace,done}=kit();
 // Rolled rim, dark interior, iron tongue, folded leather hanger.
 const shape=[[.014,.009],[.039,.003],[.046,-.014],[.057,-.086],[.069,-.103],[.067,-.11],[.058,-.11],[.047,-.09],[.033,-.022],[.012,-.014]];
 add(new T.LatheGeometry(shape.reverse().map(([r,y])=>new T.Vector2(r,y)),26).scale(1.18,1,.81),0xd88d31);
 add(new T.TorusGeometry(.066,.005,7,26).rotateX(PI*.5).scale(1.18,1,.81),gold,0,-.106);
 add(new T.TorusGeometry(.018,.005,7,14),amber,0,.015);
 lace([[-.026,.085,-.038],[0,.05,-.007],[.005,.033,0],[0,.047,.009],[-.026,.085,-.018]],.011,leather);
 add(new T.CylinderGeometry(.005,.006,.107,8),0x684529,0,-.061);bead(0,-.117,0,.015,0x805326);
 for(let i=0;i<12;i++){
  const a=i*PI/6;bead(.057*sin(a),-.032,.039*cos(a),.0045,gold);
 }
 if(clover){
  for(const sign of [-1,1]){
   for(let i=0;i<4;i++){
    const y=-.066+.015*sin(i*PI/2),z=.015*cos(i*PI/2);
    bead(sign*.065,y,z,.013,gold);
    bead(sign*.071,y,z,.009,0x319672);
   }
   bead(sign*.074,-.066,0,.006,amber);
  }
 }
 const piece=done();lockets.set(clover,piece);return piece;
}
function part(parent,geo,mat){
 const mesh=new T.Mesh(geo,mat);
 mesh.castShadow=mesh.receiveShadow=true;
 mesh.userData.ornament=true;parent.add(mesh);return mesh;
}
export function cowBell(cow,c,t,speed){
 const count=paired(c),profile=nature(c);
 const tier=count>=7?3:count>=3?2:count?1:0;
 if(!tier&&!cow.tack)return;
 if(tier!==cow.tack?.tier){
  cow.tack?.root.removeFromParent();cow.tack=null;
  if(!tier)return;
  const root=new T.Group(),variant=c.breed==='brahman'?'hump':c.breed==='highland'?'shag':'short';
  cow.rig.Ox.add(root);
  const strap=part(root,band(profile.colour,variant),weave);
  const bell=tier>1?part(root,locket(tier===3),brass):null;
  cow.tack={tier,root,bell,strap,variant};
 }
 const {root,bell}=cow.tack;
 root.visible=!cow.far;
 if(!bell||!root.visible)return;
 const arc=Math.sin(5.06*t+c.id)*(.008+Math.min(1,speed)*.232);
 bell.rotation.set(.027+arc*.38,.052,arc);
}
export function fitBell(cow){
 const {strap,bell,variant}=cow.tack;
 // The crest drops as the dewlap folds. Follow the packed Ox / Neck
 // envelope after the grazing, hand-feeding or greeting pose is final.
 const down=Math.min(1,Math.max(0,cow.rig.Neck.rotation.x));
 const low=.578+.068*Math.sin(1.7*down);
 const high=variant==='hump'?1.47:1.469-.054*down;
 strap.scale.y=(high-low)/.918;
 strap.position.y=low-.58*strap.scale.y;
 strap.scale.x=1-.018*down;
 if(!bell)return;
 bell.position.set((variant==='shag'?.203:.184)*strap.scale.x,
  strap.position.y+.652*strap.scale.y-.083,.852);
}
