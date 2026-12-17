import { test } from "node:test";
import assert from "node:assert/strict";
import { brandGraph, pageSeo, productGraph, safeJsonLd, sitemapUrls, SITE_URL, publicProductImage } from "../src/lib/seo";
import { products } from "../src/lib/catalog";

test("sitemap uses the production domain, unique public URLs and valid active slugs",()=>{
 const urls=sitemapUrls(["castor-oil","castor-oil","avocado-oil","../admin","https://elsewhere.test"]);
 assert.ok(urls.includes(SITE_URL+"/"));
 assert.equal(urls.filter(x=>x.endsWith("/products/castor-oil")).length,1);
 assert.ok(urls.every(x=>x.startsWith(SITE_URL+"/")&&!x.includes("/admin")&&!x.includes("/checkout")&&!x.includes("/track-order")));
});
test("each public page gets its own canonical and matching social metadata",()=>{
 const meta=pageSeo("/contact","Contact","Contact information");
 assert.equal(meta.alternates?.canonical,SITE_URL+"/contact");
 assert.equal(meta.openGraph?.url,SITE_URL+"/contact");
 assert.notEqual(meta.title,pageSeo("/shop","Shop","Shop").title);
});
test("brand identity uses the approved logo and actual business name",()=>{
 const [org,website]=brandGraph()["@graph"];
 assert.equal(org.name,"Cardone’s Products");
 assert.equal(website.url,SITE_URL+"/");
 assert.equal(org.logo?.url,SITE_URL+"/images/cardones-icon-source.png");
});
test("offer reflects real price and availability, never coming soon or paused stock",()=>{
 const castor=products[0];
 const offer=productGraph(castor,true)?.["@graph"].find(x=>x["@type"]==="Product")?.offers as Record<string,unknown>;
 assert.equal(offer.price,1800);
 assert.equal(offer.priceCurrency,"JMD");
 assert.equal(offer.availability,"https://schema.org/InStock");
 for(const product of [products[1],{...castor,variants:[{...castor.variants[0],stockCount:0}]},{...castor,variants:[{...castor.variants[0],priceJmd:null}]}]){
  assert.equal(productGraph(product,true)?.["@graph"].some(x=>x["@type"]==="Product"),false);
 }
 assert.equal(productGraph(castor,false)?.["@graph"].some(x=>x["@type"]==="Product"),false);
});
test("JSON-LD escapes script closing tags and does not accept unsafe or private image URLs",()=>{
 const value={name:"</script><script>alert(1)</script>&"};
 const json=safeJsonLd(value);
 assert.ok(!json.includes("<"));
 assert.deepEqual(JSON.parse(json),value);
 assert.equal(publicProductImage("javascript:alert(1)"),undefined);
 assert.equal(publicProductImage("/api/admin/receipt"),undefined);
 assert.equal(publicProductImage("/images/castor-bottle.webp"),SITE_URL+"/images/castor-bottle.webp");
});
