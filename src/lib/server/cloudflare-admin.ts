import {cloudflareOwner} from './cloudflare-access';
import type {NextRequest} from 'next/server';
import type {Database,SqlValue,Statement} from './cloudflare-data';
export async function owner(req:NextRequest){
 if(!['GET','HEAD'].includes(req.method)){
  if(req.headers.get('origin')!=='https://cardonesproducts.com'||req.headers.get('sec-fetch-site')==='cross-site')return null;
 }
 return cloudflareOwner(req);
}
const fields=new Set('phone whatsapp email instagram facebook location contact_hours bank_enabled bank_name bank_holder bank_account bank_branch bank_type bank_instructions cod_enabled whatsapp_enabled delivery_enabled pickup_enabled delivery_information pickup_information delivery_fee_jmd store_paused available_parishes policies'.split(' '));
function value(v:unknown):SqlValue{
 if(v===null||typeof v==='string'||typeof v==='number')return v;
 if(typeof v==='boolean')return v?1:0;
 if(Array.isArray(v))return JSON.stringify(v);
 throw Error('Invalid settings value');
}
export async function saveSettings(db:Database,actor:string,next:Record<string,unknown>,previous:Record<string,unknown>,changed:string[]){
 if(!changed.length)return;
 if(changed.some(k=>!fields.has(k)))throw Error('Invalid settings field');
 // Compare the complete settings snapshot so concurrent saves cannot undo a bank or pause safeguard.
 const keys=Object.keys(previous).filter(k=>fields.has(k));
 const guard=keys.map(k=>k+' IS ?').join(' AND ');
 const params=keys.map(k=>value(previous[k]));
 const safeAudit=(obj:Record<string,unknown>)=>JSON.stringify(Object.fromEntries(changed.map(k=>[k,k.startsWith('bank_')&&k!=='bank_enabled'?'[redacted]':obj[k]])));
 const results=await db.batch([
 db.prepare('UPDATE store_settings SET '+changed.map(k=>k+'=?').join(',')+',updated_at=CURRENT_TIMESTAMP WHERE id=\'main\' AND '+guard).bind(...changed.map(k=>value(next[k])),...params),
 db.prepare("INSERT INTO store_admin_audit(admin_user_id,event,entity_id,before_data,after_data) SELECT ?,'merchant_settings_changed','main',?,? WHERE changes()=1").bind(actor,safeAudit(previous),safeAudit(next))
 ]);
 if(!results.every(r=>r.success)||results[0].meta.changes!==1||results[1].meta.changes!==1)throw Error('Settings changed. Reload and try again.');
}
type ProductInput={id:string;slug:string;name:string;subtitle:string;description:string;image?:string|null;labelImage?:string|null;benefits:string[];howToUse:string;ingredientsNote:string;caution:string;category:string[];accent:string;featured:boolean;active:boolean;badge?:string|null;sortOrder:number;variants:{id:string;label:string;ml:number;priceJmd:number|null;available:boolean;stockCount?:number|null}[]};
function productStatements(db:Database,actor:string,p:ProductInput,seed=false):Statement[]{
 const cols='id,slug,name,subtitle,description,image,label_image,benefits,how_to_use,ingredients_note,caution,categories,accent,featured,active,badge,sort_order';
 const vals=[p.id,p.slug,p.name,p.subtitle,p.description,p.image||null,p.labelImage||null,JSON.stringify(p.benefits),p.howToUse,p.ingredientsNote,p.caution,JSON.stringify(p.category),p.accent,p.featured?1:0,p.active?1:0,p.badge||null,p.sortOrder];
 const statements=[db.prepare('INSERT INTO store_products('+cols+') VALUES('+vals.map(()=>'?').join(',')+')'+(seed?'':' ON CONFLICT(id) DO UPDATE SET '+cols.split(',').slice(1).map(k=>k+'=excluded.'+k).join(',')+',updated_at=CURRENT_TIMESTAMP')).bind(...vals)];
 if(!seed)statements.push(db.prepare('DELETE FROM store_variants WHERE product_id=?').bind(p.id));
 p.variants.forEach((v,i)=>statements.push(db.prepare('INSERT INTO store_variants(id,product_id,label,ml,price_jmd,available,stock_count,sort_order) VALUES(?,?,?,?,?,?,?,?)').bind(v.id,p.id,v.label,v.ml,v.priceJmd,p.id==='castor'&&v.available?1:0,v.stockCount??null,i)));
 statements.push(db.prepare("INSERT INTO store_admin_audit(admin_user_id,event,entity_id,after_data) VALUES(?,?,?,?)").bind(actor,seed?'product_seeded':'product_saved',p.id,JSON.stringify({name:p.name,variantCount:p.variants.length})));
 return statements;
}
export async function saveProduct(db:Database,actor:string,p:ProductInput){const r=await db.batch(productStatements(db,actor,p));if(!r.every(x=>x.success))throw Error('Product save failed');}
export async function seedProducts(db:Database,actor:string,p:ProductInput[]){
 // A separate guard table is unnecessary: the initial seed contains the fixed catalogue IDs.
 // Refuse any existing rows at the API, and use plain INSERT (no overwrite) in the batch.
 if(await db.prepare('SELECT id FROM store_products LIMIT 1').first())throw Error('Catalogue already exists');
 const r=await db.batch(p.flatMap(x=>productStatements(db,actor,x,true)));if(!r.every(x=>x.success))throw Error('Seed failed');
}
