import {test} from 'node:test';
import assert from 'node:assert/strict';
import {calculateZipMailPostage,ZIP_MAIL_BASE_RATES_JMD} from '../src/lib/zip-mail';

test('Only Cardone’s Post Office-origin Zip Mail delivery modes are available',()=>{
 assert.deepEqual(ZIP_MAIL_BASE_RATES_JMD,{post_to_post:500,post_to_door:850});
 for(const [mode,expected] of Object.entries(ZIP_MAIL_BASE_RATES_JMD)){
  const quote=calculateZipMailPostage(10,mode as keyof typeof ZIP_MAIL_BASE_RATES_JMD);
  assert.equal(quote.customerPostageTotalJmd,expected);
  assert.equal(quote.extraPostageJmd,0);
  assert.equal(quote.requiresCustomerApproval,false);
 }
});

test('All additional postage above 10 lb is payable by the customer after approval',()=>{
 for(const mode of ['post_to_post','post_to_door'] as const){
  const base=ZIP_MAIL_BASE_RATES_JMD[mode];
  for(const [weight,extra] of [[10.01,50],[10.2,50],[40,1500],[40.1,1550]]){
   const quote=calculateZipMailPostage(weight,mode);
   assert.equal(quote.extraPostageJmd,extra);
   assert.equal(quote.additionalCustomerJmd,extra);
   assert.equal(quote.customerPostageTotalJmd,base+extra);
   assert.equal(quote.requiresCustomerApproval,true);
  }
 }
 for(const invalid of [0,-1,NaN,Infinity])assert.throws(()=>calculateZipMailPostage(invalid));
});
