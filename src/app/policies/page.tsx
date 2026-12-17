import {pageSeo} from "@/lib/seo";
import type { Metadata } from "next";
import { PoliciesContent } from "@/components/PoliciesContent";
export const metadata:Metadata=pageSeo("/policies","Delivery, Returns & Privacy","Read Cardone’s delivery and pickup options in Jamaica, returns information and privacy practices.");
export default function PoliciesPage(){return <PoliciesContent/>;}
