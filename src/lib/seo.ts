import type { Metadata } from "next";
import type { Product } from "./catalog";
import { businessContact } from "./business-contact";

export const SITE_URL = "https://cardonesproducts.com";
export const BRAND_NAME = "Cardone’s Products";
export const HOME_TITLE = "Cardone’s Products | Hair & Skin Oils in Jamaica";
export const HOME_DESCRIPTION = "Discover Cardone’s Jamaican family business and its collection of botanical oils for hair and skin, packaged in St. Elizabeth, Jamaica. Made with you in mind.";
export const PUBLIC_PAGES = ["/", "/shop", "/about", "/faq", "/testimonials", "/accessories", "/contact", "/help", "/policies", "/terms-and-conditions"] as const;
export const isDemo = process.env.NEXT_PUBLIC_STORE_DEMO === "1";
export const absoluteUrl = (path: string) => new URL(path, SITE_URL).href;
export const productPath = (slug: string) => /^[a-z0-9-]{2,100}$/.test(slug) ? "/products/" + slug : null;
const previewImage = {url: absoluteUrl("/og-cardones.jpg"), width:1200, height:630, alt:"Cardone’s botanical oil collection — illustrative presentation"};

export function pageSeo(path:string,title:string,description:string,image?:string):Metadata {
  const fullTitle = path === "/" ? HOME_TITLE : title + " | " + BRAND_NAME;
  return {
    title: path === "/" ? {absolute: HOME_TITLE} : title,
    description,
    ...(!isDemo ? {alternates:{canonical:absoluteUrl(path)}} : {robots:{index:false,follow:false}}),
    openGraph:{type:"website",siteName:BRAND_NAME,locale:"en_JM",title:fullTitle,description,url:absoluteUrl(path),images:[image?{url:image,alt:title}:previewImage]},
    twitter:{card:"summary_large_image",title:fullTitle,description,images:[previewImage.url]}
  };
}
export function publicProductImage(image?:string):string|undefined {
  if(!image) return;
  try {
    const url = new URL(image,SITE_URL);
    if(url.protocol!=="https:" || url.username || url.password) return;
    if(url.origin===SITE_URL && !(url.pathname.startsWith("/images/") || url.pathname==="/api/product-image")) return;
    return url.href;
  } catch { return; }
}
export function sitemapUrls(slugs:readonly string[]) {
  return [...new Set([...PUBLIC_PAGES, ...slugs.map(productPath).filter((p):p is string=>p!==null)])].map(absoluteUrl);
}
export function safeJsonLd(value:unknown) {
  return JSON.stringify(value).replace(/</g,"\\u003c").replace(/>/g,"\\u003e").replace(/&/g,"\\u0026");
}
export const organizationId = SITE_URL+"/#organization";
export function brandGraph() {
 return {"@context":"https://schema.org","@graph":[
   {"@type":"Organization","@id":organizationId,name:BRAND_NAME,alternateName:["Cardone's Products","Cardones Products"],url:SITE_URL+"/",
    logo:{"@type":"ImageObject",url:absoluteUrl("/images/cardones-icon-source.png"),width:1024,height:1024},
    description:HOME_DESCRIPTION,slogan:"Made with you in mind",foundingDate:"2021",
    email:businessContact.info,telephone:businessContact.phone,
    address:{"@type":"PostalAddress",addressLocality:"Woolwich",addressRegion:"St. Elizabeth",addressCountry:"JM"},
    areaServed:{"@type":"Country",name:"Jamaica"}},
   {"@type":"WebSite","@id":SITE_URL+"/#website",url:SITE_URL+"/",name:BRAND_NAME,alternateName:["Cardone's Products","Cardones Products"],publisher:{"@id":organizationId},inLanguage:"en-JM"}
 ]};
}
// A product listing must reflect the actual live catalogue and purchase state.
// No prices, availability, reviews, GTINs or ratings are inferred for unreleased products.
export function productGraph(product:Product,canPurchase:boolean) {
 const path=productPath(product.slug);
 if(!path) return null;
 const url=absoluteUrl(path);
 const graph:Record<string,unknown>[]=[
  {"@type":"BreadcrumbList","itemListElement":[
    {"@type":"ListItem",position:1,name:"Home",item:SITE_URL+"/"},
    {"@type":"ListItem",position:2,name:"Oil collection",item:absoluteUrl("/shop")},
    {"@type":"ListItem",position:3,name:product.name,item:url}
  ]}
 ];
 const image=publicProductImage(product.image);
 const v=product.variants.length===1?product.variants[0]:undefined;
 if(canPurchase && image && v && v.available && (v.stockCount==null||v.stockCount>0) && v.priceJmd!==null && Number.isFinite(v.priceJmd) && v.priceJmd>0){
  graph.push({"@type":"Product","@id":url+"#product",name:product.name,description:product.description,image:[image],url,brand:{"@type":"Brand",name:BRAND_NAME},sku:v.id,
   offers:{"@type":"Offer",url,price:v.priceJmd,priceCurrency:"JMD",availability:"https://schema.org/InStock",seller:{"@id":organizationId}}});
 }
 return {"@context":"https://schema.org","@graph":graph};
}
