export const statusLabels:Record<string,string>={awaiting_payment:'Awaiting bank transfer and proof',payment_submitted:'Proof received — awaiting independent bank verification',payment_verified:'Payment verified',processing:'Preparing your order',ready_for_pickup:'Ready for collection',dispatched:'Dispatched',completed:'Completed',cancelled:'Cancelled — contact Cardone’s',confirmed:'Confirmed',fulfilled:'Fulfilled'};
export function publicOrderStatus(status:string){return statusLabels[status]||'Contact Cardone’s for an update';}
export const invoiceReference=/^CAR-(?:\d{8}-)?[A-F0-9]{10}$/;
export const trackingAlphabet='23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
export const trackingSecret=/^(?:[a-f0-9]{64}|[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{12})$/;
export function normalizeTrackingCode(value:string){
 const trimmed=value.trim();
 if(/^[a-fA-F0-9]{64}$/.test(trimmed))return trimmed.toLowerCase();
 return trimmed.replace(/[\s-]/g,'').toUpperCase();
}
export function formatTrackingCode(value:string){
 const code=normalizeTrackingCode(value);
 return code.length===12&&trackingSecret.test(code)?code.match(/.{4}/g)!.join('-'):code;
}
export function trackingPath(reference:string,code:string){
 return '/track-order#'+new URLSearchParams({reference,code:normalizeTrackingCode(code)}).toString();
}
