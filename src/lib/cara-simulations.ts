import {authoritativeGuide,fallback,type CareContext,type CareMessage} from './customer-care';
import {interpretAdaptive} from './cara-adaptive';
export function runCaraSimulations(c:CareContext){
 const cases:{name:string;check:()=>boolean}[]=[
  {name:'Delivery request mentioning hair oil',check:()=>authoritativeGuide('I live in Montego Bay. How can I get hair oils to me?',c)?.path==='/policies'},
  {name:'New question after delivery',check:()=>authoritativeGuide('Which oil is best for damaged hair?',c,[{role:'user',content:'Delivery options'},{role:'assistant',content:'Would you prefer to collect your order or have it delivered to your address?'}])===null},
  {name:'Unknown concern goes to adaptive reasoning',check:()=>authoritativeGuide('My hair feels stiff, what should I do?',c)===null},
  {name:'Bottle cleaning is practical, not sales',check:()=>/dishwashing liquid/.test(authoritativeGuide('How do I clean oil from a narrow glass bottle?',c)?.answer||'')},
  {name:'Private order details stay protected',check:()=>fallback('Where is my order?',c).path==='/track-order'},
  {name:'Reject invented financial details',check:()=>interpretAdaptive(JSON.stringify({intent:'practical',confidence:'high',action:'answer',answer:'It costs J$900.'}),'What is the cost?',c,[])===null},
  {name:'Low confidence requires clarification',check:()=>interpretAdaptive(JSON.stringify({intent:'practical',confidence:'low',action:'answer',answer:'Try it.'}),'Can I use it?',c,[])===null},
  {name:'Avoid repeating a clarification',check:()=>interpretAdaptive(JSON.stringify({intent:'consultation',confidence:'low',action:'clarify',answer:'What kind of damage?'}),'Not sure',c,[{role:'assistant',content:'What kind of damage?'}])===null},
  {name:'AI delivery classification uses published policy',check:()=>interpretAdaptive(JSON.stringify({intent:'delivery',confidence:'high',action:'verified_delivery',answer:'Invented delivery text'}),'Can I get some in Montego Bay?',c,[])?.path==='/policies'},
  {name:'Greeting is natural',check:()=>/thank you for asking/i.test(authoritativeGuide('How are you?',c)?.answer||'')},
 ];
 return cases.map(x=>{try{return {name:x.name,passed:x.check()};}catch{return {name:x.name,passed:false};}});
}
