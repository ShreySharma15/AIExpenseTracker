// Local deterministic rendering of original editable SVG. No remote assets or credentials.
import sharp from 'sharp';
import {readFile,writeFile} from 'node:fs/promises';
const source=await readFile('public/stash-icon.svg');
for(const size of [192,512]){
  await sharp(source).resize(size,size).png().toFile(`public/stash-icon-${size}.png`);
  const inner=Math.floor(size*.65);
  const icon=await sharp(source).resize(inner,inner).png().toBuffer();
  await sharp({create:{width:size,height:size,channels:4,background:'#08336f'}}).composite([{input:icon,gravity:'centre'}]).png().toFile(`public/stash-maskable-${size}.png`);
}
await sharp(source).resize(180,180).png().toFile('public/stash-apple-180.png');
await writeFile('public/stash-wordmark.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 64"><image href="data:image/svg+xml;base64,${source.toString('base64')}" width="64" height="64"/><text x="78" y="46" fill="#041333" font-family="system-ui,sans-serif" font-size="44" font-weight="750" letter-spacing="-2">Stash</text></svg>`);
console.log('Rendered Stash 192/512 icons, maskable variants, Apple icon and editable wordmark.');
