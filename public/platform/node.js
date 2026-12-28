import {read,write,validSave} from '../core/save.js';
import {roomId,intent} from '../core/coop.js';
import {applySample,applyEvent} from '../core/sync.js';
function credential(){
 const key=read('credential');
 if(typeof key==='string'&&/^[a-f0-9]{64}$/.test(key))return key;
 const v=Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');
 write('credential',v);return v;
}
const token=credential();
async function api(name,body){
 const res=await fetch('./api/'+name,{method:body?'PUT':'GET',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
   body:body?JSON.stringify(body):undefined,cache:'no-store',signal:AbortSignal.timeout(10000)});
 const obj=await res.json();
 if(!res.ok)throw Object.assign(Error(obj.error||'服务器暂时不可用'),{status:res.status});
 return obj;
}
export function platform(){
 let revision=read('revision',0),pending=Promise.resolve(),allowAuto=false,unconfirmed=null;
 async function send(packet){
  try{
   const result=await api('save',packet);
   revision=result.revision;write('revision',revision);
   allowAuto=true;unconfirmed=null;
  }catch(e){
   if(e.status===409){allowAuto=false;unconfirmed=null}
   // A timeout is ambiguous. Keep the exact last write for the next
   // attempt, never give a different snapshot an unverified revision.
   if(packet.auto&&(!e.status||e.status>=500))unconfirmed=packet;
   throw e;
  }
 }
 const info={kind:'node',label:'单机档案',ready:false,error:false,user:null};
 const apiClient={
  info,
  async connect(notify,canResume){
   try{
    const [server,remote]=await Promise.all([api('health'),api('save')]);
    info.label='本机档案';info.db=server.db;info.ready=true;info.error=false;
    info.user={name:info.label,isGuest:false};
    allowAuto=revision===remote.revision||remote.revision===0;
    if(!remote.revision)revision=0;
    // A closing tab can finish its PUT after the document has gone away,
    // losing the reply that carries the new revision. Only fast-forward an
    // empty slot or the exact same snapshot. Different saves still conflict.
    else if(!allowAuto&&validSave(remote.save)&&canResume?.(remote.save)){
     revision=remote.revision;write('revision',revision);allowAuto=true;
    }
    notify();return remote.save;
   }catch(e){info.ready=false;info.error=true;notify();return null}
  },
  async get(){
   const data=await api('save');
   if(!data.save||!validSave(data.save))return null;
   return {save:data.save,accept(){
    revision=data.revision;write('revision',revision);allowAuto=true;unconfirmed=null;
   }};
  },
  async put(save,auto=false){
   if(auto&&!allowAuto)return false;
   const snapshot=structuredClone(save);
   const next=pending.then(async()=>{
    if(!allowAuto&&auto)return false;
    if(unconfirmed?.revision===revision&&allowAuto){
     const prior=unconfirmed;
     await send(prior);
     if(auto&&JSON.stringify(prior.save)===JSON.stringify(snapshot))return true;
    }
    await send({revision,save:snapshot,auto});
    return true;
   });
   pending=next.catch(()=>{});return next;
  },
  history:()=>api('history'),
  async join({create,code,name},events){
   const u=new URL('./play',location.href);u.protocol=u.protocol==='https:'?'wss:':'ws:';
   const resume=roomId()+roomId()+roomId();
   let ws,quit=false,seen=null,timer,retry,since=0,order=0,reason='房间连接中断，请重新进入';
   const send=data=>{if(ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify(data))};
   function connect(){
    ws=new WebSocket(u);
    timer=setTimeout(()=>ws.close(),seen?8000:12000);
    ws.addEventListener('open',()=>send({kind:'join',create:!seen&&create,code,token,name,resume,reconnect:!!seen}));
    ws.addEventListener('message',e=>{
     let msg;try{msg=JSON.parse(e.data)}catch{return}
     if(quit)return;
     if(msg.kind==='frame'||msg.kind==='sample'){
      const latest=msg.kind==='sample'?applySample(seen,msg.data):applyEvent(seen,msg);
      if(!latest){
       if(msg.kind==='frame'&&msg.t==='sync'&&msg.view?.seq===seen?.seq){clearTimeout(timer);since=0}
       else if(msg.kind==='frame'&&msg.t!=='sync')send({kind:'sync'});
       return;
      }
      code=msg.code||code;seen=latest;clearTimeout(timer);since=0;events.frame(latest,code);
     }else if(msg.kind==='error'){
      reason=msg.message;events.error(msg.message);
     }
    });
    ws.addEventListener('close',e=>{
     clearTimeout(timer);if(quit)return;
     if(seen&&e.code!==4000){
      if(!since){since=Date.now();events.error('连接中断，正在恢复协作席位…')}
      if(Date.now()-since<28000){retry=setTimeout(connect,640);return}
     }
     quit=true;events.closed(e.code===4000?reason:'连接已断开，请重新进入房间');
    });
   }
   connect();
   return {
     send(a){if(!quit&&seen&&!since)send({kind:'act',index:++order,action:intent(seen,a)})},
     leave(){quit=true;clearTimeout(timer);clearTimeout(retry);send({kind:'leave'});ws.close()}
   };
  }
 };
 return apiClient;
}
