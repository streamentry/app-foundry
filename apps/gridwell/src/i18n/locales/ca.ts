import type { Strings } from '../types.ts';

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

const s: Strings = {
  level: { easy: 'Fàcil', medium: 'Mitjà', hard: 'Difícil', expert: 'Expert' },
  daily: 'Diari',
  timeLabel: (spoken) => `Temps ${spoken}`,
  mistakesCount: (n) => plural(n, 'error', 'errors'),
  mistakesSpoken: (n) => (n === 0 ? 'Cap error' : plural(n, 'error', 'errors')),
  openNewPuzzle: 'Comença un sudoku nou',
  closeNewPuzzle: 'Tanca les opcions de sudoku nou',
  openSettings: 'Configuració i estadístiques',
  dailyButton: 'Diari',
  dailySpoken: "Juga el sudoku diari d'avui",
  newLevelSpoken: (level) => `Sudoku nou, ${level}`,
  undo: 'Desfés',
  undoSpoken: "Desfés l'últim moviment",
  erase: 'Esborra',
  eraseSpoken: 'Esborra la casella seleccionada',
  notes: 'Notes',
  notesOn: 'Notes activades',
  notesOff: 'Notes desactivades',
  pause: 'Pausa',
  pauseSpoken: 'Posa el cronòmetre en pausa',
  padKey: (digit, notesMode, left) =>
    `${notesMode ? 'Nota' : 'Introdueix'} ${digit}, ${left <= 0 ? 'tots col·locats' : `en queden ${left}`}`,
  paused: 'En pausa',
  resume: 'Reprèn',
  resumeSpoken: 'Reprèn el sudoku',
  grid: 'Quadrícula de sudoku',
  cell: (row, column, value, state, notes) => {
    const labels = { given: 'donat', incorrect: 'incorrecte', entered: 'introduït', empty: 'buida' } as const;
    const what = state === 'notes' ? `notes ${notes.join(' ')}` : labels[state];
    return `Fila ${row}, columna ${column}, ${value ? `${value}, ` : ''}${what}`;
  },
  tapHint: 'Toca una casella i després un número.',
  fullButWrong: 'La quadrícula és plena, però hi ha alguna cosa repetida. Revisa files, columnes i requadres.',
  solvedIn: (time) => `Resolt en ${time}`,
  bestFor: (level, time) => `millor ${level.toLowerCase()} ${time}`,
  newBest: 'Nou rècord',
  newPuzzle: 'Sudoku nou',
  newPuzzleSpoken: 'Comença un sudoku nou',
  confirmTitle: 'Començar un sudoku nou?',
  confirmBody: 'Perdràs el sudoku actual i el seu temps.',
  keepPlaying: 'Segueix jugant',
  confirmNew: 'Sudoku nou',
  duration: (h, m, s) =>
    [h ? plural(h, 'hora', 'hores') : '', m ? plural(m, 'minut', 'minuts') : '', s ? plural(s, 'segon', 'segons') : '']
      .filter(Boolean)
      .join(' '),
  zeroSeconds: '0 segons',
  settingsTitle: 'Configuració',
  statistics: 'Estadístiques',
  play: 'Joc',
  about: 'Quant a',
  solvedCount: (n) => `${n} ${n === 1 ? 'resolt' : 'resolts'}`,
  statsRow: (level, solved, bestSpoken) =>
    `${level}: ${solved} ${solved === 1 ? 'resolt' : 'resolts'}${bestSpoken ? `, millor temps ${bestSpoken}` : ''}`,
  showMistakes: 'Mostra els errors',
  showMistakesOn: 'Marca els números incorrectes en col·locar-los.',
  showMistakesOff: 'Només es marquen els números repetits.',
  privacy: 'Privadesa',
  support: 'Assistència',
  resetStats: 'Reinicia les estadístiques',
  resetTitle: 'Reiniciar les estadístiques?',
  resetBody: "S'esborren els recomptes de resolts i els millors temps. El sudoku actual es conserva.",
  cancel: 'Cancel·la',
  reset: 'Reinicia',
  footer: 'Sense anuncis ni compte. Les teves partides es queden en aquest dispositiu.',
};

export default s;
