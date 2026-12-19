import type { CellState, Strings } from '../types.ts';

/** Romanian: 1 = singular; 0 and 2–19 (mod 100) = plural without "de"; everything else needs "de". */
const plural = (n: number, one: string, few: string): string => {
  if (n === 1) return `${n} ${one}`;
  const r = n % 100;
  return n === 0 || (r >= 2 && r <= 19) ? `${n} ${few}` : `${n} de ${few}`;
};

const stateWord: Record<CellState, string> = {
  given: 'dat',
  incorrect: 'incorect',
  entered: 'introdus',
  notes: 'note',
  empty: 'gol',
};

const s: Strings = {
  level: { easy: 'Ușor', medium: 'Mediu', hard: 'Greu', expert: 'Expert' },
  daily: 'Zilnic',
  timeLabel: (spoken) => `Timp: ${spoken}`,
  mistakesCount: (n) => plural(n, 'greșeală', 'greșeli'),
  mistakesSpoken: (n) => (n === 0 ? 'Nicio greșeală' : plural(n, 'greșeală', 'greșeli')),
  openNewPuzzle: 'Începe un joc nou',
  closeNewPuzzle: 'Închide opțiunile pentru joc nou',
  openSettings: 'Setări și statistici',
  dailyButton: 'Zilnic',
  dailySpoken: 'Joacă jocul zilei',
  newLevelSpoken: (level) => `Joc nou, nivel ${level.toLowerCase()}`,
  undo: 'Anulează',
  undoSpoken: 'Anulează ultima mutare',
  erase: 'Șterge',
  eraseSpoken: 'Șterge căsuța selectată',
  notes: 'Note',
  notesOn: 'Note activate',
  notesOff: 'Note dezactivate',
  pause: 'Pauză',
  pauseSpoken: 'Pune cronometrul pe pauză',
  padKey: (digit, notesMode, left) =>
    `${notesMode ? 'Notă' : 'Introdu'} ${digit}, ${left <= 0 ? 'toate plasate' : left === 1 ? '1 rămasă' : `${left} rămase`}`,
  paused: 'Pauză',
  resume: 'Reia',
  resumeSpoken: 'Reia jocul',
  grid: 'Grila de sudoku',
  cell: (row, column, value, state, notes) => {
    const what = state === 'notes' ? `note ${notes.join(' ')}` : stateWord[state];
    return `Rândul ${row}, coloana ${column}, ${value ? `${value}, ` : ''}${what}`;
  },
  tapHint: 'Atinge o căsuță, apoi o cifră.',
  fullButWrong: 'Grila este plină, dar ceva se repetă. Verifică rândurile, coloanele și careurile.',
  solvedIn: (time) => `Rezolvat în ${time}`,
  bestFor: (level, time) => `record ${level.toLowerCase()} ${time}`,
  newBest: 'Record nou',
  newPuzzle: 'Joc nou',
  newPuzzleSpoken: 'Începe un joc nou',
  confirmTitle: 'Începi un joc nou?',
  confirmBody: 'Jocul curent și timpul lui se vor pierde.',
  keepPlaying: 'Continuă',
  confirmNew: 'Joc nou',
  duration: (h, m, sec) =>
    [h ? plural(h, 'oră', 'ore') : '', m ? plural(m, 'minut', 'minute') : '', sec ? plural(sec, 'secundă', 'secunde') : '']
      .filter(Boolean)
      .join(' '),
  zeroSeconds: '0 secunde',
  settingsTitle: 'Setări',
  statistics: 'Statistici',
  play: 'Joc',
  about: 'Despre',
  solvedCount: (n) => `${n} ${n === 1 ? 'rezolvat' : 'rezolvate'}`,
  statsRow: (level, solved, bestSpoken) =>
    `${level}: ${solved} ${solved === 1 ? 'rezolvat' : 'rezolvate'}${bestSpoken ? `, cel mai bun timp ${bestSpoken}` : ''}`,
  showMistakes: 'Arată greșelile',
  showMistakesOn: 'Cifrele greșite sunt marcate pe loc.',
  showMistakesOff: 'Sunt marcate doar cifrele care se repetă.',
  privacy: 'Confidențialitate',
  support: 'Asistență',
  resetStats: 'Resetează statisticile',
  resetTitle: 'Resetezi statisticile?',
  resetBody: 'Jocurile rezolvate și cele mai bune timpuri se șterg. Jocul curent rămâne.',
  cancel: 'Anulează',
  reset: 'Resetează',
  footer: 'Fără reclame, fără cont. Jocurile tale rămân pe acest dispozitiv.',
};

export default s;
