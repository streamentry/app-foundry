/**
 * Next-due preview for the service form: what the entry being typed would set as the next due
 * point. Uses the same arithmetic as summarizeComponent in due.ts, so the preview and the
 * component screen agree once the entry is saved. Pure functions only.
 */
import { addMonths, formatWhole, type DateKey, type Rig, type RigComponent, type ServiceEntry } from './rig.ts';
import type { Dimension } from './due.ts';

export interface PreviewLine {
  readonly dimension: Dimension;
  readonly text: string;
  /** Due date (time), due meter value (distance/hours), or null when a reading is missing. */
  readonly dueAt: DateKey | number | null;
}

export interface PreviewDraft {
  /** The saved entry's id when editing, or any placeholder for a new entry. */
  readonly id: string;
  readonly date: DateKey | null;
  readonly odometer: number | null;
  readonly hours: number | null;
}

/**
 * True when no other entry for the component is dated on or after the draft. A same-day sibling
 * is treated as ambiguous (lastService breaks ties by id), so no preview is shown for it.
 */
function draftWouldBeLatest(draft: PreviewDraft, date: DateKey, componentId: string, entries: readonly ServiceEntry[]): boolean {
  return !entries.some((e) => e.componentId === componentId && e.id !== draft.id && e.date >= date);
}

export function previewNextDue(
  rig: Rig,
  component: RigComponent,
  draft: PreviewDraft,
  entries: readonly ServiceEntry[],
): readonly PreviewLine[] | null {
  const date = draft.date;
  if (date === null) return null;
  if (component.intervalMonths === null && component.intervalDistance === null && component.intervalHours === null) return null;
  if (!draftWouldBeLatest(draft, date, component.id, entries)) return null;

  const lines: PreviewLine[] = [];
  if (component.intervalMonths !== null) {
    const dueAt = addMonths(date, component.intervalMonths);
    lines.push({ dimension: 'time', dueAt, text: `${dueAt}` });
  }
  if (component.intervalDistance !== null) {
    if (draft.odometer === null) {
      lines.push({ dimension: 'distance', dueAt: null, text: 'Needs an odometer reading' });
    } else {
      const dueAt = draft.odometer + component.intervalDistance;
      lines.push({ dimension: 'distance', dueAt, text: `${formatWhole(dueAt)} ${rig.distanceUnit}` });
    }
  }
  if (component.intervalHours !== null) {
    const label = component.hourMeter === 'generator' ? 'gen hrs' : 'eng hrs';
    if (draft.hours === null) {
      lines.push({ dimension: 'hours', dueAt: null, text: 'Needs an hour reading' });
    } else {
      const dueAt = draft.hours + component.intervalHours;
      lines.push({ dimension: 'hours', dueAt, text: `${formatWhole(dueAt)} ${label}` });
    }
  }
  return lines;
}

/** One sentence for the scheduled lines: "47,180 mi or 2027-06-04, whichever first". Empty when nothing is scheduled. */
export function previewSummary(lines: readonly PreviewLine[]): string {
  const scheduled = lines.filter((l) => l.dueAt !== null).map((l) => l.text);
  if (scheduled.length === 0) return '';
  const joined = scheduled.join(' or ');
  return scheduled.length > 1 ? `${joined}, whichever first` : joined;
}
