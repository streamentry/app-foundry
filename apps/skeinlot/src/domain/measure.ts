/** Reads meters, yards or grams as typed: null when left empty, undefined when it is no usable number. */
export function readMeasure(text: string): number | null | undefined {
  const typed = text.trim();
  if (typed === '') return null;
  if (!/^\d{1,5}([.,]\d)?$/.test(typed)) return undefined;
  const n = Number(typed.replace(',', '.'));
  return n > 0 ? n : undefined;
}
