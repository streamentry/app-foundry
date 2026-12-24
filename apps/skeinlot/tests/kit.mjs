import { EMPTY_STASH } from '../src/domain/types.ts';
import { saveLot, saveNeed, saveProject, saveYarn } from '../src/domain/stash.ts';

export const TODAY = '2026-12-24';

export function yarn(id, over = {}) {
  return {
    id,
    name: `Yarn ${id}`,
    colour: 'Moss',
    metresPerSkein: 200,
    gramsPerSkein: 100,
    place: '',
    note: '',
    shade: null,
    createdAt: 1,
    ...over,
  };
}
export function lot(id, yarnId, dyeLot, onHand, createdAt = 1) {
  return { id, yarnId, dyeLot, onHand, createdAt };
}
export function project(id, over = {}) {
  return { id, name: `Project ${id}`, status: 'planned', touchedOn: TODAY, createdAt: 1, ...over };
}
export function need(id, projectId, yarnId, amount, over = {}) {
  return { id, projectId, yarnId, amount, oneLot: true, used: 0, lotUsedId: null, ...over };
}
export function must(r) {
  if (!r.ok) throw new Error(`refused: ${r.fault}`);
  return r.stash;
}

/** Merino in lots A (4.0), B (3.0), C (7.0) and one unlabelled ball (1.0); a cardigan that needs 6.0 in one lot. */
export function stash1() {
  let s = saveYarn(EMPTY_STASH, yarn('merino'));
  s = must(saveLot(s, lot('A', 'merino', '4471', 40, 1)));
  s = must(saveLot(s, lot('B', 'merino', '4502', 30, 2)));
  s = must(saveLot(s, lot('C', 'merino', '5120', 70, 3)));
  s = must(saveLot(s, lot('U', 'merino', '', 10, 4)));
  s = saveProject(s, project('cardi'));
  s = must(saveNeed(s, need('n1', 'cardi', 'merino', 60)));
  return s;
}
