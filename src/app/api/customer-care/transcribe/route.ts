import {NextRequest,NextResponse} from 'next/server';
import {bindings,d1,rateLimit} from '@/lib/server/cloudflare-store';
import {takeAiSlot} from '@/lib/server/cloudflare-data';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'no-store'}});
// Disabled by default: owner must confirm Cloudflare AI budget before enabling.
// Owner verified Workers Free; fail closed if the free-plan attestation or AI activation is removed.
const cloudAudioApproved=()=>process.env.CARDONES_VOICE_TRANSCRIPTION_ENABLED==='true'&&process.env.CARDONES_AI_FREE_PLAN_CONFIRMED==='true'&&process.env.CARDONES_AI_ENABLED==='true';
export async function GET(){return reply({enabled:cloudAudioApproved()});}
export async function POST(req:NextRequest){
 if(!cloudAudioApproved())return reply({error:'Alternative transcription is not enabled.'},503);
 try{
  if(req.headers.get('origin')!==new URL(process.env.NEXT_PUBLIC_SITE_URL||req.url).origin)return reply({error:'Invalid origin'},403);
  if(req.headers.get('x-cara-audio-consent')!=='yes')return reply({error:'Audio consent required'},403);
  const mime=req.headers.get('content-type')?.split(';')[0];
  if(mime!=='audio/wav')return reply({error:'Unsupported audio'},415);
  await rateLimit(req,'cara-transcription');
  const reader=req.body?.getReader();if(!reader)return reply({error:'No audio'},400);
  const chunks:Uint8Array[]=[];let length=0;
  while(true){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>640044){await reader.cancel();return reply({error:'Recording too long'},413);}chunks.push(value);}
  const audio=Buffer.concat(chunks);if(audio.length<3244||audio.toString('ascii',0,4)!=='RIFF'||audio.toString('ascii',8,16)!=='WAVEfmt '||audio.readUInt32LE(16)!==16||audio.readUInt16LE(20)!==1||audio.readUInt16LE(22)!==1||audio.readUInt32LE(24)!==16000||audio.readUInt32LE(28)!==32000||audio.readUInt16LE(32)!==2||audio.readUInt16LE(34)!==16||audio.toString('ascii',36,40)!=='data'||audio.readUInt32LE(40)!==audio.length-44||audio.readUInt32LE(4)!==audio.length-8||(audio.length-44)%2!==0)return reply({error:'Invalid recording'},400);
  const ai=bindings().AI;if(!ai||!await takeAiSlot(d1()))return reply({error:'Voice limit reached. Please type instead.'},429);
  const result=await ai.run('@cf/openai/whisper-large-v3-turbo',{audio:audio.toString('base64'),task:'transcribe',vad_filter:true,condition_on_previous_text:false,initial_prompt:'Jamaican English and Jamaican Creole conversation about Cardone’s Products, castor oil, coconut oil, jojoba oil, rosemary oil, Hanover and Montego Bay. Preserve the words spoken.'}) as unknown as {text?:unknown};
  const text=typeof result.text==='string'?result.text.trim().slice(0,700):'';
  return text?reply({text}):reply({error:'No speech recognized'},422);
 }catch{return reply({error:'Transcription unavailable. Please type or retry.'},503);}
}
