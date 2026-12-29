// Use the same metre heights, normals and UVs at every detail level. On
// the edge of each patch keep *all* the survey samples, so the neighboring
// patch may choose a different stride without leaving a hole in the hill.
const cache=new Map();
function breaks(length,step){
 const points=[0];
 for(let i=step;i<=length-2;i+=step)points.push(i);
 points.push(length);return points;
}
function reduce(out,w,h,step){
 const X=breaks(w,step),Z=breaks(h,step),row=w+1;
 for(let j=1;j<Z.length;j++)for(let i=1;i<X.length;i++){
  const x=X[i-1],z=Z[j-1],right=X[i],bottom=Z[j];
  const a=x+z*row,b=x+bottom*row,c=right+bottom*row,d=right+z*row;
  if(x&&z&&right<w&&bottom<h){out.push(a,b,d,b,c,d);continue}
  const centre=((x+right)>>1)+((z+bottom)>>1)*row;
  if(x===0){for(let v=a;v<b;v+=row)out.push(v,v+row,centre)}
  else out.push(a,b,centre);
  if(bottom===h){for(let v=b;v<c;v++)out.push(v,v+1,centre)}
  else out.push(b,c,centre);
  if(right===w){for(let v=c;v>d;v-=row)out.push(v,v-row,centre)}
  else out.push(c,d,centre);
  if(z===0){for(let v=d;v>a;v--)out.push(v,v-1,centre)}
  else out.push(d,a,centre);
 }
}
export function surveyLevels(geo,w,h){
 if(w<4||h<4)return null;
 const key=w+'/'+h;
 let plan=cache.get(key);
 if(!plan){
  const indices=Array.from(geo.index.array);
  const ranges=[[0,indices.length]];
  for(const step of [2,4,7]){
   const start=indices.length;
   reduce(indices,w,h,step);
   ranges.push([start,indices.length-start]);
  }
  geo.setIndex(indices);
  plan={ranges,index:geo.index};cache.set(key,plan);
 }else geo.setIndex(plan.index);
 geo.setDrawRange(...plan.ranges[0]);
 geo.computeBoundingBox();
 const {min,max}=geo.boundingBox;
 return (x,z,overview)=>{
  const dx=Math.max(0,min.x-x,x-max.x),dz=Math.max(0,min.z-z,z-max.z);
  const d=dx*dx+dz*dz;
  const level=d>215*215?3:d>105*105?2:overview||d>47*47?1:0;
  geo.setDrawRange(...plan.ranges[level]);
 };
}
