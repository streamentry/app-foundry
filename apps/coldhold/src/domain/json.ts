import { UserError } from './messages.ts';

const damaged = (detail: string): UserError => new UserError('err.backup.damaged', undefined, detail);

/** Small strict readers for untrusted JSON (backup files). Each throws one readable message and keeps the exact cause as detail. */

export function asRecord(value: unknown, label: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw damaged(`${label} is not valid`);
  return value as Record<string, unknown>;
}

export function str(r: Record<string, unknown>, key: string): string {
  const v = r[key];
  if (typeof v !== 'string') throw damaged(`Backup field ${key} is missing`);
  return v;
}

export function nullableStr(r: Record<string, unknown>, key: string): string | null {
  const v = r[key];
  if (v === null || v === undefined) return null;
  if (typeof v !== 'string') throw damaged(`Backup field ${key} is not text`);
  return v;
}

export function num(r: Record<string, unknown>, key: string): number {
  const v = r[key];
  if (typeof v !== 'number') throw damaged(`Backup field ${key} is not a number`);
  return v;
}

export function nullableNum(r: Record<string, unknown>, key: string): number | null {
  const v = r[key];
  if (v === null || v === undefined) return null;
  if (typeof v !== 'number') throw damaged(`Backup field ${key} is not a number`);
  return v;
}

export function assertUnique(ids: readonly string[], detail: string): void {
  if (new Set(ids).size !== ids.length) throw damaged(detail);
}
