import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {d1} from '@/lib/server/cloudflare-store';
import {owner} from '@/lib/server/cloudflare-admin';
import {listStories} from '@/lib/server/testimonials';
export const dynamic='force-dynamic';
function reply(data:unknown,status=200){return NextResponse.json(data,{status,headers:{'Cache-Control':'no-store'}});}
export async function GET(req:NextRequest){try{
 if(!await owner(req))return reply({message:'Owner access required.'},403);
 const status=req.nextUrl.searchParams.get('status')||'pending';const page=Number(req.nextUrl.searchParams.get('page')||0);
 if(!['pending','approved','rejected','hidden','all'].includes(status)||!Number.isInteger(page)||page<0||page>10000)return reply({message:'Invalid filter.'},400);
 return reply(await listStories(true,status,page));
 }catch{return reply({message:'Testimonial management is unavailable. Check migration 004.'},503);}}
export async function PATCH(req:NextRequest){try{
 const admin=await owner(req);if(!admin)return reply({message:'Owner access required.'},403);
 const parsed=z.object({id:z.string().uuid(),status:z.enum(['approved','rejected','hidden'])}).strict().safeParse(await req.json());
 if(!parsed.success)return reply({message:'Invalid review decision.'},400);
 const {id,status}=parsed.data,sb=d1();const result=await sb.batch([
 sb.prepare("INSERT INTO store_admin_audit(admin_user_id,event,entity_id,before_data,after_data) SELECT ?,'testimonial_moderated',id,json_object('status',status),json_object('status',?) FROM store_testimonials WHERE id=?").bind(admin.id,status,id),
 sb.prepare("UPDATE store_testimonials SET status=?,reviewed_by=?,updated_at=CURRENT_TIMESTAMP,published_at=CASE WHEN ?='approved' THEN coalesce(published_at,CURRENT_TIMESTAMP) ELSE NULL END WHERE id=? AND changes()=1").bind(status,admin.id,status,id)
 ]);
 return !result.every(r=>r.success&&r.meta.changes===1)?reply({message:'Decision was not saved. Please retry.'},503):reply({ok:true});
 }catch{return reply({message:'Decision could not be saved.'},503);}}
