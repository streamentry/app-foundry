import type { Strings } from '../types.ts';

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

const s: Strings = {
  level: { easy: 'Makkelijk', medium: 'Gemiddeld', hard: 'Moeilijk', expert: 'Expert' },
  daily: 'Dagelijks',
  timeLabel: (spoken) => `Tijd ${spoken}`,
  mistakesCount: (n) => plural(n, 'fout', 'fouten'),
  mistakesSpoken: (n) => (n === 0 ? 'Geen fouten' : plural(n, 'fout', 'fouten')),
  openNewPuzzle: 'Nieuwe puzzel starten',
  closeNewPuzzle: 'Opties voor nieuwe puzzel sluiten',
  openSettings: 'Instellingen en statistieken',
  dailyButton: 'Dagelijks',
  dailySpoken: 'Speel de dagelijkse puzzel van vandaag',
  newLevelSpoken: (level) => `Nieuwe puzzel, ${level}`,
  undo: 'Herstel',
  undoSpoken: 'Laatste zet ongedaan maken',
  erase: 'Wis',
  eraseSpoken: 'Geselecteerd vakje wissen',
  notes: 'Notities',
  notesOn: 'Notities aan',
  notesOff: 'Notities uit',
  pause: 'Pauze',
  pauseSpoken: 'Timer pauzeren',
  padKey: (digit, notesMode, left) =>
    `${notesMode ? 'Notitie' : 'Invoeren'} ${digit}, ${left <= 0 ? 'allemaal geplaatst' : `nog ${left}`}`,
  paused: 'Gepauzeerd',
  resume: 'Hervat',
  resumeSpoken: 'Puzzel hervatten',
  grid: 'Sudokuraster',
  cell: (row, column, value, state, notes) => {
    const labels = { given: 'gegeven', incorrect: 'onjuist', entered: 'ingevuld', empty: 'leeg' } as const;
    const what = state === 'notes' ? `notities ${notes.join(' ')}` : labels[state];
    return `Rij ${row}, kolom ${column}, ${value ? `${value}, ` : ''}${what}`;
  },
  tapHint: 'Tik op een vakje en dan op een cijfer.',
  fullButWrong: 'Het raster is vol, maar er komt iets dubbel voor. Controleer rijen, kolommen en blokken.',
  solvedIn: (time) => `Opgelost in ${time}`,
  bestFor: (level, time) => `beste ${level.toLowerCase()} ${time}`,
  newBest: 'Nieuw record',
  newPuzzle: 'Nieuwe puzzel',
  newPuzzleSpoken: 'Nieuwe puzzel starten',
  confirmTitle: 'Nieuwe puzzel starten?',
  confirmBody: 'Je huidige puzzel en de tijd gaan verloren.',
  keepPlaying: 'Doorspelen',
  confirmNew: 'Nieuwe puzzel',
  duration: (h, m, s) =>
    [h ? `${h} uur` : '', m ? plural(m, 'minuut', 'minuten') : '', s ? plural(s, 'seconde', 'seconden') : '']
      .filter(Boolean)
      .join(' '),
  zeroSeconds: '0 seconden',
  settingsTitle: 'Instellingen',
  statistics: 'Statistieken',
  play: 'Spel',
  about: 'Over',
  solvedCount: (n) => `${n} opgelost`,
  statsRow: (level, solved, bestSpoken) => `${level}: ${solved} opgelost${bestSpoken ? `, beste tijd ${bestSpoken}` : ''}`,
  showMistakes: 'Fouten tonen',
  showMistakesOn: 'Markeer foute cijfers zodra je ze plaatst.',
  showMistakesOff: 'Alleen dubbele cijfers worden gemarkeerd.',
  privacy: 'Privacy',
  support: 'Support',
  resetStats: 'Statistieken wissen',
  resetTitle: 'Statistieken wissen?',
  resetBody: 'Aantallen opgeloste puzzels en beste tijden worden verwijderd. Je huidige puzzel blijft staan.',
  cancel: 'Annuleer',
  reset: 'Wis',
  footer: 'Geen advertenties, geen account. Je spellen blijven op dit apparaat.',
};

export default s;
