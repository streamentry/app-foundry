import type { Strings } from '../types.ts';

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

const s: Strings = {
  level: { easy: 'Lätt', medium: 'Medel', hard: 'Svår', expert: 'Expert' },
  daily: 'Dagens',
  timeLabel: (spoken) => `Tid ${spoken}`,
  mistakesCount: (n) => `${n} fel`,
  mistakesSpoken: (n) => (n === 0 ? 'Inga fel' : `${n} fel`),
  openNewPuzzle: 'Starta ett nytt pussel',
  closeNewPuzzle: 'Stäng alternativ för nytt pussel',
  openSettings: 'Inställningar och statistik',
  dailyButton: 'Dagens',
  dailySpoken: 'Spela dagens pussel',
  newLevelSpoken: (level) => `Nytt pussel, ${level}`,
  undo: 'Ångra',
  undoSpoken: 'Ångra senaste draget',
  erase: 'Radera',
  eraseSpoken: 'Radera markerad ruta',
  notes: 'Noter',
  notesOn: 'Noter på',
  notesOff: 'Noter av',
  pause: 'Paus',
  pauseSpoken: 'Pausa timern',
  padKey: (digit, notesMode, left) =>
    `${notesMode ? 'Notera' : 'Skriv'} ${digit}, ${left <= 0 ? 'alla placerade' : `${left} kvar`}`,
  paused: 'Pausad',
  resume: 'Fortsätt',
  resumeSpoken: 'Fortsätt pusslet',
  grid: 'Sudokurutnät',
  cell: (row, column, value, state, notes) => {
    const labels = { given: 'given', incorrect: 'fel', entered: 'ifylld', empty: 'tom' } as const;
    const what = state === 'notes' ? `noter ${notes.join(' ')}` : labels[state];
    return `Rad ${row}, kolumn ${column}, ${value ? `${value}, ` : ''}${what}`;
  },
  tapHint: 'Tryck på en ruta och sedan på en siffra.',
  fullButWrong: 'Rutnätet är fullt men något upprepas. Kontrollera rader, kolumner och rutor.',
  solvedIn: (time) => `Löst på ${time}`,
  bestFor: (level, time) => `bästa ${level.toLowerCase()} ${time}`,
  newBest: 'Nytt rekord',
  newPuzzle: 'Nytt pussel',
  newPuzzleSpoken: 'Starta ett nytt pussel',
  confirmTitle: 'Starta ett nytt pussel?',
  confirmBody: 'Ditt pågående pussel och din tid går förlorade.',
  keepPlaying: 'Spela vidare',
  confirmNew: 'Nytt pussel',
  duration: (h, m, s) =>
    [h ? plural(h, 'timme', 'timmar') : '', m ? plural(m, 'minut', 'minuter') : '', s ? plural(s, 'sekund', 'sekunder') : '']
      .filter(Boolean)
      .join(' '),
  zeroSeconds: '0 sekunder',
  settingsTitle: 'Inställningar',
  statistics: 'Statistik',
  play: 'Spel',
  about: 'Om',
  solvedCount: (n) => `${n} lösta`,
  statsRow: (level, solved, bestSpoken) => `${level}: ${solved} lösta${bestSpoken ? `, bästa tid ${bestSpoken}` : ''}`,
  showMistakes: 'Visa fel',
  showMistakesOn: 'Markera fel siffror när du skriver dem.',
  showMistakesOff: 'Bara siffror som upprepas markeras.',
  privacy: 'Integritet',
  support: 'Support',
  resetStats: 'Nollställ statistik',
  resetTitle: 'Nollställa statistiken?',
  resetBody: 'Antal lösta och bästa tider raderas. Ditt pågående pussel finns kvar.',
  cancel: 'Avbryt',
  reset: 'Nollställ',
  footer: 'Inga annonser, inget konto. Dina spel stannar på den här enheten.',
};

export default s;
