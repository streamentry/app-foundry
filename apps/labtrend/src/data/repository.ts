import {
  addDoseStep, assertIntegrity, DEFAULT_SETTINGS, makeMedication, makePerson, makeResult, makeSettings, makeTest, resumeMedication, stopMedication,
  type Backup, type BackupData, type DoseStep, type Medication, type Person, type Result, type Settings, type Test,
} from '../domain/index.ts';
import { forgetDB, getDB, type Txn } from './db';
import {
  insertDoses, insertMedication, insertResult, insertTest, toMedication, toPerson, toResult, toSettings, toTest, writeSettings,
  type DoseRow, type MedRow, type PersonRow, type ResultRow, type SettingsRow, type TestRow,
} from './rows';

export type Records = BackupData;

const DEFAULT_PERSON_ID = 'person_me';

/** Makes sure a settings row and at least one person exist, so the screens never see an empty person list. */
async function ensureDefaults(txn: Txn): Promise<void> {
  const count = await txn.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM persons');
  if ((count?.n ?? 0) === 0) await txn.runAsync("INSERT INTO persons (id, name, position) VALUES (?, '', 0)", [DEFAULT_PERSON_ID]);
}

export async function loadAll(): Promise<Records> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(ensureDefaults);
  const [settings, persons, tests, results, meds, doses] = await Promise.all([
    db.getFirstAsync<SettingsRow>('SELECT span, setup_done FROM settings WHERE id = 1'),
    db.getAllAsync<PersonRow>('SELECT id, name FROM persons ORDER BY position'),
    db.getAllAsync<TestRow>('SELECT id, person_id, name, unit, low, high, decimals FROM tests ORDER BY position'),
    db.getAllAsync<ResultRow>('SELECT id, test_id, date, mantissa, unit, lab, note FROM results ORDER BY date, id'),
    db.getAllAsync<MedRow>('SELECT id, person_id, name, dose_unit, schedule, end_date FROM medications ORDER BY position'),
    db.getAllAsync<DoseRow>('SELECT id, medication_id, date, mantissa, decimals FROM med_doses ORDER BY date'),
  ]);
  const byMed = new Map<string, DoseRow[]>();
  for (const d of doses) byMed.set(d.medication_id, [...(byMed.get(d.medication_id) ?? []), d]);
  return {
    settings: settings ? toSettings(settings) : DEFAULT_SETTINGS,
    persons: persons.map(toPerson),
    tests: tests.map(toTest),
    results: results.map(toResult),
    medications: meds.map((m) => toMedication(m, byMed.get(m.id) ?? [])),
  };
}

const nextPosition = async (txn: Txn, table: 'persons' | 'tests' | 'medications'): Promise<number> => {
  const row = await txn.getFirstAsync<{ p: number | null }>(`SELECT MAX(position) AS p FROM ${table}`);
  return (row?.p ?? -1) + 1;
};

export async function saveSettings(settings: Settings): Promise<void> {
  const s = makeSettings(settings);
  const db = await getDB();
  await db.withExclusiveTransactionAsync((txn) => writeSettings(txn, s));
}

export async function savePerson(person: Person): Promise<void> {
  const p = makePerson(person);
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const stored = await txn.getFirstAsync<{ id: string }>('SELECT id FROM persons WHERE id = ?', [p.id]);
    if (stored) {
      await txn.runAsync('UPDATE persons SET name = ? WHERE id = ?', [p.name, p.id]);
      return;
    }
    await txn.runAsync('INSERT INTO persons (id, name, position) VALUES (?, ?, ?)', [p.id, p.name, await nextPosition(txn, 'persons')]);
  });
}

async function removeTestRows(txn: Txn, testId: string): Promise<void> {
  await txn.runAsync('DELETE FROM results WHERE test_id = ?', [testId]);
  await txn.runAsync('DELETE FROM tests WHERE id = ?', [testId]);
}

async function removeMedicationRows(txn: Txn, medId: string): Promise<void> {
  await txn.runAsync('DELETE FROM med_doses WHERE medication_id = ?', [medId]);
  await txn.runAsync('DELETE FROM medications WHERE id = ?', [medId]);
}

/** Removes a person and everything recorded for them. Callers must confirm first. The last person cannot be removed. */
export async function deletePerson(id: string): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const count = await txn.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM persons');
    if ((count?.n ?? 0) <= 1) throw new RangeError('At least one person has to stay. Delete all data instead.');
    for (const t of await txn.getAllAsync<{ id: string }>('SELECT id FROM tests WHERE person_id = ?', [id])) await removeTestRows(txn, t.id);
    for (const m of await txn.getAllAsync<{ id: string }>('SELECT id FROM medications WHERE person_id = ?', [id])) await removeMedicationRows(txn, m.id);
    await txn.runAsync('DELETE FROM persons WHERE id = ?', [id]);
  });
}

/**
 * Saves a test. Decimals are locked once the test has results, so stored values never change meaning.
 * With `relabelResults`, results typed in the previous unit are relabelled to the new one (a typo fix);
 * otherwise they keep their unit and the chart marks the change. Values are never converted.
 */
export async function saveTest(test: Test, relabelResults: boolean): Promise<Test> {
  const t = makeTest(test);
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const person = await txn.getFirstAsync<{ id: string }>('SELECT id FROM persons WHERE id = ?', [t.personId]);
    if (!person) throw new RangeError('That person is no longer in your records');
    const stored = await txn.getFirstAsync<TestRow>('SELECT id, person_id, name, unit, low, high, decimals FROM tests WHERE id = ?', [t.id]);
    if (!stored) {
      await insertTest(txn, t, await nextPosition(txn, 'tests'));
      return;
    }
    if (stored.person_id !== t.personId) throw new RangeError('A test cannot move to another person');
    if (stored.decimals !== t.decimals) {
      const held = await txn.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM results WHERE test_id = ?', [t.id]);
      if ((held?.n ?? 0) > 0) throw new RangeError('Decimals cannot change once a test has results. Add a new test instead.');
    }
    if (relabelResults && stored.unit !== t.unit) await txn.runAsync('UPDATE results SET unit = ? WHERE test_id = ? AND unit = ?', [t.unit, t.id, stored.unit]);
    await txn.runAsync('UPDATE tests SET name=?, unit=?, low=?, high=?, decimals=? WHERE id=?', [t.name, t.unit, t.low, t.high, t.decimals, t.id]);
  });
  return t;
}

/** Removes a test and all its results. Callers must confirm first. */
export async function deleteTest(id: string): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync((txn) => removeTestRows(txn, id));
}

/** Saves a result. Returns the normalised record so the screen shows what was stored. */
export async function saveResult(result: Result): Promise<Result> {
  const r = makeResult(result);
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const test = await txn.getFirstAsync<{ id: string }>('SELECT id FROM tests WHERE id = ?', [r.testId]);
    if (!test) throw new RangeError('That test is no longer in your records');
    const stored = await txn.getFirstAsync<{ test_id: string }>('SELECT test_id FROM results WHERE id = ?', [r.id]);
    if (stored && stored.test_id !== r.testId) throw new RangeError('A result cannot move to another test');
    if (stored) {
      await txn.runAsync('UPDATE results SET date=?, mantissa=?, unit=?, lab=?, note=? WHERE id=?', [r.date, r.mantissa, r.unit, r.lab, r.note, r.id]);
      return;
    }
    await insertResult(txn, r);
  });
  return r;
}

export async function deleteResult(id: string): Promise<void> {
  const db = await getDB();
  await db.runAsync('DELETE FROM results WHERE id = ?', [id]);
}

async function readMedication(txn: Txn, id: string): Promise<Medication> {
  const row = await txn.getFirstAsync<MedRow>('SELECT id, person_id, name, dose_unit, schedule, end_date FROM medications WHERE id = ?', [id]);
  if (!row) throw new RangeError('That medication is no longer in your records');
  const doses = await txn.getAllAsync<DoseRow>('SELECT id, medication_id, date, mantissa, decimals FROM med_doses WHERE medication_id = ? ORDER BY date', [id]);
  return toMedication(row, doses);
}

async function writeMedication(txn: Txn, m: Medication): Promise<void> {
  await txn.runAsync('UPDATE medications SET name=?, dose_unit=?, schedule=?, end_date=? WHERE id=?', [m.name, m.doseUnit, m.schedule, m.endDate, m.id]);
  await txn.runAsync('DELETE FROM med_doses WHERE medication_id = ?', [m.id]);
  await insertDoses(txn, m);
}

/** Saves a whole medication (new or edited) with all its dose steps. */
export async function saveMedication(medication: Medication): Promise<Medication> {
  const m = makeMedication(medication);
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    const person = await txn.getFirstAsync<{ id: string }>('SELECT id FROM persons WHERE id = ?', [m.personId]);
    if (!person) throw new RangeError('That person is no longer in your records');
    const stored = await txn.getFirstAsync<{ person_id: string }>('SELECT person_id FROM medications WHERE id = ?', [m.id]);
    if (!stored) {
      await insertMedication(txn, m, await nextPosition(txn, 'medications'));
      return;
    }
    if (stored.person_id !== m.personId) throw new RangeError('A medication cannot move to another person');
    await writeMedication(txn, m);
  });
  return m;
}

/** Each transition is checked against the stored medication inside the transaction, not only in the screen. */
async function transition(id: string, change: (stored: Medication) => Medication): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => writeMedication(txn, change(await readMedication(txn, id))));
}

export const addDose = (id: string, step: DoseStep, today: string): Promise<void> => transition(id, (m) => addDoseStep(m, step, today));
export const stopMedicationRecord = (id: string, date: string): Promise<void> => transition(id, (m) => stopMedication(m, date));
export const resumeMedicationRecord = (id: string): Promise<void> => transition(id, resumeMedication);

/** Callers must confirm first. */
export async function deleteMedication(id: string): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync((txn) => removeMedicationRows(txn, id));
}

export async function getPreference(key: string): Promise<string | null> {
  const db = await getDB();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM preferences WHERE key = ?', [key]);
  return row?.value ?? null;
}

export async function setPreference(key: string, value: string | null): Promise<void> {
  const db = await getDB();
  if (value === null) {
    await db.runAsync('DELETE FROM preferences WHERE key = ?', [key]);
    return;
  }
  await db.runAsync('INSERT INTO preferences (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', [key, value]);
}

async function clearTables(txn: Txn): Promise<void> {
  for (const table of ['med_doses', 'medications', 'results', 'tests', 'persons', 'preferences', 'settings']) {
    await txn.runAsync(`DELETE FROM ${table}`);
  }
}

/** Replaces all records with a validated backup in one transaction; nothing changes if any row fails. */
export async function replaceAll(backup: Backup): Promise<void> {
  assertIntegrity(backup);
  const db = await getDB();
  await db.withExclusiveTransactionAsync(async (txn) => {
    await clearTables(txn);
    await writeSettings(txn, makeSettings(backup.settings));
    let position = 0;
    for (const p of backup.persons) {
      await txn.runAsync('INSERT INTO persons (id, name, position) VALUES (?, ?, ?)', [p.id, p.name, position]);
      position += 1;
    }
    position = 0;
    for (const t of backup.tests) {
      await insertTest(txn, t, position);
      position += 1;
    }
    for (const r of backup.results) await insertResult(txn, r);
    position = 0;
    for (const m of backup.medications) {
      await insertMedication(txn, m, position);
      position += 1;
    }
  });
}

/** Removes every record, including settings. Callers must confirm with the user first (twice). */
export async function deleteAllData(): Promise<void> {
  const db = await getDB();
  await db.withExclusiveTransactionAsync(clearTables);
}

/** Last-resort copy of every table as JSON when the records cannot be read. Not a restorable backup. */
export async function dumpRawRows(): Promise<string> {
  const db = await getDB();
  const out: Record<string, unknown[]> = {};
  for (const table of ['settings', 'persons', 'tests', 'results', 'medications', 'med_doses']) {
    out[table] = await db.getAllAsync(`SELECT * FROM ${table}`);
  }
  return JSON.stringify({ format: 'labtrend-raw-rows', exportedAt: new Date().toISOString(), tables: out }, null, 2);
}

/** Drops every table and starts empty. For an unreadable database, after the owner has had the chance to export a raw copy. */
export async function resetDatabase(): Promise<void> {
  const db = await getDB();
  await db.execAsync(`
    PRAGMA foreign_keys = OFF;
    DROP TABLE IF EXISTS med_doses; DROP TABLE IF EXISTS medications; DROP TABLE IF EXISTS results; DROP TABLE IF EXISTS tests;
    DROP TABLE IF EXISTS persons; DROP TABLE IF EXISTS settings; DROP TABLE IF EXISTS preferences;
  `);
  await db.closeAsync();
  forgetDB();
  await getDB();
}
