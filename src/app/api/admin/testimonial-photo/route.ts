import {NextRequest} from 'next/server';
import {storyPhoto} from '@/lib/server/testimonials';
import {owner} from '@/lib/server/cloudflare-admin';
export const dynamic='force-dynamic';
export async function GET(req:NextRequest){try{if(!await owner(req))return new Response('Forbidden',{status:403});return await storyPhoto(req.nextUrl.searchParams.get('id')||'',Number(req.nextUrl.searchParams.get('index')??-1),true);}catch{return new Response('Unavailable',{status:503});}}
