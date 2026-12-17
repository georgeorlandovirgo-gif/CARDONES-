import type { MetadataRoute } from "next";
import { catalog } from "@/lib/server/cloudflare-store";
import { sitemapUrls, isDemo } from "@/lib/seo";
// Use the active production catalogue, not inactive or demonstration products.
export const dynamic = "force-dynamic";
export default async function sitemap():Promise<MetadataRoute.Sitemap> {
 if(isDemo) return [];
 const active = await catalog();
 return sitemapUrls(active.map(p=>p.slug)).map(url=>({url}));
}
