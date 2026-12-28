import * as T from 'three';
import {cutInfo,flowerRadius} from '../core/stockwork.js';
import {heightAt} from '../core/range.js';
import {roll} from '../core/catalog.js';
import {node,oval,disc,box} from './food.js';
import {batchStatic} from './assets.js';

const tau=2*Math.PI;
function ribbon(parent,w,color){
 const g=new T.PlaneGeometry(w,w*.56,12,2),v=g.getAttribute('position');
 const mesh=new T.Mesh(g,new T.MeshStandardMaterial({color,side:T.DoubleSide}));
 mesh.castShadow=true;parent.add(mesh);mesh.position.set(0,1.79,0);
 const base=new Float32Array(v.array);
 return t=>{
  for(let i=0;i<v.count;i++){
   const u=base[i*3]/w+.5;
   v.setXYZ(i,u*w,base[i*3+1]+u*.064*Math.sin(8*u-t*4.1),u*.116*Math.sin(9*u-t*5.7));
  }
  v.needsUpdate=true;g.computeVertexNormals();
 };
}
function halo(parent,r,tone,thick){
 const geo=new T.RingGeometry(r-thick,r,72);geo.rotateX(-Math.PI/2);
 const m=new T.Mesh(geo,new T.MeshBasicMaterial({color:tone,toneMapped:false,transparent:true,opacity:.78,side:T.DoubleSide,depthWrite:false}));
 parent.add(m);
 return {root:m,place(x,z,h){
  const pos=geo.getAttribute('position');
  for(let i=0;i<pos.count;i++)pos.setY(i,h+heightAt(x+pos.getX(i),z+pos.getZ(i)));
  pos.needsUpdate=true;m.position.set(x,0,z);m.frustumCulled=false;
 }};
}
export function stockMarkers(scene){
 const root=node(scene),target=node(root),flags=[],flowers=node(target);
 const ring=halo(root,flowerRadius,0xffd068,.134),marker=halo(root,.878,0x84f2f1,.131);
 for(let i=0;i<4;i++){
  const pole=node(target);
  disc(pole,0,1,0,.041,2.01,0x82432a,10);
  disc(pole,0,1.447,0,.055,.286,0xfff1cf,10);
  oval(pole,0,2,0,.088,.081,.087,0xffb43f,10);
  flags.push({pole,wave:ribbon(pole,.714,i%2?0xff9e26:0xffc442)});
 }
 for(let i=0;i<104;i++){
  const a=i*2.4,d=flowerRadius+.74*roll(i*9+51),x=Math.cos(a)*d,z=Math.sin(a)*d;
  const h=.216+roll(i*11)*.379;
  const p=node(flowers,x,0,z);
  box(p,0,h*.5,0,.018,h,.018,0x83913a);
  for(let k=0;k<6;k++){
   const u=k*tau/6;
   oval(p,.062*Math.cos(u),h,.062*Math.sin(u),.074,.023,.029,i%3?0xffba33:0xfff0bb,6).rotation.y=-u;
  }
  oval(p,0,h+.014,0,.054,.041,.049,0x964827,7);
 }
 // Each tuft is projected once per target, then shares the batched draw.
 let where='';
 const pads=new T.Group();root.add(pads);
 for(const sign of [-1,1]){
  for(let i=0;i<2;i++){
   const toe=node(pads,sign*.224,0,(i-.5)*.627);
   const shoe=new T.Mesh(new T.RingGeometry(.104,.165,12,1,Math.PI*-.25,Math.PI*1.5),new T.MeshBasicMaterial({color:0xa1fcf4,toneMapped:false,side:T.DoubleSide}));
   toe.add(shoe);shoe.rotation.x=-Math.PI/2;
  }
 }
 batchStatic(flowers,{all:true});
 const patches=flowers.children.filter(m=>m.isMesh).map(m=>{
  const v=m.geometry.getAttribute('position');
  return {m,v,base:v.array.slice()};
 });
 return (p,seat,lens,t)=>{
  const r=p.riders[seat],q=cutInfo(p,r);
  root.visible=!!q&&!lens;
  if(!root.visible)return;
  const {dest:d,behind:h}=q;
  const key=[d.x,d.z].join('/');
  if(key!==where){
   where=key;
   target.position.set(d.x,0,d.z);
   for(const [j,f] of flags.entries()){
    const a=(j+.5)*tau/4,x=flowerRadius*Math.cos(a),z=flowerRadius*Math.sin(a);
    f.pole.position.set(x,heightAt(d.x+x,d.z+z),z);
   }
   for(const {m,v,base} of patches){
    for(let i=0;i<v.count;i++)v.setY(i,base[3*i+1]+heightAt(d.x+base[3*i],d.z+base[3*i+2]));
    v.needsUpdate=true;m.geometry.computeBoundingSphere();
   }
   ring.place(d.x,d.z,.157);
  }
  for(const [i,f] of flags.entries())f.wave(t+i*.216);
  marker.root.visible=pads.visible=!q.arrived||q.d<2.32;
  marker.place(h.x,h.z,.232);
  pads.position.set(h.x,heightAt(h.x,h.z)+.262,h.z);
  pads.rotation.y=r.cut.angle;
  marker.root.material.opacity=.78+.198*Math.sin(t*4);
 };
}
