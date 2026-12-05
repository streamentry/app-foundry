import {
  makeMedication, makePerson, makeResult, makeSettings, makeTest,
  type DoseStep, type Medication, type Person, type Result, type Settings, type Span, type Test,
} from '../domain/index.ts';
import type { Txn } from './db';

/** Row shapes as stored, and the mappers between rows and validated domain records. */
export interface SettingsRow { span: Span; setup_done: number }
export interface PersonRow { id: string; name: string }
export interface TestRow { id: string; person_id: string; name: string; unit: string; low: number | null; high: number | null; decimals: number }
export interface ResultRow { id: string; test_id: string; date: string; mantissa: number; unit: string; lab: string; note: string }
export interface MedRow { id: string; person_id: string; name: string; dose_unit: string; schedule: string; end_date: string | null }
export interface DoseRow { id: string; medication_id: string; date: string; mantissa: number; decimals: number }

export const toSettings = (r: SettingsRow): Settings => makeSettings({ span: r.span, setupDone: r.setup_done === 1 });
export const toPerson = (r: PersonRow): Person => makePerson({ id: r.id, name: r.name });
export const toTest = (r: TestRow): Test => makeTest({ id: r.id, personId: r.person_id, name: r.name, unit: r.unit, low: r.low, high: r.high, decimals: r.decimals });
export const toResult = (r: ResultRow): Result => makeResult({ id: r.id, testId: r.test_id, date: r.date, mantissa: r.mantissa, unit: r.unit, lab: r.lab, note: r.note });

export function toMedication(r: MedRow, doses: readonly DoseRow[]): Medication {
  const steps: DoseStep[] = doses.map((d) => ({ id: d.id, date: d.date, mantissa: d.mantissa, decimals: d.decimals }));
  const first = [...steps].sort((a, b) => (a.date < b.date ? -1 : 1))[0];
  return makeMedication({
    id: r.id, personId: r.person_id, name: r.name, doseUnit: r.dose_unit, schedule: r.schedule,
    startDate: first?.date ?? '', endDate: r.end_date, doses: steps,
  });
}

export async function insertTest(txn: Txn, t: Test, position: number): Promise<void> {
  await txn.runAsync(
    'INSERT INTO tests (id, person_id, name, unit, low, high, decimals, position) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [t.id, t.personId, t.name, t.unit, t.low, t.high, t.decimals, position],
  );
}

export async function insertResult(txn: Txn, r: Result): Promise<void> {
  await txn.runAsync(
    'INSERT INTO results (id, test_id, date, mantissa, unit, lab, note) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [r.id, r.testId, r.date, r.mantissa, r.unit, r.lab, r.note],
  );
}

export async function insertMedication(txn: Txn, m: Medication, position: number): Promise<void> {
  await txn.runAsync(
    'INSERT INTO medications (id, person_id, name, dose_unit, schedule, end_date, position) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [m.id, m.personId, m.name, m.doseUnit, m.schedule, m.endDate, position],
  );
  await insertDoses(txn, m);
}

export async function insertDoses(txn: Txn, m: Medication): Promise<void> {
  for (const d of m.doses) {
    await txn.runAsync('INSERT INTO med_doses (id, medication_id, date, mantissa, decimals) VALUES (?, ?, ?, ?, ?)', [d.id, m.id, d.date, d.mantissa, d.decimals]);
  }
}

export async function writeSettings(txn: Txn, s: Settings): Promise<void> {
  await txn.runAsync(
    'INSERT INTO settings (id, span, setup_done) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET span=excluded.span, setup_done=excluded.setup_done',
    [s.span, s.setupDone ? 1 : 0],
  );
}
