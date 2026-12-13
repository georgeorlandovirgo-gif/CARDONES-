import {NextRequest,NextResponse} from 'next/server';
import {d1} from '@/lib/server/cloudflare-store';
import {owner} from '@/lib/server/cloudflare-admin';
export const dynamic='force-dynamic';
export async function GET(req:NextRequest){const reply=(x:unknown,status=200)=>NextResponse.json(x,{status,headers:{'Cache-Control':'no-store'}});try{
 if(!await owner(req))return reply({message:'Owner access required.'},403);
 const days=Number(req.nextUrl.searchParams.get('days')||30);if(![7,30,90].includes(days))return reply({message:'Invalid reporting period.'},400);
 const sb=d1(),where=" WHERE viewed_at>=datetime(date('now','-5 hours'),?,'+5 hours')",offset='-'+(days-1)+' days';
 const [totals,daily,pages]=await Promise.all([sb.prepare('SELECT count(*) AS pageViews,count(DISTINCT session_key) AS visits FROM store_page_views'+where).bind(offset).first(),sb.prepare("SELECT date(viewed_at,'-5 hours') AS day,count(*) AS views,count(DISTINCT session_key) AS visits FROM store_page_views"+where+' GROUP BY day ORDER BY day').bind(offset).all(),sb.prepare('SELECT path,count(*) AS views FROM store_page_views'+where+' GROUP BY path ORDER BY views DESC LIMIT 20').bind(offset).all()]);if(!totals||!daily.success||!pages.success)throw Error();const data={...totals,daily:daily.results,pages:pages.results};
 return reply({...data,enabled:process.env.TRAFFIC_ENABLED==='true'&&Boolean(process.env.TRAFFIC_SECRET)});
 }catch{return reply({message:'Traffic reports are unavailable. Check database migration 005 and server configuration.'},503);}}
