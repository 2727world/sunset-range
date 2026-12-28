import * as T from 'three';
import {gardeningTools} from './garden-tools.js';
import {node,mesh,box,disc,rim,mat,oval,cable} from './food.js';
import {blob,batchStatic,canvasMap,tex} from './assets.js';
import {roll,clamp} from '../core/catalog.js';
import {plotX,plotZ,rows,lanes,finished,gardenAt,crops,bedReady} from '../core/farm.js';

const tau=2*Math.PI;
const metal=mat(0x9c9a8b,.42,.7),clay=mat(0xa05330,.87);
const plank=()=>new T.MeshStandardMaterial({map:tex('wood_table'),color:0xbb874c,roughness:.82});
const tag=(p,x,y,z,word,bg='#234b38',w=.43)=>{
 const map=canvasMap(256,116,c=>{
  c.fillStyle=bg;c.fillRect(0,0,256,116);
  c.fillStyle='#ffdda0';c.textAlign='center';c.font='bold 83px Georgia';
  c.fillText(word,128,91,226);c.strokeStyle='#f2c371';c.lineWidth=4;c.strokeRect(5,5,246,106);
 });
 return mesh(p,new T.PlaneGeometry(w,w*.45),new T.MeshStandardMaterial({map,side:T.DoubleSide}),x,y,z);
};
function fieldCrop(parent,U){
 const position=[],color=[],index=[];
 function stem(x,z,h,r,width,top,tilt,col){
  const i=position.length/3;
  for(let j=0;j<=3;j++){
   const f=j/3,d=f*f*tilt;
   const w=width*(j===3?.07:j===2?.66:1);
   for(const side of [-1,1]){
    position.push(x+Math.sin(r)*d+Math.cos(r)*w*side,top+f*h,z+Math.cos(r)*d-Math.sin(r)*w*side);
    const k=.51+f*.58;color.push(col.r*k,col.g*k,col.b*k);
   }
   if(j){const n=i+j*2;index.push(n-2,n-1,n,n-1,n+1,n)}
  }
 }
 const c=new T.Color(),warm=new T.Color(0xdcb555);
 for(let i=0;i<310;i++){
  const x=(roll(i*27+156)-.5)*2.061,z=(roll(i*81+372)-.5)*1.88;
  const r=roll(i*77)*tau,h=.51+roll(i*4)*.278;
  c.set(0x4f8022).lerp(warm,roll(i*17)*.76);
  stem(x,z,h,r,.014,0,.099,c);stem(x,z,h*.76,r+1.16,.03,.01,.218,c);
  if(i%4)stem(x,z,h*.59,r-2,.029,0,.18,c);
  if(i%2)stem(x+Math.sin(r)*.083,z+Math.cos(r)*.083,.196,r,.024,h*.87,.066,warm);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(position,3));g.setAttribute('color',new T.Float32BufferAttribute(color,3));g.setIndex(index);
 const m=new T.ShaderMaterial({
  uniforms:{clock:U.uClock,gust:U.uWeather,dusk:U.uDusk},
  vertexShader:`attribute vec3 color;
   varying vec3 hue;
   uniform float clock,gust;
   void main(){
    vec3 loc=position;
    float h=length(instanceMatrix[1].xyz);
    vec4 p=modelMatrix*instanceMatrix*vec4(loc,1.);
    float a=sin(clock*1.53+p.x*.81+p.z*.731)+.54*cos(p.z*1.83+clock*2.452);
    p.x+=a*(.082+gust*.12)*loc.y*loc.y*h;
    p.z+=sin(p.z*2.27+clock*1.86)*.061*loc.y*h;
    hue=mix(vec3(.088,.173,.028),color,smoothstep(.44,.95,h));
    float grain=.73+.15*cos(p.x*9.7+p.z*3.25)+.12*cos(p.x*22.31);
    hue*=.88+.17*grain+.13*sin(p.x*5.41-p.z*.85)+.09*cos(p.z*6.47+p.x*4.3);
    hue=mix(vec3(.212,.137,.04)*grain,hue,smoothstep(.13,.27,h))*(.68+.59*loc.y);
    gl_Position=projectionMatrix*viewMatrix*p;
   }`,
  fragmentShader:`varying vec3 hue;
   uniform float gust,dusk;
   void main(){
    gl_FragColor=vec4(hue*(1.37-.54*gust-.59*dusk),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,
  side:T.DoubleSide
 });
 const inst=new T.InstancedMesh(g,m,rows*lanes);
 parent.add(inst);inst.frustumCulled=false;
 const dummy=new T.Object3D();
 const states=[];
 return plots=>{
  let changed=false;
  for(let i=0;i<rows;i++)for(let j=0;j<lanes;j++){
   const n=i*lanes+j,a=plots[i],h=a.mask&1<<j?.103:.145+.86*a.growth/100;
   if(h===states[n])continue;
   states[n]=h;changed=true;
   dummy.position.set(plotX(i),.031,plotZ(j));dummy.scale.y=h;
   dummy.rotation.y=n%2?Math.PI:0;
   dummy.updateMatrix();inst.setMatrixAt(n,dummy.matrix);
  }
  if(changed){inst.instanceMatrix.needsUpdate=true;inst.computeBoundingSphere();inst.frustumCulled=true}
 };
}
function rollBale(root){
 const p=node(root);
 const straw=mat(0xcfa040,.83),stalk=mat(0xe1b559,.82),twine=mat(0x846136,.76);
 const g=node(p,0,.566,0);g.rotation.z=Math.PI/2;
 disc(g,0,0,0,.561,1.08,straw);
 for(const y of [-.34,.34]){
  rim(g,0,y,0,.562,.016,twine);
  for(let i=0;i<6;i++)rim(g,0,Math.sign(y)*.54,0,.071+i*.084,.014,i%2?stalk:twine);
 }
 for(let i=0;i<51;i++){
  const a=i*tau/51;
  const s=box(g,.558*Math.cos(a),0,.558*Math.sin(a),.017,.981+roll(i)*.17,.022,i%3?stalk:straw);
  s.rotation.set(roll(i+8)*.05,a,0);
 }
 blob(p,0,.036,0,2.1,1.43,.69);batchStatic(p,{all:true});return p;
}
export function hayfield(scene,U){
 const parent=node(scene),wood=plank(),fixed=node(parent);
 const dirt=new T.MeshStandardMaterial({map:tex('dirt'),color:0x8a753c,roughness:1});
 const bales=[];
 const update=fieldCrop(parent,U);
 for(let i=0;i<rows;i++){
  const x=plotX(i);
  box(fixed,x,.009,-5.756,2.059,.044,13.993,dirt);
  for(const z of [1.27,-12.82]){
   const sign=node(fixed,x-.966,0,z);
   box(sign,0,.435,0,.069,.87,.069,wood);
   tag(sign,0,.841,.045,'0'+(i+1),i%2?'#8b3823':'#1a463a');
   disc(sign,0,.94,0,.053,.041,metal);
  }
  const bundle=rollBale(parent);bundle.rotation.y=.24;bundle.visible=false;bales.push(bundle);
 }
 batchStatic(fixed,{all:true});
 return farm=>{
  update(farm.rows);
  for(const [i,v] of farm.rows.entries()){
   bales[i].visible=v.mask===finished;
   if(bales[i].visible)bales[i].position.set(plotX(i),.024,plotZ(v.end));
  }
 };
}

// Curled leaf surfaces are reused by every plant, including their veins.
const leafGeometry=new Map();
function leaf(parent,len,width,col,seed,yaw,up,bend=.2){
 const key=[len,width,bend,seed%3];
 if(!leafGeometry.has(String(key))){
  const g=new T.PlaneGeometry(1,1,6,10),a=g.attributes.position;
  for(let i=0;i<a.count;i++){
   const x=a.getX(i)*2,t=a.getY(i)+.5;
   const edge=Math.pow(Math.max(.006,Math.sin(t*Math.PI)),.58);
   const ripple=Math.sin(t*26+(seed%3)*3.1)*.049*edge;
   a.setXYZ(i,x*width*(edge+ripple),len*t,bend*(t**2-.3*t)+.045*Math.abs(x)*edge+ripple*x*.4);
  }
  g.computeVertexNormals();leafGeometry.set(String(key),g);
 }
 const m=mat(col,.7);m.side=T.DoubleSide;
 const petal=mesh(parent,leafGeometry.get(String(key)),m);
 petal.rotation.set(up,yaw,0,'YXZ');return petal;
}
function plantModel(kind,grown=true){
 const root=node(null);
 const stem=mat(0x496425,.79);
 if(kind==='tomato'){
  disc(root,0,.55,0,.017,1.106,0x876238,8);
  disc(root,.047,.481,.022,.022,.977,stem,7);
  for(let i=0;i<7;i++){
   const a=i*tau*.382,r=.153+roll(i*17)*.062;
   const sprig=node(root,.048,.233+i*.098,.021);sprig.rotation.y=a;
   disc(sprig,0,.047,.107,.011,.221,stem,6).rotation.x=1.064;
   for(let j=0;j<3;j++){
    const tip=node(sprig,0,.076,.132+.054*j);
    leaf(tip,.224,.073,j%2?0x66872f:0x39662c,i,j-1,.751,.106);
   }
   if(i<5&&grown){
    const tomato=node(sprig,0,.052,r);
    oval(tomato,0,0,0,.106,.097,.105,mat([0xbb2515,0xec4217,0xa3311b,0xe55223,0x91a538][i],.32),12);
    for(let h=0;h<5;h++)leaf(node(tomato,0,.089,0),.078,.019,0x596e27,h,h*tau/5,1.52,.014);
   }
  }
 }else if(kind==='onion'){
  for(const x of [-.126,.126]){
   oval(root,x,.046,0,.145,.129,.139,mat(0x983454,.46),14);
   for(let i=0;i<8;i++)leaf(node(root,x,.116,0),.457,.022,i%2?0x729848:0x486b35,i,i*2.394,.078+roll(i*2)*.38,.075);
  }
 }else if(kind==='fries'){
  for(let i=0;i<4;i++){
   const sprig=node(root);sprig.rotation.y=i*1.57;
   disc(sprig,0,.188,.093,.014,.429,stem,7).rotation.x=.436;
   for(let j=0;j<4;j++)leaf(node(sprig,0,.12+j*.068,.07+j*.035),.239,.094,j%2?0x547f2b:0x3f702b,i+j,j%2?1:-1,.913,.079);
   if(!grown)continue;
   const bloom=node(sprig,.005,.409,.179);
   for(let j=0;j<5;j++)leaf(bloom,.069,.034,0xf4dfff,j,j*tau/5,1.035,.036);
   oval(bloom,0,.016,0,.032,.029,.032,0xffbd31,7);
   oval(root,Math.sin(i*1.57)*.19,.028,Math.cos(i*1.57)*.183,.125,.085,.091,0xba7d3c,9);
  }
 }else{
  for(let i=0;i<17;i++){
   const a=i*2.4,q=i/17,t=node(root,.03*Math.sin(a),0,.03*Math.cos(a));
   leaf(t,.336,.166,[0x47812c,0x6da838,0x9ec746,0xaccd54][Math.floor(i/4.4)],i,a,1.16-1.21*q,.148);
  }
 }
 batchStatic(root,{all:true});return root;
}

function waterCan(parent){
 const p=node(parent),m=mat(0x25645a,.46,.17);
 disc(p,0,0,0,.195,.373,m);rim(p,0,.187,0,.192,.014,metal);
 disc(p,0,.187,0,.173,.004,0x213a37);rim(p,0,-.177,0,.195,.012,metal);
 cable(p,[[0,.144,-.113],[0,.3,-.262],[0,.167,-.375],[0,-.061,-.319],[0,-.111,-.142]],.022,m,18);
 disc(p,0,.071,.306,.037,.511,m).rotation.x=.942;
 disc(p,0,.22,.508,.091,.062,metal).rotation.x=.96;
 batchStatic(p,{all:true});
 const drops=Array.from({length:14},()=>oval(p,0,0,0,.011,.036,.011,0x79bcda,6));
 p.visible=false;
 return {p,drops};
}
export function vegetablePatch(scene){
 const p=node(scene),fixed=node(p),frames=[],wood=plank();
 const dirt=[0x9a704b,0x5b4935].map(c=>new T.MeshStandardMaterial({map:tex('dirt'),color:c,roughness:.92}));
 const plants=new Map();
 for(let i=0;i<6;i++){
  const [x,z]=gardenAt(i),frame=node(fixed,x,0,z),dynamic=node(p,x,0,z);
  for(const sign of [-1,1]){
   box(frame,0,.155,sign*.91,2.611,.316,.081,wood,.016);
   box(frame,sign*1.267,.155,0,.079,.315,1.784,wood,.016);
   for(const s of [-1,1]){
    box(frame,s*1.247,.188,sign*.9,.169,.389,.162,0x774a31,.021);
    for(const y of [.116,.247])disc(frame,s*1.247,y,sign*.984,.027,.015,metal,6).rotation.x=Math.PI/2;
   }
  }
  tag(frame,-.976,.211,.959,'0'+(i+1),'#572b1a',.356);
  blob(frame,0,.013,0,3.79,2.584,.59);
  const soil=box(dynamic,0,.162,0,2.467,.193,1.75,dirt[0]);
  const bed=node(dynamic,0,.248,0);
  const compost=node(dynamic,0,.263,0);
  for(let j=0;j<52;j++){
   const spot=oval(compost,(roll(j*61)-.5)*2.32,0,(roll(j+3)-.5)*1.61,.052,.019,.045,j%2?0x79502c:0x432912,6);
   spot.rotation.y=j;
  }
  batchStatic(compost,{all:true});
  frames.push({bed,soil,compost,crop:null,x,z});
 }
 const rack=node(fixed,25.98,.032,8.27);
 for(const sign of [-1,1]){
  for(const z of [-.46,.46])box(rack,.71*sign,.536,z,.094,1.065,.091,wood);
  box(rack,0,sign*.366+.61,0,1.63,.082,1.126,wood);
  box(rack,.408*sign,1.057,0,.673,.091,.783,clay);
 }
 for(let i=0;i<24;i++){
  const o=oval(rack,(i%6-2.5)*.217,1.153+roll(i)*.036,Math.floor(i/6)*.183-.246,.108,.092,.094,i%3?0xb4321e:0xe3ad49,9);
  o.rotation.y=i;
 }
 batchStatic(fixed,{all:true});
 const tool=waterCan(p),hands=gardeningTools(p,tool);
 let splash=-1,lastTime=0;
 return (s,t,u)=>{
  const f=s.farm;
  for(const [i,b] of f.beds.entries()){
   const v=frames[i];
   const cropKey=b.crop+(bedReady(b)?'-grown':'-young');
   if(v.crop!==cropKey){
    v.crop=cropKey;v.bed.clear();
    if(b.crop){
     if(!plants.has(cropKey))plants.set(cropKey,plantModel(b.crop,bedReady(b)));
     for(let k=0;k<6;k++){
      const plant=plants.get(cropKey).clone();plant.rotation.y=k*2.414+i;
      plant.position.set((k%3-1)*.793,0,(Math.floor(k/3)-.5)*.853);v.bed.add(plant);
     }
    }
   }
   if(v.wet===false&&b.wet&&u?.kind==='garden'&&!u.hands){splash=i;lastTime=t}
   v.wet=b.wet;v.compost.visible=b.rich;
   v.soil.material=dirt[+(b.wet||s.weather==='rain')];
   if(b.crop){
    const grown=bedReady(b);
    const scale=grown?.94:.36+.447*b.age/crops[b.crop].days;
    v.bed.children.forEach((o,k)=>{
     const h=u?.i===i&&u?.hands;
     const pull=h&&h.a.op==='pickCrop'&&h.target===k?h.level:0;
     o.visible=!(b.hands?.op==='pickCrop'&&b.hands.mask&(1<<k));
     o.position.y=pull*.13;
     o.rotation.z=.12*Math.sin(pull*5.27);
     o.scale.setScalar(scale*(.93+.124*roll(k+i))*(1-Math.max(0,pull-.48)*1.81));
    });
   }
  }
  if(hands(s,t,u,frames))return;
  const e=(t-lastTime)/1.39;
  const active=splash>=0&&e<1&&u?.kind==='garden';
  tool.p.visible=active;
  if(!active)return;
  const {x,z}=frames[splash];
  tool.p.position.set(x-1.26+e*1.82,1.182,z);
  tool.p.rotation.set(1.075,1.57,0,'YXZ');
  tool.drops.forEach((o,i)=>{
   o.visible=true;const q=(i/14+e*4)%1;
   o.position.set(.142*Math.sin(i*8.64)*q,.249-.26*q,.568+.675*q);
  });
 };
}
