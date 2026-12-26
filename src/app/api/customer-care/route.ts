import {NextRequest,NextResponse} from 'next/server';
import {catalog,settings,rateLimit,d1,bindings} from '@/lib/server/cloudflare-store';
import {takeAiSlot} from '@/lib/server/cloudflare-data';
import {fallback,privateOrRisky,authoritativeGuide,type CareContext,type CareMessage} from '@/lib/customer-care';
import {contextualQuestion} from '@/lib/care-knowledge';
import {z} from 'zod';
import {jamaicanQuestion} from '@/lib/cara-language';
import {adaptivePrompt,adaptiveFacts,reviewNaturalAnswer,boundedHistory,CARA_MODEL,CARA_OUTPUT_TOKENS} from '@/lib/cara-adaptive';
import {coachingNotes} from '@/lib/server/cara-coaching';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const schema=z.object({messages:z.array(z.object({role:z.enum(['user','assistant']),content:z.string().trim().min(1).max(700)})).min(1).max(11)});
const respond=(v:unknown)=>NextResponse.json(v,{headers:{'Cache-Control':'no-store'}});
export async function POST(req:NextRequest){
 const empty:CareContext={products:[],live:false,paused:true};
 let context=empty;
 try{
  const origin=req.headers.get('origin');
  if(!origin||origin!==new URL(process.env.NEXT_PUBLIC_SITE_URL||req.url).origin)return NextResponse.json({error:'Invalid origin'},{status:403});
  if(!req.headers.get('content-type')?.includes('application/json'))return NextResponse.json({error:'Invalid request'},{status:415});
  const reader=req.body?.getReader();if(!reader)return NextResponse.json({error:'Empty request'},{status:400});
  let size=0;const chunks:Uint8Array[]=[];while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>24000){await reader.cancel();return NextResponse.json({error:'Request too large'},{status:413});}chunks.push(value);}
  const decoder=new TextDecoder();const raw=chunks.map((x,i)=>decoder.decode(x,{stream:i<chunks.length-1})).join('');
  const parsed=schema.safeParse(JSON.parse(raw));if(!parsed.success)return NextResponse.json({error:'Invalid message'},{status:400});
  const messages:CareMessage[]=parsed.data.messages;const last=messages.at(-1)!;if(last.role!=='user')return NextResponse.json({error:'Invalid message'},{status:400});
  const history=messages.slice(0,-1).map(m=>m.role==='user'?{...m,content:jamaicanQuestion(m.content)}:m);const normalized=jamaicanQuestion(last.content);const q=contextualQuestion(normalized,history);
  try{const [p,s]=await Promise.all([catalog(),settings()]);context={products:p,live:true,paused:s.store_paused,delivery:s.delivery_enabled};}catch{}
  const grounded=fallback(normalized,context,history);
  const guide=(reason:string)=>{console.info('Cara diagnostic',reason);return respond(grounded);};
  // Privacy and safety gates and grounded delivery policy bypass the language model.
  if(messages.some(m=>m.role==='user'&&(privateOrRisky(m.content)||privateOrRisky(jamaicanQuestion(m.content)))))return guide('safety_gate');
  const verified=authoritativeGuide(normalized,context,history);if(verified)return respond(verified);
  if(!context.live)return guide('catalogue_unavailable');
  if(process.env.CARDONES_AI_ENABLED!=='true'||process.env.CARDONES_AI_FREE_PLAN_CONFIRMED!=='true')return guide('activation_missing');
  const ai=bindings().AI;if(!ai)return guide('ai_binding_missing');
  try{
   try{await rateLimit(req,'customer-care');}catch{return guide('rate_limit_or_error');}
   const notes=await coachingNotes(d1(),true).catch(()=>[]);
   const system=adaptivePrompt(normalized,history,adaptiveFacts(context,q,history),notes);
   const bounded=boundedHistory(history,system,normalized);
   if(!bounded)return guide('input_budget');
   if(!await takeAiSlot(d1()))return guide('quota_denied');
   const result=await ai.run(CARA_MODEL,{messages:[{role:'system',content:system},...bounded,{role:'user',content:normalized}],max_tokens:CARA_OUTPUT_TOKENS,temperature:0.2});
   const reviewed=reviewNaturalAnswer(result?.response,bounded);
   if(!reviewed)return guide('natural_answer_quality');
   console.info('Cara diagnostic','natural_answer_success');
   return respond(reviewed);
  }catch{return guide('ai_execution_error');}
 }catch{return NextResponse.json({error:'Unable to answer. Please use the customer care guide.'},{status:400});}
}
