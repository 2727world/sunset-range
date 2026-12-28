import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {fitBell} from './bell.js';
import {clamp} from '../core/catalog.js';

// Animate both levels with the same joints. A change in weight or age
// never replaces a live brush target or resets the animal's gait.
export function growth({rig,ox},c){
 rig.HornL.visible=rig.HornR.visible=c.age>9&&['highland','brahman','charolais','shorthorn'].includes(c.breed);
 rig.Udder.visible=c.sex==='F'&&c.age>14;
 const calf=clamp((9-c.age)/7,0,1),beef=c.breed==='charolais'||c.breed==='angus';
 rig.Head.scale.set(1+.136*calf+(beef?.033:0),1+.113*calf,1-.078*calf);
 const size=clamp((c.kg/520)**.335,.5,1.16);
 ox.scale.set(size*(.96+c.fat*.003+(beef?.05:0)-.085*calf),size*(1+.066*calf),size*(1-.06*calf));
}

const farMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.9});
const cache=new Map();
let silhouette;
export function loadSilhouette(asset){
 silhouette=asset;
 cache.clear();
}
// Combine the materials on each moving joint once per breed. Leave the
// close-up geometry and its shader uniforms untouched, even for the raycaster.
function meshSet(cow){
 const breed=cow.animal.breed;
 if(cache.has(breed))return cache.get(breed);
 const paint=new Map(),groups=new Map();
 cow.ox.traverse(o=>{if(o.isMesh)paint.set(o.name,o.material.color)});
 silhouette.traverse(o=>{
  if(!o.isMesh)return;
  const pivot=o.parent.name;
  const color=paint.get(o.name)??o.material.color;
  const geo=new T.BufferGeometry();
  for(const key of ['position','normal']){
   const a=o.geometry.getAttribute(key);
   const v=new T.BufferAttribute(new Float32Array(a.count*3),3);
   for(let i=0;i<a.count;i++)v.setXYZ(i,a.getX(i),a.getY(i),a.getZ(i));
   geo.setAttribute(key,v);
  }
  const colors=new T.BufferAttribute(new Float32Array(geo.attributes.position.count*3),3);
  for(let i=0;i<colors.count;i++)colors.setXYZ(i,color.r,color.g,color.b);
  geo.setAttribute('color',colors);
  geo.setIndex(o.geometry.index);
  o.updateMatrix();geo.applyMatrix4(o.matrix);
  if(!groups.has(pivot))groups.set(pivot,[]);
  groups.get(pivot).push(geo);
 });
 const set=Array.from(groups,([pivot,geos])=>[pivot,mergeGeometries(geos)]);
 cache.set(breed,set);
 return set;
}

export function detail(cow,distance){
 if(cow.tack)fitBell(cow);
 if(!silhouette)return;
 const far=distance>(cow.far?10:12)*cow.ox.scale.y;
 if(far===!!cow.far)return;
 if(!cow.layers){
  const near=[],low=[];
  cow.rig.Ox.traverse(o=>{if(o.isMesh&&!o.userData.ornament&&o.name!=='Ox_hide')near.push(o)});
  for(const [key,geometry] of meshSet(cow)){
   const m=new T.Mesh(geometry,farMaterial);
   m.castShadow=m.receiveShadow=true;
   cow.rig[key].add(m);low.push(m);
  }
  cow.layers={near,low};
 }
 cow.far=far;
 if(cow.tack)cow.tack.root.visible=!far;
 for(const o of cow.layers.near)o.visible=!far;
 for(const o of cow.layers.low)o.visible=far;
}
export function herdDetail(cows,camera,focus,range=1){
 const scale=range/Math.tan(camera.fov*Math.PI/360)*.61;
 for(const cow of cows.values()){
  if(cow?.ox.visible)detail(cow,cow===focus?0:camera.position.distanceTo(cow.ox.position)/scale);
 }
}
