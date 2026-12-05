export const TODAY = '2026-12-05';
export const person = { id: 'p1', name: 'Ana' };
export const hba1c = { id: 't1', personId: 'p1', name: 'HbA1c', unit: '%', low: 40, high: 57, decimals: 1 };
export const ldl = { id: 't2', personId: 'p1', name: 'LDL', unit: 'mg/dL', low: null, high: null, decimals: 0 };
export const res = (id, testId, date, mantissa, over = {}) => ({ id, testId, date, mantissa, unit: testId === 't2' ? 'mg/dL' : '%', lab: '', note: '', ...over });
export const med = {
  id: 'm1', personId: 'p1', name: 'Metformin', doseUnit: 'mg', schedule: 'Morning', startDate: '2026-01-05', endDate: null,
  doses: [{ id: 'd1', date: '2026-01-05', mantissa: 500, decimals: 0 }],
};

export function fullData() {
  return {
    settings: { span: '1y', setupDone: true },
    persons: [person],
    tests: [hba1c, ldl],
    results: [
      res('r1', 't1', '2026-01-10', 57, { lab: 'Lab A' }),
      res('r2', 't1', '2026-04-02', 54, { note: '=cmd' }),
      res('r3', 't2', '2026-04-02', 110),
    ],
    medications: [{ ...med, doses: [...med.doses, { id: 'd2', date: '2026-03-01', mantissa: 1000, decimals: 0 }] }],
  };
}
