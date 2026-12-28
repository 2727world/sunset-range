import {WebSocketServer,WebSocket} from 'ws';
import {randomUUID} from 'node:crypto';
import {playerId} from './database.js';
import {newRoom,seats,enter,command,advance,view,roomId,validCode,leave,continuous} from '../public/core/coop.js';
import {sample,event} from '../public/core/sync.js';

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
const slots=()=>Array(seats).fill(null);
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
  r.published=m.seq;
  const receipt=m.result&&[m.result.run,m.result.day].join('-');
  if(receipt&&r.persisted!==receipt){
    r.persisted=receipt;
    const write=db.record(r.key+'-'+r.persisted,[...r.ids],m.result)
     .catch(e=>console.error('Receipt storage failed',e.code||e.name)).finally(()=>writes.delete(write));
    writes.add(write);
  }
  let snap;
  for(const [seat,ws] of r.clients.entries()){
   if(!ws)continue;
   if(force||ws.revision!==m.revision){
    send(ws,{kind:'frame',code:r.code,...event(m,seat,force?-1:ws.revision)});
    ws.revision=m.revision;
   }else{
    snap??={kind:'sample',data:sample(m)};send(ws,snap,false);
   }
  }
 }
 function remove(r,i){
  if(!rooms.has(r.code)||!r.ids[i])return;
  r.expires[i]=null;r.keys[i]=null;r.clients[i]=null;r.ids[i]=null;
  leave(r.match,i);
  if(i===0){
   rooms.delete(r.code);
   for(const ws of r.clients)if(ws){
    ws.room=null;reject(ws,'房主已解散牧场，个人存档未受影响',true);
   }
  }else publish(r,true);
 }
 function join(ws,msg){
  const id=playerId(msg.token);
  if(!id)return reject(ws,'本机身份无效，请刷新后重试',true);
  const key=typeof msg.resume==='string'&&/^[A-HJ-NP-Z2-9]{18}$/.test(msg.resume)?msg.resume:null;
  let r;
  if(msg.create===true){
   if(rooms.size>=60)return reject(ws,'房间已满',true);
   let code=roomId();while(rooms.has(code))code=roomId();
   r={key:randomUUID(),code,match:newRoom(),clients:slots(),keys:slots(),ids:slots(),expires:slots(),last:performance.now()};
   rooms.set(code,r);
  }else if(validCode(msg.code))r=rooms.get(msg.code);
  if(!r)return reject(ws,'未找到房间，请检查六位房间码',true);
  let seat=r.ids.indexOf(id);
  if(seat>=0){
   if(!key||r.keys[seat]!==key||r.clients[seat])return reject(ws,'请用另一台设备或另一份浏览器档案加入',true);
  }else{
   if(msg.reconnect)return reject(ws,'席位已释放，请重新建房',true);
   seat=r.ids.indexOf(null);
   const error=enter(r.match,seat,msg.name);
   if(error){if(msg.create===true)rooms.delete(r.code);return reject(ws,error,true)}
  }
  ws.seat=seat;ws.room=r;ws.index=0;r.clients[seat]=ws;r.ids[seat]=id;r.keys[seat]=key;r.expires[seat]=null;r.last=performance.now();
  publish(r,true);
 }
 wss.on('connection',ws=>{
  ws.missed=0;ws.born=Date.now();ws.quota=48;ws.stamp=performance.now();
  ws.on('pong',()=>{ws.missed=0});
  ws.on('error',()=>{});
  ws.on('message',(data,binary)=>{
   const now=performance.now();
   ws.quota=Math.min(48,ws.quota+(now-ws.stamp)*.03);ws.stamp=now;
   if(--ws.quota<0||binary)return reject(ws,'操作过于频繁或格式错误',true);
   let msg;
   try{msg=JSON.parse(data.toString('utf8'))}catch{return reject(ws,'消息无法识别',true)}
   if(!ws.room){
    if(msg?.kind!=='join')return reject(ws,'请先进入房间',true);
    return join(ws,msg);
   }
   const r=ws.room;
   if(msg?.kind==='leave'){ws.room=null;remove(r,ws.seat);ws.close();return}
   if(msg?.kind==='sync'){
    ws.missed=0;
    send(ws,{kind:'frame',code:r.code,t:'sync',view:view(r.match,ws.seat)});return;
   }
   if(msg?.kind!=='act'||!Number.isSafeInteger(msg.index)||msg.index<=ws.index)return;
   ws.missed=0;ws.index=msg.index;
   const error=command(r.match,ws.seat,msg.action);
   if(error)return reject(ws,error);
   if(msg.action.op!=='pose')r.last=now;
   if(!continuous(msg.action))publish(r);
  });
  ws.on('close',()=>{
   const r=ws.room;if(stopping||!r)return;
   const i=ws.seat;
   if(r.clients[i]!==ws)return;
   r.clients[i]=null;ws.room=null;
   if(r.keys[i]){
    r.expires[i]=performance.now()+30000;
    if(r.match.tap===i&&r.match.game?.k?.cup){r.match.game.k.cup.running=false;r.match.tap=null}
   }else remove(r,i);
  });
 });
 let last=performance.now();
 const clock=setInterval(()=>{
  const now=performance.now(),seconds=(now-last)*.001;last=now;
  for(const r of rooms.values()){
    for(let i=0;i<seats;i++)if(r.expires[i]&&r.expires[i]<=now)remove(r,i);
    if(!rooms.has(r.code))continue;
    if(now-r.last>20*60000){
     const host=r.clients[0];if(host){host.room=null;reject(host,'长时间没有操作，房间已关闭',true)}
     remove(r,0);continue;
    }
    if(r.match.phase==='countdown'&&r.expires.some(Boolean))continue;
    advance(r.match,Math.min(5,seconds));publish(r);
  }
 },50);
 const heartbeat=setInterval(()=>{
  for(const ws of wss.clients){
   // Compiling a new scene can stall a budget phone for one heartbeat.
   // Require two unanswered probes, keeping the original pre-join timeout.
   if(ws.missed>=2||(!ws.room&&Date.now()-ws.born>12000)){ws.terminate();continue}
   ws.missed++;ws.ping();
  }
 },15000);
 return {async close(){
  stopping=true;clearInterval(clock);clearInterval(heartbeat);
  for(const ws of wss.clients)ws.terminate();
  await new Promise(ok=>wss.close(ok));
  await Promise.allSettled([...writes]);rooms.clear();
 }};
}
