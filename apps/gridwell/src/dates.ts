/** Local calendar day as YYYY-MM-DD (the daily puzzle follows the device's own date). */
export function dayKey(date: Date): string {
  if (Number.isNaN(date.getTime())) throw new RangeError('Invalid date');
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}
