import {test} from 'node:test';import assert from 'node:assert/strict';import {fetchWithTimeout} from '../src/lib/server/fetch-timeout';
test('Worker-compatible timeout preserves request and cancels stalled fetch',async()=>{
 const ok:typeof fetch=async(_url,init)=>{assert.equal(init?.method,'POST');assert.equal(init?.signal?.aborted,false);return new Response('ok');};
 assert.equal(await (await fetchWithTimeout('https://example.invalid',{method:'POST'},100,ok)).text(),'ok');
 const stalled:typeof fetch=async(_url,init)=>new Promise((_resolve,reject)=>{init?.signal?.addEventListener('abort',()=>reject(Error('aborted')),{once:true});});
 await assert.rejects(fetchWithTimeout('https://example.invalid',{},10,stalled),/aborted/);
});