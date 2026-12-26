import {read,write,validSave} from '../core/save.js';
import {isView} from '../core/duel.js';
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
 let revision=read('revision',0),pending=Promise.resolve(),allowAuto=false;
 const info={kind:'node',label:'单机档案',ready:false,error:false,user:null};
 const apiClient={
  info,
  async connect(notify){
   try{
    const [server,remote]=await Promise.all([api('health'),api('save')]);
    info.label='本机档案';info.db=server.db;info.ready=true;info.error=false;
    info.user={name:info.label,isGuest:false};
    allowAuto=revision===remote.revision||remote.revision===0;
    if(!remote.revision)revision=0;
    notify();return remote.save;
   }catch(e){info.ready=false;info.error=true;notify();return null}
  },
  async get(){
   const data=await api('save');
   if(!data.save||!validSave(data.save))return null;
   return {save:data.save,accept(){
    revision=data.revision;write('revision',revision);allowAuto=true;
   }};
  },
  async put(save,auto=false){
   if(auto&&!allowAuto)return false;
   const snapshot=structuredClone(save);
   const next=pending.then(async()=>{
    if(!allowAuto&&auto)return false;
    try{
     const result=await api('save',{revision,save:snapshot});
     revision=result.revision;write('revision',revision);allowAuto=true;return true;
    }catch(e){if(e.status===409)allowAuto=false;throw e}
   });
   pending=next.catch(()=>{});return next;
  },
  history:()=>api('history'),
  async join({create,code,name},events){
   const u=new URL('./play',location.href);u.protocol=u.protocol==='https:'?'wss:':'ws:';
   const ws=new WebSocket(u);
   let quit=false,connected=false,reason='房间连接中断，请重新进入';
   const timer=setTimeout(()=>{if(!connected)ws.close()},12000);
   ws.addEventListener('open',()=>ws.send(JSON.stringify({kind:'join',create,code,token,name})));
   ws.addEventListener('message',e=>{
    let msg;try{msg=JSON.parse(e.data)}catch{return}
    if(quit)return;
    if(msg.kind==='frame'&&isView(msg.view)){
     connected=true;clearTimeout(timer);events.frame(msg.view,msg.code);
    }else if(msg.kind==='error'){
     reason=msg.message;events.error(msg.message);
    }
   });
   ws.addEventListener('close',()=>{clearTimeout(timer);if(!quit)events.closed(reason)});
   return {
     send(action){if(ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify({kind:'act',action}))},
     leave(){quit=true;clearTimeout(timer);ws.close()}
   };
  }
 };
 return apiClient;
}
