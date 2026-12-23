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
