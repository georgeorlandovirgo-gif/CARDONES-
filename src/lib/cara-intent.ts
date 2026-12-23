// Interpret the requested outcome, not just the product words. Keep the
// same intent check in the playbook selector and the deterministic tools.
type Turn={role:'user'|'assistant';content:string};
const places=/\b(?:kingston|st\.?\s*andrew|st\.?\s*catherine|clarendon|manchester|st\.?\s*elizabeth|westmoreland|hanover|st\.?\s*james|trelawny|st\.?\s*ann|st\.?\s*mary|portland|st\.?\s*thomas|hopewell|sandy bay|lucea|negril|montego bay|mandeville|ocho rios|spanish town|portmore|may pen|black river|jamaica)\b/i;
export const deliveryChoiceQuestion='Would you prefer to collect your order or have it delivered to your address?';
export function deliveryPlace(q:string){return q.match(places)?.[0]||'';}
const logistics=/\b(?:deliver\w*|ship\w*|courier\w*|zip\s*mail|knutsford|tara|dispatch\w*|drop[ -]?off|post office|pick[ -]?up|collect(?:ion|ing)? (?:my |the |an? |your )?(?:order|parcel|package|oil|bottle)|send\b.{0,60}\b(?:orders?|products?|bottles?|oils?|parcel|package|it|them))\b/i;
const movement=/\b(?:get|bring|send|receive|reach)\b.{0,75}\b(?:to me|to us|to (?:my|our) (?:area|house|home|door|address|location|parish|town)|to where i live|over here|here|at my (?:home|house|address)|where i live)\b|\b(?:get|receive|bring|send)\b.{0,60}\b(?:orders?|oils?|products?|bottles?|parcel|package|it|them)\b.{0,30}\b(?:to|in|at)\b/i;
const acquisition=/\b(?:how|where|can|could|would|best way|want|need)\b.{0,65}\b(?:buy|get|receive|send|order|purchase|collect|bring)\b.{0,65}\b(?:oils?|products?|orders?|bottles?|parcel|package|it|them)\b/i;
const isProductAdvice=/\b(?:which|what|best|recommend|suitable)\b.{0,60}\b(?:oil|product)\b.{0,45}\b(?:for|to help|to treat|to use on)\b|\b(?:apply|mix|blend|hair growth|how to use|how often|dry hair|dry skin|split ends|breakage|frizz|ingredients?|benefits?)\b/i;
export function directDeliveryIntent(q:string){
 if(logistics.test(q))return true;
 if(/\b(?:flight|airplane|aeroplane|airport|luggage|carry.on|travel|clean\w*|stain\w*|spill\w*|remove|rid of|apply|mix|blend|scalp)\b/i.test(q))return false;
 if(movement.test(q)&&(/\b(?:to me|to us|to where i live|to (?:my|our) (?:area|house|home|door|address|location|parish|town)|here|at my (?:home|house|address)|where i live)\b/i.test(q)||!!deliveryPlace(q)))return true;
 return !!deliveryPlace(q)&&acquisition.test(q)&&!isProductAdvice.test(q);
}
export function deliveryIntent(q:string,history:readonly Turn[]=[]){
 if(directDeliveryIntent(q))return true;
 // A short answer to the assistant's actual delivery question inherits
 // the topic. A completely new product question never does.
 if(isProductAdvice.test(q)||/\b(?:price of|cost of|how much is|which oil|what oil|ingredients?|blend|mix|apply|use|best seller|return|refund|payment|invoice|checkout|contact|buy|available|stock)\b/i.test(q))return false;
 const last=history.at(-1);const previous=history.slice(-3).reverse().find(m=>m.role==='user');
 const pending=last?.role==='assistant'&&last.content.includes(deliveryChoiceQuestion);
 const recent=!!previous&&directDeliveryIntent(previous.content);
 const short=q.trim().split(/\s+/).length<=8;
 return (pending||recent)&&short&&(/^\s*(?:and |what about |how much|how long|when|where|is it free|can i|yes|no|home|door|address|collect|pickup|pick up|cheapest|lowest cost|fastest|either|i prefer|i would prefer)\b/i.test(q)||!!deliveryPlace(q));
}
