import type {Product} from './catalog';
import {productIds,catalogueInformationIntent} from './care-knowledge';
import {jamaicanQuestion} from './cara-language';
export function shoppingSelection(raw:string,history:readonly {role:string;content:string}[],products:Product[]){
 const q=jamaicanQuestion(raw).toLowerCase();
 if(catalogueInformationIntent(q))return [];
 if(!/\b(show|buy|add|put|remove|take|cheaper|price|cost|available|bag|cart|compare)\b/.test(q))return [];
 if(/\b(?:overseas|abroad|international|worldwide|outside jamaica|take care|did i|i never|i didn.t|i did not|not what i|you assumed)\b/.test(q))return [];
 if(!productIds(q).length&&/\b(?:buy|purchase)\b/.test(q)&&! /\b(?:it|them|one|that|two|bag|cart|available|price|cost|show|compare)\b/.test(q))return [];
 if(/\b(delivery|shipping|courier|refund|payment|order status|remove|delete|not|never|don't|cancel)\b/.test(q)||/\btake\b.*\bout\b/.test(q))return [];
 let ids=productIds(q);
 if(!ids.length&&/\b(it|them|one|that|two|bag|cart)\b/.test(q)){
  for(const m of [...history].reverse()){ids=productIds(jamaicanQuestion(m.content));if(ids.length)break;}
 }
 const selected=ids.length?products.filter(p=>ids.includes(p.id)):products.filter(p=>p.variants.some(v=>v.available&&v.stockCount!==0&&v.priceJmd!==null));
 return selected.slice(0,4);
}
export function requestedQuantity(raw:string){
 const q=jamaicanQuestion(raw).toLowerCase();
 const m=q.match(/\b(?:buy|add|put|remove|take)\s+(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\b/);
 if(!m)return 1;
 const words=['zero','one','two','three','four','five','six','seven','eight','nine','ten'];
 const n=Number(m[1])||words.indexOf(m[1]);return n>=1&&n<=20?n:1;
}

export function bagIntent(raw:string){
 const q=jamaicanQuestion(raw).toLowerCase().trim();
 if(/\b(?:not|never|don't|cancel)\b/.test(q))return null;
 if(/\b(?:go to|carry me to|take me to|open)\s+(?:the\s+)?checkout\b/.test(q))return 'checkout';
 // "Remove oil from a bottle/hair/cloth" is practical care, not a shopping action.
 // Require an explicit cart target or a short, direct product-removal command.
 if(/^(?:how|what|which|why|where|when)\b/.test(q)||/\b(?:clean\w*|wash\w*|residue|stain|spil\w*|grease|scalp|hair|skin|clothes|inside|outside)\b/.test(q))return null;
 const command=q.replace(/^(?:please\s+|(?:can|could|would|will) you\s+|i (?:want|need) (?:you )?to\s+)+/,'').replace(/[.!?]+$/,'').trim();
 if(!/^(?:remove|delete|take)\b/.test(command))return null;
 if(/\b(?:bag|cart|basket)\b/.test(command)&&(/\b(?:remove|delete)\b/.test(command)||/\btake\b.*\bout\b/.test(command)))return 'remove';
 if(/\bfrom\b/.test(command))return null;
 if(/^(?:remove|delete)\s+(?:(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:bottles? of\s+)?)?(?:the\s+)?(?:castor|coconut|olive|jojoba|avocado|palm|rosemary)(?:\s+oil)?$/.test(command))return 'remove';
 return null;
}
