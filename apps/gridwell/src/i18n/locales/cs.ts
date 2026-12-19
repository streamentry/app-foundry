import type { CellState, Strings } from '../types.ts';

/** Czech: one (1), few (2-4), other (0, 5+). */
const form = (n: number, one: string, few: string, other: string): string =>
  n === 1 ? one : n >= 2 && n <= 4 ? few : other;
const mistakes = (n: number): string => `${n} ${form(n, 'chyba', 'chyby', 'chyb')}`;

const cellStates: Readonly<Record<Exclude<CellState, 'notes'>, string>> = {
  given: 'zadané',
  incorrect: 'chyba',
  entered: 'vyplněné',
  empty: 'prázdné',
};

const s: Strings = {
  level: { easy: 'Lehká', medium: 'Střední', hard: 'Těžká', expert: 'Expert' },
  daily: 'Denní',
  timeLabel: (spoken) => `Čas: ${spoken}`,
  mistakesCount: mistakes,
  mistakesSpoken: (n) => (n === 0 ? 'Bez chyb' : mistakes(n)),
  openNewPuzzle: 'Začít novou hádanku',
  closeNewPuzzle: 'Zavřít výběr nové hádanky',
  openSettings: 'Nastavení a statistiky',
  dailyButton: 'Denní',
  dailySpoken: 'Hrát dnešní denní hádanku',
  newLevelSpoken: (level) => `Nová hádanka: ${level.toLowerCase()}`,
  undo: 'Zpět',
  undoSpoken: 'Vrátit poslední tah',
  erase: 'Smazat',
  eraseSpoken: 'Smazat vybrané pole',
  notes: 'Poznámky',
  notesOn: 'Poznámky zapnuty',
  notesOff: 'Poznámky vypnuty',
  pause: 'Pauza',
  pauseSpoken: 'Pozastavit čas',
  padKey: (digit, notesMode, left) =>
    `${notesMode ? 'Poznámka' : 'Zadat'} ${digit}, ${left <= 0 ? 'všechny umístěny' : `zbývá ${left}`}`,
  paused: 'Pozastaveno',
  resume: 'Pokračovat',
  resumeSpoken: 'Pokračovat v hádance',
  grid: 'Sudoku mřížka',
  cell: (row, column, value, state, notes) => {
    const what = state === 'notes' ? `poznámky ${notes.join(' ')}` : cellStates[state];
    return `Řádek ${row}, sloupec ${column}, ${value ? `${value}, ` : ''}${what}`;
  },
  tapHint: 'Klepněte na pole a pak na číslo.',
  fullButWrong: 'Mřížka je plná, ale něco se opakuje. Zkontrolujte řádky, sloupce a bloky.',
  solvedIn: (time) => `Vyřešeno za ${time}`,
  bestFor: (level, time) => `rekord (${level.toLowerCase()}): ${time}`,
  newBest: 'Nový rekord',
  newPuzzle: 'Nová hra',
  newPuzzleSpoken: 'Začít novou hádanku',
  confirmTitle: 'Začít novou hádanku?',
  confirmBody: 'Aktuální hádanka a její čas budou ztraceny.',
  keepPlaying: 'Hrát dál',
  confirmNew: 'Nová hra',
  duration: (h, m, s) =>
    [
      h ? `${h} ${form(h, 'hodina', 'hodiny', 'hodin')}` : '',
      m ? `${m} ${form(m, 'minuta', 'minuty', 'minut')}` : '',
      s ? `${s} ${form(s, 'sekunda', 'sekundy', 'sekund')}` : '',
    ]
      .filter(Boolean)
      .join(' '),
  zeroSeconds: '0 sekund',
  settingsTitle: 'Nastavení',
  statistics: 'Statistiky',
  play: 'Hra',
  about: 'O aplikaci',
  solvedCount: (n) => `Vyřešeno: ${n}`,
  statsRow: (level, solved, bestSpoken) =>
    `${level}: vyřešeno ${solved}${bestSpoken ? `, nejlepší čas ${bestSpoken}` : ''}`,
  showMistakes: 'Zobrazovat chyby',
  showMistakesOn: 'Špatná čísla se označí hned po zadání.',
  showMistakesOff: 'Označují se jen čísla, která se opakují.',
  privacy: 'Soukromí',
  support: 'Podpora',
  resetStats: 'Resetovat statistiky',
  resetTitle: 'Resetovat statistiky?',
  resetBody: 'Počty vyřešených hádanek a rekordy budou smazány. Aktuální hádanka zůstane.',
  cancel: 'Zrušit',
  reset: 'Resetovat',
  footer: 'Bez reklam a bez účtu. Vaše hry zůstávají v tomto zařízení.',
};

export default s;
