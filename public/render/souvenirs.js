import * as T from 'three';
import {neighborsList,promiseOf} from '../core/neighbors.js';
import {batchStatic,tex} from './assets.js';
import {node,mat,box,disc,rim,oval,cable} from './food.js';
import {bake,miniature,enamelText} from './curios.js';

const title=['SAM','JO','RAY','IDA','TOM','MAE','BEN','LYN'];
const crown=mat(0xe0a055,.275,.59),teal=0x184a43;
const center=[3.674,1.898,4.575],dx=.368;
const px=i=>(i%4-1.5)*dx;
const py=i=>i<4?.018:-.416;
function cabinet(){
 const g=node(),wood=new T.MeshStandardMaterial({map:tex('wood_table'),color:0x93502f,roughness:.589});
 box(g,0,.006,-.003,1.54,1.092,.041,wood,.012);
 box(g,0,0,.021,1.484,.93,.011,teal);
 for(const s of [-1,1]){
  box(g,s*.751,-.028,.117,.045,.968,.225,wood,.009);
  box(g,s*.751,-.028,.23,.008,.926,.004,crown);
  for(const y of [-.502,.467]){
   box(g,0,y,.114,1.576,.068,.243,wood,.011);
   box(g,0,y-.025,.235,1.556,.005,.009,crown);
   for(const x of [.72,.68])disc(g,s*x,y,.237,.008,.006,crown,10).rotation.x=Math.PI/2;
  }
  // The unit hangs from the lintel in the same way as the neighboring album.
  cable(g,[[s*.644,.508,.012],[s*.644,.653,.012],[s*.65,1.244,-.016],[s*.65,1.294,-.134]],.011,crown,12,7);
  box(g,s*.644,.535,.022,.068,.065,.065,crown,.006);
  for(let i=0;i<3;i++)box(g,s*(.48+i*.036),.495,.238,.022,.013,.006,crown,.003);
 }
 for(const x of [-dx,0,dx])box(g,x,-.031,.077,.012,.902,.105,wood,.003);
 box(g,0,-.021,.104,1.495,.05,.224,wood,.004);
 box(g,0,.498,.237,.826,.142,.037,crown,.013);
 box(g,0,.498,.255,.807,.122,.019,teal,.01);
 enamelText(g,0,.498,.266,.754,.086,'THE   REGULARS','#184a43','#ffdc91','Georgia',1024);
 for(let i=0;i<8;i++){
  const x=px(i),y=py(i);
  box(g,x,y+.195,.029,.333,.356,.008,0x122d29,.012);
  box(g,x,y-.022,.113,.358,.03,.217,wood,.004);
  for(const sign of [-1,1]){
   box(g,x+sign*.144,y+.175,.036,.004,.298,.002,crown);
   box(g,x,y+.175+sign*.149,.036,.294,.004,.002,crown);
  }
  box(g,x,y+.365,.126,.226,.008,.065,mat(0xffd586),.004);
 }
 return batchStatic(g,{all:true});
}
function mail(open){
 const paper=node(),g=node(paper,0,.096,.037);
 g.rotation.x=-.164;
 box(g,0,0,0,.216,.152,.018,open?0xffedbe:0xbfa074,.006);
 box(g,0,0,.008,.211,.145,.005,open?0xffedc9:0xd4b689,.002);
 if(open){
  // A handwritten card waits in the already broken seal.
  const page=node(g,0,.074,-.012);page.rotation.z=.101;
  box(page,0,0,0,.18,.121,.003,0xffefc7);
  for(let j=0;j<5;j++)box(page,-.014,.043-j*.011,.003,.125-j%2*.021,.0021,.001,0x714336);
  box(g,0,0,.011,.211,.011,.002,teal);
 }else{
  for(const side of [-1,1]){
   cable(g,[[side*.105,.067,.013],[side*.053,.027,.013],[0,-.015,.013]],.0017,0x936638,8,5);
   cable(g,[[side*.105,-.07,.011],[side*.065,-.042,.011],[side*.022,-.002,.012]],.001,0xb88852,8,5);
  }
 }
 disc(g,0,-.005,.016,.023,.007,open?teal:0x96291e,17).rotation.x=Math.PI/2;
 rim(g,0,-.005,.019,.0178,.0014,crown,21).rotation.x=0;
 for(const s of [-1,1])oval(g,s*.004,-.003,.021,.004,.008,.002,crown,7).rotation.z=-.64*s;
 box(paper,0,.014,.017,.127,.028,.036,0x795131,.003);
 return bake(paper);
}
function tray(i){
 const group=node();
 box(group,0,-.011,0,.332,.021,.191,0x8a4e2f,.005);
 box(group,0,.001,0,.312,.004,.181,teal,.002);
 box(group,0,-.027,.097,.332,.061,.016,0x69391d,.004);
 box(group,0,-.027,.107,.208,.051,.006,crown,.004);
 enamelText(group,0,-.027,.111,.194,.04,title[i],'#dfa353','#452819','Georgia',256);
 for(const side of [-1,1]){
  disc(group,side*.136,-.027,.108,.008,.014,crown,12).rotation.x=Math.PI/2;
  box(group,side*.118,-.029,-.117,.018,.011,.205,crown,.003);
 }
 return bake(group);
}
export function souvenirs(scene){
 const wall=node(scene,...center);wall.rotation.y=Math.PI;
 wall.add(cabinet());
 const closed=mail(false),opened=mail(true);
 const light=new T.PointLight(0xffdda8,.89,2.32,1.71);
 wall.add(light);light.position.set(.133,.312,1.026);
 const slots=neighborsList.map((id,i)=>{
  const shelf=tray(i);
  wall.add(shelf);shelf.position.set(px(i),py(i),.133);
  const pulp=closed.clone(),note=opened.clone();shelf.add(pulp,note);
  const riser=node(shelf);
  disc(riser,0,.005,0,.157,.013,0x59331f,44);
  disc(riser,0,.012,0,.147,.004,teal,44);
  rim(riser,0,.009,0,.149,.003,crown,44);
  const pointer=node(shelf,0,.002,.083);
  box(pointer,0,.003,.009,.288,.009,.008,mat(0xffbb45),.002);
  return {shelf,pulp,note,pointer,riser,id,i};
 });
 let active=0;
 const pointerCam=new T.PerspectiveCamera(),ray=new T.Raycaster();
 function pick(x,y,area){
  // A click may follow zoom-out or resize before the next frame. Use
  // the live panel bounds, even if the last rendered view was a close-up.
  camera(pointerCam,{near:false},area);
  ray.setFromCamera({x:2*x/innerWidth-1,y:1-2*y/innerHeight},pointerCam);
  const p=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,0,1),.163-center[2]),new T.Vector3());
  if(!p)return;
  wall.worldToLocal(p);
  return slots.find(({i})=>Math.abs(p.x-px(i))<=dx*.5&&p.y>=py(i)-.062&&p.y<=py(i)+.372)?.id;
 }
 function step(s,v=null){
  const n=v?neighborsList.indexOf(v.id):-1;
  active=Math.max(n,0);
  light.intensity=v?(v.near?.951:1.34):.414;
  for(const item of slots){
   const {shelf,pulp,note,pointer,id,i}=item,q=promiseOf(s,id);
   const selected=n===i,near=selected&&v.near;
   if(q?.gift&&!item.piece){
    const piece=item.piece=miniature(id);
    shelf.add(piece);
   }
   item.riser.visible=near&&!!q?.gift;
   if(item.piece){
    item.piece.visible=!!q?.gift;item.piece.position.y=near?.014:.003;
    item.piece.rotation.y=near?v.angle:i===2||i===4?-.248:i===3?.243:0;
   }
   pulp.visible=!q;note.visible=!!q&&!q.gift;
   pointer.visible=selected;
   // The pull-out runners support the whole width when turning a model.
   shelf.position.z=near?.348:.133;
  }
 }
 function camera(cam,v,area){
  const cw=innerWidth,ch=innerHeight;
  const width=area?.width||cw,height=area?.height||ch;
  const near=v.near,i=active,y=near?py(i)+.104:0;
  const d=near?.57:1.74,x=near?center[0]-px(i):center[0],target=center[2]-(near?.348:.157);
  const span=Math.max((near?.451:1.225)*ch/height,(near?.534:1.852)*ch/width);
  cam.position.set(x,center[1]+y+.039,target-d);
  cam.lookAt(x,center[1]+y,target);
  cam.fov=Math.atan(span/(2*d))*360/Math.PI;
  cam.setViewOffset(cw,ch,cw/2-(area?.x||0)-width/2,ch/2-(area?.y||0)-height/2,cw,ch);
  cam.updateMatrixWorld();
  return d;
 }
 return {step,camera,pick,wall};
}
