import {NextRequest,NextResponse} from 'next/server';
import {randomBytes} from 'node:crypto';
import {owner} from '@/lib/server/cloudflare-admin';
import {settings,rateLimitIdentity} from '@/lib/server/cloudflare-store';
import {sendOrderNotification} from '@/lib/server/order-notification';
export const dynamic='force-dynamic';
export const runtime='nodejs';
export async function POST(req:NextRequest){
 const reply=(x:unknown,status=200)=>NextResponse.json(x,{status,headers:{'Cache-Control':'no-store'}});
 try{
 const admin=await owner(req);if(!admin)return reply({error:'Owner only'},403);
 const s=await settings();if(!s.store_paused||s.bank_enabled)return reply({error:'Pause orders and disable bank transfer first.'},409);
 await rateLimitIdentity('test-order-notification',admin.id);
 const to=process.env.ORDER_NOTIFICATION_EMAIL?.trim();
 if(to!=='orders@cardonesproducts.com')return reply({error:'The business order recipient is not configured as orders@cardonesproducts.com. Check Cloudflare settings.'},409);
 const ok=await sendOrderNotification('TEST-'+randomBytes(5).toString('hex').toUpperCase(),true);
 return ok?reply({ok:true,note:'Resend accepted the test business notification to '+to+'. Check Zoho. No order, receipt or payment was created.'}):reply({error:'Resend did not accept the test business notification.'},503);
 }catch{return reply({error:'Business notification test unavailable.'},503);}
}
