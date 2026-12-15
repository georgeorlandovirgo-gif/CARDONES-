"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Menu, Search, ShoppingBag, X, Leaf } from "lucide-react";
import { HeaderSearch } from "./HeaderSearch";
import { useStore } from "@/components/StoreProvider";

const links = [
  { href: "/shop", text: "The collection" },
  { href: "/about", text: "Our story" },
  { href: "/faq", text: "Oil routines" },
  { href: "/testimonials", text: "Testimonials" },
  { href: "/accessories", text: "Accessories" },
  { href: "/contact", text: "Contact" },
];
export function Header() {
  const pathname = usePathname();
  const { count, setCartOpen } = useStore();
  const [searchOpen,setSearchOpen]=useState(false);
  const searchRef=useRef<HTMLButtonElement>(null);
  const closeSearch=()=>{setSearchOpen(false);requestAnimationFrame(()=>searchRef.current?.focus());};
  const [mobileOpen, setMobileOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { setMobileOpen(false); setSearchOpen(false); }, [pathname]);
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") { setMobileOpen(false); menuRef.current?.focus(); } };
    const onPointer = (event: PointerEvent) => { if (event.target instanceof Node && !headerRef.current?.contains(event.target)) setMobileOpen(false); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("pointerdown", onPointer); };
  }, [mobileOpen]);
  return <>
    <div className="announcement announcement-luxe"><span className="announcement-flag">🇯🇲</span><span>{pathname?.replace(/\/$/,"")==="/accessories"?"ROOTED IN JAMAICA":"ROOTED IN JAMAICA · MADE WITH YOU IN MIND"}</span><span className="announcement-right">THE CARDONE’S BOTANICAL COLLECTION</span></div>
    <header ref={headerRef} className="header header-luxe"><div className="container header-inner">
      <button ref={menuRef} type="button" className="icon-button mobile-menu" onClick={() => setMobileOpen(v=>!v)} aria-expanded={mobileOpen} aria-controls="mobile-navigation" aria-label={mobileOpen?"Close menu":"Open menu"}>{mobileOpen?<X size={23}/>:<Menu size={23}/>}</button>
      <Link href="/" className="wordmark wordmark-luxe" onClick={() => setMobileOpen(false)} aria-label="Cardone's Products home"><span className="wordmark-leaf"><Leaf size={16} strokeWidth={1.4}/></span><span className="wordmark-name">CARDONE’S</span><span className="wordmark-sub"><i/>PRODUCTS<i/></span></Link>
      <nav className="main-nav" aria-label="Main navigation">{links.map(x=><Link key={x.href} href={x.href} className={pathname===x.href ? "active" : ""}>{x.text}</Link>)}</nav>
      <div className="header-actions"><button ref={searchRef} type="button" className="icon-button search-trigger" aria-label="Search products" aria-haspopup="dialog" aria-expanded={searchOpen} onClick={()=>{setMobileOpen(false);setSearchOpen(true);}}><Search size={21} strokeWidth={1.6}/></button><span className="header-actions-rule"/><button className="icon-button bag-trigger" onClick={()=>{setMobileOpen(false);setCartOpen(true);}} aria-label={`Open shopping bag, ${count} items`}><ShoppingBag size={22} strokeWidth={1.6}/>{count>0&&<span className="bag-count">{count}</span>}</button><span className="header-bag-label">BAG</span></div>
    </div>
    {mobileOpen && <div className="mobile-nav" id="mobile-navigation"><nav aria-label="Mobile navigation">{links.map(x=><Link key={x.href} href={x.href} onClick={()=>setMobileOpen(false)}>{x.text}<ArrowRight size={18}/></Link>)}</nav></div>}
    </header>
    <HeaderSearch open={searchOpen} onClose={closeSearch}/>
  </>;
}