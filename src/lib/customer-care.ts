import {businessContact,businessContactText} from './business-contact';
import {knowledgeAnswer,relevantFacts,contextualQuestion,productIds,catalogueInformation} from './care-knowledge';
import type {Product} from './catalog';
import {ZIP_MAIL_BASE_RATES_JMD as rates} from './zip-mail';
import {deliveryIntent,deliveryPlace,deliveryChoiceQuestion,directDeliveryIntent} from './cara-intent';
export type CareMessage={role:'user'|'assistant';content:string};
export type CareContext={products:Product[];live:boolean;paused:boolean;delivery?:boolean;preview?:boolean};
export type CareReply={answer:string;mode:'guide'|'ai';path?:string};
const money=(n:number)=>'J$'+n.toLocaleString('en-JM');
export function sensitive(s:string){return /\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b|(?:\d[\s()+.-]*){7,}|\bCAR-[A-F0-9]{10}\b|\b(?:password|passcode|otp|account number|transaction id|receipt number|my address|i live at|my name is)\b/i.test(s);}
// Hair breakage/damage is not itself an order complaint. A damaged or missing item is.
const orderProblem=(s:string)=>/\b(?:refund|complaint|wrong order)\b/i.test(s)||(/\b(?:damag\w*|broken|missing|leak\w*|crack\w*)\b/i.test(s)&&(/\b(?:order|parcel|package|delivery|shipment|bottle|container|received|arrived|item|cap|seal)\b/i.test(s)||!/\b(?:hair|ends|strands|skin|scalp|nails)\b/i.test(s)&&/\b(?:my oil|my product|my purchase|the product)\b/i.test(s)));
export function privateOrRisky(s:string){return sensitive(s)||orderProblem(s)||/\b(?:wrong order|where is my order|track my order|order status|payment verified|verify my payment|allerg\w*|rash|swelling|burning|pregnan\w*|baby|infant|child|children|toddler|eczema|acne|alopecia|hair loss|bald\w*|hair growth|ingest\w*|swallow\w*|drink\w*)\b/i.test(s);}
const guide=(answer:string,path?:string):CareReply=>({answer,mode:'guide',path});
const available=(p:Product)=>p.variants.filter(v=>v.available&&v.stockCount!==0&&v.priceJmd!==null);
// A greeting is conversational, not a request for a product consultation.
export function socialReply(q:string):CareReply|null{
 const s=q.trim().toLowerCase().replace(/[’']/g,"'").replace(/[!?.]+$/g,'').trim();
 if(/^(?:(?:hi|hello|hey)[, ]+)?(?:can|could|would|will) you (?:please )?(?:help|assist) me(?: (?:with )?(?:something|somthing|some thing|a question|an enquiry|an inquiry))?$/.test(s)||/^(?:i (?:need|want) (?:some )?help|i have a question|may i ask (?:you )?(?:a question|something))$/.test(s))return guide('Of course! What can I help you with?');
 if(/^(?:(?:hi|hello|hey|good (?:morning|afternoon|evening))[, ]+)?(?:how are you(?: doing)?|how's it going|how are things|how do you do|how are u|how r u)(?: today)?$/.test(s))return guide('I’m doing well, thank you for asking! How can I help you today?');
 if(/^(?:hi|hello|hey|good morning|good afternoon|good evening|wah gwaan|wagwan|wah gwan)$/.test(s))return guide('Hello! Welcome to Cardone’s. How can I help you today?');
 if(/^(?:thanks|thank you|thank you so much|many thanks|ok|okay|great|perfect)$/.test(s))return guide('You’re welcome! Let me know if there’s anything else I can help with.');
 return null;
}
// Recognise conversational corrections and buying goals before product nouns.
// A mention of a product in a correction is not a selection.
export const overseasQuestion='Are you looking for Cardone’s to arrange international shipping, or will you purchase in Jamaica and take or send the oils overseas yourself?';
const overseas=/\b(?:overseas|abroad|international(?:ly)?|outside (?:of )?jamaica|foreign|usa|u\.s\.a\.?|united states|united kingdom|uk|canada|england|america|europe)\b/i;
const acquire=/\b(?:buy|purchase|order|send|deliver\w*|ship\w*|get|take|bring|carry|gift|receive|oil|oils|package|bottle)\b/i;
const correction=/^(?:did i (?:ever )?(?:tell|say|ask|mention)(?: you)?\b|i (?:did not|didn.t|never) (?:say|said|ask(?:ed)?|tell|told|want(?:ed)?|choose|chose|select(?:ed)?|mention(?:ed)?)\b|that(?:'s|’s| is) not what i (?:asked|said|meant)\b|you (?:misunderstood|assumed)\b|why (?:did|are) you (?:assume|assuming|recommend|recommending)\b|no[, ]+that(?:'s|’s| is) not what i\b)/i;
export function conversationRepair(q:string,c:CareContext,history:readonly CareMessage[]=[]):CareReply|null{
 const prev=history.filter(m=>m.role==='user').at(-1)?.content||'';
 if(correction.test(q.trim())){
  const international=overseas.test(prev)&&acquire.test(prev);
  return guide('Sorry, I shouldn’t assume what you want. '+(international?overseasQuestion:'Let’s start with what you need. Which oil or outcome did you have in mind?'));
 }
 const recent=history.at(-1)?.role==='assistant'?history.at(-1)!.content:'';
 if(recent.includes(overseasQuestion)){
  if(/\b(?:ship|deliver|send|arrange)\b/i.test(q)&&!/\b(?:myself|on my own|i will|i can|take it|take them)\b/i.test(q))return guide('Our published delivery options cover Jamaica. International shipping is not currently confirmed; contact our team before making arrangements. Which country would the oils need to reach?','/contact');
  if(/\b(?:myself|on my own|i will|i can|take it|take them|carry|collect|pick up)\b/i.test(q))return guide('Understood. You can plan to collect or arrange local delivery in Jamaica, subject to availability'+(c.paused?', although ordering is currently paused':'')+'. Which oil would you like, or would you prefer help choosing one?','/shop');
  if(overseas.test(q))return guide('Our published delivery options cover Jamaica. I cannot confirm international shipping to that destination. Please contact Cardone’s before paying or arranging delivery.','/contact');
 }
 if(overseas.test(q)&&acquire.test(q)&&!/\b(?:hair (?:growth|care)|skin care|apply|ingredients|benefits)\b/i.test(q)){
  if(/\b(?:ship|deliver\w*)\b/i.test(q)&&!/\b(?:myself|on my own)\b/i.test(q))return guide('Our published delivery options cover Jamaica. International shipping is not currently confirmed; please contact Cardone’s to discuss your destination before paying.','/contact');
  return guide(overseasQuestion);
 }
 // Do not turn an unspecified purchase request into a castor-oil price quote.
 if(/\b(?:buy|purchase|order)\b/i.test(q)&&!productIds(q).length&&/\b(?:oil|oils|products?|bottles?)\b/i.test(q)&&!/\b(?:price|prices|stock|available|availability|how much|cost|checkout|payment|invoice|track|delivery|shipping|compare|how (?:do|can) i (?:buy|order|purchase))\b/i.test(q))return guide('Certainly. Do you already know which oil you want, or would you like help choosing one?');
 return null;
}

export function deliveryReply(q:string,c:CareContext,history:readonly CareMessage[]=[]):CareReply|null{
 if(!deliveryIntent(q,history))return null;
 const previous=history.slice(-3).reverse().find(m=>m.role==='user'&&directDeliveryIntent(m.content));
 const place=deliveryPlace(q)||deliveryPlace(previous?.content||'');
 const local=place.toLowerCase();
 const free=/^(?:hopewell|sandy bay|lucea|negril)$/i.test(local);
 const named=place&&local!=='jamaica'?place.replace(/\b\w/g,m=>m.toUpperCase()):'';
 const home=/\b(?:home delivery|to (?:my|the) (?:home|door|address|house)|door(?:step)?(?: delivery)?|address delivery|home please|at home)\b/i.test(q)&&!/\b(?:not|no)\s+(?:home|door|address)\b/i.test(q);
 const collect=/\b(?:collect\w*|pick[ -]?up|depot|post office to post office)\b/i.test(q)&&!/\b(?:not|no)\s+(?:collect\w*|pick[ -]?up)\b/i.test(q);
 const status=c.delivery===false?' Delivery is currently disabled.':!c.live&&!c.preview?' I cannot verify current delivery availability.':'';
 const pause=c.paused?' Ordering is currently paused.':'';
 const dispatch='Dispatch is Wednesday or Saturday after cleared payment verification; arrival is not guaranteed.';
 const limit='Zip Mail prepaid rates cover up to 10 lb including packaging; we contact you if the parcel is heavier or prepaid postage is insufficient.';
 const freeLocations='Free drop-off at designated points: Hopewell, Sandy Bay, Lucea and Negril (not home delivery).';
 // Broad policy question: retain the complete list for customers and the AI toolbox.
 if(!named&&!home&&!collect&&!/\b(?:cheapest|best|fastest|convenient|lowest cost)\b/i.test(q))return guide('Cardone’s arranges delivery across Jamaica, subject to courier coverage and enabled delivery areas. '+freeLocations+' Knutsford Express: depot collection; Tara: office pickup or address delivery. These courier fees are paid separately to the courier. Zip Mail prepaid: '+money(rates.post_to_post)+' post office to post office or '+money(rates.post_to_door)+' post office to door. '+limit+' '+dispatch+status+pause,'/policies');
 const intro=named?'For '+named+', ':'For delivery within Jamaica, ';
 const pickup='Zip Mail post office collection is '+money(rates.post_to_post)+' prepaid; Knutsford Express and Tara office pickup are other collection options, with fees paid separately to the courier.';
 const door='Zip Mail to your door is '+money(rates.post_to_door)+' prepaid; Tara address delivery is also an option, with its fee paid separately to the courier.';
 const option=home&&!collect?door:collect&&!home?(free?'Free drop-off at the designated location is available there. ': '')+pickup: (free?'You can collect at the designated free drop-off location. ': '')+'Zip Mail is '+money(rates.post_to_post)+' for post office collection or '+money(rates.post_to_door)+' for delivery to your door. Knutsford depot collection and Tara pickup or address delivery are alternatives (courier fees paid separately).';
 return guide(intro+option+' '+(!free&&named?freeLocations+' ':'')+limit+' Subject to coverage and enabled delivery areas. '+dispatch+status+pause+(!home&&!collect&&c.delivery!==false&&!c.paused?' '+deliveryChoiceQuestion:''),'/policies');
}
export function safeReply(q:string,c:CareContext):CareReply|null{
 const s=q.toLowerCase();
 if(sensitive(q))return guide('For your privacy, please do not share personal details, bank information, receipts or order references in this chat. Contact our team privately for help.','/contact');
 if(/swallow|ingest|drink|severe|difficulty breathing|swelling/.test(s))return guide('Our oils are for external cosmetic use only. If swallowed or if you experience a serious reaction, seek urgent medical advice. Stop using the product.','/contact');
 if(/allerg|rash|burning|pregnan|baby|infant|child|toddler|eczema|acne|alopecia|hair loss|bald|hair growth/.test(s))return guide('Cardone’s oils are cosmetic products, not medical treatments. We cannot promise hair growth or advise on medical conditions, pregnancy or use on children. Please seek advice from a qualified health professional for these concerns.','/contact');
 if(/\b(?:wholesale|bulk purchase|bulk purchases|business partnership)\b/i.test(s))return guide('For wholesale and bulk purchase enquiries, email '+businessContact.sales+'. '+businessContactText,'/contact');
 if(/\b(?:phone|telephone|email|whatsapp|contact|call|speak to|human)\b/i.test(s)&&!privateOrRisky(q)&&!/\b(?:order|payment|refund|complaint|track)\b/i.test(s))return guide('For general enquiries, email '+businessContact.info+'. For customer care, email '+businessContact.care+'. '+businessContactText,'/contact');
 if(orderProblem(s)||/\b(?:track|where is my order|order status|verify my payment|payment verified|already paid|human|speak to|whatsapp|contact|phone|telephone|email|call)\b/.test(s))return guide('Our team can help with your specific enquiry privately. Payment is only confirmed after Cardone’s independently verifies cleared funds. For order and payment enquiries, email '+businessContact.orders+'. For complaints or product enquiries, email '+businessContact.care+'. '+businessContactText+' Do not post your receipt or personal details here.','/contact');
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
// Practical packaging advice must work even without AI or a live catalogue.
const packageNoun=/\b(?:bottles?|containers?|packaging|glass jars?|woozy)\b/i;
const cleanIntent=/\b(?:clean\w*|wash\w*|rinse\w*|degreas\w*|residue|leftover oil|(?:remove|extract|get (?:rid of|out)) (?:the )?(?:(?:castor|coconut|olive|jojoba|avocado|palm|rosemary|remaining|thick|sticky|old) ){0,3}oil|oil out|sticky|greas\w*|soap|detergent|vinegar|alcohol)\b/i;
const purposeQuestion='Is the bottle for personal reuse, recycling, or refilling with oil for sale?';
const purposeReply=/\b(?:personal|for myself|at home|recycl\w*|dispos\w*|for sale|resell\w*|commercial|customers?|production|rebottl\w*|retail|sell(?:ing)?|business|refill\w*)\b/i;
export function packagingCareReply(q:string,history:readonly CareMessage[]=[]):CareReply|null{
 if(privateOrRisky(q))return null;
 const lastUser=history.filter(m=>m.role==='user').slice(-2).map(m=>m.content).join(' ');
 const prior=history.at(-1)?.role==='assistant'?history.at(-1)!.content:'';
 const preceding=history.at(-1)?.role==='assistant'?history.slice(0,-1).reverse().find(m=>m.role==='user')?.content||'':history.at(-1)?.content||'';
 const priorCleaning=(cleanIntent.test(preceding)&&packageNoun.test(lastUser))||prior.includes(purposeQuestion);
 const explicit=packageNoun.test(q)&&cleanIntent.test(q)&&!/\b(?:ingredients?|composition|contains?|made of)\b/i.test(q);
 const contextual=priorCleaning&&(/^\s*(?:it[’']?s|its|it is|it has|a |the |[0-9]|five|yes|no|for |personal|recycl|commercial|refill)/i.test(q)||/\b(?:oz|ounce|once|ml|woozy|fluzzy|narrow.neck|glass|plastic)\b/i.test(q)||cleanIntent.test(q)||purposeReply.test(q));
 // A fresh sales, shipping, product-health, or returns enquiry is not a cleaning follow-up.
 if(/\b(?:price|cost|delivery|shipping|courier|stock|available|buy|refund|return programme|return policy|hair|scalp|skin)\b/i.test(q)&&!explicit)return null;
 if(!explicit&&!contextual&&!(packageNoun.test(lastUser)&&cleanIntent.test(q)&&!/\b(?:hair|scalp|skin|clothes|floor|clothing)\b/i.test(q)))return null;
 const details=contextual?lastUser+' '+q:q;
 const commercial=/\b(?:for sale|resell\w*|commercial|customers?|production|rebottl\w*|retail|sell(?:ing)?|business)\b/i.test(q)&&!/\b(?:not|never)\s+(?:for\s+)?(?:sale|commercial|selling|reselling)\b/i.test(q);
 const personal=/\b(?:personal|for myself|at home)\b/i.test(q);
 const recycling=/\b(?:recycl\w*|dispos\w*)\b/i.test(q);
 const narrow=/\b(?:woozy|fluzzy|fuzzy|narrow.neck|(?:5|five)\s*(?:fl\s*)?(?:oz|ounces?|once)|148\s*ml)\b/i.test(details);
 const glass=/\bglass\b/i.test(details)&&!/\bplastic\b/i.test(q);
 const intro=narrow?'For a small, narrow-necked bottle, shaking the cleaning solution is more practical than trying to fit a sponge inside. ':'';
 if(commercial)return guide('For refilling bottles for sale, I recommend new, suitable cosmetic packaging. Household washing alone does not establish that a used bottle is safe for commercial refilling. If you intend to reuse containers, establish a documented, validated cleaning and hygiene procedure that checks for residues and contamination, completely dries the container and addresses caps and liners. Do not refill until the process is verified. Contact the appropriate local regulator for applicable requirements.','/contact');
 if(recycling)return guide('Drain the remaining oil into a suitable waste container rather than down the sink. Wash the bottle using warm water and a little grease-cutting dishwashing liquid, shake, and rinse thoroughly. Follow your local recycler’s rules for glass, caps and acceptable residue; requirements vary.');
 const basic=intro+'Drain out as much oil as possible into a suitable waste container. Add warm (not boiling) water and a little grease-cutting dishwashing liquid, close the bottle securely and shake. Let it soak, then rinse thoroughly. Repeat if an oily film remains and let it air-dry completely on a clean rack. '+(glass?'Avoid sudden temperature changes in glass. ':'')+'Vinegar is not a reliable oil degreaser; rubbing alcohol is flammable and is not a substitute for verified cleaning. ';
 return guide(basic+(personal?'For personal reuse, keep the bottle for suitable non-food purposes only. Do not use it for food or drinking water.':purposeQuestion));
}

// A short, bounded consultation works without the language model or an AI quota.
// Questions are recognizable in the preceding assistant message; unrelated new topics reset the flow.
const consultationQuestions={
 goal:'Are you looking for hair care, skin care, or something else?',
 hair:'What kind of hair concern are you dealing with — dryness, breakage or split ends, frizz, or damage from heat, colouring or relaxing?',
 texture:'Is your hair fine or easily weighed down, or does it tolerate richer oils?',
 skin:'Are you looking to soften dry skin, or would you prefer a lighter, less oily finish?',
 product:'Which oil are you asking about?',
};
const hairConcern=/\b(?:dry(?:ness)?|brittle|rough|frizz\w*|break(?:age|ing|s)?|broken|split ends?|damag\w*|heat|flat iron|straighten\w*|bleach\w*|colou?r\w*|relax\w*|chemical\w*|overprocess\w*|fine|thick|coarse|weighed down|lightweight|light finish)\b/i;
const newTopic=/\b(?:deliver\w*|ship\w*|courier|price|cost|how much is|how much for|stock|available|availability|buy|purchase|sell|checkout|invoice|order|payment|pay|refund|return|contact|phone|email|whatsapp|tracking|track|history|slogan|ingredients?|pure|blend|mix|recipe|research|evidence|business|where are you)\b/i;
function saleStatus(c:CareContext,id:string){
 const product=c.products.find(p=>p.id===id);
 if(!c.live&&!c.preview)return 'I cannot verify current availability right now.';
 if(!product||!available(product).length)return 'This oil is not currently available to purchase from Cardone’s.';
 return c.preview?'This oil appears in the preview catalogue only.':c.paused?'This oil is listed, but ordering is currently paused.':'This oil is currently listed for purchase at Cardone’s.';
}
function hairRecommendation(q:string,c:CareContext):CareReply{
 const light=/\b(?:fine|thin strands?|weighed down|lightweight|light(?:er)?(?: finish| oil)?|not heavy|not greasy)\b/i.test(q)&&!/\b(?:not fine|not thin|not lightweight)\b/i.test(q);
 const damaged=/\b(?:break\w*|broken|split ends?|heat|flat iron|straighten\w*|bleach\w*|colou?r\w*|relax\w*|chemical\w*|overprocess\w*|damag\w*)\b/i.test(q);
 const intro=damaged?'For damaged or breaking strands, focus first on conditioner, gentle detangling and reducing heat and chemical processing. Oil can improve softness and shine, but it cannot rebuild damaged strands. ':'Try a water-based leave-in conditioner on damp hair; oil alone does not hydrate hair. ';
 if(light)return guide(intro+'Jojoba oil offers a lighter conditioning finish. '+saleStatus(c,'jojoba')+' Castor oil is richer and may weigh fine hair down; if you choose it, use very little on the ends. Patch test first.','/faq');
 return guide(intro+'Cardone’s Castor Oil is a rich option for conditioning dry lengths and ends. '+saleStatus(c,'castor')+' Start with a few drops on damp, conditioned lengths and ends, and adjust to avoid buildup. Patch test first.','/faq');
}
export function consultationReply(q:string,c:CareContext,history:readonly CareMessage[]=[]):CareReply|null{
 if(privateOrRisky(q))return null;
 const previous=history.at(-1);
 const prior=previous?.role==='assistant'?previous.content:'';
 const earlier=history.slice(-5).filter(m=>m.role==='user').map(m=>m.content).join(' ');
 const continuation=!newTopic.test(q)&&!/\b(?:thank you|thanks|never mind|forget it|different question)\b/i.test(q);
 const recommendation=!/^\s*(?:how|when|where|why)\b/i.test(q)&&/\b(?:which|what (?:kind of )?(?:oil|product)|what should i use|best|recommend\w*|suggest\w*|suitable|choose|help me choose|right oil|should i use|good for)\b/i.test(q);
 const hair=/\b(?:hair|strands|ends|frizz|breakage|split ends)\b/i;
 const skin=/\b(?:skin|body|face|cuticles|elbows)\b/i;
 if(/\b(?:best[ -]?sell\w*|top[ -]?sell\w*|most popular|most purchased|sells? the most)\b/i.test(q))return guide('I don’t have verified sales rankings, so I can’t name a best seller. If you are choosing an oil, I can help match one to your needs. '+consultationQuestions.goal);
 if(continuation&&prior.includes(consultationQuestions.texture)&&/\b(?:fine|thin|thick|coarse|medium|heavy|rich|light|weigh\w*|greasy|normal|not sure|unsure|don.t know|both|yes|no)\b/i.test(q))return hairRecommendation(earlier+' '+q,c);
 if(continuation&&(prior.includes(consultationQuestions.hair)||prior.includes(consultationQuestions.goal))&&hairConcern.test(q)&&!skin.test(q)&&!/\b(?:what|which|how|why)\b/i.test(q)){
  if(/\b(?:fine|coarse|thick|weighed down|lightweight)\b/i.test(q))return hairRecommendation(earlier+' '+q,c);
  return guide(consultationQuestions.texture);
 }
 if(continuation&&prior.includes(consultationQuestions.hair)&&/\b(?:not sure|unsure|don.t know|all of|both|everything)\b/i.test(q))return guide('No problem. For general hair care, start with a gentle conditioner and reduce heat and rough handling; oils can improve the feel, not repair damaged strands. '+consultationQuestions.texture);
 if(continuation&&prior.includes(consultationQuestions.goal)&&hair.test(q)&&!skin.test(q))return guide(consultationQuestions.hair);
 if(continuation&&prior.includes(consultationQuestions.goal)&&skin.test(q)&&!hair.test(q))return guide(consultationQuestions.skin);
 if(continuation&&prior.includes(consultationQuestions.skin)&&/\b(?:dry|rough|soft|light|greas\w*|oily|rich|normal|not sure|unsure)\b/i.test(q)){
  const light=/\b(?:light|lighter|greas\w*|oily)\b/i.test(q);
  return guide((light?'Jojoba oil offers a lighter cosmetic finish. '+saleStatus(c,'jojoba'):'For dry intact skin, Castor Oil is a rich option to soften the feel of dry areas. '+saleStatus(c,'castor'))+' Apply a small amount to intact skin and patch test first. Stop if irritation occurs.','/faq');
 }
 if(continuation&&prior.includes(consultationQuestions.product)&&productIds(q).length===1&&!recommendation){
  const previousQuestion=history.slice(0,-1).reverse().find(m=>m.role==='user')?.content||'';
  if(!privateOrRisky(previousQuestion)&&/\b(?:use|apply|how often|how long|drops)\b/i.test(previousQuestion)){
   const answer=knowledgeAnswer(previousQuestion+' '+q,c.products);
   if(answer)return guide(answer.answer,answer.path);
  }
 }
 if(newTopic.test(q))return null;
 if(/\b(?:damaged|broken|missing)\b/i.test(q)&&!hair.test(q)&&!skin.test(q)&&!productIds(q).length)return guide('Could you clarify what is damaged or missing — your hair, a product you received, or something else?');
 if(recommendation&&hair.test(q)&&!skin.test(q)&&!productIds(q).length){
  if(!hairConcern.test(q)||/\b(?:damaged hair|hair damage)\b/i.test(q)&&!/\b(?:break\w*|split ends?|heat|bleach\w*|colou?r\w*|relax\w*|chemical\w*|dry\w*|frizz\w*)\b/i.test(q))return guide(consultationQuestions.hair);
  if(/\b(?:fine|coarse|thick|weighed down|lightweight)\b/i.test(q))return hairRecommendation(q,c);
  return guide(consultationQuestions.texture);
 }
 if(recommendation&&skin.test(q)&&!hair.test(q)&&!productIds(q).length)return guide(consultationQuestions.skin);
 if(recommendation&&/\boils?\b/i.test(q)&&!productIds(q).length&&!/\b(?:compare|difference|learn|list|all|available)\b/i.test(q))return guide(consultationQuestions.goal);
 if(!productIds(contextualQuestion(q,history)).length&&/\b(?:how (?:do|should|can) i (?:use|apply|store)|how often|how long (?:do|should|can) i (?:leave|use|apply)|how many drops|can i use|can i apply|is it safe|how to store|shelf life)\b/i.test(q)&&/\b(?:oil|it|this|that|drops|shelf life)\b/i.test(q))return guide(consultationQuestions.product);
 return null;
}

// The adaptive route reserves deterministic answers for authoritative facts and
// validated safety procedures. Consultation scripts remain available offline.
export function authoritativeGuide(q:string,c:CareContext,history:readonly CareMessage[]=[]):CareReply|null{
 if(privateOrRisky(q))return fallback(q,c,history);
 const social=socialReply(q);if(social)return social;
 if(!privateOrRisky(q)){const info=catalogueInformation(q,history,c.products,c);if(info)return guide(info.answer,info.path);}
 const repair=conversationRepair(q,c,history);if(repair)return repair;
 const shipping=deliveryReply(q,c,history);if(shipping)return shipping;
 const packaging=packagingCareReply(q,history);if(packaging)return packaging;
 if(/\b(?:best[ -]?sell\w*|top[ -]?sell\w*|most popular|most purchased|sells? the most)\b/i.test(q))return consultationReply(q,c,history);
 const query=contextualQuestion(q,history);
 // Do not use an inferred recommendation as an official product claim.
 if(/\b(?:blend|mix|combine|ratio|ingredients?|purity|pure|cold.pressed|organic|dilut\w*|rosemary|essential oil|how often|how to use|benefits?)\b/i.test(q)){
  const k=knowledgeAnswer(query,c.products);if(k)return guide(k.answer,k.path);
 }
 const notBusiness=/\b(?:clean\w*|wash|stain\w*|spill\w*|remove|blend|mix|apply|drops?|hair care|skin care|recycl\w*|refill|storage|shelf life|travel|gift)\b/i;
 if(!notBusiness.test(q)&&/\b(?:price|prices|pricing|cost|stock|availability|available|discount|coupon|promotion|buy|purchase|for sale|sell|jmd|dollars|checkout|invoice|bank transfer|payment|pay|track|tracking|return policy|refund policy|privacy policy|phone|telephone|email|whatsapp|contact|human|wholesale|bulk purchase|business partnership)\b|\bhow much (?:is|are|for)\b/i.test(q))return playbookGuide(q,c,history);
 return null;
}

// Shared deterministic toolbox. These routes do not spend AI quota, and the
// generative model cannot override verified business policies or consultations.
export function playbookGuide(q:string,c:CareContext,history:readonly CareMessage[]=[]):CareReply|null{
 if(privateOrRisky(q))return fallback(q,c,history);
 const social=socialReply(q);if(social)return social;
 if(!privateOrRisky(q)){const info=catalogueInformation(q,history,c.products,c);if(info)return guide(info.answer,info.path);}
 const repair=conversationRepair(q,c,history);if(repair)return repair;
 const shipping=deliveryReply(q,c,history);if(shipping)return shipping;
 const practical=packagingCareReply(q,history);if(practical)return practical;
 const consultation=consultationReply(q,c,history);if(consultation)return consultation;
 const clarification=practicalClarification(q,history);if(clarification)return clarification;
 const query=contextualQuestion(q,history);
 const notBusiness=/\b(?:clean\w*|wash|stain\w*|spill\w*|remove|blend|mix|apply|drops?|hair care|skin care|recycl\w*|refill|storage|shelf life|travel|gift)\b/i;
 // Only explicit transactional requests bypass the model; "how much oil to
 // apply" and "what size bottle can I travel with" are not sales enquiries.
 const sales=/\b(?:price|prices|pricing|cost|stock|availability|available|discount|buy|purchase|for sale|sell|selling|sold|jmd|dollars)\b|\bhow much (?:is|are|for)\b/i;
 if(/\b(?:discount|coupon|promo code|promotion)\b/i.test(q)&&!notBusiness.test(q))return guide('I cannot confirm an active discount or promotion. Please check the current shop or contact Cardone’s for any offers.','/shop');
 if(sales.test(query)&&!notBusiness.test(q)&&!/\b(?:best[ -]?sell\w*|most popular|why|how (?:can|do) i sell)\b/i.test(q))return safeReply(query,c);
 if(/\b(?:where is my order|track(?:ing)? (?:my |an? |the )?order|order status|verify my payment|already paid|checkout|invoice|bank transfer|payment method|pay(?:ment)? options?|how (?:do|can) i (?:pay|order)|returns? policy|refund policy|privacy policy)\b/i.test(q)&&!notBusiness.test(q))return fallback(q,c,history);
 if(/\b(?:phone|telephone|email|whatsapp|contact|speak to|human|wholesale|bulk purchase|business partnership)\b/i.test(q)&&!notBusiness.test(q)){
  const official=safeReply(query,c);if(official?.path==='/contact')return official;
 }
 return null;
}

// If free AI is unavailable, ask an actionable clarification rather than
// pretending the static guide knows every possible practical situation.
export function practicalClarification(q:string,history:readonly CareMessage[]=[]):CareReply|null{
 const previous=history.at(-1)?.role==='assistant'?history.at(-1)!.content:'';
 const topics=[
  {match:/\b(?:stain\w*|spill\w*)\b/i,known:/\b(?:clothes|clothing|fabric|cotton|silk|carpet|floor|wood|tile|counter|skin|hair)\b/i,ask:'What did the oil spill onto — clothing, carpet, a hard surface, or something else?'},
  {match:/\b(?:travel|flight|airport|luggage|aeroplane|airplane)\b/i,known:/\b(?:carry.on|checked|hold|hand luggage|cabin)\b/i,ask:'Are you planning to carry the oil in your hand luggage or checked luggage?'},
  {match:/\b(?:storage|store it|refrigerat\w*|freez\w*|temperature|shelf life|expir\w*|rancid|smell|odou?r|changed colou?r)\b/i,known:/\b(?:castor|coconut|jojoba|olive|avocado|palm|rosemary)\b/i,ask:'Which oil are you asking about, and what are you trying to check — storage, shelf life, or a change in its appearance or smell?'},
  {match:/\b(?:gift|birthday)\b/i,known:/\b(?:hair|skin|budget|dry|conditioning)\b/i,ask:'Is the gift mainly for hair care or skin care, and what would you like it to help with?'}
 ];
 const topic=topics.find(t=>t.match.test(q));
 if(topic&&!topic.known.test(q)&&!previous.includes(topic.ask)&&!history.slice(-3).some(m=>m.role==='user'&&topic.known.test(m.content)&&topic.match.test(m.content)))return guide(topic.ask);
 return null;
}

export function fallback(q:string,c:CareContext,history:readonly CareMessage[]=[]):CareReply{
 const query=contextualQuestion(q,history);
 // An explicit private tracking enquiry gets the secure tracking page, not a
 // generic contact response. Never request the tracking credentials in chat.
 if(/^\s*where is my order[?.! ]*$/i.test(q))return guide('Use Track Your Order with the invoice reference and private tracking code from your confirmation. Keep both private. I cannot look up your order in this chat.','/track-order');
 // Privacy, emergencies and medical queries always take precedence.
 if(privateOrRisky(q)&&(!/\b(?:track|tracking|order status|returns?|refund)\b/i.test(q)||/swallow|ingest|drink|severe|difficulty breathing|swelling|allerg|rash|burning|pregnan|baby|infant|child|toddler|eczema|acne|alopecia|hair loss|bald|hair growth/i.test(q))){const direct=safeReply(q,c);if(direct)return direct;}
 if(sensitive(q))return safeReply(q,c)!;
 const social=socialReply(q);if(social)return social;
 if(!privateOrRisky(q)){const info=catalogueInformation(q,history,c.products,c);if(info)return guide(info.answer,info.path);}
 const repair=conversationRepair(q,c,history);if(repair)return repair;
 // New delivery intent must take precedence over the product consultation.
 if(!privateOrRisky(q)){const shipping=deliveryReply(q,c,history);if(shipping)return shipping;}
 const practical=packagingCareReply(q,history);if(practical)return practical;
 const consultation=consultationReply(q,c,history);if(consultation)return consultation;
 const s=query.toLowerCase();
 // Novel practical questions are not product-description or price requests. In guide mode, admit the limitation.
 if(/\b(?:stain|spill|spilled|airplane|aeroplane|airport|flight|luggage|travel|refrigerat\w*|freez\w*|shelf life|expir\w*|rancid|smell|odour|odor|gift|birthday|temperature|storage|store it|changed colou?r)\b/i.test(query)&&!/\b(?:solid|harden|melt)\b/i.test(query))return practicalClarification(q,history)||guide('I don’t have verified guidance for that specific situation in the offline guide. Please contact Cardone’s for product-specific advice.','/contact');
 const packaging=safeReply(query,c);if(/\b(?:bottles?|containers?|packaging|glass jars?)\b/i.test(query)&&/\b(?:empty|finished|finish|used up|run out|ran out|reuse|recycle|recycling|repurpose|dispose|disposal|throw away|refill|return|clean|wash|done)\b/i.test(query)&&packaging)return packaging;
 // Product-specific topics take priority over ambiguous words such as "bottle" or "how much".
 const specific=/\b(?:mix|blend|combine|ratio|ingredients?|pure|purity|organic|cold.pressed|benefits?|solid|harden|melt|how often|how long|how many drops|how to use|apply|application|research|evidence|routine|daily|weekly|tracking|track|returns?|privacy|credit card|debit card)\b/i.test(query);
 if(specific){const knowledge=knowledgeAnswer(query,c.products);if(knowledge)return guide(knowledge.answer,knowledge.path);}
 const direct=safeReply(query,c);if(direct)return direct;
 const knowledge=knowledgeAnswer(query,c.products);if(knowledge)return guide(knowledge.answer,knowledge.path);
 if(/^(?:hello|hi|hey|good morning|good evening|good afternoon|wah gwaan|wagwan|wah gwan)[!. ]*$/i.test(s.trim()))return guide('Welcome to Cardone’s! I’m Cara. Ask me about our oils, care routines, blends, prices, delivery or ordering.','/shop');
 if(/^(?:thanks|thank you|ok|okay|great|perfect)[!. ]*$/i.test(s.trim()))return guide('You’re welcome! Let me know if you have another question.','/help');
 if(history.at(-1)?.role==='assistant'&&history.at(-1)?.content.includes('Could you tell me a little more about what you are trying to find out or achieve?'))return guide('Thank you for clarifying. I still don’t have verified information to answer that accurately in the offline guide. Our team can help with the specific question.','/contact');
 return guide('I don’t have a reliable answer to that specific question in our published information. Could you tell me a little more about what you are trying to find out or achieve?');
}
export function publicFacts(c:CareContext,q=''){
 return JSON.stringify({knowledge:relevantFacts(q,c.products),store:'Cardone’s Products, packaged in St. Elizabeth, Jamaica. Made with you in mind.',contact:businessContact,live:c.live,paused:c.paused,products:c.products.slice(0,12).map(p=>({name:p.name.slice(0,100),category:p.category,available:available(p).length>0,benefits:p.id==='castor'?['conditions dry hair','adds shine','softens dry skin']:[],variants:available(p).map(v=>({size:v.label.slice(0,60),priceJmd:v.priceJmd}))})),routine:'For dry lengths use water-based leave-in on damp hair, then a few drops of oil. Patch test first. External cosmetic use only. No medical or hair growth claims. Refer children, pregnancy, adverse reactions, complaints and order-specific enquiries to human team.',delivery:deliveryReply('delivery options',c)?.answer,checkout:'Bag, delivery and contact details, invoice, bank transfer outside website, upload proof, confirm reference, preview, submit, independent bank verification. Never provide bank details.'});
}
