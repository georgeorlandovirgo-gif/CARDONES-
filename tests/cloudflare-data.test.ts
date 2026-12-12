import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizedReference,jsonArray,sqliteBoolean,requireBindings} from '../src/lib/server/cloudflare-data';
import {putPrivate,privateDownload} from '../src/lib/server/cloudflare-storage';
import type {CardonesBindings} from '../src/lib/server/cloudflare-data';
test('D1 serialization rejects malformed values',()=>{
 assert.equal(normalizedReference(' ab-12 / c '),'AB12C');
 assert.deepEqual(jsonArray('["Hair"]'),['Hair']);
 assert.throws(()=>jsonArray('{}'));assert.throws(()=>sqliteBoolean('0'));
 assert.equal(sqliteBoolean(0),false);assert.equal(sqliteBoolean(1),true);
 assert.throws(()=>requireBindings({}));
});
test('R2 helper rejects wrong bucket paths and invalid signatures, requests no overwrite',async()=>{
 let count=0;
 const bucket={put:async(_key:string,_value:ArrayBuffer,opts:{onlyIf:Headers})=>{count++;assert.equal(opts.onlyIf.get('If-None-Match'),'*');return {};},get:async()=>null,delete:async()=>{}};
 const env={CARDONES_DB:{prepare:()=>({bind:()=>({run:async()=>({success:true,meta:{changes:1}})})})},CARDONES_RECEIPTS:bucket,CARDONES_PRODUCTS:bucket,CARDONES_TESTIMONIALS:bucket} as unknown as CardonesBindings;
 const key='CAR-ABCDEF1234/'+'a'.repeat(32)+'.pdf';
 const pdf=new TextEncoder().encode('%PDF-1.7').buffer;
 await assert.rejects(putPrivate(env,'product',key,pdf));
 await assert.rejects(putPrivate(env,'receipt',key,new Uint8Array([1,2,3]).buffer));
 assert.equal(await putPrivate(env,'receipt',key,pdf),key);assert.equal(count,1);
 assert.equal((await privateDownload(env,'receipt',key)).status,404);
});
