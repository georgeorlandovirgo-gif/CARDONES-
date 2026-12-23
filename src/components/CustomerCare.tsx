'use client';
import {useState,useRef,useEffect,type FormEvent,type CSSProperties} from 'react';
import Link from 'next/link';
import {useCaraVoice} from './useCaraVoice';
import {useCaraCloudVoice} from './useCaraCloudVoice';
import {jamaicanQuestion} from '@/lib/cara-language';
import {X,Send,Volume2,VolumeX,Mic,Square,Settings,MoreVertical,RotateCcw,Info,Trash2,MessageCircle,ChevronRight} from 'lucide-react';
import {useCatalog} from './CatalogProvider';
import {useStore} from './StoreProvider';
import {shoppingSelection,requestedQuantity,bagIntent} from '@/lib/cara-shopping';
import {speechText} from '@/lib/cara-language';
import {useMerchant} from './MerchantProvider';
import {fallback,sensitive,type CareReply,type CareMessage} from '@/lib/customer-care';
import styles from './customer-care.module.css';
import {usePathname} from 'next/navigation';
import {assetUrl} from '@/lib/asset-url';
const portrait=assetUrl('/images/cara-portrait.webp');
const demo=process.env.NEXT_PUBLIC_STORE_DEMO==='1';
const prompts=['Which oil is suitable for dry hair?','Learn about each oil','What are my delivery options?','How do I place an order?'];
type Line=CareMessage&{path?:string;mode?:CareReply['mode']};
export function CustomerCare(){
 const pathname=usePathname();const products=useCatalog();const merchant=useMerchant();const store=useStore();
 const [open,setOpen]=useState(false),[input,setInput]=useState(''),[lines,setLines]=useState<Line[]>([]),[busy,setBusy]=useState(false);
 const [verifiedProducts,setVerifiedProducts]=useState<typeof products|null>(null);
 useEffect(()=>{if(!open||demo)return;let live=true;setVerifiedProducts(null);fetch('/api/catalog',{cache:'no-store'}).then(r=>r.ok?r.json():Promise.reject()).then(x=>{if(live&&Array.isArray(x.products))setVerifiedProducts(x.products);}).catch(()=>{});return()=>{live=false;};},[open]);
 const [voice,setVoice]=useState(false),[cards,setCards]=useState<string[]>([]),[qty,setQty]=useState(1),[shopNotice,setShopNotice]=useState(''),[bagAction,setBagAction]=useState<'remove'|'checkout'|null>(null);
 const [menu,setMenu]=useState<'voice'|'more'|null>(null),[micMode,setMicMode]=useState<'browser'|'cloud'>('browser'),[viewport,setViewport]=useState<{height:number;top:number}|null>(null),[replayIndex,setReplayIndex]=useState<number|null>(null);
 const voiceConsent=useRef({browser:false,cloud:false}),wasOpen=useRef(false);
 const voiceAllowed=useRef(true);
 const v=useCaraVoice(q=>void send(q,true),setInput);
 const cloud=useCaraCloudVoice(setInput);
 const speaking=v.status==='speaking';
 const recording=v.status==='listening'||cloud.state==='recording';
 const transcribing=cloud.state==='processing'||cloud.state==='requesting';
 const useCloud=cloud.enabled&&(micMode==='cloud'||!v.supported);
 const activity=busy?'Thinking…':recording?'Listening…':cloud.state==='requesting'?'Waiting for microphone…':transcribing?'Transcribing…':speaking?'Speaking…':v.continuous?'Conversation mode on':'';
 const voiceNotice=useCloud?cloud.notice:v.notice;
 function consent(kind:'browser'|'cloud'){
  if(voiceConsent.current[kind])return true;
  const accepted=window.confirm(kind==='cloud'?'Use Cloudflare AI to transcribe your voice? Cardone’s does not save raw audio. Avoid sharing personal or payment information.':'Allow your browser’s speech service to process your voice? Cardone’s does not save raw audio. Avoid sharing personal or payment information.');
  if(accepted)voiceConsent.current[kind]=true;return accepted;
 }
 function startMic(){
  if(busy||transcribing)return;
  if(recording){if(cloud.state==='recording')cloud.finish();else v.finish();return;}
  if(useCloud){if(!consent('cloud'))return;stopVoice();if(!v.muted)setVoice(true);setMenu(null);void cloud.start();}
  else if(v.supported&&consent('browser')){cloud.cancel();if(!v.muted)setVoice(true);setMenu(null);setReplayIndex(null);v.listen();}
 }
 function toggleVoice(){if((voice||speaking)&&!v.muted){stopVoice();v.toggleMute();setVoice(false);}else{if(v.muted)v.toggleMute();setVoice(true);}}
 function replay(text:string,index:number){stopVoice();setReplayIndex(index);v.speak(text);}
 function stopActivity(){active.current?.abort();stopVoice();v.clearNotice();setMenu(null);if(busy){setCards([]);setBagAction(null);}}

 function stopVoice(){voiceAllowed.current=false;v.end();cloud.cancel();}
 const log=useRef<HTMLDivElement>(null);const field=useRef<HTMLInputElement>(null);const launcher=useRef<HTMLButtonElement>(null);
 const active=useRef<AbortController|null>(null);
 useEffect(()=>{if(open){wasOpen.current=true;if(!window.matchMedia('(pointer: coarse)').matches)field.current?.focus({preventScroll:true});else document.getElementById('cara-close')?.focus({preventScroll:true});}else if(wasOpen.current){wasOpen.current=false;launcher.current?.focus({preventScroll:true});}},[open]);
 useEffect(()=>{if(!open)return;const vv=window.visualViewport;const update=()=>setViewport({height:vv?.height??window.innerHeight,top:vv?.offsetTop??0});update();vv?.addEventListener('resize',update);vv?.addEventListener('scroll',update);window.addEventListener('resize',update);return()=>{vv?.removeEventListener('resize',update);vv?.removeEventListener('scroll',update);window.removeEventListener('resize',update);};},[open]);
 useEffect(()=>{if(log.current)log.current.scrollTop=log.current.scrollHeight;},[lines,busy,viewport?.height]);
 useEffect(()=>{if(!open)return;const mark=log.current?.querySelector('mark');if(speaking&&mark)mark.scrollIntoView({block:'nearest',inline:'nearest'});},[v.highlight,speaking,open]);
 useEffect(()=>()=>active.current?.abort(),[]);
 useEffect(()=>{if(pathname?.startsWith('/admin')||pathname?.startsWith('/checkout')){setOpen(false);active.current?.abort();stopVoice();}},[pathname]);
 async function send(raw:string,spoken=false){
  const q=raw.trim().slice(0,700);if(!q||busy||active.current){if(spoken)v.end();return;} if(!spoken)v.end();cloud.cancel();voiceAllowed.current=true;setCards([]);setShopNotice('');setBagAction(null);
  setInput('');v.clearNotice();setMenu(null);setReplayIndex(null);
  const context={products,live:false,preview:demo,paused:merchant.paused,delivery:merchant.delivery};
  if(sensitive(q)){v.end();setLines(old=>[...old.slice(-18),{role:'assistant',content:'Please do not share private information here. Our team can help securely through the contact page.',path:'/contact',mode:'guide'}]);return;}
  const action=bagIntent(q);setBagAction(action);const selection=shoppingSelection(q,lines,demo?products:verifiedProducts||[]);setCards(selection.map(p=>p.id));setQty(requestedQuantity(q));
  const next:Line[]=[...lines.slice(-10),{role:'user',content:q}];setLines(old=>[...old.slice(-18),{role:'user',content:q}]);setBusy(true);
  let result=fallback(jamaicanQuestion(q),context,lines);const controller=new AbortController();active.current=controller;
  try{
   if(action)result={mode:'guide',answer:action==='remove'?'Choose the item below and confirm how many to remove. I will not change your bag until you confirm.':merchant.paused?'Ordering is currently paused.':'You can review your shopping bag before proceeding to checkout.'};
   else if(!demo){const response=await fetch('/api/customer-care',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:next.map(m=>({role:m.role,content:m.content.slice(0,700)}))}),signal:controller.signal});if(response.ok){const data=await response.json() as CareReply;if(typeof data.answer==='string'&&(data.mode==='ai'||data.mode==='guide'))result=data;}}
   if(!controller.signal.aborted){setLines(old=>[...old.slice(-19),{role:'assistant',content:result.answer,mode:result.mode,path:result.path}]);if(voiceAllowed.current&&(voice||spoken))v.speak(result.answer,spoken);else v.end();}
  }catch{if(!controller.signal.aborted){setLines(old=>[...old.slice(-19),{role:'assistant',content:result.answer,mode:result.mode,path:result.path}]);if(voiceAllowed.current&&(voice||spoken))v.speak(result.answer,spoken);else v.end();}}
  finally{if(active.current===controller)active.current=null;setBusy(false);}
 }
 function close(){active.current?.abort();stopVoice();setMenu(null);setOpen(false);}
 function clearChat(){if(lines.length&&!window.confirm('Clear this conversation?'))return;active.current?.abort();stopVoice();setLines([]);setInput('');setCards([]);setShopNotice('');setBagAction(null);v.clearNotice();setMenu(null);setReplayIndex(null);}

 if(pathname?.startsWith('/admin')||pathname?.startsWith('/checkout'))return null;
 const wa=merchant.whatsapp?.replace(/\D/g,'');
 return <div className={styles.root}>
 {!open&&<button ref={launcher} className={styles.launcher} type="button" onClick={()=>setOpen(true)} aria-expanded={false} aria-controls="cardones-care" aria-label="Open Cardone’s customer care"><img className={styles.avatar} src={portrait} alt=""/><span>Ask Cara</span></button>}
 {open&&<section id="cardones-care" className={styles.panel} style={viewport?({'--cara-vh':viewport.height+'px','--cara-vtop':viewport.top+'px'} as CSSProperties):undefined} aria-label="Cardone’s customer care" onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();if(menu)setMenu(null);else close();}}}>
 <header className={styles.header}><img className={styles.avatar} src={portrait} alt=""/><div className={styles.identity}><strong>Cara</strong><small>Cardone’s AI assistant</small></div><div className={styles.headerActions}>
 {v.playback&&<button type="button" aria-label={voice&&!v.muted?'Mute spoken answers':'Enable automatic spoken answers'} aria-pressed={voice&&!v.muted} title={voice&&!v.muted?'Mute':'Voice on'} onClick={toggleVoice}>{voice&&!v.muted?<Volume2 size={19}/>:<VolumeX size={19}/>}</button>}
 <button type="button" aria-label="Voice settings" aria-expanded={menu==='voice'} aria-controls="cara-voice-settings" title="Voice settings" onClick={()=>setMenu(menu==='voice'?null:'voice')}><Settings size={19}/></button>
 <button type="button" aria-label="More options" aria-expanded={menu==='more'} aria-controls="cara-more-options" title="More options" onClick={()=>setMenu(menu==='more'?null:'more')}><MoreVertical size={20}/></button>
 <button id="cara-close" type="button" onClick={close} aria-label="Close chat" title="Close chat"><X size={21}/></button></div></header>
 {menu==='voice'&&<div className={styles.overlay} id="cara-voice-settings" aria-label="Voice settings">
 <div className={styles.overlayTitle}><strong>Voice settings</strong><button type="button" onClick={()=>setMenu(null)} aria-label="Close voice settings"><X size={18}/></button></div>
 <label>Microphone<select value={useCloud?'cloud':'browser'} disabled={recording||transcribing||busy} onChange={e=>{stopVoice();setMicMode(e.target.value as 'browser'|'cloud');}}><option value="browser" disabled={!v.supported}>Browser microphone</option>{cloud.enabled&&<option value="cloud">Alternative microphone (Cloudflare)</option>}</select></label>
 <button type="button" className={styles.settingRow} disabled={busy||!v.supported||cloud.state!=='idle'||(!v.continuous&&recording)} aria-pressed={v.continuous} onClick={()=>{if(!v.continuous&&!consent('browser'))return;if(v.muted)v.toggleMute();setVoice(true);setMicMode('browser');v.toggleContinuous();setMenu(null);}}><span>Continuous conversation<small>Uses the browser microphone</small></span><span className={styles.switchState}>{v.continuous?'On':'Off'}</span></button>
 <label>Speaking speed<select value={v.speed} onChange={e=>v.setSpeed(Number(e.target.value))}><option value={.8}>Slow</option><option value={.95}>Normal</option><option value={1.1}>Fast</option></select></label>
 <details><summary><Info size={15}/> Voice & privacy</summary><p>Browser speech services or Cloudflare AI may process your voice, depending on the microphone selected. Cardone’s does not save raw audio. Voice playback depends on local browser voices. You can type instead at any time.</p></details></div>}
 {menu==='more'&&<div className={styles.overlay} id="cara-more-options" aria-label="More options"><div className={styles.overlayTitle}><strong>More options</strong><button type="button" onClick={()=>setMenu(null)} aria-label="Close more options"><X size={18}/></button></div><button type="button" onClick={clearChat} disabled={busy}><Trash2 size={17}/> Clear chat</button>{wa?<a href={'https://wa.me/'+wa} target="_blank" rel="noopener noreferrer" onClick={close}><MessageCircle size={17}/> WhatsApp our team <ChevronRight size={15}/></a>:<Link href="/contact" onClick={close}><MessageCircle size={17}/> Speak to our team <ChevronRight size={15}/></Link>}<details><summary><Info size={15}/> About Cara & privacy</summary><p>Cara is an AI assistant and may use the built-in customer care guide. Messages may be processed by Cloudflare AI. Do not share personal details, receipts or banking information.</p></details></div>}
 <div className={styles.log} ref={log} role="log" aria-live="polite">
 <p className={styles.assistant}>Welcome to Cardone’s! I’m Cara, your AI personal care assistant. How may I help you with our oils, routines, delivery or ordering?</p>
 {demo&&<small className={styles.note}>Preview only · No real orders or payments.</small>}
 {lines.length===0&&<small className={styles.note}>Messages may be processed by Cloudflare AI. Please keep personal and payment details out of the chat.</small>}
 {lines.length===0&&<div className={styles.prompts}>{prompts.map(q=><button type="button" key={q} onClick={()=>void send(q)} disabled={busy}>{q}</button>)}</div>}
 {lines.map((m,i)=><div key={i} className={m.role==='user'?styles.user:styles.assistant}>{m.role==='assistant'&&speaking&&i===(replayIndex??lines.length-1)&&v.highlight>=0&&speechText(m.content)===m.content?<>{m.content.slice(0,v.highlight)}<mark>{m.content.slice(v.highlight).match(/^\S+/)?.[0]||''}</mark>{m.content.slice(v.highlight+(m.content.slice(v.highlight).match(/^\S+/)?.[0].length||0))}</>:m.content}{m.role==='assistant'&&<div className={styles.messageActions}><small className={styles.mode}>{m.mode==='ai'?'AI response':'Customer care guide'}{m.path&&/^\/(?:shop|faq|policies|contact|checkout|about|help|track-order|products\/[a-z0-9-]+)(?:#[a-z0-9-]+)?$/.test(m.path)&&<> · <Link href={m.path}>More information</Link></>}</small>{v.playback&&<button type="button" className={styles.replay} title="Read response aloud" aria-label={'Read response '+(i+1)+' aloud'} disabled={busy||recording||transcribing||v.muted} onClick={()=>replay(m.content,i)}><RotateCcw size={15}/></button>}</div>}</div>)}
 
 {!busy&&bagAction==='remove'&&<div className={styles.shopping}><strong>Remove from your bag</strong>{store.lines.length===0?<small>Your bag is empty.</small>:store.lines.map(line=>{const p=products.find(p=>p.id===line.productId);const variant=p?.variants.find(v=>v.id===line.variantId);return <div key={line.productId+line.variantId}><small>{p?.name||line.productId} · {variant?.label||line.variantId} · {line.quantity} in bag</small><button type="button" onClick={()=>{const n=Math.min(qty,line.quantity);if(window.confirm('Remove '+n+' from your bag?')){if(n===line.quantity)store.remove(line.productId,line.variantId);else store.setQuantity(line.productId,line.variantId,line.quantity-n);setBagAction(null);setLines(old=>[...old,{role:'assistant',content:'Your bag has been updated.',mode:'guide'}]);}}}>Remove {Math.min(qty,line.quantity)}</button></div>;})}</div>}
 {!busy&&bagAction==='checkout'&&<div className={styles.shopping}><button type="button" onClick={()=>{close();store.setCartOpen(true);}}>Review bag</button>{!merchant.paused&&<Link href="/checkout" onClick={close}>Continue to checkout</Link>}</div>}
 {!busy&&cards.length>0&&<div className={styles.shopping}><strong>Explore these oils</strong>{(demo?products:verifiedProducts||[]).filter(p=>cards.includes(p.id)).map(p=><div key={p.id} className={styles.productCard}>{p.image&&<img src={assetUrl(p.image)} alt=""/>}<div><Link href={'/products/'+p.slug}>{p.name}</Link>{p.variants.map(variant=><div key={variant.id}><small>{variant.label} · {variant.available&&variant.stockCount!==0&&variant.priceJmd!==null?'J$'+variant.priceJmd.toLocaleString('en-JM'):'Currently unavailable'}</small>{variant.available&&variant.stockCount!==0&&variant.priceJmd!==null&&<button type="button" disabled={merchant.paused||!products.some(current=>current.id===p.id&&current.variants.some(cv=>cv.id===variant.id&&cv.available&&cv.stockCount!==0&&cv.priceJmd===variant.priceJmd))} onClick={()=>{if(store.add(p.id,variant.id,qty)){setShopNotice('Bag updated. Review the quantity in your bag.');close();}}}>Add {qty} to bag</button>}</div>)}</div></div>)}<label>Quantity <select value={qty} onChange={e=>setQty(Number(e.target.value))}>{Array.from({length:20},(_,i)=><option key={i+1}>{i+1}</option>)}</select></label><button type="button" onClick={()=>{close();store.setCartOpen(true);}}>Review shopping bag</button>{merchant.paused&&<small>Ordering is currently paused.</small>}<small role="status">{shopNotice}</small></div>}
 </div>
 {(activity||voiceNotice)&&<div className={styles.activity} role="status">{activity&&<span className={styles.activityDot}/>}<span>{activity||voiceNotice}</span>{(!busy&&(transcribing||speaking||v.continuous||recording))&&<button type="button" onClick={stopActivity} aria-label="Stop current activity">Stop</button>}</div>}
 <form className={styles.form} onSubmit={(e:FormEvent)=>{e.preventDefault();void send(input);}}>
 <input ref={field} value={input} onChange={e=>setInput(e.target.value)} placeholder="Ask Cara…" aria-label="Your question" maxLength={700} disabled={busy||recording||transcribing}/>
 <button type="button" className={recording?styles.listening:styles.mic} disabled={busy||transcribing||(!v.supported&&!cloud.enabled)} aria-label={recording?'Finish recording':speaking?'Interrupt and speak':'Tap to speak'} title={recording?'Finish recording':'Tap to speak'} onClick={startMic}>{recording?<Square size={19}/>:<Mic size={21}/>}</button>
 {busy?<button type="button" onClick={stopActivity} aria-label="Stop response"><Square size={19}/></button>:<button type="submit" disabled={!input.trim()||recording||transcribing} aria-label="Send message"><Send size={19}/></button>}
 </form>
 </section>}</div>;
}
