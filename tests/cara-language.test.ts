import {test} from 'node:test';
import assert from 'node:assert/strict';
import {jamaicanQuestion,speechText,CARA_REPLY_LANGUAGE,containsPatoisReply} from '../src/lib/cara-language';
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

test('reply language stays Standard English even when Patois is requested',()=>{assert.match(CARA_REPLY_LANGUAGE,/Standard English/);assert.match(CARA_REPLY_LANGUAGE,/even if the customer requests it/);assert.match(CARA_REPLY_LANGUAGE,/Understand Jamaican Patois/);});
for(const reply of ['Mi can help yuh.','Wah gwaan!','Unu can buy di oil.','Nuh worry.','Use a likkle bit.','This oil good fi di hair.','Seh dat again.','Irie!'])test('reject Patois reply: '+reply,()=>assert.equal(containsPatoisReply(reply),true));
for(const reply of ['How may I help you today?','The oil costs J$1,800.','We deliver to Montego Bay, Savanna-la-Mar and Ocho Rios.','Use a small amount on damp hair.','Cardone’s Products is a Jamaican brand.','I am happy to help.','Please check the delivery options.'])test('accept English reply: '+reply,()=>assert.equal(containsPatoisReply(reply),false));
