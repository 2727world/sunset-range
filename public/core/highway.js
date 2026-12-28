// Distances, elevation and the horizontal centreline are shared by the truck,
// the road mesh, the minimap, the signs and the recovery points. +Z is south.
const east={
 name:'白松湖线',code:'07 E',base:120,limit:125,end:884,
 stops:[[372,'松林驿站','PINE POST'],[839,'白松湖马场','LAKE RANCH']],
 bends:[[0,23,0],[101,23,0],[170,57,3.5],[264,-5,7],[343,24,5],[407,24,5],
  [476,63,2.7],[556,63,2.7],[646,-3,6],[738,46,3],[804,27,1],[884,27,1]]
};
const west={
 name:'红岩谷线',code:'07 W',base:105,limit:110,end:766,
 stops:[[-316,'风车粮仓','WINDMILL'],[-721,'红岩谷牧场','RED ROCK']],
 bends:[[0,23,0],[96,23,0],[178,-26,4.2],[226,-16,6],[283,19,5.9],[350,19,5.9],
  [428,-18,3],[490,5,5.2],[579,64,8],[681,11,4.5],[766,11,4.5]]
};
export const itineraries=[west,east];
export const trip=e=>e?east:west;
export const direction=e=>e?1:-1;
export const joinAt=e=>e?-12:4;
export const shoulder=9,highwayStart=63;
const ease=u=>u*u*(3-2*u);
// Piecewise Hermite heights keep the loading yards and bridge level. Sample
// once per metre so that physics and rendered triangle heights agree.
for(const road of itineraries){
 const {bends,end}=road;
 const path=road.path=[];let i=0;
 for(let m=0;m<=end;m++){
  if(m>bends[i+1][0])i++;
  const [a,y,h]=bends[i],[b,v,k]=bends[i+1],t=ease((m-a)/(b-a));
  const z=y+(v-y)*t,level=h+(k-h)*t,p=path[m-1];
  path.push({z,level,metres:p?p.metres+Math.hypot(1,z-p.z,level-p.level):0});
 }
}
function sample(x,key){
 const {path,end}=trip(x>0),m=Math.min(Math.abs(x),end);
 const a=Math.floor(m),t=m-a,v=path[a][key];
 return t?v+(path[a+1][key]-v)*t:v;
}
export const roadZ=x=>sample(x,'z');
export const roadY=x=>sample(x,'level');
export const chainage=x=>Math.sign(x)*sample(x,'metres');
export const slope=x=>(roadZ(x+.8)-roadZ(x-.8))/1.6;
export const offset=(x,z)=>z-roadZ(x);
export const streetLimit=x=>trip(x>0).end;
export const routeLength=e=>Math.round(Math.abs(chainage(trip(e).stops[1][0])-joinAt(e))+12.2);
export const bay=(e,i)=>{
 const [x]=trip(e).stops[i];
 return [x,roadZ(x)+direction(e)*4.9];
};
export function onExtension(x,z,r=0){
 return Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x)+r<streetLimit(x)-.1&&
  Math.abs(offset(x,z))+r*Math.hypot(1,slope(x))<shoulder-.13;
}
export function roadPose(x,east){
 const a=Math.atan2(direction(east),direction(east)*slope(x));
 return {x,z:roadZ(x),angle:a};
}
export function safeRoadX(route){
 const {east,step,x}=route,d=direction(east);
 const home=joinAt(east);
 if(step<2)return home;
 const stop=trip(east).stops[Math.min(step-2,1)][0];
 // Never advance the delivery by pressing rescue. At worst put the truck
 // back on the last stop, facing along the road and clear of either rail.
 const first=step===2?d*home:d*trip(east).stops[0][0];
 return d*Math.min(stop*d,Math.max(first,Number.isFinite(x)?x*d:first));
}
