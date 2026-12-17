import type { MetadataRoute } from "next";
import { SITE_URL, isDemo } from "@/lib/seo";
export default function robots():MetadataRoute.Robots {
  if(isDemo) return {rules:{userAgent:"*",disallow:"/"}};
  // The public image and catalogue endpoints remain crawlable for rendered pages.
  return {rules:{userAgent:"*",allow:"/",disallow:["/admin","/api/admin","/api/orders","/api/traffic"]},sitemap:SITE_URL+"/sitemap.xml"};
}
