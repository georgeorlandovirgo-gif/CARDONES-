import sharp from 'sharp';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
const dir=new URL('../public/',import.meta.url);
await mkdir(dir,{recursive:true});
const source=await readFile(new URL('favicon.svg',dir));
const render=async n=>sharp(source,{density:144}).resize(n,n).png().toBuffer();
const files={'favicon-16x16.png':16,'favicon-32x32.png':32,'apple-touch-icon.png':180,'android-chrome-192x192.png':192,'android-chrome-512x512.png':512,'icon-master-1024.png':1024};
for(const [name,n] of Object.entries(files)){const b=await render(n);await writeFile(new URL(name,dir),b);const m=await sharp(b).metadata();if(m.width!==n||m.height!==n)throw Error(name+' dimensions');}
const mask=await sharp({create:{width:512,height:512,channels:4,background:'#f8f3e9'}}).composite([{input:await render(368),gravity:'centre'}]).png().toBuffer();
await writeFile(new URL('maskable-icon-512x512.png',dir),mask);
const sizes=[16,32,48], images=await Promise.all(sizes.map(render));
const header=Buffer.alloc(6+16*sizes.length);header.writeUInt16LE(1,2);header.writeUInt16LE(sizes.length,4);let offset=header.length;
for(let i=0;i<sizes.length;i++){const p=6+16*i;header[p]=header[p+1]=sizes[i];header.writeUInt16LE(1,p+4);header.writeUInt16LE(32,p+6);header.writeUInt32LE(images[i].length,p+8);header.writeUInt32LE(offset,p+12);offset+=images[i].length;}
await writeFile(new URL('favicon.ico',dir),Buffer.concat([header,...images]));
const manifest=JSON.parse(await readFile(new URL('site.webmanifest',dir),'utf8'));
for(const icon of manifest.icons){const m=await sharp(await readFile(new URL(icon.src.split('?')[0].slice(1),dir))).metadata();if(icon.sizes!==m.width+'x'+m.height)throw Error('Manifest icon dimensions');}
console.log('All Cardone’s icon assets generated and validated.');
