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
const browser=await chromium.launch({channel:'chromium',args:['--enable-unsafe-swiftshader',...(process.env.CI?['--use-angle=swiftshader']:[])]});
try{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const p=await browser.newPage({viewport:{width:1152,height:680}});
 await p.route('https://gamesvibe.app/**',r=>r.fulfill({contentType:'text/javascript',body:'/* offline */'}));
 await p.addInitScript(()=>localStorage.setItem('sunset.v1.prefs',JSON.stringify({quality:'low',sound:false})));
 p.on('pageerror',e=>errors.push(e.message));
 p.on('response',r=>{if(r.status()>=400)errors.push(new URL(r.url()).pathname)});
 p.setDefaultTimeout(80000);
 await p.goto('http://127.0.0.1:'+server.address().port+release);
 assert(!loaded.has('models/cattle.glb'));
 for(let i=0;i<2;i++){
  if(i)await p.reload();
  await p.locator('[data-c="start"]').click();
  await p.locator('.field-screen').waitFor();
  assert(await p.locator('#view').evaluate(c=>!!c.getContext('webgl2')&&c.width>0));
 }
 for(const name of ['fonts/bevan.woff2','posters/sunset.webp','models/cattle.glb','models/diner.glb','models/rancher.glb','models/truck.glb','models/ranch.glb'])assert(loaded.has(name),name);
 assert.deepEqual(errors,[]);
 console.log('Static release with redirected JS URLs: menu, lazy 3D models, WebGL and reload passed');
}finally{
 await browser.close();server.close();server.closeAllConnections();
}
