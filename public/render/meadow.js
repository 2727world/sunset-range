// Meadow paths are cut into a rolling height field. The boundary of the
// moving water is the very same contour used by the grazing simulation.
import * as T from 'three';
import {sward} from './sward.js';
import {farmsteads} from './outposts.js';
import {windpumps} from './windpumps.js';
import {woodland} from './woodland.js';
import {trailSight} from './sight.js';
import {coverGLSL,wildflowers} from './wildflowers.js';
import {commonGLSL} from './valley.js';
import {fieldUniforms,fieldGLSL,rollingGround,lakes,banks,divide,landSurface} from './uplands.js';
import {extent} from '../core/country.js';
import {tex,batchStatic,canvasMap} from './assets.js';
import {node,box,mat,disc,mesh,cable,oval} from './food.js';
import {heightAt,creek,hinge,mouth,gateOffset} from '../core/range.js';
import {roll} from '../core/catalog.js';
const pi=Math.PI;
const trailGLSL=`
float road(vec2 p,vec2 a,vec2 b){
 vec2 d=b-a;
 return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));
}
float riverX(float z){return 25.5+1.47*sin(z*.26)+1.42*sin(z*.077);}
float pathDist(vec2 q){
 vec2 k=vec2(.15,11.);
 float d=road(q,vec2(.1,45.),k);
 d=min(d,road(q,k,vec2(-19.,-4.)));
 d=min(d,road(q,k,vec2(21.,-.5)));
 d=min(d,road(q,k,vec2(3.,-16.5)));
 d=min(d,road(q,vec2(-19.,-4.),vec2(-20.,-22.)));
 return d;
}`;
function soil(scene,U){
 const floor=new T.MeshStandardMaterial({roughness:.953,normalMap:tex('dirt_n'),normalScale:new T.Vector2(.26,.26)});
 const maps={roadTex:{value:tex('gravel_road')},soilTex:{value:tex('dirt')},pastureTex:{value:tex('grass_ground')}};
 floor.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,maps,U);
  shader.vertexShader='varying vec2 worldXZ;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nworldXZ=position.xz;');
  shader.fragmentShader=commonGLSL+trailGLSL+fieldGLSL+`
   varying vec2 worldXZ;
   uniform sampler2D roadTex,soilTex,pastureTex;
   uniform vec2 feed;
   uniform float uWeather,frost,barrelsOn;
   vec3 getGround(vec2 p){
    float a=fb(p*.114), b=noise2(p*.783), c=noise2(p*3.);
    vec2 q=p+vec2(.42*sin(p.y*.45)+.52*a,.49*sin(p.x*.84)+.43*b);
    float path=1.-smoothstep(.42,2.36,pathDist(q)+.73*b+.42*c);
    float pen=(1.-smoothstep(8.,11.,abs(p.x)))*smoothstep(16.,19.,p.y)*(1.-smoothstep(32.5,35.,p.y+b));
    float rut=abs(abs(p.x+.17*sin(p.y*.51))-.93);
    float track=(1.-smoothstep(.08,.45,rut+c*.21))*smoothstep(31.,35.,p.y)*(1.-smoothstep(43.,50.,p.y));
    path=max(path,track*.84);
    float west=1.-smoothstep(7.38,9.98,length(q-vec2(-19.,-4.)));
    float east=1.-smoothstep(7.62,10.1,length(q-vec2(3.,-16.6)));
    vec3 g=texture2D(pastureTex,p*.129).rgb;
    vec3 grass=g*mix(vec3(1.37,1.2,.6),vec3(.45,1.04,.39),a);
    grass=mix(grass,g*vec3(.62,1.38,.67),west*feed.y);
    grass=mix(grass,g*vec3(1.32,1.39,.56),east*feed.x);
    vec3 dirt=texture2D(soilTex,p*.183).rgb*vec3(1.72,1.44,1.099);
    float bank=abs(riverX(p.y)+3.19-p.x)-3.19;
    float cut=west*(1.-feed.y)+east*(1.-feed.x);
    pasture(grass,cut,path,bank,g,p,q,a,c);
    vec3 base=mix(grass*1.32,dirt*1.12,clamp(path+pen*(.71+.35*b)+.71*cut,0.,1.));
    float penEdge=max(abs(q.x)-10.16,abs(q.y-2.34)-11.42);
    float arena=barrelsOn*(1.-smoothstep(-.76,1.16,penEdge+.42*c));
    base=mix(base,dirt*vec3(1.38,1.18,.922),arena*.89);
    vec3 stone=texture2D(roadTex,p*.29).rgb*vec3(1.59,1.31,1.034);
    base=mix(stone,base,smoothstep(.16,2.8,bank+.81*c-.49*b));
    base*=.71+.38*a+.19*b;
    base=mix(base,vec3(.56,.61,.63),.92*frost*smoothstep(.15,.73,a)*(.99-.6*path));
    return base*(1.-uWeather*.16);
   }
   `+shader.fragmentShader.replace('#include <map_fragment>','diffuseColor.rgb*=getGround(worldXZ);');
 };
 const survey=rollingGround(scene,floor);
 const water=new T.ShaderMaterial({uniforms:U,
  vertexShader:`varying vec2 v;void main(){v=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:commonGLSL+trailGLSL+`
   varying vec2 v;
   uniform float uClock,uDusk;
   uniform vec3 noses[8],bank,haze;
   uniform float mist,uNight,uWeather;
   uniform vec4 wake;
   uniform int nRings;
   void main(){
    float d=v.x-riverX(v.y);
    float t=uClock;
    bool still=bank.z>0.;
    if(still){
     vec2 side=v-bank.xy;
     float a=atan(side.x,side.y),phase=bank.x*.37;
     d=bank.z+.39*sin(3.*a+phase)+.31*cos(5.*a+phase)+.17*sin(7.*a-phase)-length(side);
    }
    if(!still&&(d<-.92||d>8.22))discard;
    vec2 q=v*vec2(3.48,8.2);
    float wave=fb(q*.28-vec2(.08,.83)*t);
    q+=vec2(wave*4.,1.14*wave);
    float ripples=noise2(q*vec2(.92,1.7)-vec2(-.18,1.5)*t);
    float warp=noise2(q*vec2(.69,1.02)+vec2(.12,-.73)*t);
    float riffle=smoothstep(.865,.985,ripples+.07*warp);
    float rings=0.;
    for(int j=0;j<8;j++){
     if(j>=nRings)break;
     float r=distance(v,noses[j].xy);
     rings+=noses[j].z*(1.-smoothstep(0.,1.41,r))*pow(.5+.5*cos(r*18.-t*7.1),7.);
    }
    // A spreading V follows the breast as the mallard paddles. When
    // it dives, tighter circular ripples start at the tip of the bill.
    vec2 rel=v-wake.xy;
    float shade=0.;
    if(wake.w>0.&&dot(rel,rel)<3.24){
     vec2 fwd=vec2(sin(wake.z),cos(wake.z));
     vec2 local=vec2(dot(rel,vec2(fwd.y,-fwd.x)),dot(rel,fwd));
     float bow=abs(local.x)+local.y*.46;
     float trail=(1.-smoothstep(.03,.27,local.y))*(1.-smoothstep(.24,1.7,-local.y));
     rings+=.49*wake.w*trail*(1.-smoothstep(.0,.07,abs(bow-.165+.018*wave)));
     float radius=length(rel-fwd*.21);
     rings+=wake.w*(1.-smoothstep(.16,1.23,radius))*pow(.5+.5*cos(radius*27.-t*8.8),6.);
     shade=.42*(1.-smoothstep(.085,.32,length(local*vec2(1.12,.72))));
    }
    vec3 pale=vec3(.259,.401,.301),deep=vec3(.024,.089,.098);
    vec3 col=mix(pale,deep,smoothstep(-.68,3.17,d+.56*warp));
    col=mix(col,vec3(.216,.531,.678),clamp(.22+.74*(ripples-.51)+.56*(wave-.46),0.,1.)*.72);
    if(still){
     float sky=.57+.08*cos(v.x*.8+v.y*1.4+.68*warp);
     float branches=smoothstep(.43,.65,fb(v*vec2(.72,.22)+warp*.23))*(1.-smoothstep(.2,3.16,d));
     col=mix(col,vec3(.21,.51,.602),sky*.51);
     col*=1.-.48*branches;
     col+=vec3(.098,.24,.18)*(1.-smoothstep(0.,1.15,d));
    }
    col*=1.-shade;
    col+=.086*warp+.14*riffle+.54*rings;
    col*=mix(vec3(.91,1.,1.),vec3(1.46,.83,.66),uDusk);
    float sparkle=smoothstep(.96,1.064,ripples+.066*sin(v.y*53.+warp*3.+t));
    col+=vec3(1.8,1.58,1.2)*sparkle;
    col+=vec3(.25,.27,.23)*(1.-smoothstep(.012,.084,abs(d+.73+.076*sin(v.x*7.+t*2.))));
    float distanceFog=mist*length(v-cameraPosition.xz);
    col=mix(col*(1.-.8*uNight-.14*uWeather),haze,1.-exp(-distanceFog*distanceFog));
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
 lakes(scene,U,water);return survey;
}
function vegetation(scene,U){
 // Each clump shares a blade mesh. Wind changes the tips, and the same patch
 // that an animal has cropped stays short when it walks away.
 const grass=new T.InstancedBufferGeometry(),pos=[],shade=[],inds=[];
 for(let j=0;j<5;j++){
  const a=j*2.399,b=Math.sin(a),c=Math.cos(a),r=.19*Math.sin(j*7.16),x=r*c,z=r*b;
  const h=.65+.37*Math.abs(Math.cos(j*5.21)),k=pos.length/3;
  const base=.017;
  pos.push(x+b*base,-.033,z-c*base,x-b*base,-.033,z+c*base,x+c*.068+b*.011,h*.66,z+b*.068-c*.011,
   x+c*.068-b*.011,h*.66,z+b*.068+c*.011,x+c*.27,h,z+b*.27);
  shade.push(.4,.46,.88,.92,1.52);
  inds.push(k,k+1,k+2,k+2,k+1,k+3,k+2,k+3,k+4);
 }
 grass.setIndex(inds);grass.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 grass.setAttribute('shade',new T.Float32BufferAttribute(shade,1));
 const points=[],props=[],colors=[],flowers=[];
 for(let i=1;i<61500;i++){
  const verge=i>=59000;
  const x=verge?(roll(i*13)-.5)*25:roll(i*13)*74-39,z=verge?33+roll(i*773)*10:roll(i*773)*69-34,d=creek(z)-x;
  if(d<.2||!verge&&Math.abs(x)<9.9&&z>17.3||verge&&Math.abs(x)<2.02)continue;
  const w=Number(Math.hypot(x+19,z+4)<9.24),e=Number(Math.hypot(x-3,z+16.6)<9.3);
  const reed=d<.88&&(Math.abs(z)>8||i%13===0);
  const path=z>11?Math.abs(x):Math.min(Math.abs(x+(11-z)*1.26),Math.abs(x-(11-z)*.111),Math.abs(x-(11-z)*1.8));
  if(!reed&&!w&&!e&&(path<1.23||roll(164*i)<.32))continue;
  if(!reed&&d<1.87&&roll(991*i)<.77)continue;
  const y=heightAt(x,z);
  const h=(reed?.86:w?.321:e?.336:.235)*(.5+.93*roll(i*17));
  const col=new T.Color().setHSL((w?.235:e?.177:.148)+roll(i*51)*.057,.39+roll(i*9)*.32,.209+.21*roll(i*7));
  points.push(x,y,z,h);props.push(w,e,i*19.29);
  colors.push(col.r,col.g,col.b);
  if(roll(i*59)<(reed?.38:w?.19:e?.19:.048))flowers.push([x,y,z,h,reed?0:w?1:e?2:3]);
 }
 for(const [k,a,n] of [['root',points,4],['props',props,3],['tint',colors,3]])grass.setAttribute(k,new T.InstancedBufferAttribute(new Float32Array(a),n));
 grass.instanceCount=points.length/4;
 grass.boundingSphere=new T.Sphere(new T.Vector3(),67);
 const material=new T.ShaderMaterial({uniforms:U,side:T.DoubleSide,
  vertexShader:coverGLSL+`
  uniform vec2 feed;
  uniform float uClock,uDusk,uWeather,frost;
  attribute vec4 root;attribute vec3 props,tint;attribute float shade;
  varying vec3 col;
  void main(){
   vec3 v=position;
   float lean=0.,g=coverAt(root.xz);
   float lift=root.w*g*(1.-.71*dot(props.xy,vec2(1.)-feed.yx));
   float a=sin(props.z),b=cos(props.z);
   v.xz=mat2(a,b,-b,a)*v.xz;
   v.y*=lift;
   lean=sin(root.x*.47+root.z*.8+uClock*1.86)+.37*cos(root.z*1.21+uClock*3.41);
   v.x+=lean*max(0.,v.y)*(.26+.27*uWeather);
   v+=root.xyz;
   col=tint*shade*.89*mix(vec3(1.01,1.04,.88),vec3(1.14,.82,.48),uDusk);
   col*=.91+.26*cos(root.z*.72+root.x*.54)+.025*lean;
   col=mix(col,vec3(.59,.62,.55),frost*.64);
   gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
  }`,
  fragmentShader:`varying vec3 col;
   void main(){gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
 scene.add(new T.Mesh(grass,material));
 const buds=wildflowers(scene,U,flowers),dummy=new T.Object3D();
 const rocks=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),new T.MeshStandardMaterial({roughness:.84}),914);
 for(let i=0;i<914;i++){
  const z=roll(1+i*17)*80-40,x=creek(z)+roll(17+i*37)*2.9-1.57;
  const r=.037+roll(11*i+2)**2*(Math.abs(z)<12&&x>creek(z)-.31?.092:.32);
  dummy.position.set(x,heightAt(x,z)+r*.16,z);dummy.rotation.set(i*.57,i*.16,i*.18);dummy.scale.set(r*1.38,r*.8,r);dummy.updateMatrix();
  rocks.setMatrixAt(i,dummy.matrix);rocks.setColorAt(i,new T.Color(0x9f967d).multiplyScalar(.42+.68*roll(i*7)));
 }
 rocks.receiveShadow=true;scene.add(rocks);
 // Roots are distributed by seed, so a shorter prefix covers the entire
 // valley. Keep rocks in place as navigation cues.
 const total=grass.instanceCount;
 return density=>{buds(density);grass.instanceCount=Math.ceil(total*density)};
}
function backdrop(scene,assets,U){
 const sight=trailSight();
 divide(scene);const shores=banks(scene);
 const timber=new T.MeshStandardMaterial({map:tex('weathered_brown_planks'),color:0xb88553,roughness:.9});
 const pale=new T.MeshStandardMaterial({map:tex('worn_planks'),color:0xf0c483,roughness:.86});
 const iron=mat(0x565f60,.37,.53),dark=mat(0x41474b,.47,.39);
 const yard=node(scene);
 const rail=(a,b)=>{
  const count=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/2.87);
  let prev;
  for(let i=0;i<=count;i++){
   const t=i/count,x=a[0]+t*(b[0]-a[0]),z=a[1]+t*(b[1]-a[1]),y=heightAt(x,z);
   const pivot=node(yard,x,y,z);
   const post=box(pivot,0,.73,0,.188,1.57,.188,timber);
   post.rotation.y=i*.056;
   box(pivot,0,1.518,0,.205,.06,.205,iron).rotation.y=i*.056;
   if(prev){
    const dx=x-prev.x,dz=z-prev.z,dy=y-prev.y;
    const segment=node(yard,x-dx/2,y-dy/2,z-dz/2);
    segment.rotation.y=-Math.atan2(dz,dx);
    const length=Math.hypot(dx,dz,dy);
    for(const h of [.366,.793,1.221]){
     box(segment,0,h,.068,length,.134,.084,timber).rotation.z=Math.asin(dy/length);
    }
   }
   prev={x,y,z};
  }
 };
 for(const side of [-1,1]){
  rail([hinge*side,mouth],[9.96*side,mouth]);
  rail([9.96*side,mouth],[9.96*side,32.94]);
  rail([9.96*side,32.94],[2.16*side,32.94]);
  rail([2.28*side,33.12],[3.09*side,41.2]);
  rail([9.96*side,mouth],[side<0?extent.left:24.75,mouth]);
 }
 rail([extent.left,mouth],[extent.left,extent.top]);rail([extent.left,extent.top],[creek(extent.top),extent.top]);
 // The return lane ends at a real latched loading gate. The narrow dirt
 // trail outside used to look walkable even though it is off the map.
 const end=node(yard,0,0,32.94);
 for(const side of [-1,1]){
  for(const y of [.3,.7,1.1,1.5])box(end,side*1.066,y,0,2.06,.137,.092,pale);
  for(const x of [.108,1.993])box(end,side*x,.91,.081,.122,1.44,.091,timber);
  box(end,side*1.05,.91,.083,2.16,.123,.087,timber).rotation.z=side*.566;
  for(const y of [.27,1.516]){
   box(end,side*1.94,y,-.062,.518,.091,.036,dark);
   disc(end,side*2.075,y,-.066,.049,.214,iron,9);
   for(const x of [1.746,1.846,1.963])disc(end,side*x,y,-.086,.025,.018,iron,8).rotation.x=pi/2;
  }
 }
 box(end,0,1.1,-.077,.58,.127,.067,dark,.014);
 box(end,-.066,1.143,-.129,.261,.045,.063,0xe4bb69,.01);
 for(const x of [-.235,.235])disc(end,x,1.097,-.119,.034,.029,iron,8).rotation.x=pi/2;
 // Sliding bar and braces. Each leaf has its own hinge.
 const gates=[];
 for(const side of [-1,1]){
  const x=side*hinge,pivot=node(scene,x,0,mouth-gateOffset);
  box(yard,x,1.12,mouth,.284,2.28,.28,timber);
  box(yard,x,2.25,mouth,.32,.09,.32,iron);
  const panel=node(pivot,-side*2.515,0,0);
  for(const y of [.28,.703,1.14,1.53])box(panel,0,y,0,4.94,.17,.093,pale);
  for(const x of [-2.367,0,2.367])box(panel,x,.9,.069,.18,1.53,.113,timber);
  for(const x of [-1.185,1.185])box(panel,x,.915,.072,2.584,.142,.082,timber).rotation.z=-.469*Math.sign(x);
  for(const y of [.279,1.519]){
   box(panel,side*2.053,y,.151,.82,.11,.023,iron);
   for(const dx of [1.728,1.86,2.133,2.36])disc(panel,dx*side,y,.185,.032,.022,dark,8).rotation.x=pi/2;
   disc(panel,2.48*side,y,.119,.064,.373,iron,12);
   box(yard,x,y,mouth-.102,.152,.163,.288,iron,.016);
  }
  box(panel,-side*2.297,1.15,.146,.313,.186,.18,dark);
  box(panel,-side*2.294,1.142,.257,.171,.036,.079,0xe8bb66);
  batchStatic(pivot,{all:true});sight.include(pivot,true);gates.push({pivot,side});
 }
 const start=mouth+.142;
 for(const side of [-1,1]){
  // A painted height mark on each gatepost.
  for(let i=0;i<3;i++)box(yard,side*hinge,1.73+.104*i,mouth+.15,.22,.052,.03,0xffd080);
 }
 const marker=(x,z,word,sub,color,angle=0)=>{
  const r=node(yard,x,heightAt(x,z),z);r.rotation.y=angle;
  for(const sign of [-1,1]){
   box(r,sign*1.116,1.16,0,.13,2.447,.15,timber);
   box(r,sign*1.116,2.363,.004,.149,.079,.168,iron,.006);
   for(const y of [1.561,2.297])disc(r,sign*1.116,y,.156,.027,.038,iron,8).rotation.x=pi/2;
  }
  box(r,0,1.941,.085,2.94,1.045,.127,pale,.028);
  const map=canvasMap(768,264,(ctx,w,h)=>{
   ctx.fillStyle=color;ctx.fillRect(0,0,w,h);
   ctx.strokeStyle='#f6cd92';ctx.lineWidth=6;ctx.strokeRect(8,8,w-16,h-16);
   ctx.fillStyle='#ffedc4';ctx.textAlign='center';ctx.font='bold 44px Georgia';ctx.fillText('✦   SUNSET  •  RANGE   ✦',384,66);
   ctx.font='900 81px sans-serif';ctx.fillText(word,384,161,705);
   ctx.font='bold 36px sans-serif';ctx.fillText(sub,384,224,705);
  });
  mesh(r,new T.PlaneGeometry(2.84,.96),new T.MeshBasicMaterial({map,toneMapped:false}),0,1.94,.155);
 };
 marker(-7.49,start,'WEST CLOVER','01   /   WEST MEADOW','#2d5846');
 marker(7.49,start,'WHITE CREEK','03   /   RIVER WALK','#325c64');
 marker(-19.7,19.13,'OPEN RANGE','05   /   WILLOW BEND','#6e3324');
 marker(15.75,19.2,'MOON LAKE','10   /   NORTH TRAIL','#6e522b');
 const barn=assets.ranch.getObjectByName('Barn').clone();
 barn.position.set(79,1.65,-45.6);scene.add(barn);sight.include(barn);
 const tower=node(scene,78,1.64,-41.8);
 for(const name of ['Mill','Rotor'])tower.add(assets.ranch.getObjectByName(name).clone());
 sight.include(tower);
 for(const name of ['Silos','Hay']){
  const item=assets.ranch.getObjectByName(name).clone();
  item.position.set(79,1.65,-45.6);scene.add(item);sight.include(item);
 }
 batchStatic(yard,{all:true});sight.include(yard,true);
 // Birch and pine silhouettes stop outside the stock fences.
 const trees=node(scene),material=new T.MeshLambertMaterial({map:tex('firs'),alphaTest:.44,side:T.DoubleSide});
 material.color.multiplyScalar(1.29);
 for(let i=1;i<=322;i++){
  let x=roll(i*633)*117-61,z=roll(i*473)*101-51;
  if(z<33&&x<39||Math.abs(x-49)<12&&z<-27)continue;
  if(z>=33&&Math.abs(x)<13&&z<38)continue;
  if(z>33&&z<44&&Math.abs(x)<5.6)continue;
  if(Math.abs(x-28)<8||Math.abs(x)<16&&z<0)continue;
  const h=4+9*roll(i*783);
  const g=new T.PlaneGeometry(h*.532,h),uv=g.attributes.uv;
  for(let j=0;j<uv.count;j++)uv.setX(j,((i%4)+.01+uv.getX(j)*.98)/4);
  for(let j=0;j<2;j++){
   const t=new T.Mesh(g,material);trees.add(t);t.rotation.y=j*pi/2+i*.726;t.position.set(x,h*.476+landSurface(x,z),z);
  }
 }
 batchStatic(trees,{all:true});sight.include(trees);
 // Group leaf faces by detail level across every branch. Dropping a
 // level thins each tree equally, including the far bank's shrubs.
 const plumage=[],tones=[],faces=[[],[],[]];
 function spray(x,y,z,size,seed,summer){
  // Dappled tufts of leaves are lit individually, with a warmer top surface.
  for(let m=0;m<127;m++){
   const k=seed*129+m*17.76,spin=k*7.126;
   const h=roll(k)*2-1,w=Math.sqrt(1-h*h),r=(.29+.71*Math.sqrt(roll(k*13)))*size;
   const dx=Math.sin(spin)*r*w,dy=h*r*.8,dz=Math.cos(spin)*r*w;
   const colour=new T.Color().setHSL((summer?.218:.175)+roll(9*k)*.076,.24+roll(k*13)*.36,.228+.144*roll(k*3)+.087*h);
   for(let n=0;n<3;n++){
    const a=spin+n*1.88,R=(.09+.16*roll(k*8+n))*Math.min(size,1.23);
    const sx=R*Math.cos(a),sz=R*Math.sin(a),idx=plumage.length/3;
    plumage.push(x+dx-sx*.62,y+dy-R*.48,z+dz-sz*.62,x+dx-sz*.62,y+dy+R*.13,z+dz+sx*.62,
     x+dx+sx*1.47,y+dy+R*(.55+n*.31),z+dz+sz*1.47,x+dx+sz*.72,y+dy+R*.23,z+dz-sx*.72);
    for(const l of [.57,.82,1.36,1.09])tones.push(colour.r*l,colour.g*l,colour.b*l);
    faces[m<34?0:m<77?1:2].push(idx,idx+1,idx+2,idx,idx+2,idx+3);
   }
  }
 }
 const bark=mat(0x664832,.89);
 for(const [i,x,z] of [[1,-26,23.3],[2,-30,22.4],[3,-35,23.3],[4,12.4,20.6],[5,-14.5,19.6],[6,36,-29.54],[7,36,-5.3],[8,37.5,-9.2],[9,38,1.9],[10,37.6,-19.7],[11,-23,20.54]]){
  const trunk=node(scene,x,landSurface(x,z),z);
  const branch=(pts,r)=>cable(trunk,pts,r,bark,9,6);
  branch([[0,-.27,0],[.147,1.85,-.071],[-.21,4.38,.14],[.46,6.7,0]],.217);
  for(let j=0;j<8;j++){
   const q=i*413+j*29,a=q*2.46,dx=3.53*Math.cos(a),dz=3.53*Math.sin(a);
   const h=4.45+roll(q*47)*3.03;
   branch([[0,2.49+.218*j,0],[dx*.38,h*.78,dz*.55],[dx*.87,h,dz*.97]],.109);
   for(let k=0;k<4;k++){
    const scale=1.17+1.17*roll(k+413*q),l=roll(k*17+q);
    const cx=dx*.77+Math.cos(k*5.17)*l*2.28,cy=h+k*.332,cz=dz*.81+Math.sin(k*5.17)*l*2.28;
    branch([[dx*.38,h*.78,dz*.55],[cx*.81,h*.96,cz*.81],[cx,cy,cz]],.06);
    spray(x+cx,trunk.position.y+cy,z+cz,scale,k+q*17,i%4!==0);
   }
  }
  batchStatic(trunk,{all:true});sight.include(trunk);
 }
 for(let j=0;j<82;j++){
  const z=roll(j*773)*82-41,x=creek(z)+7.58+roll(j*2.48)*2.05;
  spray(x,.62,z,.58+roll(j*3.1)*.86,j*21,true);
 }
 const canopy=new T.BufferGeometry();
 canopy.setAttribute('position',new T.Float32BufferAttribute(plumage,3));
 canopy.setAttribute('color',new T.Float32BufferAttribute(tones,3));canopy.setIndex(faces[0].concat(faces[1],faces[2]));canopy.computeVertexNormals();
 const leafMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 // All levels share the same indexed four-vertex sprays. Derive a local
 // vein coordinate from the corner index instead of another large UV buffer.
 leafMat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{uClock:U.uClock,uWeather:U.uWeather});
  shader.vertexShader='uniform float uClock,uWeather;varying vec2 lobe;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   int corner=gl_VertexID&3;
   float u=corner==1?-1.:corner==3?1.:0.;
   float v=corner==0?-1.:corner==2?1.:0.;
   lobe=vec2(u,v);
   float rustle=sin(position.x*.47+position.z*.8+uClock*1.86)+.37*cos(position.z*1.21+uClock*3.41);
   transformed.xz+=vec2(1.,.28)*rustle*(.044+.066*uWeather)*(.8+.2*v);
  `);
  shader.fragmentShader='varying vec2 lobe;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float vein=abs(lobe.x),h=lobe.y;
   float span=max(fwidth(lobe.y),fwidth(lobe.x));
   float detail=1.-smoothstep(.038,.36,span);
   if(detail>0.){
    float w=1.-abs(h);
    float ribs=fract(4.*h-2.38*vein);
    if(vein>w*(1.-detail*(.18*w+.094*ribs)))discard;
    float mid=1.-smoothstep(.004,.023+span,vein);
    float rib=1.-smoothstep(.0,.17+span,abs(ribs-.5));
    diffuseColor.rgb*=1.+detail*(.32*mid+.13*rib-.097*vein+.063*sign(lobe.x));
   }
  `);
 };
 const leaves=new T.Mesh(canopy,leafMat);
 leaves.castShadow=true;leaves.receiveShadow=true;scene.add(leaves);sight.include(leaves);
 const limits=[faces[0].length,faces[0].length+faces[1].length,canopy.index.count];
 return {shores,include:sight.include,track:sight.track,rotor:tower.getObjectByName('Rotor'),gates,foliage:level=>canopy.setDrawRange(0,limits[level])};
}
function skyLife(scene){
 const birds=[];
 for(let j=0;j<11;j++){
  const body=node(scene);
  const wings=[];
  oval(body,0,0,0,.074,.059,.17,0x443b31,8);
  for(const side of [-1,1]){
   const w=node(body);wings.push(w);
   oval(w,side*.2,0,.018,.24,.027,.084,0x4e4a42,8);
   oval(w,side*.55,-.024,-.041,.217,.017,.063,0x362f28,8).rotation.y=side*.27;
  }
  birds.push({body,wings});
 }
 return (t,arena)=>{
  for(const [i,{body,wings}] of birds.entries()){
   body.visible=!arena;
   const a=.09*t+i*.057,b=3.7*Math.sin(i*78);
   body.position.set(-17+37*Math.sin(a)+b,11+Math.sin(a*3)+i*.42,-6+28*Math.cos(a)+b);
   body.rotation.y=a+pi*.5;
   wings[0].rotation.z=-(wings[1].rotation.z=.17+Math.sin(t*7+i)*Math.pow(.5+.5*Math.sin(t*1.48+i),3)*.515);
  }
 };
}
export function makeMeadow(scene,assets,U){
 Object.assign(U,{feed:{value:new T.Vector2(1,1)},frost:{value:0},nRings:{value:0},nCrop:{value:0},nMats:{value:0},
  barrelsOn:{value:0},sightLine:{value:new T.Vector4(0,0,0,0)},wake:{value:new T.Vector4()},traces:{value:Array.from({length:3},()=>new T.Vector3(99,99,0))},
  mats:{value:Array.from({length:4},()=>new T.Vector3())},noses:{value:Array.from({length:8},()=>new T.Vector3())},crop:{value:Array.from({length:16},()=>new T.Vector3())}});
 fieldUniforms(U);const relief=soil(scene,U),grass=vegetation(scene,U);
 const back=backdrop(scene,assets,U);
 const stations=farmsteads(scene,assets.rancher,U,back.include);
 const outer=sward(scene,U),mills=windpumps(scene,assets,U,back.include),woods=woodland(scene,U,back.include);
 let density=.7;
 return {...back,grass:d=>{density=d;grass(d)},birds:skyLife(scene),
  update(s,dt,my,motion,close){
   relief(my.x,my.z,!close);back.shores(my.x,my.z);
   stations(s,dt,my,motion);
   outer(my.x,my.z,density,close);mills(s,dt,my,motion);woods(my.x,my.z,!close);
  }
 };
}
