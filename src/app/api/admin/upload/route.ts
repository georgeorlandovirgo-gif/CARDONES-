import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import {owner} from '@/lib/server/cloudflare-admin';
import {bindings} from '@/lib/server/cloudflare-store';
import {transformImage} from '@/lib/server/cloudflare-images';
import {putPrivate} from '@/lib/server/cloudflare-storage';
import {limitedForm} from '@/lib/server/upload';
export const runtime='nodejs';
export async function POST(req:NextRequest){
 try{
  if(!await owner(req))return NextResponse.json({error:'Owner only'},{status:403});
  const form=await limitedForm(req,5*1024*1024+16000);const image=form.get('image');
  if(!(image instanceof File))return NextResponse.json({error:'Select a product image.'},{status:400});
  if(image.size>5*1024*1024||image.size===0)return NextResponse.json({error:'Image must be under 5 MB.'},{status:400});
  const buf=Buffer.from(await image.arrayBuffer());
  const jpg=buf.subarray(0,3).equals(Buffer.from([0xff,0xd8,0xff]));
  const png=buf.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex'));
  const webp=buf.toString('ascii',0,4)==='RIFF'&&buf.toString('ascii',8,12)==='WEBP';
  if(!jpg&&!png&&!webp)return NextResponse.json({error:'Only genuine JPEG, PNG or WebP images are accepted.'},{status:400});
  const clean=await transformImage(bindings(),buf,'product');const ext=clean.ext;
  const path=`products/${randomUUID()}.${ext}`;
  await putPrivate(bindings(),'product',path,Uint8Array.from(clean.bytes).buffer);
  return NextResponse.json({url:'/api/product-image?key='+encodeURIComponent(path)},{headers:{'Cache-Control':'no-store'}});
 }catch{return NextResponse.json({error:'Image upload unavailable.'},{status:503});}
}