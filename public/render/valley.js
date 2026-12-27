import * as T from 'three';
import {tex,canvasMap,blob} from './assets.js';
import {bounds} from '../core/navigation.js';
import {roll,clamp} from '../core/catalog.js';

export const commonGLSL=`
float hash12(vec2 p) {
 vec3 q=fract(p.xyx*vec3(.11369,.13787,.09987));
 q+=dot(q,q.yzx+19.19);
 return fract((q.x+q.y)*q.z);
}
float noise2(vec2 p) {
 vec2 i=floor(p), u=fract(p);
 u=u*u*(3.-2.*u);
 return mix(mix(hash12(i),hash12(i+vec2(1,0)),u.x),mix(hash12(i+vec2(0,1)),hash12(i+1.),u.x),u.y);
}
float fb(vec2 st) {
 return noise2(st)*.58+noise2(st*2.13+5.)*.26+noise2(st*4.33)*.11+noise2(st*8.77)*.05;
}
`;
export function sky(scene){
 const U={uLand:{value:tex('golden_gate_hills')},uCloud:{value:tex('belfast_sunset_puresky')},uSun:{value:new T.Vector3(.48,.24,-.79).normalize()},
   uNight:{value:0},uDusk:{value:1},uWeather:{value:0},uClock:{value:0}};
 const mat=new T.ShaderMaterial({uniforms:U,side:T.BackSide,depthWrite:false,fog:false,
 vertexShader:`varying vec3 vDirection;
 void main(){
   vDirection=position;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   gl_Position.z=gl_Position.w;
 }`,
 fragmentShader:commonGLSL+`
 uniform vec3 uSun;
 uniform sampler2D uLand,uCloud;
 uniform float uNight,uDusk,uWeather,uClock;
 varying vec3 vDirection;
 void main(){
  vec3 d=normalize(vDirection);
  float alt=max(.0,d.y);
  float phi=atan(d.x,-d.z)*.1591549+.5;
  float th=asin(clamp(d.y,-1.,1.))*.31831;
  vec3 land=texture2D(uLand,vec2(phi,.51+th*.76)).rgb;
  vec3 cloud=texture2D(uCloud,vec2(.65+phi+uClock*.00026,.493+th)).rgb;
  float dst=length(d-uSun);
  float edge=exp(-alt*4.);
  float warm=pow(max(.0,dot(d,uSun)),5.);
  vec3 daySky=mix(vec3(.091,.298,.61),vec3(.83,1.11,1.23),edge);
  daySky=mix(daySky,land*1.32,.56)+cloud.r*.19;
  vec3 sunset=mix(vec3(.041,.089,.24),vec3(1.38,.533,.181),edge);
  sunset+=warm*vec3(.81,.296,.069);
  float cm=clamp(cloud.r-.2*cloud.b,0.,1.);
  sunset*=.72+cm*.77;
  vec2 coord=d.xz/(.09+alt)*1.7;float vap=fb(coord+vec2(uClock*.003,0.));
  float cum=smoothstep(.45,.82,vap)*smoothstep(.045,.25,alt);
  sunset=mix(sunset,sunset*.57+vec3(.235,.057,.018)*edge,cum*.7);
  vec3 haze=mix(daySky,sunset,uDusk);
  haze=mix(haze,vec3(.41,.462,.502)*(.5+cloud.r),uWeather*.76);
  float stars=pow(hash12(floor(d.xz*(389.+92./(.08+alt)))),310.)*smoothstep(.04,.54,alt);
  vec3 night=mix(vec3(.002,.005,.018),vec3(.026,.048,.094),edge)+stars*.7;
  haze=mix(haze,night,uNight);
  vec3 gold=mix(vec3(1.,.93,.84),vec3(1.,.46,.115),uDusk);
  haze+=gold*pow(max(0.,1.-dst*.79),12.)*(1.-uWeather*.94)*(1.-uNight)*1.9;
  haze+=gold*.007/(dst*dst+.00082)*(1.-uWeather*.9)*(1.-uNight);
  haze+=vec3(7.,6.,4.)*(1.-smoothstep(.021,.024,dst))*(1.-uWeather*.96)*(1.-uNight);
  haze+=vec3(.42,.58,.8)*uNight*(1.-smoothstep(.015,.016,length(d-normalize(vec3(-.71,.41,-.5)))));
  if(d.y<.018) haze=mix(haze,vec3(.31,.22,.15)*(1.-uNight*.95),smoothstep(.0,.19,.018-d.y));
  gl_FragColor=vec4(haze,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`});
 const m=new T.Mesh(new T.SphereGeometry(280,40,22),mat);
 m.renderOrder=-9;m.frustumCulled=false;scene.add(m);
 return {U,m};
}
const glslGround=commonGLSL+`
uniform sampler2D uSoil,uTurf,uStone;
uniform float uWet,uFrost;
varying vec3 wPos;
float roadDist(vec2 v,vec2 a,vec2 b){
 vec2 e=b-a;float t=clamp(dot(v-a,e)/dot(e,e),0.,1.);
 return length(v-(a+t*e));
}
vec3 earth(vec2 p){
 float a=fb(p*.079),b=noise2(p*.89);
 vec2 q=p*.149;
 vec3 turf=texture2D(uTurf,q).rgb;
 vec3 soil=texture2D(uSoil,p*.206).rgb;
 vec3 stone=texture2D(uStone,p*.144).rgb;
 vec3 grass=mix(turf*vec3(.62,.99,.41),turf*vec3(1.19,1.13,.74),smoothstep(.27,.8,a));
 float r=roadDist(p,vec2(-34.,10.),vec2(17.,10.));
 r=min(r,roadDist(p,vec2(3.,11.),vec2(1.,21.)));
 r=min(r,roadDist(p,vec2(14.8,10.),vec2(15.,-3.)));
 float apron=max(abs(p.x)-8.22,abs(p.y-8.8)-5.3);
 float dirt=max(max(abs(p.x+22.)-12.,abs(p.y-.62)-6.36),-1.);
 float animal=(1.-smoothstep(-.75,.38,dirt+b*.82))*(.12+.72*smoothstep(.49,.82,a+b*.18));
 vec3 ground=mix(grass*1.52,soil*1.1,animal);
 float track=min(apron,r-1.9);
 ground=mix(ground,soil,smoothstep(-1.38,.366,-track+b*.67));
 ground=mix(ground,stone*vec3(.77,.67,.53),smoothstep(-.35,.75,-track+b*.58-.2));
 ground*=.79+.41*noise2(p*.18);
 ground=mix(ground,vec3(.38,.435,.47),uFrost*.78*smoothstep(.22,.6,a));
 return ground*(1.-uWet*.38);
}
`;
export function earth(scene,atmo) {
 const g=new T.PlaneGeometry(310,310,1,1).rotateX(-Math.PI/2);
 const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.94,normalMap:tex('dirt_n'),normalScale:new T.Vector2(.31,.31)});
 m.normalMap.repeat.set(54,54);
 const uniforms={uSoil:{value:tex('dirt')},uTurf:{value:tex('grass_ground')},uStone:{value:tex('gravel_road')},uWet:{value:0},uFrost:{value:0}};
 m.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms);
  shader.vertexShader='varying vec3 wPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwPos=(modelMatrix*vec4(position,1.)).xyz;');
  shader.fragmentShader=glslGround+shader.fragmentShader.replace('#include <map_fragment>','diffuseColor.rgb *= earth(wPos.xz);');
 };
 const plane=new T.Mesh(g,m);plane.receiveShadow=true;scene.add(plane);
 return {uniforms,m};
}
function ridges(scene){
 const stone=tex('rock_wall_02');
 for(let k=0;k<3;k++){
  const pos=[],color=[],uv=[],inds=[],n=532;
  const points=Array.from({length:n},(_,i)=>{
    const a=i*Math.PI*2/n;
    return 2.1+3.63*k+(1.82+2.32*k)*Math.abs(Math.sin(a*4+k*3)+Math.sin(a*9-2*k)*.45)+
       (1.6+k)*Math.abs(Math.sin(a*23+9*k))+roll(11072*k+i)*.49;
  });
  for(let j=0;j<8;j++)for(let i=0;i<=n;i++){
    const a=i*Math.PI*2/n,t=j/7;
    // The innermost ridge used to cut through the rear field corners.
    const edge=Math.min((Math.cos(a)<0?35:39)/Math.abs(Math.cos(a)),21/Math.abs(Math.sin(a)));
    const d=Math.max(edge,42+27*k+6*Math.sin(a*5+k))+21*t+roll(i%n+k*31+j*74)*2;
    const roadZ=Math.sin(a)*d;
    const corridor=d<84?clamp((Math.abs(roadZ-23)-11.5)/11,0,1):1;
    const h=(points[i%n]*Math.pow(t,1.27)+roll(i%n+j*91+k*27)*.75)*corridor-1;
    pos.push(-6+Math.cos(a)*d,h,Math.sin(a)*d);
    uv.push(i*.28+k,h*.24);
    const c=new T.Color(k===0?0x7b8652:k===1?0x746c64:0x777d87).multiplyScalar(.74+.58*t);
    if(h>21.4&&k===2)c.lerp(new T.Color(0xece6dc),.8);
    color.push(c.r,c.g,c.b);
    const ix=j*(n+1)+i;
    if(j&&i)inds.push(ix-n-2,ix-1,ix,ix-n-2,ix,ix-n-1);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(color,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(inds);geo.computeVertexNormals();
  const mat=new T.MeshLambertMaterial({map:stone,color:0xffffff,vertexColors:true,side:T.DoubleSide});
  mat.color.multiplyScalar(2.75);
  scene.add(new T.Mesh(geo,mat));
 }
}
// Give the first belt of trees real crowns. From a tractor's overhead
// view, two vertical cutouts would collapse into long intersecting lines.
function shelterBelt(scene){
 const vertices=[],colors=[],normals=[];
 const leaf=new T.IcosahedronGeometry(1,1);
 const points=leaf.attributes.position;
 function crown(x,y,z,rx,ry,rz,c,key){
  for(let j=0;j<points.count;j++){
   const a=points.getX(j),b=points.getY(j),d=points.getZ(j);
   const wobble=.978+.111*Math.sin(a*11+b*7+d*3+key)+.038*Math.sin(b*19+d*19+key);
   vertices.push(x+a*wobble*rx,y+b*wobble*ry,z+d*wobble*rz);
   normals.push(a,b+.22,d);
   const l=(.99+.24*b)*(.93+.12*roll(key+Math.floor(j/3)*31.771));
   colors.push(c.r*l,c.g*l,c.b*l);
  }
 }
 const trunks=new T.InstancedMesh(new T.CylinderGeometry(.084,.217,1,7),new T.MeshStandardMaterial({color:0x503421,roughness:.99}),34);
 const m=new T.Object3D();
 for(let i=0;i<34;i++){
  const x=32.32+roll(i+78.1)*5.67,z=-27.31+1.21*i+roll(i+83.3)*.93;
  const h=3.86+roll(i*.62+17)*6.81;
  const c=new T.Color().setHSL(.161+.077*roll(i+8.9),.466+.219*roll(i+7.4),.268+.154*roll(i+4.71));
  m.position.set(x,h*.36-.1,z);m.scale.set(h/8,h*.72,h/8);
  m.rotation.z=(roll(i*.382)-.5)*.103;
  m.updateMatrix();trunks.setMatrixAt(i,m.matrix);
  const base=h*.148;
  for(let j=0;j<13;j++){
   const a=j*2.4+i*.61,f=j/12;
   const r=base*(1.18-.64*f)*(.74+.4*roll(i+j*51.6));
   const offset=(1-f)*base*.99;
   crown(x+offset*Math.sin(a),h*(.441+.559*f),z+offset*Math.cos(a),r,r*1.31,r,c,i*12.4+j*.88);
  }
  if(i%2){
   const xx=30.59+roll(i+22)*1.226;
   for(let k=0;k<6;k++){
    const r=.388+.599*roll(i*11+k);
    crown(xx+Math.sin(k*1.66)*.58,r*.57,z+Math.cos(k*1.66),r,r*1.06,r,c,i*3+k);
   }
  }
 }
 leaf.dispose();
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));g.normalizeNormals();
 const foliage=new T.MeshLambertMaterial({vertexColors:true});
 foliage.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 vLeaf;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLeaf=position;');
  shader.fragmentShader=commonGLSL+'varying vec3 vLeaf;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 p=vLeaf.xz+vec2(.41,-.74)*vLeaf.y;
   float clusters=fb(4.5*p);
   float leaf=noise2(p*22.+clusters*4.5);
   if(clusters+.49*leaf<.43)discard;
   diffuseColor.rgb*=.26+1.54*smoothstep(.27,.73,clusters*.56+leaf*.44);
   diffuseColor.rgb+=vec3(.122,.143,.029)*smoothstep(.62,.94,leaf)*clusters;
  `);
 };
 const trees=new T.Mesh(g,foliage);
 trees.receiveShadow=true;trees.castShadow=true;
 scene.add(trees,trunks);
}
function forest(scene) {
 const pos=[],indices=[],uv=[],colors=[];
 for(let i=1;i<1490;i++){
  const phi=roll(i*67)*6.283,d=31+roll(i*19)*66;
  let x=d*Math.sin(phi)-5,z=d*Math.cos(phi);
  if(Math.abs(z-23)<11.8||(x<32&&x>-40&&z<16&&z>-20)||(x>10&&x<40&&z<16&&z>-27))continue;
  if(i%9===0&&z>18)continue;
  const h=3.65+8.21*roll(i*179),w=h*(.185+.089*roll(i*49));
  const c=new T.Color().setHSL(.099+.19*roll(i*2),.24,.48+roll(i*127)*.38);
  const u=(i%4)/4;
  for(let j=0;j<2;j++){
   const dir=j*Math.PI*.5-phi;
   const dx=Math.cos(dir)*w,dz=Math.sin(dir)*w;
   const idx=pos.length/3;
   pos.push(x-dx,-.14,z-dz,x+dx,-.14,z+dz,x+dx,h,z+dz,x-dx,h,z-dz);
   uv.push(u+.002,.01,u+.248,.01,u+.248,1,u+.002,1);
   for(const q of [.5,.5,1.77,1.77])colors.push(c.r*q,c.g*q,c.b*q);
   indices.push(idx,idx+1,idx+2,idx,idx+2,idx+3);
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
 const m=new T.Mesh(g,new T.MeshLambertMaterial({map:tex('firs'),alphaTest:.34,vertexColors:true,side:T.DoubleSide}));
 m.material.color.multiplyScalar(2.41);
 m.material.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`
    #include <alphatest_fragment>
    float closeFade=smoothstep(1.7,4.7,length(vViewPosition));
    if(fract(dot(gl_FragCoord.xy,vec2(.75488,.56984)))>closeFade)discard;
   `);
 };
 scene.add(m);
}
export function horizon(scene){ridges(scene);forest(scene)}
// Weathered rails, galvanized caps, amber reflectors and striped barricades.
// All five runs share a single draw call and the simulation's boundary values.
function roadside(scene){
 const {west,east,front,outer,end}=bounds;
 const pieces=[],obj=new T.Object3D(),color=new T.Color();
 function rail(x,y,z,w,h,d,tint,slant=0){
  obj.position.set(x,y,z);obj.rotation.set(slant,0,0);obj.scale.set(w,h,d);obj.updateMatrix();
  pieces.push([obj.matrix.clone(),color.setHex(tint).multiplyScalar(.78+.3*roll(pieces.length+217)).clone()]);
 }
 for(const [a,b,z] of [[-end,west,front],[east,end,front],[-end,end,outer]]){
  const n=Math.ceil((b-a)/2.57),dx=(b-a)/n;
  for(let j=0;j<=n;j++){
   const x=a+dx*j;
   rail(x,.598,z,.173,1.195,.172,0x836143);
   rail(x,1.195,z,.179,.044,.18,0xa5aba6);
   if(j===n)continue;
   for(const h of [.43,.968]){
    rail(x+dx/2,h,z,dx+.04,.163,.082,0x997855);
    rail(x,h,z,.071,.051,.194,0x413224);
   }
   if(j%3===0)rail(x,1.087,z,.081,.116,.189,0xffac44);
  }
 }
 for(const x of [-end,end]){
  const n=7,dz=(outer-front)/n;
  for(let i=0;i<=n;i++){
   const z=front+i*dz;
   rail(x,.659,z,.177,1.31,.176,0x644f39);
   rail(x,1.32,z,.179,.086,.178,0xffb531);
   if(i===n)continue;
   for(const y of [.5,1.067]){
    rail(x,y,z+dz/2,.105,.286,dz+.016,0xfff6d4);
    for(let k=0;k<5;k++)rail(x,y,z+dz*(k+.5)/5,.121,.29,.232,0xcd491d,.46);
   }
  }
 }
 const group=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.84}),pieces.length);
 pieces.forEach(([m,c],i)=>{group.setMatrixAt(i,m);group.setColorAt(i,c)});
 group.castShadow=group.receiveShadow=true;
 scene.add(group);
}
export function landscape(scene,U){
 horizon(scene);roadside(scene);
 shelterBelt(scene);
 // Tapered grass geometry, gusts anchored at the root of each blade.
 const v=[],cs=[],uv=[],indices=[];
 let count=0;
 for(let j=0;j<29127;j++){
  const x=roll(j*83+1)*85-47,z=roll(j*37+5)*56-31;
  if((x>19.9&&x<29&&z>-13&&z<1.66)||(x>15.79&&x<26.9&&z>5.56&&z<10.41)||Math.abs(z-23)<5.2||(Math.abs(x)<8.6&&Math.abs(z)<14.6)||(Math.abs(z-10)<2.5&&x>-34&&x<17)||
     (Math.abs(x-15)<4&&z>-12&&z<10)||(Math.abs(x+22)<6.2&&z<-6.9&&z>-16)||(x<-10&&x>-34&&Math.abs(z)<6.9&&roll(j*31)<.6))continue;
  const hue=roll(j*558),meadow=(x<-10&&x>-34&&Math.abs(z)<7.5);
  const c=new T.Color().setHSL(.13+.086*roll(j*57),.48,.246+hue*.19);
  for(let r=0;r<4;r++){
    const h=(.085+roll(j*43+r+1)*.224)*(meadow?.55:1);
    const a=r*2.27+j*1.472,dx=Math.sin(a),dz=Math.cos(a),w=.009+roll(j+17*r)*.009;
    const cx=x+.143*dx,cz=z+.143*dz;
    v.push(cx-w*dx,-.01,cz-w*dz,cx+w*dx,-.01,cz+w*dz,cx-.005*dx+dz*.04,h*.62,cz-.005*dz-dx*.04,cx+.005*dx+dz*.04,h*.62,cz+.005*dz-dx*.04,cx+dz*.121,h,cz-dx*.121);
    indices.push(count,count+1,count+2,count+1,count+3,count+2,count+2,count+3,count+4);count+=5;
    for(const factor of [.24,.24,.81,.91,1.6])cs.push(c.r*factor,c.g*factor,c.b*factor);
   }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(cs,3));g.setIndex(indices);
 const m=new T.ShaderMaterial({uniforms:{uClock:U.uClock,uNight:U.uNight,uDusk:U.uDusk,uWeather:U.uWeather},
  vertexColors:true,side:T.DoubleSide,
  vertexShader:`uniform float uClock,uNight,uDusk,uWeather; varying vec3 vTone;varying float fade;
  void main(){
   vec3 p=position;float v=sin(p.x*.77+p.z*.38+uClock*1.47)+.47*sin(p.x*2.4+uClock*3.);
   p.x+=v*pow(max(.0,p.y),1.45)*(.35+.46*uWeather);
   float d=length(cameraPosition-p);
   p.y*=1.-smoothstep(18.,35.,d);
   fade=smoothstep(8.,30.,d);
   vTone=color*mix(vec3(.62,.78,.55),vec3(.78,.51,.29),uDusk)*mix(vec3(1.),vec3(.017,.035,.125),uNight);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,
  fragmentShader:`varying vec3 vTone;varying float fade;
  void main(){
   gl_FragColor=vec4(vTone*(1.+fade*.19),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`});
 const grass=new T.Mesh(g,m);scene.add(grass);
 const cols=new T.Color(0x8f7c61);
 const rocks=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),new T.MeshStandardMaterial({color:0xab9b81,roughness:.94}),420);
 const dummy=new T.Object3D();let n=0;
 for(let i=1;i<=420;i++){
   const x=roll(i*443)*73-43,z=roll(i*334)*39-23;
   if(Math.abs(x)<9&&Math.abs(z)<15||Math.abs(x+22)<6.4&&z<-6)continue;
   const r=.027+roll(933*i)**4*.113;
   dummy.position.set(x,r*.2,z);dummy.rotation.set(i*.24,i*.11,i*.23);
   dummy.scale.set(r*1.5,r,r*.8);dummy.updateMatrix();rocks.setMatrixAt(n,dummy.matrix);rocks.setColorAt(n++,cols.clone().multiplyScalar(.6+roll(i*7)));
 }
 rocks.count=n;rocks.receiveShadow=true;scene.add(rocks);
 return grass;
}
export function precipitation(scene){
 const verts=new Float32Array(5000*3);
 for(let i=0;i<verts.length;i++)verts[i]=roll(i*73)*36-18;
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(verts,3));
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},f:{value:0}},
 vertexShader:`uniform float t,f;varying float snow;
 void main(){
   vec3 p=position; snow=f;
   p.x+=sin(t*.87+position.z)*.5;p.y=mod(p.y-t*mix(12.,1.25,f),20.)-4.;
   p.xz+=cameraPosition.xz;
   if(abs(p.x)<7.6&&abs(p.z)<5.2||abs(p.x-15.)<3.8&&abs(p.z+8.)<4.5||abs(p.x+22.)<6.4&&abs(p.z+11.)<5.)p.y+=8.;
   vec4 v=viewMatrix*vec4(p,1.);
   gl_PointSize=clamp(62./max(.5,-v.z),1.,16.);
   gl_Position=projectionMatrix*v;
 }`,
 fragmentShader:`varying float snow;void main(){
  vec2 p=gl_PointCoord-.5;
  p.x*=mix(6.,1.,snow);
  gl_FragColor=vec4(.82,.91,1.,(1.-smoothstep(.13,.5,length(p)))*mix(.37,.82,snow));
 }`});
 const rain=new T.Points(g,mat);rain.frustumCulled=false;scene.add(rain);return rain;
}
