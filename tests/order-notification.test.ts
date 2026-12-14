import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sendOrderNotification} from '../src/lib/server/order-notification';
test('merchant test and live notification use the configured business recipient, never owner address',async()=>{
 const keys=['RESEND_API_KEY','ORDER_FROM_EMAIL','ORDER_NOTIFICATION_EMAIL'] as const;
 const previous=Object.fromEntries(keys.map(k=>[k,process.env[k]]));
 try{
 process.env.RESEND_API_KEY='synthetic-test-key';process.env.ORDER_FROM_EMAIL='Cardone’s Products <notifications@cardonesproducts.com>';process.env.ORDER_NOTIFICATION_EMAIL='orders@cardonesproducts.com';
 const payloads:{to:string[];from:string;subject:string;text:string}[]=[];
 const mock:typeof fetch=async(url,init)=>{assert.equal(url,'https://api.resend.com/emails');payloads.push(JSON.parse(String(init?.body)));return new Response('{}',{status:200});};
 assert.equal(await sendOrderNotification('TEST-0001',true,mock),true);
 assert.equal(await sendOrderNotification('CAR-AAAAAAAAAA',false,mock),true);
 assert.equal(payloads.length,2);for(const p of payloads){assert.deepEqual(p.to,['orders@cardonesproducts.com']);assert.equal(p.from,process.env.ORDER_FROM_EMAIL);}
 assert.match(payloads[0].subject,/^TEST ONLY/);assert.match(payloads[0].text,/No order, receipt or payment/);assert.doesNotMatch(payloads[1].subject,/TEST ONLY/);
 assert.equal(await sendOrderNotification('TEST-0002',true,async()=>new Response('',{status:403})),false);
 delete process.env.ORDER_NOTIFICATION_EMAIL;assert.equal(await sendOrderNotification('TEST-0003',true,mock),false);
 process.env.ORDER_NOTIFICATION_EMAIL='orders@cardonesproducts.com,other@example.com';assert.equal(await sendOrderNotification('TEST-0004',true,mock),false);assert.equal(payloads.length,2);
 }finally{for(const k of keys){if(previous[k]===undefined)delete process.env[k];else process.env[k]=previous[k];}}
});
