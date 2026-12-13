// Compatible with Workers and Node; do not rely on AbortSignal.timeout.
export async function fetchWithTimeout(url:string,init:RequestInit,ms:number,request:typeof fetch=fetch){
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),ms);
 try{return await request(url,{...init,signal:controller.signal});}
 finally{clearTimeout(timer);}
}
