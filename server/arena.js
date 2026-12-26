import {WebSocketServer,WebSocket} from 'ws';
import {randomUUID} from 'node:crypto';
import {playerId} from './database.js';
import {newContest,enter,command,advance,view,roomId,validCode,leave} from '../public/core/duel.js';

function send(ws,msg,reliable=true){
 if(ws?.readyState!==WebSocket.OPEN)return;
 if(ws.bufferedAmount>1048576){ws.close(1013,'slow connection');return}
 if(!reliable&&ws.bufferedAmount>65536)return;
 ws.send(JSON.stringify(msg));
}
function reject(ws,message,close=false){
 send(ws,{kind:'error',message});
 if(close)ws.close(4000,'denied');
}
export function openArena(server,db,allowed){
 const wss=new WebSocketServer({noServer:true,maxPayload:1536,clientTracking:true,perMessageDeflate:false});
 const rooms=new Map(),writes=new Set();
 let stopping=false;
 server.on('upgrade',(req,socket,head)=>{
  if(stopping||req.url!=='/play'||!req.headers.origin||!allowed(req)||wss.clients.size>=120){
    socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');return;
  }
  wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws,req));
 });
 function publish(r,force=false){
  const m=r.match;
  if(r.published===m.seq&&!force)return;
  const edge=m.phase!==r.lastPhase;
  r.published=m.seq;r.lastPhase=m.phase;
  if(m.result&&r.persisted!==m.round&&r.ids.every(Boolean)){
    r.persisted=m.round;
    const write=db.record(r.key+'-'+m.round,[...r.ids],m.result)
     .catch(e=>console.error('Result storage failed',e.code||e.name)).finally(()=>writes.delete(write));
    writes.add(write);
  }
  for(const [seat,ws] of r.clients.entries()){
   if(!ws)continue;
   send(ws,{kind:'frame',code:r.code,view:view(m,seat)},force||edge);
  }
 }
 function join(ws,msg){
  const id=playerId(msg.token);
  if(!id)return reject(ws,'本机身份无效，请刷新后重试',true);
  let r;
  if(msg.create===true){
   if(rooms.size>=60)return reject(ws,'房间已满',true);
   let code=roomId();while(rooms.has(code))code=roomId();
   r={key:randomUUID(),code,match:newContest(),clients:[null,null],ids:[null,null],last:performance.now()};
   rooms.set(code,r);
  }else if(validCode(msg.code))r=rooms.get(msg.code);
  if(!r)return reject(ws,'未找到房间，请检查六位房间码',true);
  if(r.ids.includes(id))return reject(ws,'请用另一台设备或另一份浏览器档案加入',true);
  const seat=r.clients.indexOf(null);
  const error=enter(r.match,seat,msg.name);
  if(error)return reject(ws,error,true);
  ws.seat=seat;ws.room=r;r.clients[seat]=ws;r.ids[seat]=id;r.last=performance.now();
  publish(r,true);
 }
 wss.on('connection',ws=>{
  ws.alive=true;ws.born=Date.now();ws.quota=38;ws.stamp=performance.now();
  ws.on('pong',()=>{ws.alive=true});
  ws.on('error',()=>{});
  ws.on('message',(data,binary)=>{
   const now=performance.now();
   ws.quota=Math.min(38,ws.quota+(now-ws.stamp)*.024);ws.stamp=now;
   if(--ws.quota<0||binary)return reject(ws,'操作过于频繁或格式错误',true);
   let msg;
   try{msg=JSON.parse(data.toString('utf8'))}catch{return reject(ws,'消息无法识别',true)}
   if(!ws.room){
    if(msg?.kind!=='join')return reject(ws,'请先进入房间',true);
    return join(ws,msg);
   }
   if(msg?.kind!=='act')return;
   const r=ws.room;r.last=now;
   const error=command(r.match,ws.seat,msg.action);
   if(error)return reject(ws,error);
   publish(r,true);
  });
  ws.on('close',()=>{
   const r=ws.room;
   if(stopping||!r)return;
   const seat=ws.seat;
   if(r.clients[seat]!==ws)return;
   r.clients[seat]=null;ws.room=null;
   leave(r.match,seat);
   publish(r,true);
   r.ids[seat]=null;
   if(!r.clients.some(Boolean))rooms.delete(r.code);
  });
 });
 let last=performance.now();
 const clock=setInterval(()=>{
  const now=performance.now(),seconds=(now-last)*.001;last=now;
  for(const r of rooms.values()){
    advance(r.match,Math.min(5,seconds));publish(r);
    if(now-r.last>20*60000)for(const c of r.clients)c?.close(4001,'idle');
  }
 },50);
 const heartbeat=setInterval(()=>{
  for(const ws of wss.clients){
   if(!ws.alive||(!ws.room&&Date.now()-ws.born>12000)){ws.terminate();continue}
   ws.alive=false;ws.ping();
  }
 },15000);
 return {async close(){
  stopping=true;clearInterval(clock);clearInterval(heartbeat);
  for(const ws of wss.clients)ws.terminate();
  await new Promise(ok=>wss.close(ok));
  await Promise.allSettled([...writes]);rooms.clear();
 }};
}
