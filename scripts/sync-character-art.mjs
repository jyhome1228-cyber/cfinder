import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { LETTER_IMAGES } from '../assets/ui/letter-art.js';
const dir = new URL('../assets/characters/', import.meta.url);
await mkdir(dir, {recursive:true});
for (const code of ['R','I','A','S','E','C']) {
  const target = new URL(code + '.webp', dir);
  const existing = await readFile(target).catch(() => null);
  const valid = b => b && b.length > 1000 && b.subarray(0,4).toString() === 'RIFF' && b.subarray(8,12).toString() === 'WEBP';
  if (valid(existing)) continue;
  let last;
  for (let attempt=0;attempt<3;attempt++) {
    try {
      const response = await fetch(LETTER_IMAGES[code], {signal:AbortSignal.timeout(20000)});
      if (!response.ok) throw new Error('HTTP '+response.status);
      const bytes = Buffer.from(await response.arrayBuffer());
      if (!valid(bytes)) throw new Error('Invalid source WebP');
      await writeFile(target, bytes);
      console.log(code, bytes.length);
      last = null; break;
    } catch (error) { last = error; }
  }
  if (last) throw last;
}
