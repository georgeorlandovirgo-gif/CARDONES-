'use client';
import {useState,useRef,useEffect,type FormEvent} from 'react';
import Link from 'next/link';
import {MessageCircle,X,Send,Leaf} from 'lucide-react';
import {useCatalog} from './CatalogProvider';
import {useMerchant} from './MerchantProvider';
import {fallback,sensitive,type CareReply,type CareMessage} from '@/lib/customer-care';
import styles from './customer-care.module.css';
import {usePathname} from 'next/navigation';
const demo=process.env.NEXT_PUBLIC_STORE_DEMO==='1';
const prompts=['Which oil is suitable for dry hair?','How much is castor oil?','What are my delivery options?','How do I place an order?'];
type Line=CareMessage&{path?:string;mode?:CareReply['mode']};
export function CustomerCare(){
 const pathname=usePathname();const products=useCatalog();const merchant=useMerchant();
 const [open,setOpen]=useState(false),[input,setInput]=useState(''),[lines,setLines]=useState<Line[]>([]),[busy,setBusy]=useState(false);
 const log=useRef<HTMLDivElement>(null);const field=useRef<HTMLInputElement>(null);const launcher=useRef<HTMLButtonElement>(null);
 const active=useRef<AbortController|null>(null);
 useEffect(()=>{if(open)field.current?.focus();},[open]);
 useEffect(()=>{if(log.current)log.current.scrollTop=log.current.scrollHeight;},[lines,busy]);
 useEffect(()=>()=>active.current?.abort(),[]);
 useEffect(()=>{if(pathname?.startsWith('/admin')||pathname?.startsWith('/checkout')){setOpen(false);active.current?.abort();}},[pathname]);
 async function send(raw:string){
  const q=raw.trim().slice(0,700);if(!q||busy||active.current)return;
  setInput('');
  const context={products,live:false,paused:merchant.paused,delivery:merchant.delivery};
  if(sensitive(q)){setLines(old=>[...old.slice(-18),{role:'assistant',content:'Please do not share private information here. Our team can help securely through the contact page.',path:'/contact',mode:'guide'}]);return;}
  const next:Line[]=[...lines.slice(-6),{role:'user',content:q}];setLines(old=>[...old.slice(-18),{role:'user',content:q}]);setBusy(true);
  let result=fallback(q,context);const controller=new AbortController();active.current=controller;
  try{
   if(!demo){const response=await fetch('/api/customer-care',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:next.map(m=>({role:m.role,content:m.content.slice(0,700)}))}),signal:controller.signal});if(response.ok){const data=await response.json() as CareReply;if(typeof data.answer==='string'&&(data.mode==='ai'||data.mode==='guide'))result=data;}}
   if(!controller.signal.aborted)setLines(old=>[...old.slice(-19),{role:'assistant',content:result.answer,mode:result.mode,path:result.path}]);
  }catch{if(!controller.signal.aborted)setLines(old=>[...old.slice(-19),{role:'assistant',content:result.answer,mode:result.mode,path:result.path}]);}
  finally{if(active.current===controller)active.current=null;setBusy(false);}
 }
 function close(){setOpen(false);launcher.current?.focus();}
 if(pathname?.startsWith('/admin')||pathname?.startsWith('/checkout'))return null;
 const wa=merchant.whatsapp?.replace(/\D/g,'');
 return <div className={styles.root}>
 <button ref={launcher} className={styles.launcher} type="button" onClick={()=>open?close():setOpen(true)} aria-expanded={open} aria-controls="cardones-care" aria-label={open?'Close customer care':'Open Cardone’s customer care'}>{open?<X size={22}/>:<MessageCircle size={23}/>}<span>Customer care</span></button>
 {open&&<section id="cardones-care" className={styles.panel} aria-label="Cardone’s customer care" onKeyDown={e=>{if(e.key==='Escape')close();}}>
 <header className={styles.header}><Leaf size={25}/><div><strong>Cardone’s Customer Care</strong><small>AI assistant · Made with you in mind</small></div><button type="button" onClick={close} aria-label="Close chat"><X size={20}/></button></header>
 <div className={styles.log} ref={log} role="log" aria-live="polite">
 <p className={styles.assistant}>Welcome to Cardone’s! How may I help you with our oils, routines, delivery or ordering?</p>
 <small className={styles.note}>{demo?'Preview: built-in guide only.':'AI when available; otherwise our built-in guide.'} Please do not share personal details, receipts or banking information. Messages may be processed by Cloudflare AI.</small>
 {lines.length===0&&<div className={styles.prompts}>{prompts.map(q=><button type="button" key={q} onClick={()=>void send(q)} disabled={busy}>{q}</button>)}</div>}
 {lines.map((m,i)=><div key={i} className={m.role==='user'?styles.user:styles.assistant}>{m.content}{m.role==='assistant'&&<small className={styles.mode}>{m.mode==='ai'?'AI response':'Customer care guide'}{m.path&&['/shop','/faq','/policies','/contact','/checkout'].includes(m.path)&&<> · <Link href={m.path}>More information</Link></>}</small>}</div>)}
 {busy&&<p className={styles.note}>Finding an answer…</p>}
 </div>
 <form className={styles.form} onSubmit={(e:FormEvent)=>{e.preventDefault();void send(input);}}><input ref={field} value={input} onChange={e=>setInput(e.target.value)} placeholder="Ask a question…" aria-label="Your question" maxLength={700} disabled={busy}/><button type="submit" disabled={busy||!input.trim()} aria-label="Send message"><Send size={19}/></button></form>
 <footer className={styles.footer}><button type="button" onClick={()=>{active.current?.abort();setLines([]);setInput('');}} disabled={busy}>Clear chat</button>{wa?<a href={'https://wa.me/'+wa} target="_blank" rel="noopener noreferrer">Speak to our team</a>:<Link href="/contact">Speak to our team</Link>}</footer>
 </section>}</div>;
}
