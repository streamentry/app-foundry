/** Gridwell sudoku domain: seeded generation with a unique solution, immutable moves, undo and validation.
 *  Pure TypeScript with no device dependencies. */

export type Difficulty = 'easy' | 'medium' | 'hard' | 'expert';
export const DIFFICULTIES: readonly Difficulty[] = ['easy', 'medium', 'hard', 'expert'];
/** Target number of givens. Harder targets may stop above the target when no further cell can be removed uniquely. */
export const CLUE_TARGET: Readonly<Record<Difficulty, number>> = { easy: 40, medium: 33, hard: 28, expert: 24 };
export const DIFFICULTY_LABEL: Readonly<Record<Difficulty, string>> = { easy: 'Easy', medium: 'Medium', hard: 'Hard', expert: 'Expert' };

const CELLS = 81;
const ALL = 0x3fe; // bits 1..9
const MAX_HISTORY = 300;

export const row = (i: number) => Math.floor(i / 9);
export const col = (i: number) => i % 9;
export const box = (i: number) => Math.floor(row(i) / 3) * 3 + Math.floor(col(i) / 3);

/** The 20 cells that share a row, column or box with each cell. */
export const PEERS: readonly (readonly number[])[] = Array.from({ length: CELLS }, (_, i) =>
  Array.from({ length: CELLS }, (_, j) => j).filter(
    (j) => j !== i && (row(j) === row(i) || col(j) === col(i) || box(j) === box(i)),
  ),
);

/** Deterministic PRNG so a seed (e.g. the daily date) always yields the same puzzle. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeed(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

function shuffled<T>(items: readonly T[], rand: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

function candidates(grid: readonly number[], i: number): number {
  let used = 0;
  for (const p of PEERS[i]!) used |= 1 << grid[p]!;
  return ALL & ~used;
}

const digitsOf = (mask: number) => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => mask & (1 << d));

/** Counts solutions up to `limit` using most-constrained-cell backtracking. Optional `rand` fills randomly. */
function search(grid: number[], limit: number, rand?: () => number, found: { n: number; first?: number[] } = { n: 0 }) {
  let best = -1;
  let bestMask = 0;
  let bestCount = 10;
  for (let i = 0; i < CELLS; i++) {
    if (grid[i] !== 0) continue;
    const mask = candidates(grid, i);
    const count = digitsOf(mask).length;
    if (count === 0) return found;
    if (count < bestCount) { best = i; bestMask = mask; bestCount = count; if (count === 1) break; }
  }
  if (best === -1) {
    found.n++;
    if (!found.first) found.first = [...grid];
    return found;
  }
  const order = rand ? shuffled(digitsOf(bestMask), rand) : digitsOf(bestMask);
  for (const d of order) {
    grid[best] = d;
    search(grid, limit, rand, found);
    if (found.n >= limit) break;
  }
  grid[best] = 0;
  return found;
}

export function isValidGrid(grid: readonly number[]): boolean {
  if (grid.length !== CELLS) return false;
  for (let i = 0; i < CELLS; i++) {
    const v = grid[i]!;
    if (!Number.isInteger(v) || v < 0 || v > 9) return false;
    if (v !== 0 && PEERS[i]!.some((p) => grid[p] === v)) return false;
  }
  return true;
}

export function countSolutions(grid: readonly number[], limit = 2): number {
  if (!isValidGrid(grid)) return 0;
  return search([...grid], limit).n;
}

export function solve(grid: readonly number[]): number[] | null {
  if (!isValidGrid(grid)) return null;
  return search([...grid], 1).first ?? null;
}

export interface Puzzle { seed: string; difficulty: Difficulty; givens: number[]; solution: number[] }

/** Builds a full random grid, then removes cells while the puzzle keeps exactly one solution. */
export function generatePuzzle(seed: string, difficulty: Difficulty): Puzzle {
  if (!DIFFICULTIES.includes(difficulty)) throw new RangeError('Unknown difficulty');
  const rand = mulberry32(hashSeed(seed + ':' + difficulty));
  const solution = search(new Array<number>(CELLS).fill(0), 1, rand).first;
  if (!solution) throw new Error('Could not build a grid');
  const givens = [...solution];
  let clues = CELLS;
  for (const i of shuffled(Array.from({ length: CELLS }, (_, k) => k), rand)) {
    if (clues <= CLUE_TARGET[difficulty]) break;
    const kept = givens[i]!;
    givens[i] = 0;
    if (countSolutions(givens, 2) === 1) clues--;
    else givens[i] = kept;
  }
  return { seed, difficulty, givens, solution };
}

export function dailySeed(dayKey: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dayKey)) throw new RangeError('Expected YYYY-MM-DD');
  return 'daily-' + dayKey;
}

interface Snapshot { values: number[]; notes: number[] }
export interface Game {
  schema: 1;
  seed: string;
  difficulty: Difficulty;
  givens: number[];
  solution: number[];
  values: number[];
  /** Pencil marks as bitmasks (bit d set = note d). */
  notes: number[];
  mistakes: number;
  elapsedMs: number;
  completedAt: string | null;
  history: Snapshot[];
}

export function newGame(puzzle: Puzzle): Game {
  return {
    schema: 1, seed: puzzle.seed, difficulty: puzzle.difficulty, givens: [...puzzle.givens], solution: [...puzzle.solution],
    values: [...puzzle.givens], notes: new Array<number>(CELLS).fill(0), mistakes: 0, elapsedMs: 0, completedAt: null, history: [],
  };
}

const checkCell = (cell: number) => {
  if (!Number.isInteger(cell) || cell < 0 || cell >= CELLS) throw new RangeError('Cell out of range');
};
const checkDigit = (d: number) => {
  if (!Number.isInteger(d) || d < 1 || d > 9) throw new RangeError('Digit must be 1–9');
};
const editable = (g: Game, cell: number) => g.givens[cell] === 0 && g.completedAt === null;
const withHistory = (g: Game): Snapshot[] => [...g.history, { values: g.values, notes: g.notes }].slice(-MAX_HISTORY);

export function isSolved(g: Game): boolean {
  return g.values.every((v, i) => v === g.solution[i]);
}

/** Places a digit. A wrong digit stays visible (marked) and counts one mistake; peers lose that pencil mark. */
export function placeDigit(g: Game, cell: number, digit: number, now: string = new Date().toISOString()): Game {
  checkCell(cell); checkDigit(digit);
  if (!editable(g, cell) || g.values[cell] === digit) return g;
  const values = [...g.values];
  values[cell] = digit;
  const notes = [...g.notes];
  notes[cell] = 0;
  if (digit === g.solution[cell]) for (const p of PEERS[cell]!) notes[p] = notes[p]! & ~(1 << digit);
  const next: Game = {
    ...g, values, notes, history: withHistory(g),
    mistakes: g.mistakes + (digit === g.solution[cell] ? 0 : 1),
  };
  return isSolved(next) ? { ...next, completedAt: now } : next;
}

export function toggleNote(g: Game, cell: number, digit: number): Game {
  checkCell(cell); checkDigit(digit);
  if (!editable(g, cell) || g.values[cell] !== 0) return g;
  const notes = [...g.notes];
  notes[cell] = notes[cell]! ^ (1 << digit);
  return { ...g, notes, history: withHistory(g) };
}

export function erase(g: Game, cell: number): Game {
  checkCell(cell);
  if (!editable(g, cell) || (g.values[cell] === 0 && g.notes[cell] === 0)) return g;
  const values = [...g.values];
  const notes = [...g.notes];
  values[cell] = 0;
  notes[cell] = 0;
  return { ...g, values, notes, history: withHistory(g) };
}

export function undo(g: Game): Game {
  const last = g.history[g.history.length - 1];
  if (!last || g.completedAt !== null) return g;
  return { ...g, values: last.values, notes: last.notes, history: g.history.slice(0, -1) };
}

export function addElapsed(g: Game, ms: number): Game {
  if (g.completedAt !== null || !Number.isFinite(ms) || ms <= 0) return g;
  return { ...g, elapsedMs: Math.min(g.elapsedMs + Math.round(ms), 99 * 3600_000) };
}

/** Cells whose entered value is not the solution (shown as mistakes). */
export function wrongCells(g: Game): Set<number> {
  const out = new Set<number>();
  g.values.forEach((v, i) => { if (v !== 0 && g.givens[i] === 0 && v !== g.solution[i]) out.add(i); });
  return out;
}

/** How many of each digit are placed correctly; 9 means that digit is finished. */
/** How many of each digit are on the board; with `onlyCorrect` false, wrong entries count too (mistakes hidden). */
export function digitCounts(g: Game, onlyCorrect = true): number[] {
  const counts = new Array<number>(10).fill(0);
  g.values.forEach((v, i) => { if (v !== 0 && (!onlyCorrect || v === g.solution[i])) counts[v]!++; });
  return counts;
}

export function noteDigits(mask: number): number[] {
  return digitsOf(mask);
}

export function formatTime(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}

const isGrid = (x: unknown, max: number): x is number[] =>
  Array.isArray(x) && x.length === CELLS && x.every((v) => Number.isInteger(v) && v >= 0 && v <= max);

/** Validates a stored game. Returns null for anything malformed or inconsistent, so the caller can start fresh
 *  without overwriting the stored copy. */
export function restoreGame(raw: unknown): Game | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const g = raw as Record<string, unknown>;
  if (g.schema !== 1 || typeof g.seed !== 'string' || !DIFFICULTIES.includes(g.difficulty as Difficulty)) return null;
  if (!isGrid(g.givens, 9) || !isGrid(g.solution, 9) || !isGrid(g.values, 9) || !isGrid(g.notes, ALL)) return null;
  const solution = g.solution as number[];
  if (solution.some((v) => v === 0) || !isValidGrid(solution)) return null;
  if ((g.givens as number[]).some((v, i) => v !== 0 && v !== solution[i])) return null;
  if ((g.givens as number[]).some((v, i) => v !== 0 && (g.values as number[])[i] !== v)) return null;
  if (!Number.isInteger(g.mistakes) || (g.mistakes as number) < 0) return null;
  if (typeof g.elapsedMs !== 'number' || !Number.isFinite(g.elapsedMs) || g.elapsedMs < 0) return null;
  if (g.completedAt !== null && (typeof g.completedAt !== 'string' || Number.isNaN(Date.parse(g.completedAt)))) return null;
  const history = Array.isArray(g.history)
    ? (g.history as unknown[]).filter((h): h is Snapshot =>
        typeof h === 'object' && h !== null && isGrid((h as Snapshot).values, 9) && isGrid((h as Snapshot).notes, ALL)).slice(-MAX_HISTORY)
    : [];
  return {
    schema: 1, seed: g.seed, difficulty: g.difficulty as Difficulty, givens: g.givens as number[], solution,
    values: g.values as number[], notes: g.notes as number[], mistakes: g.mistakes as number,
    elapsedMs: g.elapsedMs, completedAt: g.completedAt as string | null, history,
  };
}

export interface SolveRecord { seed: string; difficulty: Difficulty; elapsedMs: number; mistakes: number; completedAt: string }

export function recordFor(g: Game): SolveRecord | null {
  return g.completedAt ? { seed: g.seed, difficulty: g.difficulty, elapsedMs: g.elapsedMs, mistakes: g.mistakes, completedAt: g.completedAt } : null;
}

export function bestTime(records: readonly SolveRecord[], difficulty: Difficulty): number | null {
  const times = records.filter((r) => r.difficulty === difficulty).map((r) => r.elapsedMs);
  return times.length ? Math.min(...times) : null;
}
