import * as T from 'three';
import {node,mesh,box,disc,rim,mat,oval,cable} from './food.js';
import {blob,batchStatic,canvasMap} from './assets.js';
import {roll} from '../core/catalog.js';

const pi=Math.PI,tau=pi*2;
const enamel=mat(0xb32f21,.31,.35),dark=mat(0x6d211a,.42,.44),cream=mat(0xe8ce94,.38,.19);
const rubber=mat(0x211f19,.91),steel=mat(0x93948a,.31,.74),iron=mat(0x373b33,.52,.61);
const black=mat(0x171716,.68),brass=mat(0xcb8d3d,.36,.73),yellow=mat(0xef9e22,.33,.38);
const front=(p,x,y,z,r,h,m,n)=>{const o=disc(p,x,y,z,r,h,m,n);o.rotation.x=pi/2;return o};
const axle=(p,x,y,z,r,h,m,n)=>{const o=disc(p,x,y,z,r,h,m,n);o.rotation.z=pi/2;return o};
function wheel(root,x,z,rear){
 const r=rear?.49:.328,s=Math.sign(x),y=r+.019;
 const steering=node(root,x,y,z),tire=node(steering);
 if(!rear)tire.scale.setScalar(.67);
 const tread=node(tire);tread.rotation.z=pi/2;
 disc(tread,0,0,0,.463,.256,rubber,36);
 for(const sign of [-1,1]){
  rim(tread,0,.102*sign,0,.394,.072,rubber,36);
  rim(tread,0,.156*sign,0,.33,.021,rubber,36);
  for(let i=0;i<16;i++){
   const a=tau*i/16+(sign<0?.137:0);
   const block=node(tread);block.rotation.y=a;
   box(block,.0,.081*sign,.475,.064,.206,.069,rubber).rotation.z=.656*s*sign;
  }
 }
 axle(tire,0,0,0,.302,.334,cream,32);
 axle(tire,s*.177,0,0,.226,.041,enamel,30);
 axle(tire,s*.196,0,0,.145,.043,iron,24);
 axle(tire,s*.224,0,0,.091,.064,dark,24);
 for(let i=0;i<6;i++)axle(tire,s*.228,.118*Math.sin(i*tau/6),.118*Math.cos(i*tau/6),.016,.033,steel,6);
 batchStatic(tire,{all:true});return {steering,tire,y,rear};
}

function header(root){
 const lift=node(root,0,.24,1.369),body=node(lift);
 for(const x of [-.52,.52]){
  box(body,x,.022,-.428,.083,.082,.898,iron).rotation.x=.378;
  box(body,x,.106,-.34,.093,.092,.332,steel).rotation.x=.718;
  axle(body,x,.136,-.09,.061,.134,black);
 }
 box(body,0,.004,-.036,2.03,.21,.571,enamel,.052);
 box(body,0,.115,-.167,2.049,.061,.247,dark,.021);
 box(body,0,.101,.17,2.098,.062,.18,yellow,.018);
 box(body,0,-.08,.212,2.117,.043,.266,steel);
 for(let i=-13;i<=13;i++){
  const t=box(body,i*.076,-.084,.336,.056,.032,.195,iron);t.rotation.y=-.132;
 }
 for(const s of [-1,1]){
  box(body,s*1.016,.063,.061,.047,.269,.555,dark,.02);
  axle(body,s*1.041,.179,.195,.089,.063,steel,12);
  axle(body,s*1.072,.179,.195,.048,.012,iron,6);
  for(let j=0;j<4;j++)box(body,s*(.521+j*.119),.136,.174,.036,.008,.171,iron).rotation.y=.39;
 }
 batchStatic(body,{all:true});
 const reel=node(lift,0,.184,.185);
 axle(reel,0,0,0,.074,2.016,iron);
 for(let k=0;k<4;k++){
  const bar=node(reel);bar.rotation.x=tau*k/4;
  axle(bar,0,.172,0,.019,2,yellow,10);
  for(let j=-7;j<=7;j++)box(bar,j*.129,.19,.025,.014,.094,.017,steel).rotation.x=.24;
  for(const x of [-.933,0,.933])box(bar,x,.076,0,.034,.195,.033,iron);
 }
 batchStatic(reel,{all:true});
 return {lift,reel};
}
const company=()=>{
 const map=canvasMap(512,104,c=>{
  c.fillStyle='#f9e6ac';c.fillRect(0,0,512,104);c.fillStyle='#7d2116';c.font='bold 74px Georgia';
  c.textAlign='center';c.fillText('S R   4 0 0',256,77);
 });
 return new T.MeshStandardMaterial({map,roughness:.41});
};
function tractorShell(root){
 const p=node(root);
 box(p,0,.387,.205,.639,.247,1.815,iron,.043);
 box(p,0,.516,-.323,1.096,.127,1.086,black,.038);
 box(p,0,.878,.616,.753,.664,1.057,enamel,.107);
 box(p,0,1.144,.722,.796,.185,.942,enamel,.088);
 box(p,0,1.078,.65,.778,.063,1.049,cream,.016);
 for(const s of [-1,1]){
  box(p,s*.591,.93,-.574,.477,.119,.986,enamel,.055);
  box(p,s*.591,.866,-.574,.468,.03,.976,dark,.012);
  box(p,s*.568,1.019,-.93,.242,.122,.133,black,.025);
  box(p,s*.568,1.024,-1.006,.195,.074,.044,mat(0xe44210,.27),.022);
  box(p,s*.434,.256,.001,.261,.057,.443,steel,.018);
  for(let j=0;j<6;j++)box(p,s*.441,.287,-.146+j*.054,.231,.014,.016,rubber);
  box(p,s*.415,.713,.663,.079,.271,.595,iron,.021);
  for(let j=0;j<8;j++)box(p,s*.466,.716,.436+j*.065,.035,.247,.021,steel).rotation.x=.098;
  cable(p,[[s*.326,.428,-.357],[s*.407,.51,.072],[s*.48,.54,.46],[s*.471,.613,.506]],.027,black,13,6);
  box(p,s*.34,.824,-.711,.085,.659,.091,iron,.026);
  box(p,s*.405,.728,-.331,.046,.604,.051,steel,.012).rotation.x=.21;
  box(p,s*.405,.53,-.373,.085,.228,.095,rubber,.016).rotation.x=.21;
  oval(p,s*.405,1.016,-.268,.07,.065,.072,black);
 }
 const word=company();
 for(const s of [-1,1]){
  const mark=mesh(p,new T.PlaneGeometry(.472,.086),word,s*.382,.962,.68);mark.rotation.y=s*pi/2;
 }
 box(p,0,.881,1.155,.592,.391,.059,cream,.019);
 box(p,0,.881,1.19,.523,.348,.026,black);
 for(let i=-5;i<=5;i++)box(p,i*.044,.885,1.205,.017,.312,.026,steel);
 const lens=mat(0xffdb88,.18,.27);
 for(const s of [-1,1]){
  front(p,s*.291,1.12,1.177,.094,.119,iron);front(p,s*.291,1.12,1.236,.071,.035,lens);
 }
 box(p,0,.811,-.44,.558,.157,.514,black,.071);
 box(p,0,.858,-.417,.548,.094,.518,mat(0x592d1e),.043);
 box(p,0,1.049,-.705,.606,.442,.126,rubber,.054).rotation.x=-.16;
 box(p,0,1.058,-.771,.418,.104,.032,yellow,.016);
 const wheel=node(p,0,1.194,.064);wheel.rotation.x=-.52;
 disc(wheel,0,-.154,0,.037,.375,iron);
 rim(wheel,0,.056,0,.211,.021,black);disc(wheel,0,.056,0,.067,.061,steel);
 for(let i=0;i<3;i++){const spoke=node(wheel);spoke.rotation.y=i*tau/3;box(spoke,.116,.056,0,.205,.027,.033,black)}
 disc(p,.271,1.468,.782,.039,.563,iron);disc(p,.271,1.519,.782,.061,.292,steel);
 disc(p,.271,1.802,.782,.067,.021,black).rotation.z=-.21;
 box(p,0,.371,-1.007,.28,.19,.233,iron,.032);
 front(p,0,.38,-1.112,.067,.113,brass);
 blob(p,0,.025,.124,2.32,3.96,.79);
 batchStatic(p,{all:true});
}
function chaff(root){
 const pieces=new T.InstancedMesh(new T.BoxGeometry(.012,.093,.018),mat(0xcfa34c),96);
 root.add(pieces);pieces.frustumCulled=false;
 const tmp=new T.Object3D();
 return (t,on)=>{
  pieces.visible=on;if(!on)return;
  for(let i=0;i<96;i++){
   const q=(roll(i*19)+t*1.72)%1;
   tmp.position.set((roll(i*31)-.5)*2.24,.27+(.18+roll(i*4)*.54)*Math.sin(Math.PI*q),1.66-q*2.95);
   tmp.rotation.set(q*10,i*2.81,q*3.15);tmp.scale.setScalar(.51+roll(i*2)*.49);
   tmp.updateMatrix();pieces.setMatrixAt(i,tmp.matrix);
  }
  pieces.instanceMatrix.needsUpdate=true;
 };
}
export function tractor(parent){
 const root=node(parent);
 tractorShell(root);
 const tires=[];
 for(const s of [-1,1])tires.push(wheel(root,s*.593,-.547,true),wheel(root,s*.537,.83,false));
 const {lift,reel}=header(root);
 const flurry=chaff(root);
 let spun=0,residue=0;
 return {root,drive(x,z,yaw,speed,steer,low,cut,dt,t,motion){
  root.visible=true;root.position.set(x,0,z);root.rotation.y=yaw;
  if(motion)spun+=speed*dt;
  for(const w of tires){
   w.tire.rotation.x=spun/w.y;
   if(!w.rear)w.steering.rotation.y=steer*-.34;
  }
  lift.position.y+=( (low?.151:.374)-lift.position.y)*(motion?1-Math.exp(-dt*13):1);
  lift.rotation.x=low?.029:-.081;
  if(low&&motion)reel.rotation.x+=dt*9.3;
  residue=cut?.475:Math.max(0,residue-dt);
  flurry(t,residue>0&&motion);
 }};
}
