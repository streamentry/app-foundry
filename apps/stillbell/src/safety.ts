import { MAX_LOG, parseLog } from './domain.ts';

export type LogHealth = 'empty' | 'ok' | 'partial' | 'unreadable';

/** Judges stored log text before anything can overwrite it. Pure: no storage access. */
export function classifyLog(raw: string | null): LogHealth {
  if (raw === null || raw === '') return 'empty';
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { return 'unreadable'; }
  if (!Array.isArray(parsed)) return 'unreadable';
  // Rows beyond MAX_LOG would be trimmed on the next write, so the stored text is not a faithful copy.
  if (parsed.length > MAX_LOG) return 'partial';
  return parseLog(parsed).length === parsed.length ? 'ok' : 'partial';
}

/** Partial or unreadable saved text must be copied aside before the log is written again. */
export const needsBackup = (h: LogHealth): boolean => h === 'partial' || h === 'unreadable';
