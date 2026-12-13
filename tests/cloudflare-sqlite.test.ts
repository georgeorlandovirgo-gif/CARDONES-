import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {submitInvoice,verifyBankCredit,updateOrderStatus,trackOrder} from '../src/lib/server/cloudflare-orders';
import {takeAiSlot,takeRateSlot,consumeToken,type Database,type Statement,type SqlValue} from '../src/lib/server/cloudflare-data';
function fixture(){
 const db=new DatabaseSync(':memory:');
 db.exec(`CREATE TABLE store_orders(id TEXT PRIMARY KEY,reference TEXT UNIQUE,invoice_upload_hash TEXT,tracking_hash TEXT,status TEXT,payment_method TEXT,receipt_path TEXT,proof_sha256 TEXT,transfer_reference TEXT,transfer_reference_normalized TEXT,review_flags TEXT DEFAULT '[]',submitted_at TEXT,updated_at TEXT,created_at TEXT DEFAULT CURRENT_TIMESTAMP,has_unpriced INTEGER DEFAULT 0,bank_credit_reference TEXT,bank_credit_normalized TEXT UNIQUE,bank_checked_by TEXT,bank_received_jmd REAL,bank_review_note TEXT,priced_subtotal_jmd INTEGER DEFAULT 1800,delivery_fee_jmd INTEGER DEFAULT 0,payment_verified_at TEXT,dispatched_at TEXT,shipping_service TEXT);
 CREATE TABLE store_admin_audit(id INTEGER PRIMARY KEY,admin_user_id TEXT,event TEXT,entity_id TEXT,before_data TEXT,after_data TEXT);
 CREATE TABLE cardones_ai_daily(day TEXT PRIMARY KEY,used INTEGER);
 CREATE TABLE store_request_limits(id INTEGER PRIMARY KEY,fingerprint TEXT,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
 CREATE TABLE store_bot_tokens(token_hash TEXT PRIMARY KEY);`);
 db.exec(readFileSync('cloudflare/migrations/002_order_guards.sql','utf8'));
 function statement(sql:string,values:SqlValue[]=[]):Statement {
 const args=()=>values.map(v=>v instanceof ArrayBuffer?new Uint8Array(v):v);
 return {bind:(...v)=>statement(sql,v),first:async <T>()=>(db.prepare(sql).get(...args())??null) as T|null,all:async <T>()=>({success:true,results:db.prepare(sql).all(...args()) as T[]}),run:async()=>({success:true,meta:{changes:Number(db.prepare(sql).run(...args()).changes)}})};
 }
 const adapter:Database={prepare:statement,batch:async statements=>{db.exec('BEGIN');try{const results=[];for(const s of statements)results.push(await s.run());db.exec('COMMIT');return results;}catch(e){db.exec('ROLLBACK');throw e;}}};
 return {db,adapter};
}
const id=(n:number)=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const ref=(n:number)=>'CAR-'+String(n).padStart(10,'0');
const hash='a'.repeat(64);
function invoice(db:DatabaseSync,n:number){db.prepare("INSERT INTO store_orders(id,reference,invoice_upload_hash,tracking_hash,status,payment_method) VALUES(?,?,?,?,'awaiting_payment','bank_transfer')").run(id(n),ref(n),hash,hash);}
function proof(n:number){return {reference:ref(n),uploadHash:hash,receipt:ref(n)+'/'+'b'.repeat(32)+'.pdf',transfer:'TEST-1234',proofHash:hash};}
test('SQLite payment lifecycle rejects bypasses, duplicate credit, wrong totals and cancelled reopening',async()=>{
 const {db,adapter}=fixture();try{
 invoice(db,1);invoice(db,2);
 await assert.rejects(updateOrderStatus(adapter,'owner',id(1),'processing'));
 assert.throws(()=>db.prepare("UPDATE store_orders SET status='payment_verified' WHERE id=?").run(id(1)));
 assert.equal(await submitInvoice(adapter,proof(1)),true);
 assert.equal(await submitInvoice(adapter,proof(1)),false);
 assert.equal(await submitInvoice(adapter,proof(2)),true);
 const duplicate=db.prepare('SELECT review_flags FROM store_orders WHERE id=?').get(id(2))!;
 assert.equal(JSON.parse(String(duplicate.review_flags)).length,2);
 await assert.rejects(verifyBankCredit(adapter,{actor:'owner',id:id(1),credit:'CREDIT-100',amount:1799,note:''}));
 await verifyBankCredit(adapter,{actor:'owner',id:id(1),credit:'CREDIT-100',amount:1800,note:''});
 await assert.rejects(verifyBankCredit(adapter,{actor:'owner',id:id(2),credit:'CREDIT-101',amount:1800,note:''}));
 await assert.rejects(verifyBankCredit(adapter,{actor:'owner',id:id(2),credit:'credit100',amount:1800,note:'Duplicate evidence reviewed'}));
 await updateOrderStatus(adapter,'owner',id(1),'processing');
 await assert.rejects(updateOrderStatus(adapter,'owner',id(1),'completed'));
 assert.equal(await trackOrder(adapter,ref(1),'c'.repeat(64)),null);
 assert.equal((await trackOrder(adapter,ref(1),hash))?.status,'processing');
 await updateOrderStatus(adapter,'owner',id(2),'cancelled');
 await assert.rejects(updateOrderStatus(adapter,'owner',id(2),'awaiting_payment'));
 assert.equal(db.prepare('SELECT count(*) AS n FROM store_admin_audit').get()!.n,3);
 }finally{db.close();}
});
test('SQLite quota and bot-token admission enforce limits',async()=>{
 const {db,adapter}=fixture();try{
 for(let i=0;i<150;i++)assert.equal(await takeAiSlot(adapter),true);
 assert.equal(await takeAiSlot(adapter),false);
 for(let i=0;i<6;i++)assert.equal(await takeRateSlot(adapter,hash),true);
 assert.equal(await takeRateSlot(adapter,hash),false);
 assert.equal(await consumeToken(adapter,hash),true);
 assert.equal(await consumeToken(adapter,hash),false);
 }finally{db.close();}
});

test('Tracking secrets are scoped to the correct order; shipping must be included in cleared amount',async()=>{
 const {db,adapter}=fixture();try{
 invoice(db,11);invoice(db,12);
 const other='d'.repeat(64);
 db.prepare('UPDATE store_orders SET tracking_hash=?,delivery_fee_jmd=500 WHERE id=?').run(other,id(12));
 assert.equal(await trackOrder(adapter,ref(12),hash),null);
 assert.equal(await trackOrder(adapter,ref(11),other),null);
 assert.equal(await trackOrder(adapter,ref(12),'invalid'),null);
 const t=await trackOrder(adapter,ref(12),other);
 assert.equal(t?.status,'awaiting_payment');
 assert.equal(Object.hasOwn(t||{},'invoice_upload_hash'),false);
 assert.equal(Object.hasOwn(t||{},'tracking_hash'),false);
 await assert.rejects(submitInvoice(adapter,{...proof(12),uploadHash:other}));
 await assert.rejects(updateOrderStatus(adapter,'owner',id(12),'dispatched'));
 assert.equal(await submitInvoice(adapter,proof(12)),true);
 await assert.rejects(verifyBankCredit(adapter,{actor:'owner',id:id(12),credit:'TEST-CREDIT-12',amount:1800,note:''}));
 await verifyBankCredit(adapter,{actor:'owner',id:id(12),credit:'TEST-CREDIT-12',amount:2300,note:''});
 await assert.rejects(verifyBankCredit(adapter,{actor:'owner',id:id(12),credit:'TEST-CREDIT-13',amount:2300,note:''}));
 assert.equal((await trackOrder(adapter,ref(12),other))?.status,'payment_verified');
 }finally{db.close();}
});
