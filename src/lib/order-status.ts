export const statusLabels:Record<string,string>={awaiting_payment:'Awaiting bank transfer and proof',payment_submitted:'Proof received — awaiting independent bank verification',payment_verified:'Payment verified',processing:'Preparing your order',ready_for_pickup:'Ready for collection',dispatched:'Dispatched',completed:'Completed',cancelled:'Cancelled — contact Cardone’s',confirmed:'Confirmed',fulfilled:'Fulfilled'};
export function publicOrderStatus(status:string){return statusLabels[status]||'Contact Cardone’s for an update';}
export const invoiceReference=/^CAR-(?:\d{8}-)?[A-F0-9]{10}$/;
export const trackingSecret=/^[a-f0-9]{64}$/;
