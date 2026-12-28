import {clamp} from './catalog.js';

// Perceptual cues are derived from the heat simulation, including when a
// teammate is cooking. These values never feed back into doneness or score.
const sat=v=>clamp(v,0,1);
export function reaction(p,plate){
 const wet=sat(p.water),fat=sat((p.fat-4)/31);
 const surface=p.skin[p.face],oil=sat(p.oil);
 const metal=sat((plate-87)/101),boil=sat((surface-51)/75);
 const flash=sat((plate-surface-20)/134)*wet;
 const steam=metal*(.63*boil+.64*flash+.21)*wet;
 const render=sat(boil*(.23+fat*.88)+oil*.42);
 const sizzle=sat(metal*(.13+.53*render+.38*flash+.41*wet*boil))*(p.lid?.35:1);
 const film=sat((.08+.92*oil)*(.55+.68*fat)+render*.228);
 const spit=sizzle*(.52+.54*fat)*(.45+.55*wet);
 return {sizzle,steam:sat(steam)*(p.lid?.31:1),spit,oil,film,smoke:p.smoke*(p.lid?.25:1)};
}
