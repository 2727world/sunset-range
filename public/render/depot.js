import * as T from 'three';
import {carpentry} from './carpentry.js';
import {products} from '../core/freight.js';
import {direction,roadY} from '../core/highway.js';
import {roll} from '../core/catalog.js';

const cream=0xf6dcb2,red=0xa63e28,iron=0x374346,wood=0x81512c,brown=0x502d23,
 oak=0xc8924b,teal=0x295e59,glass=0x375865,steel=0x98a5a5,gold=0xf9ad34;
const pi=Math.PI;
const tones={dairy:0x2b7275,apple:0x973229,sky:0x364973,inn:0x984523,quarry:0xb46a1c,kiln:0xa34c31,hall:0x86504a,rodeo:0x783823};
function slates(b,x,z,h,w,d,pitch,color,edge){
 const {block}=b;
 const a=Math.atan(pitch),rise=(w*.5+.29)*pitch,len=(w*.5+.29)/Math.cos(a);
 const n=Math.ceil(rise/.169);
 for(let i=0;i<n;i++){
  const y=h+i*rise/n;
  block(x,y,z-d*.5,w*(1-i/n),rise/n+.02,.135,edge);
  block(x,y,z+d*.5,w*(1-i/n),rise/n+.02,.135,edge);
 }
 for(const s of [-1,1]){
  const u=x+s*(w/4+.145),y=h-.28*pitch+rise*.5;
  block(u,y,z,len,.234,d+.66,color,0,0,-s*a);
  block(u,y,z-.5*d-.37,len,.286,.146,edge,0,0,-s*a);
  for(let j=0;j<16;j++)block(u,y+.146,z-.5*d-.092+j*(d+.19)/15,len,.085,.072,color,0,0,-s*a);
 }
}
function panes(b,x,y,z,w,h){
 b.block(x,y,z,w+.17,h+.23,.117,cream);
 b.pane(x,y,z-.06,w,h,.069,glass);
 b.block(x,y+.16,z-.13,w,.078,.079,cream);
 b.block(x,y,z-.13,.081,h,.087,cream);
}
function boxCrate(b,x,y,z,c){
 b.block(x,y+.433,z,1.02,.86,.91,c);
 for(const k of [-1,1])b.block(x+k*.328,y+.443,z,.064,.918,.947,iron);
 b.block(x,y+.426,z-.457,.479,.261,.028,cream);
}
function receivingBay(b,p){
 const {block,post,lit,span,lettering}=b;
 const tint=tones[p.landmark];
 block(0,.132,2.33,20.871,.381,4.761,0x767471);
 for(let j=-7;j<=7;j++)block(j*1.371,.361,1.816,1.349,.083,3.611,0x8e8071);
 for(const k of [-1,1]){
  const u=k*5.59;
  post(u,.935,.614,.286,1.126,.286,0xc26c2b);
  for(const y of [.781,1.243])post(u,y,.614,.296,.144,.296,cream);
  for(let n=0;n<3;n++)boxCrate(b,k*(5.362+n%2*1.122),.427+Math.floor(n/2)*.907,1.883,n===1?tint:oak);
  block(k*6.71,.042,-4.278,.206,.032,7.045,gold);
  for(const s of [-1,1])block(k*5.371,.042,-4.278+s*3.408,2.808,.031,.151,gold);
  for(let n=0;n<4;n++)block(k*(4.023+n*.611),.042,-4.278,.183,.034,6.266,gold,0,k*.157);
 }
 // The double-sided blade sign can be read from either approach.
 post(-8.91,2.513,1.142,.227,4.989,.228,iron);
 block(-8.91,4.057,1.221,.232,1.729,3.992,cream);
 for(const s of [-1,1])lettering(-8.91+s*.126,4.057,1.222,3.876,1.641,p.code,tint,'#fff0c4',s*pi/2);
 for(const k of [-1,1]){
  post(k*3,2.271,.692,.191,3.874,.191,wood);
  span([k*3,3.416,.691],[k*3,4.177,2.395],.174,wood,true);
  for(let j=0;j<2;j++)lit(k*(2.095+j*.617),3.924,1.339,.341,.062,.346,0xffce8d);
 }
 block(0,4.168,2.466,7.155,.175,3.938,iron,-.077);
 block(0,4.691,.658,7.633,1.734,.201,cream);
 lettering(0,4.687,.539,7.48,1.599,p.sign,tint,'#ffedc4',pi);
 for(let i=-3;i<=3;i++){
  block(i,5.641,.654,.117,.327,.155,iron);
  post(i,5.839,.525,.359,.098,.361,iron);
  lit(i,5.751,.461,.221,.068,.227,0xffc85d);
 }
 const stripe=products[p.kind].color;
 for(let j=-3;j<=3;j++)block(j*.823,.229,-.072,.553,.193,.051,j%2?stripe:cream,0,0,-.08);
}
function store(b,p,h=5.04){
 const {block}=b,wall=tones[p.landmark];
 block(0,h/2,8.55,15.3,h,9.5,wall);
 for(let j=0;j<48;j++)block((j-23.5)*.316,h*.5,3.769,.119,h,.121,new T.Color(wall).multiplyScalar(1.15));
 block(0,.536,8.392,15.63,.855,9.461,0x746858);
 for(const k of [-1,1]){
  block(k*7.441,h*.5,3.598,.287,h,.279,cream);
  block(k*1.423,2.172,3.64,2.639,3.461,.159,wood);
  for(let j=0;j<6;j++)block(k*1.423,1.123+j*.477,3.526,2.527,.413,.102,j%2?wood:0x97623b);
  for(const a of [-1,1])block(k*1.423,2.172,3.44,3.734,.164,.11,cream,0,0,a*.918);
  panes(b,k*5.32,2.554,3.562,2.463,1.832);
  if(h>6)for(let j=0;j<2;j++)panes(b,k*(1.851+j*3.744),h-1.716,3.572,2.363,1.864);
 }
 slates(b,0,8.55,h,15.3,9.5,.282,iron,wall);
}
function dairy(b){
 const {post,taper,block,span}=b;
 for(const x of [-11,10.85]){
  const h=x>0?8.716:11.833;
  post(x,h*.5,8.25,4.536,h,4.536,steel);
  for(let j=0;j<14;j++)post(x,.29+j*(h-.67)/13,8.25,4.592,.089,4.592,iron);
  for(let j=0;j<12;j++)taper(x,h+.139*j,8.25,4.567-j*.363,.213,4.567-j*.363,teal);
  for(const s of [-1,1])post(x+s*.462,h*.48,5.924,.076,h,.076,iron);
  for(let j=0;j<24;j++)block(x,j*h/24,5.914,.949,.094,.087,iron);
  span([x,h-.541,8.23],[x*.579,h-.541,8.23],.242,iron);
  post(x*.579,h/2+2.02,8.22,.244,h-5.117,.244,iron);
 }
 for(let i=0;i<8;i++){
  const u=2.365+(i%4)*.449,z=1.429+Math.floor(i/4)*.526;
  post(-u,.782,z,.386,.711,.386,steel);
  taper(-u,1.186,z,.383,.147,.383,steel);
  post(-u,1.318,z,.277,.162,.277,iron);
  post(-u,.97,z,.401,.153,.401,teal);
 }
}
function orchard(b){
 const {post,round,span,block}=b;
 for(const d of [-1,1])for(let j=0;j<6;j++){
  const u=d*(8.622+(j%2)*3.53),v=4.87+Math.floor(j/2)*4.804;
  post(u,1.764,v,.384,3.676,.388,wood);
  for(let k=0;k<9;k++){
   const a=k*2.4+j,r=1.211*(1-k/12);
   const x=u+Math.sin(a)*r,z=v+Math.cos(a)*r,y=2.73+.27*k;
   span([u,1.957,v],[x,y,z],.097,wood);
   round(x,y,z,2.577,1.823,2.242,k%2?0x54772d:0x8c9b3f,a,k);
   for(let n=0;n<3;n++)round(x+Math.sin(a+n*.7),y-.323+n*.13,z+Math.cos(a+n*.7),.291,.317,.291,n?0xba3623:0xe9a02a);
  }
 }
 for(let i=0;i<5;i++){
  const u=-2.38+i*1.16;
  boxCrate(b,u,.391,1.338,oak);
  for(let j=0;j<12;j++)round(u+(j%4-1.5)*.212,1.312,1.152+Math.floor(j/4)*.21,.219,.229,.225,j%2?0xd04822:0xca3123);
 }
 for(let j=-7;j<=7;j++)block(j,3.695,2.414,.991,.201,2.899,j%2?0xffda9c:0xc64227,-.119);
}
function telescope(b){
 const {block,post,round,span}=b;
 post(0,3.322,9.358,13.018,6.728,13.018,0x7c898e);
 for(let i=0;i<4;i++)post(0,2.79+i*1.277,9.357,13.286,.37,13.286,i===3?iron:0x445574);
 round(0,6.781,9.357,13.201,12.942,13.201,0xc2c8c0);
 for(let i=0;i<16;i++){
  const a=i*pi/16;
  block(0,6.79+Math.sin(a)*6.506,9.357+Math.cos(a)*6.484,2.672,1.423,.489,iron,-a);
 }
 span([0,9.82,6.859],[0,15.173,1.898],1.451,0x506274);
 span([0,14.687,2.348],[0,15.476,1.621],1.818,cream);
 span([0,15.421,1.661],[0,15.537,1.556],1.411,glass);
 for(const u of [-8.203,8.203]){
  post(u,3.022,6.61,.461,6.032,.461,steel);
  round(u,6.343,6.61,4.556,.642,4.556,cream,.56,.26);
  span([u,6.339,6.6],[u,8.149,7.53],.111,iron);
 }
}
function inn(b){
 const {block,post,span,lit}=b;
 // Stone chimney, interlocking log ends and an upstairs lookout.
 block(5.81,5.433,9.76,1.898,10.927,1.968,0x746456);
 for(let j=0;j<7;j++)block(5.83,8.533+j*.388,9.745,2.062,.21,2.118,0x8e7965);
 block(5.83,11.138,9.745,2.168,.282,2.219,brown);
 block(0,4.411,2.617,14.633,.297,2.52,wood);
 for(let j=-10;j<=10;j++)if(Math.abs(j)>5){
  post(j*.681,4.972,1.392,.081,.979,.081,oak);
 }
 block(0,5.513,1.384,14.522,.166,.163,wood);
 for(const s of [-1,1]){
  for(let j=0;j<18;j++)post(s*7.561,.27+j*.416,8.34,.421,10.234,.421,j%2?wood:oak,pi/2);
  for(let i=0;i<3;i++){
   const u=s*(3.91+i*1.451);
   post(u,3.925,1.411,.289,7.648,.283,brown);
   span([u,3.223,1.461],[u+s*.87,4.258,1.461],.183,wood,true);
   lit(u,3.372,1.192,.286,.423,.233,0xffbf55);
   block(u,3.638,1.181,.387,.126,.311,iron);
  }
 }
 block(0,7.591,2.477,14.895,.229,3.387,iron,-.211);
 for(const s of [-1,1])for(let i=0;i<3;i++){
  const u=s*(9+i*1.634),z=6.221+i%2*5.554;
  const h=8.91+roll(i+7*s)*4.301;
  post(u,h*.5,z,.499,h,.499,brown);
  for(let k=0;k<6;k++){
   const w=(1-k*.151)*5.287;
   b.taper(u,h*(.37+k*.114),z,w,h*.224,w,[0x234838,0x30573d,0x44663d][(k+i)%3]);
  }
 }
}
function quarry(b){
 const {block,post,span,round}=b;
 // Gravity chute on trusses, feed belt with visible rollers.
 for(const k of [-1,1])for(const j of [-1,1]){
  const z=9.227+j*2.178;
  block(10.763+k*1.762,5.138,z,.296,10.231,.296,iron);
  for(let h=0;h<2;h++)block(10.737,2.423+h*4.635,z,5.786,.174,.179,iron,0,0,k*.909);
 }
 block(10.76,9.373,9.236,4.438,2.528,5.098,0x99602b);
 for(const z of [6.679,11.789]){
  for(let j=-2;j<=2;j++)block(10.76+j*.934,9.384,z,.178,2.566,.117,gold);
  span([-11,5.428,z],[10.724,12.293,z],.361,iron,true);
  span([-11,6.282,z],[10.724,13.147,z],.215,gold,true);
  for(let j=0;j<20;j++)block(j*1.126-10.853,5.91+j*.355,z,.108,1.012,.093,iron);
 }
 block(-.11,8.858,9.188,22.938,.353,4.913,iron,0,0,.306);
 for(let j=0;j<27;j++){
  const x=-10.56+j*.786,y=5.828+j*.246;
  post(x,y,9.213,.455,5.36,.455,steel,pi/2);
  round(x,y+.371,9.54+roll(j*7),.994,.655,1.352,0x756453,j*.674);
 }
 for(let j=0;j<23;j++){
  const a=roll(j*64)*5.926;
  round(-11+Math.cos(a)*2.77,roll(j*32)*2.451,8+Math.sin(a)*3.1,4.2,3.3,4.546,j%2?0x655b52:0x88796e,.316*j,j*2.1);
 }
}
function kiln(b){
 const {post,round,taper,lit,block,ring}=b;
 for(const s of [-1,1]){
  const u=s*10.244,z=7.947;
  post(u,2.038,z,4.621,4.134,4.621,brown);
  round(u,3.764,z,4.96,4.891,4.96,red);
  taper(u,7.553,z,2.02,4.397,2.02,red);
  for(let j=0;j<14;j++)post(u,.241+j*.289,z,4.703,.239,4.703,j%2?0x99523d:0xa3502f);
  for(let j=0;j<11;j++)post(u,5.773+j*.391,z,2.131-j*.056,.138,2.131-j*.056,brown);
  post(u,9.785,z,1.824,.296,1.824,iron);
  block(u,1.347,z-2.281,1.635,2.34,.399,brown);
  lit(u,1.228,z-2.495,1.273,2.061,.051,0xff6826);
  for(let i=-2;i<=2;i++)block(u+i*.255,1.227,z-2.542,.068,2.104,.064,iron);
 }
 for(let j=-4;j<=4;j++){
  const u=.557*j,z=1.181,c=[0x568680,0xe7ab67,0xbc522d][Math.abs(j)%3];
  round(u,.746,z,.49,.652,.485,c);
  post(u,1.067,z,.236,.244,.236,c);
  ring(u,1.179,z,.329,.329,.289,cream,pi/2);
  for(const s of [-1,1])ring(u+s*.201,.966,z,.195,.283,.23,c);
 }
}
function hall(b){
 const {block,post,ring,span,taper,round}=b;
 for(const k of [-1,1])for(let j=0;j<3;j++){
  const u=k*(4.123+j*1.371);
  post(u,3.972,2.584,.477,7.248,.477,cream);
  for(const h of [.84,7.145])post(u,h,2.584,.725,.457,.725,cream);
 }
 block(0,7.616,2.78,15.432,.61,2.771,cream);
 block(0,10.107,7.067,4.525,7.913,4.521,0xab6245);
 for(const y of [10.66,13.915])block(0,y,7.067,4.988,.327,4.983,cream);
 for(const k of [-1,1]){
  block(k*2.124,12.228,4.862,.234,3.433,.244,cream);
  for(let j=-1;j<=1;j++){
   block(k*2.299,12.25,7.066+j*1.27,.115,1.648,.956,cream);
   b.pane(k*2.356,12.25,7.066+j*1.27,.065,1.475,.822,glass);
  }
 }
 for(let j=0;j<8;j++)block(0,14.29+j*.36,7.06,5.12-j*.663,.443,5.12-j*.663,teal);
 post(0,17.233,7.062,.117,1.487,.117,iron);
 round(0,17.943,7.06,.413,.462,.413,gold);
 post(0,12.274,4.769,2.563,.25,2.563,cream,pi/2);
 ring(0,12.274,4.602,2.72,2.72,1.23,iron);
 for(let j=0;j<12;j++)block(Math.sin(j*pi/6)*.927,12.274+Math.cos(j*pi/6)*.927,4.548,.092,.187,.069,iron,0,0,-j*pi/6);
 span([0,12.274,4.515],[.609,12.662,4.515],.114,iron,true);
 span([0,12.274,4.51],[-.521,12.716,4.51],.103,iron,true);
 for(const u of [-9.327,9.327])for(let j=0;j<6;j++)taper(u,1+j*1.165,5.228,2.309-.311*j,2.1,2.309-.311*j,0x5f6b37);
}
function rodeo(b){
 const {block,post,span,lettering}=b;
 for(const k of [-1,1]){
  for(let j=0;j<=6;j++){
   const u=k*(3.875+j*1.582);
   post(u,1.733,4.216,.24,3.471,.24,wood);
   if(j<6)for(const h of [1.102,1.863,2.625])block(u+k*.791,h,4.211,1.637,.206,.159,cream);
  }
  for(let j=0;j<9;j++){
   const u=k*7.288,z=6.6+j*.865,h=.861+j*.595;
   block(u,h*.5,z,11.953,h,.722,wood);
   block(u,h+.11,z,12.163,.208,.781,j%3?red:cream);
   if(j>4)for(const s of [-1,1])block(u+s*5.626,h+.626,z,.099,1.136,.1,iron);
  }
  for(const s of [-1,1])post(k*7.364+s*5.587,4.163,9.974,.264,8.39,.264,wood);
  block(k*7.349,8.442,10.112,12.566,.234,9.63,red,.019);
  for(let j=0;j<13;j++)block(k*7.349,8.575,5.68+j*.741,12.492,.083,.166,j%2?cream:gold,.019);
  post(k*5.005,4.147,3.55,.177,8.532,.177,iron);
  span([k*5.005,8.33,3.55],[0,6.953,3.55],.07,iron);
  for(let j=0;j<8;j++)block(k*(.329+j*.619),6.833+j*.17,3.55,.317,.317,.076,[teal,cream,red,gold][j%4],0,0,.78);
 }
 lettering(0,5.23,6.205,11.749,1.774,'BUCKING   •   1934',red,'#ffe9b9',pi,true);
}
const landmarks={dairy,apple:orchard,sky:telescope,inn,quarry,kiln,hall,rodeo};
export function branchDepot(root,p){
 const site=new T.Group();root.add(site);
 site.position.set(p.x,roadY(p.x),p.z+direction(p.east)*9.15);
 site.rotation.y=p.east?0:pi;
 const b=carpentry(site);
 receivingBay(b,p);
 if(!['rodeo','sky'].includes(p.landmark))store(b,p,['hall','inn'].includes(p.landmark)?7.654:5.04);
 landmarks[p.landmark](b);
 return b.finish();
}
