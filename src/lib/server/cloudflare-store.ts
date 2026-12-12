import 'server-only';
import type {NextRequest} from 'next/server';
import {createHash,createHmac} from 'node:crypto';
import {requireBindings,loadSettings,loadCatalogue,takeRateSlot,consumeToken,type CardonesBindings} from './cloudflare-data';
import {normalizeProduct,publicSettings,fallbackSettings,type MerchantSettings} from './store';
// The OpenNext adapter is injected by the final runtime wiring. Until then, fail closed.
let context: (()=>CardonesBindings)|undefined;
export function configureCloudflareContext(resolve:()=>CardonesBindings){context=resolve;}
export function bindings(){if(!context)throw Error('Cloudflare runtime adapter not installed');return requireBindings(context());}
export function d1(){return bindings().CARDONES_DB;}
export async function settings():Promise<MerchantSettings>{
 const row=await loadSettings(d1());
 if(!row.available_parishes.every(v=>typeof v==='string'))throw Error('Invalid parish settings');
 return {...fallbackSettings,...row} as MerchantSettings;
}
export {publicSettings};
export async function catalog(){const data=await loadCatalogue(d1());return data.products.map(row=>normalizeProduct(row,data.variants));}
export async function rateLimitIdentity(scope:string,value:string){
 const secret=process.env.RATE_LIMIT_SECRET;if(!secret)throw Error('Request protection unavailable.');
 const fingerprint=createHmac('sha256',secret).update(scope+':'+value.trim().toLowerCase()).digest('hex');
 if(!await takeRateSlot(d1(),fingerprint))throw Error('Too many attempts. Please try later or contact Cardone’s.');
}
export async function rateLimit(req:NextRequest,scope='orders'){
 if(process.env.TRUSTED_CLIENT_IP_HEADER!=='cf-connecting-ip')throw Error('Trusted proxy unavailable');
 const ip=req.headers.get('cf-connecting-ip')?.trim();if(!ip||ip.includes(','))throw Error('Unable to verify request origin.');
 await rateLimitIdentity(scope,ip);
}
export async function consumeBotToken(token:string){
 if(!await consumeToken(d1(),createHash('sha256').update(token).digest('hex')))throw Error('Security token already used or protection unavailable.');
}
