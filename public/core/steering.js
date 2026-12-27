import {clamp} from './catalog.js';

export const wrapAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const followAngle=(from,to,dt,rate=12)=>wrapAngle(from+wrapAngle(to-from)*(1-Math.exp(-rate*dt)));

// Use the same signed steering axes on a touch stick and the keyboard. A small
// sideways wobble should not continuously curve a straight walk on a phone.
function axis(v,threshold=.14){
 return Math.sign(v)*clamp((Math.abs(v)-threshold)/(1-threshold),0,1);
}
export function controls(keys,stick){
 const key=(a,b)=>Number(keys.has(a)||keys.has(b));
 const forward=key('KeyW','ArrowUp')-key('KeyS','ArrowDown')-axis(stick.y);
 const right=key('KeyD','ArrowRight')-key('KeyA','ArrowLeft')+axis(stick.x,.19);
 return {forward:clamp(forward,-1,1),right:clamp(right,-1,1),
  side:Number(keys.has('KeyR'))-Number(keys.has('KeyQ')),
  tilt:Number(keys.has('PageUp'))-Number(keys.has('PageDown')),center:keys.has('Home'),
  run:keys.has('ShiftLeft')||keys.has('ShiftRight')||Math.abs(stick.y)>.94,brake:keys.has('Space')};
}

// A/D rotate the body, W/S move along that heading. Never derive the next
// heading from the interpolated camera (holding a key would feed back into it).
export function steer(yaw,move,dt){
 const f=move.forward||0,side=move.side||0;
 const turn=(move.right||0)*(f?2.18:2.64)*dt;
 const angle=wrapAngle(yaw-turn),den=Math.max(1,Math.hypot(f,side));
 const pace=f*(f<0?.67:1)/den,lateral=side*.81/den;
 const x=-Math.sin(angle)*pace+Math.cos(angle)*lateral;
 const z=-Math.cos(angle)*pace-Math.sin(angle)*lateral;
 return {angle,x,z};
}
