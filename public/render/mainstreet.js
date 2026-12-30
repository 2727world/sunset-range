import {speakingPose} from '../voice.js';
import * as T from 'three';
import {pennant} from './pennant.js';
import {carpentry} from './carpentry.js';
import {blob,glow,makeHuman,radialMap} from './assets.js';
import {addresses,locals,goodNeighbor,streetFair} from '../core/community.js';
import {people,roll,clamp} from '../core/catalog.js';
import {street,crossings,trees,seats,lanterns,pedestrian} from '../core/street.js';

const ivory=0xffe8be,metal=0x364443,silver=0x9faeaa,dark=0x51332b,wood=0x925c37,oak=0xc58648,
 brick=0xa04731,gold=0xf2ae49,glass=0x426171,red=0xb63029;
const pi=Math.PI;
const hue=(base,k)=>new T.Color(base).multiplyScalar(k);
const palettes={
 // Clapboard colour, roof, upstairs floor height, gable pitch and trim.
 tom:[0xab4736,0x303b42,4.32,.51,ivory],
 jo:[0x94c0af,0x275859,5.95,.38,ivory],
 ben:[0xb4865c,0x39617c,6.58,0,0xe2d3aa],
 lyn:[0xe6cfaa,0x573930,6.13,0,0x914839],
 sam:[0x40938d,0xb63628,6.28,0,ivory],
 ida:[0x7e6986,0x453c4a,4.59,.44,0xf4d5b0],
 mae:[0x6a8153,0x414d37,4.29,.54,0xe6c790],
 ray:[0x9b5636,0x45565e,4.91,.32,ivory]
};
function windowBay(b,x,y,z,w,h,rim,inside,shutters=false){
 const {block,pane}=b;
 block(x,y,z,w+.23,h+.21,.134,0x463933);
 pane(x,y,z-.066,w,h,.058,inside);
 for(const k of [-1,1]){
  block(x+k*(w/2+.041),y,z-.135,.087,h+.16,.154,rim);
  block(x,y+k*(h/2+.041),z-.141,w+.25,.091,.18,rim);
  if(shutters){
   const u=x+k*(w*.5+.339);
   block(u,y,z-.039,.417,h+.14,.124,inside);
   for(let j=0;j<7;j++)block(u,y+(j-3)*h*.119,z-.121,.339,.083,.062,hue(inside,.61),.16);
  }
 }
 block(x,y,z-.119,.049,h,.1,rim);
 block(x,y+h*.136,z-.11,w,.055,.087,rim);
 block(x,y-h*.5-.139,z-.14,w+.44,.1,.29,hue(rim,.71));
}
function roof(b,x,z,h,w,d,slope,carpet,accent,trim){
 const {block}=b;
 if(!slope){
  block(x,h+.12,z,w+.21,.23,d+.23,accent);
  block(x,h+.314,z-d*.5,w+.28,.25,.41,trim);
  block(x,h+.53,z-d*.5,w+.12,.19,.23,accent);
  block(x,h+.698,z-d*.5,w+.4,.16,.55,trim);
  for(let i=0;i<14;i++)block(x+(.07*i-.455)*w,h-.136,z-d*.5-.16,.153,.245,.171,trim);
  return;
 }
 const rise=w*slope*.5,angle=Math.atan(slope);
 const length=(w/2+.31)/Math.cos(angle);
 for(let k=0;k<2;k++){
  const pz=z+(k?1:-1)*d*.494;
  const rows=Math.ceil(rise/.134);
  for(let j=0;j<rows;j++){
   block(x,h+(j+.5)*rise/rows-.054,pz,w*(1-j/rows),rise/rows+.013,.131,hue(carpet,.86+roll(j+14)*.14));
  }
 }
 for(const s of [-1,1]){
  const u=x+s*(w*.25+.155),y=h+rise*.5-.155*slope;
  block(u,y,z,length,.169,d+.68,accent,0,0,-angle*s);
  block(u,y-.014,z-d/2-.363,length,.241,.13,trim,0,0,-angle*s);
  for(let j=0;j<15;j++)block(u,y+.098,z-d/2-.107+j*(d+.212)/14,length,.057,.045,hue(accent,1.23),0,0,-angle*s);
 }
 block(x,h+rise+.11,z,.202,.144,d+.737,hue(accent,1.18));
}
function building(b,id,i){
 const {block,post,lit,span,lettering}=b;
 const {x,color,en}=locals[id],[wall,top,h,pitch,trim]=palettes[id];
 const z=street.front,w=Math.abs(x)===5?8.27:8.4;
 block(x,h/2,z+3.67,w,h,7.34,hue(wall,.69));
 block(x,.424,z+3.428,w+.14,.807,7.12,0x8b8070);
 const brickwork=id==='ben'||id==='lyn';
 if(!brickwork){
  for(let j=0;j<Math.ceil((h-.52)/.19);j++)block(x,.61+j*.19,z-.076,w,.201,.105,
   hue(wall,.856+.226*roll(i*83+j)),.113);
 }else{
  for(let j=0;j<Math.ceil((h-.62)/.205);j++){
   const y=.7+j*.205;
   if(y>2.96&&y<4.2)continue;
   for(let k=0;k<15;k++){
    const u=x+(k-7-.24*(j%2))*w/15;
    block(u,y,z-.035,w/15-.01,.194,.139,hue(wall,.67+.309*roll(i+j*32+k)));
   }
  }
 }
 roof(b,x,z+3.67,h,w,7.34,pitch,wall,top,trim);
 for(const s of [-1,1]){
  block(x+s*(w/2-.084),h*.5,z-.111,.193,h,.17,trim);
  if(pitch)block(x+s*3.327,2.84,z-.1,.159,3.79,.166,trim);
 }
 const chimney=h+(pitch?1.27:1.3);
 block(x+2.66,chimney-1.24,z+3.3,.832,2.48,.83,brick);
 for(let j=0;j<2;j++)block(x+2.66,chimney+j*.17,z+3.3,1.03-j*.12,.129,1.03-j*.12,j?metal:0xc46748);
 if(h>5){
  for(let j=-1;j<2;j++)windowBay(b,x+j*2.68,5.091,z-.108,1.268,1.16,trim,glass,id!=='sam');
  if(id==='sam'){
   block(x,4.205,z-.761,w,.177,1.65,trim);
   block(x,5.144,z-1.518,w,.107,.117,trim);
   for(let j=0;j<32;j++)block(x-w/2+.16+j*(w-.32)/31,4.681,z-1.498,.05,.891,.05,trim);
  }
 }else if(pitch){
  for(let j=0;j<6;j++)block(x,h+.256+j*.102,z-.132,1.19-.105*j,.078,.15,trim,.22);
 }
 // Garage roller shutters, a recessed entrance with brass pull and
 // transom, and a deep-painted frame behind the counter.
 const shop=id==='ben'||id==='ray';
 const d=x+(shop?2.71:.05);
 block(d,1.632,z-.153,1.542,2.727,.227,trim);
 block(d,1.616,z-.231,1.285,2.512,.144,hue(color,.52));
 windowBay(b,d,2.006,z-.296,.89,1.098,trim,0x334957);
 post(d+.471,1.285,z-.409,.061,.35,.074,gold);
 block(d,.857,z-.305,.989,.495,.065,color);
 if(shop){
  block(x-1.052,1.669,z-.145,5.46,2.71,.188,metal);
  for(let j=0;j<12;j++)block(x-1.052,.484+j*.217,z-.238,5.16,.207,.101,0x909592);
  for(let j=0;j<4;j++)windowBay(b,x-3.04+j*1.324,2.131,z-.309,1.057,.448,trim,0x385057);
 }else{
  for(const s of [-1,1]){
   windowBay(b,x+2.31*s,1.902,z-.172,2.292,1.729,trim,s===-1?glass:0x465668);
   for(let j=0;j<3;j++)block(x+2.31*s+(j-1)*.75,1.059,z-.371,.727,.153,.265,wood);
  }
 }
 // Coloured canvas on a timber frame casts a serrated shadow.
 const awning=['jo','lyn','ida','sam'].includes(id);
 const panels=awning?17:24;
 for(let j=0;j<panels;j++){
  const u=x+(j+.5-panels*.5)*(w/panels),c=awning?(j%2?trim:color):hue(top,.857+roll(j+54)*.26);
  block(u,3.204,z-1.538,w/panels+.003,.083,3.06,c,-.206);
  if(awning)block(u,2.778,z-3.037,w/panels,.225,.064,c);
 }
 for(const k of [-1,1]){
  const u=x+k*3.42;
  block(u,1.569,38.421,.209,2.952,.198,trim);
  block(u,.409,38.421,.331,.508,.313,metal);
  block(u,2.674,38.421,.291,.221,.269,trim);
  span([u,2.315,38.42],[u-k*.549,2.912,38.42],.12,trim,true);
  span([u,2.232,38.42],[u,3.101,39.34],.103,trim,true);
 }
 block(x,2.957,38.41,w,.203,.171,dark);
 const boardZ=id==='sam'?38.99:39.782;
 for(const k of [-1,1])span([x+k*2.35,3.668,z-.31],[x+k*2.35,3.668,boardZ],.111,metal,true);
 block(x,3.921,boardZ,6.63,1.187,.214,trim);
 lettering(x,3.921,boardZ-.116,6.489,1.064,en,color,'#fff3d3',pi,id==='lyn'||id==='tom'||id==='ida');
 for(let j=-2;j<=2;j++){
  const u=x+j*1.133;
  span([u,4.47,boardZ-.14],[u,4.61,boardZ-.457],.036,metal);
  post(u,4.583,boardZ-.458,.209,.069,.204,metal);
  lit(u,4.536,boardZ-.458,.133,.052,.123,0xffce73);
 }
}

function bouquet(b,x,y,z,seed,pot=true){
 const {post,taper,round,span}=b;
 if(pot){
  taper(x,y+.174,z,.438,.337,.438,0xba5131,pi);
  post(x,y+.346,z,.454,.091,.454,0xd86637);
  post(x,y+.391,z,.411,.02,.411,0x553622);y+=.38;
 }
 for(let j=0;j<9;j++){
  const a=j*2.4+seed,dx=Math.sin(a),dz=Math.cos(a);
  const col=[0xe65a36,0xffea94,0xe73846,0x925bd6][(j+seed)%4];
  const v=y+.259+roll(37*j+seed)*.156;
  span([x,y,z],[x+dx*.142,v,z+dz*.142],.017,0x627535);
  round(x+dx*.151,y+.17,z+dz*.159,.097,.369,.173,j%2?0x4d6b31:0x829636,.641,a);
  round(x+dx*.157,v,z+dz*.155,.134,.091,.111,col);
 }
}
function counter(b,id,i){
 const {block,post,round,ring,taper,lit,span,lettering}=b;
 const {x,color}=locals[id];
 const z=38.507;
 block(x,.173,39.561,8.628,.316,2.394,wood);
 for(let j=0;j<12;j++)block(x,.335,38.477+j*.188,8.55,.023,.18,hue(oak,.8+.279*roll(i+j)));
 block(x,.531,z,8.52,.13,.143,dark);
 block(x,1.072,z,8.52,.114,.157,dark);
 for(let j=0;j<28;j++)block(x+(j-13.5)*.303,.794,z,.094,.573,.089,ivory);
 block(x,.723,z-.027,3.949,.885,.28,hue(color,.86));
 for(let j=0;j<24;j++)block(x+(j-11.5)*.16,.716,z-.18,.15,.798,.085,hue(color,.702+roll(468+j)*.355));
 block(x,1.206,z-.064,4.26,.105,.652,oak);
 block(x,1.109,z-.313,4.023,.113,.094,wood);
 // Facing the pavement, the counter carries the numbered enamel plate
 // and the tools of the trade. A clear strip in the middle for greetings.
 const a=x+1.366,h=1.265,k=x-1.347;
 lettering(x,.766,z-.232,2.114,.398,'07   /   '+(101+i*2),0x263d3c);
 if(id!=='ben'&&id!=='tom')bouquet(b,x+2.636,.345,38.982,i+12);
 for(let j=0;j<3;j++)bouquet(b,x-2.829+j*.556,.345,38.791,j+i+4);
 if(id==='tom'){
  for(let j=0;j<3;j++){
   const u=x+2.652+(j===2?0:j?.349:-.349),y=.59+Math.floor(j/2)*.51;
   block(u,y,39.234,.669,.459,.693,0xc39137);
   for(const k of [-1,1])block(u+k*.228,y,39.234,.049,.473,.7,0x684427);
   for(let p=0;p<12;p++)block(u-.28+.05*p,y+Math.sin(p)*.026,38.888,.022,.291+roll(24+p)*.152,.013,0xe8bb53,0,0,p*.06);
  }
  taper(k,h+.19,z,.358,.38,.347,metal,pi);
  for(let j=0;j<18;j++){
   const u=k+(roll(j+1)-.5)*.45,v=z+(roll(j+62)-.5)*.26;
   const tip=h+.617+roll(j+86)*.194;
   span([k,h+.227,z],[u,tip,v],.013,gold);
   round(u,tip,v,.061,.191,.064,0xe6b447,0,0,k-u);
  }
 }else if(id==='jo'){
  block(k,h+.216,z,.664,.423,.291,ivory);
  for(const [w,d] of [[.077,.298],[.254,.074]])block(k,h+.223,z-.157,w,d,.023,red);
  for(const n of [-1,1])post(k+n*.098,h+.481,z,.039,.122,.042,metal);
  block(k,h+.551,z,.235,.044,.049,metal);
  for(let j=0;j<3;j++){
   const u=k+.455+.109*j;
   post(u,h+.103,z,.095,.204,.089,[0xb64e31,0x42967e,0x6177b3][j]);
   post(u,h+.21,z,.092,.041,.091,ivory);
   post(u,h+.087,z,.096,.069,.096,ivory);
  }
 }else if(id==='ben'){
  for(let j=0;j<4;j++)ring(x+2.693,.505+.274*j,39.26,1.092,1.092,1.44,0x1e2425,pi/2);
  block(k,h+.116,z,.624,.23,.295,brick);
  block(k,h+.275,z,.641,.097,.309,red);
  for(let j=0;j<2;j++)block(k,h+.066+.094*j,z-.156,.228,.023,.018,silver);
  for(let j=0;j<3;j++){
   const u=k+.423+j*.121;
   post(u,h+.06,z-.064,.115,.117,.113,metal);
   post(u,h+.136,z-.064,.084,.039,.086,silver);
  }
 }else if(id==='lyn'){
  for(let j=0;j<11;j++)block(k,h+.018+j*.023,z,.528,.021,.389,j%2?0xdfd1ad:0xf4e7c6,0,.133*Math.sin(j*3.8));
  for(let j=0;j<6;j++)block(k,h+.255,z-.132+j*.04,.417,.003,.022,metal);
  block(k+.539,h+.16,z,.247,.32,.209,0x326361);
  for(let j=0;j<5;j++)post(k+.467+j*.034,h+.35+.04*Math.sin(j),z,.019,.312,.019,j%2?red:gold,0,0,.29-.109*j);
 }else if(id==='sam'){
  block(k,h+.146,z,.571,.294,.41,0x994728);
  block(k,h+.306,z,.592,.082,.417,0xbc7e40);
  for(const n of [-1,1])block(k+n*.164,h+.17,z-.004,.055,.355,.431,metal);
  post(k+.47,h+.02,z,.261,.038,.26,dark);
  round(k+.47,h+.063,z,.205,.143,.204,gold);
  post(k+.47,h+.14,z,.077,.053,.074,metal);
 }else if(id==='ida'){
  block(k,h+.17,z,.477,.336,.248,metal);
  block(k,h+.311,z,.499,.089,.266,silver);
  block(k,h+.378,z,.216,.086,.16,metal);
  for(let j=0;j<5;j++)post(k,h+.158,z-.143-j*.026,.21-j*.012,.034,.21-j*.012,j===4?glass:j%2?silver:0x1a2026,pi/2);
  for(let j=0;j<4;j++){
   block(k+.386+.089*j,h+.014+j*.01,z,.237,.008,.268,ivory,0,(j-2)*.083);
   block(k+.389+.089*j,h+.019+j*.01,z+.014,.209,.008,.213,j%2?glass:wood);
  }
 }else if(id==='mae'){
  for(const n of [-1,1]){
   const u=k+n*.091;
   taper(u,h+.116,z,.127,.216,.126,0x324a33);
   post(u,h+.241,z,.097,.063,.095,metal);
  }
  block(k,h+.167,z,.2,.065,.065,metal);
  for(let j=0;j<3;j++)post(k+.497,h+.051+Number(j===2)*.081,z+(j===2?0:j?.05:-.05),.089,.597,.089,ivory,0,0,pi/2);
 }else{
  for(let j=0;j<3;j++){
   const u=k+(j===2?.082:j?.196:-.197),y=h+.126+(j===2?.257:0);
   block(u,y,z,.358,.251,.262,0xba7d44);
   block(u,y,z,.048,.256,.266,0xf7d092);
   block(u-.071,y,z-.137,.079,.06,.011,ivory);
  }
 }
 for(let j=0;j<3;j++)block(a,h+.022+j*.034,z-.047,.493,.032,.376,[dark,brick,0xdfcca1][j],0,-.043*j);
 post(a+.385,h+.108,z,.128,.213,.128,ivory);post(a+.385,h+.221,z,.139,.035,.139,color);
 // Frosted globe and a bracket cast in iron over each welcome sign.
 for(const s of [-1,1]){
  const u=x+3.418*s;
  span([u,2.353,38.378],[u,2.353,38.026],.047,metal);
  post(u,2.298,38.023,.284,.091,.283,metal);
  lit(u,2.142,38.023,.18,.225,.18,0xffce7d);
  post(u,2.021,38.023,.206,.051,.21,metal);
 }
}

function pavements(b){
 const {block,post,span,round,lit,taper}=b;
 for(const [x,r] of crossings){
  block(x,.002,16.34,r*1.23,.017,5.31,0xa88963);
  block(x,.002,29.552,r*1.23,.017,5.003,0xa88963);
  for(let i=0;i<11;i++)if(i!==5)block(x,.0321,19.7+i*.66,r*1.236,.01,.289,0xe2d4b2);
  for(const k of [-1,1]){
   block(x+k*r*.759,.03,23,.2,.007,6.602,0xddceb1);
   post(x+k*(r-.27),.503,32.36,.135,.878,.137,metal);
   for(let j=0;j<2;j++)post(x+k*(r-.27),.687+.151*j,32.36,.143,.084,.148,0xe8ae45);
  }
 }
 block(0,.0573,35.3,79,.116,6.619,0x776452);
 for(let i=0;i<54;i++){
  const x=-39.5+79*(i+.5)/54;
  for(let j=0;j<5;j++)block(x,.113,32.694+j*1.227,79/54-.014,.06,1.21,hue(0xb9a08a,.856+.202*roll(i*5+j)));
  block(x,.073,32.062,79/54-.017,.143,.126,0xbeb298);
 }
 // Picket gates mark the private yards between storefronts.
 const gaps=[-39.5,-29,-19,-9.5,0,9.5,19,29,39.5];
 for(const x of gaps){
  const wide=x===0||Math.abs(x)===19||Math.abs(x)===29,sign=Math.sign(x);
  const w=wide?1.828:1.16,u=Math.abs(x)>39?x-sign*.552:x;
  for(const y of [.58,1.041])block(u,y,38.501,w,.132,.113,wood);
  const n=wide?9:6;
  for(let j=0;j<n;j++){
   const v=u+((j+.5)/n-.5)*w,h=1.195+.101*Math.cos(pi*2*j/n);
   block(v,h*.5,38.414,.151,h,.117,ivory);block(v,h,38.414,.107,.107,.118,ivory,0,0,pi/4);
  }
 }
 for(const k of [-1,1]){
  for(let i=0;i<7;i++)block(street.end*k,.69,32.23+i,.157,1.38,.145,dark);
  for(const y of [.59,1.17])block(street.end*k,y,35.332,.089,.177,6.24,wood);
 }
 for(let i=0;i<trees.length;i++){
  const x=trees[i],z=32.89,h=3.442+roll(i+74)*1.92;
  block(x,.274,z,1.575,.288,1.53,0x997757);
  block(x,.432,z,1.386,.058,1.346,0x54402c);
  taper(x,h/2,z,.296,h,.311,0x634330);
  for(let j=0;j<8;j++){
   const a=j*2.4+i,r=.598+.702*roll(j+i*23),v=h-.347+roll(73*i+j)*1.11;
   const u=x+Math.sin(a)*r,d=z+Math.cos(a)*r;
   span([x,h*.51,z],[u,v,d],.094,0x603d27);
   for(let m=0;m<4;m++){
    const s=a+m*1.62;
    const col=new T.Color().setHSL(.156+roll(j*m+i*3)*.101,.45,.219+roll(i*13+m*41+j)*.239);
    round(u+.398*Math.sin(s),v+.723*roll(j*3+i+m),d+.407*Math.cos(s),1.23,1.541,1.31,col,s,0,j);
   }
  }
  for(let j=0;j<10;j++){
   const a=j*2.4;round(x+Math.sin(a)*.452,.531,z+Math.cos(a)*.407,.519,.393,.527,0x547136);
  }
 }
 for(const x of seats){
  for(const k of [-1,1]){
   for(const z of [32.25,32.761])post(x+k*1.07,.354,z,.103,.476,.101,metal);
   span([x+k*1.07,1.089,32.145],[x+k*1.07,.557,32.248],.087,metal,true);
   block(x+k*1.144,.758,32.473,.099,.108,.718,metal);
  }
  for(let j=0;j<4;j++){
   block(x,.609,32.266+.159*j,2.541,.089,.154,hue(oak,.85+.107*(j%2)));
   block(x,.684+j*.123,32.242-j*.026,2.541,.114,.086,hue(oak,.947+.097*(j%2)),-.186);
  }
 }
 for(const x of lanterns){
  taper(x,1.897,32.4,.143,3.614,.146,metal);
  post(x,.432,32.4,.248,.626,.248,metal);
  for(const y of [.219,.739,3.458,3.714])post(x,y,32.4,.33,.11,.328,metal);
  lit(x,4.012,32.4,.348,.564,.348,0xffcf7d);
  for(let k=0;k<4;k++)post(x+(k%2?.184:-.184),4.012,32.4+(k<2?.184:-.184),.049,.564,.047,metal);
  taper(x,4.359,32.4,.638,.161,.635,metal);round(x,4.557,32.4,.194,.298,.192,gold);
 }
}
function houses(b){
 const {post,span,block,taper}=b;
 for(let i=0;i<13;i++){
  const x=(i-6)*7.28,z=51.61+roll(i*777)*6.396,h=4.581+roll(87+i)*3.11;
  const color=[0xc97a50,0x6a9ca1,0xd0b487,0x924b3e,0x75815d][i%5];
  block(x,h/2,z,6.287,h,6.74,color);
  roof(b,x,z,h,6.287,6.74,.393+roll(i+4)*.17,color,i%2?brick:metal,ivory);
  for(const k of [-1,1])windowBay(b,x+k*1.49,h-1.22,z-3.41,1.106,1.106,ivory,glass);
  block(x+1.78,h+.47,z+2,.698,1.743,.701,brick);
  block(x+1.78,h+1.445,z+2,.921,.227,.923,wood);
 }
 // Grain bins on the west. The ranger's fire lookout and a water tower
 // rise over the roofs so they can be picked out from the pasture gate.
 for(const x of [-42,-37]){
  const h=x===-42?9.3:8.03;
  post(x,h/2,49,4.31,h,4.31,0xb1b7ab);
  for(let j=0;j<19;j++)post(x,j*h/19,49,4.372,.068,4.372,0x6b7c7b);
  for(let j=0;j<12;j++)post(x,h+j*.149,49,4.574-.359*j,.173,4.574-.359*j,metal);
 }
 for(const x of [21.42,-6.4]){
  const tower=x>0,z=tower?50:56,h=tower?11:9;
  for(let j=0;j<4;j++){
   const a=j*pi/2+pi*.25;
   const corner=(j,y)=>[x+Math.cos(j)*(2.86-y*.061),y,z+Math.sin(j)*(2.86-y*.061)];
   span(corner(a,0),corner(a,h),.201,wood,true);
   for(let k=0;k<3;k++){
    for(const n of [0,1])span(corner(a,h*(k+n)/3),corner(a+pi/2,h*(k+1-n)/3),.119,dark,true);
   }
  }
  block(x,h,z,4.87,.257,4.87,wood);
  if(tower){
   block(x,h+1.237,z,3.84,2.389,3.84,0x667749);
   for(let j=-1;j<=1;j++)windowBay(b,x+j*1.194,h+1.444,z-1.99,.944,.921,ivory,glass);
   roof(b,x,z,h+2.427,4.044,4.047,.37,0x667749,metal,ivory);
  }else{
   taper(x,h+1.713,z,4.69,3.334,4.659,0x985638,pi);
   for(let j=0;j<4;j++)post(x,h+.482+j*.843,z,3.674+j*.331,.121,3.674+j*.331,metal);
   for(let j=0;j<11;j++)post(x,h+3.433+j*.102,z,4.887-j*.427,.13,4.887-j*.427,metal);
  }
 }
}

function wisps(parent){
 const group=new T.Group();parent.add(group);
 const base=new T.SpriteMaterial({map:radialMap(),color:0xc9c9bf,transparent:true,depthWrite:false});
 for(let i=0;i<4;i++)for(let j=0;j<5;j++)group.add(new T.Sprite(base.clone()));
 return (t,dusk,wind)=>{
  for(let i=0;i<group.children.length;i++){
   const j=2*Math.floor(i/5),id=addresses[j],v=locals[id];
   const q=(t*.179+i*.2+j*.032)%1,h=palettes[id][2];
   const puff=group.children[i],r=.835+q*2.785;
   puff.position.set(v.x+2.66+q*q*(wind?7.89:2.61)+.166*Math.sin(q*9+j),h+1.93+q*(wind?1.928:4.074),43.99);
   puff.scale.set(r,r*1.065,1);puff.material.opacity=(.267+.12*dusk)*Math.sin(q*pi);
  }
 };
}
function lights(parent){
 const b=carpentry(parent);
 const glows=lanterns.map(x=>glow(parent,x,4.04,32.344,3.2,3.2,0xffbd58,.68));
 const fair=new T.Group();parent.add(fair);
 const fest=carpentry(fair);
 for(let i=0;i<addresses.length;i++){
  const x=locals[addresses[i]].x;
  for(let j=0;j<13;j++){
   const a=x-3.348+j*.558;
   const h=2.854-.37*Math.sin(pi*j/12);
   b.lit(a,h,37.915,.055,.079,.055,0xffcf72);
   if(j>0)b.span([a-.558,2.854-.37*Math.sin(pi*(j-1)/12),37.915],[a,h,37.915],.016,metal);
  }
 }
 for(let j=0;j<lanterns.length-1;j++){
  const u=lanterns[j],v=lanterns[j+1],n=Math.ceil((v-u)*1.77);
  const pos=k=>[u+(v-u)*k,3.549-.679*Math.sin(k*pi),32.4];
  for(let i=0;i<n;i++){
   const a=pos(i/n),[x,y,z]=a;
   fest.span(a,pos((i+1)/n),.024,metal);
   const c=[0xfad061,0xf56e39,0x67cea1,0xffeeaf][i%4];
   fest.lit(x,y-.127,z,.124,.219,.125,c);
   fest.block(x,y-.049,z,.145,.055,.168,metal);
  }
 }
 const bulbs=b.finish(),party=fest.finish();
 return (dusk,market)=>{
  bulbs.light(dusk);fair.visible=market;
  if(market)party.light(dusk);
  for(const g of glows){g.visible=dusk>.22;g.material.opacity=.65*dusk}
 };
}
// Full, jointed residents are only necessary a few storefronts away.
// Background bodies use one instanced silhouette set for the whole street.
function shopkeepers(parent,asset){
 const roster=Object.keys(people);
 const faces={},figures=[],coats=[0x394d63,0x3c7985,0x8e512c,0x7c3730,0x785037,0x456843,0x365470,0x7d3432];
 const count=addresses.length*5;
 const small=new T.InstancedMesh(new T.IcosahedronGeometry(.5,1),new T.MeshLambertMaterial(),count);
 small.frustumCulled=false;parent.add(small);
 const d=new T.Object3D(),tone=new T.Color();
 const visitors=addresses.map((id,i)=>{
  const v=locals[id],index=roster.indexOf(id);
  const medal=carpentry(parent);
  medal.block(v.x+2.666,2.513,38.461,.031,.568,.032,dark);
  medal.lit(v.x+2.666,2.122,38.397,.168,.59,.2,gold);
  medal.lit(v.x+2.666,2.122,38.397,.59,.168,.2,gold);
  for(const a of [-1,1])medal.lit(v.x+2.666,2.122,38.397,.145,.569,.2,gold,0,0,a*pi*.25);
  return {id,x:v.x,index,i,award:medal.finish().parts,z:street.keeper};
 });
 return (s,t,dt,person,low)=>{
  const day=s.state==='ranch',market=streetFair(s);
  let n=0;
  for(const a of visitors){
   const {x,z,id,index,i}=a;
   faces[id]=null;
   const met=goodNeighbor(s,id),distance=Math.hypot(person.x-x,person.z-z);
   a.award.lit.visible=a.award.block.visible=met;
   const away=!day&&(!market||s.today.line?.includes(id))||day&&s.minute>=1340;
   const closer=!away&&distance<(low?8.34:11.45);
   let h=figures[i];
   if(!closer&&h)h.root.visible=false;
   if(away||distance>59)continue;
   const work=(t*.526+i*3.673+1.18*s.day),near=distance<6.571;
   const goal=near?0:1.256*clamp(1.487*Math.sin(work),-1,1);
   const old=a.shift??goal;
   a.shift=old+clamp(goal-old,-dt*1.183,dt*1.183);
   const u=x+a.shift,z0=z+.181*Math.cos(work*1.31);
   const moving=dt?(a.shift-old)/dt:0;
   if(!closer){
    const o=street.deck;
    const detail=(offset,y,w,height,depth,color)=>{
     d.position.set(u+offset,o+y,z0);d.scale.set(w,height,depth);d.updateMatrix();
     small.setMatrixAt(n,d.matrix);small.setColorAt(n++,tone.setHex(color));
    };
    detail(0,1.205,.593,.814,.392,coats[index]);
    detail(0,1.648,.284,.387,.288,0xb97954);
    detail(0,1.791,.369,.143,.329,dark);
    for(const s of [-1,1])detail(s*.244,1.199,.138,.589,.151,coats[index]);
    continue;
   }
   if(!h){
    h=figures[i]=makeHuman(asset,index);parent.add(h.root);
    h.root.rotation.y=pi;
   }
   if(!h.root.visible)h.cycle=null;
   h.root.visible=true;h.root.position.set(u,street.deck+.021,z0);
   faces[id]=h.root.position;
   const yaw=near?pi-Math.atan2(person.x-u,z0-person.z):pi-clamp(moving,-1,1)*1.456;
   h.root.rotation.y+=(yaw-h.root.rotation.y)*(1-Math.exp(-dt*7.2));
   h.travel(t+i,dt,()=>street.deck+.021,false,0,true,near?0:.468);
   const r=h.rig;
   speakingPose(h,id,t);
   if(near){
    const wave=.5+.5*Math.cos(8.6*t),hi=Math.max(0,1-(t-(a.seen??t))/1.31);
    if(!a.seen)a.seen=t;
    r.ElbowR.rotation.x-=.668+hi*1.12;r.ArmR.rotation.x-=.915*hi;r.ArmR.rotation.z+=.583*hi;
    r.HandR.rotation.z=.636*(wave-.5)*hi;
    r.Face.rotation.x+=.055*Math.sin(t*4.33);
   }else{
    a.seen=null;
    const read=clamp(1-Math.abs(moving)*1.237,0,1);
    r.HandR.rotation.z=0;
    r.ElbowL.rotation.x-=read*(.88+Math.sin(2.31*t+i)*.29);
    r.ElbowR.rotation.x-=read*(.791+Math.cos(2.27*t+i)*.33);
    r.Face.rotation.x+=read*.29;
   }
  }
  small.count=n;small.visible=!!n;small.instanceMatrix.needsUpdate=true;
  if(small.instanceColor)small.instanceColor.needsUpdate=true;
  return faces;
 };
}
function footTraffic(parent,asset){
 const actors=[];
 return (s,t,dt,person,low,partners)=>{
  const busy=streetFair(s),n=s.minute>1319?0:busy?5:s.weather==='rain'?2:3;
  const bodies=[person,...partners.values()];
  for(let j=0;j<Math.max(n,actors.length);j++){
   let h=actors[j];
   const v=j<n&&pedestrian(j,t+31,s.day,bodies,n);
   const close=v&&Math.hypot(person.x-v.x,person.z-v.z)<(low?15.6:26);
   if(!close||!v.space){
    if(h)h.root.visible=false;
    continue;
   }
   if(!h){
    h=actors[j]=makeHuman(asset,3,true);parent.add(h.root);
    h.wear({face:[7,3,6,2,1][j],hat:[0,1,2,0,1][j],coat:[1,0,3,2,0][j]});
    h.rig.FieldKit.visible=false;h.rig.Bandana.visible=false;
    h.root.scale.multiplyScalar([.939,1.05,1.029,.964,1][j]);
   }
   const r=h.root;
   if(!r.visible)h.cycle=null;
   r.position.set(v.x,street.walk,v.z);r.rotation.y=v.yaw;r.visible=true;
   h.travel(t+j*.71,dt,()=>street.walk);
   h.rig.Face.rotation.y+=Math.sin(t*2.14+j)*.32*v.rest;
   h.rig.Face.rotation.x-=.06*v.rest;
  }
 };
}
export function mainStreet(scene,asset){
 const root=new T.Group();root.name='Route 7';scene.add(root);
 const b=carpentry(root);
 addresses.forEach((id,i)=>{building(b,id,i);counter(b,id,i)});
 houses(b);pavements(b);
 const paint=b.finish();
 for(const x of trees)blob(root,x,street.walk+.006,32.96,4.86,3.49,.69);
 const flags=addresses.map(id=>pennant(root,id,locals[id].x-3.33,2.86,37.574,1.134));
 const lamps=lights(root),smoke=wisps(root),residents=shopkeepers(root,asset),walk=footTraffic(root,asset);
 return (s,t,dt,person,low,partners)=>{
  root.visible=Math.abs(person.x)<147;
  if(!root.visible)return;
  const dusk=clamp((s.minute-934)/177,0,1);
  for(const flag of flags)flag(s,t);
  paint.light(dusk);lamps(dusk,streetFair(s));
  smoke(t,dusk,s.weather==='wind');
  const faces=residents(s,t,dt,person,low);
  walk(s,t,dt,person,low,partners);
  return faces;
 };
}
