import {test} from 'node:test';import assert from 'node:assert/strict';import {products} from '../src/lib/catalog';import {safeReply,fallback,sensitive,publicFacts} from '../src/lib/customer-care';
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
