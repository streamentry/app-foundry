import { schedule, type Settings } from './core.ts';
export const webPreview = true;
export const read = () => localStorage.getItem('deskbreak-v1');
export const write = (data: string) => localStorage.setItem('deskbreak-v1', data);
export const permit = async () => true;
export const tap = () => {};
export const success = () => {};
export const appVersion = '0';
export const reviewAvailable = async () => false;
export const requestReview = () => {};
export function useKeepAwake() {}
let job: ReturnType<typeof setTimeout> | undefined;
export async function sync(p: Settings) {
  clearTimeout(job);
  const times = schedule(p, Date.now());
  if (times[0])
    job = setTimeout(() => {
      if (document.visibilityState === 'visible') window.dispatchEvent(new Event('deskbreak'));
      void sync(p);
    }, times[0] - Date.now());
  return times;
}
