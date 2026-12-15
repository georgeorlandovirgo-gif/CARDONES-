import {businessContact} from '@/lib/business-contact';
import {ZIP_MAIL_BASE_RATES_JMD} from '@/lib/zip-mail';
import 'server-only';
import {parishes,jamaicanPhone} from '@/lib/commerce';
import {publicProductCopy,type Product} from '@/lib/catalog';
import {createHash} from 'node:crypto';
export function toPhone(raw:string|null){return raw?jamaicanPhone(raw):null;}
export type MerchantSettings = {
 available_parishes: string[]; phone: string | null; whatsapp: string | null; email: string | null;
 instagram: string | null; facebook: string | null; location: string | null;
 contact_hours: string | null; bank_enabled:boolean; cod_enabled:boolean;
 whatsapp_enabled:boolean; delivery_enabled:boolean; pickup_enabled:boolean;
 delivery_information:string|null;pickup_information:string|null;delivery_fee_jmd:number|null;
 store_paused:boolean;bank_name:string|null;bank_holder:string|null;bank_account:string|null;
 bank_branch:string|null;bank_type:string|null;bank_instructions:string|null; policies:string|null;
};
export const fallbackSettings:MerchantSettings={
 available_parishes:[...parishes],phone:null,whatsapp:null,email:null,instagram:null,facebook:null,
 location:'St. Elizabeth, Jamaica', contact_hours:null,
 bank_enabled:false,cod_enabled:false,whatsapp_enabled:false,
 delivery_enabled:true,pickup_enabled:true,delivery_information:null,pickup_information:null,
 delivery_fee_jmd:null,store_paused:true,bank_name:null,bank_holder:null,
 bank_account:null,bank_branch:null,bank_type:null,bank_instructions:null,policies:null
};
export function publicSettings(s:MerchantSettings){
 // Bank account details are CUSTOMER-FACING only when the merchant enables transfer.
 return {availableParishes:s.available_parishes,phone:businessContact.phone,whatsapp:businessContact.whatsapp,email:businessContact.info,
 instagram:s.instagram,facebook:s.facebook,location:businessContact.address,contactHours:s.contact_hours,
 payment:{bankTransfer:s.bank_enabled&&Boolean(s.bank_account&&s.bank_name&&s.bank_holder),
 cash:s.cod_enabled,whatsapp:s.whatsapp_enabled&&Boolean(s.whatsapp),
 bank:s.bank_enabled&&s.bank_account&&s.bank_name&&s.bank_holder?{
 name:s.bank_name,holder:s.bank_holder,account:s.bank_account,
 branch:s.bank_branch,type:s.bank_type,instructions:s.bank_instructions}:null},
 delivery:s.delivery_enabled,pickup:s.pickup_enabled,deliveryInformation:s.delivery_information,
 pickupInformation:s.pickup_information,deliveryFeeJmd:ZIP_MAIL_BASE_RATES_JMD.post_to_post,
 paused:s.store_paused,policies:s.policies};
}
export type ProductRecord = Record<string,unknown>;
export function normalizeProduct(row:ProductRecord,variants:ProductRecord[]):Product{
 const accent=['amber','coconut','olive','palm','jojoba','rosemary','avocado'].includes(String(row.accent))?row.accent as Product['accent']:'amber';
 const rawCategories=Array.isArray(row.categories)?row.categories:[];
 const categories=rawCategories.filter((x):x is Product['category'][number]=>x==='Hair'||x==='Skin'||x==='Multipurpose');
 return {id:String(row.id),slug:String(row.slug),name:String(row.name),subtitle:String(row.subtitle||''),
 description:String(row.description||''),accent,category:categories,image:typeof row.image==='string'?row.image:undefined,
 labelImage:typeof row.label_image==='string'?row.label_image:undefined,
 benefits:Array.isArray(row.benefits)?row.benefits.filter((x):x is string=>typeof x==='string'):[],
 howToUse:publicProductCopy(String(row.how_to_use||'')),ingredientsNote:publicProductCopy(String(row.ingredients_note||'')),caution:publicProductCopy(String(row.caution||'')),
 featured:row.featured===true,badge:row.id!=='castor'?'Coming soon':typeof row.badge==='string'?row.badge:undefined,
 variants:variants.filter(v=>v.product_id===row.id).sort((a,b)=>Number(a.sort_order||0)-Number(b.sort_order||0))
 .map(v=>({id:String(v.id),label:String(v.label),ml:Number(v.ml),
 priceJmd:v.price_jmd===null?null:Number(v.price_jmd),available:row.id==='castor'&&v.available===true,stockCount:typeof v.stock_count==="number"?v.stock_count:null}))};
}
export function signature(s:string){return createHash('sha256').update(s).digest('hex');}
