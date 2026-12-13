'use client';
import {useEffect,useRef,useState} from 'react';
import {speechText} from '@/lib/cara-language';
type Recognition={lang:string;continuous:boolean;interimResults:boolean;start:()=>void;stop:()=>void;abort:()=>void;onresult:((e:{results:ArrayLike<{isFinal:boolean;0:{transcript:string;confidence:number}}>})=>void)|null;onend:(()=>void)|null;onerror:((e:{error:string})=>void)|null};
type Status='idle'|'listening'|'processing'|'speaking';
export function useCaraVoice(onQuestion:(q:string)=>void,onDraft:(q:string)=>void){
 const [status,setStatus]=useState<Status>('idle'),[supported,setSupported]=useState(false),[playback,setPlayback]=useState(false),[continuous,setContinuous]=useState(false),[muted,setMuted]=useState(false),[speed,setSpeed]=useState(.95),[notice,setNotice]=useState(''),[highlight,setHighlight]=useState(-1);
 const audioRef=useRef<HTMLAudioElement|null>(null),audioUrl=useRef<string|null>(null),speechRequest=useRef<AbortController|null>(null),cached=useRef<{text:string;blob:Blob}|null>(null);
 function releaseAudio(){speechRequest.current?.abort();speechRequest.current=null;if(audioRef.current){audioRef.current.onended=null;audioRef.current.onerror=null;audioRef.current.pause();audioRef.current.removeAttribute('src');audioRef.current.load();audioRef.current=null;}if(audioUrl.current){URL.revokeObjectURL(audioUrl.current);audioUrl.current=null;}}
 const recognition=useRef<Recognition|null>(null),timer=useRef<ReturnType<typeof setTimeout>|null>(null),session=useRef(0),loop=useRef(false),mute=useRef(false),draft=useRef(''),question=useRef(onQuestion),edit=useRef(onDraft);
 question.current=onQuestion;edit.current=onDraft;
 function clearTimer(){if(timer.current)clearTimeout(timer.current);timer.current=null;}
 function stop(){session.current++;clearTimer();releaseAudio();recognition.current?.abort();recognition.current=null;window.speechSynthesis?.cancel();setStatus('idle');setHighlight(-1);}
 function end(){loop.current=false;setContinuous(false);stop();}
 useEffect(()=>{const w=window as unknown as {SpeechRecognition?:unknown;webkitSpeechRecognition?:unknown};setSupported(Boolean(w.SpeechRecognition||w.webkitSpeechRecognition));setPlayback('Audio'in window||'speechSynthesis'in window);return ()=>{session.current++;clearTimer();releaseAudio();recognition.current?.abort();window.speechSynthesis?.cancel();};},[]);
 function listen(retry=false){
  stop();setNotice('');draft.current='';const w=window as unknown as {SpeechRecognition?:new()=>Recognition;webkitSpeechRecognition?:new()=>Recognition};const C=w.SpeechRecognition||w.webkitSpeechRecognition;if(!C){end();setNotice('Voice input is not supported in this browser. Please type or use the alternative microphone if available.');return;}
  const token=session.current;const r=new C();recognition.current=r;r.lang=retry?'en-GB':'en-JM';r.continuous=false;r.interimResults=true;let final=false,confidence=0,failed=false;
  r.onresult=e=>{if(token!==session.current)return;draft.current=Array.from(e.results).map(x=>x[0].transcript).join(' ').trim();final=Array.from(e.results).every(x=>x.isFinal);confidence=e.results[e.results.length-1]?.[0].confidence??0;edit.current(draft.current);};
  r.onerror=e=>{if(token!==session.current)return;failed=true;if(e.error==='language-not-supported'&&!retry){listen(true);return;}setNotice(e.error==='not-allowed'?'Microphone permission denied. Allow microphone access in your browser settings or type instead.':'Voice recognition unavailable. Try again or type your question.');loop.current=false;setContinuous(false);};
  r.onend=()=>{if(token!==session.current)return;clearTimer();recognition.current=null;setStatus('idle');if(failed)return;const q=draft.current.trim();if(final&&q&&confidence>=.55){setStatus('processing');question.current(q);}else{loop.current=false;setContinuous(false);setNotice(q?'Check the transcription, then press Send.':'No speech detected. Tap the microphone to try again.');}};
  try{r.start();setStatus('listening');timer.current=setTimeout(()=>r.stop(),20000);}catch{setNotice('Could not start microphone. Please type or try again.');end();}
 }
 function localSpeak(text:string,resume=false){
  stop();if(mute.current||!('speechSynthesis'in window)){end();return;}
  const token=session.current;const u=new SpeechSynthesisUtterance(speechText(text));const voices=window.speechSynthesis.getVoices().filter(v=>v.localService);const preferred=voices.find(v=>v.lang.toLowerCase()==='en-jm')||voices.find(v=>v.lang.toLowerCase()==='en-gb')||voices.find(v=>v.lang.startsWith('en'));if(!preferred){setNotice('No local English voice available. Read the written answer.');end();return;}
  u.voice=preferred;u.lang=preferred.lang;u.rate=speed;u.onstart=()=>{if(token===session.current)setStatus('speaking');};u.onboundary=e=>{if(token===session.current)setHighlight(e.charIndex);};u.onend=()=>{if(token!==session.current)return;clearTimer();setStatus('idle');setHighlight(-1);if(resume&&loop.current)listen();};u.onerror=()=>{if(token===session.current){end();setNotice('Voice playback is unavailable. The written answer is still available.');}};timer.current=setTimeout(()=>{if(token===session.current){end();setNotice('Voice playback timed out. You can replay the answer.');}},90000);window.speechSynthesis.speak(u);
 }

 async function speak(text:string,resume=false){
  stop();setNotice('');if(mute.current){end();return;}
  const clean=speechText(text);
  if(!clean||clean.length>700||process.env.NEXT_PUBLIC_STORE_DEMO==='1'){localSpeak(text,resume);return;}
  const token=session.current;const controller=new AbortController();speechRequest.current=controller;setStatus('processing');
  timer.current=setTimeout(()=>controller.abort(),8000);
  try{
   let blob=cached.current?.text===clean?cached.current.blob:null;
   if(!blob){const r=await fetch('/api/customer-care/speak',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:clean}),signal:controller.signal});if(!r.ok||!r.headers.get('content-type')?.includes('audio/mpeg'))throw Error();blob=await r.blob();if(!blob.size||blob.size>2000000)throw Error();}
   if(token!==session.current)return;clearTimer();cached.current={text:clean,blob};
   const url=URL.createObjectURL(blob);audioUrl.current=url;const player=new Audio(url);audioRef.current=player;player.playbackRate=speed;
   player.onended=()=>{if(token!==session.current)return;clearTimer();releaseAudio();setStatus('idle');if(resume&&loop.current)listen();};
   player.onerror=()=>{if(token===session.current)localSpeak(text,resume);};
   await player.play();if(token!==session.current)return;setStatus('speaking');timer.current=setTimeout(()=>{if(token===session.current)end();},90000);
  }catch{if(token===session.current){setNotice('Natural voice unavailable; using device voice.');localSpeak(text,resume);}}
 }
 function toggleContinuous(){if(loop.current){end();return;}loop.current=true;setContinuous(true);listen();}
 function toggleMute(){mute.current=!mute.current;setMuted(mute.current);if(mute.current)end();}
 return {status,supported,playback,continuous,muted,speed,setSpeed,notice,highlight,listen,finish:()=>recognition.current?.stop(),end,speak,toggleContinuous,toggleMute};
}
