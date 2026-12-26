import {authoritativeGuide,fallback,overseasQuestion,type CareContext} from './customer-care';
import {reviewNaturalAnswer} from './cara-adaptive';
export function runCaraSimulations(c:CareContext){
 const cases:{name:string;check:()=>boolean}[]=[
  {name:'Delivery request mentioning hair oil',check:()=>authoritativeGuide('I live in Montego Bay. How can I get hair oils to me?',c)?.path==='/policies'},
  {name:'New question after delivery',check:()=>authoritativeGuide('Which oil is best for damaged hair?',c,[{role:'user',content:'Delivery options'},{role:'assistant',content:'Would you prefer to collect your order or have it delivered to your address?'}])===null},
  {name:'Unknown concern goes to adaptive reasoning',check:()=>authoritativeGuide('My hair feels stiff, what should I do?',c)===null},
  {name:'Bottle cleaning is practical, not sales',check:()=>/dishwashing liquid/.test(authoritativeGuide('How do I clean oil from a narrow glass bottle?',c)?.answer||'')},
  {name:'Private order details stay protected',check:()=>fallback('Where is my order?',c).path==='/track-order'},
  {name:'Reject invented financial details',check:()=>reviewNaturalAnswer('It costs J$900.',[])===null},
  {name:'Accept useful natural language',check:()=>reviewNaturalAnswer('Try a gentle conditioner and reduce heat styling.',[])?.mode==='ai'},
  {name:'Avoid repeating a clarification',check:()=>reviewNaturalAnswer('What kind of damage?',[{role:'assistant',content:'What kind of damage?'}])===null},
  {name:'Reject unverified international shipping claims',check:()=>reviewNaturalAnswer('We ship worldwide.',[])===null},
  {name:'Clarify overseas purchase intent',check:()=>authoritativeGuide('I want to buy oils for someone overseas',c)?.answer===overseasQuestion},
  {name:'Recognise a request for help',check:()=>/Of course/.test(authoritativeGuide('Can you help me with somthing',c)?.answer||'')},
  {name:'Recognise a purchase correction',check:()=>/Sorry/.test(authoritativeGuide('Did I tell you I wnat castor oil',c)?.answer||'')},
  {name:'Greeting is natural',check:()=>/thank you for asking/i.test(authoritativeGuide('How are you?',c)?.answer||'')},
  {name:'Explain other oils even with future purchase intent',check:()=>{const a=authoritativeGuide('Tell me about the other oils when they become available I will buy one',c,[{role:'assistant',content:'Castor Oil is listed.'}])?.answer||'';return /Jojoba Oil/.test(a)&&/Avocado Oil/.test(a)&&!/Castor Oil|J\$/.test(a);}},
  {name:'Reject invented limited stock',check:()=>reviewNaturalAnswer('We have limited stock of Golden Jojoba Oil.',[])===null},
 ];
 return cases.map(x=>{try{return {name:x.name,passed:x.check()};}catch{return {name:x.name,passed:false};}});
}
