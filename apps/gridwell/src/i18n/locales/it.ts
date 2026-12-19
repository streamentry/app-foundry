import type { CellState, Strings } from '../types.ts';

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

const stateWord: Record<CellState, string> = {
  given: 'dato',
  incorrect: 'errato',
  entered: 'inserito',
  notes: 'appunti',
  empty: 'vuota',
};

const s: Strings = {
  level: { easy: 'Facile', medium: 'Medio', hard: 'Difficile', expert: 'Esperto' },
  daily: 'Del giorno',
  timeLabel: (spoken) => `Tempo: ${spoken}`,
  mistakesCount: (n) => plural(n, 'errore', 'errori'),
  mistakesSpoken: (n) => (n === 0 ? 'Nessun errore' : plural(n, 'errore', 'errori')),
  openNewPuzzle: 'Inizia un nuovo schema',
  closeNewPuzzle: 'Chiudi le opzioni del nuovo schema',
  openSettings: 'Impostazioni e statistiche',
  dailyButton: 'Del giorno',
  dailySpoken: 'Gioca lo schema del giorno',
  newLevelSpoken: (level) => `Nuovo schema ${level.toLowerCase()}`,
  undo: 'Annulla',
  undoSpoken: 'Annulla l’ultima mossa',
  erase: 'Cancella',
  eraseSpoken: 'Cancella la casella selezionata',
  notes: 'Note',
  notesOn: 'Note attive',
  notesOff: 'Note disattivate',
  pause: 'Pausa',
  pauseSpoken: 'Metti in pausa il timer',
  padKey: (digit, notesMode, left) =>
    `${notesMode ? 'Nota' : 'Inserisci'} ${digit}, ${left <= 0 ? 'tutti inseriti' : `${left} ${left === 1 ? 'rimasto' : 'rimasti'}`}`,
  paused: 'In pausa',
  resume: 'Riprendi',
  resumeSpoken: 'Riprendi lo schema',
  grid: 'Griglia del sudoku',
  cell: (row, column, value, state, notes) => {
    const what = state === 'notes' ? `appunti ${notes.join(' ')}` : stateWord[state];
    return `Riga ${row}, colonna ${column}, ${value ? `${value}, ` : ''}${what}`;
  },
  tapHint: 'Tocca una casella, poi un numero.',
  fullButWrong: 'La griglia è piena ma qualche numero si ripete. Controlla righe, colonne e riquadri.',
  solvedIn: (time) => `Risolto in ${time}`,
  bestFor: (level, time) => `record ${level.toLowerCase()} ${time}`,
  newBest: 'Nuovo record',
  newPuzzle: 'Nuovo schema',
  newPuzzleSpoken: 'Inizia un nuovo schema',
  confirmTitle: 'Iniziare un nuovo schema?',
  confirmBody: 'Lo schema in corso e il suo tempo andranno persi.',
  keepPlaying: 'Continua',
  confirmNew: 'Nuovo schema',
  duration: (h, m, sec) =>
    [h ? plural(h, 'ora', 'ore') : '', m ? plural(m, 'minuto', 'minuti') : '', sec ? plural(sec, 'secondo', 'secondi') : '']
      .filter(Boolean)
      .join(' '),
  zeroSeconds: '0 secondi',
  settingsTitle: 'Impostazioni',
  statistics: 'Statistiche',
  play: 'Gioco',
  about: 'Info',
  solvedCount: (n) => `${n} ${n === 1 ? 'risolto' : 'risolti'}`,
  statsRow: (level, solved, bestSpoken) =>
    `${level}: ${solved} ${solved === 1 ? 'risolto' : 'risolti'}${bestSpoken ? `, miglior tempo ${bestSpoken}` : ''}`,
  showMistakes: 'Mostra errori',
  showMistakesOn: 'I numeri sbagliati vengono segnalati appena li inserisci.',
  showMistakesOff: 'Vengono segnalati solo i numeri che si ripetono.',
  privacy: 'Privacy',
  support: 'Supporto',
  resetStats: 'Azzera statistiche',
  resetTitle: 'Azzerare le statistiche?',
  resetBody: 'Gli schemi risolti e i migliori tempi vengono eliminati. Lo schema in corso resta.',
  cancel: 'Annulla',
  reset: 'Azzera',
  footer: 'Niente pubblicità, niente account. Le tue partite restano su questo dispositivo.',
};

export default s;
