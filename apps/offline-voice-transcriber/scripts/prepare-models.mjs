import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { mkdir, readFile, rename, rm, stat } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { HttpError, withRetry } from './retry.mjs';
const catalog = JSON.parse(await readFile(new URL('../models.json', import.meta.url), 'utf8'));
const dir = new URL('../assets/models/', import.meta.url);
await mkdir(dir, {recursive:true});
async function digest(file) {
  const h=createHash('sha256');
  for await(const chunk of createReadStream(file)) h.update(chunk);
  return h.digest('hex');
}
for(const m of catalog.filter(m=>m.bundled)) {
  const dest=new URL(m.file,dir), tmp=new URL(m.file+'.part',dir);
  if(await stat(dest).then(()=>digest(dest)).catch(()=>null)===m.sha256) continue;
  try {
    await withRetry(async()=>{
      const res=await fetch(m.url,{signal:AbortSignal.timeout(600000)});
      if(!res.ok || !res.body) throw new HttpError(res.status);
      let bytes=0;
      async function* bound(stream){for await(const chunk of stream){bytes+=chunk.length;if(bytes>m.mb*1_250_000) throw new Error('Unexpected model size');yield chunk;}}
      await pipeline(bound(Readable.fromWeb(res.body)),createWriteStream(tmp));
      if(await digest(tmp)!==m.sha256) throw new Error('Model digest mismatch: '+m.id);
      await rename(tmp,dest);
    });
  } finally {await rm(tmp,{force:true});}
}
