import {test} from 'node:test';
import assert from 'node:assert/strict';
import {blends,blendAmounts,rosemaryAmounts,rosemaryVolumes} from '../src/lib/oil-blends';
test('blend amounts conserve total quantity and preserve recipe ratios',()=>{for(const blend of blends){for(const amount of [1,3,5,10]){const [a,b]=blendAmounts(amount,blend.parts);assert.ok(Math.abs(a+b-amount)<1e-10);assert.ok(Math.abs(a/b-blend.parts[0]/blend.parts[1])<1e-10);}}});
test('ordinary carrier-oil recipes exclude essential oils',()=>{assert.equal(blends.length,5);assert.ok(blends.every(b=>!b.slugs.includes('rosemary-oil')));});

test('published ratios and source labels are preserved',()=>{assert.deepEqual(blends.find(b=>b.id==='moisture-lock')?.parts,[1,2]);assert.deepEqual(blends.find(b=>b.id==='castor-coconut')?.parts,[1,3]);assert.deepEqual(blends.find(b=>b.id==='silky-softness')?.parts,[1,3]);assert.ok(blends.every(b=>b.sources.length>0&&b.kind.length>0&&b.basis.length>0));});

test('dedicated rosemary calculator is fixed at one percent',()=>{for(const volume of rosemaryVolumes){const [essential,carrier]=rosemaryAmounts(volume);assert.ok(Math.abs(essential/volume-.01)<1e-10);assert.ok(Math.abs(essential+carrier-volume)<1e-10);}assert.deepEqual(rosemaryAmounts(10),[0.1,9.9]);assert.throws(()=>rosemaryAmounts(0));assert.throws(()=>rosemaryAmounts(100));});
