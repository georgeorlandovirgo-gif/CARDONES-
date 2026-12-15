'use client';
import {useEffect,useRef,useState,type FormEvent} from 'react';
import Link from 'next/link';
import {invoiceReference,trackingSecret,normalizeTrackingCode,formatTrackingCode} from '@/lib/order-status';
export default function TrackOrder(){
 const demo=process.env.NEXT_PUBLIC_STORE_DEMO==='1';
 const [reference,setReference]=useState(''),[secret,setSecret]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[updated,setUpdated]=useState(''),[show,setShow]=useState(false);
 const inFlight=useRef(false);
 async function lookup(ref:string,code:string){
  if(inFlight.current)return;
  setMessage('');setUpdated('');
  if(demo){setMessage('Preview only — no real order lookup is available.');return;}
  const normalized=normalizeTrackingCode(code),invoice=ref.trim().toUpperCase();
  if(!invoiceReference.test(invoice)||!trackingSecret.test(normalized)){setMessage('Check your invoice reference and private tracking code.');return;}
  inFlight.current=true;setBusy(true);
  try{const body=new FormData();body.set('reference',invoice);body.set('secret',normalized);const r=await fetch('/api/orders/status',{method:'POST',body,cache:'no-store'});const x=await r.json();setMessage(r.ok?x.status:x.message||'Unable to find order.');if(r.ok&&x.updatedAt)setUpdated(new Date(x.updatedAt).toLocaleString('en-JM',{timeZone:'America/Jamaica'}));}catch{setMessage('Tracking temporarily unavailable. Contact Cardone’s.');}finally{inFlight.current=false;setBusy(false);}
 }
 useEffect(()=>{
  function readLink(){const params=new URLSearchParams(window.location.hash.slice(1));const ref=params.get('reference'),code=params.get('code');if(ref===null||code===null)return;
   window.history.replaceState(window.history.state,'',window.location.pathname+window.location.search);
   if(ref.length>30||code.length>100){setMessage('Invalid tracking link. Enter your tracking details manually.');return;}
   setReference(ref.trim().toUpperCase());setSecret(formatTrackingCode(code));void lookup(ref,code);
  }
  readLink();window.addEventListener('hashchange',readLink);return()=>window.removeEventListener('hashchange',readLink);
 },[]);
 function submit(e:FormEvent){e.preventDefault();void lookup(reference,secret);}
 return <section className="section"><div className="container" style={{maxWidth:650}}><span className="eyebrow">CARDONE’S CUSTOMER CARE</span><h1>Track your order</h1><p>Enter your invoice reference and private tracking code from your confirmation email, or use the personalised tracking link in that email. Only the order status and last update are displayed.</p>{demo?<p className="status-note">Demonstration only. Do not enter actual customer information.</p>:null}<form className="checkout-form" onSubmit={submit}><label className="form-field">Invoice reference<input required maxLength={30} value={reference} onChange={e=>setReference(e.target.value)} autoComplete="off" placeholder="CAR-A7B39F21C4" spellCheck={false}/></label><label className="form-field">Private tracking code<input required type={show?'text':'password'} maxLength={100} value={secret} onChange={e=>setSecret(e.target.value)} autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="XXXX-XXXX-XXXX"/></label><button type="button" className="button button-outline-dark" onClick={()=>setShow(v=>!v)}>{show?'Hide code':'Show code'}</button><p>Type or paste your code. Hyphens and letter case do not matter. Older tracking codes still work.</p><button className="button button-dark full" disabled={busy}>{busy?'Checking…':'Check status'}</button>{message&&<p role="status" className="status-note">{message}{updated&&<> · Last updated: {updated}</>}</p>}</form><p>Keep your tracking code and personalised link private. Lost your code? <Link href="/contact">Contact Cardone’s</Link>.</p></div></section>;
}
