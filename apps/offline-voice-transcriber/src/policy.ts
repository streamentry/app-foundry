export type ModelId = 'tiny' | 'base' | 'small' | 'turbo';
export const gib = 1024 ** 3;
export function recommended(memory: number | null): ModelId {
  return memory !== null && Number.isFinite(memory) && memory >= 3.5 * gib ? 'base' : 'tiny';
}
export function compatible(minGiB: number, memory: number | null): boolean {
  return minGiB === 0 || (memory !== null && Number.isFinite(memory) && memory >= minGiB * gib);
}
export type Segment = { text: string; t0: number; t1: number };
export function srt(segments: Segment[]): string {
  const fmt=(cs:number)=>{
    const ms=Math.max(0,Math.round(cs*10)), h=Math.floor(ms/3600000), m=Math.floor(ms/60000)%60, s=Math.floor(ms/1000)%60;
    return [h,m,s].map(x=>String(x).padStart(2,'0')).join(':')+','+String(ms%1000).padStart(3,'0');
  };
  return segments.filter(s=>s.text.trim()&&Number.isFinite(s.t0)&&Number.isFinite(s.t1)&&s.t0>=0&&s.t1>s.t0).map((s,i)=>
    (i+1)+'\n'+fmt(s.t0)+' --> '+fmt(s.t1)+'\n'+s.text.trim()+'\n').join('\n');
}
