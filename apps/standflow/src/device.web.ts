const key = 'StandFlow-v1';
type BrowserHost = { runtime?: { id?: string; sendMessage: (o: object) => Promise<unknown> } };
const host = (globalThis as typeof globalThis & { chrome?: BrowserHost }).chrome?.runtime;
export const environment = host?.id ? 'desktop' : 'browser';
export const read = () => localStorage.getItem(key);
export const write = (s: string) => localStorage.setItem(key, s);
export const allow = async () => true;
export function useKeepAwake() {}
export function finish() {
  try {
    navigator.vibrate?.(80);
  } catch {
    // Vibration is optional; some browsers block it.
  }
}
export async function exportData(s: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([s], { type: 'application/json' }));
  a.download = key + '.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
let handle: ReturnType<typeof setTimeout>;
export async function alertAt(time: number, body: string, daily = false) {
  clearTimeout(handle);
  if (environment === 'desktop') {
    const result = await host?.sendMessage({ time, body });
    if (!result) throw Error('alarm');
    return;
  }
  if (!time) return;
  const date = new Date(time);
  if (daily && time < Date.now()) date.setDate(date.getDate() + 1);
  handle = setTimeout(
    () => {
      if (document.visibilityState === 'visible') window.dispatchEvent(new Event('reminder'));
      if (daily) {
        date.setDate(date.getDate() + 1);
        void alertAt(date.getTime(), body, true);
      }
    },
    Math.max(0, date.getTime() - Date.now()),
  );
}
