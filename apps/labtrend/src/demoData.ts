import { dayNumber, type DateKey } from './domain/index.ts';
import type { Medication, Person, Result, Test } from './domain/index.ts';
import type { Records } from './data/repository';

/** Fictional person used only for store screenshots. Never written to SQLite. */
export const DEMO_PERSON_ID = 'demo-p1';

/** Ids of the four demo tests, so the app can open a chosen test for a screenshot. */
export const DEMO_TEST_IDS = {
  hba1c: 'demo-t-hba1c',
  ldl: 'demo-t-ldl',
  egfr: 'demo-t-egfr',
  vitd: 'demo-t-vitd',
} as const;

/** Adds whole days to a date key with pure UTC arithmetic. */
function shiftDays(key: DateKey, days: number): DateKey {
  return new Date((dayNumber(key) + days) * 86_400_000).toISOString().slice(0, 10);
}

interface Series {
  readonly testId: string;
  readonly prefix: string;
  readonly unit: string;
  /** [days ago, mantissa] pairs, oldest first. */
  readonly points: readonly (readonly [number, number])[];
}

const LAB = 'City Lab';

/** Builds results for one series, all dated on or before `today`. */
function resultsFor(today: DateKey, s: Series): Result[] {
  return s.points.map(([ago, mantissa], i) => ({
    id: `demo-r-${s.prefix}-${i + 1}`,
    testId: s.testId,
    date: shiftDays(today, -ago),
    mantissa,
    unit: s.unit,
    lab: LAB,
    note: '',
  }));
}

/** One fictional person with four lab tests and two medications, dated relative to `today` (YYYY-MM-DD). */
export function demoRecords(today: DateKey): Records {
  const ago = (days: number): DateKey => shiftDays(today, -days);

  const persons: Person[] = [{ id: DEMO_PERSON_ID, name: 'Sam' }];

  const tests: Test[] = [
    { id: DEMO_TEST_IDS.hba1c, personId: DEMO_PERSON_ID, name: 'HbA1c', unit: '%', low: 40, high: 56, decimals: 1 },
    { id: DEMO_TEST_IDS.ldl, personId: DEMO_PERSON_ID, name: 'LDL', unit: 'mg/dL', low: null, high: 100, decimals: 0 },
    { id: DEMO_TEST_IDS.egfr, personId: DEMO_PERSON_ID, name: 'eGFR', unit: 'mL/min', low: 60, high: null, decimals: 0 },
    { id: DEMO_TEST_IDS.vitd, personId: DEMO_PERSON_ID, name: 'Vitamin D', unit: 'ng/mL', low: 30, high: 100, decimals: 0 },
  ];

  const series: Series[] = [
    // HbA1c at one decimal: 6.4 down to 5.8, with one small bump.
    { testId: DEMO_TEST_IDS.hba1c, prefix: 'hba1c', unit: '%', points: [[410, 64], [340, 61], [270, 62], [200, 60], [140, 59], [75, 59], [20, 58]] },
    // LDL: 142 down to 98 mg/dL.
    { testId: DEMO_TEST_IDS.ldl, prefix: 'ldl', unit: 'mg/dL', points: [[415, 142], [350, 136], [290, 129], [230, 121], [165, 113], [100, 106], [40, 98]] },
    // eGFR: stable between 78 and 84 mL/min.
    { testId: DEMO_TEST_IDS.egfr, prefix: 'egfr', unit: 'mL/min', points: [[410, 81], [345, 83], [280, 78], [220, 82], [160, 84], [95, 80], [30, 82]] },
    // Vitamin D: 18 up to 34 ng/mL.
    { testId: DEMO_TEST_IDS.vitd, prefix: 'vitd', unit: 'ng/mL', points: [[400, 18], [335, 21], [265, 24], [200, 26], [135, 29], [70, 31], [15, 34]] },
  ];

  const medications: Medication[] = [
    {
      id: 'demo-m-metformin', personId: DEMO_PERSON_ID, name: 'Metformin', doseUnit: 'mg', schedule: 'Twice daily',
      startDate: ago(365), endDate: null,
      doses: [
        { id: 'demo-d-metformin-1', date: ago(365), mantissa: 500, decimals: 0 },
        { id: 'demo-d-metformin-2', date: ago(213), mantissa: 1000, decimals: 0 },
      ],
    },
    {
      id: 'demo-m-atorvastatin', personId: DEMO_PERSON_ID, name: 'Atorvastatin', doseUnit: 'mg', schedule: 'Once daily',
      startDate: ago(304), endDate: null,
      doses: [{ id: 'demo-d-atorvastatin-1', date: ago(304), mantissa: 20, decimals: 0 }],
    },
  ];

  return {
    settings: { span: '1y', setupDone: true },
    persons,
    tests,
    results: series.flatMap((s) => resultsFor(today, s)),
    medications,
  };
}
