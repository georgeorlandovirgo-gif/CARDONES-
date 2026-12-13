import {NextRequest,NextResponse} from 'next/server';
import {owner} from '@/lib/server/cloudflare-admin';
import {d1,bindings} from '@/lib/server/cloudflare-store';
import {cleanupExpired,reconcilePage} from '@/lib/server/cloudflare-maintenance';
export const dynamic='force-dynamic';
const reply=(x:unknown,status=200)=>NextResponse.json(x,{status,headers:{'Cache-Control':'no-store'}});
export async function GET(req:NextRequest){
 try{if(!await owner(req))return reply({error:'Owner only'},403);
 const kind=req.nextUrl.searchParams.get('bucket');
 if(kind!=='receipts'&&kind!=='products'&&kind!=='testimonials')return reply({error:'Invalid bucket'},400);
 return reply(await reconcilePage(bindings(),kind,req.nextUrl.searchParams.get('cursor')||undefined));
 }catch{return reply({error:'Reconciliation unavailable'},503);}
}
export async function POST(req:NextRequest){
 try{if(!await owner(req))return reply({error:'Owner only'},403);
 return reply({deleted:await cleanupExpired(d1())});
 }catch{return reply({error:'Cleanup unavailable'},503);}
}
