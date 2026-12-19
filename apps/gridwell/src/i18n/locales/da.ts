import type { Strings } from '../types.ts';

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

const s: Strings = {
  level: { easy: 'Let', medium: 'Middel', hard: 'Svær', expert: 'Ekspert' },
  daily: 'Daglig',
  timeLabel: (spoken) => `Tid ${spoken}`,
  mistakesCount: (n) => `${n} fejl`,
  mistakesSpoken: (n) => (n === 0 ? 'Ingen fejl' : `${n} fejl`),
  openNewPuzzle: 'Start en ny sudoku',
  closeNewPuzzle: 'Luk valg til ny sudoku',
  openSettings: 'Indstillinger og statistik',
  dailyButton: 'Daglig',
  dailySpoken: 'Spil dagens sudoku',
  newLevelSpoken: (level) => `Ny sudoku, ${level}`,
  undo: 'Fortryd',
  undoSpoken: 'Fortryd sidste træk',
  erase: 'Slet',
  eraseSpoken: 'Slet det valgte felt',
  notes: 'Noter',
  notesOn: 'Noter slået til',
  notesOff: 'Noter slået fra',
  pause: 'Pause',
  pauseSpoken: 'Sæt timeren på pause',
  padKey: (digit, notesMode, left) =>
    `${notesMode ? 'Note' : 'Indtast'} ${digit}, ${left <= 0 ? 'alle placeret' : `${left} tilbage`}`,
  paused: 'På pause',
  resume: 'Fortsæt',
  resumeSpoken: 'Fortsæt sudokuen',
  grid: 'Sudokugitter',
  cell: (row, column, value, state, notes) => {
    const labels = { given: 'givet', incorrect: 'forkert', entered: 'indtastet', empty: 'tomt' } as const;
    const what = state === 'notes' ? `noter ${notes.join(' ')}` : labels[state];
    return `Række ${row}, kolonne ${column}, ${value ? `${value}, ` : ''}${what}`;
  },
  tapHint: 'Tryk på et felt og derefter på et tal.',
  fullButWrong: 'Gitteret er fyldt, men noget går igen. Tjek rækker, kolonner og felter.',
  solvedIn: (time) => `Løst på ${time}`,
  bestFor: (level, time) => `bedste ${level.toLowerCase()} ${time}`,
  newBest: 'Ny rekord',
  newPuzzle: 'Ny sudoku',
  newPuzzleSpoken: 'Start en ny sudoku',
  confirmTitle: 'Start en ny sudoku?',
  confirmBody: 'Din nuværende sudoku og tiden går tabt.',
  keepPlaying: 'Spil videre',
  confirmNew: 'Ny sudoku',
  duration: (h, m, s) =>
    [h ? plural(h, 'time', 'timer') : '', m ? plural(m, 'minut', 'minutter') : '', s ? plural(s, 'sekund', 'sekunder') : '']
      .filter(Boolean)
      .join(' '),
  zeroSeconds: '0 sekunder',
  settingsTitle: 'Indstillinger',
  statistics: 'Statistik',
  play: 'Spil',
  about: 'Om',
  solvedCount: (n) => `${n} løst`,
  statsRow: (level, solved, bestSpoken) => `${level}: ${solved} løst${bestSpoken ? `, bedste tid ${bestSpoken}` : ''}`,
  showMistakes: 'Vis fejl',
  showMistakesOn: 'Markér forkerte tal, når du sætter dem.',
  showMistakesOff: 'Kun tal, der går igen, markeres.',
  privacy: 'Privatliv',
  support: 'Support',
  resetStats: 'Nulstil statistik',
  resetTitle: 'Nulstil statistik?',
  resetBody: 'Antal løste og bedste tider slettes. Din nuværende sudoku beholdes.',
  cancel: 'Annuller',
  reset: 'Nulstil',
  footer: 'Ingen reklamer, ingen konto. Dine spil bliver på denne enhed.',
};

export default s;
