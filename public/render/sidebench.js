import * as T from 'three';
import {roll,clamp} from '../core/catalog.js';
import {cupLevel,drinks} from '../core/sides.js';
import {node,mesh,box,oval,disc,rim,cable,lathe,mat,serving,tinyTexture} from './food.js';
import {batchStatic,canvasMap,tex} from './assets.js';
import {commonGLSL} from './valley.js';

const pi=Math.PI,tau=2*pi;
const steel=mat(0xaeb3b3,.27,.81),chrome=mat(0xe8e3da,.13,.92),black=mat(0x241f19,.42,.17),
 cream=mat(0xffedc5,.37,.09),teal=mat(0x116557,.34,.31),red=mat(0xb51d13,.26,.32),brass=mat(0xf5b562,.31,.74);
const face=(g,x,y,z,r,d,m)=>{const v=disc(g,x,y,z,r,d,m);v.rotation.x=pi/2;return v};
const ids=Object.keys(drinks);
const tapPosition=id=>(ids.indexOf(id)-1.5)*.436;
function panel(root,x,y,z,w,h,text,bg,ink='#fff1cc',small=''){
 const map=canvasMap(768,Math.round(768*h/w),(g,a,b)=>{
  g.fillStyle=bg;g.fillRect(0,0,a,b);
  g.strokeStyle=ink;g.lineWidth=4;g.strokeRect(11,11,a-22,b-22);
  g.font=(small?b*.45:b*.62)+'px Bevan, serif';g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle';
  g.fillText(text,a/2,small?b*.4:b*.52,a*.89);
  if(small){g.font='bold '+(b*.145)+'px sans-serif';g.fillText(small,a/2,b*.775,a*.87)}
 });
 const p=mesh(root,new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map,roughness:.34,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.39}),x,y,z);
 p.castShadow=false;return p;
}
function surroundings(scene){
 const g=node(scene);
 const tiles=[0x147367,0x0f5e55,0x236e60,0x1e6658].map(x=>mat(x,.32,.09));
 box(g,0,1,-1.47,13,5,.19,0x9d8464);
 for(let j=0;j<16;j++)for(let i=-11;i<=11;i++){
  box(g,i*.54+(j%2)*.27,-.2+j*.268,-1.371,.528,.257,.063,j===3?cream:tiles[Math.floor(roll(i+333*j)*4)],.013);
 }
 const wood=new T.MeshStandardMaterial({map:tex('wood_table'),roughness:.48,color:0xffddad});
 box(g,0,-.099,0,11,.19,3.05,wood,.027);box(g,0,-.027,1.44,11,.063,.083,chrome,.012);
 box(g,0,-.67,.92,11,1.1,.871,teal);box(g,0,.38,-1.303,11,.064,.092,chrome);
 batchStatic(g,{all:true});
}
function stackCups(g,x,z){
 const stack=node(g,x,0,z);
 disc(stack,0,.132,0,.164,.264,steel);rim(stack,0,.268,0,.157,.016,chrome);
 for(let i=0;i<7;i++){
  const y=.28+i*.058;
  disc(stack,0,y,0,.134,.056,i%2?cream:red);
  rim(stack,0,y+.025,0,.137,.01,cream);
 }
 disc(stack,0,.665,0,.131,.014,0xb99668);
}
function fountain(scene){
 const body=node(scene),decor=node(body);
 box(decor,0,.81,-.37,2.05,1.61,.725,red,.096);
 box(decor,0,.54,.016,1.86,1.027,.083,steel,.031);
 for(let j=0;j<31;j++)box(decor,(j-15)*.058,.565,.059,.029,.924,.02,j%4?steel:chrome,.003);
 for(const x of [-1,1]){
  box(decor,.97*x,.694,.035,.123,1.17,.21,chrome,.027);
  box(decor,.968*x,.69,.14,.041,1.05,.012,red);
  stackCups(decor,x*1.38,x<0?.06:.51);
 }
 box(decor,0,.112,.31,2.07,.205,.794,chrome,.041);
 box(decor,0,.22,.333,1.96,.041,.647,black,.014);
 for(let n=0;n<44;n++)box(decor,(n-21.5)*.044,.243,.333,.021,.021,.612,steel,.005);
 box(decor,0,1.515,-.06,2.155,.66,1.13,red,.112);
 box(decor,0,1.214,.04,2.136,.093,.979,chrome,.029);
 box(decor,0,1.226,.19,1.976,.074,.681,black,.031);
 for(const x of [-1,1])for(let j=0;j<3;j++)box(decor,x*.931,1.653+j*.041,.481,.142,.012,.023,brass);
 panel(decor,0,1.699,.512,1.58,.174,'SUNSET   ★   FOUNTAIN','#952116');
 const levers=[];
 for(const id of ids){
  const d=drinks[id],x=tapPosition(id);
  box(decor,x,1.419,.519,.411,.29,.064,chrome,.021);
  panel(decor,x,1.42,.553,.369,.242,d.logo,'#'+d.mark.toString(16).padStart(6,'0'),'#fff5d2',id==='tea'?'FRESH BREW':'ICE COLD');
  disc(decor,x,1.151,.355,.111,.106,black);disc(decor,x,1.104,.355,.075,.08,chrome);
  disc(decor,x,1.045,.355,.043,.064,black);
  const lever=node(body,x,1.108,.146);
  box(lever,0,-.166,0,.063,.338,.039,chrome,.009);
  box(lever,0,-.316,0,.144,.191,.045,black,.021);
  box(lever,0,-.309,.027,.089,.108,.01,steel,.009);
  const lamp=new T.MeshBasicMaterial({color:0xffdc78,toneMapped:false});
  const led=face(body,x,1.244,.546,.017,.019,lamp);
  levers.push({lever,led});
 }
 // Glass, graduations and the meniscus are real meshes. Ice floats up as the level rises.
 const cup=node(body,0,.254,.355);
 const glass=new T.MeshPhysicalMaterial({color:0xd5f4ff,metalness:.04,roughness:.22,clearcoat:.58,transparent:true,opacity:.072,depthWrite:false,side:T.DoubleSide});
 const shell=lathe(cup,[[0,.125],[.021,.148],[.536,.187],[.549,.189]],glass);
 shell.renderOrder=6;shell.castShadow=false;
 const shine=new T.MeshBasicMaterial({color:0xf9faff,transparent:true,opacity:.57,depthWrite:false});
 for(const [y,r] of [[.015,.147],[.537,.19],[.551,.189]])rim(cup,0,y,0,r,.006,shine).renderOrder=7;
 const stripe=mat(0xc02a1b,.31);
 rim(cup,0,.486,0,.187,.0045,stripe).renderOrder=8;
 for(let i=1;i<=8;i++){
  const y=.06*i;
  box(cup,.02,y,.149+y*.078,i%2?.041:.072,.004,.004,i===8?stripe:cream);
 }
 panel(cup,-.008,.25,.174,.174,.089,'SR','#ad211a');
 const liquidMat=new T.MeshStandardMaterial({roughness:.29,metalness:.03});
 const drink=mesh(cup,new T.CylinderGeometry(.18,.141,1,56),liquidMat);
 const foamMat=new T.MeshStandardMaterial({roughness:.72});
 const foam=disc(cup,0,.2,0,.175,1,foamMat);
 const stream=disc(body,0,.69,.355,.024,1,liquidMat);
 const streamEdge=disc(body,0,.69,.38,.003,1,shine);streamEdge.renderOrder=9;
 const seal=node(cup,0,.565,0);
 disc(seal,0,0,0,.197,.025,cream);rim(seal,0,.01,0,.175,.012,cream);
 disc(seal,.015,.096,.02,.012,.218,red).rotation.z=-.106;
 for(let i=1;i<=4;i++)disc(seal,.015+.003*i,.096+i*.02,.02,.0125,.009,cream).rotation.z=-.106;
 const ice=[];
 const iceMat=new T.MeshPhysicalMaterial({color:0xb5ebfc,roughness:.17,metalness:.04,clearcoat:1,transparent:true,opacity:.77,depthWrite:false});
 for(let j=0;j<9;j++){
  const cube=box(cup,0,0,0,.107,.09,.111,iceMat,.018);cube.renderOrder=4;cube.castShadow=false;ice.push(cube);
 }
 const drops=new T.InstancedMesh(new T.SphereGeometry(1,8,5),shine,104);drops.renderOrder=5;cup.add(drops);
 const dummy=new T.Object3D();
 const spill=new T.InstancedMesh(new T.SphereGeometry(1,7,5),liquidMat,18);body.add(spill);
 const wet=oval(body,0,.253,.458,.31,.003,.192,liquidMat);
 batchStatic(decor,{all:true});
 let last='',x=0,prior=null,carry=null;

 function step(k,u,t,dt){
  if(prior&&!k.cup&&k.sides.some(it=>it.serial===prior.serial))carry={item:{...prior,running:false},time:t};
  prior=k.cup;
  if(k.cup||carry&&t-carry.time>.65)carry=null;
  const c=k.cup||carry?.item,selected=c?.type||u.flavour||'cola',d=drinks[selected];
  const progress=carry?(t-carry.time)/.65:0;
  seal.visible=!!carry;seal.position.y=.565+.18*Math.max(0,1-4*progress)**2;
  cup.position.z=.355+Math.max(0,progress-.3)**2*2.4;
  cup.position.y=.254+.121*Math.sin(pi*progress);
  cup.rotation.z=progress*-.09;
  const running=!!c?.running;
  const target=tapPosition(selected),size=c?.size==='large'?1.23:1;
  x=last?x+(target-x)*(1-Math.exp(-16*dt)):target;
  if(running)x=target;
  stream.scale.x=stream.scale.z=.021+.0018*Math.sin(t*39);
  cup.position.x=x;cup.scale.y=size;
  if(last!==selected){
   liquidMat.color.setHex(d.tint);foamMat.color.setHex(d.foam);last=selected;
  }
  for(const [j,l] of levers.entries()){
   l.led.material.color.setHex(ids[j]===selected?0xfaffae:0x44231c);
   l.lever.rotation.x+=((ids[j]===selected&&running?.23:0)-l.lever.rotation.x)*(1-Math.exp(-24*dt));
  }
  cup.visible=!!c;stream.visible=streamEdge.visible=running;
  spill.visible=wet.visible=!!c?.spill;
  if(!c)return;
  const filled=cupLevel(c);
  const height=.509*filled,froth=.515*c.foam;
  const y=.018+height;
  drink.visible=c.liquid>.0001;
  drink.scale.set(.82+.184*filled,Math.max(.001,height),.82+.184*filled);
  drink.position.y=.018+height/2;
  foam.visible=froth>.0005;foam.position.y=y+froth/2;foam.scale.set(.142+filled*.039,Math.max(.001,froth),.142+filled*.039);
  const top=.254+size*(y+froth);
  for(const drop of [stream,streamEdge]){
   drop.position.x=target+(drop===stream?0:.007);
   drop.scale.y=Math.max(.012,1.026-top);
   drop.position.y=(1.026+top)*.5;
  }
  for(const [j,q] of ice.entries()){
   q.visible=j<c.ice*3;
   const a=j*2.36+.14*Math.cos(t+j);
   const bottom=.067+.073*Math.floor(j/3);
   q.position.set(.088*Math.sin(a),Math.max(bottom,Math.min(.498,y+.017-.058*Math.floor(j/3)))+.004*Math.sin(t*3+j),.088*Math.cos(a));
   q.rotation.set(.27*Math.sin(2*t+j),a,.52*j+.081*Math.sin(t+j));
  }
  drops.visible=!!c.liquid;
  drops.count=Math.round(d.gas*(56+Number(running)*48));
  for(let j=0;j<drops.count;j++){
   const a=j*3.443,frac=(roll(77*j)+t*(.41+roll(j*12)))%1;
   const rad=j>55?.124*Math.sqrt(roll(j*22)):.146+.036*filled*frac;
   dummy.position.set(rad*Math.sin(a),j>55?y+froth+.065*Math.sin(pi*frac):y*frac,rad*Math.cos(a));
   dummy.scale.setScalar(.002+roll(877*j)*.005);dummy.updateMatrix();drops.setMatrixAt(j,dummy.matrix);
  }
  drops.instanceMatrix.needsUpdate=true;
  if(spill.visible){
   wet.position.x=target;wet.scale.set(.042+c.spill*.54,.003,.04+c.spill*.21);
   spill.count=running?Math.min(18,Math.ceil(c.spill*180)):0;
   for(let j=0;j<spill.count;j++){
    const a=j*1.873,frac=(roll(j*38)+2.1*t)%1;
    dummy.position.set(target+(.183+.036*frac)*Math.cos(a),.25+.548*size*(1-frac*frac),.355+.199*Math.sin(a));
    dummy.scale.set(.006,.031,.006);dummy.updateMatrix();spill.setMatrixAt(j,dummy.matrix);
   }
   spill.instanceMatrix.needsUpdate=true;
  }
 }
 return {body,step};
}

// Scrolling noise in two directions breaks up the oil reflection. Bubble
// geometry intersects the same surface as the moving basket.
function oilSurface(g){
 const u={clock:{value:0},boil:{value:0}};
 const m=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,
 vertexShader:`varying vec2 st;
 void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:commonGLSL+`varying vec2 st;
 uniform float clock,boil;
 void main(){
  vec2 p=st*14.;
  float t=clock*(.36+boil*1.89);
  float rip=noise2(p*2.2+vec2(t,-t))+noise2(p+t);
  vec2 q=p+sin(t+p)*.34;
  float rough=fb(q*3.+rip*.63+t*.77);
  float glint=pow(clamp(rough*1.47,0.,1.),12.);
  float ring=max(0.,1.-abs(length(fract(q*1.3)-.5)-.21-.051*sin(t+rough*21.))*24.);
  float rim=pow(1.-min(min(st.x,1.-st.x),min(st.y,1.-st.y)),17.);
  vec3 oil=mix(vec3(.25,.084,.006),vec3(.85,.48,.039),rough);
  oil+=glint*vec3(1.3,1.27,.74)*(.2+boil)+vec3(.84,.73,.34)*ring*boil+rim*.31;
  gl_FragColor=vec4(oil,clamp(.315+ring*boil*.44+rim*.28+glint*.26,0.,.83));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`});
 const layer=mesh(g,new T.PlaneGeometry(1.376,1.29),m,0,.344,-.026);
 layer.rotation.x=-pi/2;layer.castShadow=false;layer.renderOrder=2;
 return u;
}
function fryer(scene){
 const root=node(scene),stand=node(root);
 const base=mat(0x58595a,.35,.73);
 box(stand,0,.035,-.026,1.569,.173,1.49,black,.036);
 box(stand,0,.127,-.026,1.396,.043,1.29,mat(0x62350a,.123,.74),.018);
 for(const s of [-1,1]){
  box(stand,.752*s,.227,-.03,.136,.45,1.52,steel,.022);
  box(stand,0,.237,-.026+s*.699,1.41,.431,.108,base,.01);
  box(stand,0,.452,-.026+s*.699,1.482,.039,.121,chrome,.012);
  box(stand,.75*s,.448,-.026,.145,.043,1.49,chrome,.016);
  box(stand,s*1.137,.167,.037,.543,.342,1.376,steel,.028);
  box(stand,s*1.137,.346,.037,.49,.021,1.31,black,.012);
  for(let i=0;i<24;i++)box(stand,s*1.137,.361,(i-11.5)*.054+.037,.463,.019,.031,chrome,.005);
 }
 box(stand,0,.56,-.814,1.698,1.115,.244,steel,.058);
 box(stand,0,.852,-.681,1.592,.402,.039,teal,.023);
 panel(stand,0,.85,-.657,.8,.251,'GOLDEN','#133b34','#f8df95','SUNSET  ★  FRY  CO.');
 for(const x of [-.606,.606]){
  face(stand,x,.841,-.645,.138,.021,chrome);face(stand,x,.841,-.617,.112,.063,black);
  for(let j=-4;j<=4;j++){
   const a=j*.52;face(stand,x+.143*Math.sin(a),.841+.143*Math.cos(a),-.648,.009,.015,cream);
  }
 }
 const knob=node(root,-.606,.841,-.579);
 box(knob,0,.047,0,.021,.101,.011,red,.004);
 const lamp=face(root,.606,.841,-.575,.037,.016,new T.MeshBasicMaterial({color:0xffae23,toneMapped:false}));
 box(stand,0,.254,.74,1.518,.34,.056,steel,.029);
 for(let j=0;j<16;j++)box(stand,-.62+.082*j,.232,.772,.047,.112,.009,black,.004);
 // Draining rack, a shaker with perforated lid, and paper cartons.
 for(const x of [-1.125,1.12]){
  disc(stand,x,.539,-.358,.136,.353,x<0?cream:steel);
  rim(stand,x,.68,-.358,.137,.012,chrome);
  disc(stand,x,.727,-.358,.128,.08,chrome);
  for(let j=0;j<11;j++)disc(stand,x+.077*Math.sin(j*2.4),.769,-.358+.077*Math.cos(j*2.4),.011,.006,black,10);
  panel(stand,x,.526,-.214,.204,.118,x<0?'SALT':'SPICE',x<0?'#146a61':'#93291b');
 }
 for(let i=0;i<3;i++){
  const tray=node(stand,-1.15,.383+i*.049,.244);
  box(tray,0,0,0,.363,.023,.581,cream,.012);
  for(let s of [-1,1]){
   box(tray,.181*s,.085,0,.016,.161,.58,cream).rotation.z=-s*.164;
   box(tray,0,.085,.287*s,.382,.161,.015,red);
  }
  panel(tray,0,.085,.3,.278,.101,'RANGE','#a02d1c');
 }
 const friesBin=node(stand,1.122,.394,.227);
 box(friesBin,0,0,0,.401,.04,.57,steel);
 for(let i=0;i<23;i++)box(friesBin,(roll(27*i+1)-.5)*.31,.066+Math.floor(i/5)*.039,roll(7*i)*.134-.067,.046,.058,.32+roll(i*13)*.115,mat(i%2?0xf8d486:0xead39a),.01).rotation.set(.063*i,.17*Math.sin(i),.43*i);
 batchStatic(stand,{all:true});
 const moving=node(root),net=node(moving);
 for(const side of [-1,1]){
  for(const y of [0,.397,.428]){
   box(net,side*.61,y,0,.019,.019,1.137,chrome,.006);
   box(net,0,y,side*.569,1.235,.019,.019,chrome,.006);
  }
  for(let j=1;j<=6;j++){
   box(net,0,.061*j,side*.57,1.218,.005,.005,steel);
   box(net,side*.61,.061*j,0,.005,.005,1.143,steel);
  }
  for(let j=0;j<=22;j++){
   box(net,(j-11)*.0553,.21,side*.57,.006,.42,.006,chrome);
   box(net,side*.61,.21,(j-11)*.0517,.006,.42,.006,chrome);
  }
  cable(net,[[side*.22,.31,.574],[side*.134,.434,.667],[side*.065,.531,.787],[side*.062,.554,1.44]],.018,chrome,12);
 }
 for(let j=0;j<24;j++){
  box(net,(j-11.5)*.052,0,0,.007,.007,1.14,steel);
  box(net,0,0,(j-11.5)*.049,1.214,.007,.007,steel);
 }
 const grip=box(net,0,.57,1.251,.188,.109,.736,red,.04);grip.rotation.x=-.048;
 for(let j=0;j<5;j++)box(net,0,.619,1.456+j*.028,.143,.018,.014,mat(0x741e11),.006);
 batchStatic(net,{all:true});
 const oil=oilSurface(root);
 const meal=node(moving);
 const textures=tinyTexture('iron');
 // Rounded, tapered cuts with a little bend and a darker rind at the ends.
 const strips=Array.from({length:7},(_,i)=>{
   const part=box(meal,0,0,0,.069,.067,.478,cream,.012);
   const g=part.geometry.clone(),pos=g.attributes.position;
   const colors=[];
   for(let n=0;n<pos.count;n++){
    const x=pos.getX(n),y=pos.getY(n),z=pos.getZ(n),h=z/.239;
    const taper=1-(.061+.087*roll(58*i))*h**4+.046*Math.sin(i+z*32);
    pos.setXYZ(n,x*taper+.007*Math.cos(z*13+i),y*taper+.021*h*h*Math.sin(i*21),z+.229*x*Math.sin(i+z));
    const v=1-.29*h**6-.101*Math.sin(117*x+71*y+i+z*44);
    colors.push(v,v**1.7,v**2.35);
   }
   g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
   g.computeVertexNormals();part.removeFromParent();return g;
 });
 const fries=Array.from({length:46},(_,j)=>{
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.36,bumpMap:textures,bumpScale:.0025});
  m.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 chip;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nchip=position;');
    shader.fragmentShader='varying vec3 chip;\n'+commonGLSL+shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec2 uvChip=chip.zx+chip.y*vec2(1.1,-1.7);
     float grit=noise2(uvChip*492.);
     float caramel=noise2(uvChip*92.)*.45+grit*.55;
     diffuseColor.rgb*=mix(vec3(.49,.25,.051),vec3(1.096,1.06,.96),smoothstep(.11,.53,caramel));
    `);
  };
  const piece=mesh(meal,strips[j%7],m);
  return piece;
 });
 const other=node(meal);
 let otherKey='';
 const group=(geo,m,parent,count)=>{
  const list=new T.InstancedMesh(geo,m,count);list.frustumCulled=false;parent.add(list);return list;
 };
 const bubbleMat=new T.MeshStandardMaterial({color:0xffe69e,transparent:true,opacity:.73,metalness:.27,roughness:.15,depthWrite:false});
 const bubbles=group(new T.SphereGeometry(1,7,5),bubbleMat,root,264);
 const dummy=new T.Object3D();
 function put(obj,i,x,y,z,r,h=r){
   dummy.position.set(x,y,z);dummy.scale.set(r,h,r);dummy.updateMatrix();obj.setMatrixAt(i,dummy.matrix);
 }
 const grains=group(new T.BoxGeometry(1,1,1),cream,moving,135);
 const drips=group(new T.SphereGeometry(1,7,4),mat(0xffbb3a,.19,.23),root,62);
 bubbles.renderOrder=3;
 const straw=new T.Color(0xe7b364),gold=new T.Color(0xf39a1d),brown=new T.Color(0x411307);
 let salt=-1,saltTime=-1,serial=null;
 function step(k,u,t,dt){
  const f=k.fryer;
  const hot=f?.down?clamp(.26+f.moisture*.81,.1,1):.015;
  const down=f?.down;
  const y=down?.119:.482;
  const shake=f?.shakes?k.time-f.shakeAt:3;
  const pulse=Math.max(0,1-shake*2.4);
  const jolt=Math.sin(shake*37)*pulse;
  moving.position.set(.054*jolt,(moving.position.y||y)+(y-(moving.position.y||y))*(1-Math.exp(-dt*12))+.014*Math.abs(jolt),-.026+jolt*.047);
  moving.rotation.z=jolt*.096;moving.rotation.x=down?0:.031;
  knob.rotation.z=-(k.oil.set-177)*.047;
  lamp.material.color.setHex(k.oil.temp<k.oil.set-1?0xff9120:0xa7ff9d);
  oil.clock.value=t;oil.boil.value=hot;
  meal.visible=!!f;
  if(f){
   if(f.serial!==serial){serial=f.serial;salt=f.salt;saltTime=-1}
   const fried=f.type==='fries',thin=f.cut==='thin',thick=f.cut==='wedge';
   const nf=thin?46:thick?23:35;
   const color=clamp(f.crust,0,2.2);
   for(const [j,p] of fries.entries()){
    p.visible=fried&&j<nf;if(!p.visible)continue;
    const seed=113+j+f.shakes*271;
    const layer=Math.floor(j/(thin?11:thick?6:9)),width=thin?.69:thick?1.55:1;
    p.scale.set(width,thin?.75:thick?1.3:1,.76+roll(109*j)*.47);
    const lift=down?.018+Math.sin(3*t+j)*.012:0;
    p.position.set((roll(seed*37)-.5)*.833,.055+lift+layer*(down?.038:.055)+Math.abs(jolt)*.136*roll(j+2),(roll(seed*81)-.5)*.631);
    p.rotation.set(.54*(roll(seed*317)-.5),roll(seed*59)*3.14,seed*.63);
    const shade=clamp(color+(roll(173*j+1)-.5)*f.even*.74,0,2.16);
    p.material.color.copy(straw).lerp(gold,clamp(shade,0,1)).lerp(brown,clamp((shade-1)*.94,0,1)).multiplyScalar(.684+.36*roll(91*j+1));
    p.material.roughness=.54-.32*f.oil;
   }
   other.visible=!fried;
   const key=f.type+Math.round(f.crust*10);
   if(!fried&&otherKey!==key){
    other.clear();otherKey=key;
    const v=serving(f.type,f.crust);v.scale.setScalar(1.9);other.add(v);
   }
   other.position.y=down?-.027:0;
   if(f.salt!==salt){salt=f.salt;saltTime=t}
  }
  grains.count=f?Math.min(135,f.salt*45):0;
  for(let j=0;j<grains.count;j++){
    const rise=j>grains.count-46?clamp(1-(t-saltTime)*2.27+roll(33*j)*.152,0,1):0;
    put(grains,j,(roll(53*j)-.5)*.876,.221+.08*roll(79*j)+rise*.942,(roll(19*j)-.5)*.667,.009);
  }
  grains.instanceMatrix.needsUpdate=true;
  bubbles.count=Math.round(260*hot);
  for(let j=0;j<bubbles.count;j++){
   const q=(roll(j*73)+t*(1.7+roll(j*17)*2.39))%1;
   const r=(.01+.026*roll(j*41))*Math.sin(q*pi);
   put(bubbles,j,(roll(j*57)-.5)*1.327,.344+q*q*.027,(roll(j*133)-.5)*1.25-.026,r);
  }
  bubbles.instanceMatrix.needsUpdate=true;
  drips.count=f&&!down?Math.round(60*f.oil):0;
  for(let j=0;j<drips.count;j++){
   const q=(roll(j*81)+t*3.36)%1;
   put(drips,j,(roll(j*23)-.5)*1.127,.546-q*q*.206,(roll(j*117)-.5),.006,.015);
  }
  drips.instanceMatrix.needsUpdate=true;
 }
 return {body:root,step};
}

export class SideBench{
 constructor(env){
  const scene=this.scene=new T.Scene();
  scene.background=new T.Color(0x2d433b);scene.environment=env.texture;
  scene.environmentIntensity=.51;
  this.camera=new T.PerspectiveCamera(34,1,.03,16);
  const key=new T.DirectionalLight(0xffe4bb,2.24);
  key.position.set(-2.31,4.1,2);key.castShadow=true;
  Object.assign(key.shadow.camera,{left:-2.25,right:2.25,bottom:-2,top:2,near:.2,far:10});
  key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.00038;key.shadow.normalBias=.002;
  key.shadow.camera.updateProjectionMatrix();
  const rimLight=new T.DirectionalLight(0xa4cdff,1.3);
  rimLight.position.set(1,1.7,-2);
  scene.add(key,key.target,rimLight,new T.HemisphereLight(0xfff8eb,0xffba7b,.52));
  const light=new T.PointLight(0xffc780,.846,2.83);
  light.position.set(.597,1.82,.91);scene.add(light);
  surroundings(scene);
  this.drink=fountain(scene);this.fry=fryer(scene);this.clock=0;
  this.ray=new T.Raycaster();this.intersect=new T.Vector3();
  this.plane=new T.Plane(new T.Vector3(0,0,1),-.355);
 }
 step(k,u,dt,aspect,animate){
  this.clock+=dt;
  const fry=u.bay==='fry',cam=this.camera;
  this.fry.body.visible=fry;this.drink.body.visible=!fry;
  const factor=1/Math.tan(cam.fov*pi/360);
  const dist=fry?factor*Math.max(1.14,1.175/aspect):factor*Math.max(1.063,1.165/aspect);
  const tilt=fry?.935:.103;
  const x=fry?.084:0;
  cam.position.set(dist*Math.sin(x),dist*Math.sin(tilt)+(fry?.463:.917),dist*Math.cos(x)*Math.cos(tilt)+.12);
  cam.aspect=aspect;cam.lookAt(0,fry?.463:.917,.12);cam.updateProjectionMatrix();cam.updateMatrixWorld();
  (fry?this.fry:this.drink).step(k,u,this.clock,animate?dt:1);
 }
 hit(x,y){
  this.ray.setFromCamera({x,y},this.camera);
  const p=this.ray.ray.intersectPlane(this.plane,this.intersect);if(!p)return null;
  if(this.fry.body.visible)return Math.abs(p.x)<.754&&Math.abs(p.y-.551)<1.04?'basket':null;
  if(p.y<.161||p.y>1.614||Math.abs(p.x)>.879)return null;
  return ids[clamp(Math.floor((p.x+.872)/.436),0,3)];
 }
}
