import 'server-only';
import {businessContact,businessContactText} from '../business-contact';
import {fetchWithTimeout} from './fetch-timeout';
type Line={name:string;size:string;quantity:number;unitPriceJmd:number|null};
type Confirmation={reference:string;email:string;lines:Line[];priced_subtotal_jmd:number;delivery_fee_jmd:number;shipping_service:string|null;courier_fee_collect:boolean};
export async function sendCustomerConfirmation(order:Confirmation,trackingCode:string,diagnostic=false){
 const apiKey=process.env.RESEND_API_KEY,from=process.env.ORDER_FROM_EMAIL,site=process.env.NEXT_PUBLIC_SITE_URL;
 if(!apiKey||!from||!site)return false;
 try{
 const url=new URL('/track-order',site);if(url.protocol!=='https:')return false;
 const items=order.lines.map(l=>l.quantity+' × '+l.name+' ('+l.size+')').join('\n');
 const deliveryLabels:Record<string,string>={free_dropoff:'Free location drop-off',knutsford:'Knutsford Express depot collection',tara_address:'Tara home delivery',tara_office:'Tara office collection',zip_mail:'Zip Mail post office to post office',zip_mail_door:'Zip Mail post office to door'};
 const text=[diagnostic?'TEST ONLY — synthetic order, no payment or actual order exists. Tracking code is not active.':'','Thank you for choosing Cardone’s Products.','Order reference: '+order.reference,'Your order and proof of transfer have been received. Payment is awaiting independent verification.','Items:\n'+items,'Delivery: '+(deliveryLabels[order.shipping_service||'']||'Contact Cardone’s to confirm'),'Invoice total: J$'+(Number(order.priced_subtotal_jmd)+Number(order.delivery_fee_jmd)).toFixed(2),order.courier_fee_collect?'Courier charges are payable separately on delivery or collection.':'','Dispatch is Wednesday or Saturday after payment verification. Your dispatch date will be confirmed.','Track your order: '+url.href,'Private tracking code: '+trackingCode,'Keep this code private. It provides read-only access to your order status.','Order enquiries: '+businessContact.orders+'. '+businessContactText,businessContact.address,'Cardone’s Products — Made with you in mind.'].filter(Boolean).join('\n\n');
 const escaped=text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\n/g,'<br>');
 const logo=new URL('/cardones-emblem.jpg',url).href;
 const html=`<div style="max-width:580px;margin:auto;font:16px/1.55 Arial,sans-serif;color:#172b47"><div style="text-align:center"><img src="${logo}" width="150" height="150" alt="Cardone’s Products — Made with you in mind"></div><div style="border-top:3px solid #ff8500;padding:18px 0">${escaped}</div></div>`;
 const r=await fetchWithTimeout('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+apiKey,'Content-Type':'application/json','Idempotency-Key':'cardones-confirmation-'+order.reference},body:JSON.stringify({from,to:[order.email],reply_to:businessContact.orders,subject:(diagnostic?'TEST ONLY — ':'')+'Cardone’s order received — '+order.reference,text,html})},5000);return r.ok;
 }catch{return false;}
}
