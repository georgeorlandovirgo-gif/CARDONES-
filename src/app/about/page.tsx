import type { Metadata } from "next";
import Link from "next/link";
import { assetUrl } from "@/lib/asset-url";
import { ArrowRight, Heart, Leaf, MapPin } from "lucide-react";

export const metadata: Metadata = {title:"Our Story",description:"Discover the story of Cardone’s Products, established in Jamaica in 2021 with a vision of providing high-quality oils."};

export default function AboutPage(){
 return <>
  <section className="page-hero"><div className="container">
   <span className="eyebrow">ESTABLISHED 2021 · JAMAICA</span>
   <h1>Our <em>story.</em></h1>
   <h2>Rooted in Jamaica. Inspired by Nature. Made with You in Mind.</h2>
   <p>Cardone’s Products began in 2021 with a simple vision: to provide customers with high-quality oils that could become a trusted part of their everyday hair and skin care routines.</p>
   <p>We believe that quality should never be a compromise and that caring for yourself should not have to be complicated. Inspired by the natural goodness of botanical oils and Jamaica’s rich tradition of natural care, we set out to offer products that embrace the beauty of simplicity.</p>
  </div></section>
  <section className="section about-story"><div className="container about-layout">
   <div className="about-art about-art-photo" style={{backgroundImage:"linear-gradient(180deg,rgba(12,28,21,.04),rgba(12,28,21,.72)),url("+assetUrl("/images/cardones-oil-detail.webp")+")"}}><div className="about-art-ornament">✧</div><strong>CARDONE’S</strong><small>PRODUCTS · EST. 2021</small><span>MADE WITH YOU IN MIND</span></div>
   <div className="about-text"><span className="eyebrow">THE BEGINNING / 2021</span><h2>From humble <em>beginnings.</em></h2>
    <p>Our journey began on a small scale, sharing our oils with customers through personal recommendations and word of mouth. Every purchase, recommendation and returning customer became an important part of our growth.</p>
    <p>What started as a small business with a passion for quality has grown into a vision of building a trusted Jamaican brand, one that reflects care, consistency and attention to detail.</p>
    <p>While our ambitions continue to grow, the principles upon which Cardone’s was founded remain unchanged.</p>
   </div>
  </div></section>
  <section className="about-values"><div className="container value-grid about-values-grid">
   <div><Leaf size={30}/><h3>Quality</h3><p>Without compromise.</p></div>
   <div><Heart size={30}/><h3>Trust</h3><p>Built through care.</p></div>
   <div><MapPin size={30}/><h3>Nature</h3><p>Inspired by simplicity.</p></div>
  </div></section>
  <section className="section about-story"><div className="container about-layout">
   <div className="about-text"><span className="eyebrow">OUR PHILOSOPHY</span><h2>Quality without <em>compromise.</em></h2>
    <p>At Cardone’s, we believe that what goes into your products matters just as much as how they are presented.</p>
    <p>From the selection of our oils to their packaging and presentation, our focus is on delivering quality and creating an experience that reflects the value we place on our customers.</p>
    <p>We embrace the natural simplicity of botanical oils, offering products that complement your personal care routine without unnecessary complexity.</p>
   </div>
   <div className="about-art about-art-photo" role="img" aria-label="Cardone’s botanical oil collection" style={{backgroundImage:"url("+assetUrl("/images/cardones-collection-campaign.webp")+")"}}/>
  </div></section>
  <section className="section about-story"><div className="container about-layout">
   <div className="about-art about-art-photo" style={{backgroundImage:"linear-gradient(180deg,rgba(12,28,21,.05),rgba(12,28,21,.65)),url("+assetUrl("/images/cardones-lifestyle.webp")+")"}}><div className="about-art-ornament">✧</div><strong>JAMAICA</strong><small>OUR ROOTS · OUR IDENTITY</small></div>
   <div className="about-text"><span className="eyebrow">OUR ROOTS</span><h2>Proudly rooted <em>in Jamaica.</em></h2>
    <p>Jamaica is more than where our journey began. It is part of our identity.</p>
    <p>Our appreciation for natural ingredients, traditional care and the entrepreneurial spirit of our island continues to inspire the brand we are building.</p>
    <p>As we grow, we remain committed to establishing a Jamaican brand that customers can recognise, trust and be proud to support.</p>
   </div>
  </div></section>
  <section className="section about-story"><div className="container" style={{maxWidth:"850px",textAlign:"center"}}><div className="about-text">
   <span className="eyebrow">LOOKING AHEAD</span><h2>Our story is still <em>being written.</em></h2>
   <p>As Cardone’s continues to evolve, we look forward to expanding our collection, reaching new customers and introducing more thoughtfully selected products that complement everyday hair and skin care routines.</p>
   <p>Our ambition is not simply to sell oils, but to build lasting relationships with our customers and become a brand synonymous with quality, care and trust.</p>
   <p>Because at Cardone’s, you are at the heart of what we do.</p>
   <h3>CARDONE’S PRODUCTS</h3><p>Established 2021 · Jamaica</p><p><em>“Made with you in mind.”</em></p>
   <Link href="/shop" className="button button-dark">Discover the collection <ArrowRight size={17}/></Link>
  </div></div></section>
 </>;
}
