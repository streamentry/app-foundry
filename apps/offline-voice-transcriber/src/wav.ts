export type WavInfo={channels:number;rate:number;offset:number;frames:number};
export function parseWav(head:Uint8Array,size:number):WavInfo {
  const v=new DataView(head.buffer,head.byteOffset,head.byteLength);
  const str=(p:number,n:number)=>String.fromCharCode(...head.subarray(p,p+n));
  if(head.length<44||str(0,4)!=='RIFF'||str(8,4)!=='WAVE') throw Error('Choose a PCM WAV recording.');
  let channels=0,rate=0,block=0;
  for(let p=12;p+8<=head.length;){
    const id=str(p,4), n=v.getUint32(p+4,true), body=p+8;
    if(body+n>size) throw Error('Truncated WAV file.');
    if(id==='fmt '){
      if(n<16||body+16>head.length) throw Error('Invalid WAV format.');
      channels=v.getUint16(body+2,true);rate=v.getUint32(body+4,true);block=v.getUint16(body+12,true);
      if(v.getUint16(body,true)!==1||v.getUint16(body+14,true)!==16||![1,2].includes(channels)||rate<8000||rate>48000||block!==channels*2) throw Error('Use 16-bit mono/stereo PCM WAV at 8–48 kHz.');
    }
    if(id==='data'){
      if(!block||n%block!==0||n===0||n/block/rate>1200) throw Error('Choose a nonempty WAV up to 20 minutes.');
      return {channels,rate,offset:body,frames:n/block};
    }
    p=body+n+(n%2);
  }
  throw Error('WAV data header not found.');
}
export function mono16k(bytes:Uint8Array,channels:number,rate:number):Float32Array {
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength), frames=bytes.length/(2*channels);
  const out=new Float32Array(Math.floor(frames*16000/rate));
  const sample=(f:number)=>{let x=0;for(let c=0;c<channels;c++)x+=v.getInt16((f*channels+c)*2,true)/32768;return x/channels;};
  for(let i=0;i<out.length;i++){const p=i*rate/16000,l=Math.floor(p),r=Math.min(l+1,frames-1);out[i]=sample(l)+(sample(r)-sample(l))*(p-l);}
  return out;
}
