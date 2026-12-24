/** Whether this phone writes times on a 24-hour clock. */
function uses24(): boolean {
  try {
    return !/[ap]\.?\s?m/i.test(new Date(2026, 0, 1, 15).toLocaleTimeString(undefined, { hour: 'numeric' }));
  } catch {
    return true;
  }
}
export const h24 = uses24();
