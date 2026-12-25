import { parsePlan, type Plan } from './plan.ts';

const APP = 'patchyard';
const FORMAT = 1;
/** The most plans the app holds, so that whatever is saved also fits in a backup and comes back from it. */
export const MAX_PLANS = 500;
export const MAX_BACKUP_BYTES = 20_000_000;

/** How many more plans can be saved. */
export const roomFor = (saved: number): number => Math.max(0, MAX_PLANS - saved);

export function backupText(plans: readonly Plan[], now: Date): string {
  if (plans.length > MAX_PLANS) throw new RangeError(`A backup holds up to ${MAX_PLANS} plans.`);
  return JSON.stringify({ app: APP, format: FORMAT, savedAt: now.toISOString(), plans });
}

/** Checks the whole file before returning anything. The messages are shown to the quilter. */
export function parseBackup(text: string): readonly Plan[] {
  let doc: { app?: unknown; format?: unknown; plans?: unknown } | null;
  try {
    doc = JSON.parse(text) as typeof doc;
  } catch {
    throw new RangeError('This file is not a Patchyard backup.');
  }
  if (typeof doc !== 'object' || doc === null || doc.app !== APP)
    throw new RangeError('This file is not a Patchyard backup.');
  if (typeof doc.format === 'number' && doc.format > FORMAT)
    throw new RangeError('This backup was made by a newer version. Update Patchyard first.');
  if (doc.format !== FORMAT || !Array.isArray(doc.plans))
    throw new RangeError('This backup is damaged. Nothing was restored.');
  if (doc.plans.length > MAX_PLANS)
    throw new RangeError(`This backup has more than ${MAX_PLANS} plans. Nothing was restored.`);
  let plans: readonly Plan[];
  try {
    plans = doc.plans.map(parsePlan);
  } catch {
    throw new RangeError('A plan in this backup is damaged. Nothing was restored.');
  }
  if (new Set(plans.map((p) => p.id)).size !== plans.length)
    throw new RangeError('This backup lists a plan twice. Nothing was restored.');
  return plans;
}

const content = (p: Plan): string => JSON.stringify({ ...p, id: '' });

/**
 * What a restore adds. Saved plans are never replaced: a plan that is already here is skipped, and one that was changed
 * since the backup comes back beside it under a new id. Restoring the same file again adds nothing.
 */
export function plansToAdd(
  saved: readonly Plan[],
  incoming: readonly Plan[],
  newId: () => string,
): readonly Plan[] {
  const here = new Set(saved.map(content));
  const ids = new Set(saved.map((p) => p.id));
  return incoming
    .filter((p) => !here.has(content(p)))
    .map((p) => (ids.has(p.id) ? { ...p, id: newId() } : p));
}
