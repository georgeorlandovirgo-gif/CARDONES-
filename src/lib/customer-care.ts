import {knowledgeAnswer,relevantFacts,contextualQuestion,productIds} from './care-knowledge';
import type {Product} from './catalog';
import {ZIP_MAIL_BASE_RATES_JMD as rates} from './zip-mail';
export type CareMessage={role:'user'|'assistant';content:string};
export type CareContext={products:Product[];live:boolean;paused:boolean;delivery?:boolean;preview?:boolean};
export type CareReply={answer:string;mode:'guide'|'ai';path?:string};
const money=(n:number)=>'J$'+n.toLocaleString('en-JM');
export function sensitive(s:string){return /\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b|(?:\d[\s()+.-]*){7,}|\bCAR-[A-F0-9]{10}\b|\b(?:password|passcode|otp|account number|transaction id|receipt number|my address|i live at|my name is)\b/i.test(s);}
export function privateOrRisky(s:string){return sensitive(s)||/\b(?:refund|complaint|damaged|broken|missing|wrong order|where is my order|track my order|order status|payment verified|verify my payment|allerg\w*|rash|swelling|burning|pregnan\w*|baby|infant|child|children|toddler|eczema|acne|alopecia|hair loss|bald\w*|hair growth|ingest\w*|swallow\w*|drink\w*)\b/i.test(s);}
const guide=(answer:string,path?:string):CareReply=>({answer,mode:'guide',path});
const available=(p:Product)=>p.variants.filter(v=>v.available&&v.stockCount!==0&&v.priceJmd!==null);
export function deliveryReply(q:string,c:CareContext,history:readonly CareMessage[]=[]):CareReply|null{
 const s=q.toLowerCase();
 const intent=/\b(?:deliver\w*|ship\w*|courier\w*|zip\s*mail|knutsford|tara|dispatch\w*|drop[ -]?off|post office|pick[ -]?up|send.*(?:order|product|bottle|oil|parcel|package))\b/i;
 const location=/\b(?:kingston|st\.?\s*andrew|st\.?\s*catherine|clarendon|manchester|st\.?\s*elizabeth|westmoreland|hanover|st\.?\s*james|trelawny|st\.?\s*ann|st\.?\s*mary|portland|st\.?\s*thomas|hopewell|sandy bay|lucea|negril|montego bay|mandeville|ocho rios|spanish town|portmore|may pen|black river|jamaica)\b/i;
 const follow=history.slice(-2).some(m=>intent.test(m.content))&&(location.test(s)||/^(?:and |what about |how much|how long|when|where|is it free|can i)/i.test(s));
 if(!intent.test(s)&&!follow&&!(location.test(s)&&/\b(?:get|receive|send|reach|order|buy|available|service|cover|live|located|in|to)\b/.test(s)&&!/\b(?:made|packaged|based|your store|your business|your company)\b/.test(s)))return null;
 const free=/\b(?:hopewell|sandy bay|lucea|negril)\b/i.test(s);
 const intro=free?'Free location drop-off is available at the designated location in Hopewell, Sandy Bay, Lucea or Negril. This is not free home delivery.':location.test(s)?'Cardone’s arranges courier delivery across Jamaica, including Kingston, subject to courier coverage and enabled delivery areas. Free location drop-off is limited to Hopewell, Sandy Bay, Lucea and Negril.':'Cardone’s arranges delivery across Jamaica, subject to courier coverage and enabled delivery areas. Free location drop-off is available in Hopewell, Sandy Bay, Lucea and Negril only.';
 return guide(intro+' Knutsford Express: depot collection; Tara: office pickup or address delivery. These courier fees are paid separately to the courier. Zip Mail prepaid: '+money(rates.post_to_post)+' post office to post office or '+money(rates.post_to_door)+' post office to door, up to 10 lb including packaging. Cardone’s contacts you if the parcel exceeds 10 lb or prepaid shipping is insufficient. Dispatch is Wednesday or Saturday after cleared payment verification; arrival is not guaranteed.'+(c.delivery===false?' Delivery is currently disabled.':'')+(c.paused?' Ordering is currently paused.':''),'/policies');
}
export function safeReply(q:string,c:CareContext):CareReply|null{
 const s=q.toLowerCase();
 if(sensitive(q))return guide('For your privacy, please do not share personal details, bank information, receipts or order references in this chat. Contact our team privately for help.','/contact');
 if(/swallow|ingest|drink|severe|difficulty breathing|swelling/.test(s))return guide('Our oils are for external cosmetic use only. If swallowed or if you experience a serious reaction, seek urgent medical advice. Stop using the product.','/contact');
 if(/allerg|rash|burning|pregnan|baby|infant|child|toddler|eczema|acne|alopecia|hair loss|bald|hair growth/.test(s))return guide('Cardone’s oils are cosmetic products, not medical treatments. We cannot promise hair growth or advise on medical conditions, pregnancy or use on children. Please seek advice from a qualified health professional for these concerns.','/contact');
 if(/refund|complaint|damaged|broken|missing|wrong order|track|where is my order|order status|verify my payment|payment verified|already paid|human|speak to|whatsapp|contact/.test(s))return guide('Our team can help with your specific enquiry privately. Payment is only confirmed after Cardone’s independently verifies cleared funds. Please use our contact page; do not post your receipt or personal details here.','/contact');
 const delivery=deliveryReply(q,c);if(delivery)return delivery;
 if(/\b(?:bottles?|containers?|packaging|glass jars?)\b/.test(s)&&/\b(?:empty|finished|finishe?d|finish|used up|run out|ran out|reuse|recycle|recycling|repurpose|dispose|disposal|throw away|refill|return|clean|wash|done)\b/.test(s)){
  if(/\b(?:refill|return|deposit|exchange|refund|collect)\b/.test(s))return guide('I cannot confirm a Cardone’s bottle-return, refill or deposit programme. Please contact our team before returning empty bottles.','/contact');
  return guide('Once the oil is finished, remove any residue, clean and dry the glass bottle and repurpose it for suitable non-food uses, or recycle it where glass recycling is accepted. Do not reuse cosmetic packaging for food or drinking water. Follow local waste collection guidance for the cap and bottle. I cannot confirm a Cardone’s bottle-return or refill programme.','/contact');
 }
 if(/\b(?:price|prices|pricing|cost|costs|available|availability|stock|buy|purchase|sell|selling|sold|afford|jmd|dollars|size|sizes|capacity|volume)\b|\bhow much\b(?!.*\b(?:apply|use|mix|blend|add|pour|drops|hair|skin)\b)|\b(?:how many|what size|what volume)\b.*\bbottles?\b/.test(s)){
  const ids=productIds(q);const match=c.products.filter(p=>ids.includes(p.id));
  const selected=ids.length?match:c.products.filter(p=>available(p).length);
  const n=s.match(/\b(\d{1,2}|two|three|four|five|six|seven|eight|nine|ten)\s*(?:bottles|of|x)\b/);
  const words=['zero','one','two','three','four','five','six','seven','eight','nine','ten'];
  const qty=n?Number(n[1])||words.indexOf(n[1]):1;
  if(!c.live&&!c.preview)return guide('I cannot confirm current stock or prices right now. Please check the collection or contact our team before paying.','/shop');
  const lines=selected.map(p=>{const vs=available(p);return p.name+': '+(vs.length?vs.map(v=>v.label+' — '+money(v.priceJmd!)+(qty>1&&qty<=20?' each; '+qty+' bottles '+money(qty*v.priceJmd!)+' before delivery':'')).join('; '):'Not currently available at a confirmed price');});
  return guide((lines.join('\n')||'No products are currently available at a confirmed price.')+(c.preview?' Preview catalogue only; no real orders are accepted.':c.paused?' Ordering is currently paused.':'')+' Delivery charges, if applicable, are separate.','/shop');
 }
 if(/checkout|invoice|bank|transfer|pay|place.*order|how.*order/.test(s))return guide('Add an available product to your bag, select delivery and enter your details. Generate your invoice, transfer the amount using only the account shown on your invoice, upload proof, confirm the transaction ID, preview and submit. Cardone’s verifies the funds before dispatch.'+(c.paused?' Ordering is currently paused.':''),'/checkout');
 return null;
}
export function fallback(q:string,c:CareContext,history:readonly CareMessage[]=[]):CareReply{
 const query=contextualQuestion(q,history);
 // Privacy, emergencies and medical queries always take precedence.
 if(privateOrRisky(q)&&(!/\b(?:track|tracking|order status|returns?|refund)\b/i.test(q)||/swallow|ingest|drink|severe|difficulty breathing|swelling|allerg|rash|burning|pregnan|baby|infant|child|toddler|eczema|acne|alopecia|hair loss|bald|hair growth/i.test(q))){const direct=safeReply(q,c);if(direct)return direct;}
 if(sensitive(q))return safeReply(q,c)!;
 const s=query.toLowerCase();
 // Novel practical questions are not product-description or price requests. In guide mode, admit the limitation.
 if(/\b(?:stain|spill|spilled|airplane|aeroplane|airport|flight|luggage|travel|refrigerat\w*|freez\w*|shelf life|expir\w*|rancid|smell|odour|odor|gift|birthday|temperature|storage|store it|changed colou?r)\b/i.test(query)&&!/\b(?:solid|harden|melt)\b/i.test(query))return guide('That is a practical product-care question. I do not have verified guidance for that specific situation in the offline guide. Please contact Cardone’s for product-specific advice.','/contact');
 const packaging=safeReply(query,c);if(/\b(?:bottles?|containers?|packaging|glass jars?)\b/i.test(query)&&/\b(?:empty|finished|finish|used up|run out|ran out|reuse|recycle|recycling|repurpose|dispose|disposal|throw away|refill|return|clean|wash|done)\b/i.test(query)&&packaging)return packaging;
 // Product-specific topics take priority over ambiguous words such as "bottle" or "how much".
 const specific=/\b(?:mix|blend|combine|ratio|ingredients?|pure|purity|organic|cold.pressed|benefits?|solid|harden|melt|how often|how long|how many drops|how to use|apply|application|research|evidence|routine|daily|weekly|tracking|track|returns?|privacy|credit card|debit card)\b/i.test(query);
 if(specific){const knowledge=knowledgeAnswer(query,c.products);if(knowledge)return guide(knowledge.answer,knowledge.path);}
 const direct=safeReply(query,c);if(direct)return direct;
 const knowledge=knowledgeAnswer(query,c.products);if(knowledge)return guide(knowledge.answer,knowledge.path);
 if(/^(?:hello|hi|hey|good morning|good evening|good afternoon|wah gwaan|wagwan|wah gwan)[!. ]*$/i.test(s.trim()))return guide('Welcome to Cardone’s! I’m Cara. Ask me about our oils, care routines, blends, prices, delivery or ordering.','/shop');
 if(/^(?:thanks|thank you|ok|okay|great|perfect)[!. ]*$/i.test(s.trim()))return guide('You’re welcome! Let me know if you have another question.','/help');
 return guide('I don’t have a reliable answer to that specific question in our published information. Could you tell me which product or aspect of your order you mean? If it is something outside our guide, our team can help.','/contact');
}
export function publicFacts(c:CareContext,q=''){
 return JSON.stringify({knowledge:relevantFacts(q,c.products),store:'Cardone’s Products, packaged in St. Elizabeth, Jamaica. Made with you in mind.',live:c.live,paused:c.paused,products:c.products.slice(0,12).map(p=>({name:p.name.slice(0,100),category:p.category,available:available(p).length>0,benefits:p.id==='castor'?['conditions dry hair','adds shine','softens dry skin']:[],variants:available(p).map(v=>({size:v.label.slice(0,60),priceJmd:v.priceJmd}))})),routine:'For dry lengths use water-based leave-in on damp hair, then a few drops of oil. Patch test first. External cosmetic use only. No medical or hair growth claims. Refer children, pregnancy, adverse reactions, complaints and order-specific enquiries to human team.',delivery:'Cardone’s arranges courier delivery across Jamaica including Kingston, subject to coverage and enabled areas; customers do not arrange their own courier. Free designated location drop-off only in Hopewell, Sandy Bay, Lucea, Negril, not free home delivery. Knutsford depot collection; Tara office pickup or address delivery; courier fees paid separately. Zip Mail prepaid J,checkout:'Bag, delivery and contact details, invoice, bank transfer outside website, upload proof, confirm reference, preview, submit, independent bank verification. Never provide bank details.'});
}
+rates.post_to_post+' post-to-post or J,checkout:'Bag, delivery and contact details, invoice, bank transfer outside website, upload proof, confirm reference, preview, submit, independent bank verification. Never provide bank details.'});
}
+rates.post_to_door+' post-to-door up to 10 lb including packaging. Cardone’s contacts customers about excess weight or insufficient postage. Dispatch Wednesday/Saturday after cleared payment verification. Delivery enabled: '+(c.delivery!==false)+'.',checkout:'Bag, delivery and contact details, invoice, bank transfer outside website, upload proof, confirm reference, preview, submit, independent bank verification. Never provide bank details.'});
}
