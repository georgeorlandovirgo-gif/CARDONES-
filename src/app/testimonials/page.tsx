import {pageSeo} from "@/lib/seo";
import type {Metadata} from 'next';
import {CustomerStories} from '@/components/CustomerStories';
export const metadata:Metadata=pageSeo("/testimonials","Customer Testimonials","Explore customer stories and share your own Cardone’s hair and skin care experience.");
export default function TestimonialsPage(){return <CustomerStories/>;}
