'use client';
import {useState,useEffect} from 'react';
type Budget={budget:{reserved_bytes:number;ready:number}|null;capBytes:number};
type Bucket='products'|'receipts'|'testimonials';
type Totals={bytes:number;objects:number;complete:boolean};
const gb=(n:number)=>(n/1e9).toFixed(3)+' GB';
export function StorageDashboard(){
 const [data,setData]=useState<Budget|null>(null),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[totals,setTotals]=useState<Partial<Record<Bucket,Totals>>>({});
 async function get(query=''){const r=await fetch('/api/admin/storage'+query,{cache:'no-store',credentials:'same-origin'});if(!r.ok)throw Error('Storage report unavailable');return r.json();}
 async function refresh(){setBusy(true);setMessage('');try{setData(await get());}catch(e){setMessage(String(e));}finally{setBusy(false);}}
 useEffect(()=>{void refresh();},[]);
 async function scan(kind:Bucket){setBusy(true);setMessage('');let cursor='',bytes=0,objects=0,complete=false;try{for(let i=0;i<20;i++){const r=await get('?bucket='+kind+(cursor?'&cursor='+encodeURIComponent(cursor):''));bytes+=r.pageBytes;objects+=r.objects;complete=!r.truncated;if(complete)break;if(!r.cursor||cursor===r.cursor)throw Error('Invalid continuation');cursor=r.cursor;}setTotals(prev=>({...prev,[kind]:{bytes,objects,complete}}));}catch(e){setMessage(String(e));}finally{setBusy(false);}}
 return <div className="admin-panel"><h2>Storage usage & safeguards</h2><p>The application reserves space before uploading. This is not a Cloudflare billing report.</p>{data&&<><p><strong>{gb(data.budget?.reserved_bytes??0)}</strong> reserved of {gb(data.capBytes)}</p><progress max={data.capBytes} value={data.budget?.reserved_bytes??0}/><p>{data.budget?.ready===1?'Uploads enabled by storage budget':'Uploads locked pending reconciliation'}</p></>}<button className="button button-outline-dark" disabled={busy} onClick={()=>void refresh()}>Refresh budget</button>{(['products','receipts','testimonials'] as const).map(kind=><div key={kind}><h3>{kind}</h3><button className="button button-outline-dark" disabled={busy} onClick={()=>void scan(kind)}>Scan bucket</button>{totals[kind]&&<p>{gb(totals[kind]!.bytes)} · {totals[kind]!.objects} objects · {totals[kind]!.complete?'Full scan':'Partial scan (first 2,000 objects)'}</p>}</div>)}{message&&<p role="alert">{message}</p>}<p>Scans do not delete files or release storage reservations. Reconcile while uploads are paused before adjusting the budget.</p></div>;
}
