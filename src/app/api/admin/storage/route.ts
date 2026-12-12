import {NextRequest,NextResponse} from 'next/server';
import {owner} from '@/lib/server/cloudflare-admin';
import {d1,bindings} from '@/lib/server/cloudflare-store';
export const dynamic='force-dynamic';
export async function GET(req:NextRequest){
 const reply=(x:unknown,status=200)=>NextResponse.json(x,{status,headers:{'Cache-Control':'no-store'}});
 try{
 if(!await owner(req))return reply({error:'Owner only'},403);
 const budget=await d1().prepare("SELECT reserved_bytes,ready FROM store_storage_budget WHERE id='main'").first();
 const env=bindings();const kind=req.nextUrl.searchParams.get('bucket');
 if(!kind)return reply({budget,capBytes:8000000000});
 const bucket=kind==='receipts'?env.CARDONES_RECEIPTS:kind==='products'?env.CARDONES_PRODUCTS:kind==='testimonials'?env.CARDONES_TESTIMONIALS:null;
 if(!bucket)return reply({error:'Invalid bucket'},400);
 const cursor=req.nextUrl.searchParams.get('cursor')||undefined;
 const page=await bucket.list({limit:100,cursor});
 return reply({bucket:kind,pageBytes:page.objects.reduce((a,b)=>a+b.size,0),objects:page.objects.length,truncated:page.truncated,cursor:page.truncated?page.cursor:null});
 }catch{return reply({error:'Storage report unavailable'},503);}
}
