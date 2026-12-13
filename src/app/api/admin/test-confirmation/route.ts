import {NextRequest,NextResponse} from 'next/server';
import {randomBytes} from 'node:crypto';
import {owner} from '@/lib/server/cloudflare-admin';
import {settings,rateLimitIdentity} from '@/lib/server/cloudflare-store';
import {sendCustomerConfirmation} from '@/lib/server/customer-confirmation';
export const dynamic='force-dynamic';
export const runtime='nodejs';
export async function POST(req:NextRequest){
 const reply=(x:unknown,status=200)=>NextResponse.json(x,{status,headers:{'Cache-Control':'no-store'}});
 try{
 const admin=await owner(req);if(!admin)return reply({error:'Owner only'},403);
 const s=await settings();if(!s.store_paused||s.bank_enabled)return reply({error:'Pause orders and disable bank transfer first.'},409);
 await rateLimitIdentity('test-confirmation',admin.id);
 const ok=await sendCustomerConfirmation({reference:'CAR-'+randomBytes(5).toString('hex').toUpperCase(),email:admin.email,lines:[{name:'TEST Castor Oil',size:'148 mL',quantity:1,unitPriceJmd:1800}],priced_subtotal_jmd:1800,delivery_fee_jmd:500,shipping_service:'zip_mail',courier_fee_collect:false},randomBytes(32).toString('hex'),true);
 return ok?reply({ok:true,note:'Resend accepted the test confirmation email. Check the owner inbox. No order or payment was created.'}):reply({error:'Resend did not accept the test confirmation.'},503);
 }catch{return reply({error:'Confirmation test unavailable.'},503);}
}