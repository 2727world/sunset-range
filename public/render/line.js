import * as T from 'three';
import {mat,node,mesh,box,oval,disc,rim,cable,lathe,ingredient,tinyTexture} from './food.js';
import {tex,canvasMap,batchStatic,glow} from './assets.js';
import {roll,clamp} from '../core/catalog.js';
import {commonGLSL} from './valley.js';

const pi=Math.PI;
export const pads=[[-.98,.021,-.51],[0,.021,-.51],[.98,.054,-.51],[-1,-.022,.68],[0,.05,.67],[1,-.027,.68]];
const black=mat(0x1d1d1e,.36,.46),steel=mat(0xc3c7c9,.32,.81),brass=mat(0xd2a459,.43,.8),red=mat(0xad271f,.27,.2);
const shine=mat(0xd6dce1,.18,.93);
function texturedMetal(col,rough=.41,metal=.82) {
 return new T.MeshStandardMaterial({color:col,roughness:rough,metalness:metal,bumpMap:tinyTexture('iron'),bumpScale:.00061});
}
function wood(color=0xc88657){
 return new T.MeshStandardMaterial({color,map:tex('wood_table'),normalMap:tex('wood_table_n'),normalScale:new T.Vector2(.64,.64),roughness:.59});
}
function stamp(parent,word,x,y,z,w,h,ink='#ffebc7',flat=false){
 const map=canvasMap(512,128,c=>{
  c.font='82px Anton, Impact, sans-serif';c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';c.fillText(word,256,65,486);
 });
 const m=new T.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:.58});
 const o=mesh(parent,new T.PlaneGeometry(w,h),m,x,y,z);
 o.castShadow=false;if(flat)o.rotation.x=-pi/2;
 return o;
}
function condiments(g,x,z) {
 const body=[0xb83215,0xefac0d,0xd4cd9c,0x9e1911];
 for(let i=0;i<4;i++){
  const jar=node(g,x+.229*i,-.13,z-.026*(i%2));
  const m=mat(body[i],.33);
  lathe(jar,[[0,.03],[.006,.09],[.023,.098],[.407,.097],[.436,.09],[.458,.079]],m);
  for(let j=0;j<4;j++)rim(jar,0,.362+j*.015,0,.097,.003,m,20);
  disc(jar,0,.464,0,.092,.042,m);
  lathe(jar,[[.485,.076],[.496,.056],[.505,.031],[.637,.014],[.638,0]],m,18);
  const badge=mat(0xffebbb,.63);
  disc(jar,0,.201,0,.099,.146,badge);
  for(const j of [.132,.269])rim(jar,0,j,0,.1,.004,m);
  stamp(jar,['TOMATO','GOLD','MAYO','SPICE'][i],0,.201,.101,.159,.055,'#681d15');
 }
}
function checks(){
 const t=canvasMap(1024,1024,(c,w)=>{
  c.fillStyle='#ffe8c9';c.fillRect(0,0,w,w);
  c.fillStyle='rgba(161,30,18,.57)';
  for(let j=0;j<16;j+=2){
   c.fillRect(j*64,0,64,w);c.fillRect(0,j*64,w,64);
  }
  for(let i=0;i<27000;i++){
   const x=roll(i*97)*w,y=roll(i*67)*w;
   c.fillStyle=i%2?'#230f0a22':'#fffde521';c.fillRect(x,y,4,1);
  }
 });
 return t;
}
function grate(g,x,z,w,h,bars,mat,along=false,y=0){
 for(let n=0;n<bars;n++){
  const t=(n+.5)/bars-.5;
  const v=disc(g,x+(along?0:w*t),y,z+(along?h*t:0),.0134,along?w:h,mat,12);
  if(!along)v.rotation.x=pi/2;else v.rotation.z=pi/2;
 }
}
function burner(group) {
 const m=new T.MeshStandardMaterial({color:0x2e1813,roughness:.87});
 const t={value:0},power={value:.6};
 m.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{fireClock:t,firePower:power});
  shader.vertexShader='varying vec3 vCoal;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCoal=position;');
  shader.fragmentShader=commonGLSL+`
   uniform float fireClock,firePower;
   varying vec3 vCoal;
  `+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
   vec2 coals=vCoal.xz+vCoal.y*.27;
   float n=fb(coals*17.+vec2(fireClock*.63,-fireClock*.33));
   float vein=abs(fb(coals*10.)-.47)+.17*(n-.5);
   float light=(1.-smoothstep(.022,.216,vein))*(.2+n*1.51)*firePower;
   totalEmissiveRadiance+=vec3(2.8,.36,.03)*light*light;
  `);
 };
 const geo=new T.DodecahedronGeometry(.115,0);
 for(let i=0;i<63;i++){
  const o=mesh(group,geo,m,.603+.094*(i%9),-.086,-.919+.132*Math.floor(i/9));
  o.rotation.set(i*1.3,i*.577,i*.45);o.scale.setScalar(.74+roll(i*5+2)*.35);
 }
 const light=new T.PointLight(0xff440d,.4,1.32,1.41);group.add(light);light.position.set(.984,.109,-.53);
 const halo=glow(group,.984,.037,-.54,1.19,1,0xff480d,.21);
 return {update(clock,k){
   t.value=clock;
   const heat=clamp((k.plates[2]-37)/209,0,1.2);
   power.value=heat;light.intensity=heat*(.325+Math.sin(clock*12)*.024+Math.sin(clock*17)*.015);
   halo.material.opacity=.192*heat;
 }};
}
function rail(g,x,z,w,d,y,m){
 for(const q of [-1,1]){
   box(g,x+q*w*.5,y,z,.026,.044,d,m,.008);
   box(g,x,y,z+q*d*.5,w,.044,.026,m,.008);
 }
}
function garnish(g,x,z,id) {
 const dish=node(g,x,-.132,z);
 lathe(dish,[[0,.122],[.011,.169],[.141,.23],[.163,.237],[.18,.223],[.162,.211],[.067,.148],[.057,0]],steel);
 rim(dish,0,.178,0,.229,.008,shine);
 const item=ingredient({type:id});item.scale.setScalar(.731);
 item.position.y=.133;dish.add(item);
}
function knob(scene,x,txt){
 const g=node(scene,x,-.057,.106);
 g.rotation.x=.739;
 disc(g,0,.019,0,.091,.012,brass);rim(g,0,.022,0,.085,.007,shine);
 for(let i=0;i<6;i++){
   const a=-2+i*.8;
   oval(g,Math.sin(a)*.114,.03,-Math.cos(a)*.114,.006,.005,.007,i===0?0x92969a:0xfce2af,8);
 }
 const dial=node(g,0,.015,0);
 disc(dial,0,.034,0,.07,.047,black);disc(dial,0,.061,0,.061,.008,steel);
 box(dial,0,.077,0,.036,.043,.128,black,.011);box(dial,0,.1,-.04,.009,.004,.037,red);
 stamp(g,txt,.324,.013,0,.28,.062,'#fce8be',true);
 return dial;
}
export function hotLine(scene) {
 const fixed=node(scene);
 const aluminum=texturedMetal(0x9ea4ab);
 const pan=texturedMetal(0x454443,.472,.79);
 pan.map=tinyTexture('iron');pan.color.set(0xaaaaa7);pan.roughness=.42;
 pan.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 vIron;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvIron=position;');
   shader.fragmentShader=commonGLSL+'varying vec3 vIron;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    vec2 st=vIron.xz*2.;
    float oil=fb(st*1.4+vec2(.4,2.))+noise2(st*84.)*.08;
    diffuseColor.rgb*=mix(vec3(.021,.016,.01),vec3(.128,.105,.095),smoothstep(.24,.92,oil));
   `).replace('#include <roughnessmap_fragment>','float roughnessFactor=.31+.258*oil;');
 };
 box(fixed,0,-.267,0,8.9,.254,5.8,aluminum,.035);
 // Back splash with dark green tiles and a chrome spice shelf.
 box(fixed,0,.24,-1.63,7.9,1.62,.13,0x2c3836);
 for(let row=0;row<5;row++)for(let i=0;i<17;i++){
  box(fixed,(i-8)*.427+.21*(row%2),row*.222,-1.542,.422,.216,.067,mat([0x1c575a,0x184844,0x1d5450,0x134847][(i*7+row)%4],.29),.012);
 }
 box(fixed,0,.13,-1.27,3.24,.572,.192,aluminum,.023);
 box(fixed,0,.16,-1.168,3.18,.351,.021,black,.016);
 for(let i=0;i<42;i++)box(fixed,-1.517+.074*i,.17,-1.147,.028,.264,.039,steel,.009);
 box(fixed,0,.17,-1.115,.97,.214,.056,mat(0x982d22,.28,.55),.026);
 stamp(fixed,'SUNSET   ★   RANGE',0,.177,-1.084,.861,.158);
 for(let i of [-1,1])disc(fixed,.448*i,.168,-1.078,.014,.018,shine).rotation.x=pi/2;
 box(fixed,0,.438,-1.268,3.36,.049,.354,steel,.021);
 box(fixed,0,.413,-1.069,3.22,.013,.015,new T.MeshStandardMaterial({emissive:0xffaf57,emissiveIntensity:3}));
 box(fixed,0,-.177,-.551,3.071,.12,1.193,steel,.036);
 box(fixed,-.527,-.023,-.532,1.97,.09,1.056,pan,.017);
 rail(fixed,-.516,-.542,1.978,1.073,.022,steel);
 for(let i=0;i<8;i++)box(fixed,-1.29+i*.22,.022,-.047,.141,.005,.019,black,.003);
 for(const s of [-1,1]){
   box(fixed,s*1.533,.009,-.561,.049,.328,1.21,aluminum,.019);
   for(let i=0;i<8;i++)disc(fixed,s*1.533,.178,-1.055+.136*i,.011,.012,steel,8);
 }
 // Trim and rivets
 box(fixed,0,-.056,.065,3.044,.21,.081,mat(0x243733,.44,.61),.024);
 for(let i=0;i<7;i++)disc(fixed,-1.45+i*.486,-.082,.112,.016,.008,shine,8).rotation.x=pi/2;
 const dials=[knob(scene,-1.234,'FLAT TOP'),knob(scene,.677,'CHARCOAL')];
 box(fixed,.986,-.139,-.534,.951,.052,1.074,black);
 rail(fixed,.989,-.542,.958,1.074,.032,steel);
 grate(fixed,.984,-.543,.942,1.037,15,black,false,.041);
 grate(fixed,.984,-.543,.934,1.037,3,black,true,.019);
 const coals=burner(fixed);
 // Grill for bread
 box(fixed,-1,-.127,.681,.926,.151,.918,steel,.044);
 box(fixed,-1,-.056,.681,.871,.062,.823,black,.032);
 grate(fixed,-1,.681,.855,.813,18,pan,true,-.02);
 rail(fixed,-1,.681,.893,.874,-.043,steel);
 // Oil bath with removable basket
 box(fixed,1,-.129,.68,.932,.155,.928,aluminum,.045);
 box(fixed,1,-.063,.68,.795,.05,.828,black,.032);
 box(fixed,1,-.042,.68,.758,.029,.781,mat(0x824719,.155,.33),.012);
 rail(fixed,1,.68,.817,.828,-.025,shine);
 grate(fixed,1,.68,.746,.735,14,brass,false,-.031);
 grate(fixed,1,.68,.746,.735,14,brass,true,-.034);
 for(const q of [-1,1]){
   cable(fixed,[[1+q*.096,0,1.016],[1+q*.1,.08,1.123],[1+q*.066,.116,1.252],[1+q*.039,.096,1.586]],.012,steel);
 }
 box(fixed,1,.105,1.418,.159,.081,.391,red,.027);
 // Serving board and paper
 box(fixed,0,-.09,.738,.986,.139,1.081,wood(0xffd19a),.033);
 for(let i=0;i<7;i++)box(fixed,-.425+.14*i,-.023,.739,.002,.007,1.01,0x64361f);
 const platter=node(fixed,0,-.021,.67);
 lathe(platter,[[0,.01],[.002,.279],[.011,.367],[.082,.451],[.095,.458],[.101,.445],[.044,.341],[.037,.231],[.037,0]],mat(0xfff8e9,.21),69);
 rim(platter,0,.092,0,.452,.007,mat(0x2c6664,.31));
 const liner=new T.PlaneGeometry(.657,.657,29,29).rotateX(-pi/2);
 const p=liner.attributes.position;
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),r=Math.hypot(x,z);
   p.setY(i,.046+Math.max(0,r-.306)*.51+Math.max(0,r-.22)*.045*Math.cos(97*x+z*17));
 }
 liner.computeVertexNormals();
 const paper=mesh(platter,liner,new T.MeshStandardMaterial({map:checks(),roughness:.779,side:T.DoubleSide}));
 paper.rotation.y=.115;
 stamp(fixed,'TOAST',-1,-.133,1.221,.42,.082,'#ffe2a0',true);
 stamp(fixed,'HOUSE NO. 07',0,-.018,1.196,.56,.061,'#451b0c',true);
 stamp(fixed,'FRY',1,-.133,1.221,.381,.082,'#ffe2a0',true);
 condiments(fixed,-2.41,-1.19);
 condiments(fixed,1.728,-1.19);
 for(const s of [-1,1]){
   box(fixed,s*2.13,-.156,.047,1.09,.096,1.897,wood(0xe4af82),.023);
   ['tomato','lettuce','pickle','onion'].forEach((id,i)=>garnish(fixed,1.842*s,-.672+.485*i,s===1?id:['onion','pickle','tomato','lettuce'][i]));
   for(const i of [0,1,2]) {
    const veg=ingredient({type:'top',bun:i===2?'brioche':'sesame'});
    veg.scale.setScalar(.861);veg.position.set(2.386*s,-.108,-.494+i*.535);fixed.add(veg);
   }
 }
 box(fixed,0,-.183,1.462,6.2,.088,.291,wood(),.025);
 batchStatic(fixed,{all:true});
 return {coals,dials};
}
