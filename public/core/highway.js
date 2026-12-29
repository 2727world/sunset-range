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

// Six side roads peel away from Route 7 and merge back into it. Each
// strip shares the valley floor at a given easting, including on the
// approaches. No bridge is hidden below a second drivable surface.
export const sideRoads=[
 {id:'dairy',east:true,side:-1,code:'12',name:'桦林奶场路',from:106,to:321,
  via:[[135,10,-1.063],[184,-44,0],[218,-44,0],[256,-33,.49],[286,-15,.713]]},
 {id:'cider',east:true,side:1,code:'18',name:'蜜苹果园路',from:139,to:337,
  via:[[186,89,.517],[219,94,0],[254,94,0],[299,55,-1.3]]},
 {id:'alpine',east:true,side:-1,code:'33',name:'松岭观星道',from:558,to:810,
  via:[[589,18,-1.97],[630,-47,0],[661,-47,0],[688,-34,.03],[720,-44,0],[747,-44,0],[779,-6,1.484]]},
 {id:'kiln',east:false,side:1,code:'21',name:'陶谷河湾路',from:99,to:279,
  via:[[128,41,1.18],[177,77,.217],[192,78,0],[223,78,0],[251,43,-1.54]]},
 {id:'mine',east:false,side:-1,code:'44',name:'深峡采石道',from:106,to:281,
  via:[[139,-30,-1.987],[172,-78,0],[201,-78,0],[243,-36,1.858]]},
 {id:'mesa',east:false,side:1,code:'61',name:'琥珀高原路',from:365,to:682,
  via:[[394,29,1.45],[435,82,0],[468,82,0],[508,60,-.04],[546,90,1.04],[581,110,0],[613,110,0],[649,54,-2.016]]}
];
// Opposite valleys use the same level platform where two bays are
// closer together than their ramp lengths (centre, half-flat length).
const apron=[[218,33],[646,16],[734,16],[-198,27],[-451,16],[-597,16]];
export const link=id=>sideRoads.find(f=>f.id===id);
const corridors=new Map();
const datum=x=>{
 const y=sample(x,'level');
 for(const [cx,half] of apron){
  const distance=Math.abs(x-cx)-half;
  if(distance<32)return y+ease(1-Math.max(0,distance)/32)*(sample(cx,'level')-y);
 }
 return y;
};
function hermite(a,b,t){
 const u=(t-a[0])/(b[0]-a[0]);
 const p=u*u,q=1-u;
 return (1-ease(u))*a[1]+ease(u)*b[1]+(b[0]-a[0])*(u*q*q*a[2]-p*q*b[2]);
}
for(const e of [true,false]){
 const d=direction(e),road=trip(e);
 const levels=road.path.map((v,m)=>datum(m*d));
 for(let i=0;i<levels.length;i++){
  const v=road.path[i];v.level=levels[i];
  if(i){
   const prev=road.path[i-1];
   v.metres=prev.metres+Math.hypot(1,v.z-prev.z,v.level-prev.level);
  }
 }
}
for(const route of sideRoads){
 const {east,from,to,via,side}=route,d=direction(east);
 const end=m=>[m,roadZ(d*m),slope(d*m)*d];
 const stops=[end(from),...via,end(to)];
 route.fromAt=Math.abs(chainage(d*from));
 const path=route.path=[];let i=0;
 for(let m=from;m<=to;m++){
  if(m>stops[i+1][0])i++;
  const x=d*m,center=roadZ(x),y=roadY(x);
  const z=center+side*Math.max(0,side*(hermite(stops[i],stops[i+1],m)-center));
  const p=path.at(-1);
  path.push({z,metres:p?p.metres+Math.hypot(1,z-p.z,y-roadY(x-d)):0});
  for(const k of [Math.floor(x),Math.floor(x)-1]){
   if(!corridors.has(k))corridors.set(k,[]);
   if(!corridors.get(k).includes(route))corridors.get(k).push(route);
  }
 }
 route.extra=path.at(-1).metres-Math.abs(chainage(d*to)-chainage(d*from));
}
const empty=[];
export const linksAt=x=>corridors.get(Math.floor(x))||empty;
export function branchValue(f,x,key='z'){
 const a=Math.min(f.to-f.from,Math.max(0,Math.abs(x)-f.from)),m=Math.floor(a),r=a-m;
 return r?f.path[m][key]*(1-r)+f.path[m+1][key]*r:f.path[m][key];
}
export const withinLink=(f,x)=>f&&f.east===(x>0)&&Math.abs(x)>=f.from&&Math.abs(x)<=f.to;
export const laneZ=(f,x)=>withinLink(f,x)?branchValue(f,x):roadZ(x);
export const laneSlope=(f,x)=>(laneZ(f,x+.8)-laneZ(f,x-.8))/1.6;
export function nearestLane(x,z){
 let road=null,near=Math.abs(z-roadZ(x));
 for(const f of linksAt(x)){
  if(!withinLink(f,x))continue;
  const gap=Math.abs(z-branchValue(f,x));
  if(gap<near){road=f;near=gap}
 }
 return road;
}
export function widthsAt(x){
 const center=roadZ(x);
 let low=0,high=0;
 for(const f of linksAt(x)){
  const delta=laneZ(f,x)-center;
  if(f.side>0)high=delta;else low=delta;
 }
 return [low,high];
}
// The two outside rails are continuous. A grassy centre island starts
// only after the shoulders fully separate. Radius includes a corner margin.
export function onCounty(x,z,r=0){
 if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)+r>=streetLimit(x)-.1)return false;
 const c=roadZ(x),u=z-c;
 if(Math.abs(u)+r*Math.hypot(1,slope(x))<shoulder-.13)return true;
 for(const f of linksAt(x)){
  if(f.side*u<0||!withinLink(f,x))continue;
  const v=branchValue(f,x);
  if(Math.abs(z-v)+r*Math.hypot(1,laneSlope(f,x))<shoulder-.13)return true;
  if((v-z)*f.side>0&&Math.abs(c-v)<2*shoulder)return true;
 }
 return false;
}
export const countyNorth=-113,countySouth=143;
