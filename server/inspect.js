import {openDatabase} from './database.js';
const db=await openDatabase();
try{console.table({[db.kind]:await db.stats()})}finally{await db.close()}
