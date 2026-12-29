import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Keep the original pivots for the reins, IK, ear movements and expressions.
// Colour is copied from the dressed actor, never the generic source GLB.
const sets=new Map(),grey=new T.MeshStandardMaterial({vertexColors:true,roughness:.817});
const current=new WeakMap();
export function registerTrailModel(kind,asset){
 const groups=new Map();
 asset.traverse(o=>{
  if(!o.isMesh)return;
  const geo=new T.BufferGeometry();
  for(const key of ['position','normal']){
   const a=o.geometry.getAttribute(key);
   const v=new T.BufferAttribute(new Float32Array(a.count*3),3);
   for(let i=0;i<a.count;i++)v.setXYZ(i,a.getX(i),a.getY(i),a.getZ(i));
   geo.setAttribute(key,v);
  }
  geo.setIndex(o.geometry.index);
  o.updateMatrix();geo.applyMatrix4(o.matrix);
  const pivot=o.parent.name;
  if(!groups.has(pivot))groups.set(pivot,[]);
  groups.get(pivot).push({geo,name:o.name});
 });
 sets.set(kind,[...groups].map(([pivot,parts])=>{
  const geo=mergeGeometries(parts.map(i=>i.geo));
  return {pivot,geo,parts:parts.map(i=>[i.name,i.geo.attributes.position.count])};
 }));
}
function bind(actor,source){
 const entries={},low=[],high=[];
 actor.root.traverse(m=>{if(m.isMesh&&m.name)entries[m.name]=m});
 for(const {pivot,geo,parts} of source){
  if(!actor.rig[pivot]||parts.some(([key])=>!entries[key]))continue;
  const g=new T.BufferGeometry();
  g.setIndex(geo.index);
  g.setAttribute('position',geo.attributes.position);
  g.setAttribute('normal',geo.attributes.normal);
  const rgb=new T.BufferAttribute(new Float32Array(geo.attributes.position.count*3),3);
  g.setAttribute('color',rgb);
  const mesh=new T.Mesh(g,grey);
  mesh.receiveShadow=mesh.castShadow=true;
  actor.rig[pivot].add(mesh);
  const references=parts.map(([name,count])=>{
   high.push(entries[name]);
   return {obj:entries[name],count};
  });
  low.push({mesh,references,rgb});
 }
 const state={low,high,far:false,version:-1};
 current.set(actor,state);return state;
}
function recolour(state){
 for(const {references,rgb} of state.low){
  let k=0;
  for(const {obj,count} of references){
   const c=obj.material.color,stop=k+count;
   for(;k<stop;k++)rgb.setXYZ(k,c.r,c.g,c.b);
  }
  rgb.needsUpdate=true;
 }
}
export function trailDetail(actor,kind,d,reach){
 if(!actor?.root.visible||!sets.has(kind))return;
 let state=current.get(actor);
 const far=d>reach*(state?.far?.852:1);
 if(far){
  state??=bind(actor,sets.get(kind));
  const version=actor.root.userData.fitting||0;
  if(state.version!==version){recolour(state);state.version=version}
 }
 if(!state||far===state.far)return;
 state.far=far;
 for(const v of state.high)v.visible=!far;
 for(const {mesh} of state.low)mesh.visible=far;
}
export function fieldDetail(stage){
 const view=stage.camera;
 const scale=Math.tan(view.fov*Math.PI/360)/.54;
 function level(actor,kind,reach){
  if(actor?.root.visible)trailDetail(actor,kind,view.position.distanceTo(actor.root.position)*scale,reach);
 }
 for(const actor of stage.riders)level(actor,'rancher',13.6);
 for(const horse of stage.horses)level(horse,'horse',15.7);
 level(stage.dog,'sheepdog',9.82);
}
