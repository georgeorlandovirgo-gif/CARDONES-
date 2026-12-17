import {CustomerCare} from '@/components/CustomerCare';
import {TrafficTracker} from '@/components/TrafficTracker';
import type { Metadata } from "next";
import { SITE_URL, HOME_TITLE, HOME_DESCRIPTION } from "@/lib/seo";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { StoreProvider } from "@/components/StoreProvider";
import { CartDrawer } from "@/components/CartDrawer";
import { CatalogProvider } from "@/components/CatalogProvider";
import { MerchantProvider } from "@/components/MerchantProvider";
import "./globals.css";
import {RevealMotion} from "@/components/RevealMotion";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: HOME_TITLE, template: "%s | Cardone’s Products" },
  description: HOME_DESCRIPTION,
  applicationName: "Cardone’s Products",
  manifest: "/site.webmanifest?v=20261216",
  icons: { icon: [{url:"/android-chrome-192x192.png",type:"image/png",sizes:"192x192"},{url:"/favicon.ico?v=20261216",sizes:"16x16 32x32 48x48"},{url:"/favicon-16x16.png?v=20261216",type:"image/png",sizes:"16x16"},{url:"/favicon-32x32.png?v=20261216",type:"image/png",sizes:"32x32"},{url:"/favicon.svg?v=20261216",type:"image/svg+xml",sizes:"any"}], apple:[{url:"/apple-touch-icon.png?v=20261216",sizes:"180x180"}] },
  appleWebApp: {capable:true,title:"Cardone’s",statusBarStyle:"default"},
  robots: process.env.NEXT_PUBLIC_STORE_DEMO === "1" ? { index:false, follow:false } : { index:true, follow:true },
};
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>) {
  return <html lang="en"><body><a className="skip-link" href="#main-content">Skip to content</a>{process.env.NEXT_PUBLIC_STORE_DEMO === "1" && <div className="preview-ribbon">CARDONE’S PREVIEW STORE · FOR TESTING ONLY · NO REAL ORDERS OR PAYMENTS</div>}<CatalogProvider><MerchantProvider><StoreProvider><Header/><RevealMotion/><TrafficTracker/><main id="main-content">{children}</main><Footer/><CustomerCare/><CartDrawer/></StoreProvider></MerchantProvider></CatalogProvider></body></html>;
}
