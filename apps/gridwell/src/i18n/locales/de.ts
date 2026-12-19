import type { Strings } from '../types.ts';

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

const s: Strings = {
  level: { easy: 'Leicht', medium: 'Mittel', hard: 'Schwer', expert: 'Experte' },
  daily: 'Tagesrätsel',
  timeLabel: (spoken) => `Zeit ${spoken}`,
  mistakesCount: (n) => plural(n, 'Fehler', 'Fehler'),
  mistakesSpoken: (n) => (n === 0 ? 'Keine Fehler' : plural(n, 'Fehler', 'Fehler')),
  openNewPuzzle: 'Neues Rätsel starten',
  closeNewPuzzle: 'Optionen für neues Rätsel schließen',
  openSettings: 'Einstellungen und Statistik',
  dailyButton: 'Tagesrätsel',
  dailySpoken: 'Heutiges Tagesrätsel spielen',
  newLevelSpoken: (level) => `Neues Rätsel, ${level}`,
  undo: 'Rückgängig',
  undoSpoken: 'Letzten Zug rückgängig machen',
  erase: 'Löschen',
  eraseSpoken: 'Ausgewähltes Feld löschen',
  notes: 'Notizen',
  notesOn: 'Notizen ein',
  notesOff: 'Notizen aus',
  pause: 'Pause',
  pauseSpoken: 'Timer pausieren',
  padKey: (digit, notesMode, left) =>
    `${notesMode ? 'Notiz' : 'Eingeben'} ${digit}, ${left <= 0 ? 'alle gesetzt' : `noch ${left}`}`,
  paused: 'Pausiert',
  resume: 'Fortsetzen',
  resumeSpoken: 'Rätsel fortsetzen',
  grid: 'Sudoku-Raster',
  cell: (row, column, value, state, notes) => {
    const labels = { given: 'vorgegeben', incorrect: 'falsch', entered: 'eingetragen', empty: 'leer' } as const;
    const what = state === 'notes' ? `Notizen ${notes.join(' ')}` : labels[state];
    return `Zeile ${row}, Spalte ${column}, ${value ? `${value}, ` : ''}${what}`;
  },
  tapHint: 'Tippe auf ein Feld, dann auf eine Zahl.',
  fullButWrong: 'Das Raster ist voll, aber etwas wiederholt sich. Prüfe Zeilen, Spalten und Blöcke.',
  solvedIn: (time) => `Gelöst in ${time}`,
  bestFor: (level, time) => `Bestzeit ${level} ${time}`,
  newBest: 'Neue Bestzeit',
  newPuzzle: 'Neues Rätsel',
  newPuzzleSpoken: 'Neues Rätsel starten',
  confirmTitle: 'Neues Rätsel starten?',
  confirmBody: 'Dein aktuelles Rätsel und die Zeit gehen verloren.',
  keepPlaying: 'Weiterspielen',
  confirmNew: 'Neues Rätsel',
  duration: (h, m, s) =>
    [h ? plural(h, 'Stunde', 'Stunden') : '', m ? plural(m, 'Minute', 'Minuten') : '', s ? plural(s, 'Sekunde', 'Sekunden') : '']
      .filter(Boolean)
      .join(' '),
  zeroSeconds: '0 Sekunden',
  settingsTitle: 'Einstellungen',
  statistics: 'Statistik',
  play: 'Spiel',
  about: 'Info',
  solvedCount: (n) => `${n} gelöst`,
  statsRow: (level, solved, bestSpoken) => `${level}: ${solved} gelöst${bestSpoken ? `, Bestzeit ${bestSpoken}` : ''}`,
  showMistakes: 'Fehler anzeigen',
  showMistakesOn: 'Falsche Zahlen beim Eintragen markieren.',
  showMistakesOff: 'Nur sich wiederholende Zahlen werden markiert.',
  privacy: 'Datenschutz',
  support: 'Support',
  resetStats: 'Statistik zurücksetzen',
  resetTitle: 'Statistik zurücksetzen?',
  resetBody: 'Lösungsanzahl und Bestzeiten werden gelöscht. Dein aktuelles Rätsel bleibt erhalten.',
  cancel: 'Abbrechen',
  reset: 'Zurücksetzen',
  footer: 'Keine Werbung, kein Konto. Deine Spiele bleiben auf diesem Gerät.',
};

export default s;
