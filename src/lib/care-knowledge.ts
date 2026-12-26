import type {Product} from './catalog';
import {oilRoutines} from './oil-routines';
import {blends,blendAmounts} from './oil-blends';
export type KnowledgeAnswer={answer:string;path:string};
const aliases:Record<string,string[]>={castor:['castor','caster','casta'],coconut:['coconut','coco nut','cocunut'],olive:['olive','oliv'],jojoba:['jojoba','jojoba oil','jojoba','joba','hohoba'],avocado:['avocado','avacado','pear oil'],palm:['palm'],rosemary:['rosemary','rosemerry','rosemarry','rosemary essential']};
export function normalizeQuestion(q:string){return q.toLowerCase().normalize('NFKD').replace(/[’']/g,'').replace(/[^a-z0-9.\s-]/g,' ').replace(/\s+/g,' ').trim();}
export function productIds(q:string){const s=' '+normalizeQuestion(q).replace(/[.-]/g,' ')+' ';return Object.entries(aliases).filter(([,names])=>names.some(n=>s.includes(' '+n+' '))).map(([id])=>id);}
export function contextualQuestion(q:string,history:readonly {role:string;content:string}[]=[]){
 const s=normalizeQuestion(q);
 if(productIds(q).length>=2)return q;
 const prior=[...history].reverse().find(m=>m.role==='user'&&productIds(m.content).length===1);
 if(!prior)return q;
 const prev=productIds(prior.content)[0];
 if(/\b(?:mix|blend|combine|pair)\b/.test(s)&&productIds(q).length===1&&/\b(?:it|that|this|with)\b/.test(s)&&!productIds(q).includes(prev))return q+' '+prev+' oil';
 if(!productIds(q).length&&/^(?:and |what about |how |can |could |should |is |does |do |will |when |why |what |where )/.test(s)&&/\b(?:it|that|this|often|much|long|benefits|ingredients|use|apply|price|cost|size|available|frequency|daily|weekly|mix|blend|solid|safe|scalp|skin|hair|wash|leave|rinse|tips|research|evidence)\b/.test(s)&&! /\b(?:delivery|shipping|courier|order|business|cardones|dispatch|payment|refund|return|contact|store)\b/.test(s))return q+' '+prev+' oil';
 return q;
}
const answer=(answer:string,path:string):KnowledgeAnswer=>({answer,path});
const fmt=(n:number)=>Number(n.toFixed(2)).toString();
export function knowledgeAnswer(q:string,products:Product[]):KnowledgeAnswer|null{
 const s=normalizeQuestion(q),ids=productIds(q),selected=products.filter(p=>ids.includes(p.id));
 if(/^(?:learn about each oil|learn about (?:all|the) oils|tell me about each oil)[.! ]*$/.test(s)){
  return answer(products.length?products.map(p=>{const routine=oilRoutines.find(o=>o.slug===p.slug);return p.name+' — '+(routine?.tag||p.description)+'. '+(p.variants.some(v=>v.available&&v.stockCount!==0&&v.priceJmd!==null)?'Listed for purchase.':'Coming soon or currently unavailable.');}).join('\n\n')+'\n\nWhich oil would you like to explore? Ask me about its benefits, routine or how to use it.':'Our catalogue is temporarily unavailable. You can explore the published oil routines.','/faq');
 }
 if(/\b(?:hard water|mineral deposits?|mineral buildup|limescale)\b/.test(s))return answer('Hard water contains calcium and magnesium that can leave mineral deposits on hair. Oils can condition hair but Cardone’s oils have not been shown to prevent or remove these deposits. Consider a shampoo formulated for hard-water mineral removal, following its directions, then condition and use a small amount of oil if desired.','/faq');
 if(/\b(?:itchy|itching)\b/.test(s)&&/\bscalp\b/.test(s))return answer('An itchy scalp can have several causes. Oils are not medical treatments. Avoid applying a new oil to an irritated scalp and seek qualified professional advice if itching persists or worsens.','/contact');
 if(/\b(?:breaking off|breakage|hair a bruk)\b/.test(s))return answer('For ordinary hair breakage, gentle detangling, conditioner, less heat and avoiding tight hairstyles may help reduce mechanical damage. Oils may improve the conditioned feel of hair but cannot repair broken strands. Seek qualified advice if breakage is sudden or severe.','/faq');
 const r=oilRoutines.find(o=>selected.some(p=>p.slug===o.slug));
 const p=selected[0],routinePath=r?'/faq#'+r.slug:'/faq';
 if(/\b(?:history|founded|established|started|start|begin|began|origin|story|founder|slogan|tagline|motto)\b/.test(s)&&(/cardone|business|brand|company|store|your|you|slogan|tagline|motto/.test(s)))return answer('Cardone’s Products began in Jamaica in 2021, sharing oils through personal recommendations and word of mouth. Our vision is high-quality oils for everyday hair and skin care. Our slogan is “Made with you in mind.”','/about');
 if(/\b(?:where|located|based|address|jamaican|made|packaged)\b/.test(s)&&/cardone|business|brand|company|store|you|packaged/.test(s)&&!/delivery|ship|order/.test(s))return answer('Cardone’s is a Jamaican brand. Our products are packaged in St. Elizabeth, Jamaica. Contact our team for specific supplier-origin or collection-location information.','/about');
 if(/\b(?:credit|debit|visa|mastercard|card|cash)\b/.test(s)&&/pay|accept|payment|card/.test(s))return answer('No online card payments are processed by the website. The current checkout is by bank transfer; use only the account details on your invoice. Never share full card or banking details in chat.','/help');
 if(/\b(?:track|tracking|status|where)\b/.test(s)&&/order|parcel|package|tracking/.test(s))return answer('Use Track Your Order and enter your invoice reference and private tracking code from your confirmation. Keep the code private. If you do not have it, contact our team. I cannot look up your private order in this chat.','/track-order');
 if(/\b(?:return|returns|exchange|refund|policy)\b/.test(s)&&!/oil|skin|hair/.test(s))return answer('Contact Cardone’s before returning any product, including opened or damaged items. Applicable Jamaican consumer protections continue to apply. Our current returns information is on the policies page.','/policies#returns');
 if(/\b(?:privacy|personal data|remember my details|saved details|forget my|data protection)\b/.test(s))return answer('Saved checkout contact details are optional and stored only in your browser. You can use Forget my saved details in checkout. Payment proof, transaction IDs, delivery addresses and consent are not saved by this feature. Avoid sharing private information in this chat.','/policies#privacy');
 if(/\b(?:research|references|evidence|scientific|studies|study|clinical|proven)\b/.test(s)){
  if(r)return answer(r.note+' The research relates to ingredients and general care, not clinical testing of Cardone’s products. See the supporting references.','/faq#research');
  return answer('Our oil routines draw on published dermatology guidance and ingredient research. Our suggested blends have not been clinically validated as Cardone’s formulations. The full supporting references are listed on the routines page.','/faq#research');
 }
 const named=blends.filter(b=>s.includes(normalizeQuestion(b.name).replace(/^the /,''))||s.includes(b.id.replace(/-/g,' ')));
 const pair=blends.filter(b=>ids.length>=2&&b.slugs.every(slug=>selected.some(p=>p.slug===slug)));
 if(/wash.day duo/.test(s))return answer('The Wash-Day Duo uses coconut oil before shampooing, followed by cleansing and conditioning, water-based leave-in on damp hair, and a few drops of castor oil on lengths and ends. Use at different stages rather than mixing.','/faq#blending');
 if((ids.includes('rosemary')&&/blend|mix|dilut|ratio|apply|scalp|drops|how to use/.test(s))||/botanical scalp|rosemary scalp blend/.test(s)){
  const carrier=ids.includes('coconut')?'extra virgin coconut oil':'golden jojoba oil';
  const volume=s.match(/\b(5|10|15|30)\s*ml\b/);
  const n=volume?Number(volume[1]):10;
  return answer('For adults using verified 100% pure rosemary essential oil, our Blend Studio suggests a fresh 1% dilution: '+fmt(n/100)+' mL essential oil plus '+fmt(n*0.99)+' mL '+carrier+' for '+n+' mL total. Measure with a needleless syringe, never count drops or apply undiluted. Massage gently onto intact scalp, leave for 15–30 minutes initially, then shampoo and condition. Patch test first. Cardone’s rosemary product is coming soon; its formulation must be verified before use.','/faq#rosemary-blend');
 }
 if(named.length||pair.length&&/mix|blend|combine|ratio|parts|together|recipe|how much|how many/.test(s)){
  const b=(named.length?named:pair)[0];const vol=s.match(/\b(\d+(?:\.\d+)?)\s*ml\b/);const n=vol?Number(vol[1]):0;const amounts=n>=1&&n<=10?blendAmounts(n,b.parts):null;
  return answer(b.name+': '+b.parts[0]+' part '+b.a+' to '+b.parts[1]+' '+(b.parts[1]===1?'part':'parts')+' '+b.b+'. '+(amounts?'For '+fmt(n)+' mL total: '+fmt(amounts[0])+' mL '+b.a+' and '+fmt(amounts[1])+' mL '+b.b+'. ':'')+'When: '+b.when+'. '+b.use+' Prepare fresh, patch test first; the blend is not clinically validated.','/faq#blend-studio');
 }
 if(/\b(?:blend|mix|combine|ratio|recipe|pair)\b/.test(s)){
  if(ids.length>1)return answer('I do not have a published Cardone’s recipe for that combination. Use the Blend Studio for verified published ratios and avoid improvising with essential oils.','/faq#blend-studio');
  const options=blends.filter(b=>!p||b.slugs.includes(p.slug));
  return answer(options.map(b=>b.name+': '+b.parts[0]+':'+b.parts[1]+' '+b.a+' / '+b.b).join('\n')||'Please choose two oils so I can check our published recipes.','/faq#blend-studio');
 }
 if(p&&r){
  if(/\b(?:ingredients?|pure|purity|organic|cold.pressed|hexane|refined|unrefined|extracted|source|supplier|certified|composition|inci)\b/.test(s)){
   return answer(p.id==='rosemary'?'The formulation of Cardone’s rosemary oil must be confirmed before sale. Pure essential oil is not ready-to-use undiluted scalp oil.':'Our catalogue identifies this product as '+p.name+'. I cannot confirm its exact ingredient declaration, extraction method, organic certification or purity specification from the published information. Please contact Cardone’s for the verified supplier documentation.','/products/'+p.slug);
  }
  if(/solid|harden|frozen|freeze|melt|clump|thick|sticky|heavy|greasy|buildup|stain|colour|color|tip|refresh/.test(s))return answer(r.extra,routinePath);
  if(/\b(?:daily|every day|everyday|often|frequency|weekly|how many times|when|night|overnight)\b/.test(s))return answer(p.name+' — '+r.when+'. '+(p.id==='rosemary'?'Use only a correctly diluted verified essential oil; do not leave undiluted oil on the scalp.':'Adjust to your hair or skin; use sparingly and stop if irritation occurs.'),routinePath);
  if(/\b(?:how long|minutes|hours|leave|rinse|wash out|wash off)\b/.test(s)){
   const steps=r.steps.filter(([a,b])=>/sit|cleanse|wash|finish|massage/i.test(a)||/minutes|shampoo|rinse/i.test(b));
   return answer(p.name+': '+(steps.length?steps.map(([a,b])=>a+': '+b).join(' '):r.when)+'. Follow verified label instructions.',routinePath);
  }
  if(/\b(?:benefit|benefits|good for|help|effect|purpose|does|what is|what are|why use|useful|advantages)\b/.test(s)&&!/how|apply|routine/.test(s))return answer(p.name+' is intended for cosmetic care: '+p.benefits.join('; ')+'. '+r.note,'/products/'+p.slug);
  if(/\b(?:skin|face|body|cuticle|nails|elbow|knees)\b/.test(s)){
   if(p.id==='olive')return answer('Our routines recommend olive oil for occasional hair conditioning. Avoid regular application of pure olive oil to skin, particularly eczema-prone skin.',routinePath);
   if(p.id==='rosemary')return answer('Do not apply undiluted rosemary essential oil to skin. Our published rosemary routine is a diluted adult scalp routine, not a facial or body treatment.',routinePath);
   return answer(p.name+' — '+p.howToUse+' '+p.caution,routinePath);
  }
  if(/\b(?:use|using|apply|application|routine|directions|steps|wash|care|hair|scalp|how|amount|drops|condition|moistur)\b/.test(s)){
   return answer(r.title+' — '+r.when+'.\n'+r.steps.map(([a,b],i)=>(i+1)+'. '+a+': '+b).join('\n')+'\n'+p.caution,routinePath);
  }
  return answer(p.description+' Benefits: '+p.benefits.join('; ')+'. '+(p.variants.some(v=>v.available)?'See the product page for current options.':'This oil is coming soon.'),'/products/'+p.slug);
 }
 if(/\b(?:which|best|recommend|suggest|suitable|choose)\b/.test(s)&&/oil|hair|skin|dry|frizz/.test(s)){
  const choice=/skin|body|face|frizz|fine|light/.test(s)?'jojoba':/wash|protein|pre.wash/.test(s)?'coconut':'castor';
  const product=products.find(p=>p.id===choice);const rt=oilRoutines.find(o=>o.slug===product?.slug);
  if(product&&rt)return answer(product.name+' — '+rt.intro+' '+(product.variants.some(v=>v.available)?'See our product page for available options.':'This oil is coming soon; castor oil is our current catalogue’s signature option.')+' What is your main goal: conditioning, a lighter finish or pre-wash care?','/faq#'+rt.slug);
 }
 if(/\b(?:dry hair|moisture|moisturize|moisturise|dry ends|seal moisture)\b/.test(s))return answer('Oil alone does not supply water to dry hair. Use a water-based leave-in conditioner on damp hair, then finish with a small amount of oil. Our castor routine is a rich option for dry lengths; jojoba offers a lighter finish.','/faq');
 if(/\b(?:patch test|sensitivity test)\b/.test(s))return answer('For a new ready-to-use cosmetic, test a small area of intact skin twice daily for seven to ten days before regular use. Stop if irritation develops. Avoid eyes, broken skin and known allergens.','/faq#research');
 if(/\b(?:wash day|night care|between washes|bonnet|braids|twists)\b/.test(s))return answer('On wash day, cleanse, condition and finish lightly with oil if desired. Between washes, refresh dry ends with leave-in conditioner and add oil only if needed. At night, use a loose style and satin bonnet or pillowcase to reduce friction.','/faq');
 return null;
}
export function relevantFacts(q:string,products:Product[]){
 const ids=productIds(q);const selected=ids.length?products.filter(p=>ids.includes(p.id)):products;
 return {answer:knowledgeAnswer(q,products),products:selected.map(p=>({name:p.name,description:p.description,benefits:p.benefits,howToUse:p.howToUse,caution:p.caution})),routines:oilRoutines.filter(r=>selected.some(p=>p.slug===r.slug)).map(r=>({name:r.name,when:r.when,steps:r.steps,tip:r.extra,evidence:r.note})).slice(0,ids.length?3:2)};
}


// A request to learn about an oil is independent of whether it can be bought.
// Keep this intent shared by guide routing and the shopping UI.
type CatalogueTurn={role:string;content:string};
export function catalogueInformationIntent(q:string){
 const s=normalizeQuestion(q);
 if(/\b(?:delivery|shipping|courier|refund|payment|order status|price|prices|pricing|cost|costs|discount|ingredients?|composition|purity|blend|mix|dilut\w*|research|evidence|clean\w*|wash out|stain\w*|spill\w*|storage|shelf life|tracking|wholesale|overseas|international|abroad)\b/.test(s))return false;
 return /\b(?:tell me (?:more )?(?:about|bout|abou)|(?:more |further |some )?(?:details|information|info|facts) (?:on|about|of)|(?:learn|know|read) (?:more )?(?:about|bout)|describe|explain|compare|differences? between|what (?:are|is) (?:the |their |its )?(?:benefits|advantages|differences)|what (?:other |different )?oils (?:do you (?:have|offer)|are there)|(?:list|show) (?:me )?(?:all|each|the other|your) oils|(?:tell me|explain|elaborate) more|more (?:details|info|information)|what (?:are|is) (?:they|it) used for)\b/.test(s);
}
const pluralReference=/\b(?:them|those|these|they|their|other oils|the oils|each oil|all oils|your oils)\b/;
const otherReference=/\b(?:other|alternatives?|rest|remaining)\b/;
const catalogueSubject=/\b(?:oils?|products?|them|those|these|they|their|it|one|ones|alternatives?)\b/;
// Resolve groups using both roles, but prefer what the customer requested over
// an erroneous subsequent assistant recommendation. Never learn stock from chat.
export function catalogueInformationProducts(q:string,history:readonly CatalogueTurn[],products:Product[]):Product[]{
 const s=normalizeQuestion(q),explicit=productIds(q);
 if(explicit.length)return products.filter(p=>explicit.includes(p.id));
 const recent=history.slice(-8);
 const latest=recent.at(-1);
 const previousRequest=[...recent].reverse().find(m=>m.role==='user');
 const skin= /\bskin care\b/.test(s)||recent.filter(m=>m.role==='user').slice(-3).some(m=>/\bskin care\b/.test(normalizeQuestion(m.content)));
 const candidates=skin?products.filter(p=>p.category.includes('Skin')):products;
 if(otherReference.test(s)){
  const previouslyNamed=[...recent].reverse().find(m=>m.role==='user'&&productIds(m.content).length===1);
  const assistantNames=latest?.role==='assistant'?productIds(latest.content):[];
  const named=previouslyNamed?productIds(previouslyNamed.content):assistantNames;
  const listed=named.filter(id=>products.some(p=>p.id===id&&p.variants.some(v=>v.available&&v.stockCount!==0&&v.priceJmd!==null)));
  const excluded=named.length===1?named:listed;
  return candidates.filter(p=>!excluded.includes(p.id));
 }
 if(/\b(?:all|each|every)\s+(?:the\s+)?oils?\b/.test(s))return candidates;
 if(pluralReference.test(s)||/\b(?:more|elaborate)\b/.test(s)){
  // Preserve the customer's prior "other oils" topic even if a mistaken
  // price-only response intervened.
  if(previousRequest&&catalogueInformationIntent(previousRequest.content)&& !productIds(previousRequest.content).length){
   const priorSelection=catalogueInformationProducts(previousRequest.content,recent.slice(0,recent.lastIndexOf(previousRequest)),products);
   if(priorSelection.length)return priorSelection;
  }
  const userIds=previousRequest?productIds(previousRequest.content):[];
  if(userIds.length)return products.filter(p=>userIds.includes(p.id));
  const assistantIds=latest?.role==='assistant'?productIds(latest.content):[];
  if(assistantIds.length)return products.filter(p=>assistantIds.includes(p.id));
 }
 if(/\b(?:all|each|every|oils|products)\b/.test(s))return candidates;
 if(catalogueSubject.test(s)&&latest?.role==='assistant'){
  const ids=productIds(latest.content);if(ids.length===1)return products.filter(p=>ids.includes(p.id));
 }
 return [];
}
export function catalogueInformation(q:string,history:readonly CatalogueTurn[],products:Product[],state:{live:boolean;paused:boolean;preview?:boolean}):KnowledgeAnswer|null{
 const s=normalizeQuestion(q);
 const skinOnly=/^(?:skin care|skincare|skin|for (?:my )?skin|body care)[. ]*$/.test(s);
 if(!skinOnly&&!catalogueInformationIntent(q))return null;
 // Do not turn detail requests about other subjects into an oil discussion.
 if(!skinOnly&&!productIds(q).length&&!catalogueSubject.test(s)&&!(/^(?:tell me more|more details|more info|more information|elaborate)[. ]*$/.test(s)&&history.at(-1)?.role==='assistant'&&productIds(history.at(-1)!.content).length))return null;
 const selection=skinOnly?products.filter(p=>p.category.includes('Skin')):catalogueInformationProducts(q,history,products);
 if(!selection.length){
  if(!products.length&&/\boils?\b/.test(s))return answer('I cannot load our product information right now. You can still explore our published oil routines.','/faq');
  return null;
 }
 const status=(p:Product)=>{
  if(!state.live&&!state.preview)return 'availability unverified';
  if(state.preview)return 'preview only';
  const listed=p.variants.some(v=>v.available&&v.stockCount!==0&&v.priceJmd!==null);
  return listed?'listed'+(state.paused?', ordering paused':' for purchase'):p.badge?.toLowerCase()==='coming soon'?'coming soon':'not currently available';
 };
 const skin=skinOnly||/\bskin\b/.test(s)||history.filter(m=>m.role==='user').slice(-3).some(m=>/\bskin care\b/.test(normalizeQuestion(m.content)));
 const details=(p:Product)=>{
  const r=oilRoutines.find(o=>o.slug===p.slug);
  if(p.id==='olive')return 'Occasional pre-wash conditioning for dry hair; not recommended for regular skin application.';
  if(p.id==='rosemary')return 'Scalp-care routine; formulation and directions pending. Never apply undiluted essential oil.';
  if(skin){
   if(p.id==='castor')return 'Rich oil to soften rough, dry skin and cuticles.';
   if(p.id==='jojoba')return 'Light finish for dry skin and cuticles; also smooths hair.';
   if(p.id==='avocado')return 'Rich after-bath care for dry areas such as elbows and knees.';
  }
  if(skin&&p.id==='coconut')return 'Body moisturising and pre-wash hair conditioning.';
  if(skin&&p.id==='palm')return 'Rich conditioning for dry areas; may stain fabrics.';
  return (r?.tag?r.tag+'; ':'')+p.benefits.slice(0,2).join(', ').toLowerCase()+'.';
 };
 if(selection.length===1){
  const p=selection[0];return answer(p.name+' ('+status(p)+'). '+(p.id==='olive'?details(p)+' '+p.caution:p.description+' Benefits: '+p.benefits.join('; ')+'. '+p.howToUse+' '+p.caution)+' What else would you like to know about this oil?','/products/'+p.slug);
 }
 // Use the published directions to deepen a follow-up rather than repeating
 // the overview. In skin-care conversations, prefer the specific body routine
 // over a generic hair description. The status remains a separate fact.
 const more=/\b(?:more|details|detailed|elaborate|in depth|how (?:are|is) (?:they|it) used|what (?:are|is) (?:they|it) used for)\b/.test(s)&&!otherReference.test(s);
 const benefits=/\b(?:benefits|advantages)\b/.test(s);
 const pastDetails=history.slice(-4).some(m=>m.role==='assistant'&&m.content.includes('How to use the oils in a routine:'));
 const how=(p:Product)=>{
  const r=oilRoutines.find(o=>o.slug===p.slug);
  if(p.id==='olive')return 'For coarse or dry hair, smooth a small amount over mid-lengths and ends before shampooing and conditioning. Avoid regular use on skin.';
  if(p.id==='rosemary')return 'Product-specific directions await formulation confirmation. Never use undiluted rosemary essential oil on skin.';
  if(skin&&p.id==='jojoba')return r?.steps.find(([a])=>a==='Body care')?.[1]||p.howToUse;
  if(skin&&p.id==='avocado')return 'After bathing, apply a fragrance-free cream to slightly damp skin, then a thin layer of oil over intact dry areas, if tolerated.';
  if(skin&&p.id==='palm')return 'Warm a small amount between palms and smooth over dry skin. Protect light fabrics from possible stains.';
  if(skin&&p.id==='castor')return 'Warm a few drops between your palms and massage sparingly onto intact dry skin or cuticles; it has a naturally rich texture.';
  if(skin&&p.id==='coconut')return 'Massage a small amount onto intact skin. If solid in cooler weather, soften the sealed bottle in lukewarm water; never microwave.';
  return p.howToUse;
 };
 const benefitText=(p:Product)=>p.id==='olive'||p.id==='rosemary'?details(p):p.benefits.join('; ')+'.';
 const expanded=more&&!pastDetails&&!benefits;
 const lines=selection.map(p=>p.name+' — '+(expanded?how(p):benefits||more&&pastDetails?benefitText(p):details(p))+' ('+status(p)+')');
 return answer((expanded?'How to use the oils in a routine:':benefits||more&&pastDetails?'Here are the cosmetic benefits of those oils:':skinOnly?'Of course! Here are our skin-care options and how they differ.':'Absolutely! Here is more about the oils, including those not yet on sale.')+ '\n\n'+lines.join('\n\n')+'\n\n'+(expanded?'For external cosmetic use only; patch test first and stop if irritation develops. ':'')+(selection.some(p=>status(p)==='coming soon')?'No confirmed launch dates. ':'')+(skin?'Are you looking to soften dry skin, or would you prefer a lighter, less oily finish?':'Which would you like to explore in more depth?'),'/faq');
}
