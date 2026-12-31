import {createServer} from 'node:http';
import {createReadStream} from 'node:fs';
import {stat} from 'node:fs/promises';
import {pipeline} from 'node:stream/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {join,extname} from 'node:path';
import {openDatabase,playerId} from './database.js';
import {openArena} from './arena.js';
import {MAX_BYTES,validSave} from '../public/core/save.js';

const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.woff2':'font/woff2',
 '.mp3':'audio/mpeg','.glb':'model/gltf-binary','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.txt':'text/plain; charset=utf-8'};
function json(res,status,body){
 res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
 res.end(JSON.stringify(body));
}
async function body(req){
 const chunks=[];let bytes=0;
 for await(const chunk of req){
  bytes+=chunk.length;if(bytes>MAX_BYTES+2048)return null;
  chunks.push(chunk);
 }
 try{return JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{return null}
}
function sameOrigin(req){
 const origin=req.headers.origin;
 if(!origin)return req.headers['sec-fetch-site']!=='cross-site';
 try{const u=new URL(origin);return ['http:','https:'].includes(u.protocol)&&u.host===req.headers.host}catch{return false}
}
async function api(req,res,path,db){
 if(!sameOrigin(req))return json(res,403,{error:'只允许同源访问'});
 if(path==='/api/health'&&req.method==='GET')return json(res,200,{ok:true,db:db.kind});
 const id=playerId(req.headers.authorization?.split(/^Bearer /)[1]);
 if(!id)return json(res,401,{error:'缺少本机身份'});
 if(path==='/api/save'&&req.method==='GET')return json(res,200,await db.get(id));
 if(path==='/api/save'&&req.method==='PUT'){
  if(!req.headers['content-type']?.startsWith('application/json'))return json(res,415,{error:'需要 JSON 存档'});
  const data=await body(req);
  if(!data||!validSave(data.save)||!Number.isSafeInteger(data.revision)||data.revision<0)return json(res,400,{error:'存档格式不兼容'});
  const saved=await db.put(id,data.save,data.revision,data.auto===true);
  if(!saved)return json(res,409,{error:'其他页面已更新进度，请先核对服务器存档'});
  return json(res,200,saved);
 }
 if(path==='/api/history'&&req.method==='GET')return json(res,200,await db.results(id));
 return json(res,404,{error:'未知接口'});
}
async function files(req,res,path,site){
 const name=path==='/'?'index.html':path==='/favicon.ico'?'posters/brand.svg':path.slice(1);
 if(!['GET','HEAD'].includes(req.method)||!(/^(?:(?:materials|models|fonts|posters|voices)\/)?[a-zA-Z0-9_-][\w.-]*$/.test(name))||!mime[extname(name)]){
  res.writeHead(404);res.end();return;
 }
 const file=join(site,name);
 let meta;
 try{meta=await stat(file)}catch{res.writeHead(404);res.end();return}
 if(!meta.isFile()){res.writeHead(404);res.end();return}
 const etag='"'+meta.size+'-'+Math.floor(meta.mtimeMs)+'"';
 const cache=/^(?:game|piece|look)-[0-9A-Z]{8}\./.test(name)?'public, max-age=31536000, immutable':'no-cache';
 res.setHeader('Cache-Control',cache);res.setHeader('ETag',etag);
 if(req.headers['if-none-match']===etag){res.writeHead(304);res.end();return}
 res.writeHead(200,{'Content-Type':mime[extname(name)],'Content-Length':meta.size});
 if(req.method==='HEAD'){res.end();return}
 await pipeline(createReadStream(file),res);
}
export async function startServer({port=Number(process.env.PORT||4250),host=process.env.HOST||'127.0.0.1',site=fileURLToPath(new URL('../exports/site/',import.meta.url)),...storage}={}){
 const db=await openDatabase(storage);
 const server=createServer({requestTimeout:15000,headersTimeout:10000},async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; worker-src 'self' blob:; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self' blob: data:; base-uri 'none'; frame-ancestors 'none'");
  try{
   const path=new URL(req.url,'http://localhost').pathname;
   if(path.startsWith('/api/'))await api(req,res,path,db);else await files(req,res,path,site);
  }catch(e){
   if(e.code!=='ERR_STREAM_PREMATURE_CLOSE'&&e.code!=='ECONNRESET')console.error('Request failed',e.code||e.name);
   if(!res.headersSent)json(res,500,{error:'请求未完成，请稍后再试'});else res.destroy();
  }
 });
 const arena=openArena(server,db,sameOrigin);
 try{await new Promise((ok,no)=>{server.once('error',no);server.listen(port,host,ok)})}
 catch(e){await arena.close();await db.close();throw e}
 let closed;
 async function stop(){
  await arena.close();
  await new Promise(ok=>{server.close(ok);server.closeAllConnections()});
  await db.close();
 }
 return {server,db,url:'http://'+host+':'+server.address().port,close:()=>closed??=stop()};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 try{
  const app=await startServer();
  console.log('Sunset Range · '+app.db.kind+' · '+app.url);
  for(const sig of ['SIGINT','SIGTERM'])process.once(sig,()=>app.close().catch(()=>{process.exitCode=1}));
 }catch(e){console.error('Cannot start Sunset Range',e.code||e.name);process.exitCode=1}
}
