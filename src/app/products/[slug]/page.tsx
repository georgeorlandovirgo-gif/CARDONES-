import {unstable_noStore as noStore} from "next/cache";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetail } from "@/components/ProductDetail";
import {RelatedCollection} from "@/components/RelatedCollection";
import { products, productBySlug } from "@/lib/catalog";
import { catalog, settings } from "@/lib/server/cloudflare-store";
import { cache } from "react";
import { pageSeo, productPath, publicProductImage, productGraph, safeJsonLd, isDemo } from "@/lib/seo";
const getProduct=cache(async function(slug:string){ if(process.env.NEXT_PUBLIC_STORE_DEMO === "1")return productBySlug(slug);noStore();try{return (await catalog()).find(p=>p.slug===slug);}catch{return undefined;} });
export function generateStaticParams() { return products.map((product)=>({slug:product.slug})); }
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{const {slug}=await params;const product=await getProduct(slug);const path=product&&productPath(product.slug);if(!product||!path)return {title:"Product not found",robots:{index:false,follow:false}};return pageSeo(path,product.name+" in Jamaica",product.description,publicProductImage(product.image));}
export default async function ProductPage({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const product=await getProduct(slug);if(!product)notFound();let canPurchase=false;if(!isDemo&&product.variants.length===1&&product.variants[0].available&&product.variants[0].priceJmd!==null){try{const s=await settings();canPurchase=!s.store_paused&&s.bank_enabled&&Boolean(s.bank_account&&s.bank_name&&s.bank_holder);}catch{ /* Omit offers if current purchasing status cannot be verified. */ }}const graph=isDemo?null:productGraph(product,canPurchase);return <>{graph&&<script type="application/ld+json" dangerouslySetInnerHTML={{__html:safeJsonLd(graph)}}/>}<section className="section detail-section"><ProductDetail product={product}/></section><section className="section more-section"><div className="container"><div className="section-heading"><div><span className="eyebrow">MAKE IT A ROUTINE</span><h2>Pair it with <em>something lovely.</em></h2></div></div><RelatedCollection exclude={product.id}/></div></section></>}