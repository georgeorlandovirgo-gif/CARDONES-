import type {Database,CardonesBindings} from './cloudflare-data';
export async function cleanupExpired(db:Database){
 // Bounded batches avoid excessive database writes and never touch business records.
 const jobs=[
 ['requestLimits',"DELETE FROM store_request_limits WHERE id IN (SELECT id FROM store_request_limits WHERE created_at<datetime('now','-2 days') ORDER BY created_at LIMIT 500)"],
 ['botTokens',"DELETE FROM store_bot_tokens WHERE token_hash IN (SELECT token_hash FROM store_bot_tokens WHERE created_at<datetime('now','-2 days') ORDER BY created_at LIMIT 500)"],
 ['bankApprovals',"DELETE FROM store_bank_approvals WHERE id IN (SELECT id FROM store_bank_approvals WHERE expires_at<datetime('now','-7 days') ORDER BY expires_at LIMIT 500)"],
 ['traffic',"DELETE FROM store_page_views WHERE id IN (SELECT id FROM store_page_views WHERE viewed_at<datetime('now','-90 days') ORDER BY viewed_at LIMIT 500)"],
 ['aiDaily',"DELETE FROM cardones_ai_daily WHERE day IN (SELECT day FROM cardones_ai_daily WHERE day<date('now','-90 days') LIMIT 90)"]
 ] as const;
 const results=await db.batch(jobs.map(([,sql])=>db.prepare(sql)));
 if(results.length!==jobs.length||results.some(r=>!r.success))throw Error('Cleanup unavailable');
 return Object.fromEntries(jobs.map(([name],i)=>[name,results[i].meta.changes??0]));
}
export async function reconcilePage(env:CardonesBindings,kind:'receipts'|'products'|'testimonials',cursor?:string){
 const bucket=kind==='receipts'?env.CARDONES_RECEIPTS:kind==='products'?env.CARDONES_PRODUCTS:env.CARDONES_TESTIMONIALS;
 const page=await bucket.list({limit:25,cursor});
 const db=env.CARDONES_DB;
 const results=await Promise.all(page.objects.map(async o=>{
 let found:unknown;
 if(kind==='receipts')found=await db.prepare('SELECT id FROM store_orders WHERE receipt_path=? LIMIT 1').bind(o.key).first();
 else if(kind==='products'){
 const url='/api/product-image?key='+encodeURIComponent(o.key);
 found=await db.prepare('SELECT id FROM store_products WHERE image=? OR label_image=? LIMIT 1').bind(url,url).first();
 }else found=await db.prepare("SELECT t.id FROM store_testimonials t,json_each(t.photos) p WHERE json_extract(p.value,'$.path')=? LIMIT 1").bind(o.key).first();
 return {key:o.key,bytes:o.size,referenced:Boolean(found)};
 }));
 return {objects:results,truncated:page.truncated,cursor:page.truncated?page.cursor:null,warning:'Unmatched objects are review candidates only. They may be in flight or use a legacy reference. No files or reservations have been changed.'};
}
