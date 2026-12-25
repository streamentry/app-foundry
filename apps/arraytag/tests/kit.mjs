import { addFace, addStrand, newJob, placeSerial, switchSpot } from '../src/model/job.ts';

export const NOW = new Date(2026, 11, 25, 10).getTime();
export const TODAY = '2026-12-25';
export const must = (r) => {
  if (!r.ok) throw new Error(`refused: ${r.why}`);
  return r.job;
};
/** One face "South". `map` is drawn with x for a module and . for no module. */
export function roof(map, { id = 'job1', name = 'Mill Lane 4' } = {}) {
  const rows = map.trim().split(/\s+/);
  let job = newJob({ id, name, day: TODAY }, NOW);
  const size = { rows: rows.length, cols: rows[0].length, lay: 'portrait' };
  job = must(addFace(job, { id: 'S', name: 'South', ...size }, NOW));
  rows.forEach((line, row) =>
    [...line].forEach((mark, col) => {
      if (mark === '.') job = must(switchSpot(job, 'S', { row, col }, NOW));
    }),
  );
  return job;
}
export const at = (row, col) => ({ row, col });
export const put = (job, row, col, serial, face = 'S') =>
  must(placeSerial(job, face, at(row, col), serial, NOW));
/** Fills every place row by row with one batch: JKM240000001 and on. */
export function mapped(map, first = 1) {
  let job = roof(map);
  let n = first;
  const face = job.faces[0];
  face.spots.forEach((s, i) => {
    if (s.off) return;
    job = put(job, Math.floor(i / face.cols), i % face.cols, batch(n));
    n += 1;
  });
  return job;
}
export const batch = (n) => `JKM24${String(n).padStart(7, '0')}`;
export const string = (job, id, planned = null, label = id) =>
  must(addStrand(job, { id, label, planned }, NOW));
export const spot = (job, row, col, face = 'S') => {
  const f = job.faces.find((x) => x.id === face);
  return f.spots[row * f.cols + col];
};
