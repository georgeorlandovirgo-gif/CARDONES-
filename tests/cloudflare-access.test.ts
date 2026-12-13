import {test} from 'node:test';
import assert from 'node:assert/strict';
import {verifyAccessToken} from '../src/lib/server/cloudflare-access';
test('Access verifier requires a signed, unexpired owner token for the expected application',async()=>{
 const pair=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
 const jwk={...await crypto.subtle.exportKey('jwk',pair.publicKey),kid:'test',alg:'RS256',use:'sig'};
 const config={issuer:'https://example.cloudflareaccess.com',audience:'app-a',email:'owner@example.invalid'};
 const now=1700000000,claims={iss:config.issuer,aud:[config.audience],email:config.email,sub:'owner-id',type:'app',iat:now-1,exp:now+600};
 const enc=(x:unknown)=>Buffer.from(JSON.stringify(x)).toString('base64url');
 async function sign(p:unknown,h:unknown={alg:'RS256',kid:'test'}){
  const data=enc(h)+'.'+enc(p);
  const sig=await crypto.subtle.sign('RSASSA-PKCS1-v1_5',pair.privateKey,new TextEncoder().encode(data));
  return data+'.'+Buffer.from(sig).toString('base64url');
 }
 const load=async()=>[jwk],token=await sign(claims);
 assert.equal((await verifyAccessToken(token,config,load,now))?.id,'owner-id');
 for(const change of [{email:'other@example.invalid'},{aud:['wrong']},{iss:'https://other.cloudflareaccess.com'},{exp:now},{nbf:now+100},{type:'service'},{sub:''}]){
  assert.equal(await verifyAccessToken(await sign({...claims,...change}),config,load,now),null);
 }
 assert.equal(await verifyAccessToken(token.split('.').slice(0,2).join('.')+'.AAAA',config,load,now),null);
 assert.equal(await verifyAccessToken(await sign(claims,{alg:'none',kid:'test'}),config,load,now),null);
 assert.equal(await verifyAccessToken(null,config,load,now),null);
 assert.equal(await verifyAccessToken(token,config,async()=>{throw Error('offline')},now),null);
});
