import {fetchWithTimeout} from './fetch-timeout';
export async function sendOrderNotification(reference:string,diagnostic=false,request:typeof fetch=fetch){
 const key=process.env.RESEND_API_KEY,from=process.env.ORDER_FROM_EMAIL,to=process.env.ORDER_NOTIFICATION_EMAIL?.trim();
 if(!key||!from||!to||!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(to))return false;
 try{
 const response=await fetchWithTimeout('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({from,to:[to],subject:(diagnostic?'TEST ONLY — ':'')+"Cardone's order submitted: "+reference,text:diagnostic?'TEST ONLY — This verifies the configured business order notification recipient. No order, receipt or payment was created.':"Invoice "+reference+" has been submitted with proof of bank transfer. Sign in to your owner dashboard to review the private proof and independently verify the funds before processing."})},4500,request);
 return response.ok;
 }catch{return false;}
}
