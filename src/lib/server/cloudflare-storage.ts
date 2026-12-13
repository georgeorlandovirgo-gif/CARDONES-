import type {Bucket,CardonesBindings} from './cloudflare-data';
type Kind='receipt'|'product'|'testimonial';
const maximum=5*1024*1024;
const patterns:Record<Kind,RegExp>={
 receipt:/^CAR-(?:\d{8}-)?[A-F0-9]{10}\/[a-f0-9]{32}\.(jpg|png|webp|pdf)$/,
 product:/^products\/[a-f0-9-]{36}\.(jpg|png|webp)$/,
 testimonial:/^testimonials\/[a-f0-9-]{36}\/[a-f0-9-]{36}\.jpg$/
};
function bucket(env:CardonesBindings,kind:Kind):Bucket{
 return kind==='receipt'?env.CARDONES_RECEIPTS:kind==='product'?env.CARDONES_PRODUCTS:env.CARDONES_TESTIMONIALS;
}
function validate(kind:Kind,key:string){
 if(!patterns[kind].test(key))throw Error('Invalid object key');
}
function mime(key:string){return key.endsWith('.pdf')?'application/pdf':key.endsWith('.png')?'image/png':key.endsWith('.webp')?'image/webp':'image/jpeg';}
function checkSignature(bytes:Uint8Array,type:string){
 const prefix=(...values:number[])=>values.every((v,i)=>bytes[i]===v);
 const ascii=(start:number,end:number)=>String.fromCharCode(...bytes.slice(start,end));
 return type==='image/jpeg'?prefix(255,216,255):type==='image/png'?prefix(137,80,78,71,13,10,26,10):type==='image/webp'?ascii(0,4)==='RIFF'&&ascii(8,12)==='WEBP':ascii(0,5)==='%PDF-';
}
// Caller MUST authorize operation and validate/re-encode image content before storing.
// Never expose this primitive as a public arbitrary-key read/write endpoint.
export async function putPrivate(env:CardonesBindings,kind:Kind,key:string,bytes:ArrayBuffer){
 validate(kind,key);
 if(!bytes.byteLength||bytes.byteLength>maximum||!checkSignature(new Uint8Array(bytes),mime(key)))throw Error('Invalid file');
 // Reserve capacity before any object write; on ambiguous failures keep the reservation.
 // Conservative 8 GB decimal cap leaves headroom below the account's free 10 GB-month.
 const reserved=await env.CARDONES_DB.prepare("UPDATE store_storage_budget SET reserved_bytes=reserved_bytes+? WHERE id='main' AND ready=1 AND reserved_bytes+?<=8000000000").bind(bytes.byteLength,bytes.byteLength).run();
 if(!reserved.success||reserved.meta.changes!==1)throw Error('Storage budget unavailable or reached');
 const saved=await bucket(env,kind).put(key,bytes,{onlyIf:new Headers({'If-None-Match':'*'}),httpMetadata:{contentType:mime(key),cacheControl:'private, no-store'}});
 if(!saved)throw Error('Object already exists or storage unavailable');
 return key;
}
export async function privateDownload(env:CardonesBindings,kind:Kind,key:string){
 validate(kind,key);
 const object=await bucket(env,kind).get(key);
 if(!object)return new Response('Not found',{status:404,headers:{'Cache-Control':'no-store'}});
 return new Response(object.body,{headers:{'Content-Type':mime(key),'Content-Length':String(object.size),'Content-Disposition':'attachment; filename="'+key.split('/').pop()+'"','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"}});
}
export async function deletePrivate(env:CardonesBindings,kind:Kind,key:string){validate(kind,key);await bucket(env,kind).delete(key);}
