import {knifePlan,millPlan} from '../public/core/handwork.js';

// Execute the actual authority commands, with the caller responsible for
// validation or retransmission at each step. No instant-grind test backdoor.
export function* finishKnife(s){
 while(s.prep?.step==='slicing'){
  const w=s.prep,p=knifePlan(w);
  yield {op:'slice',id:w.lot.id,task:p.axis,i:p.done,value:p.aim};
 }
}
export function* finishMill(s){
 while(s.prep?.step==='milling'){
  const w=s.prep,p=millPlan(w);
  yield p.loaded?{op:'crank',id:w.lot.id,i:p.turns+1}:{op:'loadHopper',id:w.lot.id,i:p.feeds};
 }
}
export function* millByHand(s,a){
 yield* finishKnife(s);
 yield a;
 yield* finishMill(s);
}
