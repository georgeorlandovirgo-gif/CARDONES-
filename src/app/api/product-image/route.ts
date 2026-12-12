import {NextRequest} from 'next/server';
import {bindings,d1} from '@/lib/server/cloudflare-store';
export const dynamic='force-dynamic';
export async function GET(req:NextRequest){
 try{
 const key=req.nextUrl.searchParams.get('key')||'';
 if(!/^products\/[a-f0-9-]{36}\.(jpg|png|webp)$/.test(key))return new Response('Not found',{status:404});
 const url='/api/product-image?key='+encodeURIComponent(key);
 const row=await d1().prepare('SELECT id FROM store_products WHERE active=1 AND (image=? OR label_image=?) LIMIT 1').bind(url,url).first();
 if(!row)return new Response('Not found',{status:404});
 const object=await bindings().CARDONES_PRODUCTS.get(key);if(!object)return new Response('Not found',{status:404});
 const type=key.endsWith('.jpg')?'image/jpeg':key.endsWith('.png')?'image/png':'image/webp';
 return new Response(object.body,{headers:{'Content-Type':type,'X-Content-Type-Options':'nosniff','Cache-Control':'public, max-age=300','Content-Security-Policy':"default-src 'none'"}});
 }catch{return new Response('Unavailable',{status:503});}
}
