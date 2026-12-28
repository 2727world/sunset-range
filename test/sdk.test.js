import {test} from 'node:test';
import assert from 'node:assert/strict';
import {platform} from '../public/platform/vibe.js';

function launcher(t){
 t.mock.timers.enable({apis:['setTimeout']});
 const dom={tag:null,init:0,removed:0};
 global.window={};
 global.document={
  querySelector(){return dom.tag},
  createElement(){return Object.assign(new EventTarget(),{remove(){dom.tag=null;dom.removed++}})},
  head:{appendChild(tag){assert(!dom.tag);dom.tag=tag}}
 };
 t.after(()=>{delete global.window;delete global.document});
 dom.respond=()=>{
  window.VibeHub={init:async args=>{
   assert.deepEqual(args,{work:'sunset-range',guest:'auto'});
   dom.init++;
   return {user:{isGuest:true},onAuthChange:()=>()=>{}};
  }};
  dom.tag.dispatchEvent(new Event('load'));
 };
 return dom;
}
test('a slow platform script may still connect after 12s without duplicate init or scripts',async t=>{
 const dom=launcher(t),net=platform(),updates=[],listen=()=>updates.push(net.info.label);
 const first=net.connect(listen);t.mock.timers.tick(18000);
 assert(dom.tag);assert(!net.info.ready);assert.equal(dom.removed,0);
 const again=net.connect(listen);dom.respond();
 await Promise.all([first,again]);await net.connect(listen);
 assert.equal(dom.init,1);assert(net.info.ready);
 assert.deepEqual(updates,['本机模式 · 正在重连','游客']);
});
test('an interrupted platform script can be retried after a network error or a timeout',async t=>{
 const dom=launcher(t),net=platform(),run=()=>net.connect(()=>{});
 const first=run();dom.tag.dispatchEvent(new Event('error'));await first;
 assert(net.info.error);assert(!dom.tag);
 const second=run();t.mock.timers.tick(91000);await second;
 assert(net.info.error);assert(!dom.tag);
 const third=run();dom.respond();await third;
 assert(net.info.ready);assert(!net.info.error);assert.equal(dom.init,1);
});
