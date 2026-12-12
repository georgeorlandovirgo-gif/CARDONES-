import {normalizedReference,type Database} from './cloudflare-data';
const digest=/^[a-f0-9]{64}$/;
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const reference=/^CAR-(?:\d{8}-)?[A-F0-9]{10}$/;
const statuses=['new_request','pending','awaiting_payment','payment_submitted','processing','ready_for_pickup','dispatched','completed','cancelled','quoted','confirmed','fulfilled'];
function requireActor(actor:string,id:string){if(!actor||actor.length>200||!uuid.test(id))throw Error('Invalid order or actor');}
export async function submitInvoice(db:Database,x:{reference:string;uploadHash:string;receipt:string;transfer:string;proofHash:string}){
 const norm=normalizedReference(x.transfer);
 if(!reference.test(x.reference)||!digest.test(x.uploadHash)||!digest.test(x.proofHash)||norm.length<4||x.transfer.length>100||!x.receipt.startsWith(x.reference+'/')||! /^[a-f0-9]{32}\.(jpg|png|webp|pdf)$/.test(x.receipt.slice(x.reference.length+1)))throw Error('Invalid proof submission');
 // One SQLite write statement evaluates duplicate checks and updates the invoice atomically.
 const result=await db.prepare(`UPDATE store_orders SET receipt_path=?,proof_sha256=?,transfer_reference=?,transfer_reference_normalized=?,
 review_flags=(SELECT json_group_array(flag) FROM (
 SELECT 'Receipt file also submitted for another order' AS flag WHERE EXISTS(SELECT 1 FROM store_orders other WHERE other.proof_sha256=? AND other.id<>store_orders.id)
 UNION ALL SELECT 'Customer transaction reference also used on another order' WHERE EXISTS(SELECT 1 FROM store_orders other WHERE other.transfer_reference_normalized=? AND other.id<>store_orders.id)
 )),submitted_at=CURRENT_TIMESTAMP,status='payment_submitted',updated_at=CURRENT_TIMESTAMP
 WHERE reference=? AND invoice_upload_hash=? AND submitted_at IS NULL AND status='awaiting_payment' AND payment_method='bank_transfer' AND has_unpriced=0`).bind(x.receipt,x.proofHash,x.transfer,norm,x.proofHash,norm,x.reference,x.uploadHash).run();
 if(!result.success)throw Error('Submission unavailable');
 if(result.meta.changes===1)return true;
 const existing=await db.prepare('SELECT submitted_at FROM store_orders WHERE reference=? AND invoice_upload_hash=?').bind(x.reference,x.uploadHash).first<{submitted_at:string|null}>();
 if(existing?.submitted_at)return false;
 throw Error('Invoice cannot accept proof');
}
export async function verifyBankCredit(db:Database,x:{actor:string;id:string;credit:string;amount:number;note:string}){
 requireActor(x.actor,x.id);const norm=normalizedReference(x.credit);
 if(norm.length<4||x.credit.length>100||!Number.isSafeInteger(x.amount)||x.amount<0||x.note.length>600)throw Error('Invalid bank credit details');
 // The unique normalized bank credit constraint is authoritative. Audit insertion shares
 // the atomic batch and uses changes() from the immediately preceding update.
 const result=await db.batch([
 db.prepare(`UPDATE store_orders SET bank_credit_reference=?,bank_credit_normalized=?,bank_received_jmd=?,bank_review_note=?,bank_checked_by=?,payment_verified_at=CURRENT_TIMESTAMP,status='payment_verified',updated_at=CURRENT_TIMESTAMP
 WHERE id=? AND status='payment_submitted' AND payment_method='bank_transfer' AND submitted_at IS NOT NULL AND receipt_path IS NOT NULL AND has_unpriced=0 AND delivery_fee_jmd IS NOT NULL AND ?=priced_subtotal_jmd+delivery_fee_jmd AND (json_array_length(review_flags)=0 OR length(trim(?))>=10)`).bind(x.credit.trim(),norm,x.amount,x.note,x.actor,x.id,x.amount,x.note),
 db.prepare(`INSERT INTO store_admin_audit(admin_user_id,event,entity_id,before_data,after_data)
 SELECT ?,'bank_credit_independently_checked',id,json_object('status','payment_submitted'),json_object('status','payment_verified','amount_jmd',bank_received_jmd,'duplicate_flags_reviewed',json_array_length(review_flags)>0) FROM store_orders WHERE id=? AND changes()=1`).bind(x.actor,x.id)
 ]);
 if(result.length!==2||!result.every(r=>r.success)||result[0].meta.changes!==1||result[1].meta.changes!==1)throw Error('Verify the full invoice amount and resolve duplicate warnings before processing');
}
export async function updateOrderStatus(db:Database,actor:string,id:string,status:string){
 requireActor(actor,id);if(!statuses.includes(status))throw Error('Invalid status');
 // The audit row captures the previous status; its conditional insertion and update run
 // in one transaction. The update must affect exactly the same eligible row.
 const guard=`id=? AND status<>? AND status<>'cancelled'
 AND (? NOT IN ('processing','ready_for_pickup','dispatched','completed','fulfilled','confirmed') OR payment_verified_at IS NOT NULL)
 AND (?<>'dispatched' OR dispatched_at IS NOT NULL OR strftime('%w','now','-5 hours') IN ('3','6'))
 AND (? NOT IN ('completed','fulfilled') OR dispatched_at IS NOT NULL)
 AND (status NOT IN ('completed','fulfilled') OR ? IN ('completed','fulfilled'))
 AND (? NOT IN ('new_request','pending','awaiting_payment','payment_submitted','quoted') OR payment_verified_at IS NULL)`;
 const args=[id,status,status,status,status,status,status];
 const result=await db.batch([
 db.prepare(`INSERT INTO store_admin_audit(admin_user_id,event,entity_id,before_data,after_data) SELECT ?,'order_status_changed',id,json_object('status',status),json_object('status',?) FROM store_orders WHERE ${guard}`).bind(actor,status,...args),
 db.prepare(`UPDATE store_orders SET status=?,updated_at=CURRENT_TIMESTAMP,dispatched_at=CASE WHEN ?='dispatched' THEN coalesce(dispatched_at,CURRENT_TIMESTAMP) ELSE dispatched_at END WHERE ${guard} AND changes()=1`).bind(status,status,...args)
 ]);
 if(result.length!==2||!result.every(r=>r.success)||result[0].meta.changes!==1||result[1].meta.changes!==1)throw Error('Order transition not allowed; verify payment and dispatch requirements');
}
export async function trackOrder(db:Database,ref:string,hash:string){
 if(!reference.test(ref)||!digest.test(hash))return null;
 return db.prepare('SELECT reference,status,created_at,updated_at,submitted_at,payment_verified_at,dispatched_at,shipping_service FROM store_orders WHERE reference=? AND tracking_hash=?').bind(ref,hash).first();
}
