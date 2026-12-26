import {startMeat,ranchStart} from '../public/core/herd.js';
import {hotSides,isDrink,iceVolume} from '../public/core/sides.js';
import {styles} from '../public/core/catalog.js';
import {heatStep,makeKitchen} from '../public/core/fire.js';
import {operate,stockRoom,newTicket} from '../public/core/kitchen.js';

export function fixture(seed=9,day=1){
 const s={...ranchStart(),day,seed,owns:{},k:makeKitchen(),stock:stockRoom(),regulars:{},money:500};
 startMeat(s);s.ticket=newTicket(s,0);
 return s;
}
// A deterministic player, going through the same commands as the web UI.
export function cook(s,dispatch=a=>operate(s,a),advance=n=>heatStep(s.k,n)){
 const t=s.ticket,act=(op,i=0,id=null,params={})=>{
  const e=dispatch({op,i,id,...params});if(e)throw new Error(op+': '+e);
 };
 const fire=t.style==='fire';
 const span={house:9,thick:11,fire:8.2,smash:6.6,okla:6.7,stuff:10,melt:9}[t.style];
 const sides=t.sides.slice();
 for(const id of sides){
   const spec=t.extras?.[id]??{};
   act('side',0,id,spec);
   if(hotSides.includes(id)){
    const duration=(id==='rings'?11:id==='corn'?16:spec.cut==='wedge'?17:spec.cut==='thin'?10:13)*(spec.crisp?1.17:1);
    act('lower');advance(duration/2);act('shake');advance(duration/2);act('raise');advance(1.5);
    for(let n=0;n<(spec.salt??1);n++)act('sprinkle');
    act('takeSide');
   }else if(isDrink(id)){
    act('ice',0,null,{value:spec.ice??2});
    const c={ice:spec.ice??2,size:spec.size};
    act('pour',0,null,{value:true});advance((.85-iceVolume(c))/(c.size==='large'?.21:.272));
    act('pour',0,null,{value:false});advance(.8);act('cap');
   }
 }
 if(t.toast!=='none'&&t.toast!=='any')act('toast',0,t.bun);
 else act('add',0,t.bun);
 const slots=fire?[2]:Array.from({length:t.patties},(_,i)=>i);
 for(let x=0;x<(fire?t.patties:1);x++){
   for(const i of slots){
     act('drop',i,null,t);act('season',i,'salt');
     if(t.style==='okla')act('season',i,'onion');
     if(styles[t.style].press)act('press',i);
   }
   if(!x&&t.toast==='light'){advance(3);act('takeToast');advance(span-3)}
   else advance(span);
   for(const i of slots){act('flip',i);if(t.cheese)act('season',i,t.cheese)}
   if(!x&&t.toast==='dark'){advance(2);act('takeToast');advance(span-2)}
   else advance(span);

   for(const i of slots)act('lift',i);
 }
 for(const id of t.veg)act('add',0,id);
 for(const id of t.sauces)act('add',0,id,{light:t.amount==='light'});

 act('close');
}
