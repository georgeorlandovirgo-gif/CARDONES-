import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {owner} from '@/lib/server/cloudflare-admin';
import {d1,bindings} from '@/lib/server/cloudflare-store';
import {privateDownload} from '@/lib/server/cloudflare-storage';
export const runtime='nodejs';export const dynamic='force-dynamic';
export async function GET(req:NextRequest){
 try{
 if(!await owner(req))return NextResponse.json({error:'Owner only.'},{status:403});
 const id=req.nextUrl.searchParams.get('orderId');if(!z.string().uuid().safeParse(id).success)return NextResponse.json({error:'Invalid order.'},{status:400});
 const row=await d1().prepare('SELECT receipt_path FROM store_orders WHERE id=?').bind(id!).first<{receipt_path:string|null}>();
 if(!row?.receipt_path)return new Response('Receipt not found',{status:404});
 return privateDownload(bindings(),'receipt',row.receipt_path);
 }catch{return new Response('Receipt unavailable',{status:503,headers:{'Cache-Control':'no-store'}});}
}
