import { assertDateKey } from './dates.ts';
import {
  EVENT_KINDS, MAX_DECIMALS, MAX_DOSES, MAX_MANTISSA, MAX_TEXT, SPANS,
  type DoseStep, type Medication, type Person, type Result, type Settings, type Test,
} from './types.ts';

interface TextRule { readonly required?: boolean; readonly max?: number }

/** Trims text, enforces a length cap and rejects control characters. */
export function cleanText(value: string, label: string, rule: TextRule = {}): string {
  if (typeof value !== 'string') throw new RangeError(`${label} must be text`);
  const text = value.trim();
  if (rule.required && !text) throw new RangeError(`${label} is required`);
  if (text.length > (rule.max ?? MAX_TEXT)) throw new RangeError(`${label} is too long`);
  // eslint-disable-next-line no-control-regex -- rejecting control characters on purpose
  if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(text)) throw new RangeError(`${label} has characters that cannot be stored`);
  return text;
}

export function cleanId(value: string, label = 'Id'): string {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(value)) throw new RangeError(`${label} is not valid`);
  return value;
}

export function intIn(value: unknown, min: number, max: number, label: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < min || value > max) throw new RangeError(`${label} is out of range`);
  return value;
}

export const makePerson = (p: Person): Person => ({ id: cleanId(p.id), name: cleanText(p.name, 'Name', { max: 30 }) });

function optionalMantissa(value: number | null, label: string): number | null {
  return value === null ? null : intIn(value, 0, MAX_MANTISSA, label);
}

export function makeTest(t: Test): Test {
  const low = optionalMantissa(t.low, 'Low end of the range');
  const high = optionalMantissa(t.high, 'High end of the range');
  if (low !== null && high !== null && low > high) throw new RangeError('The low end of the range is above the high end');
  return {
    id: cleanId(t.id), personId: cleanId(t.personId, 'Person'), name: cleanText(t.name, 'Test name', { required: true, max: 40 }),
    unit: cleanText(t.unit, 'Unit', { max: 20 }), low, high, decimals: intIn(t.decimals, 0, MAX_DECIMALS, 'Decimals'),
  };
}

export function makeResult(r: Result): Result {
  return {
    id: cleanId(r.id), testId: cleanId(r.testId, 'Test'), date: assertDateKey(r.date), mantissa: intIn(r.mantissa, 0, MAX_MANTISSA, 'Value'),
    unit: cleanText(r.unit, 'Unit', { max: 20 }), lab: cleanText(r.lab, 'Lab', { max: 40 }), note: cleanText(r.note, 'Note', { max: MAX_TEXT }),
  };
}

export function makeDoseStep(d: DoseStep): DoseStep {
  return {
    id: cleanId(d.id), date: assertDateKey(d.date), mantissa: intIn(d.mantissa, 1, MAX_MANTISSA, 'Dose'),
    decimals: intIn(d.decimals, 0, MAX_DECIMALS, 'Dose decimals'),
  };
}

/** Validates a whole medication: dates in order, one dose per date, the first dose on the start date. */
export function makeMedication(m: Medication): Medication {
  const startDate = assertDateKey(m.startDate);
  const endDate = m.endDate === null ? null : assertDateKey(m.endDate);
  if (!Array.isArray(m.doses) || m.doses.length < 1 || m.doses.length > MAX_DOSES) throw new RangeError('A medication needs between 1 and 60 doses');
  const doses = m.doses.map(makeDoseStep).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  if (new Set(doses.map((d) => d.date)).size !== doses.length) throw new RangeError('Only one dose can be set on a date');
  const first = doses[0];
  const last = doses[doses.length - 1];
  if (!first || !last || first.date !== startDate) throw new RangeError('The first dose must be dated on the start date');
  if (endDate !== null && endDate < startDate) throw new RangeError('The end date is before the start date');
  if (endDate !== null && endDate < last.date) throw new RangeError('The end date is before the last dose change');
  return {
    id: cleanId(m.id), personId: cleanId(m.personId, 'Person'), name: cleanText(m.name, 'Medication name', { required: true, max: 60 }),
    doseUnit: cleanText(m.doseUnit, 'Dose unit', { required: true, max: 16 }), schedule: cleanText(m.schedule, 'Schedule', { max: 60 }),
    startDate, endDate, doses,
  };
}

export function makeSettings(s: Settings): Settings {
  if (!SPANS.includes(s.span)) throw new RangeError('Chart span is not valid');
  if (typeof s.setupDone !== 'boolean') throw new RangeError('Setup flag is not valid');
  return { span: s.span, setupDone: s.setupDone };
}

export function isEventKind(value: string): boolean {
  return EVENT_KINDS.some((k) => k === value);
}
