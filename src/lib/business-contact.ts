export const businessContact={
 address:'Woolwich, St. Elizabeth, Jamaica, W.I.',
 info:'info@cardonesproducts.com',
 orders:'orders@cardonesproducts.com',
 care:'care@cardonesproducts.com',
 sales:'sales@cardonesproducts.com',
 phone:'+18763446025',
 phoneDisplay:'+1 (876) 344-6025',
 whatsapp:'18763446025',
 whatsappUrl:'https://wa.me/18763446025'
} as const;
export const businessContactText='Call or message us on WhatsApp at '+businessContact.phoneDisplay+'.';
export const businessEmailDirectory=[
 {label:'General enquiries',email:businessContact.info},
 {label:'Orders, invoices and payments',email:businessContact.orders},
 {label:'Customer care and product enquiries',email:businessContact.care},
 {label:'Wholesale and bulk purchases',email:businessContact.sales}
] as const;
