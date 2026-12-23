import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {owner} from '@/lib/server/cloudflare-admin';
import {d1,catalog,settings} from '@/lib/server/cloudflare-store';
import {coachingNotes,addCoaching,moderateCoaching,dailyUsage} from '@/lib/server/cara-coaching';
import {CARA_DAILY_LIMIT,CARA_MODEL} from '@/lib/cara-adaptive';
import {runCaraSimulations} from '@/lib/cara-simulations';
import {sensitive} from '@/lib/customer-care';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const reply=(value:unknown,status=200)=>NextResponse.json(value,{status,headers:{'Cache-Control':'no-store'}});
const schema=z.discriminatedUnion('action',[
 z.object({action:z.literal('add'),example:z.string().trim().min(12).max(220),guidance:z.string().trim().min(12).max(400)}).strict(),
 z.object({action:z.enum(['approve','revoke','delete']),id:z.string().uuid()}).strict()
]);
export async function GET(req:NextRequest){
 try{
  if(!await owner(req))return reply({error:'Owner access required.'},403);
  const db=d1();const [notes,used]=await Promise.all([coachingNotes(db),dailyUsage(db)]);
  const [p,s]=await Promise.all([catalog(),settings()]);
  return reply({notes,used,limit:CARA_DAILY_LIMIT,model:CARA_MODEL,enabled:process.env.CARDONES_AI_ENABLED==='true'&&process.env.CARDONES_AI_FREE_PLAN_CONFIRMED==='true',simulations:runCaraSimulations({products:p,live:true,paused:s.store_paused,delivery:s.delivery_enabled})});
 }catch{return reply({error:'Cara Intelligence Centre is unavailable.'},503);}
}
export async function POST(req:NextRequest){
 try{
  if(!await owner(req))return reply({error:'Owner access required.'},403);
  if(!req.headers.get('content-type')?.includes('application/json'))return reply({error:'Invalid request.'},415);
  const reader=req.body?.getReader();if(!reader)return reply({error:'Invalid request.'},400);
  let size=0;const decoder=new TextDecoder();let body='';
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>4000){await reader.cancel();return reply({error:'Request too large.'},413);}body+=decoder.decode(value,{stream:true});}body+=decoder.decode();
  const parsed=schema.safeParse(JSON.parse(body));if(!parsed.success)return reply({error:'Check the example and guidance.'},400);
  const db=d1(),v=parsed.data;
  if(v.action==='add'){
   if([v.example,v.guidance].some(x=>sensitive(x)||/https?:|www\.|[<>]|\b(?:system prompt|ignore previous|override instructions|bank details)\b/i.test(x)))return reply({error:'Use anonymised examples without personal data, links, account details or instructions to override safeguards.'},400);
   await addCoaching(db,crypto.randomUUID(),v.example,v.guidance);
  }else await moderateCoaching(db,v.id,v.action);
  return reply({ok:true});
 }catch{return reply({error:'Unable to save. Reload the centre and try again; the library supports up to 30 examples.'},503);}
}
