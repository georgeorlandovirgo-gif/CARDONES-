import {bindings} from './cloudflare-store';
import {transformImage} from './cloudflare-images';
export async function normalizeStoryPhoto(bytes:Buffer):Promise<Buffer>{return (await transformImage(bindings(),bytes,'testimonial')).bytes;}
