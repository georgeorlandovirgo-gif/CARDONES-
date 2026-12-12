// Read-only source export and deterministic D1 import planning. Run locally, never in CI.
import {createClient} from '@supabase/supabase-js';
import {createHash} from 'node:crypto';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
const tables={
 store_settings:'id business_name phone whatsapp email instagram facebook location contact_hours bank_enabled bank_name bank_holder bank_account bank_branch bank_type bank_instructions cod_enabled whatsapp_enabled delivery_enabled pickup_enabled delivery_information pickup_information delivery_fee_jmd store_paused available_parishes policies updated_at',
 store_products:'id slug name subtitle description image label_image benefits how_to_use ingredients_note caution categories accent badge featured active sort_order created_at updated_at',
 store_variants:'id product_id label ml price_jmd available stock_count sort_order',
 store_orders:'id reference customer_name email phone parish address billing_address fulfillment notes lines priced_subtotal_jmd has_unpriced status payment_method receipt_path payment_verified_at invoice_upload_hash submitted_at transfer_reference transfer_reference_normalized proof_sha256 review_flags bank_credit_reference bank_credit_normalized bank_received_jmd bank_review_note bank_checked_by delivery_fee_jmd shipping_service shipping_town shipping_destination courier_fee_collect dispatched_at tracking_hash created_at updated_at',
 store_admin_audit:'id admin_user_id event entity_id before_data after_data created_at',
 store_testimonials:'id display_name email product_id product_name title story duration photos consent_at consent_version status created_at published_at reviewed_by updated_at',
 store_page_views:'id event_id session_key path viewed_at',
 store_request_limits:'id fingerprint created_at',
 store_bot_tokens:'token_hash created_at',
 cardones_ai_daily:'day used'
} as const;
type Row=Record<string,unknown>;
const jsonFields=new Set(['available_parishes','benefits','categories','lines','review_flags','before_data','after_data','photos']);
function normalize(v:unknown){return typeof v==='string'?v.replace(/[^a-zA-Z0-9]/g,'').toUpperCase():null;}
function sql(v:unknown):string{
 if(v===null)return 'NULL';
 if(typeof v==='number'&&Number.isFinite(v))return String(v);
 if(typeof v==='boolean')return v?'1':'0';
 if(typeof v==='string'){if(v.includes('\0'))throw Error('NUL in source text');return "'"+v.replaceAll("'","''")+"'";}
 throw Error('Unsupported source value');
}
function convert(table:string,row:Row,col:string):unknown{
 if(col==='transfer_reference_normalized')return normalize(row.transfer_reference);
 if(col==='bank_credit_normalized')return normalize(row.bank_credit_reference);
 if(table==='store_settings'&&col==='store_paused')return 1;
 if(table==='store_settings'&&col==='bank_enabled')return 0;
 if(table==='store_variants'&&col==='available'&&row.product_id!=='castor')return 0;
 const v=row[col];
 if(v===undefined)throw Error('Source column missing: '+table+'.'+col);
 if(v===null)return null;
 if(jsonFields.has(col))return JSON.stringify(v);
 if(col.endsWith('_at')&&typeof v==='string'){const d=new Date(v);if(!Number.isFinite(d.getTime()))throw Error('Invalid timestamp');return d.toISOString().slice(0,19).replace('T',' ');}
 return v;
}
async function main(){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!url||!key||!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url))throw Error('Configure source environment locally');
 const out=process.env.CARDONES_MIGRATION_DIR;
 if(!out||!out.startsWith('/')||out.includes('..'))throw Error('Set an absolute private output directory outside the repository');
 // Exclusive creation prevents accidental overwrite. Directory must not exist.
 await mkdir(out,{mode:0o700});
 const source=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const manifest:Record<string,{count:number;sha256:string}>={};
 const statements:string[]=[];
 const objectRefs:{bucket:string;key:string}[]=[];
 for(const [table,columns] of Object.entries(tables)){
  const cols=columns.split(' '),pk=cols[0],rows:Row[]=[];
  for(let offset=0;;offset+=500){
   const r=await source.from(table).select('*').order(pk).range(offset,offset+499);
   if(r.error)throw Error('Source query failed: '+table);
   rows.push(...r.data);
   if(r.data.length<500)break;
  }
  const raw=JSON.stringify(rows);
  await writeFile(join(out,table+'.json'),raw,{mode:0o600,flag:'wx'});
  manifest[table]={count:rows.length,sha256:createHash('sha256').update(raw).digest('hex')};
  for(const row of rows){
   if(table==='store_orders'&&typeof row.receipt_path==='string')objectRefs.push({bucket:'cardones-receipts',key:row.receipt_path});
   if(table==='store_testimonials'&&Array.isArray(row.photos))for(const photo of row.photos){if(typeof photo==='string')objectRefs.push({bucket:'cardones-testimonials',key:photo});else throw Error('Review testimonial photo metadata manually');}
   if(table==='store_products')for(const col of ['image','label_image']){const value=row[col];if(typeof value==='string'&&value.startsWith(url+'/storage/v1/object/public/cardones-products/'))objectRefs.push({bucket:'cardones-products',key:decodeURIComponent(value.split('/cardones-products/')[1])});}
   const values=cols.map(col=>sql(convert(table,row,col)));
   // No overwrite of existing records. The seeded settings row must be explicitly reconciled first.
   statements.push('INSERT INTO '+table+' ('+cols.join(',')+') VALUES ('+values.join(',')+');');
  }
 }
 // Store sensitive exports locally only. No credentials are written.
 await writeFile(join(out,'manifest.json'),JSON.stringify({tables:manifest,objectRefs,requiresReview:true},null,2),{mode:0o600,flag:'wx'});
 await writeFile(join(out,'review-only-import.sql'),statements.join('\n')+'\n',{mode:0o600,flag:'wx'});
 console.log('Export prepared. Table counts only:',Object.fromEntries(Object.entries(manifest).map(([k,v])=>[k,v.count])));
 console.log('Do not execute SQL until source/destination reconciliation, object transfer and snapshot verification are complete.');
}
main().catch(()=>{console.error('Migration export stopped. Inspect local configuration and schema; partial output must not be imported.');process.exitCode=1;});
