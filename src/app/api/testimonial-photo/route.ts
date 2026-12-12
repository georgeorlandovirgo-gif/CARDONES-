import {NextRequest} from 'next/server';
import {storyPhoto} from '@/lib/server/testimonials';

export const dynamic='force-dynamic';
export async function GET(req:NextRequest){try{return await storyPhoto(req.nextUrl.searchParams.get('id')||'',Number(req.nextUrl.searchParams.get('index')??-1),false);}catch{return new Response('Unavailable',{status:503});}}
