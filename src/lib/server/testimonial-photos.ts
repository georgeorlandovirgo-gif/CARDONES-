import type {CardonesBindings} from './cloudflare-data';
import {transformImage} from './cloudflare-images';
export async function normalizeStoryPhoto(bytes:Buffer,env:CardonesBindings):Promise<Buffer>{return (await transformImage(env,bytes,'testimonial')).bytes;}
