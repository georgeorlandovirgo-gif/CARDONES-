import {test} from 'node:test';
import assert from 'node:assert/strict';
import {businessContact,businessEmailDirectory} from '../src/lib/business-contact';
import {fallback,publicFacts} from '../src/lib/customer-care';
const context={products:[],live:true,paused:true};
test('public business contacts use approved email aliases and Jamaican WhatsApp number',()=>{
 assert.equal(businessContact.address,'Woolwich, St. Elizabeth, Jamaica, W.I.');
 assert.equal(businessContact.phone,'+18763446025');
 assert.equal(businessContact.whatsappUrl,'https://wa.me/18763446025');
 assert.deepEqual(businessEmailDirectory.map(x=>x.email),['info','orders','care','sales'].map(x=>x+'@cardonesproducts.com'));
 assert.match(fallback('How can I contact you on WhatsApp?',context).answer,/344-6025/);
 assert.match(fallback('Do you offer wholesale?',context).answer,/sales@cardonesproducts.com/);
 assert.match(fallback('I have a complaint',context).answer,/care@cardonesproducts.com/);
 assert.match(publicFacts(context),/orders@cardonesproducts.com/);
 assert.doesNotMatch(fallback('How can I contact you?',context).answer,/@yahoo\.com/);
});
