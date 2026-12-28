// Emulate a CDN whose final module URLs live in a content-addressed directory.
// The test runs the actual static build. It never logs into a platform account.
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readdir,readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {join,extname} from 'node:path';
import assert from 'node:assert/strict';

const site=fileURLToPath(new URL('../dist/',import.meta.url));
const release='/_releases/current/';
const accessible=new Map(),loaded=new Set(),errors=[];
for(const name of await readdir(site,{recursive:true})){
 const key=name.replaceAll('\\','/');
 if(key.endsWith('.js'))accessible.set('/_blobs/object'+accessible.size,key);
}
const links=new Map([...accessible].map(([a,b])=>[b,a]));
const types={'.css':'text/css','.js':'text/javascript','.woff2':'font/woff2','.html':'text/html','.webp':'image/webp','.svg':'image/svg+xml','.glb':'model/gltf-binary'};
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 const name=accessible.get(path)??(path.startsWith(release)?(path.slice(release.length)||'index.html'):'');
 if(!accessible.has(path)&&links.has(name)){
  res.writeHead(302,{Location:links.get(name)});res.end();return;
 }
 if(!name||!types[extname(name)]||!/^[-a-zA-Z0-9_./]+$/.test(name)||name.includes('..')){res.writeHead(404);res.end();return}
 try{
  const data=await readFile(join(site,name));
  loaded.add(name);res.writeHead(200,{'Content-Type':types[extname(name)]+'; charset=utf-8'});res.end(data);
 }catch{res.writeHead(404);res.end()}
});
// Read the lower centre of the actual WebGL framebuffer just after a frame.
// The camera looks down at the first pen. No HUD text is drawn into this canvas.
async function checkPasture(page,slow=false){
 const frames=await page.locator('#view').evaluate((c,slow)=>new Promise(resolve=>{
  const levels=[],gl=c.getContext('webgl2');
  // Drive a few slow frame intervals even when the test machine has a GPU.
  // Keep the rasterization and framebuffer untouched. Check the resize
  // frame itself, not just the first steady frame after the transition.
  if(slow)window.slowDisplay=true;
  requestAnimationFrame(function sample(){
   const w=Math.round(c.width*.25),h=Math.round(c.height*.085);
   const data=new Uint8Array(w*h*4);
   gl.readPixels(Math.round(c.width*.417),Math.round(c.height*.25),w,h,gl.RGBA,gl.UNSIGNED_BYTE,data);
   let rgb=0;
   for(let i=0;i<data.length;i+=4)rgb+=data[i]+data[i+1]+data[i+2];
   levels.push([c.width,c.height,rgb/(w*h*3)]);
   if(levels.length<(slow?6:2))requestAnimationFrame(sample);
   else{window.slowDisplay=false;resolve(levels)}
  });
 }),slow);
 for(const [w,h,level] of frames)assert(level>24,'The first pen is black at '+w+'×'+h+' (mean RGB '+level.toFixed(2)+')');
 if(slow){
  const width=frames.at(-1)[0];
  assert(width>0&&width<=612,'Sustained slow frames did not lower pixel count: '+width);
 }
}
const browser=await chromium.launch({channel:'chromium',args:['--enable-unsafe-swiftshader',...(process.env.CI?['--use-angle=swiftshader']:[])]});
try{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const p=await browser.newPage({viewport:{width:1152,height:680}});
 await p.route('https://gamesvibe.app/**',r=>r.fulfill({contentType:'text/javascript',body:'/* offline */'}));
 await p.addInitScript(()=>{
  localStorage.setItem('sunset.v1.prefs',JSON.stringify({quality:'low',sound:false}));
  let last=-1,extra=0;
  const native=requestAnimationFrame.bind(window);
  window.requestAnimationFrame=cb=>native(t=>{
   if(t!==last){if(window.slowDisplay)extra+=200;last=t}
   cb(t+extra);
  });
 });
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(/WebGL.*(?:INVALID_|GL_INVALID)|THREE.WebGLProgram: Shader Error/.test(m.text()))errors.push(m.text().slice(0,200))});
 const ground=/\/materials\/(grass_ground|dirt|dirt_n|gravel_road)\.webp$/;
 const held=[];
 // Lose two different essential files during the first start. Both should
 // recover independently, with no second download of the diner.
 const attempts={};
 await p.route(/\/models\/(ranch|rancher|diner)\.glb$/,route=>{
  const id=new URL(route.request().url()).pathname.split('/').pop();
  attempts[id]=(attempts[id]||0)+1;
  if(id==='rancher.glb'&&attempts[id]===1)return route.abort('connectionreset');
  if(id==='ranch.glb'&&attempts[id]===1)return route.fulfill({status:200,body:'glTF'});
  return route.continue();
 });
 const trail=/\/models\/(horse|sheepdog)\.glb$/;
 const late=[];
 await p.route(trail,r=>{late.push(r)});
 await p.route(ground,route=>{held.push(route)});
 p.on('response',r=>{if(r.status()>=400)errors.push(new URL(r.url()).pathname)});
 p.setDefaultTimeout(80000);
 await p.goto('http://127.0.0.1:'+server.address().port+release);
 assert(!loaded.has('models/cattle.glb'));
 for(let i=0;i<2;i++){
  if(i)await p.reload();
  await p.locator('[data-c="start"]').click();
  await p.locator('.field-screen').waitFor();
  assert(await p.locator('#view').evaluate(c=>!!c.getContext('webgl2')&&c.width>0));
  if(!i){
   await checkPasture(p,true);
   assert.deepEqual(attempts,{'ranch.glb':2,'rancher.glb':2,'diner.glb':1});
   assert(!loaded.has('models/horse.glb')&&!loaded.has('models/sheepdog.glb'));
   await p.unroute(trail);await Promise.all(late.map(r=>r.continue()));
   assert.equal(held.length,4);
   assert(!loaded.has('materials/grass_ground.webp'));
   await p.unroute(ground);
   await Promise.all(held.map(async route=>{
    await route.continue();
    const response=await route.request().response();
    assert(response?.ok());await response.finished();
   }));
  }
  await checkPasture(p);
 }
 for(const name of ['fonts/bevan.woff2','posters/sunset.webp','models/cattle.glb','models/diner.glb','models/rancher.glb','models/truck.glb','models/ranch.glb'])assert(loaded.has(name),name);
 assert.deepEqual(errors,[]);
 console.log('Static release with redirected JS URLs: menu, lazy 3D models, delayed terrain, isolated GLB retries, late trail models, WebGL and reload passed');
}finally{
 await browser.close();server.close();server.closeAllConnections();
}
