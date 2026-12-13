import 'server-only';
import {d1,bindings} from './cloudflare-store';
import {jsonArray} from './cloudflare-data';
export const storyBucket='cardones-testimonials';
export function storiesReady(){try{bindings();return true;}catch{return false;}}
export const acceptsStories=()=>storiesReady()&&process.env.TESTIMONIAL_SUBMISSIONS_ENABLED==='true'&&Boolean(process.env.RATE_LIMIT_SECRET);
export async function listStories(admin=false,status='approved',page=0){
 const filter=admin&&status==='all'?'':' WHERE status=?';
 const columns=admin?'*':'id,display_name,product_id,product_name,title,story,duration,published_at,photos';
 const query=d1().prepare('SELECT '+columns+' FROM store_testimonials'+filter+' ORDER BY '+(admin?'created_at':'published_at')+' DESC,id LIMIT 13 OFFSET ?');
 const result=await query.bind(...(filter?[admin?status:'approved',page*12]:[page*12])).all();
 if(!result.success)throw Error('Stories unavailable');
 const stories=result.results.slice(0,12).map(row=>({...row,photos:jsonArray(row.photos).map((raw,i)=>{
 const p=raw as {label:string;caption:string};
 return {label:p.label,caption:p.caption,url:(admin?'/api/admin/testimonial-photo':'/api/testimonial-photo')+'?id='+encodeURIComponent(String(row.id))+'&index='+i};
 })}));
 return {stories,hasMore:result.results.length>12};
}
export async function storyPhoto(id:string,index:number,admin=false){
 if(!/^[a-f0-9-]{36}$/i.test(id)||!Number.isInteger(index)||index<0||index>2)return new Response('Not found',{status:404});
 const row=await d1().prepare('SELECT photos FROM store_testimonials WHERE id=?'+(admin?'':" AND status='approved'")).bind(id).first<{photos:string}>();
 if(!row)return new Response('Not found',{status:404});
 const p=jsonArray(row.photos)[index] as {path?:string}|undefined;
 if(!p?.path||!new RegExp('^testimonials/'+id+'/[a-f0-9-]{36}\\.jpg$','i').test(p.path))return new Response('Not found',{status:404});
 const object=await bindings().CARDONES_TESTIMONIALS.get(p.path);
 if(!object)return new Response('Not found',{status:404});
 return new Response(object.body,{headers:{'Content-Type':'image/jpeg','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'"}});
}
