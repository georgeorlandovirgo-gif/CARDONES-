import {test} from 'node:test';
import assert from 'node:assert/strict';
import {shoppingSelection,requestedQuantity} from '../src/lib/cara-shopping';
import {products} from '../src/lib/catalog';
test('Explicit product selection',()=>assert.equal(shoppingSelection('Show me the castor oil',[],products)[0]?.id,'castor'));
test('Contextual Jamaican shopping',()=>assert.equal(shoppingSelection('Mi waan buy two a dem',[{role:'assistant',content:'Castor oil'}],products)[0]?.id,'castor'));
test('Quantity remains a suggestion',()=>assert.equal(requestedQuantity('Mi waan buy two a dem'),2));
test('Delivery does not suggest purchases',()=>assert.deepEqual(shoppingSelection('Can you deliver castor oil?',[],products),[]));
test('Unavailable product remains visible for information',()=>assert.equal(shoppingSelection('Show rosemary oil',[],products)[0]?.variants[0].available,false));
