import { checkSettings, type Settings } from '../settings.ts';
import { checkYard } from '../yard/check.ts';
import type { Yard } from '../yard/types.ts';
import { readZip, zipChunks, type ZipFailure } from './zip.ts';

/** A backup is a ZIP: `zoneflag.json` with everything that was typed, and the pictures as they are. */
export const BACKUP_VERSION = 1;
export const MOST_BYTES = 80 * 1024 * 1024;
const SHEET = 'zoneflag.json';
const FOLDER = 'pictures/';

export type BackupFailure = ZipFailure | 'newer' | 'too_large';
export type Opened = {
  readonly ok: true;
  readonly yard: Yard;
  readonly settings: Settings;
  readonly madeAt: number;
  readonly pictures: ReadonlyMap<string, Uint8Array>;
};
export type OpenResult = Opened | { readonly ok: false; readonly why: BackupFailure };

export const picturesOf = (y: Yard): readonly string[] =>
  [...y.views.map((v) => v.picture), ...y.parts.map((p) => p.photo)]
    .filter((p) => p !== null)
    .map((p) => p.file);

/** The same yard with other picture files. Null takes a picture off. */
export const withPictures = (y: Yard, next: (file: string) => string | null): Yard => {
  const swap = <T extends { readonly file: string }>(p: T | null): T | null => {
    const file = p === null ? null : next(p.file);
    return p === null || file === null ? null : { ...p, file };
  };
  return {
    ...y,
    views: y.views.map((v) => ({ ...v, picture: swap(v.picture) })),
    parts: y.parts.map((p) => ({ ...p, photo: swap(p.photo) })),
  };
};

export function packBackup(
  yard: Yard,
  settings: Settings,
  pictures: ReadonlyMap<string, Uint8Array>,
  madeAt: number,
): readonly Uint8Array[] {
  const sheet = { app: 'zoneflag', version: BACKUP_VERSION, madeAt, settings, yard };
  return zipChunks([
    { name: SHEET, bytes: new TextEncoder().encode(JSON.stringify(sheet, null, 1)) },
    ...picturesOf(yard).map((file) => {
      const bytes = pictures.get(file);
      if (bytes === undefined) throw new Error('A picture of this yard is missing.');
      return { name: FOLDER + file, bytes };
    }),
  ]);
}

const isJpeg = (b: Uint8Array): boolean => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
const no = (why: BackupFailure): OpenResult => ({ ok: false, why });

function sheetOf(bytes: Uint8Array | undefined): Readonly<Record<string, unknown>> | null {
  try {
    const value: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    return typeof value === 'object' && value !== null ? { ...value } : null;
  } catch {
    return null;
  }
}

/** Checks a file in every part. Nothing on the phone is touched here. */
export function openBackup(file: Uint8Array): OpenResult {
  if (file.length > MOST_BYTES) return no('too_large');
  const zip = readZip(file);
  if (!zip.ok) return no(zip.why);
  const raw = zip.files.get(SHEET);
  if (raw === undefined) return no('not_ours');
  const sheet = sheetOf(raw);
  if (sheet === null) return no('damaged');
  if (sheet.app !== 'zoneflag') return no('not_ours');
  const { version, madeAt } = sheet;
  if (typeof version === 'number' && version > BACKUP_VERSION) return no('newer');
  const yard = checkYard(sheet.yard);
  const settings = checkSettings(sheet.settings);
  if (version !== BACKUP_VERSION || yard === null || settings === null) return no('damaged');
  if (Object.keys(sheet).length !== 5 || typeof madeAt !== 'number' || !Number.isFinite(madeAt))
    return no('damaged');

  const names = picturesOf(yard);
  const pictures = new Map<string, Uint8Array>();
  for (const name of names) {
    const bytes = zip.files.get(FOLDER + name);
    if (bytes === undefined || !isJpeg(bytes)) return no('damaged');
    pictures.set(name, bytes);
  }
  if (zip.files.size !== names.length + 1) return no('damaged');
  return { ok: true, yard, settings, madeAt, pictures };
}
