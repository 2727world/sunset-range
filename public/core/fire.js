// Reduced heat model for a game. Seconds below are game seconds, not cooking instructions.
// Each burger has two faces and a core. Faces have independent accumulated browning.
import {freshStation,sideStep} from './sides.js';
import {clamp,styles} from './catalog.js';
export function makeKitchen(upgraded=false){
  return {time:0,upgraded,heat:3,coal:3,plates:[187,187,215],pans:[null,null,null],
    toast:null,...freshStation(),sides:[],stack:[],history:[],probe:null,waste:0,spent:0,sequence:0,grease:0};
}
export function meat(lot,style,serial) {
  const recipe=styles[style];
  return {serial,type:'meat',style,g:lot.form?.g??recipe.g,mm:lot.form?.mm??recipe.mm,grip:lot.form?.grip??null,lot:lot.id,name:lot.name,breed:lot.breed,fat:lot.fat,own:lot.own,
    quality:lot.quality,juice:lot.juice,grind:lot.grind,tender:lot.tender,flavor:lot.flavor,seconds:0,skin:[5,5],brown:[0,0],contact:[0,0],
    core:5,peak:5,water:1,oil:0,face:0,flips:0,pressed:false,onions:false,cheese:null,melt:0,smoke:0,lid:false,
    salt:0,pepper:0,grill:false,marks:[0,0],removed:null};
}
const targets=[22,122,165,198,241,295];
export function addPatty(k,i,p) {
  p.grill=i===2;
  k.pans[i]=p;
  const debt=(k.upgraded?.6:1)*p.g*.13;
  k.plates[i]=Math.max(10,k.plates[i]-debt);
  if(i!==2)k.plates[1-i]=Math.max(10,k.plates[1-i]-debt*.48);
}
export function charFlavor(p){
 // Earlier saves predate per-side grate marks. Preserve their cooked state.
 return p.marks?Math.max(...p.marks)>.105:p.grill;
}
export function slide(k,from,to){
 const p=k.pans[from];
 if(!p||!Number.isInteger(to)||to<0||to>=3||from===to)return '请选择另一个烤位';
 if(k.pans[to])return '目标烤位已占用';
 if(p.lid)return '先揭盖再移动肉饼';
 k.pans[from]=null;k.pans[to]=p;
 p.marks??=p.grill?p.brown.slice():[0,0];p.grill=to===2;
 // Moving warm beef transfers less heat than a fresh cold patty.
 const drop=Math.max(0,k.plates[to]-p.skin[p.face])*.00047*p.g*(k.upgraded?.6:1);
 k.plates[to]=Math.max(10,k.plates[to]-drop);
 if(k.probe?.serial===p.serial)k.probe.index=to;
 return '';
}
export function press(p){
  if(p.pressed||p.removed!=null||p.lid)return false;
  if(p.seconds>4||p.flips)p.water=clamp(p.water-.23,0,1);
  p.pressed=true;p.mm=Math.max(5.8,p.mm*(styles[p.style].press?.39:.68));return true;
}
export function turn(p){
  p.face=1-p.face;p.flips++;p.lid=false;
}
// A slice belongs to its patty, not to a burner or a face. A spatula
// lifts the topping clear on a turn. Cooling never unwinds a melted edge.
const softness={american:1.2,cheddar:.94,gouda:1,swiss:.9,mozz:1.09,jack:1.05,blue:.83};
export function meltStep(p,seconds,temperature,covered=false){
  const heat=clamp((temperature-33)/87,0,1.35);
  const rate=(softness[p.cheese||p.type]??1)*(.211*heat+(covered?.146:0));
  p.melt=clamp((p.melt||0)+seconds*rate,0,1);
}
function integrate(p,temp,dt,rest=false) {
  if(!rest)p.seconds+=dt;
  const f=p.face,u=1-f;
  const w=p.water;
  if(!rest)p.contact[f]+=dt;
  const thin=clamp(14/p.mm,.68,2.1),lid=p.lid&&!rest;
  const faceRate=rest?0:(!p.pressed&&styles[p.style].press?.21:p.grill?.49:p.pressed?.7:.55);
  const radiant=lid?116:rest?23:p.grill?58:43;
  const transfer=(.085-.00025*p.fat)*Math.pow(thin,.8);
  let incoming=0;
  for (let j=0;j<2;j++){
    const old=p.skin[j],contact=j===f&&!rest;
    const centerFlux=(old-p.core)*transfer;
    const env=contact?(temp-old)*faceRate:(radiant-old)*(rest?.106:lid?.145:.072);
    const drying=clamp((old-68)/42,0,1)*w;
    const evap=drying*(contact?8.4:2.3);
    p.skin[j]=clamp(old+(env-centerFlux*.9-evap)*dt,0,350);
    incoming+=centerFlux;
    if(!rest){
      const finish=Math.max(0,(old-112)/60);
      const rise=dt*Math.pow(finish,1.48)*.165*(p.pressed?1.35:1)*(p.onions?1.08:1);
      p.brown[j]=clamp(p.brown[j]+rise,0,3);
      if(contact&&p.grill&&p.marks)p.marks[j]=clamp(p.marks[j]+rise,0,3);
    }
    p.water=clamp(p.water-dt*drying*(contact?.007:.0038)*thin**.53,0,1);
  }
  p.core=clamp(p.core+(incoming*.53+(lid?1.04:0)-Math.max(0,p.core-87)*(.13+w*.47))*dt,2,210);
  p.peak=Math.max(p.peak,p.core);
  const fat=clamp((Math.max(...p.skin)-69)/92,0,1)*p.fat;
  p.oil=clamp(p.oil+fat*.0021*dt,0,1);
  if(p.cheese)meltStep(p,dt,Math.max(p.skin[u],p.core,rest?0:p.skin[f]*.67),lid);
  p.smoke=rest?Math.max(0,p.smoke-dt*.2):clamp((p.brown[f]-.65)*.54+(temp-205)*.007+p.oil*.22,0,1);
}
// Integrate at <= 50 ms for predictable results on fast and slow displays.
export function heatStep(k,seconds) {
  if(!Number.isFinite(seconds)||seconds<=0)return;
  let left=seconds;
  while(left>1e-7) {
    const dt=Math.min(.05,left);left-=dt;k.time+=dt;
    for(let i=0;i<3;i++) {
      const p=k.pans[i],grate=i===2;
      const goal=grate?targets[k.coal]+(k.coal?25:0):targets[k.heat];
      const t=k.plates[i],neighbor=grate?0:(k.plates[1-i]-t)*.032;
      const extraction=p?Math.max(0,(t-p.skin[p.face]))*.019:0;
      k.plates[i]=clamp(t+dt*((goal-t)*(goal>t?(k.upgraded?.245:.16):.13)+neighbor-extraction),10,330);
      if(!p)continue;
      integrate(p,t,dt);
      k.grease=clamp(k.grease+dt*p.oil*.75);
    }
    for(const p of k.stack)if(p.type==='meat')integrate(p,23,dt,true);
    // Cold slices can also soften in direct contact with a hot patty.
    for(let i=0;i<k.stack.length;i++){
      const layer=k.stack[i];
      if(!Object.hasOwn(softness,layer.type))continue;
      const below=k.stack[i-1],above=k.stack[i+1];
      const lower=below?.type==='meat'?Math.max(below.core,below.skin[1-below.face]):0;
      const upper=above?.type==='meat'?Math.max(above.core,above.skin[above.face]):0;
      meltStep(layer,dt,Math.max(lower,upper));
    }
    if(k.toast){
      const t=k.toast;t.seconds+=dt;
      t.brown+=dt*Math.max(0,(k.plates[1]-90)/115)*.096;
    }
    sideStep(k,dt);
    if(k.probe && k.probe.until<k.time)k.probe=null;
  }
}
export function displayProbe(k) {
 const probe=k.probe;if(!probe)return null;
 const p=probe.index<0?k.stack.find(x=>x.serial===probe.serial&&x.type==='meat'):k.pans[probe.index];
 if(!p||p.serial!==probe.serial)return null;
 return k.time<probe.start+.55?'—':p.core.toFixed(1)+' °C';
}
export function meatFlaws(p) {
 return {unsafe:p.peak<71.1,raw:Math.min(...p.brown)<.055,
  burnt:Math.max(...p.brown)>1.75,dry:p.water<.46||p.peak>99,
  cold:p.core<45,press:styles[p.style].press&&!p.pressed};
}
export function taste(p,guest='feel') {
 const flaws=meatFlaws(p);
 if(flaws.unsafe)return 0;
 const ideal=guest==='bark'?1:.76;
 const crust=p.brown.reduce((s,n)=>s+Math.max(0,Math.abs(n-ideal)-.31),0);
 const wet=Math.max(0,.71-p.water)*44+Math.max(0,p.peak-88)*.65;
 const fat=Math.abs(p.fat-(p.pressed?24:20));
 return clamp(100-crust*(guest==='bark'?24:16)-wet*(guest==='juice'?1.55:1)
  -Math.max(0,fat-5)*.85-Math.max(0,90-p.quality)*(guest==='source'?.43:.19)
  -Math.max(0,78-p.juice)*.12-Math.max(0,80-p.flavor)*.12-Math.max(0,74-p.tender)*.1
  -Math.max(0,Math.abs(p.grind-(p.pressed?4:7))-2)*1.7-(flaws.cold?13:0)
  -(flaws.press?17:0)-(p.style==='okla'&&!p.onions?13:0)
  -(p.style==='fire'&&!charFlavor(p)?12:0)+(charFlavor(p)&&guest==='smoke'?4:0)
  -Math.abs(1-p.salt)*4-Math.max(0,p.pepper-2)*5);
}
