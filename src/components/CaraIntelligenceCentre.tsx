'use client';
import {useEffect,useState} from 'react';
type Note={id:string;example:string;guidance:string;approved:number;created_at:string};
type Centre={notes:Note[];used:number;limit:number;model:string;enabled:boolean;simulations:{name:string;passed:boolean}[]};
export function CaraIntelligenceCentre(){
 const [data,setData]=useState<Centre|null>(null),[example,setExample]=useState(''),[guidance,setGuidance]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 async function load(){
  const r=await fetch('/api/admin/cara',{cache:'no-store',credentials:'same-origin'});const j=await r.json();if(!r.ok)throw Error(j.error);setData(j);
 }
 useEffect(()=>{load().catch(e=>setMessage(e.message));},[]);
 async function update(action:Record<string,unknown>){
  setBusy(true);setMessage('');
  try{const r=await fetch('/api/admin/cara',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(action)});const j=await r.json();if(!r.ok)throw Error(j.error);if(action.action==='add'){setExample('');setGuidance('');}await load();setMessage('Saved successfully.');}catch(e){setMessage(e instanceof Error?e.message:'Unable to save.');}finally{setBusy(false);}
 }
 return <div className="admin-panel"><h2>Cara Intelligence Centre</h2><p>Review anonymised examples, approve useful guidance and check the free AI budget. Cara never learns automatically from customer conversations.</p>
 {message&&<p role="status" className="status-note">{message}</p>}
 <button type="button" className="button button-outline-dark" disabled={busy} onClick={()=>{setBusy(true);load().catch(e=>setMessage(e.message)).finally(()=>setBusy(false));}}>Refresh checks</button>
 {data&&<><div className="admin-metrics"><div><span>Today's AI requests (UTC)</span><strong>{data.used} / {data.limit}</strong></div><div><span>AI configuration</span><strong>{data.enabled?'Enabled':'Guide only'}</strong></div><div><span>Routing and safeguards</span><strong>{data.simulations.filter(s=>s.passed).length} / {data.simulations.length}</strong></div></div>
 <p className="status-note">Model: {data.model}. This is Cara's text-request cap, not account-wide Cloudflare usage. All automated checks below run without AI requests.</p>
 <h3>Customer simulations</h3><ul>{data.simulations.map(s=><li key={s.name}><strong>{s.passed?'Pass':'Review needed'}:</strong> {s.name}</li>)}</ul>
 <h3>Teach Cara an improved response</h3><p>Use a fictional or anonymised customer question and the general guidance Cara should consider. Prices, stock, delivery policies and safety rules cannot be overridden here. Do not paste names, contact details, receipts or private conversations.</p>
 <form className="admin-form-grid" onSubmit={e=>{e.preventDefault();void update({action:'add',example,guidance});}}>
 <label className="admin-wide">Example question<textarea rows={3} required minLength={12} maxLength={220} value={example} onChange={e=>setExample(e.target.value)}/></label>
 <label className="admin-wide">Improved guidance<textarea rows={4} required minLength={12} maxLength={400} value={guidance} onChange={e=>setGuidance(e.target.value)}/></label>
 <button className="button button-dark" type="submit" disabled={busy||data.notes.length>=30}>Save for review</button></form>
 <h3>Coaching library ({data.notes.length}/30)</h3>
 {data.notes.length===0&&<p>No coaching examples yet.</p>}
 {data.notes.map(n=><div className="admin-editor" key={n.id}><strong>{n.approved?'Approved':'Awaiting approval'}</strong><p>{n.example}</p><p>{n.guidance}</p><button type="button" disabled={busy} className="button button-outline-dark" onClick={()=>void update({action:n.approved?'revoke':'approve',id:n.id})}>{n.approved?'Revoke approval':'Approve guidance'}</button>{' '}<button type="button" disabled={busy} className="text-button" onClick={()=>{if(window.confirm('Remove this coaching example?'))void update({action:'delete',id:n.id});}}>Remove</button></div>)}</>}
 </div>;
}
