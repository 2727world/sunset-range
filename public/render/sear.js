import * as T from 'three';
import {clamp,roll} from '../core/catalog.js';
import {reaction} from '../core/sizzle.js';
import {commonGLSL} from './valley.js';
import {node} from './food.js';

const tau=Math.PI*2;
const unit=v=>clamp(v,0,1);
const oilPlane=new T.PlaneGeometry(.94,.94).rotateX(-Math.PI/2);
function sheen(root,seed){
 const uniforms={clock:{value:0},fat:{value:0},simmer:{value:0},radius:{value:.26},seed:{value:seed}};
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms,
  vertexShader:`varying vec2 st;varying vec3 eye;
   void main(){
    vec4 world=modelMatrix*vec4(position,1.);
    st=position.xz;eye=cameraPosition-world.xyz;
    gl_Position=projectionMatrix*viewMatrix*world;
   }`,
  fragmentShader:commonGLSL+`
   uniform float clock,fat,simmer,radius,seed;
   varying vec2 st;varying vec3 eye;
   void main(){
    vec2 p=st+seed;
    float r=length(st);
    float churn=fb(34.*p+.6*vec2(sin(clock),cos(clock*.8)));
    float flow=fb(p*10.+churn*.48);
    float edge=radius+.008+.067*fat+(flow-.5)*.19+simmer*(churn-.5)*.051;
    float film=1.-smoothstep(-.003,.002,r-edge);
    // Separate beads merge into the larger pool. Small concentric waves
    // move outward from the meat, with a changing normal rather than a decal.
    vec2 cell=floor(p*37.);
    vec2 f=fract(p*37.)-.5;
    float rnd=hash12(cell);
    float dotR=.071+.29*abs(sin(16.*rnd+clock*(.5+simmer)));
    float bead=(1.-smoothstep(dotR-.09,dotR,length(f)))*
      smoothstep(.59,.91,rnd)*(1.-smoothstep(.008,.091,r-edge));
    float a=max(film,bead)*(1.-smoothstep(.419,.451,r));

    float wave=sin(r*237.+churn*21.-15.*clock);
    float rim=1.-smoothstep(.0007,.0047,abs(r-edge+.003));
    float grain=noise2(p*147.+churn+clock*.18);
    float h=flow*.008+grain*.00063+churn*.0021+wave*.00034*simmer+rim*.0014+bead*.003;
    vec3 N=normalize(vec3(-dFdx(h)*193.,1.,-dFdy(h)*193.));
    vec3 R=reflect(-normalize(eye),N);
    float longLight=smoothstep(.80,.954,-R.z)*smoothstep(.16,.6,R.y);
    float shine=pow(max(0.,dot(R,normalize(vec3(-.32,.68,-.73)))),69.);
    float spark=pow(max(0.,dot(R,normalize(vec3(.57,.74,-.37)))),90.);
    vec3 color=vec3(.036,.018,.008)+vec3(.13,.055,.007)*(.12+flow*.52);
    color+=vec3(1.,.655,.252)*(.13*longLight+shine*1.27+spark*2.24+rim*.25+bead*.38);
    color*=.75+.22*simmer+.36*fat;
    if(a<.012)discard;
    gl_FragColor=vec4(color,a*(.55+.28*fat)*smoothstep(.045,.126,fat+simmer*.094));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
 const sheet=new T.Mesh(oilPlane,m);sheet.position.y=.0041;sheet.renderOrder=2;root.add(sheet);
 return {uniforms,sheet};
}

// Unit domes in a single draw. The bright line represents the strip light
// on the splashback. A darker underside reads against both iron and coals.
const sphere=new T.SphereGeometry(1,9,6);
const bubbleGlass=new T.ShaderMaterial({
 vertexShader:`varying vec3 vN;varying float k;
 void main(){
  vN=normalMatrix*normal;
  k=fract(instanceMatrix[3].x*127.);
  gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
 }`,
 fragmentShader:`varying vec3 vN;varying float k;
 void main(){
  vec3 N=normalize(vN);float f=pow(1.-clamp(N.z,0.,1.),2.);
  float spec=pow(max(0.,dot(N,normalize(vec3(-.35,.59,.7)))),19.);
  float strip=pow(max(0.,dot(N,normalize(vec3(.32,.39,.82)))),29.);
  vec3 g=mix(vec3(.09,.032,.009),vec3(.52,.213,.041),.41-.36*N.y);
  g*=.65+.56*k;
  g+=vec3(1.29,.89,.41)*(f*.39+spec*2.3+strip*.84);
  gl_FragColor=vec4(g,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`});
const profiles=Array.from({length:264},(_,i)=>{
 const a=tau*roll(i*311+68);
 return {x:Math.cos(a),z:Math.sin(a),key:roll(i*63+.38),reach:roll(i+35),size:roll(i*71+22),speed:roll(i*88+149)};
});

export function hotOil(parent,x,y,z,grill){
 const root=node(parent,x,y,z),mesh=new T.InstancedMesh(sphere,bubbleGlass,profiles.length);
 mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(mesh);
 const film=grill?null:sheen(root,Math.abs(29*x+1.24));
 const dummy=new T.Object3D();
 let residue=0,lastRadius=0;
 function reset(){residue=0;lastRadius=0;root.visible=false;mesh.count=0}
 function update(now,p,plate,model,dt,motion=true){
  const contact=p&&model?reaction(p,plate):null;
  const impulse=contact?Math.max(unit(1-(now-model.start-.16)*2.7),unit(1-(now-model.pressAt)*2.8),
    unit(1-Math.abs(now-model.flipAt-.382)*3.75)):0;
  const r=model?.spin.scale.x??lastRadius;
  lastRadius=r;
  const energy=contact?unit(contact.sizzle*(1+impulse*.41)):0;
  const level=contact?contact.film*unit(contact.sizzle*7+contact.oil*2):0;
  residue=Math.max(residue-dt*(p?.096:.21),level);
  root.visible=energy>.016||!!film&&residue>.03;
  if(!root.visible){mesh.count=0;return contact}
  const seconds=motion?now:now*.27;
  if(film){
   const {uniforms:u,sheet}=film;
   u.clock.value=seconds;u.simmer.value=energy;u.fat.value=residue;
   u.radius.value=r*(p?1:.52+.48*residue);
   sheet.visible=residue>.057||energy>.05;
  }
  let count=0;
  for(let i=0;i<profiles.length&&p;i++){
   const q=profiles[i],a=q.key;
   const t=(seconds*(1.7+q.speed*3.87)+q.reach*8.21)%1;
   let distance,height,size,aspect;
   if(i<172){
    if(a>energy*(grill?.171:1.06))continue;
    distance=r*(.944+.106*q.speed)+(.026+.046*residue)*q.reach*q.reach+.006*t;
    size=(.003+.012*q.size*q.size)*Math.sin(t*Math.PI*.86)*(.82+.34*energy);
    height=.005+size*.23;aspect=.47+.4*t;
    if(grill){
     // Fat falls between grate bars rather than forming a pool on open fire.
     distance=r*(.94+.08*q.speed);
     height=.009-.148*t*t;aspect=.57+1.64*t;
    }
   }else if(i<229){
    if(!motion||a>contact.spit*(.72+impulse*.86)||p.lid)continue;
    // Each splash has its own launch velocity and a ballistic return.
    const flight=.14+q.speed*.217,phase=(now+q.reach*2.61)%(flight+.24);
    if(phase>=flight)continue;
    const e=phase/flight;
    distance=r*.974+(.045+.128*q.reach)*e;
    height=.013+4.905*phase*(flight-phase)*(1+impulse*1.14);
    size=(.003+.005*q.size)*(.84+.41*impulse);
    aspect=.69+.9*Math.abs(1-2*e);
   }else{
    if(grill||p.lid||p.cheese||p.onions||now-model.flipAt<.401||a>energy*unit(p.oil*4))continue;
    distance=r*(.23+.65*q.reach);
    height=model.height*(1.018-.017*q.reach);
    size=(.004+.008*q.size)*(.7+.3*Math.sin(t*tau));aspect=.48;
   }
   dummy.scale.set(size,size*aspect,size*(.84+.4*q.speed));
   dummy.position.set(q.x*distance,height,q.z*distance);
   dummy.updateMatrix();mesh.setMatrixAt(count++,dummy.matrix);
  }
  mesh.count=count;mesh.instanceMatrix.needsUpdate=true;
  return contact;
 }
 return {root,mesh,film,update,reset};
}
