import {test} from 'node:test';
import assert from 'node:assert/strict';
import {products} from '../src/lib/catalog';
import {adaptivePrompt,adaptiveFacts,interpretAdaptive,relevantCoaching,boundedHistory,CARA_INPUT_BYTES} from '../src/lib/cara-adaptive';
import {authoritativeGuide,fallback} from '../src/lib/customer-care';
import {runCaraSimulations} from '../src/lib/cara-simulations';
const c={products,live:true,paused:false};
test('all no-cost customer simulations pass',()=>{for(const t of runCaraSimulations(c))assert.equal(t.passed,true,t.name);});
test('open consultations are adaptive while known prices and bottle cleaning remain grounded',()=>{
 assert.equal(authoritativeGuide('Which oil is best for damaged hair?',c),null);
 assert.match(fallback('Which oil is best for damaged hair?',c).answer,/What kind of hair concern/);
 assert.match(authoritativeGuide('What is the price of castor oil?',c)!.answer,/1,800/);
 assert.match(authoritativeGuide('How do I remove thick castor oil from a woozy bottle?',c)!.answer,/dishwashing liquid/);
});
test('clarification and direct response use a single checked structured result',()=>{
 const valid=(action:string,confidence:string,answer:string)=>JSON.stringify({intent:'consultation',action,confidence,answer});
 assert.equal(interpretAdaptive(valid('clarify','low','What type of damage are you experiencing?'),'My hair is damaged',c,[])?.mode,'ai');
 assert.equal(interpretAdaptive(valid('answer','high','Use a gentle conditioner and reduce heat.'),'My hair breaks after heat styling',c,[])?.mode,'ai');
 for(const value of ['not JSON',valid('answer','low','Use oil.'),valid('clarify','low','Tell me more.'),valid('answer','high','It cures eczema.'),valid('clarify','low','What type? What size?')])assert.equal(interpretAdaptive(value,'question',c,[]),null);
});
test('coaching notes are selected only after approval and relevance',()=>{
 const approved={id:'a',example:'Hair breakage after relaxing',guidance:'Ask about the timing of chemical processing.',approved:1,created_at:''};
 const pending={...approved,id:'b',guidance:'Pending must never appear.',approved:0};
 const irrelevant={...approved,id:'c',example:'Glass bottle cleaning',guidance:'Not relevant.'};
 const q='My hair has breakage after relaxing';const notes=[approved,pending,irrelevant];
 assert.equal(relevantCoaching(q,[],notes).length,1);
 const prompt=adaptivePrompt(q,[],adaptiveFacts(c,q),notes);
 assert.match(prompt,/timing of chemical processing/);assert.doesNotMatch(prompt,/Pending must never appear|Not relevant/);
 assert.ok(boundedHistory([],prompt,q),'typical adaptive prompt fits budget');
});
test('history budget preserves latest turns and refuses oversized prompts',()=>{
 const history=Array.from({length:10},(_,i)=>({role:i%2?'assistant' as const:'user' as const,content:String(i)+' '.repeat(699)}));
 const bounded=boundedHistory(history,'a'.repeat(CARA_INPUT_BYTES-1500),'new')!;
 assert.ok(bounded.length>0&&bounded.length<10);
 assert.equal(bounded.at(-1)?.content,history.at(-1)?.content);
 assert.equal(boundedHistory([], 'x'.repeat(CARA_INPUT_BYTES),'hi'),null);
});
