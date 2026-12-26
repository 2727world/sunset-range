// Windows ZIP entrypoint. Start the built site with the bundled copy of Node.
import {spawn} from 'node:child_process';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {startServer} from '../../server/index.js';
import {openDatabase} from '../../server/database.js';

const file=fileURLToPath(new URL('../../data/sunset.db',import.meta.url));
const storage={file,mysql:''};
try{
 if(process.argv.includes('--stats')){
  const db=await openDatabase(storage);
  try{
   const s=await db.stats();
   console.table({'经营档案':s.saves,'最长经营日数':s.longest,'联机对战':s.duels,'两人最高总分':s.highestCombinedPoints});
  }finally{await db.close()}
 }else{
  const app=await startServer({...storage,port:4250,host:'127.0.0.1'});
  console.log('\n  暮野牧场 · SUNSET RANGE    |    '+app.db.kind+'\n\n  '+app.url+'\n');
  console.log('  游戏启动后请保留这个窗口。保存并返回游戏主菜单后，可按 Ctrl+C 停止服务。\n');
  if(process.env.SUNSET_NO_BROWSER!=='1'&&!process.argv.includes('--no-browser')){
   const explorer=join(process.env.SystemRoot||'C:\\Windows','explorer.exe');
   const open=spawn(explorer,[app.url],{stdio:'ignore',windowsHide:true});
   open.on('error',()=>console.log('  请手动用浏览器打开上面的网址。'));
   open.unref();
  }
  for(const sig of ['SIGINT','SIGTERM','SIGBREAK'])process.once(sig,()=>app.close().catch(()=>{process.exitCode=1}));
 }
}catch(e){
 console.error(e.code==='EADDRINUSE'?'端口 4250 已被占用。若游戏正在运行，请使用原来的窗口。':'启动失败。请完整解压到可写目录后重试。',e.code||e.name);
 process.exitCode=1;
}
