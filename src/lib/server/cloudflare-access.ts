// Cloudflare Access application JWT verifier. Never trust unsigned email headers.
type Config={issuer:string;audience:string;email:string};
type Key=JsonWebKey & {kid?:string;alg?:string;use?:string};
type Claims={iss?:unknown;aud?:unknown;exp?:unknown;nbf?:unknown;iat?:unknown;sub?:unknown;email?:unknown;type?:unknown};
function decode(s:string){if(!/^[A-Za-z0-9_-]+$/.test(s))throw Error('Invalid encoding');return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')),c=>c.charCodeAt(0));}
function parse(s:string){return JSON.parse(new TextDecoder().decode(decode(s)));}
let cached:{issuer:string;until:number;keys:Key[]}|undefined;
async function keys(issuer:string,refresh=false):Promise<Key[]>{
 if(!refresh&&cached?.issuer===issuer&&cached.until>Date.now())return cached.keys;
 // Use the standard HTTPS GET without framework-specific cache options.
 const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),8000);
 let res:Response;
 try{res=await fetch(issuer+'/cdn-cgi/access/certs',{redirect:'manual',headers:{Accept:'application/json','Cache-Control':'no-cache'},signal:controller.signal});}
 catch(e){console.info('Owner signing keys diagnostic',e instanceof TypeError?'network_type_error':controller.signal.aborted?'timeout':'network_error');throw Error('Keys unavailable');}
 finally{clearTimeout(timer);}
 if(!res.ok){console.info('Owner signing keys diagnostic','http_status',res.status);throw Error('Keys unavailable');}
 let data:{keys?:Key[]};try{data=await res.json();}catch{console.info('Owner signing keys diagnostic','invalid_json');throw Error('Keys unavailable');}
 if(!Array.isArray(data.keys)||!data.keys.length){console.info('Owner signing keys diagnostic','empty_keyset');throw Error('Keys unavailable');}
 cached={issuer,until:Date.now()+300000,keys:data.keys};return data.keys;
}
export async function verifyAccessToken(token:string|null,config:Config,loadKeys=keys,now=Date.now()/1000){
 const denied=(reason:string)=>{console.info('Owner access diagnostic',reason);return null;};
 let stage='parse';
 try{
  const issuer=config.issuer.replace(/\/$/,'');
  if(!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer)||!config.audience||!config.email)return denied('configuration_invalid');
  if(!token)return denied('assertion_missing');
  if(token.length>16384)return denied('assertion_size');
  const parts=token.split('.');if(parts.length!==3)return denied('assertion_format');
  const h=parse(parts[0]),p=parse(parts[1]) as Claims;
  if(h.alg!=='RS256'||typeof h.kid!=='string'||!h.kid||h.crit!==undefined)return denied('header_invalid');
  if(p.iss!==issuer)return denied('issuer_mismatch');
  if(!(typeof p.aud==='string'?p.aud===config.audience:Array.isArray(p.aud)&&p.aud.includes(config.audience)))return denied('audience_mismatch');
  if(typeof p.exp!=='number'||!Number.isFinite(p.exp)||p.exp<=now||typeof p.iat!=='number'||!Number.isFinite(p.iat)||p.iat>now+30||p.exp<=p.iat)return denied('time_claim_invalid');
  if(p.nbf!==undefined&&(typeof p.nbf!=='number'||!Number.isFinite(p.nbf)||p.nbf>now))return denied('not_yet_valid');
  if(p.type!=='app')return denied('token_type_invalid');
  if(typeof p.sub!=='string'||!p.sub)return denied('subject_missing');
  if(typeof p.email!=='string'||p.email.toLowerCase()!==config.email.trim().toLowerCase())return denied('owner_email_mismatch');
  stage='key_fetch';
  let jwk=(await loadKeys(issuer)).find(k=>k.kid===h.kid);
  if(!jwk)jwk=(await loadKeys(issuer,true)).find(k=>k.kid===h.kid);
  if(!jwk||jwk.kty!=='RSA'||(jwk.alg&&jwk.alg!=='RS256')||(jwk.use&&jwk.use!=='sig'))return denied('signing_key_invalid');
  stage='key_import';
  const key=await crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
  stage='signature_verify';
  const ok=await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,decode(parts[2]),new TextEncoder().encode(parts[0]+'.'+parts[1]));
  return ok?{id:p.sub,email:p.email,issuedAt:p.iat,expiresAt:p.exp}:denied('signature_invalid');
 }catch{return denied('exception_'+stage);}
}
export function cloudflareOwner(req:{headers:Headers}){
 return verifyAccessToken(req.headers.get('cf-access-jwt-assertion'),{issuer:process.env.CF_ACCESS_TEAM_DOMAIN||'',audience:process.env.CF_ACCESS_AUD||'',email:process.env.CF_ACCESS_OWNER_EMAIL||''});
}
