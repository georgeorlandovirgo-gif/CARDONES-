import type {CardonesBindings} from './cloudflare-data';
// Keep receipt text readable. Never publish originals or expose private files via a URL.
export async function transformImage(env:CardonesBindings,bytes:Buffer,kind:'receipt'|'testimonial'|'product'){
 if(!bytes.length||bytes.length>5*1024*1024||!env.IMAGES)throw Error('Image processing unavailable or invalid size');
 const stream=()=>new Blob([Uint8Array.from(bytes)]).stream();
 const info=await env.IMAGES.info(stream());
 const limit=kind==='receipt'?16000000:25000000;
 if(!['image/jpeg','image/png','image/webp','jpeg','png','webp'].includes(info.format)||!Number.isFinite(info.width)||!Number.isFinite(info.height)||info.width<=0||info.height<=0||info.width*info.height>limit)throw Error('Use a valid JPG, PNG or WebP image within the size limit');
 const size=kind==='receipt'?3000:1600;
 const format=kind==='receipt'?'image/png':'image/jpeg';
 const result=await env.IMAGES.input(stream()).transform({width:size,height:size,fit:'scale-down'}).output({format,quality:kind==='receipt'?undefined:84,anim:false});
 const response=result.response();
 if(!response.ok||response.headers.get('content-type')?.split(';')[0]!==format)throw Error('Image conversion failed');
 const clean=Buffer.from(await response.arrayBuffer());
 if(!clean.length||clean.length>5*1024*1024)throw Error('Processed image exceeds 5 MB');
 // Cloudflare strips GPS/most EXIF by default; remove JPEG APP1/APP13 segments as a
 // further privacy measure for public photos, without altering compressed image data.
 if(format==='image/jpeg'){
  if(clean[0]!==255||clean[1]!==216)throw Error('Invalid JPEG output');
  const parts=[clean.subarray(0,2)];let i=2;
  while(i<clean.length){
   if(clean[i]!==255||i+3>=clean.length)throw Error('Malformed JPEG output');
   const marker=clean[i+1];
   if(marker===218){parts.push(clean.subarray(i));return {bytes:Buffer.concat(parts),mime:format,ext:'jpg'};}
   const length=clean.readUInt16BE(i+2);if(length<2||i+2+length>clean.length)throw Error('Malformed JPEG metadata');
   if(marker!==225&&marker!==237)parts.push(clean.subarray(i,i+2+length));
   i+=2+length;
  }
  throw Error('Incomplete JPEG output');
 }
 return {bytes:clean,mime:format,ext:'png'};
}
