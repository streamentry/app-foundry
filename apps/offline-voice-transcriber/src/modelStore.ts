import { Asset } from 'expo-asset';
import { Directory, File, Paths } from 'expo-file-system';
import catalog from '../models.json';
import type { ModelId } from './policy';
export type Model = (typeof catalog)[number];
export const models = catalog;
const assets: Partial<Record<ModelId,number>> = {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- Metro statically bundles the model binary.
  tiny: require('../assets/models/ggml-tiny-q5_1.bin'),
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- Metro statically bundles the model binary.
  base: require('../assets/models/ggml-base-q5_1.bin'),
};
const directory=()=>new Directory(Paths.cache,'voice-models-v1');
const target=(m:Model)=>new File(directory(),m.file);
export function available(m:Model) { return m.bundled || target(m).exists; }
export async function modelPath(m:Model):Promise<string>{
  let f:File;
  if(m.bundled){
    const moduleId=assets[m.id as ModelId];
    if(moduleId===undefined) throw new Error('Bundled model is missing.');
    const asset=Asset.fromModule(moduleId);
    // Release assets must already be local. Never fetch a model implicitly.
    if(!asset.localUri && !asset.uri.startsWith('file:')) {
      // Asset.downloadAsync copies the embedded native resource to cache on release.
      // Development Metro URLs are intentionally rejected for transcription.
      if(/^https?:/i.test(asset.uri)) throw new Error('Embedded model unavailable. Install a build containing the weights.');
      await asset.downloadAsync();
    }
    const uri=asset.localUri??asset.uri;
    if(!uri.startsWith('file:')) throw new Error('Bundled model unavailable on device.');
    f=new File(uri);
  } else f=target(m);
  if(!f.exists || await f.digest('SHA-256')!==m.sha256) throw new Error('Model integrity check failed. Reinstall the bundled model or download again.');
  return f.uri;
}
export function downloadModel(m:Model, progress:(n:number)=>void, signal:AbortSignal){
  return (async()=>{
    if(m.bundled) return;
    const dir=directory();dir.create({idempotent:true,intermediates:true});
    const f=target(m), part=new File(dir,m.file+'.part');
    if(f.exists && await f.digest('SHA-256')===m.sha256) return;
    if(part.exists) part.delete();
    const max=m.mb*1_250_000;
    if(Paths.availableDiskSpace < max*2) throw new Error('Not enough free storage for this model.');
    const task=File.createDownloadTask(m.url,part,{signal,sessionType:'foreground',onProgress:({bytesWritten,totalBytes})=>{
      if(bytesWritten>max || totalBytes>max) task.cancel();
      progress(Math.min(99,Math.round(100*bytesWritten/(totalBytes>0?totalBytes:m.mb*1e6))));
    }});
    try{
      await task.downloadAsync();
      if(signal.aborted) throw new Error('Download cancelled.');
      if(!part.exists || part.size>max || await part.digest('SHA-256')!==m.sha256) throw new Error('Model verification failed.');
      if(signal.aborted) throw new Error('Download cancelled.');
      if(f.exists) f.delete();
      await part.move(f);
      progress(100);
    } finally {const staged=new File(dir,m.file+'.part');if(staged.exists) staged.delete();}
  })();
}
export function removeModel(m:Model){if(!m.bundled){const f=target(m);if(f.exists)f.delete();}}
