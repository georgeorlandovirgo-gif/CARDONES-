import {createHmac,randomBytes,randomInt,timingSafeEqual} from 'node:crypto';
import type {Database} from './cloudflare-data';
const bankFields=['bank_enabled','bank_name','bank_holder','bank_account','bank_branch','bank_type','bank_instructions'];
export function bankSnapshot(settings:Record<string,unknown>){return JSON.stringify(bankFields.map(k=>[k,settings[k]??null]));}
function mac(value:string){const key=process.env.BANK_APPROVAL_SECRET;if(!key||key.length<32)throw Error('Bank approval unavailable');return createHmac('sha256',key).update(value).digest('hex');}
export function bankDigest(actor:string,before:Record<string,unknown>,after:Record<string,unknown>){return mac(JSON.stringify([actor,bankSnapshot(before),bankSnapshot(after)]));}
export async function issueBankApproval(db:Database,actor:string,before:Record<string,unknown>,after:Record<string,unknown>){
 const recipient=process.env.CF_ACCESS_OWNER_EMAIL,from=process.env.ORDER_FROM_EMAIL,key=process.env.RESEND_API_KEY;
 if(!recipient||!from||!key)throw Error('Bank approval email unavailable');
 const id=randomBytes(24).toString('hex'),code=String(randomInt(0,100000000)).padStart(8,'0'),digest=bankDigest(actor,before,after);
 const r=await db.prepare("INSERT INTO store_bank_approvals(id,actor,change_digest,code_digest,expires_at) SELECT ?,?,?,?,datetime('now','+10 minutes') WHERE (SELECT count(*) FROM store_bank_approvals WHERE actor=? AND created_at>datetime('now','-1 hour'))<3").bind(id,actor,digest,mac(id+':'+code),actor).run();
 if(!r.success||r.meta.changes!==1)throw Error('Too many bank approval requests');
 const response=await fetch('https://api.resend.com/emails',{method:'POST',signal:AbortSignal.timeout(8000),headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({from,to:[recipient],subject:'Cardone’s — authorize banking changes',text:'Your banking change approval code is '+code+'. It expires in 10 minutes and is valid for one use. Requested bank: '+String(after.bank_name??'')+'; account ending: '+String(after.bank_account??'').slice(-4)+'. If you did not initiate this request, do not share or enter the code. Sign out and secure your email account.'})});
 if(!response.ok)throw Error('Bank approval email could not be delivered');
 return id;
}
export async function consumeBankApproval(db:Database,actor:string,id:unknown,code:unknown,before:Record<string,unknown>,after:Record<string,unknown>){
 if(typeof id!=='string'||!/^[a-f0-9]{48}$/.test(id)||typeof code!=='string'||!/^\d{8}$/.test(code))return false;
 const digest=bankDigest(actor,before,after);
 // Increment attempts even for incorrect codes. Atomic update makes successful approval one-use.
 const result=await db.prepare("UPDATE store_bank_approvals SET attempts=attempts+1,consumed_at=CASE WHEN code_digest=? THEN CURRENT_TIMESTAMP ELSE NULL END WHERE id=? AND actor=? AND change_digest=? AND consumed_at IS NULL AND expires_at>CURRENT_TIMESTAMP AND attempts<5 RETURNING consumed_at").bind(mac(id+':'+code),id,actor,digest).first<{consumed_at:string|null}>();
 return Boolean(result?.consumed_at);
}
