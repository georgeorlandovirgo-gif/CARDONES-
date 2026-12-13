import {NextRequest,NextResponse} from 'next/server';
import {bindings,d1,rateLimit} from '@/lib/server/cloudflare-store';
import {takeAiSlot} from '@/lib/server/cloudflare-data';
import {sensitive} from '@/lib/customer-care';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const fail=(status:number)=>NextResponse.json({error:'Natural voice unavailable; use device voice.'},{status,headers:{'Cache-Control':'no-store'}});
export async function POST(req:NextRequest){
 if(process.env.CARDONES_AI_FREE_PLAN_CONFIRMED!=='true'||process.env.CARDONES_AI_ENABLED!=='true')return fail(503);
 try{
  if(req.headers.get('origin')!==new URL(process.env.NEXT_PUBLIC_SITE_URL||req.url).origin)return fail(403);
  if(!req.headers.get('content-type')?.includes('application/json'))return fail(415);
  const reader=req.body?.getReader();if(!reader)return fail(400);
  let n=0;const chunks:Uint8Array[]=[];while(true){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>8192){await reader.cancel();return fail(413);}chunks.push(value);}
  const data=JSON.parse(Buffer.concat(chunks).toString('utf8'));const text=typeof data.text==='string'?data.text.trim():'';
  if(!text||text.length>700||sensitive(text))return fail(400);
  await rateLimit(req,'cara-speech');const ai=bindings().AI;if(!ai||!await takeAiSlot(d1()))return fail(429);
  const audio=await ai.run('@cf/deepgram/aura-2-en',{text,speaker:'luna',encoding:'mp3'}) as unknown;
  if(!(audio instanceof ReadableStream))return fail(503);
  return new Response(audio,{headers:{'Content-Type':'audio/mpeg','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
 }catch{return fail(503);}
}
