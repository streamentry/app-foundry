export const SETTINGS = { windowDays: 180, leadDays: 30 };
export const TODAY = '2026-12-05';

export const welder = (id, stamp, name = `Welder ${id}`) => ({ id, stamp, name, notes: '' });
export const qual = (id, welderId, process, qualifiedOn, positions = '1G 2G') => ({ id, welderId, process, positions, qualifiedOn, note: '' });
export const project = (id, name = `Project ${id}`) => ({ id, name, notes: '' });
export const ticket = (id, o = {}) => ({
  id, projectId: 'p1', jointId: `J-${id}`, date: '2026-09-01', welderId: 'w1', process: 'GMAW', position: '1G', wps: 'WPS-1',
  result: 'ACCEPT', defect: '', note: '', correctsId: null, loggedAt: `2026-09-01T10:00:0${id.length % 10}.000Z`, ...o,
});
export const dataset = (o = {}) => ({
  welders: [welder('w1', 'W-001', 'Ana Ruiz')],
  qualifications: [qual('q1', 'w1', 'GMAW', '2026-06-10')],
  projects: [project('p1', 'Tank farm')],
  defectTypes: [{ id: 'df1', label: 'Porosity' }, { id: 'df2', label: 'Undercut' }],
  tickets: [],
  settings: SETTINGS,
  ...o,
});
