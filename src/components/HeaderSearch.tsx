'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {Search,X,ArrowUpRight} from 'lucide-react';
import {useCatalog} from './CatalogProvider';
import {searchProducts} from '@/lib/product-search';
import {jmd} from '@/lib/money';
export function HeaderSearch({open,onClose}:{open:boolean;onClose:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null);
 const input=useRef<HTMLInputElement>(null);
 const [query,setQuery]=useState('');
 const products=useCatalog();
 const results=searchProducts(products,query);
 useEffect(()=>{const d=dialog.current;if(!d)return;if(open){setQuery('');if(!d.open)d.showModal();input.current?.focus();}else if(d.open)d.close();},[open]);
 return <dialog ref={dialog} className="header-search-dialog" aria-labelledby="header-search-title" onCancel={e=>{e.preventDefault();onClose();}} onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
 <div className="header-search-content"><div className="header-search-heading"><div><span className="eyebrow">THE CARDONE’S COLLECTION</span><h2 id="header-search-title">Find your oil.</h2></div><button type="button" className="icon-button" aria-label="Close search" onClick={onClose}><X size={24}/></button></div>
 <div className="header-search-field"><Search size={21}/><input ref={input} type="search" aria-label="Search products" placeholder="Search oils, hair care, skin care…" value={query} onChange={e=>setQuery(e.target.value)} autoComplete="off"/>{query&&<button type="button" className="icon-button" aria-label="Clear search" onClick={()=>{setQuery('');input.current?.focus();}}><X size={17}/></button>}</div>
 <p className="header-search-caption" aria-live="polite">{query.trim()?results.length+' matching '+(results.length===1?'oil':'oils'):'Explore our botanical oils'}</p>
 <div className="header-search-results">{results.map(p=>{const prices=p.variants.filter(v=>v.available&&v.stockCount!==0&&v.priceJmd!==null).map(v=>v.priceJmd!);const status=prices.length?jmd(Math.min(...prices)):p.variants.some(v=>v.available&&v.stockCount!==0)?'Price on request':p.variants.some(v=>v.available&&v.stockCount===0)?'Sold out':'Coming soon';return <Link key={p.id} href={'/products/'+p.slug} onClick={onClose}><span><strong>{p.name}</strong><small>{p.subtitle}</small></span><span className="header-search-status">{status}<ArrowUpRight size={16}/></span></Link>;})}</div>
 {!results.length&&<p>No matching oils. Try another name or search for hair or skin.</p>}
 <Link href="/shop" onClick={onClose} className="button button-dark">View entire collection</Link></div></dialog>;
}
