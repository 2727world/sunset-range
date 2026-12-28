import test from 'node:test';
import assert from 'node:assert/strict';
import {Group} from 'three';
import {hotOil} from '../public/render/sear.js';
import {meat,makeKitchen,addPatty,heatStep,turn,slide} from '../public/core/fire.js';
import {reaction} from '../public/core/sizzle.js';
import {Sound} from '../public/audio.js';

function cook(fat=24){
 const k=makeKitchen(),p=meat({fat,id:'G12',name:'Test',grind:6},'house',117);
 addPatty(k,0,p);return {k,p};
}
const model=()=>({start:0,pressAt:-5,flipAt:-5,spin:{scale:{x:.26}},height:.108});
test('heat cues react to contact, rendered fat, the cool face and the lid without changing doneness',()=>{
 const {k,p}=cook();
 assert.equal(reaction(p,56).sizzle,0);
 assert.equal(reaction(p,56).steam,0);
 const start=reaction(p,k.plates[0]);
 assert.ok(start.steam>0&&start.sizzle>0);
 heatStep(k,9);
 const before=structuredClone(k),hot=reaction(p,k.plates[0]);
 const lean=reaction({...p,fat:9,oil:p.oil*.4},k.plates[0]);
 const lid=reaction({...p,lid:true},k.plates[0]);
 assert.ok(hot.film>start.film&&hot.film>lean.film&&hot.spit>lean.spit);
 assert.ok(lid.sizzle<hot.sizzle*.5&&lid.steam<hot.steam*.5);
 assert.deepEqual(k,before);
 turn(p);const turned=reaction(p,k.plates[0]);
 assert.ok(turned.sizzle>0&&turned.steam>0&&turned.film>0);
});
test('one instanced oil field per burner follows transfers, calms with reduced motion and fades off heat',()=>{
 const {k,p}=cook(),root=new Group(),iron=hotOil(root,-1,0,0,false),grate=hotOil(root,1,0,0,true);
 const m=model();
 iron.update(1,p,22,m,.016);
 assert.equal(iron.root.visible,false);
 heatStep(k,9);
 iron.update(9,p,k.plates[0],m,.016);const count=iron.mesh.count;
 assert.ok(count>20&&iron.film.sheet.visible);
 iron.update(9,p,k.plates[0],m,.016,false);
 assert.ok(iron.mesh.count<count);
 m.flipAt=9;turn(p);
 iron.update(9.38,p,k.plates[0],m,.016);
 assert.ok(iron.mesh.count>0&&iron.mesh.count<=iron.mesh.instanceMatrix.count);
 assert.ok(iron.mesh.instanceMatrix.array.every(Number.isFinite));
 assert.equal(slide(k,0,2),'');
 iron.update(9.45,null,k.plates[0],null,.07);
 assert.equal(iron.mesh.count,0);assert.ok(iron.root.visible);
 grate.update(9.45,p,k.plates[2],m,.07);
 assert.equal(grate.film,null);assert.ok(grate.mesh.count>0);
 iron.update(16,null,k.plates[0],null,6.55);
 assert.equal(iron.root.visible,false);
 grate.reset();assert.equal(grate.root.visible,false);assert.equal(grate.mesh.count,0);
});
test('Web Audio keeps the pan and grease loops separate, delays the landing sound and mutes both on pause',()=>{
 const sound=new Sound(true),{k,p}=cook();
 sound.ctx={currentTime:12};sound.sounds=new Map();
 for(const id of ['wind','rain','hiss','fat','tap','motor']){
  sound[id]={set(v){this.value=v},filter:{frequency:{setTargetAtTime(){}}}};
 }
 const events=[];sound.burst=(...args)=>events.push(args);
 const frame=()=>sound.frame({state:'shift',k},null,.1,false,null);
 heatStep(k,8);frame();
 assert.ok(sound.hiss.value>0&&sound.fat.value>0);
 assert.ok(events.some(e=>e[5]===.062));
 turn(p);events.length=0;frame();
 assert.ok(events.some(e=>e[5]===.309));
 sound.muteAmbience();
 assert.equal(sound.hiss.value,0);assert.equal(sound.fat.value,0);
 k.pans[0]=null;frame();
 assert.equal(sound.sounds.size,0);assert.equal(sound.hiss.value,0);
});
