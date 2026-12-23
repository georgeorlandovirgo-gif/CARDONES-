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
