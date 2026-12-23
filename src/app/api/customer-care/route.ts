import {NextRequest,NextResponse} from 'next/server';
import {catalog,settings,rateLimit,d1,bindings} from '@/lib/server/cloudflare-store';
import {takeAiSlot} from '@/lib/server/cloudflare-data';
import {fallback,publicFacts,privateOrRisky,playbookGuide,type CareContext,type CareMessage} from '@/lib/customer-care';
import {contextualQuestion} from '@/lib/care-knowledge';
import {z} from 'zod';
import {jamaicanQuestion} from '@/lib/cara-language';
import {playbookPrompt,reviewCaraAnswer} from '@/lib/cara-playbooks';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const schema=z.object({messages:z.array(z.object({role:z.enum(['user','assistant']),content:z.string().trim().min(1).max(700)})).min(1).max(7)});
const respond=(v:unknown)=>NextResponse.json(v,{headers:{'Cache-Control':'no-store'}});
export async function POST(req:NextRequest){
 const empty:CareContext={products:[],live:false,paused:true};
 let context=empty;
 try{
  const origin=req.headers.get('origin');
  if(!origin||origin!==new URL(process.env.NEXT_PUBLIC_SITE_URL||req.url).origin)return NextResponse.json({error:'Invalid origin'},{status:403});
  if(!req.headers.get('content-type')?.includes('application/json'))return NextResponse.json({error:'Invalid request'},{status:415});
  const reader=req.body?.getReader();if(!reader)return NextResponse.json({error:'Empty request'},{status:400});
  let size=0;const chunks:Uint8Array[]=[];while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>12000){await reader.cancel();return NextResponse.json({error:'Request too large'},{status:413});}chunks.push(value);}
  const decoder=new TextDecoder();const raw=chunks.map((x,i)=>decoder.decode(x,{stream:i<chunks.length-1})).join('');
  const parsed=schema.safeParse(JSON.parse(raw));if(!parsed.success)return NextResponse.json({error:'Invalid message'},{status:400});
  const messages:CareMessage[]=parsed.data.messages;const last=messages.at(-1)!;if(last.role!=='user')return NextResponse.json({error:'Invalid message'},{status:400});
  const history=messages.slice(0,-1).map(m=>m.role==='user'?{...m,content:jamaicanQuestion(m.content)}:m);const normalized=jamaicanQuestion(last.content);const q=contextualQuestion(normalized,history);
  try{const [p,s]=await Promise.all([catalog(),settings()]);context={products:p,live:true,paused:s.store_paused,delivery:s.delivery_enabled};}catch{}
  const grounded=fallback(normalized,context,history);
  const guide=(reason:string)=>{console.info('Cara diagnostic',reason);return respond(grounded);};
  // Privacy and safety gates and grounded delivery policy bypass the language model.
  if(messages.some(m=>m.role==='user'&&(privateOrRisky(m.content)||privateOrRisky(jamaicanQuestion(m.content)))))return guide('safety_gate');
  const verified=playbookGuide(normalized,context,history);if(verified)return respond(verified);
  if(!context.live)return guide('catalogue_unavailable');
  if(process.env.CARDONES_AI_ENABLED!=='true'||process.env.CARDONES_AI_FREE_PLAN_CONFIRMED!=='true')return guide('activation_missing');
  const ai=bindings().AI;if(!ai)return guide('ai_binding_missing');
  try{
   try{await rateLimit(req,'customer-care');}catch{return guide('rate_limit_or_error');}
   if(!await takeAiSlot(d1()))return guide('quota_denied');
   const facts=publicFacts(context,q);
   const system=playbookPrompt(normalized,history,facts);
   const result=await ai.run('@cf/meta/llama-3.1-8b-instruct-fp8-fast',{messages:[{role:'system',content:system},...history,{role:'user',content:normalized}],max_tokens:240,temperature:0.2});
   const reviewed=reviewCaraAnswer(result?.response);
   if(!reviewed.ok)return guide('quality_'+reviewed.reason);
   console.info('Cara diagnostic','ai_success');
   return respond({answer:reviewed.answer,mode:'ai'});
  }catch{return guide('ai_execution_error');}
 }catch{return NextResponse.json({error:'Unable to answer. Please use the customer care guide.'},{status:400});}
}
