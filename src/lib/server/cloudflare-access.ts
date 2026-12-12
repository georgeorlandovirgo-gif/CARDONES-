// Cloudflare Access application JWT verifier. Never trust unsigned email headers.
type Config={issuer:string;audience:string;email:string};
type Key=JsonWebKey & {kid?:string;alg?:string;use?:string};
type Claims={iss?:unknown;aud?:unknown;exp?:unknown;nbf?:unknown;iat?:unknown;sub?:unknown;email?:unknown;type?:unknown};
function decode(s:string){if(!/^[A-Za-z0-9_-]+$/.test(s))throw Error('Invalid encoding');return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')),c=>c.charCodeAt(0));}
function parse(s:string){return JSON.parse(new TextDecoder().decode(decode(s)));}
let cached:{issuer:string;until:number;keys:Key[]}|undefined;
async function keys(issuer:string,refresh=false):Promise<Key[]>{
 if(!refresh&&cached?.issuer===issuer&&cached.until>Date.now())return cached.keys;
 const res=await fetch(issuer+'/cdn-cgi/access/certs',{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(5000)});
 if(!res.ok)throw Error('Keys unavailable');
 const data=await res.json() as {keys?:Key[]};
 if(!Array.isArray(data.keys)||!data.keys.length)throw Error('Keys unavailable');
 cached={issuer,until:Date.now()+300000,keys:data.keys};return data.keys;
}
export async function verifyAccessToken(token:string|null,config:Config,loadKeys=keys,now=Date.now()/1000){
 try{
  const issuer=config.issuer.replace(/\/$/,'');
  if(!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer)||!config.audience||!config.email||!token||token.length>16384)return null;
  const parts=token.split('.');if(parts.length!==3)return null;
  const h=parse(parts[0]),p=parse(parts[1]) as Claims;
  if(h.alg!=='RS256'||typeof h.kid!=='string'||!h.kid||h.crit!==undefined)return null;
  if(p.iss!==issuer||!(typeof p.aud==='string'?p.aud===config.audience:Array.isArray(p.aud)&&p.aud.includes(config.audience)))return null;
  if(typeof p.exp!=='number'||!Number.isFinite(p.exp)||p.exp<=now||typeof p.iat!=='number'||!Number.isFinite(p.iat)||p.iat>now+30||p.exp<=p.iat)return null;
  if(p.nbf!==undefined&&(typeof p.nbf!=='number'||!Number.isFinite(p.nbf)||p.nbf>now))return null;
  if(p.type!=='app'||typeof p.sub!=='string'||!p.sub||typeof p.email!=='string'||p.email.toLowerCase()!==config.email.trim().toLowerCase())return null;
  let jwk=(await loadKeys(issuer)).find(k=>k.kid===h.kid);
  if(!jwk)jwk=(await loadKeys(issuer,true)).find(k=>k.kid===h.kid);
  if(!jwk||jwk.kty!=='RSA'||(jwk.alg&&jwk.alg!=='RS256')||(jwk.use&&jwk.use!=='sig'))return null;
  const key=await crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
  const ok=await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,decode(parts[2]),new TextEncoder().encode(parts[0]+'.'+parts[1]));
  return ok?{id:p.sub,email:p.email,issuedAt:p.iat,expiresAt:p.exp}:null;
 }catch{return null;}
}
export function cloudflareOwner(req:{headers:Headers}){
 return verifyAccessToken(req.headers.get('cf-access-jwt-assertion'),{issuer:process.env.CF_ACCESS_TEAM_DOMAIN||'',audience:process.env.CF_ACCESS_AUD||'',email:process.env.CF_ACCESS_OWNER_EMAIL||''});
}
