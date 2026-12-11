'use client';
import {useState,type FormEvent} from 'react';
import {ownerRecoveryUrl,recoveryClient} from '@/lib/owner-recovery';

export function OwnerRecoveryRequest({initialEmail}:{initialEmail:string}){
 const [open,setOpen]=useState(false),[email,setEmail]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 async function send(e:FormEvent){
  e.preventDefault();if(busy)return;setBusy(true);setMessage('');
  try{
   const sb=recoveryClient();if(!sb)throw Error();
   const {error}=await sb.auth.resetPasswordForEmail(email.trim(),{redirectTo:ownerRecoveryUrl});
   if(error)throw error;
   setMessage('If this address is eligible, a recovery email will be sent. Check spam and open the latest link in this same browser. Never share the link.');
  }catch{setMessage('Unable to send a recovery email right now. Try again later or contact the project administrator.');}
  finally{setBusy(false);}
 }
 if(!open)return <button type="button" className="text-button" onClick={()=>{setEmail(initialEmail);setOpen(true);}}>Forgot password?</button>;
 return <div><h2>Recover owner access</h2><p>Use your owner account email. Open the reset link in the same browser that requested it.</p>
 <form onSubmit={send}><label>Owner email<input type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/></label>
 <button type="submit" disabled={busy} className="button button-dark">{busy?'Sending…':'Send password reset link'}</button></form>
 {message&&<p role="status">{message}</p>}
 <button type="button" className="text-button" onClick={()=>{setOpen(false);setMessage('');}}>Back to sign in</button></div>;
}
