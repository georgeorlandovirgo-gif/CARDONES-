import type {Database} from './cloudflare-data';
import type {CoachingNote} from '../cara-adaptive';
// Dedicated, bounded owner coaching store. Created only by a verified owner
// on the first save; normal customer requests never perform schema writes.
export const COACHING_SCHEMA="CREATE TABLE IF NOT EXISTS cardones_cara_coaching (id TEXT PRIMARY KEY, example TEXT NOT NULL, guidance TEXT NOT NULL, approved INTEGER NOT NULL DEFAULT 0 CHECK(approved IN (0,1)), created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)";
export async function coachingNotes(db:Database,approvedOnly=false):Promise<CoachingNote[]>{
 const exists=await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='cardones_cara_coaching'").first();
 if(!exists)return [];
 const r=await db.prepare('SELECT id,example,guidance,approved,created_at FROM cardones_cara_coaching'+(approvedOnly?' WHERE approved=1':'')+' ORDER BY created_at DESC LIMIT 30').all<CoachingNote>();
 if(!r.success)throw Error('Coaching unavailable');return r.results;
}
export async function addCoaching(db:Database,id:string,example:string,guidance:string){
 const schema=await db.prepare(COACHING_SCHEMA).run();if(!schema.success)throw Error('Coaching setup failed');
 const r=await db.prepare('INSERT INTO cardones_cara_coaching(id,example,guidance) SELECT ?,?,? WHERE (SELECT count(*) FROM cardones_cara_coaching)<30').bind(id,example,guidance).run();
 if(!r.success||r.meta.changes!==1)throw Error('Coaching library is full; remove an example first.');
}
export async function moderateCoaching(db:Database,id:string,action:'approve'|'revoke'|'delete'){
 const r=action==='delete'?await db.prepare('DELETE FROM cardones_cara_coaching WHERE id=?').bind(id).run():await db.prepare('UPDATE cardones_cara_coaching SET approved=? WHERE id=?').bind(action==='approve'?1:0,id).run();
 if(!r.success||r.meta.changes!==1)throw Error('Coaching example unavailable');
}
export async function dailyUsage(db:Database){
 const r=await db.prepare("SELECT used FROM cardones_ai_daily WHERE day=date('now')").first<{used:number}>();
 return r?.used||0;
}
