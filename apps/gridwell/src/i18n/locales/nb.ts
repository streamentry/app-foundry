import type { Strings } from '../types.ts';

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

const s: Strings = {
  level: { easy: 'Lett', medium: 'Middels', hard: 'Vanskelig', expert: 'Ekspert' },
  daily: 'Daglig',
  timeLabel: (spoken) => `Tid ${spoken}`,
  mistakesCount: (n) => `${n} feil`,
  mistakesSpoken: (n) => (n === 0 ? 'Ingen feil' : `${n} feil`),
  openNewPuzzle: 'Start en ny sudoku',
  closeNewPuzzle: 'Lukk valg for ny sudoku',
  openSettings: 'Innstillinger og statistikk',
  dailyButton: 'Daglig',
  dailySpoken: 'Spill dagens sudoku',
  newLevelSpoken: (level) => `Ny sudoku, ${level}`,
  undo: 'Angre',
  undoSpoken: 'Angre siste trekk',
  erase: 'Slett',
  eraseSpoken: 'Slett valgt rute',
  notes: 'Notater',
  notesOn: 'Notater på',
  notesOff: 'Notater av',
  pause: 'Pause',
  pauseSpoken: 'Sett timeren på pause',
  padKey: (digit, notesMode, left) =>
    `${notesMode ? 'Notat' : 'Skriv'} ${digit}, ${left <= 0 ? 'alle plassert' : `${left} igjen`}`,
  paused: 'På pause',
  resume: 'Fortsett',
  resumeSpoken: 'Fortsett sudokuen',
  grid: 'Sudokurutenett',
  cell: (row, column, value, state, notes) => {
    const labels = { given: 'gitt', incorrect: 'feil', entered: 'skrevet inn', empty: 'tom' } as const;
    const what = state === 'notes' ? `notater ${notes.join(' ')}` : labels[state];
    return `Rad ${row}, kolonne ${column}, ${value ? `${value}, ` : ''}${what}`;
  },
  tapHint: 'Trykk på en rute og deretter på et tall.',
  fullButWrong: 'Rutenettet er fullt, men noe går igjen. Sjekk rader, kolonner og bokser.',
  solvedIn: (time) => `Løst på ${time}`,
  bestFor: (level, time) => `beste ${level.toLowerCase()} ${time}`,
  newBest: 'Ny rekord',
  newPuzzle: 'Ny sudoku',
  newPuzzleSpoken: 'Start en ny sudoku',
  confirmTitle: 'Starte en ny sudoku?',
  confirmBody: 'Den nåværende sudokuen og tiden din går tapt.',
  keepPlaying: 'Spill videre',
  confirmNew: 'Ny sudoku',
  duration: (h, m, s) =>
    [h ? plural(h, 'time', 'timer') : '', m ? plural(m, 'minutt', 'minutter') : '', s ? plural(s, 'sekund', 'sekunder') : '']
      .filter(Boolean)
      .join(' '),
  zeroSeconds: '0 sekunder',
  settingsTitle: 'Innstillinger',
  statistics: 'Statistikk',
  play: 'Spill',
  about: 'Om',
  solvedCount: (n) => `${n} løst`,
  statsRow: (level, solved, bestSpoken) => `${level}: ${solved} løst${bestSpoken ? `, beste tid ${bestSpoken}` : ''}`,
  showMistakes: 'Vis feil',
  showMistakesOn: 'Marker gale tall når du setter dem inn.',
  showMistakesOff: 'Bare tall som går igjen, markeres.',
  privacy: 'Personvern',
  support: 'Støtte',
  resetStats: 'Nullstill statistikk',
  resetTitle: 'Nullstille statistikken?',
  resetBody: 'Antall løste og beste tider slettes. Den nåværende sudokuen beholdes.',
  cancel: 'Avbryt',
  reset: 'Nullstill',
  footer: 'Ingen reklame, ingen konto. Spillene dine blir på denne enheten.',
};

export default s;
