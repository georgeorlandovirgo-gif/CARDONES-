import {test} from 'node:test';
import assert from 'node:assert/strict';
import {shoppingSelection,requestedQuantity,bagIntent} from '../src/lib/cara-shopping';
import {products} from '../src/lib/catalog';
test('Explicit product selection',()=>assert.equal(shoppingSelection('Show me the castor oil',[],products)[0]?.id,'castor'));
test('Contextual Jamaican shopping',()=>assert.equal(shoppingSelection('Mi waan buy two a dem',[{role:'assistant',content:'Castor oil'}],products)[0]?.id,'castor'));
test('Quantity remains a suggestion',()=>assert.equal(requestedQuantity('Mi waan buy two a dem'),2));
test('Delivery does not suggest purchases',()=>assert.deepEqual(shoppingSelection('Can you deliver castor oil?',[],products),[]));
test('Unavailable product remains visible for information',()=>assert.equal(shoppingSelection('Show rosemary oil',[],products)[0]?.variants[0].available,false));

test('removing oil residue does not intercept practical care questions',()=>{
 assert.equal(bagIntent('What household item can I use to remove thick castor oil from inside a 5 oz woozy bottle?'),null);
 assert.equal(bagIntent('Remove castor oil from my bottle'),null);
 assert.equal(bagIntent('How do I remove castor oil from my hair?'),null);
 assert.equal(bagIntent('Can you remove an oil stain from my bag?'),null);
 assert.equal(bagIntent('Take the old oil out of the bottle'),null);
});
test('explicit shopping removals and checkout still work',()=>{
 assert.equal(bagIntent('Remove two bottles of castor oil'), 'remove');
 assert.equal(bagIntent('Can you remove castor oil from my bag?'), 'remove');
 assert.equal(bagIntent('Take it out of my cart'), 'remove');
 assert.equal(bagIntent('Go to checkout'), 'checkout');
 assert.equal(bagIntent('Do not remove castor oil'), null);
});
