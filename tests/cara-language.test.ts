import {test} from 'node:test';
import assert from 'node:assert/strict';
import {jamaicanQuestion,speechText} from '../src/lib/cara-language';
const samples=[
 ['A how much fi di oil?','how much for the oil?'],
 ['Mi deh a Mobay','I am in Montego Bay'],
 ['Unu tek bank transfer?','you take bank transfer?'],
 ['Mi nuh have much money','I do not have much money'],
 ['Mi waan buy two a dem','I want to buy two of them'],
 ['Caster aisle','castor oil'],['Rose Mary aisle','rosemary oil'],['Joe Joe bar','jojoba oil'],['Card owns','Cardone’s'],['More Bay','Montego Bay'],
 ['Sav','Savanna-la-Mar'],['Ochi','Ocho Rios'],['Portie','Port Antonio'],
 ['Seh dat again','repeat that'],['Hol on likkle bit','pause']
];
for(const [input,expected] of samples)test('normalize: '+input,()=>assert.equal(jamaicanQuestion(input),expected));
for(const [input,expected] of samples)for(const suffix of [' 2',' 3',' 20',' J$1800',' not today',' no payment'])test('preserve detail: '+input+suffix,()=>assert.equal(jamaicanQuestion(input+suffix),expected+suffix));
test('speech excludes URLs and markup',()=>assert.equal(speechText('**Hello** https://example.com <b>J$1800</b>'),'Hello  Jamaican dollars 1800'));
