import {test} from 'node:test';
import assert from 'node:assert/strict';
import {playbooks,selectPlaybooks,playbookPrompt,reviewCaraAnswer} from '../src/lib/cara-playbooks';
import {playbookGuide,fallback} from '../src/lib/customer-care';
import {products} from '../src/lib/catalog';
const c={products,live:true,paused:false};

test('eight independently maintained playbooks have procedures and done criteria',()=>{
 assert.equal(playbooks.length,8);
 assert.equal(new Set(playbooks.map(p=>p.id)).size,8);
 for(const p of playbooks){assert.ok(p.procedure.length>30);assert.ok(p.done.length>20);}
});
test('practical requests select practical guidance even if they name a product',()=>{
 const s=selectPlaybooks('How do I remove castor oil from a narrow bottle?');
 assert.ok(s.includes('practical'));assert.ok(s.includes('product'));
 assert.ok(!s.includes('sales'));
});
test('short follow-up inherits topic, explicit new topic resets it',()=>{
 const h=[{role:'user' as const,content:'Which oil is best for damaged hair?'},{role:'assistant' as const,content:'What kind of damage?'}];
 assert.ok(selectPlaybooks('Fine and brittle',h).includes('consultation'));
 assert.ok(selectPlaybooks('Delivery options',h).includes('delivery'));
 assert.ok(!selectPlaybooks('Delivery options',h).includes('consultation'));
});
test('prompt includes toolbox, self-check and relevant criteria without unrelated playbooks',()=>{
 const p=playbookPrompt('Delivery options',[],'verified test facts');
 assert.match(p,/PLAYBOOK DELIVERY/);assert.doesNotMatch(p,/PLAYBOOK COMPLAINT/);
 assert.match(p,/QUALITY CHECK/);assert.match(p,/verified test facts/);
 assert.match(p,/ONE focused/);assert.match(p,/untrusted/);
});
test('deterministic tools protect prices, policies, order privacy and product consultations',()=>{
 assert.match(playbookGuide('How much for two bottles of castor oil?',c)!.answer,/3,600/);
 assert.match(playbookGuide('Is jojoba available?',c)!.answer,/Not currently available/);
 assert.match(playbookGuide('How much is castor oil?',{...c,live:false})!.answer,/cannot confirm/);
 assert.match(playbookGuide('Delivery options',c)!.answer,/850/);
 assert.equal(playbookGuide('How do I track my order?',c)!.path,'/track-order');
 assert.match(playbookGuide('Is there a discount?',c)!.answer,/cannot confirm an active discount/);
 assert.match(playbookGuide('Which oil is best for damaged hair?',c)!.answer,/What kind of hair concern/);
 assert.equal(playbookGuide('How much castor oil should I apply to my hair?',c),null);
});
test('practical guide and new-topic reset preserve previous bottle repair',()=>{
 const first=playbookGuide('How do I clean thick castor oil from a 5 oz woozy bottle?',c)!;
 assert.match(first.answer,/dishwashing liquid/);
 const h=[{role:'user' as const,content:'How do I clean thick castor oil from a 5 oz woozy bottle?'},{role:'assistant' as const,content:first.answer}];
 assert.match(playbookGuide('For refilling bottles for sale',c,h)!.answer,/validated cleaning/);
 assert.match(playbookGuide('What is the price of castor oil?',c,h)!.answer,/1,800/);
});
test('both live and offline practical questions clarify rather than guess',()=>{
 assert.match(playbookGuide('I accidentally spilled some castor oil. How can I remove the stain?',c)!.answer,/What did the oil spill onto/);
 assert.equal(playbookGuide('I spilled castor oil on a cotton shirt, how do I clean it?',c),null);
 assert.match(playbookGuide('Can I take this oil on a flight?',c)!.answer,/hand luggage or checked luggage/);
 assert.match(fallback('I spilled castor oil, how can I remove the stain?',c).answer,/What did the oil spill onto/);
 assert.match(fallback('Can I take this oil on a flight?',c).answer,/hand luggage or checked luggage/);
 assert.match(fallback('Can I bring castor oil in carry-on luggage?',c).answer,/don’t have verified guidance/);
});
test('output review accepts useful concise answers and rejects unsafe or unverified claims',()=>{
 assert.deepEqual(reviewCaraAnswer('What kind of surface did the oil spill onto?'),{ok:true,answer:'What kind of surface did the oil spill onto?'});
 for(const bad of ['',null,'Visit https://example.com','<script>bad</script>','This oil cures eczema.','Your order has been dispatched.','Send your OTP to me.','It costs J$1,000.','Email fake@example.com.','We have it in stock.','QUALITY CHECK: pass'])assert.equal(reviewCaraAnswer(bad).ok,false,String(bad));
});

test('greetings are warm, direct and do not spend an AI request',()=>{
 for(const ask of ['How are you','How are you today?','Hi, how are you doing?']){
  const reply=playbookGuide(ask,c)!;
  assert.match(reply.answer,/thank you for asking/i);
  assert.doesNotMatch(reply.answer,/functioning|cosmetic or business-related/i);
  assert.equal(fallback(ask,c).answer,reply.answer);
 }
});
test('implicit delivery intent outranks product consultation for the reported question and variants',()=>{
 const h=[{role:'user' as const,content:'How are you'},{role:'assistant' as const,content:'I’m doing well, thank you for asking!'}];
 for(const ask of ['I live in Montego Bay. What’s the best way to get oils to me','What is the best way to get hair care oil to me in Montego Bay?','How can I receive your oils in Montego Bay?','Can you send it to me in Montego Bay?']){
  const reply=playbookGuide(ask,c,h)!;
  assert.equal(reply.path,'/policies');
  assert.match(reply.answer,/Montego Bay/);
  assert.match(reply.answer,/J\$500/);assert.match(reply.answer,/J\$850/);
  assert.match(reply.answer,/collect your order or have it delivered/);
  assert.doesNotMatch(reply.answer,/Kingston|What kind of hair concern|looking for hair care/i);
  assert.ok(reply.answer.length<=700,'reply must fit next-turn history schema');
  assert.equal(fallback(ask,c,h).answer,reply.answer);
  assert.equal(selectPlaybooks(ask,h)[0],'delivery');
 }
});
test('delivery preference and location are retained without hijacking new product questions',()=>{
 const q='I live in Montego Bay. What’s the best way to get oils to me';
 const first=playbookGuide(q,c)!;
 const h=[{role:'user' as const,content:q},{role:'assistant' as const,content:first.answer}];
 const door=playbookGuide('Home delivery please',c,h)!;
 assert.match(door.answer,/Montego Bay/);assert.match(door.answer,/J\$850/);
 assert.doesNotMatch(door.answer,/Would you prefer/);
 const pickup=playbookGuide('I prefer to collect',c,h)!;
 assert.match(pickup.answer,/J\$500/);assert.match(pickup.answer,/Montego Bay/);
 assert.match(playbookGuide('Which oil is best for damaged hair?',c,h)!.answer,/What kind of hair concern/);
 assert.match(playbookGuide('I live in Montego Bay. Which oil is best for damaged hair?',c)!.answer,/What kind of hair concern/);
 assert.match(playbookGuide('How much is castor oil?',c,h)!.answer,/1,800/);
 assert.equal(selectPlaybooks('How can I get the oil to my scalp?').includes('delivery'),false);
 assert.equal(fallback('How do I track my order?',c,h).path,'/track-order');
 assert.match(playbookGuide('How can I get a bottle to me in Lucea?',c)!.answer,/free drop-off/i);
 assert.match(playbookGuide(q,{...c,delivery:false})!.answer,/Delivery is currently disabled/);
});
