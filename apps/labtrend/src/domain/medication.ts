import { makeDoseStep, makeMedication } from './validate.ts';
import type { DoseStep, EventKind, MedState, Medication } from './types.ts';

/** Active unless an end date is set and has arrived. Derived from dates, so it cannot drift from them. */
export function medicationState(m: Pick<Medication, 'endDate'>, today: string): MedState {
  return m.endDate !== null && m.endDate <= today ? 'stopped' : 'active';
}

export function lastDose(m: Pick<Medication, 'doses'>): DoseStep {
  const dose = m.doses[m.doses.length - 1];
  if (!dose) throw new RangeError('A medication needs a dose');
  return dose;
}

/** The dose in force on a date: the latest step on or before it, else the first. */
export function doseOn(m: Pick<Medication, 'doses'>, date: string): DoseStep {
  const first = m.doses[0];
  if (!first) throw new RangeError('A medication needs a dose');
  let found = first;
  for (const d of m.doses) if (d.date <= date) found = d;
  return found;
}

/** Records a dose change. Only an active medication changes dose; resume a stopped one first. */
export function addDoseStep(m: Medication, step: DoseStep, today: string): Medication {
  if (medicationState(m, today) === 'stopped') throw new RangeError('This medication is stopped. Resume it before changing the dose.');
  const checked = makeDoseStep(step);
  if (checked.date < m.startDate) throw new RangeError('A dose change cannot be dated before the start date');
  return makeMedication({ ...m, doses: [...m.doses, checked] });
}

/** Stops an active medication on a date that is not before its start or its last dose change. */
export function stopMedication(m: Medication, date: string): Medication {
  if (m.endDate !== null) throw new RangeError('This medication is already stopped');
  return makeMedication({ ...m, endDate: date });
}

/** Clears the end date of a stopped medication. */
export function resumeMedication(m: Medication): Medication {
  if (m.endDate === null) throw new RangeError('This medication is already active');
  return makeMedication({ ...m, endDate: null });
}

export interface MedEvent {
  readonly date: string;
  readonly kind: EventKind;
  readonly medicationId: string;
  readonly name: string;
  readonly doseMantissa: number | null;
  readonly doseDecimals: number | null;
  readonly doseUnit: string;
}

const KIND_ORDER: Readonly<Record<EventKind, number>> = { start: 0, dose: 1, stop: 2 };

/** Every start, dose change and stop as a dated event, oldest first. These are the chart markers. */
export function medicationEvents(meds: readonly Medication[]): MedEvent[] {
  const events: MedEvent[] = [];
  for (const m of meds) {
    m.doses.forEach((d, i) => events.push({
      date: d.date, kind: i === 0 ? 'start' : 'dose', medicationId: m.id, name: m.name, doseMantissa: d.mantissa, doseDecimals: d.decimals, doseUnit: m.doseUnit,
    }));
    if (m.endDate !== null) {
      events.push({ date: m.endDate, kind: 'stop', medicationId: m.id, name: m.name, doseMantissa: null, doseDecimals: null, doseUnit: m.doseUnit });
    }
  }
  return events.sort((a, b) => (a.date !== b.date ? (a.date < b.date ? -1 : 1) : KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0)));
}

/** Active first, then stopped, each by name. */
export function sortedMedications(meds: readonly Medication[], today: string): Medication[] {
  const rank = (m: Medication): number => (medicationState(m, today) === 'active' ? 0 : 1);
  return [...meds].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
}
