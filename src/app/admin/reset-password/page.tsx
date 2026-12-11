'use client';
import {useEffect,useRef,useState,type FormEvent} from 'react';
import {recoveryClient} from '@/lib/owner-recovery';
import {LockKeyhole} from 'lucide-react';

type Phase='checking'|'ready'|'invalid'|'done';
export default function ResetOwnerPassword(){
 const [phase,setPhase]=useState<Phase>('checking'),[password,setPassword]=useState(''),[confirm,setConfirm]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const started=useRef(false);
 useEffect(()=>{
  if(started.current)return;started.current=true;
  async function prepare(){
   const sb=recoveryClient();
   const url=new URL(window.location.href),code=url.searchParams.get('code');
   // Remove the one-time authorization code from the address bar immediately.
   window.history.replaceState(null,'',window.location.pathname);
   if(process.env.NEXT_PUBLIC_STORE_DEMO==='1'||!sb||!code){setPhase('invalid');return;}
   try{
    const {data,error}=await sb.auth.exchangeCodeForSession(code);
    if(error||!data.session)throw Error();
    const res=await fetch('/api/admin?section=identity',{headers:{Authorization:'Bearer '+data.session.access_token},cache:'no-store'});
    if(!res.ok)throw Error();
    setPhase('ready');
   }catch{await sb.auth.signOut({scope:'local'}).catch(()=>{});setPhase('invalid');}
  }
  void prepare();
 },[]);
 async function change(e:FormEvent){
  e.preventDefault();if(busy||phase!=='ready')return;setMessage('');
  if(password.length<16||password!==confirm){setMessage('Use at least 16 characters and enter the same password twice.');return;}
  const sb=recoveryClient();if(!sb)return;setBusy(true);
  try{
   const {data:{session}}=await sb.auth.getSession();
   if(!session)throw Error('Recovery session expired. Request a new link.');
   const res=await fetch('/api/admin?section=identity',{headers:{Authorization:'Bearer '+session.access_token},cache:'no-store'});
   if(!res.ok)throw Error('Owner verification failed. Request a new link.');
   const {error}=await sb.auth.updateUser({password});
   if(error)throw Error('Password could not be updated. Choose a new strong password or request another link.');
   setPassword('');setConfirm('');
   const logout=await sb.auth.signOut({scope:'global'}).catch(()=>({error:true}));
   setPhase('done');
   if(logout.error)setMessage('Password changed, but session revocation could not be confirmed. Contact the project administrator.');
  }catch(e){setMessage(e instanceof Error?e.message:'Password update failed.');}
  finally{setBusy(false);}
 }
 return <section className="section"><div className="container admin-login"><LockKeyhole size={32}/><span className="eyebrow">PRIVATE OWNER ACCESS</span><h1>Reset owner password</h1>
 {phase==='checking'&&<p role="status">Checking your recovery link…</p>}
 {phase==='invalid'&&<p role="alert">This recovery link is invalid, expired, or was opened in a different browser. Request a fresh link from the owner login.</p>}
 {phase==='ready'&&<form onSubmit={change}><label>New password<input type="password" autoComplete="new-password" required minLength={16} value={password} onChange={e=>setPassword(e.target.value)}/></label><label>Confirm new password<input type="password" autoComplete="new-password" required minLength={16} value={confirm} onChange={e=>setConfirm(e.target.value)}/></label><button type="submit" disabled={busy} className="button button-dark">{busy?'Updating…':'Save new password'}</button></form>}
 {phase==='done'&&<p role="status">Your password has been changed. Return to the owner login and sign in with the new password.</p>}
 {message&&<p role="alert">{message}</p>}
 <a href="/admin" className="text-button">Return to owner login</a></div></section>;
}
