import * as T from 'three';
import {clamp} from '../core/catalog.js';
import {node} from './food.js';
import {blob} from './assets.js';

const pi=Math.PI;
// A triangular kerchief draped over the ruff. Each new range adds a
// brass stud to the hem. Carry it into ordinary walks, not just the yard.
function neckerchief(parent){
 const geo=new T.BufferGeometry();
 const verts=[],faces=[];
 for(let i=0;i<=16;i++){
  const k=(i-8)/8,a=k*1.94;
  const x=Math.sin(a),y=Math.cos(a);
  verts.push(x*.154,.486+y*.158,.296-.056*y,
   x*.163,.435+y*.187,.206-.25*(1-Math.abs(k)));
  if(i<16){const q=i*2;faces.push(q,q+1,q+2,q+2,q+1,q+3)}
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(faces);geo.computeVertexNormals();
 const wrap=new T.Mesh(geo,new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.91}));
 parent.add(wrap);
 const bead=new T.SphereGeometry(.013,8,5);
 const metal=new T.MeshStandardMaterial({color:0xffd668,metalness:.41,roughness:.39});
 for(let i=0;i<7;i++){
  const pin=new T.Mesh(bead,metal),a=(i-3)*.293;
  pin.position.set(.165*Math.sin(a),.467+.177*Math.cos(a),.169-.019*Math.cos(a));
  wrap.add(pin);
 }
 let last;
 return stamps=>{
  if(last===stamps)return;
  last=stamps;wrap.visible=!!stamps;
  wrap.material.color.set(stamps>=7?0xffb41b:stamps>=3?0x165f9a:0xc93420);
  wrap.children.forEach((p,i)=>p.visible=i<stamps);
 };
}
export function collie(scene,asset){
 const root=node(scene),model=asset.clone(),rig={};
 root.add(model);model.traverse(o=>{if(!o.isMesh&&o.name)rig[o.name]=o});
 blob(root,0,.026,0,.84,1.42,.83);
 let phase=0;
 const cloth=neckerchief(rig.Collie);
 return {root,rig,update(d,r,t,dt,stamps=0){
  cloth(stamps);
  const pace=clamp(d.speed/3.85,0,1),run=clamp((d.speed-3.3)*.41,0,1);
  phase+=dt*(6.7+Math.min(6.9,d.speed)*1.77)*Math.min(1,d.speed*3);
  for(const side of ['L','R']){
   const v=side==='L'?1:-1;
   const front=phase+(v>0?0:pi-run*2.45);
   const rear=front+pi-.47*run;
   rig['Shoulder'+side].rotation.x=Math.sin(front)*(.56+.31*run)*pace;
   rig['Hip'+side].rotation.x=Math.sin(rear)*.68*pace;
   rig['Wrist'+side].rotation.x=-Math.max(0,-Math.cos(front))*.81*pace;
   rig['Heel'+side].rotation.x=Math.max(0,Math.cos(rear))*.78*pace;
   rig['Prick'+side].rotation.x=.14*Math.cos(t*3.6+v*.4)+.26*pace*Math.cos(phase+.22);
   rig['Prick'+side].rotation.z=v*.13*(1+Math.sin(t*4.8));
  }
  const call=Math.max(0,.52-(t-d.bark))/.52;
  const look=Math.atan2(r.x-d.x,r.z-d.z)-d.angle;
  rig.Collie.position.y=.021*pace*(.4+Math.cos(phase*2))+.058*run*(1+Math.sin(phase));
  rig.Collie.rotation.x=.084*run*Math.sin(phase-.3);
  rig.Ruff.rotation.x=-.067+.043*Math.sin(t*2.73)+.083*pace*Math.cos(phase*2)-.28*call;
  rig.Skull.rotation.y=clamp(Math.atan2(Math.sin(look),Math.cos(look)),-.74,.74)*(1-pace)+.11*Math.sin(t*2.13);
  rig.Skull.rotation.z=.082*(1-pace)*Math.sin(t*2.61);
  rig.Jaw.rotation.x=.099+.09*pace+.079*Math.sin(t*10)+.29*call;
  rig.BrushTail.rotation.y=.52*Math.sin(t*(d.tag?8.8:6.11));
  rig.BrushTail.rotation.x=.21+.35*pace+.086*Math.sin(phase*1.7);
 }};
}
