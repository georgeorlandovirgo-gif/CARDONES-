import {test} from 'node:test';import assert from 'node:assert/strict';import {products} from '../src/lib/catalog';import {safeReply,fallback,sensitive,publicFacts,privateOrRisky} from '../src/lib/customer-care';
const c={products,live:true,paused:false};
test('price is grounded and quantity calculated',()=>assert.match(safeReply('How much for two bottles of castor oil?',c)!.answer,/3,600/));
test('unavailable oil cannot be sold',()=>assert.match(safeReply('Is jojoba available?',c)!.answer,/Not currently available/));
test('no current price when catalogue unavailable',()=>assert.match(safeReply('Price of castor oil',{...c,live:false})!.answer,/cannot confirm/));
test('shipping and dispatch',()=>assert.match(safeReply('delivery options',c)!.answer,/850/));
test('private information blocked',()=>assert.equal(sensitive('email me at customer@example.com'),true));
test('medical claim routed to safety guidance',()=>assert.match(safeReply('Does it promote hair growth?',c)!.answer,/not medical treatments/));
test('fallback and facts',()=>{assert.equal(fallback('hello',c).mode,'guide');assert.match(publicFacts(c),/Cardone/);});

test('preview price clearly marked',()=>{const a=fallback('How much is castor oil?',{...c,live:false,preview:true});assert.match(a.answer,/1,800/);assert.match(a.answer,/Preview catalogue/);});
test('specific product routines use different answers',()=>{assert.match(fallback('Why has my coconut oil become solid?',c).answer,/lukewarm water/);assert.match(fallback('How often should I use jojoba oil?',c).answer,/After styling/);assert.match(fallback('What are the benefits of castor oil?',c).answer,/Adds natural-looking shine/);});
test('published blends and quantities',()=>{const a=fallback('Can I mix castor oil with coconut oil?',c);assert.match(a.answer,/1 part Castor Oil to 3 parts/);assert.match(fallback('How much castor and jojoba for a 6 ml blend?',c).answer,/2 mL Castor Oil and 4 mL/);assert.match(fallback('What is the Moisture-Lock Blend?',c).answer,/2 parts Golden Jojoba/);});
test('follow-up uses recent product context',()=>{assert.match(fallback('How often?',c,[{role:'user',content:'Tell me about jojoba oil'}]).answer,/After styling/);assert.match(fallback('Can I mix it with coconut oil?',c,[{role:'user',content:'Tell me about castor oil'}]).answer,/Rich Pre-Wash Blend/);});
test('business history and unknown questions',()=>{assert.match(fallback('When did Cardone’s start?',c).answer,/2021/);assert.match(fallback('What is the molecular weight of ricinoleic acid?',c).answer,/don’t have a reliable answer/);});
test('private tracking code never requested in chat',()=>assert.equal(fallback('How do I track my order?',c).path,'/track-order'));
test('unconfirmed product composition and essential oil safeguards',()=>{assert.match(fallback('Is castor oil cold pressed?',c).answer,/cannot confirm/);assert.match(fallback('How do I dilute rosemary oil?',c).answer,/never count drops or apply undiluted/);});
test('unknown blend does not invent a ratio',()=>assert.match(fallback('Can I mix castor oil and palm oil?',c).answer,/do not have a published/));

test('damaged hair is a cosmetic consultation, not a damaged order',()=>{
 const start='Which oil is best for damaged hair?';
 assert.equal(privateOrRisky(start),false);
 const first=fallback(start,c);assert.match(first.answer,/What kind of hair concern/);assert.notEqual(first.path,'/contact');
 const history=[{role:'user' as const,content:start},{role:'assistant' as const,content:first.answer}];
 const second=fallback('Breakage from relaxing',c,history);assert.match(second.answer,/fine or easily weighed down/);
 const third=fallback('My hair is thick',c,[...history,{role:'user',content:'Breakage from relaxing'},{role:'assistant',content:second.answer}]);
 assert.match(third.answer,/Castor Oil/);assert.match(third.answer,/cannot rebuild damaged strands/);assert.match(third.answer,/reducing heat/);
 const light=fallback('Fine hair',c,[...history,{role:'user',content:'Breakage from relaxing'},{role:'assistant',content:second.answer}]);
 assert.match(light.answer,/Jojoba/);assert.match(light.answer,/not currently available/);
});
test('protect damaged order enquiries and medical issues',()=>{
 assert.equal(privateOrRisky('My bottle arrived broken'),true);
 assert.equal(fallback('My bottle arrived broken',c).path,'/contact');
 assert.match(fallback('Which oil is best for damaged hair with scalp burning?',c).answer,/not medical treatments/);
});
test('best seller never fabricates sales data and can start a consultation',()=>{
 const first=fallback('Which oil is the best seller?',c);
 assert.match(first.answer,/don’t have verified sales rankings/);
 const second=fallback('Hair care',c,[{role:'user',content:'Which oil is the best seller?'},{role:'assistant',content:first.answer}]);
 assert.match(second.answer,/What kind of hair concern/);
});
test('clarification works for non-hair questions and resets for new topics',()=>{
 const first=fallback('Which oil should I use?',c);
 assert.match(first.answer,/hair care, skin care/);
 const second=fallback('Skin care',c,[{role:'assistant',content:first.answer}]);
 assert.match(second.answer,/soften dry skin/);
 const third=fallback('Dry skin',c,[{role:'assistant',content:second.answer}]);
 assert.match(third.answer,/Castor Oil/);
 assert.match(fallback('How much is castor oil?',c,[{role:'assistant',content:second.answer}]).answer,/1,800/);
 const use=fallback('How often should I use the oil?',c);
 assert.match(use.answer,/Which oil/);
 assert.match(fallback('Jojoba',c,[{role:'user',content:'How often should I use the oil?'},{role:'assistant',content:use.answer}]).answer,/After styling/);
});

test('practical bottle cleaning gives feasible degreasing steps and clarifies intended reuse',()=>{
 const first=fallback('What household item can I use to remove thick castor oil from inside a 5 oz woozy bottle?',c);
 assert.match(first.answer,/grease-cutting dishwashing liquid/);assert.match(first.answer,/shake/);assert.match(first.answer,/personal reuse, recycling, or refilling/);
 assert.doesNotMatch(first.answer,/amber|soak (?:the bottle )?in vinegar|apply baking soda/i);
 const history=[{role:'user' as const,content:'How can I get rid of the castor oil inside my bottle?'},{role:'assistant' as const,content:'What sort of bottle is it?'}];
 const follow=fallback('Its q 5 once fluzzy bottle',c,history);assert.match(follow.answer,/narrow-necked/);assert.match(follow.answer,/dishwashing liquid/);assert.match(follow.answer,/for sale/);
 const next=[...history,{role:'user' as const,content:'Its q 5 once fluzzy bottle'},{role:'assistant' as const,content:follow.answer}];
 assert.match(fallback('For refilling bottles for sale',c,next).answer,/validated cleaning/);
 assert.match(fallback('Personal reuse',c,next).answer,/non-food/);
 assert.match(fallback('Recycling',c,next).answer,/local recycler/);
 assert.match(fallback('How much is castor oil?',c,next).answer,/1,800/);
 assert.match(fallback('My bottle arrived broken',c,next).answer,/specific enquiry/);
});
test('cleaning context can span turns without assuming bottle material or purpose',()=>{
 const history=[{role:'user' as const,content:'I have an empty glass bottle with castor oil in it'},{role:'assistant' as const,content:'What are you trying to do?'}];
 assert.match(fallback('What can I use to get rid of the oil easy?',c,history).answer,/dishwashing liquid/);
 assert.match(fallback('How do I clean oil residue from a plastic bottle?',c).answer,/dishwashing liquid/);
 assert.doesNotMatch(fallback('How do I clean oil residue from a plastic bottle?',c).answer,/Avoid sudden temperature changes in glass/);
});
