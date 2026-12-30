import * as T from 'three';

// A centre point misses the head and rump of an animal standing across
// the shot. Use several volumes attached to the moving bodies. Reuse the
// test when a companion wanders in after the close-up has begun.
function body(list,node,sections){
 if(!node?.visible)return;
 node.updateWorldMatrix(true,false);
 const scale=Math.max(node.scale.x,node.scale.y,node.scale.z);
 for(const [y,z,r] of sections){
  const point=new T.Vector3(0,y,z).applyMatrix4(node.matrixWorld);
  list.push({node,point,r:r*scale});
 }
}
const oxen=[[1,-.78,.55],[1,-.15,.59],[1,.52,.58],[1.19,1.05,.49],[1.23,1.48,.36]];
const horse=[[1.2,-.86,.61],[1.23,0,.65],[1.3,.78,.61],[1.81,1.19,.51]];
const person=[[.65,0,.43],[1.27,0,.435],[1.75,0,.35]];
const hound=[[.45,-.25,.31],[.47,.13,.32],[.72,.38,.26]];
export function portraitCast(stage,tag,subject){
 const list=[];
 for(const [id,cow] of stage.cows)if(id!==tag)body(list,cow.ox,oxen);
 for(const h of stage.horses)body(list,h?.root,horse);
 for(const actor of stage.riders)if(actor!==subject)body(list,actor?.root,person);
 body(list,stage.hand?.root,person);
 body(list,stage.dog.root,hound);
 return list;
}
export function clearHandler(stage,actor,target){
 if(!actor?.root.visible)return;
 const cast=[];body(cast,actor.root,person);
 clearPortrait(stage,cast,target);
}
const delta=new T.Vector3(),d=new T.Vector3();
function obstacles(list,target,cam,mask){
 const len=delta.subVectors(cam,target).length();
 delta.normalize();
 let cost=0;
 for(const {point,node,r} of list){
  d.subVectors(point,target);
  const along=d.dot(delta);
  if(along<.04||along>len+r)continue;
  const margin=d.addScaledVector(delta,-Math.min(along,len)).length()-r;
  if(mask){
   if(margin<.15+.19*(1-along/len)&&node.visible){
    node.visible=false;mask.push(node);
   }
  }else cost+=Math.max(0,.61-margin)*(margin<.19?6:1.27);
 }
 return cost;
}
export function handSide(list,r,target,radius){
 const cam=new T.Vector3();
 let best=Infinity,bearing=r.angle+Math.PI*.551;
 for(const offset of [.541,.587,.632,.676,-.55,-.61,-.674,.496,-.499]){
  const angle=r.angle+Math.PI*offset;
  cam.set(target.x+Math.sin(angle)*radius,target.y+.26*radius,target.z+Math.cos(angle)*radius);
  const penalty=Math.abs(Math.abs(offset)-.576)*3.1+(offset<0?.19:0)+obstacles(list,target,cam);
  if(penalty<best){best=penalty;bearing=angle}
 }
 return bearing;
}
export function clearPortrait(stage,cast,target){
 const mask=stage.masked??=[];
 obstacles(cast,target,stage.camera.position,mask);
}
export function restorePortrait(stage){
 if(!stage.masked?.length)return;
 for(const node of stage.masked)node.visible=true;
 stage.masked.length=0;
}
