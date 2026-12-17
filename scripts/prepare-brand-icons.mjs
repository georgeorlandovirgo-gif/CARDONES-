import sharp from 'sharp';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
const dir=new URL('../public/',import.meta.url);
await mkdir(dir,{recursive:true});
const source=await readFile(new URL('images/cardones-icon-source.png',dir));
const render=async n=>sharp(source).resize(n,n,{kernel:'lanczos3'}).png().toBuffer();
// Embed a compact raster copy so the SVG favicon preserves the approved glossy artwork.
const svgImage=await render(256);
await writeFile(new URL('favicon.svg',dir),`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 256 256"><image width="256" height="256" xlink:href="data:image/png;base64,${svgImage.toString('base64')}"/></svg>\n`);
const files={'favicon-16x16.png':16,'favicon-32x32.png':32,'apple-touch-icon.png':180,'android-chrome-192x192.png':192,'android-chrome-512x512.png':512,'icon-master-1024.png':1024};
for(const [name,n] of Object.entries(files)){const b=name==='apple-touch-icon.png'?await sharp({create:{width:n,height:n,channels:4,background:'#ffffff'}}).composite([{input:await render(Math.round(n*.88)),gravity:'centre'}]).flatten({background:'#ffffff'}).png().toBuffer():await render(n);await writeFile(new URL(name,dir),b);const m=await sharp(b).metadata();if(m.width!==n||m.height!==n)throw Error(name+' dimensions');}
const mask=await sharp({create:{width:512,height:512,channels:4,background:'#ffffff'}}).composite([{input:await render(368),gravity:'centre'}]).png().toBuffer();
await writeFile(new URL('maskable-icon-512x512.png',dir),mask);
const sizes=[16,32,48], images=await Promise.all(sizes.map(render));
const header=Buffer.alloc(6+16*sizes.length);header.writeUInt16LE(1,2);header.writeUInt16LE(sizes.length,4);let offset=header.length;
for(let i=0;i<sizes.length;i++){const p=6+16*i;header[p]=header[p+1]=sizes[i];header.writeUInt16LE(1,p+4);header.writeUInt16LE(32,p+6);header.writeUInt32LE(images[i].length,p+8);header.writeUInt32LE(offset,p+12);offset+=images[i].length;}
await writeFile(new URL('favicon.ico',dir),Buffer.concat([header,...images]));
const manifest=JSON.parse(await readFile(new URL('site.webmanifest',dir),'utf8'));
for(const icon of manifest.icons){const m=await sharp(await readFile(new URL(icon.src.split('?')[0].slice(1),dir))).metadata();if(icon.sizes!==m.width+'x'+m.height)throw Error('Manifest icon dimensions');}
console.log('All Cardone’s icon assets generated and validated.');

const social=await sharp(await readFile(new URL('images/cardones-collection-campaign.webp',dir))).resize(1200,630,{fit:'contain',background:'#153c2e'}).flatten({background:'#153c2e'}).jpeg({quality:86,mozjpeg:true}).toBuffer();
await writeFile(new URL('og-cardones.jpg',dir),social);
const socialMeta=await sharp(social).metadata();
if(socialMeta.width!==1200||socialMeta.height!==630||socialMeta.format!=='jpeg')throw Error('Social preview dimensions');
