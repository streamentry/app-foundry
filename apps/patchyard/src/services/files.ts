import { Platform, Share } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { MAX_BACKUP_BYTES, backupText, parseBackup } from '../core/backup.ts';
import { workOut } from '../core/cutlist.ts';
import type { Plan } from '../core/plan.ts';
import { planText } from '../core/words.ts';

const PREFIX = 'patchyard-';

/** Removes copies made for sharing, so deleted plans do not live on in the cache. */
export function clearCopies(): void {
  for (const f of Paths.cache.list())
    if (f instanceof File && f.name.startsWith(PREFIX)) f.delete();
}

const pad = (n: number): string => String(n).padStart(2, '0');
function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Opens the share sheet. The file goes only where the quilter sends it. */
async function shareFile(
  name: string,
  content: string,
  mimeType: string,
  UTI: string,
): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('This phone cannot share files.');
  clearCopies();
  const file = new File(Paths.cache, PREFIX + name);
  file.create({ overwrite: true });
  file.write(content);
  await Sharing.shareAsync(file.uri, { mimeType, UTI, dialogTitle: file.name });
}

export const shareBackup = (plans: readonly Plan[]): Promise<void> =>
  shareFile(
    `backup-${today()}.json`,
    backupText(plans, new Date()),
    'application/json',
    'public.json',
  );

export const shareAllText = (plans: readonly Plan[]): Promise<void> =>
  shareFile(
    `plans-${today()}.txt`,
    plans.map((p) => planText(p, workOut(p))).join('\n\n'),
    'text/plain',
    'public.plain-text',
  );

/** False when the quilter closed the sheet (iOS only; Android does not say). */
export const sharePlan = async (plan: Plan): Promise<boolean> =>
  (await Share.share({ message: planText(plan, workOut(plan)) })).action === Share.sharedAction;

/** The checked plans of a chosen file, or null when none was chosen. */
export async function pickBackup(): Promise<readonly Plan[] | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
  if (picked.canceled) return null;
  const file = picked.result;
  try {
    if ((file.size ?? 0) > MAX_BACKUP_BYTES)
      throw new RangeError('That file is too large to be a Patchyard backup.');
    return parseBackup(await file.text());
  } finally {
    // iOS hands over a copy. On Android this is the original and must stay.
    try {
      if (Platform.OS === 'ios' && file.exists) file.delete();
    } catch {
      /* the system empties that folder */
    }
  }
}
