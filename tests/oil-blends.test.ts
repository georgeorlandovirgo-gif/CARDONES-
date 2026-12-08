import {test} from 'node:test';
import assert from 'node:assert/strict';
import {blends,blendAmounts} from '../src/lib/oil-blends';
test('blend amounts conserve total quantity and preserve recipe ratios',()=>{for(const blend of blends){for(const amount of [1,3,5,10]){const [a,b]=blendAmounts(amount,blend.parts);assert.ok(Math.abs(a+b-amount)<1e-10);assert.ok(Math.abs(a/b-blend.parts[0]/blend.parts[1])<1e-10);}}});
test('no essential oils or unverified rosemary dilution recipes are included',()=>{assert.equal(blends.length,5);assert.ok(blends.every(b=>!b.slugs.includes('rosemary-oil')));});

test('published ratios and source labels are preserved',()=>{assert.deepEqual(blends.find(b=>b.id==='moisture-lock')?.parts,[1,2]);assert.deepEqual(blends.find(b=>b.id==='castor-coconut')?.parts,[1,3]);assert.deepEqual(blends.find(b=>b.id==='silky-softness')?.parts,[1,3]);assert.ok(blends.every(b=>b.sources.length>0&&b.kind.length>0&&b.basis.length>0));});
