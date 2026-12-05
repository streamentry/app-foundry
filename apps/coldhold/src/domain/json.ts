/** Small strict readers for untrusted JSON (backup files). Each throws a RangeError a person can read. */

export function asRecord(value: unknown, label: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new RangeError(`${label} is not valid`);
  return value as Record<string, unknown>;
}

export function str(r: Record<string, unknown>, key: string): string {
  const v = r[key];
  if (typeof v !== 'string') throw new RangeError(`Backup field ${key} is missing`);
  return v;
}

export function nullableStr(r: Record<string, unknown>, key: string): string | null {
  const v = r[key];
  if (v === null || v === undefined) return null;
  if (typeof v !== 'string') throw new RangeError(`Backup field ${key} is not text`);
  return v;
}

export function num(r: Record<string, unknown>, key: string): number {
  const v = r[key];
  if (typeof v !== 'number') throw new RangeError(`Backup field ${key} is not a number`);
  return v;
}

export function nullableNum(r: Record<string, unknown>, key: string): number | null {
  const v = r[key];
  if (v === null || v === undefined) return null;
  if (typeof v !== 'number') throw new RangeError(`Backup field ${key} is not a number`);
  return v;
}

export function assertUnique(ids: readonly string[], label: string): void {
  if (new Set(ids).size !== ids.length) throw new RangeError(`Backup has duplicate ${label}`);
}
