import {createClient,type SupabaseClient} from '@supabase/supabase-js';

// Separate PKCE storage prevents a recovery session from opening the normal dashboard.
let recovery:SupabaseClient|null=null;
export function recoveryClient(){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 if(!url||!key||typeof window==='undefined')return null;
 if(!recovery)recovery=createClient(url,key,{auth:{flowType:'pkce',storageKey:'cardones-owner-recovery',persistSession:true,autoRefreshToken:false,detectSessionInUrl:false}});
 return recovery;
}
export const ownerRecoveryUrl='https://cardonesproducts.com/admin/reset-password';
