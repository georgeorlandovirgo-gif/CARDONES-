import {NextRequest,NextResponse} from 'next/server';
import {createHash} from 'node:crypto';
import {db,rateLimit} from '@/lib/server/store';
import {limitedForm} from '@/lib/server/upload';
import {invoiceReference,trackingSecret,publicOrderStatus} from '@/lib/order-status';
export const runtime='nodejs';export const dynamic='force-dynamic';
export async function POST(req:NextRequest){
 const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'no-store'}});
 try{
  await rateLimit(req,'order-status');const form=await limitedForm(req,4096);const reference=form.get('reference'),secret=form.get('secret');
  if(typeof reference!=='string'||typeof secret!=='string'||!invoiceReference.test(reference)||!trackingSecret.test(secret))return reply({message:'Check your invoice reference and private tracking code.'},400);
  const hash=createHash('sha256').update(secret).digest('hex');
  const {data,error}=await db().from('store_orders').select('status,updated_at').eq('reference',reference).eq('tracking_hash',hash).maybeSingle();
  if(error)return reply({message:'Tracking is temporarily unavailable.'},503);
  if(!data)return reply({message:'No matching order. Check your private tracking details.'},404);
  return reply({status:publicOrderStatus(data.status),updatedAt:data.updated_at});
 }catch{return reply({message:'Tracking is temporarily unavailable. Please retry later or contact Cardone’s.'},503);}
}
