// Miniatures in metres. Local +Z faces the guest looking at the mantel.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {canvasMap} from './assets.js';
import {box,oval,disc,rim,mesh,node,cable,mat,lathe} from './food.js';
const iron=mat(0x3d4041,.39,.6),gold=mat(0xe3a14c,.255,.59),steel=mat(0xd5d9cf,.236,.71);
const red=0xba3022,teal=0x184b45,ink=0x1d2224,cream=0xffedc7,hazel=0xa45a30;
const glint=mat(0x254956,.127,.43),paper=0xf2d698;
const {sin,cos,PI}=Math;
const rod=(g,a,b,r,m,n=10)=>{
 const v=new T.Vector3(...a),d=new T.Vector3(...b).sub(v),c=v.addScaledVector(d,.5);
 const o=disc(g,c.x,c.y,c.z,r,d.length(),m,n);
 o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o;
};
const coin=(g,x,y,z,r,h,m,n=28)=>{
 const o=disc(g,x,y,z,r,h,m,n);o.rotation.x=PI/2;return o;
};
const loop=(g,x,y,z,r,t,m,n=30)=>{
 const o=rim(g,x,y,z,r,t,m,n);o.rotation.x=0;return o;
};
export function enamelText(g,x,y,z,w,h,words,bg='#223b37',color='#ffdfa0',family='Georgia',size=512){
 const map=canvasMap(size,Math.ceil(size*h/w),(c,W,H)=>{
  c.fillStyle=bg;c.fillRect(0,0,W,H);
  c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';
  c.font='bold '+Math.round(H*.832)+'px '+family;
  c.fillText(words,W*.5,H*.541,W*.922);
 });
 return mesh(g,new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map,roughness:.48,metalness:.08}),x,y,z);
}
// Combine the solid colours in each piece. Labels keep their typeset
// texture. A fully stocked shelf has just two solid draw calls per gift.
const finishes=[new T.MeshStandardMaterial({vertexColors:true,roughness:.56}),
 new T.MeshStandardMaterial({vertexColors:true,roughness:.292,metalness:.59})];
export function bake(g){
 g.updateWorldMatrix(true,true);
 const inv=g.matrixWorld.clone().invert(),bins=[[],[]],old=[];
 g.traverse(o=>{
  if(!o.isMesh||o.material.map||o.material.vertexColors)return;
  const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
  geo.deleteAttribute('uv');geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));
  const a=geo.attributes.position;
  const c=new Float32Array(3*a.count);
  for(let i=0;i<a.count;i++)o.material.color.toArray(c,3*i);
  geo.setAttribute('color',new T.BufferAttribute(c,3));
  bins[Number(o.material.metalness>.32)].push(geo);old.push(o);
 });
 for(const o of old)o.removeFromParent();
 bins.forEach((b,i)=>{
  if(!b.length)return;
  const geometry=mergeGeometries(b);
  mesh(g,geometry,finishes[i]);
  for(const geo of b)geo.dispose();
 });
 return g;
}
function plaque(g){
 box(g,0,.019,0,.19,.035,.085,0x5b3020,.008);
 box(g,0,.021,0,.191,.006,.086,gold,.002);
 rod(g,[0,.029,0],[0,.153,0],.013,steel);
 function shield(scale,z,m){
  const shape=new T.Shape();
  shape.moveTo(0,-.107);shape.bezierCurveTo(.088,-.081,.122,-.066,.087,.033);
  shape.lineTo(.108,.069);shape.lineTo(.067,.103);
  shape.quadraticCurveTo(.031,.087,0,.102);
  shape.quadraticCurveTo(-.031,.087,-.067,.103);
  shape.lineTo(-.108,.069);shape.lineTo(-.087,.033);
  shape.bezierCurveTo(-.122,-.066,-.088,-.081,0,-.107);
  const o=mesh(g,new T.ExtrudeGeometry(shape,{depth:.006,bevelSize:.002,bevelThickness:.002,bevelSegments:2,curveSegments:10}),m,0,.154,z);
  o.scale.set(scale,scale,1);
 }
 shield(1,.008,steel);shield(.942,.017,ink);shield(.866,.026,cream);
 box(g,0,.201,.036,.136,.038,.004,red,.002);
 enamelText(g,0,.201,.039,.128,.031,'R O U T E','#ad3125','#fff1ca','Arial');
 enamelText(g,0,.137,.035,.111,.088,'7','#ffedc7','#19282f','Georgia');
 for(const s of [-1,1]){
  coin(g,s*.077,.141,.035,.005,.006,steel,8);
  box(g,s*.077,.141,.039,.006,.001,.001,iron).rotation.z=.45;
 }
}
function calfBell(g){
 disc(g,0,.008,0,.097,.016,0x69351c);rim(g,0,.013,0,.093,.003,gold);
 for(const s of [-1,1])rod(g,[s*.079,.017,0],[s*.079,.216,0],.0045,gold);
 rod(g,[-.092,.216,0],[.092,.216,0],.006,steel);
 for(const s of [-1,1])oval(g,s*.079,.216,0,.012,.012,.012,gold);
 const loopBand=loop(g,0,.207,0,.024,.006,0x854027);
 loopBand.rotation.y=PI/2;
 const bell=node(g,0,.051,0);
 lathe(bell,[[.002,.068],[.009,.069],[.021,.063],[.042,.049],[.113,.041],[.13,.024],[.135,.009],[.135,0]],gold,40);
 disc(bell,0,.002,0,.067,.006,iron);
 rim(bell,0,.008,0,.067,.005,gold);
 rim(bell,0,.094,0,.043,.0034,gold);
 rod(g,[0,.048,0],[0,.029,0],.006,iron);
 oval(g,0,.032,0,.014,.014,.014,gold);
 coin(g,0,.118,.05,.019,.005,teal);
 for(const j of [-2,-1,1,2])coin(g,j*.0055,.131-.0032*Math.abs(j),.054,.0028,.002,cream,9);
 oval(g,0,.114,.055,.0085,.006,.002,cream);
}
function tire(g,x,y,z,r,s,wood){
 const r2=r*.772;
 loop(g,x,y,z,r2,r*.228,wood?iron:0x242123,30);
 if(!wood)coin(g,x,y,z,r*.722,r*.396,cream);
 loop(g,x,y,z,r*.646,r*.056,wood?hazel:steel,26);
 coin(g,x,y,z,r*.395,r*.406,wood?hazel:0xb42f1c,20);
 for(let i=0;i<(wood?8:6);i++){
  const a=2*PI*i/(wood?8:6);
  if(wood)rod(g,[x,y,z],[x+cos(a)*r2,y+sin(a)*r2,z],r*.065,hazel,6);
  else coin(g,x+cos(a)*r*.29,y+sin(a)*r*.29,z+s*r*.223,r*.049,.002,steel,6);
 }
 oval(g,x,y,z+s*r*.219,r*.183,r*.183,r*.115,gold,10);
}
function pickup(g){
 const paint=mat(0xb02616,.29,.34);
 box(g,0,.051,0,.285,.033,.107,0x352426,.008);
 box(g,.006,.082,0,.273,.05,.107,paint,.011);
 box(g,-.056,.112,0,.171,.046,.11,paint,.012);
 box(g,-.022,.148,0,.104,.064,.105,cream,.012);
 box(g,-.024,.151,0,.112,.042,.107,glint,.009);
 box(g,-.024,.177,0,.119,.016,.117,cream,.007);
 for(const side of [-1,1]){
  const z=side*.054;
  for(const x of [-.073,.023,-.012])box(g,x,.148,z,.005,.05,.005,cream);
  for(const x of [-.092,.092]){
   box(g,x,.078,z,.079,.036,.021,paint,.01);
   tire(g,x,.037,z+side*.005,.037,side);
  }
  box(g,0,.098,z,.269,.003,.006,cream);
  box(g,.006,.116,z,.018,.004,.005,steel,.001);
  box(g,-.028,.124,z,.093,.004,.003,cream);
  box(g,.085,.115,side*.048,.12,.035,.011,paint,.004);
  box(g,.085,.134,side*.048,.125,.006,.014,cream,.002);
  rod(g,[-.062,.136,z],[-.065,.149,z+side*.022],.002,steel);
  box(g,-.066,.149,z+side*.023,.008,.016,.012,iron,.002);
  rod(g,[-.143,.102,side*.039],[-.15,.102,side*.039],.011,cream,14);
  box(g,.145,.093,side*.046,.006,.019,.013,0xff612f,.003);
  box(g,side*.145,.064,0,.012,.014,.133,steel,.005);
 }
 box(g,.09,.109,0,.098,.004,.078,hazel);
 for(let i=-2;i<=2;i++)box(g,.09,.112,i*.014,.096,.002,.001,0x68351d);
 box(g,.141,.114,0,.009,.042,.104,paint,.003);
 for(const y of [.084,.094,.104])box(g,-.145,y,0,.005,.004,.059,steel,.002);
}
function twinLens(g){
 box(g,0,.116,0,.148,.232,.096,0x292725,.012);
 box(g,0,.118,.048,.133,.208,.012,iron,.007);
 for(const y of [.016,.219]){
  box(g,0,y,0,.15,.009,.102,steel,.003);
 }
 for(const side of [-1,1]){
  box(g,.062*side,.116,.056,.004,.188,.003,steel);
  rod(g,[side*.071,.167,0],[side*.083,.167,0],.022,steel,20);
  rod(g,[side*.081,.167,0],[side*.088,.167,0],.017,ink,16);
 }
 for(const y of [.067,.164]){
  coin(g,0,y,.061,.048,.022,steel,32);coin(g,0,y,.078,.041,.022,ink,32);
  loop(g,0,y,.088,.038,.003,gold);
  oval(g,0,y,.085,.032,.032,.01,glint);
  oval(g,-.011,y+.012,.095,.008,.004,.001,0x8fddcf,9);
  for(let i=0;i<24;i++){
   const a=i*PI/12;
   box(g,.043*cos(a),y+.043*sin(a),.079,.003,.002,.009,iron).rotation.z=a;
  }
 }
 box(g,0,.24,0,.121,.018,.086,iron,.003);
 box(g,0,.247,-.003,.107,.006,.077,ink,.002);
 box(g,0,.257,-.035,.109,.02,.009,0x292725,.003);
}

function haycart(g){
 for(const x of [-.091,.079]){
  rod(g,[x,.047,-.084],[x,.047,.084],.006,iron);
  for(const s of [-1,1])tire(g,x,.048,.071*s,.048,s,true);
 }
 box(g,0,.093,0,.262,.014,.117,hazel,.004);
 for(const s of [-1,1]){
  for(const y of [.114,.137,.16]){
   box(g,0,y,s*.056,.262,.019,.009,y===.137?0xb04a26:0x873523,.002);
   box(g,s*.125,y,0,.009,.019,.11,0xc2773e,.002);
  }
  for(const x of [-.107,0,.107]){
   box(g,x,.133,.061*s,.013,.09,.006,iron,.001);
   for(const y of [.115,.161])coin(g,x,y,s*.065,.003,.004,gold,8);
  }
 }
 for(const [x,y] of [[-.054,.164],[.054,.164],[0,.215]]){
  for(let j=-3;j<=3;j++){
   const u=box(g,x,y+.026*cos(j*.309),j*.013,.103,.05,.015,j%2?0xd99838:0xf1bb55,.003);
   u.rotation.z=.029*sin(j*7);
  }
  for(const d of [-1,1])box(g,x+.033*d,y+.012,0,.005,.084,.095,0x89632e,.004);
 }
}
function enamelPot(g){
 const body=mat(0x29746e,.23,.2);
 lathe(g,[[0,0],[0,.073],[.011,.077],[.134,.061],[.151,.057],[.154,.044],[.154,0]],body,40);
 for(const [y,r,m] of [[.009,.076,ink],[.021,.075,cream],[.141,.061,cream],[.157,.062,iron]])rim(g,0,y,0,r,.0028,m,32);
 oval(g,0,.157,0,.06,.02,.06,cream);disc(g,0,.182,0,.019,.018,0x503126);
 oval(g,0,.194,0,.022,.011,.022,hazel);
 cable(g,[[-.061,.117,0],[-.109,.132,0],[-.125,.093,0],[-.111,.051,0],[-.067,.044,0]],.0094,iron);
 const p=new T.CatmullRomCurve3([[.053,.044,0],[.092,.079,0],[.113,.128,0],[.137,.15,0]].map(a=>new T.Vector3(...a)));
 const spout=new T.TubeGeometry(p,24,1,18,false);
 const pos=spout.attributes.position,v=new T.Vector3();
 for(let i=0;i<pos.count;i++){
  const t=Math.floor(i/19)/24;
  const c=p.getPointAt(t);
  v.fromBufferAttribute(pos,i).sub(c).multiplyScalar(.032-.018*t).add(c);
  pos.setXYZ(i,v.x,v.y,v.z);
 }
 spout.computeVertexNormals();mesh(g,spout,body);
 rod(g,[.136,.15,0],[.142,.156,0],.0165,iron);
 rod(g,[.142,.156,0],[.143,.157,0],.012,ink);
 cable(g,[[-.07,.127,0],[-.087,.205,0],[0,.249,0],[.087,.205,0],[.07,.127,0]],.003,steel);
 cable(g,[[-.039,.241,0],[0,.249,0],[.039,.241,0]],.009,hazel);
 for(const side of [-1,1]){
  coin(g,0,.082,.066*side,.032,.007,cream);
  for(const [y,r] of [[.076,.019],[.087,.014],[.098,.008]]){
   const triangle=new T.ConeGeometry(r,.021,3,1,false,Math.PI);
   mesh(g,triangle,teal,0,y,.071*side);
  }
  box(g,0,.063,.071*side,.005,.011,.003,teal);
 }
}
function piston(g){
 box(g,0,.014,0,.188,.028,.139,0x693824,.009);
 box(g,0,.021,0,.19,.005,.141,gold,.002);
 const arm=node(g,0,.067,0);arm.rotation.z=-.195;
 box(arm,0,.067,0,.041,.147,.031,iron,.009);
 for(const sign of [-1,1]){
  box(arm,.018*sign,.074,0,.009,.11,.041,steel,.002);
  box(arm,.04*sign,0,0,.022,.029,.058,iron,.003);
  disc(arm,.04*sign,.017,0,.01,.009,steel,6);
 }
 loop(arm,0,0,0,.031,.011,steel);
 loop(arm,0,0,0,.025,.005,gold);
 disc(arm,0,.162,0,.072,.092,steel);
 for(const y of [.176,.188,.199])rim(arm,0,y,0,.072,.002,iron);
 for(const s of [-1,1]){
  coin(arm,0,.144,.07*s,.022,.007,iron);
  loop(arm,0,.144,.073*s,.019,.003,steel);
  coin(arm,0,.144,.073*s,.011,.003,gold);
 }
 box(g,0,.009,.071,.126,.01,.005,gold,.002);
}
function news(g){
 const frame=node(g,0,.136,0);frame.rotation.x=-.14;
 box(frame,0,0,0,.222,.27,.021,0x6c3925,.008);
 box(frame,0,0,.011,.205,.251,.006,gold,.003);
 box(frame,0,0,.015,.194,.241,.006,0xffebbc,.001);
 enamelText(frame,0,.092,.019,.184,.036,'VALLEY NEWS','#ffebbc','#291b12');
 enamelText(frame,0,.047,.019,.181,.026,'SUNSET RANGE','#a43324','#ffedbf','Arial');
 for(const y of [.071,.063,-.106])box(frame,0,y,.019,.179,.0018,.001,ink);
 box(frame,-.032,-.011,.019,.111,.067,.001,teal);
 coin(frame,-.056,-.005,.02,.017,.002,paper);
 const ridge=new T.Shape();
 ridge.moveTo(-.087,-.044);
 for(const p of [[-.087,-.029],[-.062,-.011],[-.052,-.017],[-.028,.012],[-.011,-.009],[.002,-.002],[.023,-.02],[.023,-.044]])ridge.lineTo(...p);
 mesh(frame,new T.ShapeGeometry(ridge),0x182826,0,0,.023);
 for(let j=0;j<4;j++)box(frame,-.041+j*.009,-.039+j*.002,.024,.022+.006*j,.001,.001,paper);
 for(const [x,n,first] of [[-.062,6,-.054],[0,6,-.054],[.06,15,.021]]){
  for(let j=0;j<n;j++){
   const w=.051-.013*Number((j+1)%5===0);
   box(frame,x-(.051-w)/2,first-j*.008,.02,w,.0026,.002,0x51301e);
  }
 }
 for(const s of [-1,1])rod(g,[s*.059,.004,-.062],[s*.059,.162,-.012],.006,0x6c3925);
}
const makers={sam:plaque,jo:calfBell,ray:pickup,ida:twinLens,tom:haycart,mae:enamelPot,ben:piston,lyn:news};
export function miniature(id){
 const root=node();makers[id](root);return bake(root);
}
