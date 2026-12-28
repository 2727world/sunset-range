import * as T from 'three';
import {node,mesh,mat,box,oval,cable,rim,disc,lathe} from './food.js';
import {glow,blob,canvasMap,tex,batchStatic} from './assets.js';
import {emblem} from './embroidery.js';
import {threads,goalProgress} from '../core/wardrobe.js';

const half=Math.PI/2;
const aged=0x552f1e,warm=0x89512d,cream=0xf3ddab,green=0x1a4943,red=0x923b2b;
const brass=mat(0xc78d47,.3,.64),cast=mat(0x27292c,.6,.39),black=0x261f1b;
function plank(k,color){return new T.MeshStandardMaterial({color,map:tex(k),roughness:.84})}
function flamePane(root){
 const material=new T.ShaderMaterial({
  uniforms:{time:{value:0},heat:{value:0}},
  vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`
   varying vec2 v;uniform float time,heat;
   void main(){
    float t=time*2.24;
    float col=0.;
    for(int k=0;k<5;k++){
     float i=float(k);
     float x=(v.x-.123-i*.186)+(.018+.066*v.y)*sin(t*1.59+i*4.+v.y*6.);
     float h=.44+.27*cos(t+i*3.)+.12*sin(t*2.7-i*5.)+.21*sin(i*.78);
     float w=.105*(1.-v.y);
     col+=smoothstep(-.028,.012,w-abs(x))*smoothstep(-.07,.14,h-v.y);
    }
    float coals=.18+.08*sin(t*3.+v.x*43.)+.21*sin(t+v.x*17.);
    float ember=smoothstep(.0,.05,v.y)*smoothstep(-.28,.0,coals*.54-v.y);
    float light=clamp(col*(1.-v.y)*1.2+ember,0.,1.);
    vec3 rgb=vec3(.021,.009,.006)+heat*(vec3(1.6,.14,.004)*light+vec3(.46,.66,.105)*light*light*light);
    gl_FragColor=vec4(rgb,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
 mesh(root,new T.PlaneGeometry(.567,.367),material,0,.97,.416);
 return material.uniforms;
}
function stove(room,prop,wood){
 // The original brick flue terminates at y = 2.625 m.
 const base=node(prop,17.13,0,-10);
 const stone=plank('rock_wall_02',0xbca893);
 box(base,0,.415,0,1.49,.063,1.48,stone,.018);
 box(base,0,.868,0,.967,.698,.792,cast,.033);
 for(const y of [.588,1.224])box(base,0,y,0,1.021,.075,.854,cast,.017);
 for(const s of [-1,1])for(const q of [-1,1])disc(base,s*.376,.513,q*.29,.058,.14,cast,8);
 box(base,0,.96,.39,.661,.46,.05,brass,.023);
 box(base,0,.681,.405,.69,.089,.041,cast,.012);
 for(let i=-3;i<=3;i++)box(base,i*.069,.681,.43,.027,.047,.009,black);
 disc(base,0,1.977,-.12,.16,1.474,cast,20);
 for(const y of [1.299,1.478,2.34,2.596])disc(base,0,y,-.12,.185,.048,cast,22);
 box(base,0,2.62,0,.766,.065,.948,cast,.017);
 disc(base,.397,.961,.456,.022,.14,brass,12).rotation.x=half;
 disc(base,.397,.961,.526,.032,.159,aged,12).rotation.z=half;
 const heat=flamePane(node(room,17.13,0,-10));
 const light=glow(room,17.13,1.04,-9.54,1.92,1.59,0xff8532,.39);
 for(let i=0;i<6;i++){
  const row=i<3?0:i<5?1:2;
  const x=-.763,y=.532+row*.148,z=(i<3?i-1:i<5?i-3.5:0)*.177;
  // Rack sits to the left of the iron stove.
  disc(base,x,y,z,.083,.386,aged,10).rotation.z=half;
  for(const s of [-1,1])disc(base,x+s*.197,y,z,.071,.008,warm,10).rotation.z=half;
 }
 box(base,-.748,.424,.038,.526,.078,.618,wood);
 const pot=node(base,-.235,1.26,.121);
 lathe(pot,[[0,.1],[.039,.126],[.14,.118],[.16,.088]],green,20);
 disc(pot,0,.166,0,.094,.018,brass);disc(pot,0,.187,0,.024,.026,black,12);
 cable(pot,[[-.113,.118,0],[-.129,.241,0],[0,.316,0],[.114,.23,0],[.106,.111,0]],.011,cast);
 cable(pot,[[0,.053,.078],[0,.086,.151],[0,.159,.19],[0,.161,.224]],.022,green,12);
 return (s,t)=>{
  const hot=s.weather==='frost'||s.weather==='rain'||s.minute>988||s.minute<630;
  heat.time.value=t;heat.heat.value=hot?1:.08;
  light.material.opacity=hot?.225+.035*Math.sin(t*5.31)+.012*Math.cos(t*11.3):.01;
 };
}
function woven(){
 const cloth=canvasMap(512,768,c=>{
  c.fillStyle='#7f3128';c.fillRect(0,0,512,768);
  const border=(i,w,color)=>{c.strokeStyle=color;c.lineWidth=w;c.strokeRect(i,i,512-2*i,768-2*i)};
  border(9,16,'#ecb15e');border(22,9,'#213c3b');border(34,6,'#ebdbaf');border(64,5,'#eca462');
  const diamond=(x,y,r,color)=>{
   c.fillStyle=color;c.beginPath();
   for(let i=-4;i<=4;i++){const w=(5-Math.abs(i))*r/5;c.fillRect(x-w,y+(i-.52)*r*.22,2*w,r*.232)}
  };
  for(let y=96;y<711;y+=48)for(const x of [49,463])diamond(x,y,12,'#d2bc91');
  for(let x=96;x<450;x+=48)for(const y of [49,719])diamond(x,y,12,'#d2bc91');
  for(const y of [180,384,588]){
   diamond(256,y,115,'#edc678');diamond(256,y,91,'#28504a');diamond(256,y,54,'#cb6241');diamond(256,y,33,'#ffde9f');
   for(const x of [109,403]){diamond(x,y,29,'#e9bc81');diamond(x,y,18,'#223c3e')}
  }
  for(let y=0;y<768;y+=3){
   c.fillStyle='rgba(24,16,8,.19)';c.fillRect(0,y,512,1);
   c.fillStyle='rgba(255,221,179,.11)';c.fillRect(0,y+1,512,1);
  }
 });
 return new T.MeshStandardMaterial({map:cloth,roughness:.95,bumpMap:cloth,bumpScale:.002});
}
function brassFrame(prop,x,y,z,w,h,m){
 box(prop,x,y,z,w,h,.058,aged,.013);
 box(prop,x,y,z+.034,w-.073,h-.073,.016,m);
 for(const side of [-1,1]){
  box(prop,x+(w*.5-.029)*side,y,z+.038,.011,h-.041,.013,brass);
  box(prop,x,y+(h*.5-.029)*side,z+.038,w-.04,.011,.013,brass);
 }
}
function trophyWall(room,prop,wood){
 const x=13.118,z=-10.82,y=2.237;
 brassFrame(prop,x,y,z,2.036,1.057,green);
 const hooks=[];
 for(let j=0;j<8;j++){
  const cx=x+(j%4-1.5)*.461,cy=y+.216-Math.floor(j/4)*.443;
  disc(prop,cx,cy,z+.047,.186,.019,0x142c29,32).rotation.x=half;
  rim(prop,cx,cy,z+.057,.184,.006,brass,36).rotation.x=0;
  disc(prop,cx,cy+.125,z+.073,.014,.022,brass,8).rotation.x=half;
  const token=mesh(room,new T.PlaneGeometry(.381,.381),emblem(threads[j+4]),cx,cy,z+.089);
  token.visible=false;hooks.push(token);
 }
 box(prop,x,1.306,-10.351,1.942,.592,.096,wood,.028);
 for(let i=-3;i<=3;i++)box(prop,x+i*.247,1.367,-10.276,.218,.313,.048,aged,.018);
 box(prop,x,1.612,-10.35,2.014,.063,.163,wood,.014);
 // A hinged trunk under the shaker pegs. The lid follows the same
 // footprint as the collision box even when viewed from the side.
 box(prop,15.208,.61,-10.422,1.846,.449,.672,green,.033);
 box(prop,15.208,.851,-10.422,1.91,.069,.705,wood,.014);
 for(const side of [-1,1]){
  box(prop,15.208+side*.641,.629,-10.068,.041,.423,.043,brass);
  box(prop,15.208+side*.641,.891,-10.422,.041,.012,.702,brass);
  box(prop,15.208+side*.171,.722,-10.047,.059,.093,.023,brass,.006);
 }
 box(prop,15.208,.712,-10,.364,.036,.048,aged,.012);
 box(prop,14.807,2.013,-10.583,.251,.702,.042,red);
 box(prop,15.208,2.363,-10.804,1.957,.145,.103,wood,.014);
 for(let j=-2;j<=2;j++){
  disc(prop,15.208+j*.394,2.365,-10.701,.019,.133,brass,12).rotation.x=half;
  oval(prop,15.208+j*.394,2.365,-10.629,.029,.031,.029,brass,8);
 }
 // Hanging felt hat, lariat and a checked scarf.
 const hat=node(prop,14.42,2.229,-10.614);hat.rotation.set(1.309,.107,.199);
 oval(hat,0,0,0,.292,.017,.261,warm);oval(hat,0,.066,0,.154,.139,.161,aged);
 rim(hat,0,.052,0,.152,.012,brass);
 for(let j=0;j<5;j++){
  const loop=rim(prop,15.989+j*.006,2.142,-10.65+j*.012,.22+j*.003,.012,cream,30);
  loop.rotation.x=0;loop.scale.x=.733;
 }
 box(prop,15.996,2.349,-10.592,.069,.121,.102,aged,.012);
 for(let j=0;j<7;j++)box(prop,14.704+j*.035,2.014,-10.62-Math.cos(j*3)*.018,.041,.693+.025*Math.cos(j),.044,j%3===1?cream:red);
 for(const y of [1.705,1.774,2.208,2.264])box(prop,14.81,y,-10.571,.245,.017,.012,cream);
 return s=>hooks.forEach((v,j)=>{v.visible=goalProgress(s,j+4).unlocked});
}
function ledgers(prop,wood,room){
 const table=node(prop,17.417,1.158,-7.82);
 const book=node(table,-.132,.006,0);book.rotation.y=.218;
 for(const side of [-1,1]){
  box(book,0,.009,side*.126,.322,.017,.246,aged,.007);
  box(book,0,.031,side*.126,.303,.039,.231,cream,.011);
  for(let i=-4;i<6;i++)box(book,i*.024,.051,side*.127,.003,.0018,.12+.052*Math.cos(i*17),aged);
 }
 disc(book,.113,.061,.023,.008,.261,green,8).rotation.z=half;
 disc(book,.221,.061,.023,.009,.029,brass,8).rotation.z=half;
 const mug=node(table,-.181,0,.433);
 disc(mug,0,.084,0,.085,.167,cream,22);
 disc(mug,0,.169,0,.075,.006,0x47291b,24);
 rim(mug,0,.167,0,.081,.006,green,22);
 rim(mug,-.084,.086,0,.047,.012,cream,18).rotation.x=0;
 disc(table,.136,.02,-.509,.153,.041,brass);
 disc(table,.136,.24,-.509,.022,.44,brass);
 const bulb=new T.MeshStandardMaterial({color:cream,emissive:0xf6a748,emissiveIntensity:.45,side:T.DoubleSide});
 lathe(node(table,.136,.402,-.509),[[0,.207],[.214,.133],[.219,.13]],bulb,18);
 for(const [y,r] of [[.402,.207],[.621,.133]])rim(table,.136,y,-.509,r,.006,aged,20);
 glow(room,17.553,1.663,-8.329,.838,.683,0xffb05e,.25);
 for(let i=0;i<5;i++){
  const h=.21+i*.012;
  box(table,.175,h/2,.102+i*.072,.23,h,.063,[red,aged,cream,green,warm][i]);
  for(const j of [1,3])box(table,.059,h*j*.25,.102+i*.072,.009,.012,.061,brass);
 }
 for(let i=-1;i<=1;i++){
  const z=-7.373+i*.952;
  for(let k=0;k<2;k++){
   const y=.589+k*.299;
   box(prop,16.953,y,z,.053,.255,.905,wood,.01);
   box(prop,16.9,y,z,.069,.033,.182,brass,.008);
  }
 }
 const garden=node(table,.043,0,1.493);
 disc(garden,0,.086,0,.109,.172,red,16);rim(garden,0,.17,0,.112,.012,red,16);
 disc(garden,0,.172,0,.093,.016,aged);
 for(let i=0;i<9;i++){
  const a=i*2.4,r=.106+.015*Math.sin(i);
  const leaf=oval(garden,r*Math.sin(a),.244+i*.009,r*Math.cos(a),.048,.151,.022,i%2?0x628046:green,8);
  leaf.rotation.order='YXZ';leaf.rotation.y=a;leaf.rotation.x=.906-i*.041;
 }
 const clock=node(prop,18.18,2.399,-7.558);clock.rotation.y=-half;
 disc(clock,0,0,0,.308,.093,aged).rotation.x=half;
 disc(clock,0,0,.048,.277,.012,cream).rotation.x=half;
 rim(clock,0,0,.059,.286,.015,brass).rotation.x=0;
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6;
  box(clock,.23*Math.sin(a),.23*Math.cos(a),.061,.011,i%3===0?.061:.036,.011,green).rotation.z=-a;
 }
 disc(clock,0,0,.109,.023,.03,brass,10).rotation.x=half;
 const hands=[0,1].map(i=>{
  const pivot=node(room,18.108-.018*i,2.399,-7.558);pivot.rotation.y=-half;
  const hand=node(pivot),length=i?.212:.152;
  box(hand,0,length*.4,0,i?.012:.025,length*1.2,.012,i?red:green);
  return hand;
 });
 return s=>{hands[0].rotation.z=-s.minute*Math.PI/360;hands[1].rotation.z=-s.minute*Math.PI/30};
}
export function homestead(scene){
 const room=node(scene),prop=node(room),wood=plank('wood_table',0xffdaae);
 const fabric=woven();
 const rug=mesh(prop,new T.PlaneGeometry(2.387,3.55),fabric,15.335,.383,-7.732);rug.rotation.x=-half;
 const throwRug=mesh(prop,new T.PlaneGeometry(.67,1.809),fabric,13.03,1.158,-7.823);
 throwRug.rotation.set(-half,0,half);
 for(const side of [-1,1]){
  for(let i=0;i<62;i++){
   const h=.045+.021*Math.sin(i*7);
   box(prop,14.173+i*.0382,.383,-7.732+side*(1.77+h*.5),.016,.002,h,cream);
  }
  const x=15+side*2.197;
  // Inset panels align with the glazed frames on the exterior.
  const pane=new T.MeshStandardMaterial({color:0xffeed1,emissive:0xffce83,emissiveIntensity:.43});
  box(prop,x,1.879,-5.164,1.485,1.381,.084,wood);
  box(prop,x,1.879,-5.212,1.321,1.24,.022,pane);
  for(const k of [-1,1])box(prop,x+k*.238,1.879,-5.246,.04,1.288,.056,green);
  box(prop,x,1.88,-5.246,1.39,.046,.059,green);
  box(prop,x,1.165,-5.228,1.694,.082,.215,wood);
  disc(prop,x,2.637,-5.303,.021,1.817,brass,12).rotation.z=half;
  for(const k of [-1,1])for(let i=0;i<6;i++){
   const y=1.88+.015*Math.cos(i),z=-5.31+Math.sin(i*2.51)*.037;
   box(prop,x+k*(.561+.05*i),y,z,.071,1.433,.069,i%3===0?cream:green);
   rim(prop,x+k*(.561+.05*i),2.605,-5.303,.049,.007,brass,12).rotation.set(0,half,0);
  }
 }
 for(const z of [-10.984,-5.018])box(prop,15,4.354,z,.382,1.946,.234,wood);
 for(let i=-1;i<=1;i++){
  box(prop,15,3.442,-8+i*2.46,6.69,.133,.136,wood);
  for(const side of [-1,1])box(prop,15+side*2.961,3.153,-8+i*2.46,.902,.122,.118,aged).rotation.z=-side*.766;
 }
 disc(prop,15,3.192,-8,.012,.457,cast,10);
 rim(prop,15,2.802,-8,.362,.014,brass);
 glow(room,15,2.762,-8,1.23,.858,0xffbf63,.233);
 for(const [x,z,w,d] of [[13.03,-8.77,3.876,4.209],[17.42,-7.38,2.41,4.38],[17.18,-9.923,2.941,2.871],[15.208,-10.42,3.512,1.671]])
  blob(prop,x,.385,z,w,d,.753);
 const day=ledgers(prop,wood,room),fire=stove(room,prop,wood),casework=trophyWall(room,prop,wood);
 batchStatic(prop,{all:true});
 return (s,t,camera,force=false)=>{
  const close=Math.abs(camera.x-15)<6.61&&camera.z<8.5&&camera.z>-12;
  room.visible=force||close;
  if(!room.visible)return;
  day(s);fire(s,t);casework(s);
 };
}
