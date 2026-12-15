import {test} from 'node:test';
import assert from 'node:assert/strict';
import {trackingAlphabet,trackingSecret,normalizeTrackingCode,formatTrackingCode,trackingPath} from '../src/lib/order-status';
test('tracking alphabet uses 32 unambiguous characters',()=>{assert.equal(trackingAlphabet.length,32);assert.equal(new Set(trackingAlphabet).size,32);assert.ok(!/[01IO]/.test(trackingAlphabet));});
test('manual codes normalize and legacy hashes remain compatible',()=>{assert.equal(normalizeTrackingCode(' k7bx-9m4t-w2hp '),'K7BX9M4TW2HP');assert.equal(formatTrackingCode('K7BX9M4TW2HP'),'K7BX-9M4T-W2HP');assert.ok(trackingSecret.test('K7BX9M4TW2HP'));assert.ok(!trackingSecret.test('O7BX9M4TW2HP'));const legacy='ab'.repeat(32);assert.equal(normalizeTrackingCode(legacy.toUpperCase()),legacy);assert.ok(trackingSecret.test(legacy));});
test('personal tracking credentials stay in URL fragment, not query',()=>{const url=new URL(trackingPath('CAR-A7B39F21C4','K7BX-9M4T-W2HP'),'https://cardonesproducts.com');assert.equal(url.search,'');const params=new URLSearchParams(url.hash.slice(1));assert.equal(params.get('reference'),'CAR-A7B39F21C4');assert.equal(params.get('code'),'K7BX9M4TW2HP');});
