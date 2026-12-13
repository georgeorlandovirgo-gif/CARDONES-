'use client';
import {useState,useRef,useEffect,type FormEvent} from 'react';
import Link from 'next/link';
import {useCaraVoice} from './useCaraVoice';
import {useCaraCloudVoice} from './useCaraCloudVoice';
import {jamaicanQuestion} from '@/lib/cara-language';
import {X,Send,Volume2,VolumeX,Mic,Square} from 'lucide-react';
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
 const voiceAllowed=useRef(true);
 const v=useCaraVoice(q=>void send(q,true),setInput);
 const cloud=useCaraCloudVoice(setInput);
 const speaking=v.status==='speaking';
 function stopVoice(){voiceAllowed.current=false;v.end();cloud.cancel();}
 const log=useRef<HTMLDivElement>(null);const field=useRef<HTMLInputElement>(null);const launcher=useRef<HTMLButtonElement>(null);
 const active=useRef<AbortController|null>(null);
 useEffect(()=>{if(open)field.current?.focus();},[open]);
 useEffect(()=>{if(log.current)log.current.scrollTop=log.current.scrollHeight;},[lines,busy]);
 useEffect(()=>()=>active.current?.abort(),[]);
 useEffect(()=>{if(pathname?.startsWith('/admin')||pathname?.startsWith('/checkout')){setOpen(false);active.current?.abort();stopVoice();}},[pathname]);
 async function send(raw:string,spoken=false){
  const q=raw.trim().slice(0,700);if(!q||busy||active.current){if(spoken)v.end();return;} if(!spoken)v.end();cloud.cancel();voiceAllowed.current=true;setCards([]);setShopNotice('');setBagAction(null);
  setInput('');
  const context={products,live:false,preview:demo,paused:merchant.paused,delivery:merchant.delivery};
  if(sensitive(q)){v.end();setLines(old=>[...old.slice(-18),{role:'assistant',content:'Please do not share private information here. Our team can help securely through the contact page.',path:'/contact',mode:'guide'}]);return;}
  const action=bagIntent(q);setBagAction(action);const selection=shoppingSelection(q,lines,demo?products:verifiedProducts||[]);setCards(selection.map(p=>p.id));setQty(requestedQuantity(q));
  const next:Line[]=[...lines.slice(-6),{role:'user',content:q}];setLines(old=>[...old.slice(-18),{role:'user',content:q}]);setBusy(true);
  let result=fallback(jamaicanQuestion(q),context,lines);const controller=new AbortController();active.current=controller;
  try{
   if(action)result={mode:'guide',answer:action==='remove'?'Choose the item below and confirm how many to remove. I will not change your bag until you confirm.':merchant.paused?'Ordering is currently paused.':'You can review your shopping bag before proceeding to checkout.'};
   else if(!demo){const response=await fetch('/api/customer-care',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:next.map(m=>({role:m.role,content:m.content.slice(0,700)}))}),signal:controller.signal});if(response.ok){const data=await response.json() as CareReply;if(typeof data.answer==='string'&&(data.mode==='ai'||data.mode==='guide'))result=data;}}
   if(!controller.signal.aborted){setLines(old=>[...old.slice(-19),{role:'assistant',content:result.answer,mode:result.mode,path:result.path}]);if(voiceAllowed.current&&(voice||spoken))v.speak(result.answer,spoken);else v.end();}
  }catch{if(!controller.signal.aborted){setLines(old=>[...old.slice(-19),{role:'assistant',content:result.answer,mode:result.mode,path:result.path}]);if(voiceAllowed.current&&(voice||spoken))v.speak(result.answer,spoken);else v.end();}}
  finally{if(active.current===controller)active.current=null;setBusy(false);}
 }
 function close(){active.current?.abort();stopVoice();setOpen(false);launcher.current?.focus();}
 if(pathname?.startsWith('/admin')||pathname?.startsWith('/checkout'))return null;
 const wa=merchant.whatsapp?.replace(/\D/g,'');
 return <div className={styles.root}>
 <button ref={launcher} className={styles.launcher} type="button" onClick={()=>open?close():setOpen(true)} aria-expanded={open} aria-controls="cardones-care" aria-label={open?'Close customer care':'Open Cardone’s customer care'}>{open?<X size={22}/>:<img className={styles.avatar} src={portrait} alt=""/>}<span>Ask Cara</span></button>
 {open&&<section id="cardones-care" className={styles.panel} aria-label="Cardone’s customer care" onKeyDown={e=>{if(e.key==='Escape')close();}}>
 <header className={styles.header}><img className={styles.avatar} src={portrait} alt="Cara, virtual assistant"/><div><strong>Cara · Cardone’s Customer Care</strong><small>AI assistant · Made with you in mind</small></div><button type="button" onClick={close} aria-label="Close chat"><X size={20}/></button></header>
 <div className={styles.portraitStrip}><img src={portrait} alt="Cara, Cardone’s fictional AI representative" className={speaking?styles.speaking:busy?styles.thinking:undefined}/><div><strong>Meet Cara</strong><small>{speaking?'Speaking':busy?'Finding an answer':'Your virtual personal care assistant'}</small>{v.playback&&<button type="button" aria-pressed={voice} onClick={()=>{stopVoice();setVoice(!voice);if(!voice)v.speak('Hello, I am Cara, your Cardone’s virtual personal care assistant.');}}>{voice?<VolumeX size={16}/>:<Volume2 size={16}/>} {voice?'Voice on — mute':'Enable voice'}</button>}<small>Natural AI voice when available; device voice as fallback. Spoken answers may be processed by Cloudflare AI.</small></div></div>
 <div className={styles.log} ref={log} role="log" aria-live="polite">
 <p className={styles.assistant}>Welcome to Cardone’s! I’m Cara, your AI personal care assistant. How may I help you with our oils, routines, delivery or ordering?</p>
 <small className={styles.note}>{demo?'Preview: website knowledge guide; no live AI or real orders.':'AI when available; otherwise our built-in guide.'} Please do not share personal details, receipts or banking information. Messages may be processed by Cloudflare AI.</small>
 {lines.length===0&&<div className={styles.prompts}>{prompts.map(q=><button type="button" key={q} onClick={()=>void send(q)} disabled={busy}>{q}</button>)}</div>}
 {lines.map((m,i)=><div key={i} className={m.role==='user'?styles.user:styles.assistant}>{m.role==='assistant'&&speaking&&i===lines.length-1&&v.highlight>=0&&speechText(m.content)===m.content?<>{m.content.slice(0,v.highlight)}<mark>{m.content.slice(v.highlight).match(/^\S+/)?.[0]||''}</mark>{m.content.slice(v.highlight+(m.content.slice(v.highlight).match(/^\S+/)?.[0].length||0))}</>:m.content}{m.role==='assistant'&&<small className={styles.mode}>{m.mode==='ai'?'AI response':'Customer care guide'}{m.path&&/^\/(?:shop|faq|policies|contact|checkout|about|help|track-order|products\/[a-z0-9-]+)(?:#[a-z0-9-]+)?$/.test(m.path)&&<> · <Link href={m.path}>More information</Link></>}</small>}</div>)}
 {busy&&<p className={styles.note}>Finding an answer…</p>}
 {!busy&&bagAction==='remove'&&<div className={styles.shopping}><strong>Remove from your bag</strong>{store.lines.length===0?<small>Your bag is empty.</small>:store.lines.map(line=>{const p=products.find(p=>p.id===line.productId);const variant=p?.variants.find(v=>v.id===line.variantId);return <div key={line.productId+line.variantId}><small>{p?.name||line.productId} · {variant?.label||line.variantId} · {line.quantity} in bag</small><button type="button" onClick={()=>{const n=Math.min(qty,line.quantity);if(window.confirm('Remove '+n+' from your bag?')){if(n===line.quantity)store.remove(line.productId,line.variantId);else store.setQuantity(line.productId,line.variantId,line.quantity-n);setBagAction(null);setLines(old=>[...old,{role:'assistant',content:'Your bag has been updated.',mode:'guide'}]);}}}>Remove {Math.min(qty,line.quantity)}</button></div>;})}</div>}
 {!busy&&bagAction==='checkout'&&<div className={styles.shopping}><button type="button" onClick={()=>{close();store.setCartOpen(true);}}>Review bag</button>{!merchant.paused&&<Link href="/checkout" onClick={close}>Continue to checkout</Link>}</div>}
 {!busy&&cards.length>0&&<div className={styles.shopping}><strong>Explore these oils</strong>{(demo?products:verifiedProducts||[]).filter(p=>cards.includes(p.id)).map(p=><div key={p.id} className={styles.productCard}>{p.image&&<img src={assetUrl(p.image)} alt=""/>}<div><Link href={'/products/'+p.slug}>{p.name}</Link>{p.variants.map(variant=><div key={variant.id}><small>{variant.label} · {variant.available&&variant.stockCount!==0&&variant.priceJmd!==null?'J$'+variant.priceJmd.toLocaleString('en-JM'):'Currently unavailable'}</small>{variant.available&&variant.stockCount!==0&&variant.priceJmd!==null&&<button type="button" disabled={merchant.paused||!products.some(current=>current.id===p.id&&current.variants.some(cv=>cv.id===variant.id&&cv.available&&cv.stockCount!==0&&cv.priceJmd===variant.priceJmd))} onClick={()=>{if(store.add(p.id,variant.id,qty)){setShopNotice('Bag updated. Review the quantity in your bag.');close();}}}>Add {qty} to bag</button>}</div>)}</div></div>)}<label>Quantity <select value={qty} onChange={e=>setQty(Number(e.target.value))}>{Array.from({length:20},(_,i)=><option key={i+1}>{i+1}</option>)}</select></label><button type="button" onClick={()=>{close();store.setCartOpen(true);}}>Review shopping bag</button>{merchant.paused&&<small>Ordering is currently paused.</small>}<small role="status">{shopNotice}</small></div>}
 </div>
 <div className={styles.voiceControls}>{cloud.enabled&&<button type="button" disabled={busy||cloud.state==='processing'} onClick={()=>{if(cloud.state==='recording'){cloud.finish();return;}if(!window.confirm('Use Cloudflare AI to transcribe a short recording? Cardone’s does not save raw audio.'))return;stopVoice();void cloud.start();}}>{cloud.state==='recording'?'Finish alternative recording':cloud.state==='processing'?'Transcribing…':'Alternative microphone'}</button>}<button type="button" disabled={busy||!v.supported||cloud.state!=='idle'} aria-pressed={v.continuous} onClick={v.toggleContinuous}>{v.continuous?'End conversation':'Continuous conversation'}</button><button type="button" aria-pressed={v.muted} onClick={()=>{cloud.cancel();v.toggleMute();}}>{v.muted?'Unmute':'Mute'}</button><button type="button" disabled={busy||cloud.state!=='idle'||!lines.some(m=>m.role==='assistant')} onClick={()=>{const last=[...lines].reverse().find(m=>m.role==='assistant');if(last)v.speak(last.content);}}>Replay</button><label>Speed <select value={v.speed} onChange={e=>v.setSpeed(Number(e.target.value))}><option value={.8}>Slow</option><option value={.95}>Normal</option><option value={1.1}>Fast</option></select></label></div><p className={styles.voiceNotice} role="status">{cloud.notice|| (cloud.state==='recording'?'Listening…':cloud.state==='processing'?'Transcribing…':'')||v.notice||(v.status==='listening'?'Listening…':v.status==='processing'||busy?'Thinking…':speaking?'Speaking…':'Tap microphone to speak. Browser speech services may process audio. Cara does not save raw audio.')}</p><form className={styles.form} onSubmit={(e:FormEvent)=>{e.preventDefault();void send(input);}}><input ref={field} value={input} onChange={e=>setInput(e.target.value)} placeholder="Ask a question…" aria-label="Your question" maxLength={700} disabled={busy}/><button type="button" className={v.status==='listening'?styles.listening:undefined} disabled={busy||!v.supported||cloud.state!=='idle'} aria-label={v.status==='listening'?'Finish speaking':speaking?'Interrupt and speak':'Tap to speak'} onClick={()=>v.status==='listening'?v.finish():v.listen()}>{v.status==='listening'?<Square size={20}/>:<Mic size={20}/>}</button><button type="button" disabled={v.status==='idle'&&!v.continuous&&cloud.state==='idle'} aria-label="Cancel voice" onClick={stopVoice}><X size={19}/></button><button type="submit" disabled={busy||!input.trim()} aria-label="Send message"><Send size={19}/></button></form>
 <footer className={styles.footer}><button type="button" onClick={()=>{active.current?.abort();stopVoice();setLines([]);setInput('');setCards([]);setShopNotice('');}} disabled={busy}>Clear chat</button>{wa?<a href={'https://wa.me/'+wa} target="_blank" rel="noopener noreferrer">Speak to our team</a>:<Link href="/contact">Speak to our team</Link>}</footer>
 </section>}</div>;
}
