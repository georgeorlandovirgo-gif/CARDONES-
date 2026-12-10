import {test} from 'node:test';import assert from 'node:assert/strict';import {products} from '../src/lib/catalog';import {safeReply,fallback,sensitive,publicFacts} from '../src/lib/customer-care';
const c={products,live:true,paused:false};
test('price is grounded and quantity calculated',()=>assert.match(safeReply('How much for two bottles of castor oil?',c)!.answer,/3,600/));
test('unavailable oil cannot be sold',()=>assert.match(safeReply('Is jojoba available?',c)!.answer,/Not currently available/));
test('no current price when catalogue unavailable',()=>assert.match(safeReply('Price of castor oil',{...c,live:false})!.answer,/cannot confirm/));
test('shipping and dispatch',()=>assert.match(safeReply('delivery options',c)!.answer,/850/));
test('private information blocked',()=>assert.equal(sensitive('email me at customer@example.com'),true));
test('medical claim routed to safety guidance',()=>assert.match(safeReply('Does it promote hair growth?',c)!.answer,/not medical treatments/));
test('fallback and facts',()=>{assert.equal(fallback('hello',c).mode,'guide');assert.match(publicFacts(c),/Cardone/);});
