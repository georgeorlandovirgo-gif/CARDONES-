import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {toPhone} from '@/lib/server/store';
import {d1,settings} from '@/lib/server/cloudflare-store';
import {owner,saveSettings,saveProduct,seedProducts} from '@/lib/server/cloudflare-admin';
import {loadCatalogue,jsonArray,sqliteBoolean} from '@/lib/server/cloudflare-data';
import {verifyBankCredit,updateOrderStatus} from '@/lib/server/cloudflare-orders';
import {issueBankApproval,consumeBankApproval} from '@/lib/server/bank-approval';
import {parishes} from '@/lib/commerce';
import { products } from '@/lib/catalog';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const err=(message:string,status=400)=>NextResponse.json({error:message},{status,headers:{'Cache-Control':'no-store'}});
const nullable=z.string().trim().max(600).nullable().optional();
const merchantSchema=z.object({
 phone:nullable,whatsapp:nullable,email:z.union([z.string().email().max(150),z.literal(''),z.null()]).optional(),
 instagram:nullable,facebook:nullable,location:nullable,contact_hours:nullable,
 bank_enabled:z.boolean().optional(), bank_name:nullable,bank_holder:nullable,
 bank_account:z.string().trim().max(40).nullable().optional(),bank_branch:nullable,
 bank_type:nullable,bank_instructions:nullable,cod_enabled:z.boolean().optional(),
 whatsapp_enabled:z.boolean().optional(),delivery_enabled:z.boolean().optional(),
 pickup_enabled:z.boolean().optional(),delivery_information:nullable,pickup_information:nullable,
 delivery_fee_jmd:z.number().int().min(0).nullable().optional(),store_paused:z.boolean().optional(),
 available_parishes:z.array(z.enum(parishes)).min(1).max(14).optional(),
 policies:z.string().max(12000).nullable().optional()
}).strict();
const variant=z.object({id:z.string().regex(/^[a-z0-9-]{2,64}$/),label:z.string().trim().min(2).max(100),ml:z.number().int().min(1).max(10000),priceJmd:z.number().int().min(0).max(10000000).nullable(),available:z.boolean(),stockCount:z.number().int().min(0).nullable().optional()});
const product=z.object({
 id:z.string().regex(/^[a-z0-9-]{2,64}$/),slug:z.string().regex(/^[a-z0-9-]{2,100}$/),
 name:z.string().trim().min(2).max(120),subtitle:z.string().max(180),description:z.string().max(3000),
 image:z.string().max(600).nullable().optional(),labelImage:z.string().max(600).nullable().optional(),
 benefits:z.array(z.string().max(150)).max(12), howToUse:z.string().max(2500),ingredientsNote:z.string().max(2500),
 caution:z.string().max(2000),category:z.array(z.enum(['Hair','Skin','Multipurpose'])).min(1).max(3),
 accent:z.enum(['amber','coconut','olive','palm','jojoba','rosemary','avocado']),
 featured:z.boolean(),active:z.boolean(),badge:z.string().max(50).nullable().optional(),
 sortOrder:z.number().int().min(0).max(10000),variants:z.array(variant).min(1).max(20)
});
const statuses=['new_request','pending','awaiting_payment','payment_submitted','payment_verified','processing','ready_for_pickup','dispatched','completed','cancelled','quoted','confirmed','fulfilled'] as const;
export async function GET(req:NextRequest){
 try{
  const admin=await owner(req);if(!admin)return err('Owner access required.',403);
  const section=new URL(req.url).searchParams.get('section')||'overview';
  if(section==='identity')return NextResponse.json({ok:true},{headers:{'Cache-Control':'no-store'}});
  const sb=d1();
  if(section==='settings')return NextResponse.json({settings:await settings()},{headers:{'Cache-Control':'no-store'}});
  if(section==='products'){
   return NextResponse.json(await loadCatalogue(sb,true),{headers:{'Cache-Control':'no-store'}});
  }
  if(section==='orders'){
   const r=await sb.prepare('SELECT * FROM store_orders ORDER BY created_at DESC LIMIT 250').all();
   if(!r.success)return err('Unable to load orders.',503);
   return NextResponse.json({orders:r.results.map(o=>({...o,lines:jsonArray(o.lines),review_flags:jsonArray(o.review_flags),has_unpriced:sqliteBoolean(o.has_unpriced),courier_fee_collect:sqliteBoolean(o.courier_fee_collect),invoice_upload_hash:undefined,tracking_hash:undefined}))},{headers:{'Cache-Control':'no-store'}});
  }
  if(section==='audit'){
   const r=await sb.prepare('SELECT created_at,event,entity_id,admin_user_id FROM store_admin_audit ORDER BY created_at DESC LIMIT 100').all();
   return r.success?NextResponse.json({audit:r.results},{headers:{'Cache-Control':'no-store'}}):err('Audit log unavailable.',503);
  }
  const summary=await sb.prepare("SELECT count(*) AS ordersCount,coalesce(sum(status='completed'),0) AS completed,coalesce(sum(CASE WHEN status='completed' THEN priced_subtotal_jmd ELSE 0 END),0) AS verifiedRevenueJmd,coalesce(sum(status IN ('awaiting_payment','payment_submitted')),0) AS awaitingPayment FROM store_orders").first();
  return NextResponse.json(summary,{headers:{'Cache-Control':'no-store'}});
 }catch{return err('Admin dashboard is not configured.',503);}
}
export async function POST(req:NextRequest){
 try{
  const admin=await owner(req);if(!admin)return err('Owner access required.',403);
  const raw=await req.json();const action=raw?.action;const sb=d1();
  if(action==='saveSettings'||action==='requestBankApproval'){
   const v=merchantSchema.safeParse(raw.settings);if(!v.success)return err('Please check the settings fields.');
   const next={...v.data};
   // Empty optional form fields and SQL NULL represent the same unset value.
   for(const field of ['phone','whatsapp','email','instagram','facebook','location','contact_hours','bank_name','bank_holder','bank_account','bank_branch','bank_type','bank_instructions','delivery_information','pickup_information','policies'] as const){
    if(typeof next[field]==='string'&&next[field]!.trim()==='')next[field]=null;
   }
   for(const field of ['phone','whatsapp'] as const){
    if(next[field]){const normalized=toPhone(next[field]!);if(!normalized)return err('Enter a valid Jamaican telephone number (876 or 658).');next[field]=normalized;}
   }
   for(const field of ['instagram','facebook'] as const){
    if(next[field]){try{const url=new URL(next[field]!);if(url.protocol!=='https:')return err('Social links must use HTTPS.');}catch{return err('Enter a complete HTTPS social link.');}}
   }
   const prev=await settings();const merged={...prev,...next};
   if(merged.bank_enabled&&!(merged.bank_account&&merged.bank_name&&merged.bank_holder))return err('Bank name, holder and account are required.');
   if(merged.whatsapp_enabled&&!merged.whatsapp)return err('Save a WhatsApp number first.');
   if(!merged.store_paused&&!(merged.bank_enabled||merged.cod_enabled||merged.whatsapp_enabled))return err('Enable a payment method before opening the store.');
   if(!merged.store_paused&&!(merged.delivery_enabled||merged.pickup_enabled))return err('Enable delivery or pickup before opening.');
   const changed=Object.keys(next).filter(k=>JSON.stringify(next[k as keyof typeof next])!==JSON.stringify(prev[k as keyof typeof prev]));
   const bankChanged=changed.some(k=>k.startsWith('bank_'));
   if(action==='requestBankApproval'){
    if(!bankChanged)return err('No banking changes require approval.');
    try{return NextResponse.json({approvalId:await issueBankApproval(sb,admin.id,prev,merged)},{headers:{'Cache-Control':'no-store'}});}
    catch{return err('Bank approval unavailable or request limit reached. No changes saved.',503);}
   }
   if(bankChanged&&!await consumeBankApproval(sb,admin.id,raw.approvalId,raw.approvalCode,prev,merged))return err('Request and enter a valid banking approval code. No changes saved.',403);
   await saveSettings(sb,admin.id,next,prev,changed);
   return NextResponse.json({ok:true});
  }
  if(action==='seedCatalog'){
   await seedProducts(sb,admin.id,products.map((p,i)=>({...p,featured:!!p.featured,active:true,sortOrder:i})));
   return NextResponse.json({ok:true});
  }
  if(action==='saveProduct'){
   const v=product.safeParse(raw.product);if(!v.success)return err('Invalid product data. Check sizes, prices and required fields.');
   const p=v.data;
   const validImg=(path:string|null|undefined)=>!path||(path.startsWith('/images/')||/^\/api\/product-image\?key=products%2F[a-f0-9-]{36}\.(jpg|png|webp)$/.test(path))||/^https:\/\/[a-zA-Z0-9.-]+\/[^\s]*$/.test(path);
   if(!validImg(p.image)||!validImg(p.labelImage))return err('Upload an image or use a secure approved URL.');
   const ids=new Set(p.variants.map(x=>x.id));if(ids.size!==p.variants.length)return err('Duplicate size IDs.');
   await saveProduct(sb,admin.id,p);
   return NextResponse.json({ok:true});
  }
  if(action==='verifyBankCredit'){
   const v=z.object({id:z.string().uuid(),creditReference:z.string().trim().min(4).max(100),amountJmd:z.number().finite().nonnegative(),reviewNote:z.string().max(600),bankConfirmed:z.literal(true)}).safeParse(raw);
   if(!v.success)return err('Enter the bank credit details and confirm that you independently checked cleared funds.');
   const x=v.data;
   try{await verifyBankCredit(sb,{actor:admin.id,id:x.id,credit:x.creditReference,amount:x.amountJmd,note:x.reviewNote});}
   catch{return err('Verification rejected. Check the full amount, duplicate warnings and unique bank credit.',400);}
   return NextResponse.json({ok:true});
  }
  if(action==='updateOrder'){
   // Validate only relevant keys (including action) separately.
   const id=raw.id,status=raw.status;
   if(status==='payment_verified')return err('Use the bank verification form to record cleared funds.');
   if(typeof id!=='string'||!z.string().uuid().safeParse(id).success||!statuses.includes(status))return err('Invalid order update.');
   try{await updateOrderStatus(sb,admin.id,id,status);}catch{return err('Order transition rejected. Check payment and dispatch requirements.',400);}
   return NextResponse.json({ok:true});
  }
  return err('Unknown admin operation.');
 }catch{return err('Admin action unavailable or not configured.',503);}
}