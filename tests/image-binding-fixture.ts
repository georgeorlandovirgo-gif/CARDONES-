// Local test double only: exercises adapter contract and privacy checks, not live Cloudflare.
import sharp from 'sharp';
import type {CardonesBindings} from '../src/lib/server/cloudflare-data';
async function bytes(stream:ReadableStream<Uint8Array>){return Buffer.from(await new Response(stream).arrayBuffer());}
export const imageTestBindings={IMAGES:{
 async info(stream:ReadableStream<Uint8Array>){const m=await sharp(await bytes(stream)).metadata();return {format:m.format,width:m.width,height:m.height};},
 input(stream:ReadableStream<Uint8Array>){return {transform(options:{width:number;height:number}){return {async output(out:{format:string;quality?:number}){const image=sharp(await bytes(stream)).resize(options.width,options.height,{fit:'inside',withoutEnlargement:true});const data=await (out.format==='image/png'?image.png():image.jpeg({quality:out.quality})).toBuffer();return {response:()=>new Response(Uint8Array.from(data),{headers:{'Content-Type':out.format}})};}};}};}
}} as unknown as CardonesBindings;
