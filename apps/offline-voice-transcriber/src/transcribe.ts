import {File} from 'expo-file-system';
import {initWhisper} from 'whisper.rn';
import {parseWav,mono16k} from './wav';
import {modelPath,type Model} from './modelStore';
import type {Segment} from './policy';
export async function transcribe(uri:string,model:Model,language:string,signal:AbortSignal,onProgress:(n:number)=>void,onPartial:(text:string)=>void){
  if(!uri.startsWith('file:')) throw Error('A local audio file is required.');
  const source=new File(uri);
  if(!source.exists||source.size>235_000_000) throw Error('Audio file unavailable or too large.');
  const h=source.open();
  let context:Awaited<ReturnType<typeof initWhisper>>|undefined;
  const segments:Segment[]=[];
  let text='';
  try {
    const info=parseWav(await h.readBytes(Math.min(source.size,1_048_576)),source.size);
    if(signal.aborted) throw Error('Cancelled.');
    const path=await modelPath(model);
    if(signal.aborted) throw Error('Cancelled.');
    context=await initWhisper({filePath:path,useGpu:true,useCoreMLIos:false});
    for(let start=0;start<info.frames;start+=info.rate*30){
      if(signal.aborted) throw Error('Cancelled.');
      const frames=Math.min(info.rate*30,info.frames-start);
      h.offset=info.offset+start*info.channels*2;
      const bytes=await h.readBytes(frames*info.channels*2);
      if(bytes.length!==frames*info.channels*2) throw Error('Audio file changed during transcription.');
      const samples=mono16k(bytes,info.channels,info.rate);
      if(signal.aborted) throw Error('Cancelled.');
      if(!samples.some(s=>Math.abs(s)>0.0005)){onProgress(100*(start+frames)/info.frames);continue;}
      const job=context.transcribeData(samples.buffer as ArrayBuffer,{language,maxThreads:4,onProgress:p=>onProgress(100*(start+frames*p/100)/info.frames)});
      const stop=()=>{void job.stop().catch(()=>{});};
      signal.addEventListener('abort',stop,{once:true});
      try {
        const result=await job.promise;
        if(signal.aborted||result.isAborted) throw Error('Cancelled.');
        text=[text,result.result.trim()].filter(Boolean).join(' ');
        const offset=100*start/info.rate, end=100*(start+frames)/info.rate;
        for(const s of result.segments){const t0=Math.max(offset,s.t0+offset),t1=Math.min(end,s.t1+offset);if(Number.isFinite(t0)&&Number.isFinite(t1)&&t1>t0)segments.push({text:s.text,t0,t1});}
        onPartial(text);
      }finally{signal.removeEventListener('abort',stop);}
    }
    return {text,segments};
  }finally{h.close();await context?.release();}
}
