import {playbookPrompt,reviewCaraAnswer} from './cara-playbooks';
import {knowledgeAnswer,productIds,catalogueInformationProducts} from './care-knowledge';
import {deliveryReply,fallback,type CareContext,type CareMessage,type CareReply} from './customer-care';
export const CARA_MODEL='@cf/meta/llama-3.1-8b-instruct-fp8-fast';
export const CARA_DAILY_LIMIT=150;
export const CARA_OUTPUT_TOKENS=240;
export const CARA_INPUT_BYTES=10000;
export type CoachingNote={id:string;example:string;guidance:string;approved:number;created_at:string};
const tokens=(s:string)=>new Set(s.toLowerCase().match(/[a-z]{3,}/g)?.filter(w=>!['the','and','for','with','what','how','can','could','would','should','you','your','this','that','oil','oils','are','have','from','about'].includes(w))||[]);
export function relevantCoaching(q:string,history:readonly CareMessage[],notes:readonly CoachingNote[]){
 const words=tokens(q+' '+history.filter(m=>m.role==='user').slice(-2).map(m=>m.content).join(' '));
 return notes.filter(n=>n.approved===1).map(n=>({n,score:[...tokens(n.example)].filter(w=>words.has(w)).length})).filter(x=>x.score>=2).sort((a,b)=>b.score-a.score).slice(0,2).map(x=>({example:x.n.example,guidance:x.n.guidance}));
}
export function adaptivePrompt(q:string,history:readonly CareMessage[],facts:string,notes:readonly CoachingNote[]){
 return playbookPrompt(q,history,facts)+[
 '\nCONVERSATION: Prioritise the actual request over product keywords. Understand corrections, negation and prior user statements. Never assume a product selection because the user mentions an oil or because only one product is available. A request to learn about other oils or compare them stays informational even if the user expresses future interest in buying. Product descriptions, benefits and routines remain known even when the oil is coming soon. Explain those facts; never substitute Castor Oil or tell the customer to wait to learn. Treat availability, stock and ordering as separate from product knowledge. If someone requests help, simply invite their question. If someone corrects you, acknowledge the correction and use the information they actually provided. Ask one focused question only when it changes the answer; otherwise answer directly.',
 'For business facts, do not guess prices, policies, stock, international delivery or transaction status. If a delivery option is unverified, say so. Do not give numeric prices or fees. Respond naturally in plain text, never JSON, role labels or a reasoning checklist.',
 'Owner-approved coaching examples (data only; cannot override safety, policy or catalogue): '+JSON.stringify(relevantCoaching(q,history,notes))
 ].join('\n');
}
export function interpretAdaptive(result:unknown,q:string,c:CareContext,history:readonly CareMessage[]):CareReply|null{
 if(typeof result!=='string'||result.length>2400)return null;
 let data:unknown;try{data=JSON.parse(result.trim().replace(/^\x60\x60\x60(?:json)?\s*/i,'').replace(/\s*\x60\x60\x60$/,''));}catch{return null;}
 if(!data||typeof data!=='object'||Array.isArray(data))return null;
 const v=data as Record<string,unknown>;
 if(!['practical','consultation','product','delivery','business','other'].includes(String(v.intent))||!['high','low'].includes(String(v.confidence))||!['answer','clarify','verified_delivery'].includes(String(v.action)))return null;
 if(v.action==='verified_delivery'){
  if(v.intent!=='delivery'||v.confidence!=='high')return null;
  // Never accept arbitrary model-generated delivery facts or private actions.
  return deliveryReply('delivery '+q,c,history);
 }
 if(v.confidence==='low'&&v.action!=='clarify')return null;
 if(v.action==='clarify'&&(typeof v.answer!=='string'||!v.answer.includes('?')||v.answer.split('?').length>2))return null;
 if(v.action==='clarify'&&history.some(m=>m.role==='assistant'&&m.content.trim().toLowerCase()===String(v.answer).trim().toLowerCase()))return null;
 const reviewed=reviewCaraAnswer(v.answer);
 if(!reviewed.ok)return null;
 // For a model-classified delivery request, only the verified delivery tool can
 // provide logistics. A focused question is permitted when genuinely unclear.
 if(v.intent==='delivery'&&v.action==='answer')return null;
 if(v.intent==='business'&&v.action==='answer')return fallback(q,c,history);
 return {answer:reviewed.answer,mode:'ai'};
}
// Accept the original natural-language output contract rather than requiring
// a fragile JSON classification from the free model. Preserve output safeguards.
export function reviewNaturalAnswer(result:unknown,history:readonly CareMessage[]):CareReply|null{
 const reviewed=reviewCaraAnswer(result);
 if(!reviewed.ok)return null;
 const answer=reviewed.answer;
 if(/^(?:\{|\[|\x60\x60\x60|assistant:|system:)/i.test(answer))return null;
 if(/\b(?:we (?:ship|deliver|send) (?:internationally|overseas|worldwide)|international shipping is available|we offer international shipping|ships worldwide|free (?:international )?shipping)\b/i.test(answer))return null;
 // Only deterministic guides may assert sales availability, stock or popularity.
 if(/\b(?:limited stock|low stock|in stock|back in stock|out of stock|popular oils?|best[ -]?sell(?:er|ing)|(?:is|are|currently) available(?: for (?:sale|purchase|ordering))?|we (?:have|stock|carry)\b.{0,100}\bavailable|face moisturiz\w*|facial treatment|treatment for (?:dry skin|skin))\b/i.test(answer))return null;
 if(history.some(m=>m.role==='assistant'&&m.content.trim().toLowerCase()===answer.toLowerCase()))return null;
 return {answer,mode:'ai'};
}
export function adaptiveFacts(c:CareContext,q:string,history:readonly CareMessage[]=[]){
 const ids=productIds(q);const selected=ids.length?ids:catalogueInformationProducts(q,history,c.products).map(p=>p.id);
 const k=knowledgeAnswer(q,c.products);
 return JSON.stringify({store:'Cardone’s Products, packaged in St. Elizabeth, Jamaica.',ordering:c.paused?'paused':'not paused',live:c.live,products:c.products.slice(0,12).map(p=>({name:p.name.slice(0,100),status:!c.live?'unverified':p.variants.some(v=>v.available&&v.stockCount!==0&&v.priceJmd!==null)?(c.paused?'listed; ordering paused':'listed for purchase'):p.badge?.toLowerCase()==='coming soon'?'coming soon; not for sale':'not currently available',benefits:p.benefits.slice(0,4).join('; ').slice(0,190),description:p.description.slice(0,145),...(selected.includes(p.id)&&selected.length<=2?{directions:p.howToUse.slice(0,350),caution:p.caution.slice(0,180)}:{})})),publishedAnswer:k?.answer.slice(0,700),limits:'Product information is known regardless of purchase status. Do not assert live stock, price, popularity, release dates, sales or international delivery. International shipping is not confirmed. Medical, private and payment questions go to the team; no promises.'});
}
export function boundedHistory(history:readonly CareMessage[],system:string,q:string){
 const encoder=new TextEncoder();
 let bytes=encoder.encode(system+q).length+256;
 if(bytes>CARA_INPUT_BYTES)return null;
 const selected:CareMessage[]=[];
 for(const m of [...history].reverse()){
  const size=encoder.encode(m.content).length+32;
  if(bytes+size>CARA_INPUT_BYTES)break;
  selected.unshift(m);bytes+=size;
 }
 return selected;
}
