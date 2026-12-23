'use client';
import {CaraIntelligenceCentre} from '@/components/CaraIntelligenceCentre';
import {BankVerification} from '@/components/BankVerification';
import {ZipMailWeightCalculator} from '@/components/ZipMailWeightCalculator';
import {StorageDashboard} from '@/components/StorageDashboard';
import {TrafficDashboard} from '@/components/TrafficDashboard';
import {useEffect,useState} from 'react';
import {ArrowRight,CheckCircle2,LockKeyhole,LogOut,Plus,Save,UploadCloud} from 'lucide-react';
import {TestimonialsModeration} from '@/components/TestimonialsModeration';
import {parishes} from '@/lib/commerce';
import {ZIP_MAIL_BASE_RATES_JMD,ZIP_MAIL_EXTRA_POUND_JMD,ZIP_MAIL_RATE_SOURCE} from '@/lib/zip-mail';
import {products as sampleProducts,type Product} from '@/lib/catalog';

type RecordData=Record<string,unknown>;
type DashboardTab='overview'|'settings'|'products'|'orders'|'audit'|'testimonials'|'traffic'|'storage'|'cara';
const blankSettings:RecordData={available_parishes:[...parishes],phone:'',whatsapp:'',email:'',instagram:'',facebook:'',location:'St. Elizabeth, Jamaica',contact_hours:'',
 bank_enabled:false,bank_name:'',bank_holder:'',bank_account:'',bank_branch:'',bank_type:'',bank_instructions:'',
 cod_enabled:false,whatsapp_enabled:false,delivery_enabled:true,pickup_enabled:true,delivery_information:'',pickup_information:'',
 delivery_fee_jmd:null,store_paused:true,policies:''};
function textVal(v:unknown){return v===null||v===undefined?'':String(v);}
// D1 CURRENT_TIMESTAMP is UTC even when SQLite omits its timezone suffix.
function jamaicaDate(value:unknown,dateOnly=false){
 const raw=textVal(value).trim();if(!raw)return '—';
 const iso=/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}(?:\.\d+)?$/.test(raw)?raw.replace(' ','T')+'Z':raw;
 const d=new Date(iso);if(Number.isNaN(d.getTime()))return '—';
 const options:Intl.DateTimeFormatOptions={timeZone:'America/Jamaica',day:'2-digit',month:'2-digit',year:'numeric',...(dateOnly?{}:{hour:'numeric',minute:'2-digit',second:'2-digit',hour12:true})};
 return new Intl.DateTimeFormat('en-JM',options).format(d);
}
function ProductEditor({value,onSave,onUpload,busy}:{value:RecordData;onSave:(p:RecordData)=>Promise<void>;onUpload:(f:File)=>Promise<string>;busy:boolean}){
 const [p,setP]=useState<RecordData>(value);const [status,setStatus]=useState('');
 useEffect(()=>{setP(value);setStatus('');},[value]);
 const patch=(key:string,v:unknown)=>setP(d=>({...d,[key]:v}));
 const variants=Array.isArray(p.variants)?p.variants as RecordData[]:[];
 const updateVariant=(i:number,k:string,v:unknown)=>patch('variants',variants.map((x,j)=>j===i?{...x,[k]:v}:x));
 async function upload(file:File){setStatus('Uploading image…');try{patch('image',await onUpload(file));setStatus('Image uploaded. Save the product to publish.');}catch(e){setStatus(e instanceof Error?e.message:'Upload failed.');}}
 return <div className="admin-editor"><h3>Product details</h3><div className="admin-form-grid">
 {([['name','Product name'],['slug','Page address (slug)'],['subtitle','Subtitle'],['description','Description'],['howToUse','How to use'],['ingredientsNote','Verified ingredients / sourcing'],['caution','Precautions'],['image','Product photo URL'],['labelImage','Label artwork URL'],['badge','Badge']] as const).map(([field,label])=><label key={field}>{label}<input value={textVal(p[field])} onChange={e=>patch(field,e.target.value)}/></label>)}
 <label>Category<select value={Array.isArray(p.category)?p.category[0]:'Hair'} onChange={e=>patch('category',[e.target.value])}>{['Hair','Skin','Multipurpose'].map(s=><option key={s}>{s}</option>)}</select></label>
 <label>Accent<select value={textVal(p.accent)} onChange={e=>patch('accent',e.target.value)}>{['amber','coconut','olive','palm','jojoba','rosemary','avocado'].map(s=><option key={s}>{s}</option>)}</select></label>
 <label>Sort order<input type="number" min={0} max={10000} value={Number(p.sortOrder)||0} onChange={e=>patch('sortOrder',Number(e.target.value))}/></label>
 <label className="admin-upload"><UploadCloud size={18}/> Upload product image<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{const f=e.target.files?.[0];if(f)void upload(f);}}/></label>
 <label className="admin-wide">Uses / benefits (one per line)<textarea rows={4} value={Array.isArray(p.benefits)?p.benefits.join('\n'):''} onChange={e=>patch('benefits',e.target.value.split('\n').map(x=>x.trim()).filter(Boolean))}/></label>
 <div className="admin-switches">{[['featured','Featured product'],['active','Visible in store']] .map(([k,title])=><label key={k}><input type="checkbox" checked={p[k]===true} onChange={e=>patch(k,e.target.checked)}/>{title}</label>)}</div>
 </div><h3>Bottle sizes & prices</h3><div className="admin-variant-list">{variants.map((v,i)=><div className="admin-variant" key={i}>
 <label>Size ID<input value={textVal(v.id)} onChange={e=>updateVariant(i,'id',e.target.value)}/></label>
 <label>Size label<input value={textVal(v.label)} onChange={e=>updateVariant(i,'label',e.target.value)}/></label>
 <label>mL<input type="number" min={1} value={Number(v.ml)||60} onChange={e=>updateVariant(i,'ml',Number(e.target.value))}/></label>
 <label>Price JMD (blank = quotation)<input type="number" min={0} value={v.priceJmd===null?'':Number(v.priceJmd)} onChange={e=>updateVariant(i,'priceJmd',e.target.value===''?null:Number(e.target.value))}/></label>
 <label>Stock count (blank = not tracked)<input type="number" min={0} value={v.stockCount===null||v.stockCount===undefined?'':Number(v.stockCount)} onChange={e=>updateVariant(i,'stockCount',e.target.value===''?null:Number(e.target.value))}/></label>
 <label className="admin-check"><input type="checkbox" checked={v.available===true} onChange={e=>updateVariant(i,'available',e.target.checked)}/> Available</label>
 <button type="button" className="text-button" onClick={()=>patch('variants',variants.filter((_,j)=>j!==i))}>Remove size</button></div>)}</div>
 <button type="button" className="button button-outline-dark" onClick={()=>patch('variants',[...variants,{id:`${p.id}-${Date.now().toString(36)}`,label:'New size',ml:60,priceJmd:null,available:false,stockCount:null}])}><Plus size={16}/> Add size</button>
 <p className="status-note">Products without confirmed prices may still appear in the store as enquiries. Deactivate a size to mark it coming soon.</p>
 {status&&<p role="status" className="status-note">{status}</p>}
 <button className="button button-dark" disabled={busy||variants.length===0} type="button" onClick={()=>{const canonical=textVal(p.slug||p.name).toLowerCase().normalize('NFKD').replace(/[\\u0300-\\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');const id=textVal(p.id)||canonical;const safeVariants=variants.map((v,i)=>({...v,id:textVal(v.id)||`${id}-${Number(v.ml)||60}-${i}`}));void onSave({...p,id,slug:canonical,variants:safeVariants});}}><Save size={16}/> Save product</button></div>;
}
export default function AdminPage(){
 const [authorized,setAuthorized]=useState(false),[checking,setChecking]=useState(true);
 const [tab,setTab]=useState<DashboardTab>('overview'),[settings,setSettings]=useState<RecordData>(blankSettings),[summary,setSummary]=useState<RecordData>({});
 const [products,setProducts]=useState<RecordData[]>([]),[variants,setVariants]=useState<RecordData[]>([]),[orders,setOrders]=useState<RecordData[]>([]),[audits,setAudits]=useState<RecordData[]>([]);
 const [approvalId,setApprovalId]=useState(''),[approvalCode,setApprovalCode]=useState('');
 const [orderFilter,setOrderFilter]=useState('all');
 const [selected,setSelected]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const preview=process.env.NEXT_PUBLIC_STORE_DEMO==='1';
 useEffect(()=>{if(preview)return;let active=true;fetch('/api/admin?section=identity',{cache:'no-store',credentials:'same-origin'}).then(async r=>{if(active)setAuthorized(r.ok&&(await r.json()).ok===true);}).catch(()=>{}).finally(()=>{if(active)setChecking(false);});return()=>{active=false;};},[preview]);
 async function request(section:DashboardTab,body?:RecordData){
  if(!authorized)throw Error('Owner login required.');
  const res=await fetch(`/api/admin${body?'':`?section=${section}`}`,{method:body?'POST':'GET',credentials:'same-origin',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined,cache:'no-store'});
  const result=await res.json();if(!res.ok)throw Error(result.error||'Store request failed.');return result;
 }
 async function load(which:DashboardTab){setMessage('');setBusy(true);setTab(which);if(which==='testimonials'||which==='traffic'||which==='storage'||which==='cara'){setBusy(false);return;}
  try{const r=await request(which);if(which==='settings')setSettings(Object.fromEntries(Object.keys(blankSettings).map(key=>[key,r.settings?.[key]??blankSettings[key]])));if(which==='products'){setProducts(r.products);setVariants(r.variants);}if(which==='orders')setOrders(r.orders);if(which==='audit')setAudits(r.audit);if(which==='overview')setSummary(r);}catch(e){setMessage(e instanceof Error?e.message:'Unable to load.');}finally{setBusy(false);}
 }
 useEffect(()=>{if(authorized)void load('overview');},[authorized]);
 async function requestApproval(){setBusy(true);setMessage('');setApprovalId('');setApprovalCode('');try{const r=await request('settings',{action:'requestBankApproval',settings});setApprovalId(r.approvalId);setMessage('Check your owner email for the banking approval code.');}catch(e){setMessage(e instanceof Error?e.message:'Approval unavailable.');}finally{setBusy(false);}}
 async function save(action:RecordData){setBusy(true);setMessage('');try{await request(tab,action);setApprovalId('');setApprovalCode('');window.dispatchEvent(new Event('cardones:updated'));await load(tab);setMessage('Saved successfully.');}catch(e){setMessage(e instanceof Error?e.message:'Save failed.');}finally{setBusy(false);}}
 async function upload(file:File){
  const body=new FormData();body.set('image',file);const res=await fetch('/api/admin/upload',{method:'POST',credentials:'same-origin',body});const data=await res.json();if(!res.ok)throw Error(data.error);return data.url as string;
 }
 async function viewReceipt(orderId:string){window.open('/api/admin/receipt?orderId='+encodeURIComponent(orderId),'_blank','noopener,noreferrer');}
 if(preview)return <section className="section"><div className="container admin-preview"><LockKeyhole size={36}/><h1>Store management</h1><p>Owner access is disabled in the public preview.</p></div></section>;
 if(checking||!authorized)return <section className="section"><div className="container admin-login"><h1>Cardone’s Studio</h1><p>{checking?'Verifying owner access…':'Owner access could not be verified. Sign in again using Cloudflare.'}</p>{!checking&&<a href="/cdn-cgi/access/logout">Sign out and retry</a>}</div></section>;
 const edit=products.find(p=>p.id===selected);
 const editAsProduct=(v:RecordData):RecordData=>({id:v.id,slug:v.slug,name:v.name,subtitle:v.subtitle,description:v.description,image:v.image,labelImage:v.label_image,
 benefits:v.benefits,howToUse:v.how_to_use,ingredientsNote:v.ingredients_note,caution:v.caution,category:v.categories,accent:v.accent,
 featured:v.featured,active:v.active,badge:v.badge,sortOrder:v.sort_order,
 variants:variants.filter(x=>x.product_id===v.id).map(x=>({id:x.id,label:x.label,ml:x.ml,priceJmd:x.price_jmd,available:x.available,stockCount:x.stock_count}))});
 return <section className="admin-shell"><div className="container"><div className="admin-top"><div><span className="eyebrow">CARDONE’S PRODUCTS · OWNER ONLY</span><h1>Store management</h1></div><a href="/checkout?ownerTest=1" className="button button-outline-dark">Test checkout</a><button className="button button-outline-dark" onClick={()=>window.location.assign('/cdn-cgi/access/logout')}><LogOut size={17}/> Sign out</button></div>
 <nav className="admin-tabs" aria-label="Store management">{(['overview','settings','products','orders','testimonials','traffic','storage','cara','audit'] as const).map(name=><button key={name} className={tab===name?'selected':''} onClick={()=>void load(name)}>{name==='cara'?'Cara Intelligence':name==='audit'?'Change history':name[0].toUpperCase()+name.slice(1)}</button>)}</nav>
 {message&&<p role="status" className="status-note">{message}</p>}
 {tab==='cara'&&<CaraIntelligenceCentre/>}
 {tab==='overview'&&<div className="admin-metrics">{[['Orders',summary.ordersCount],['Completed orders',summary.completed],['Completed-order value (JMD)',summary.verifiedRevenueJmd],['Awaiting payment review',summary.awaitingPayment]].map(([a,b])=><div key={String(a)}><span>{String(a)}</span><strong>{b===undefined?'—':Number(b).toLocaleString('en-JM')}</strong></div>)}</div>}
 {tab==='settings'&&<div className="admin-panel"><h2>Business contact & store settings</h2><p>Changes here update the production storefront. Bank account changes are logged. Never save online-banking passwords here.</p><div className="admin-form-grid">
 {([['phone','Business telephone'],['whatsapp','WhatsApp Business number'],['email','Customer-service email'],['instagram','Instagram URL'],['facebook','Facebook URL'],['location','Business location'],['contact_hours','Contact hours'],['delivery_information','Delivery details'],['pickup_information','Pickup details'],['policies','Store policies']] as const).map(([k,label])=><label key={k}>{label}<input value={textVal(settings[k])} onChange={e=>setSettings({...settings,[k]:e.target.value})}/></label>)}
 <p className="status-note"><strong>Zip Mail pricing — Cardone’s drops parcels at Jamaica Post:</strong> Post Office to Post Office J${ZIP_MAIL_BASE_RATES_JMD.post_to_post}, or Post Office to Door J${ZIP_MAIL_BASE_RATES_JMD.post_to_door}, each for up to 10 lb including packaging. Excess weight: J${ZIP_MAIL_EXTRA_POUND_JMD} per additional pound or part. If the initial payment is insufficient to cover shipping, contact the customer to confirm the additional shipping charges and verify payment before dispatch. The previously configured manual Zip Mail rate is no longer used for checkout. <a href={ZIP_MAIL_RATE_SOURCE} target="_blank" rel="noopener noreferrer">Official Jamaica Post rate sheet</a>.</p>
 <ZipMailWeightCalculator/>
 </div><h3>Invoice bank account — add when ready</h3><p>Leave these fields blank until you are ready. Once you save the account details and enable bank transfer, customers will see this account and payment instructions on their generated invoice. Bank name, account holder and account number are required before enabling payments.</p><div className="admin-form-grid">{([['bank_name','Bank'],['bank_holder','Account holder'],['bank_account','Account number'],['bank_branch','Branch'],['bank_type','Account type'],['bank_instructions','Customer-facing transfer instructions']] as const).map(([k,label])=><label key={k}>{label}<input placeholder={k==='bank_instructions'?'Transfer the full invoice total to this account, upload proof and submit your order.':'Add later'} value={textVal(settings[k])} onChange={e=>setSettings({...settings,[k]:e.target.value})}/></label>)}</div>
 <h3>Delivery parishes</h3><div className="admin-switches">{parishes.map(name=><label key={name}><input type="checkbox" checked={Array.isArray(settings.available_parishes)&&settings.available_parishes.includes(name)} onChange={e=>{const current=settings.available_parishes as string[];setSettings({...settings,available_parishes:e.target.checked?[...current,name]:current.filter(x=>x!==name)});}}/>{name}</label>)}</div><h3>Enabled checkout options</h3><div className="admin-switches">{([['bank_enabled','Bank transfer'],['cod_enabled','Cash on delivery / pickup'],['whatsapp_enabled','WhatsApp orders'],['delivery_enabled','Delivery'],['pickup_enabled','Pickup'],['store_paused','Temporarily pause orders']] as const).map(([k,label])=><label key={k}><input type="checkbox" checked={settings[k]===true} onChange={e=>setSettings({...settings,[k]:e.target.checked})}/>{label}</label>)}</div>
 {settings.bank_enabled===true&&<div className="bank-panel"><strong>Customer-facing bank details preview</strong><p>{textVal(settings.bank_name)} · {textVal(settings.bank_holder)}</p><p>{textVal(settings.bank_account)} · {textVal(settings.bank_branch)} · {textVal(settings.bank_type)}</p><p>{textVal(settings.bank_instructions)}</p></div>}
 <p>To change banking details, request a single-use approval code sent to your authorized owner email. Codes expire after ten minutes.</p><button type="button" className="button button-outline-dark" disabled={busy} onClick={()=>void requestApproval()}>Request banking approval code</button>{approvalId&&<label className="form-field">Banking approval code<input inputMode="numeric" autoComplete="one-time-code" maxLength={8} value={approvalCode} onChange={e=>setApprovalCode(e.target.value)}/></label>}<button className="button button-dark" disabled={busy} onClick={()=>void save({action:'saveSettings',settings,approvalId,approvalCode})}><Save size={17}/> Save settings</button></div>}
 {tab==='products'&&<div className="admin-panel"><div className="admin-panel-heading"><div><h2>Product catalogue</h2><p>Edit prices, bottle sizes, descriptions, photos and availability without modifying GitHub.</p></div><button className="button button-outline-dark" onClick={()=>setSelected('__new__')}><Plus size={16}/> New product</button></div>
 {!products.length&&<button className="button button-dark" disabled={busy} onClick={()=>void save({action:'seedCatalog'})}>Import seven existing Cardone’s products</button>}
 <div className="admin-product-list">{products.map(p=><button key={textVal(p.id)} className={selected===p.id?'selected':''} onClick={()=>setSelected(textVal(p.id))}>{textVal(p.name)}<span>{p.active?'Visible':'Hidden'}</span></button>)}</div>
 {selected==='__new__'?<ProductEditor value={{id:'',slug:'',name:'',subtitle:'',description:'',benefits:[],howToUse:'',ingredientsNote:'',caution:'',category:['Hair'],accent:'amber',featured:false,active:false,sortOrder:products.length,variants:[{id:'',label:'2 fl oz · 60 mL',ml:60,priceJmd:null,available:false}]}} onSave={p=>save({action:'saveProduct',product:p})} onUpload={upload} busy={busy}/>:edit&&<ProductEditor key={textVal(edit.id)} value={editAsProduct(edit)} onSave={p=>save({action:'saveProduct',product:p})} onUpload={upload} busy={busy}/>}
 </div>}
 {tab==='orders'&&<div className="admin-panel"><h2>Customer requests & orders</h2><p>Payment must be checked independently before marking it verified. Customer details are visible only to the authenticated owner.</p><label className="form-field">Filter orders<select value={orderFilter} onChange={e=>setOrderFilter(e.target.value)}>{['all','new_request','pending','awaiting_payment','payment_submitted','payment_verified','processing','ready_for_pickup','dispatched','completed','cancelled'].map(s=><option key={s} value={s}>{s.replaceAll('_',' ')}</option>)}</select></label><div className="admin-orders">{orders.filter(o=>orderFilter==='all'||o.status===orderFilter).map(o=><article key={textVal(o.id)}><div className="admin-order-top"><strong>{textVal(o.reference)}</strong><span>{jamaicaDate(o.created_at,true)}</span></div><p>{textVal(o.customer_name)} · {textVal(o.phone)} · {textVal(o.parish)}</p><p>Email: {textVal(o.email)}<br/>Delivery destination: {textVal(o.shipping_destination||o.address)}</p><p>Bank transaction reference: {textVal(o.transfer_reference)||'Not submitted'} · Order submitted: {o.submitted_at?jamaicaDate(o.submitted_at):'Awaiting customer submission'}</p><p>Payment method: {textVal(o.payment_method)} · Priced subtotal: J${Number(o.priced_subtotal_jmd||0).toLocaleString('en-JM')}</p>{Boolean(o.shipping_service)&&<p><strong>Delivery:</strong> {textVal(o.shipping_service).replaceAll('_',' ')} · {textVal(o.shipping_town)} · {textVal(o.shipping_destination)}<br/>Prepaid postage: J${Number(o.delivery_fee_jmd||0).toLocaleString('en-JM')} · Courier charge: {o.courier_fee_collect?'Customer pays courier on delivery / collection':'No separate COD charge'}<br/>Amount to verify: {o.has_unpriced?'Product quotation required':`J$${(Number(o.priced_subtotal_jmd||0)+Number(o.delivery_fee_jmd||0)).toLocaleString('en-JM')}`}<br/>Dispatch Wednesday / Saturday only, after cleared payment.</p>}<details><summary>Items and notes</summary><pre>{JSON.stringify(o.lines,null,2)}</pre><p>{textVal(o.notes)}</p>{Boolean(o.receipt_path)&&<button type="button" className="button button-outline-dark" onClick={()=>void viewReceipt(textVal(o.id))}>Open private receipt (60-second link)</button>}</details><BankVerification order={o} busy={busy} onSave={save}/><label>Fulfilment / payment status<select value={textVal(o.status)} disabled={busy} onChange={e=>void save({action:'updateOrder',id:o.id,status:e.target.value})}>{['new_request','pending','awaiting_payment','payment_submitted','payment_verified','processing','ready_for_pickup','dispatched','completed','cancelled','quoted','confirmed','fulfilled'].map(s=><option disabled={s==='payment_verified'} key={s} value={s}>{s.replaceAll('_',' ')}</option>)}</select></label></article>)}</div></div>}
 {tab==='traffic'&&<TrafficDashboard/>}{tab==='storage'&&<StorageDashboard/>}
 {tab==='testimonials'&&<TestimonialsModeration/>}
 {tab==='audit'&&<div className="admin-panel"><h2>Administrative change history</h2><p>Recent owner actions, including banking changes and manual payment verifications. All times are Jamaica local time.</p>{audits.map((a,i)=><p className="admin-audit" key={i}><strong>{textVal(a.event)}</strong> · {textVal(a.entity_id)} · {jamaicaDate(a.created_at)}</p>)}</div>}
 </div></section>;
}