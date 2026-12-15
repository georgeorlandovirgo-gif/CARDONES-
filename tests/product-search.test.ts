import {test} from 'node:test';
import assert from 'node:assert/strict';
import {products} from '../src/lib/catalog';
import {searchProducts} from '../src/lib/product-search';
test('header product search handles names, categories, multiple words and no matches',()=>{
 assert.equal(searchProducts(products,'CASTOR')[0].id,'castor');
 assert.equal(searchProducts(products,'  coconut oil  ')[0].id,'coconut');
 assert.ok(searchProducts(products,'skin').some(p=>p.id==='castor'));
 assert.equal(searchProducts(products,'golden jojoba')[0].id,'jojoba');
 assert.equal(searchProducts(products,'not-a-real-product').length,0);
 assert.equal(searchProducts(products,' ').length,products.length);
});
