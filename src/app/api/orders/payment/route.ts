import {fetchWithTimeout} from '@/lib/server/fetch-timeout';
import {sendCustomerConfirmation} from '@/lib/server/customer-confirmation';
import {verifyBot,SecurityCheckError} from '@/lib/server/bot-check';
import {NextRequest,NextResponse} from 'next/server';
import {createHash,randomBytes} from 'node:crypto';
import {z} from 'zod';
import {d1,bindings,rateLimit,consumeBotToken,rateLimitIdentity} from '@/lib/server/cloudflare-store';
import {submitInvoice} from '@/lib/server/cloudflare-orders';
import {putPrivate,deletePrivate} from '@/lib/server/cloudflare-storage';
import {limitedForm,prepareProof} from '@/lib/server/upload';
export const runtime='nodejs';export const dynamic='force-dynamic';
const schema=z.object({reference:z.string().regex(/^CAR-(?:\d{8}-)?[A-F0-9]{10}$/),token:z.string().regex(/^[a-f0-9]{64}$/),trackingCode:z.string().regex(/^[a-f0-9]{64}$/).optional(),transferReference:z.string().trim().min(4).max(100).refine(x=>x.replace(/[^a-zA-Z0-9]/g,'').length>=4)});
export async function POST(req:NextRequest){const reply=(x:unknown,status=200)=>NextResponse.json(x,{status,headers:{'Cache-Control':'no-store'}});try{
 await rateLimit(req,'payment-proof');const form=await limitedForm(req,5*1024*1024+16000);if(form.get('termsAccepted')!=='true'||form.get('termsVersion')!=='2026-11-23')return reply({message:'Accept the current Cardone’s Terms and Conditions and confirm external cosmetic use before submitting.'},400);const parsed=schema.safeParse({reference:form.get('reference'),token:form.get('token'),trackingCode:form.get('trackingCode')||undefined,transferReference:form.get('transferReference')});if(!parsed.success)return reply({message:'Check your invoice access and bank transfer reference.'},400);
 await verifyBot(form.get('botToken'),'payment_proof');
 await consumeBotToken(String(form.get('botToken')));
 const x=parsed.data,hash=createHash('sha256').update(x.token).digest('hex'),sb=d1();const order=await sb.prepare('SELECT status,submitted_at,tracking_hash,email,lines,priced_subtotal_jmd,delivery_fee_jmd,shipping_service,courier_fee_collect FROM store_orders WHERE reference=? AND invoice_upload_hash=?').bind(x.reference,hash).first<{status:string;submitted_at:string|null;tracking_hash:string|null;email:string|null;lines:string;priced_subtotal_jmd:number;delivery_fee_jmd:number|null;shipping_service:string|null;courier_fee_collect:number}>();if(!order)return reply({message:'Invoice access is invalid.'},403);if(x.trackingCode&&createHash('sha256').update(x.trackingCode).digest('hex')!==order.tracking_hash)return reply({message:'Invalid tracking credential.'},400);if(order.submitted_at)return reply({ok:true,reference:x.reference,message:'This order has already been submitted for payment review.'});if(order.status!=='awaiting_payment')return reply({message:'Contact Cardone’s to update this invoice.'},409);
 await rateLimitIdentity('invoice-proof',x.reference);
 const file=form.get('receipt');if(!(file instanceof File)||file.size===0||file.size>5*1024*1024)return reply({message:'Attach proof of payment, no larger than 5 MB.'},400);const bytes=Buffer.from(await file.arrayBuffer());let type;try{type=await prepareProof(bytes,bindings());}catch(e){return reply({message:(e as Error).message},400);}
 const path=`${x.reference}/${randomBytes(16).toString('hex')}.${type.ext}`;await putPrivate(bindings(),'receipt',path,Uint8Array.from(type.bytes).buffer);
 // On an ambiguous database failure retain the object; never delete a potentially committed receipt.
 const saved=await submitInvoice(sb,{reference:x.reference,uploadHash:hash,receipt:path,transfer:x.transferReference,proofHash:createHash('sha256').update(bytes).digest('hex')});
 if(!saved)try{await deletePrivate(bindings(),'receipt',path);}catch{/* reconcile unreferenced objects separately */}
 // Notify only after the proof and order submission are durably saved.
 if(saved===true&&process.env.RESEND_API_KEY&&process.env.ORDER_NOTIFICATION_EMAIL&&process.env.ORDER_FROM_EMAIL){
  try{await fetchWithTimeout('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${process.env.RESEND_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({from:process.env.ORDER_FROM_EMAIL,to:[process.env.ORDER_NOTIFICATION_EMAIL],subject:`Cardone's order submitted: ${x.reference}`,text:`Invoice ${x.reference} has been submitted with proof of bank transfer. Sign in to your owner dashboard to review the private proof and independently verify the funds before processing.`})},4500);}catch{/* The persisted submission remains authoritative. */}
 }
 const confirmationEmail=Boolean(saved===true&&order.email&&order.delivery_fee_jmd!==null&&x.trackingCode&&await sendCustomerConfirmation({...order,email:order.email,delivery_fee_jmd:order.delivery_fee_jmd,lines:JSON.parse(order.lines),courier_fee_collect:order.courier_fee_collect===1,reference:x.reference},x.trackingCode));
 return reply({ok:true,reference:x.reference,confirmationEmail,message:'Order submitted for processing. Your transfer is awaiting independent verification by Cardone’s.'});
 }catch(e){if(e instanceof SecurityCheckError)return reply({message:e.message},400);const message=e instanceof Error?e.message:'';return reply({message:message.startsWith('Too many')?message:'Unable to submit proof. Payment has not been verified; please retry or contact Cardone’s with its reference.'},message.startsWith('Too many')?429:503);}}
