'use client';
import {useEffect,useRef,useState} from 'react';
// Capture bounded mono PCM, not persistent MediaRecorder files. Use Web Audio to
// produce a known-duration WAV that the server can validate before invoking AI.
export function useCaraCloudVoice(onDraft:(q:string)=>void){
 const [enabled,setEnabled]=useState(false),[state,setState]=useState<'idle'|'requesting'|'recording'|'processing'>('idle'),[notice,setNotice]=useState('');
 const generation=useRef(0),cleanup=useRef<(()=>void)|null>(null),finishRef=useRef<(()=>void)|null>(null),request=useRef<AbortController|null>(null),draft=useRef(onDraft);draft.current=onDraft;
 function cancel(){generation.current++;request.current?.abort();request.current=null;cleanup.current?.();cleanup.current=null;finishRef.current=null;setState('idle');setNotice('');}
 useEffect(()=>{let live=true;fetch('/api/customer-care/transcribe',{cache:'no-store'}).then(r=>r.json()).then(x=>{if(live)setEnabled(x.enabled===true&&Boolean(navigator.mediaDevices?.getUserMedia)&&'AudioContext'in window);}).catch(()=>{});return()=>{live=false;generation.current++;request.current?.abort();cleanup.current?.();};},[]);
 async function start(){
  if(!enabled)return;cancel();setNotice('');setState('requesting');const token=generation.current;
  let stream:MediaStream|undefined,ctx:AudioContext|undefined;
  try{
   stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
   if(token!==generation.current){stream.getTracks().forEach(t=>t.stop());return;}
   ctx=new AudioContext();const context=ctx;const source=context.createMediaStreamSource(stream);const processor=context.createScriptProcessor(4096,1,1);const silent=context.createGain();silent.gain.value=0;
   const samples:number[]=[];let timer:ReturnType<typeof setTimeout>|undefined;let ended=false;let loud=false,lastVoice=0,phase=0;
   const release=()=>{if(timer)clearTimeout(timer);processor.onaudioprocess=null;try{source.disconnect();processor.disconnect();silent.disconnect();}catch{}stream?.getTracks().forEach(t=>t.stop());void context.close().catch(()=>{});};cleanup.current=release;
   const finish=async()=>{if(ended||token!==generation.current)return;ended=true;release();cleanup.current=null;finishRef.current=null;
    if(!loud||samples.length<1600){setState('idle');setNotice('No clear speech detected. Try again or type.');return;}
    const wav=new ArrayBuffer(44+samples.length*2),view=new DataView(wav);const str=(o:number,s:string)=>{for(let i=0;i<s.length;i++)view.setUint8(o+i,s.charCodeAt(i));};
    str(0,'RIFF');view.setUint32(4,wav.byteLength-8,true);str(8,'WAVE');str(12,'fmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);view.setUint32(24,16000,true);view.setUint32(28,32000,true);view.setUint16(32,2,true);view.setUint16(34,16,true);str(36,'data');view.setUint32(40,samples.length*2,true);samples.forEach((s,i)=>view.setInt16(44+i*2,Math.max(-32768,Math.min(32767,Math.round(s*32767))),true));
    setState('processing');const controller=new AbortController();request.current=controller;
    try{const r=await fetch('/api/customer-care/transcribe',{method:'POST',headers:{'Content-Type':'audio/wav','X-Cara-Audio-Consent':'yes'},body:wav,signal:controller.signal});const x=await r.json();if(token!==generation.current)return;if(!r.ok||typeof x.text!=='string')throw Error();draft.current(x.text);setNotice('Review the transcription, then press Send.');}catch{if(token===generation.current)setNotice('Could not transcribe. Try again or type instead.');}finally{if(token===generation.current){request.current=null;setState('idle');}}
   };
   finishRef.current=()=>void finish();processor.onaudioprocess=e=>{if(token!==generation.current||ended)return;const data=e.inputBuffer.getChannelData(0);let power=0;for(let i=0;i<data.length;i++){power+=data[i]*data[i];phase+=16000;if(phase>=context.sampleRate){phase-=context.sampleRate;if(samples.length<320000)samples.push(data[i]);}}const now=performance.now();if(Math.sqrt(power/data.length)>.015){loud=true;lastVoice=now;}if(samples.length>=320000||(loud&&now-lastVoice>1800))void finish();};
   source.connect(processor);processor.connect(silent);silent.connect(context.destination);await context.resume();if(token!==generation.current)return;setState('recording');timer=setTimeout(()=>void finish(),20000);
  }catch{stream?.getTracks().forEach(t=>t.stop());if(ctx&&ctx.state!=='closed')void ctx.close().catch(()=>{});if(token===generation.current){cancel();setNotice('Microphone unavailable. Check permissions or type instead.');}}
 }
 return {enabled,state,notice,start,finish:()=>finishRef.current?.(),cancel};
}
