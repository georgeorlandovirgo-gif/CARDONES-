import {pageSeo} from "@/lib/seo";
import type { Metadata } from "next";
import Link from "next/link";
export const metadata:Metadata=pageSeo("/accessories","Accessories — Coming Soon","Discover the upcoming Cardone’s accessories collection and explore our botanical hair and skin oils.");
export default function AccessoriesPage(){return <section className="page-hero section"><div className="container" style={{textAlign:"center",paddingBlock:"clamp(3rem, 8vw, 7rem)"}}><span className="eyebrow">THE CARDONE’S COLLECTION</span><h1>Accessories</h1><h2><em>Coming soon.</em></h2><p>Discover our upcoming accessories collection.</p><Link href="/shop" className="button">Explore our oils</Link></div></section>;}
