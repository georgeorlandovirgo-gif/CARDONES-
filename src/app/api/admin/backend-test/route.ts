import {NextRequest,NextResponse} from 'next/server';
import {randomBytes,createHash} from 'node:crypto';
import {owner} from '@/lib/server/cloudflare-admin';
import {bindings,settings,rateLimitIdentity} from '@/lib/server/cloudflare-store';
import {putPrivate,privateDownload,deletePrivate} from '@/lib/server/cloudflare-storage';
export const dynamic='force-dynamic';
export const runtime='nodejs';
// No customer orders, payment verification, or real banking data are created.
export async function POST(req:NextRequest){
 const reply=(x:unknown,status=200)=>NextResponse.json(x,{status,headers:{'Cache-Control':'no-store'}});
 const checks:Record<string,string>={};
 try{
  const admin=await owner(req);if(!admin)return reply({error:'Owner only'},403);
  const s=await settings();if(!s.store_paused||s.bank_enabled)return reply({error:'Pause orders and disable bank transfer first.'},409);
  await rateLimitIdentity('backend-self-test',admin.id);
  const env=bindings(),db=env.CARDONES_DB;
  const id='TEST-'+randomBytes(16).toString('hex');
  // Separate diagnostic table; never write test rows to store_orders or audit revenue.
  await db.prepare("CREATE TABLE IF NOT EXISTS store_backend_diagnostics(id TEXT PRIMARY KEY,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
  let inserted=false;
  try{
   const write=await db.prepare('INSERT INTO store_backend_diagnostics(id) VALUES(?)').bind(id).run();inserted=write.success&&write.meta.changes===1;
   if(!inserted)throw Error('D1 write');
   const row=await db.prepare('SELECT id FROM store_backend_diagnostics WHERE id=?').bind(id).first<{id:string}>();
   if(row?.id!==id)throw Error('D1 read');
   checks.database='passed';
  }finally{
   if(inserted){const d=await db.prepare('DELETE FROM store_backend_diagnostics WHERE id=?').bind(id).run();if(!d.success||d.meta.changes!==1)throw Error('D1 cleanup');checks.databaseCleanup='passed';}
  }
  // Synthetic receipt, unique path, no customer reference or private information.
  const key='CAR-'+randomBytes(5).toString('hex').toUpperCase()+'/'+randomBytes(16).toString('hex')+'.pdf';
  const bytes=new TextEncoder().encode('%PDF-1.4\n% CARDONES DIAGNOSTIC ONLY - NO PAYMENT\n%%EOF\n');
  const hash=(b:Uint8Array)=>createHash('sha256').update(b).digest('hex');
  let saved=false;
  try{
   await putPrivate(env,'receipt',key,Uint8Array.from(bytes).buffer);saved=true;checks.receiptUpload='passed';
   const response=await privateDownload(env,'receipt',key);
   if(!response.ok||response.headers.get('Cache-Control')!=='private, no-store'||hash(new Uint8Array(await response.arrayBuffer()))!==hash(bytes))throw Error('Receipt read');
   checks.receiptRead='passed';
  }finally{
   if(saved){await deletePrivate(env,'receipt',key);if((await privateDownload(env,'receipt',key)).status!==404)throw Error('Receipt cleanup');checks.receiptCleanup='passed';}
   // Reservation intentionally retained: do not reduce the conservative budget on ambiguous writes.
  }
  return reply({ok:true,checks,note:'Isolated D1 and R2 smoke test; no customer order or bank payment created. Small storage reservation retained.'});
 }catch{return reply({ok:false,checks,error:'Backend diagnostic did not complete. Review the completed stages; no real payment was attempted.'},503);}
}
