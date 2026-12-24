import { dayOf } from './dates.ts';
import { lotFileCode, pickNet } from './lots.ts';
import type { Farm, WeightUnit } from './types.ts';
import { lengthText, weightText } from './weight.ts';

/** Tells Excel the file is UTF-8, so "Café" does not arrive as "CafÃ©". Other readers skip it. */
export const BOM = '\uFEFF';

/**
 * One cell. Line breaks become spaces. A cell a spreadsheet would run as a formula gets a leading apostrophe.
 * Anything with a comma, a quote, a semicolon (the list separator in much of Europe) or a space at either end
 * is quoted, so it stays one cell wherever the file is opened.
 */
export function cell(value: string | number): string {
  const flat = String(value).replace(/[\r\n\t]+/g, ' ');
  const safe = /^[=+\-@]/.test(flat) ? `'${flat}` : flat;
  return /[",;]|^ | $/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}
const row = (cells: readonly (string | number)[]): string => cells.map(cell).join(',');
const sheet = (rows: readonly string[]): string => `${BOM}${rows.join('\r\n')}\r\n`;
const clock = (ms: number): string => {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

/** Every crate weighed, oldest first. Bed lengths are in metres whatever the app shows, as they were when weighed. */
export function picksCSV(farm: Farm, unit: WeightUnit): string {
  const beds = new Map(farm.beds.map((b) => [b.id, b]));
  const crops = new Map(farm.crops.map((c) => [c.id, c]));
  const containers = new Map(farm.containers.map((c) => [c.id, c.name]));
  const head = row([
    'date',
    'time',
    'lot',
    'crop',
    'bed',
    'bed_length_m',
    `gross_${unit}`,
    'container',
    'containers',
    `tare_each_${unit}`,
    `net_${unit}`,
  ]);
  const rows = [...farm.picks]
    .sort((a, b) => a.day.localeCompare(b.day) || a.at - b.at)
    .map((p) => {
      const crop = crops.get(p.cropId);
      const bed = beds.get(p.bedId);
      return row([
        p.day,
        clock(p.at),
        crop ? lotFileCode(crop.code, p.day) : '',
        crop?.name ?? '',
        bed?.name ?? '',
        bed ? lengthText(p.bedCm ?? bed.lengthCm, 'm') : '',
        weightText(p.grossG, unit),
        p.containerId === null ? '' : (containers.get(p.containerId) ?? ''),
        p.count,
        weightText(p.tareG, unit),
        weightText(pickNet(p), unit),
      ]);
    });
  return sheet([head, ...rows]);
}

/** Every part of a lot that went somewhere, oldest first. */
export function dispatchesCSV(farm: Farm, unit: WeightUnit): string {
  const crops = new Map(farm.crops.map((c) => [c.id, c]));
  const outlets = new Map(farm.outlets.map((o) => [o.id, o]));
  const head = row([
    'lot',
    'harvest_date',
    'crop',
    'sent_date',
    'outlet',
    'kind',
    `weight_${unit}`,
  ]);
  const rows = [...farm.dispatches]
    .sort((a, b) => a.at - b.at)
    .map((d) => {
      const crop = crops.get(d.cropId);
      const outlet = outlets.get(d.outletId);
      return row([
        crop ? lotFileCode(crop.code, d.day) : '',
        d.day,
        crop?.name ?? '',
        dayOf(d.at),
        outlet?.name ?? '',
        d.kind ?? outlet?.kind ?? '',
        weightText(d.grams, unit),
      ]);
    });
  return sheet([head, ...rows]);
}
