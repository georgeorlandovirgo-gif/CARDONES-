import {test} from 'node:test';import assert from 'node:assert/strict';
import {products} from '../src/lib/catalog';
import {authoritativeGuide,fallback,playbookGuide,overseasQuestion,type CareMessage} from '../src/lib/customer-care';
import {reviewNaturalAnswer,adaptivePrompt,adaptiveFacts,boundedHistory} from '../src/lib/cara-adaptive';
import {shoppingSelection} from '../src/lib/cara-shopping';
const c={products,live:true,paused:true,delivery:true};
test('conversational opener is not an unsupported question',()=>{
 for(const q of ['Can you help me with somthing','Can you help me with something?','I have a question','Could you please assist me?']){
  for(const answer of [authoritativeGuide(q,c),fallback(q,c)])assert.match(answer!.answer,/Of course/);
 }
});
test('overseas acquisition is clarified before any product or local delivery quote',()=>{
 for(const q of ['I want to buy oils for someone overseas','I want to buy oil for a friend abroad','Can I get oils to someone in Canada?']){
  const a=authoritativeGuide(q,c)!;assert.equal(a.answer,overseasQuestion);assert.equal(fallback(q,c).answer,a.answer);assert.doesNotMatch(a.answer,/Castor Oil|J\$/);assert.deepEqual(shoppingSelection(q,[],products),[]);
 }
 const q='Do you ship internationally?';assert.match(authoritativeGuide(q,c)!.answer,/not currently confirmed/);
 const history:CareMessage[]=[{role:'user',content:'I want to buy oils for someone overseas'},{role:'assistant',content:overseasQuestion}];
 assert.match(authoritativeGuide('I will take them myself',c,history)!.answer,/Which oil/);
 assert.match(authoritativeGuide('Can you send them directly?',c,history)!.answer,/Which country/);
});
test('corrections acknowledge mistaken assumptions, never pitch the named product',()=>{
 const history:CareMessage[]=[{role:'user',content:'I want to buy oils for someone overseas'},{role:'assistant',content:'Castor Oil: J$1,800'}];
 for(const q of ['Did I tell you I wnat castor oil','I never asked for castor oil','That is not what I asked']){
  for(const a of [authoritativeGuide(q,c,history),fallback(q,c,history),playbookGuide(q,c,history)]){assert.match(a!.answer,/Sorry/);assert.match(a!.answer,/international shipping/);assert.doesNotMatch(a!.answer,/J\$|Castor Oil:/);}
 }
});
test('generic buying asks what customer wants; explicit price still grounded',()=>{
 assert.match(authoritativeGuide('I would like to buy some oils',c)!.answer,/which oil/);
 assert.match(authoritativeGuide('How much is castor oil?',c)!.answer,/1,800/);
 assert.deepEqual(shoppingSelection('I want to buy oils',[],products),[]);
 assert.deepEqual(shoppingSelection('How can I take care of a wooden comb?',[],products),[]);
});
test('natural response contract accepts useful answers with existing safeguards',()=>{
 const p=adaptivePrompt('What do I do about rough hair?',[],adaptiveFacts(c,'rough hair'),[]);
 assert.match(p,/plain text, never JSON/);assert.ok(boundedHistory([],p,'What do I do about rough hair?'));
 assert.equal(reviewNaturalAnswer('Try a gentle conditioner and reduce heat styling.',[])?.mode,'ai');
 for(const bad of ['It costs J$1,800.','We ship worldwide.','Send your OTP to me.','{"answer":"hello"}','This oil cures eczema.'])assert.equal(reviewNaturalAnswer(bad,[]),null,bad);
});

test('coming-soon oils have known benefits, independent of purchase intent',()=>{
 const h:CareMessage[]=[{role:'user',content:'Skin care'},{role:'assistant',content:'Extra Virgin Olive Oil, Golden Jojoba Oil, and Avocado Oil are coming soon. Castor Oil is listed.'}];
 for(const q of ['Tell me bout the other oils ..when they become available I will buy one','Tell me about the alternatives; I might purchase one later','Give me information about the other oils']){
  for(const a of [authoritativeGuide(q,c,h),fallback(q,c,h),playbookGuide(q,c,h)]){
   assert.match(a!.answer,/Golden Jojoba Oil/);assert.match(a!.answer,/Avocado Oil/);assert.match(a!.answer,/Extra Virgin Olive Oil/);
   assert.match(a!.answer,/coming soon/);assert.match(a!.answer,/No confirmed launch dates/);
   assert.doesNotMatch(a!.answer,/Castor Oil|J\$|limited stock|available now/);
  }
  assert.deepEqual(shoppingSelection(q,h,products),[]);
 }
 const broken:CareMessage[]=[...h,{role:'user',content:'Tell me bout the other oils ..when they become available I will buy one'},{role:'assistant',content:'Castor Oil: 5 fl oz · 148 mL — J$1,800 Ordering is currently paused.'}];
 for(const q of ['Give me more details on them','Give me more details on the oils','What are their benefits?']){
  const a=authoritativeGuide(q,c,broken)!;
  assert.match(a.answer,/Golden Jojoba Oil/);assert.match(a.answer,/Avocado Oil/);assert.doesNotMatch(a.answer,/Castor Oil|J\$|reliable answer/);
 }
});
test('specific coming-soon oils, full catalogue, skin care and availability are separately answered',()=>{
 for(const [q,expected] of [['Tell me about jojoba oil','Golden Jojoba Oil'],['Give me more details on avocado oil','Avocado Oil'],['Learn about each oil','Rosemary Oil'],['Skin care','Golden Jojoba Oil']]){
  const a=authoritativeGuide(q,c)!;assert.match(a.answer,new RegExp(expected));assert.match(a.answer,/coming soon/);assert.doesNotMatch(a.answer,/limited stock|available now/);
 }
 assert.match(authoritativeGuide('How much is castor oil?',c)!.answer,/1,800/);
 assert.match(authoritativeGuide('Is jojoba oil available?',c)!.answer,/Not currently available/);
 assert.match(authoritativeGuide('Tell me about olive oil',c)!.answer,/not recommended for regular skin application/);
});
test('model receives knowledge irrespective of sale status and cannot invent stock',()=>{
 const facts=JSON.parse(adaptiveFacts(c,'Skin care'));
 assert.match(facts.products.find((p:{name:string})=>p.name.includes('Jojoba')).benefits,/Moisturizes dry skin/);
 assert.match(facts.products.find((p:{name:string})=>p.name.includes('Jojoba')).status,/coming soon/);
 assert.match(facts.products.find((p:{name:string})=>p.name==='Castor Oil').status,/ordering paused/);
 for(const bad of ['We currently have limited stock of Golden Jojoba Oil.','Castor Oil is available.','These are our popular oils.','Use castor oil as a treatment for dry skin.'])assert.equal(reviewNaturalAnswer(bad,[]),null,bad);
 assert.ok(boundedHistory([],adaptivePrompt('Skin care',[],adaptiveFacts(c,'Skin care'),[]),'Skin care'));
});

test('multi-oil follow-up adds directions and then benefits, without restating the overview',()=>{
 const h:CareMessage[]=[{role:'user',content:'Skin care'},{role:'assistant',content:'Extra Virgin Olive Oil, Golden Jojoba Oil, Avocado Oil and Castor Oil.'}];
 const q='Tell me about the other oils when they become available I will buy one';
 const first=authoritativeGuide(q,c,h)!;
 const history:CareMessage[]=[...h,{role:'user',content:q},{role:'assistant',content:first.answer}];
 const next=authoritativeGuide('Give me more details on them',c,history)!;
 assert.notEqual(first.answer,next.answer);assert.match(next.answer,/How to use the oils in a routine/);assert.match(next.answer,/fragrance-free cream/);assert.match(next.answer,/patch test/i);assert.doesNotMatch(next.answer,/Castor Oil|J\$/);
 const final=authoritativeGuide('Give me more details on the oils',c,[...history,{role:'user',content:'Give me more details on them'},{role:'assistant',content:next.answer.slice(0,700)}])!;
 assert.notEqual(final.answer,next.answer);assert.match(final.answer,/cosmetic benefits/);assert.match(final.answer,/Golden Jojoba Oil/);
});
