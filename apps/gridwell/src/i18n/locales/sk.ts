import type { CellState, Strings } from '../types.ts';

/** Slovak: one (1), few (2-4), other (0, 5+). */
const form = (n: number, one: string, few: string, other: string): string =>
  n === 1 ? one : n >= 2 && n <= 4 ? few : other;
const mistakes = (n: number): string => `${n} ${form(n, 'chyba', 'chyby', 'chýb')}`;

const cellStates: Readonly<Record<Exclude<CellState, 'notes'>, string>> = {
  given: 'zadané',
  incorrect: 'chyba',
  entered: 'vyplnené',
  empty: 'prázdne',
};

const s: Strings = {
  level: { easy: 'Ľahká', medium: 'Stredná', hard: 'Ťažká', expert: 'Expert' },
  daily: 'Denná',
  timeLabel: (spoken) => `Čas: ${spoken}`,
  mistakesCount: mistakes,
  mistakesSpoken: (n) => (n === 0 ? 'Bez chýb' : mistakes(n)),
  openNewPuzzle: 'Začať nový hlavolam',
  closeNewPuzzle: 'Zavrieť výber nového hlavolamu',
  openSettings: 'Nastavenia a štatistiky',
  dailyButton: 'Denná',
  dailySpoken: 'Hrať dnešný denný hlavolam',
  newLevelSpoken: (level) => `Nový hlavolam: ${level.toLowerCase()}`,
  undo: 'Späť',
  undoSpoken: 'Vrátiť posledný ťah',
  erase: 'Zmazať',
  eraseSpoken: 'Zmazať vybrané pole',
  notes: 'Poznámky',
  notesOn: 'Poznámky zapnuté',
  notesOff: 'Poznámky vypnuté',
  pause: 'Pauza',
  pauseSpoken: 'Pozastaviť čas',
  padKey: (digit, notesMode, left) =>
    `${notesMode ? 'Poznámka' : 'Zadať'} ${digit}, ${left <= 0 ? 'všetky umiestnené' : `zostáva ${left}`}`,
  paused: 'Pozastavené',
  resume: 'Pokračovať',
  resumeSpoken: 'Pokračovať v hlavolame',
  grid: 'Sudoku mriežka',
  cell: (row, column, value, state, notes) => {
    const what = state === 'notes' ? `poznámky ${notes.join(' ')}` : cellStates[state];
    return `Riadok ${row}, stĺpec ${column}, ${value ? `${value}, ` : ''}${what}`;
  },
  tapHint: 'Ťuknite na pole a potom na číslo.',
  fullButWrong: 'Mriežka je plná, ale niečo sa opakuje. Skontrolujte riadky, stĺpce a bloky.',
  solvedIn: (time) => `Vyriešené za ${time}`,
  bestFor: (level, time) => `rekord (${level.toLowerCase()}): ${time}`,
  newBest: 'Nový rekord',
  newPuzzle: 'Nová hra',
  newPuzzleSpoken: 'Začať nový hlavolam',
  confirmTitle: 'Začať nový hlavolam?',
  confirmBody: 'Aktuálny hlavolam a jeho čas sa stratia.',
  keepPlaying: 'Hrať ďalej',
  confirmNew: 'Nová hra',
  duration: (h, m, s) =>
    [
      h ? `${h} ${form(h, 'hodina', 'hodiny', 'hodín')}` : '',
      m ? `${m} ${form(m, 'minúta', 'minúty', 'minút')}` : '',
      s ? `${s} ${form(s, 'sekunda', 'sekundy', 'sekúnd')}` : '',
    ]
      .filter(Boolean)
      .join(' '),
  zeroSeconds: '0 sekúnd',
  settingsTitle: 'Nastavenia',
  statistics: 'Štatistiky',
  play: 'Hra',
  about: 'O aplikácii',
  solvedCount: (n) => `Vyriešené: ${n}`,
  statsRow: (level, solved, bestSpoken) =>
    `${level}: vyriešené ${solved}${bestSpoken ? `, najlepší čas ${bestSpoken}` : ''}`,
  showMistakes: 'Zobrazovať chyby',
  showMistakesOn: 'Nesprávne čísla sa označia hneď po zadaní.',
  showMistakesOff: 'Označujú sa len čísla, ktoré sa opakujú.',
  privacy: 'Súkromie',
  support: 'Podpora',
  resetStats: 'Obnoviť štatistiky',
  resetTitle: 'Obnoviť štatistiky?',
  resetBody: 'Počty vyriešených hlavolamov a rekordy sa odstránia. Aktuálny hlavolam zostane.',
  cancel: 'Zrušiť',
  reset: 'Obnoviť',
  footer: 'Bez reklám a bez účtu. Vaše hry zostávajú v tomto zariadení.',
};

export default s;
