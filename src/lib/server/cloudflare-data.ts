// Binding interfaces are deliberately injectable for tests; no REST credentials.
export type SqlValue=string|number|null|ArrayBuffer;
export interface Statement {
 bind(...values:SqlValue[]):Statement;
 first<T=Record<string,unknown>>():Promise<T|null>;
 all<T=Record<string,unknown>>():Promise<{success:boolean;results:T[]}>;
 run():Promise<{success:boolean;meta:{changes?:number}}>;
}
export interface Database {
 prepare(sql:string):Statement;
 batch(statements:Statement[]):Promise<{success:boolean;meta:{changes?:number}}[]>;
}
export interface Bucket {
 put(key:string,value:ArrayBuffer,options:{onlyIf:Headers;httpMetadata:{contentType:string;cacheControl:string}}):Promise<unknown|null>;
 get(key:string):Promise<{body:ReadableStream<Uint8Array>;size:number;httpMetadata?:{contentType?:string}}|null>;
 delete(key:string):Promise<void>;
 list(options:{limit:number;cursor?:string}):Promise<{objects:{key:string;size:number;uploaded:Date}[];truncated:boolean;cursor?:string}>;
}
export interface CardonesBindings {
 IMAGES?:{info(stream:ReadableStream<Uint8Array>):Promise<{format:string;width:number;height:number}>;input(stream:ReadableStream<Uint8Array>):{transform(options:{width:number;height:number;fit:'scale-down'}):{output(options:{format:'image/jpeg'|'image/png';quality?:number;anim:false}):Promise<{response():Response}>}}};
 AI?:{run(model:string,input:unknown):Promise<{response?:string}>};
 CARDONES_DB:Database;
 CARDONES_RECEIPTS:Bucket;
 CARDONES_PRODUCTS:Bucket;
 CARDONES_TESTIMONIALS:Bucket;
}
export function requireBindings(env:Partial<CardonesBindings>):CardonesBindings{
 if(!env.CARDONES_DB||!env.CARDONES_RECEIPTS||!env.CARDONES_PRODUCTS||!env.CARDONES_TESTIMONIALS)throw Error('Cloudflare storage bindings unavailable');
 return env as CardonesBindings;
}
export function normalizedReference(value:string){return value.replace(/[^a-zA-Z0-9]/g,'').toUpperCase();}
export function jsonArray(value:unknown):unknown[]{
 if(typeof value!=='string')throw Error('Invalid database JSON');
 const result:unknown=JSON.parse(value);if(!Array.isArray(result))throw Error('Invalid database array');return result;
}
export function sqliteBoolean(value:unknown):boolean{
 if(value!==0&&value!==1)throw Error('Invalid database boolean');return value===1;
}
export async function loadSettings(db:Database){
 const row=await db.prepare("SELECT * FROM store_settings WHERE id = ?").bind('main').first();
 if(!row)throw Error('Store settings missing');
 const result={...row,available_parishes:jsonArray(row.available_parishes)};
 return {...result,bank_enabled:sqliteBoolean(row.bank_enabled),cod_enabled:sqliteBoolean(row.cod_enabled),whatsapp_enabled:sqliteBoolean(row.whatsapp_enabled),delivery_enabled:sqliteBoolean(row.delivery_enabled),pickup_enabled:sqliteBoolean(row.pickup_enabled),store_paused:sqliteBoolean(row.store_paused)};
}
export async function loadCatalogue(db:Database,includeHidden=false){
 const [products,variants]=await Promise.all([
 db.prepare(includeHidden?'SELECT * FROM store_products ORDER BY sort_order':'SELECT * FROM store_products WHERE active = 1 ORDER BY sort_order').all(),
 db.prepare('SELECT * FROM store_variants ORDER BY sort_order').all()]);
 if(!products.success||!variants.success)throw Error('Catalogue unavailable');
 return {products:products.results.map(r=>({...r,benefits:jsonArray(r.benefits),categories:jsonArray(r.categories),featured:sqliteBoolean(r.featured),active:sqliteBoolean(r.active)})),variants:variants.results.map(r=>({...r,available:sqliteBoolean(r.available)}))};
}
// Single statements serialize quota admission with the write. SQLite UTC timestamps.
export async function takeRateSlot(db:Database,fingerprint:string){
 if(!/^[a-f0-9]{64}$/.test(fingerprint))throw Error('Invalid fingerprint');
 const r=await db.prepare("INSERT INTO store_request_limits(fingerprint) SELECT ? WHERE (SELECT count(*) FROM store_request_limits WHERE fingerprint=? AND created_at > datetime('now','-1 hour')) < 6").bind(fingerprint,fingerprint).run();
 if(!r.success)throw Error('Rate limit unavailable');return r.meta.changes===1;
}
export async function takeAiSlot(db:Database){
 const r=await db.prepare("INSERT INTO cardones_ai_daily(day,used) VALUES(date('now'),1) ON CONFLICT(day) DO UPDATE SET used=used+1 WHERE used<150").run();
 if(!r.success)throw Error('AI limit unavailable');return r.meta.changes===1;
}
export async function consumeToken(db:Database,hash:string){
 if(!/^[a-f0-9]{64}$/.test(hash))throw Error('Invalid token hash');
 const r=await db.prepare('INSERT INTO store_bot_tokens(token_hash) VALUES(?) ON CONFLICT(token_hash) DO NOTHING').bind(hash).run();
 if(!r.success)throw Error('Token protection unavailable');return r.meta.changes===1;
}
