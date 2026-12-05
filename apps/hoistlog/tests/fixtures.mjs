import {
  makeBuilding, makeFinding, makeTask, makeUnit, makeVisit, starterTemplates,
} from '../src/domain/index.ts';

export const TODAY = '2026-12-05';

export const buildings = [
  makeBuilding({ id: 'bA', name: 'Alpha Tower', address: '1 Main St', accessNotes: 'Ask the desk' }),
  makeBuilding({ id: 'bB', name: 'Birch Court', address: '', accessNotes: '' }),
  makeBuilding({ id: 'bC', name: 'Cedar Plaza', address: '', accessNotes: '' }),
];

export const units = [
  makeUnit({ id: 'uA1', buildingId: 'bA', designation: 'Car 1', type: 'traction', registry: 'R-100', capacity: '3000 lb', floors: 'L to 12' }),
  makeUnit({ id: 'uA2', buildingId: 'bA', designation: 'Car 2', type: 'hydraulic', registry: '', capacity: '', floors: '' }),
  makeUnit({ id: 'uB1', buildingId: 'bB', designation: 'Freight', type: 'freight', registry: '', capacity: '', floors: '' }),
];

const task = (id, unitId, name, intervalMonths, lastDone) => makeTask({ id, unitId, name, intervalMonths, lastDone });

export const tasks = [
  task('t1', 'uA1', 'Monthly maintenance visit', 1, '2026-10-15'),
  task('t2', 'uA1', 'Annual test', 12, '2026-06-01'),
  task('t3', 'uA2', 'Monthly maintenance visit', 1, '2026-11-20'),
  task('t4', 'uA2', 'Door equipment check', 3, '2026-08-31'),
  task('t5', 'uB1', 'Monthly maintenance visit', 1, '2026-11-10'),
  task('t6', 'uB1', 'Pit inspection', 6, null),
];

export const visits = [
  makeVisit({
    id: 'v1', buildingId: 'bA', unitId: 'uA1', date: '2026-10-15', callback: false, notes: 'Routine, lubricated rails',
    completed: [{ taskId: 't1', name: 'Monthly maintenance visit' }],
  }),
];

const finding = (o) => makeFinding({
  visitId: null, redTagged: false, closedOn: null, resolution: '', ...o,
});

export const findings = [
  finding({ id: 'f1', buildingId: 'bA', unitId: 'uA1', visitId: 'v1', description: 'Door gibs worn', priority: 'high', openedOn: '2026-10-15' }),
  finding({ id: 'f2', buildingId: 'bB', unitId: 'uB1', description: 'Cab light flickers', priority: 'low', openedOn: '2026-11-01' }),
  finding({
    id: 'f3', buildingId: 'bB', unitId: 'uB1', description: 'Pit ladder loose', priority: 'med', openedOn: '2026-09-01',
    closedOn: '2026-09-15', resolution: 'Re-fastened',
  }),
];

export const records = { templates: starterTemplates(), buildings, units, tasks, visits, findings };
