import {dirname,resolve} from 'node:path';
import {mkdir,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {readSave} from '../public/core/save.js';

export function playerId(credential){
 if(typeof credential!=='string'||!(/^[a-zA-Z0-9_-]{40,72}$/).test(credential))return null;
 return createHash('sha256').update('sunset-range/v1/'+credential).digest('hex');
}
const schema=[
 `CREATE TABLE IF NOT EXISTS ranch_saves (
   player_id CHAR(64) PRIMARY KEY,
   revision BIGINT NOT NULL,
   day_no INT NOT NULL,
   updated_ms BIGINT NOT NULL,
   payload MEDIUMTEXT NOT NULL
 )`,
 // Existing installations keep the old scores untouched. A shared shift is
 // one atomic row, visible to any participating seat via their own identity.
 `CREATE TABLE IF NOT EXISTS team_days (
   room_day VARCHAR(64) PRIMARY KEY,
   finished_ms BIGINT NOT NULL,
   day_no INT NOT NULL,
   seat0 CHAR(64) NOT NULL, seat1 CHAR(64), seat2 CHAR(64), seat3 CHAR(64),
   crew_size INT NOT NULL,
   orders_made INT NOT NULL,
   served INT NOT NULL,
   revenue INT NOT NULL,
   balance INT NOT NULL,
   mean_score INT NOT NULL,
   elapsed DOUBLE NOT NULL
 )`
];
async function mysqlStore(url){
 const {createPool}=await import('mysql2/promise');
 const serverPublicKey=process.env.MYSQL_SERVER_PUBLIC_KEY?await readFile(process.env.MYSQL_SERVER_PUBLIC_KEY,'utf8'):undefined;
 const ssl=process.env.MYSQL_CA?{ca:await readFile(process.env.MYSQL_CA,'utf8'),rejectUnauthorized:true,verifyIdentity:true}:undefined;
 const pool=createPool({uri:url,connectionLimit:5,waitForConnections:true,queueLimit:32,charset:'utf8mb4',multipleStatements:false,serverPublicKey,ssl});
 return {
  async run(sql,params=[]){const [r]=await pool.execute(sql,params);return r.affectedRows},
  async all(sql,params=[]){const [rows]=await pool.execute(sql,params);return rows},
  close:()=>pool.end()
 };
}
async function sqliteStore(file){
 const {DatabaseSync}=await import('node:sqlite');
 if(file!==':memory:')await mkdir(dirname(resolve(file)),{recursive:true});
 const db=new DatabaseSync(file);
 if(file!==':memory:')db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=3000;');
 return {
  async run(sql,params=[]){return db.prepare(sql).run(...params).changes},
  async all(sql,params=[]){return db.prepare(sql).all(...params)},
  async close(){db.close()}
 };
}
export async function openDatabase({mysql=process.env.MYSQL_URL,file=process.env.SUNSET_DB||'data/sunset.db'}={}){
 const db=mysql?await mysqlStore(mysql):await sqliteStore(file);
 try{
  for(const sql of schema)await db.run(sql+(mysql?' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4':''));
 }catch(e){await db.close();throw e}
 return {
  kind:mysql?'MySQL':'SQLite',
  close:db.close,
  async get(id){
   const [r]=await db.all('SELECT revision,updated_ms,payload FROM ranch_saves WHERE player_id=?',[id]);
   if(!r)return {revision:0,save:null};
   return {revision:Number(r.revision),updated:Number(r.updated_ms),save:readSave(r.payload)};
  },
  async put(id,save,revision,auto=false){
   const now=Date.now(),payload=JSON.stringify(save);
   readSave(payload);
   let changed;
   if(revision===0){
    try{
     changed=await db.run('INSERT INTO ranch_saves(player_id, revision, day_no, updated_ms, payload) VALUES(?,1,?,?,?)',
      [id,save.day,now,payload]);
    }catch(e){
     if(e.code!=='ER_DUP_ENTRY'&&e.errcode!==1555&&e.errcode!==2067)throw e;
     changed=0;
    }
   }else{
    changed=await db.run('UPDATE ranch_saves SET payload=?,day_no=?,updated_ms=?,revision=revision+1 WHERE player_id=? AND revision=?',
     [payload,save.day,now,id,revision]);
   }
   if(changed)return {revision:revision+1,updated:now};
   // An earlier request may have committed as its page closed. Only
   // acknowledge an exact retry of the immediately following revision.
   // Compare the stored payload before resumeSave resets live controls.
   if(auto){
    const [row]=await db.all('SELECT updated_ms,payload FROM ranch_saves WHERE player_id=? AND revision=?',[id,revision+1]);
    if(row&&row.payload===payload)return {revision:revision+1,updated:Number(row.updated_ms)};
   }
   return null;
  },
  async record(dayId,ids,r){
   if(!ids[0]||!r?.members?.length)throw Error('Incomplete daily receipt');
   try{
    await db.run('INSERT INTO team_days(room_day,finished_ms,day_no,seat0,seat1,seat2,seat3,crew_size,orders_made,served,revenue,balance,mean_score,elapsed) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
      [dayId,Date.now(),r.day,...Array.from({length:4},(_,i)=>ids[i]??null),r.members.length,r.orders,r.good,r.income,r.balance,r.score,r.seconds]);
    return true;
   }catch(e){if(e.code==='ER_DUP_ENTRY'||e.errcode===1555||e.errcode===2067)return false;throw e}
  },
  async results(id){
   const data=await db.all('SELECT finished_ms,day_no,crew_size,orders_made,served,revenue,balance,mean_score,elapsed FROM team_days WHERE ? IN (seat0,seat1,seat2,seat3) ORDER BY finished_ms DESC LIMIT 15',[id]);
   return data.map(v=>({time:Number(v.finished_ms),day:v.day_no,crew:v.crew_size,orders:v.orders_made,good:v.served,
    income:v.revenue,balance:v.balance,score:v.mean_score,seconds:v.elapsed}));
  },
  async stats(){
   const [s]=await db.all('SELECT COUNT(*) AS n,MAX(day_no) AS longest FROM ranch_saves');
   const [d]=await db.all('SELECT COUNT(*) AS n,MAX(mean_score) AS highest FROM team_days');
   return {saves:Number(s.n),longest:Number(s.longest||0),teamDays:Number(d.n),bestService:Number(d.highest||0)};
  }
 };
}
