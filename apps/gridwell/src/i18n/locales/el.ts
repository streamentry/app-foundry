import type { CellState, Strings } from '../types.ts';

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

const stateWord: Record<CellState, string> = {
  given: 'δοσμένο',
  incorrect: 'λάθος',
  entered: 'συμπληρωμένο',
  notes: 'σημειώσεις',
  empty: 'κενό',
};

const s: Strings = {
  level: { easy: 'Εύκολο', medium: 'Μέτριο', hard: 'Δύσκολο', expert: 'Ειδικός' },
  daily: 'Ημερήσιο',
  timeLabel: (spoken) => `Χρόνος: ${spoken}`,
  mistakesCount: (n) => plural(n, 'λάθος', 'λάθη'),
  mistakesSpoken: (n) => (n === 0 ? 'Κανένα λάθος' : plural(n, 'λάθος', 'λάθη')),
  openNewPuzzle: 'Έναρξη νέου παζλ',
  closeNewPuzzle: 'Κλείσιμο επιλογών νέου παζλ',
  openSettings: 'Ρυθμίσεις και στατιστικά',
  dailyButton: 'Ημερήσιο',
  dailySpoken: 'Παίξε το σημερινό παζλ',
  newLevelSpoken: (level) => `Νέο παζλ: ${level.toLowerCase()}`,
  undo: 'Αναίρεση',
  undoSpoken: 'Αναίρεση της τελευταίας κίνησης',
  erase: 'Διαγραφή',
  eraseSpoken: 'Διαγραφή του επιλεγμένου τετραγώνου',
  notes: 'Σημειώσεις',
  notesOn: 'Σημειώσεις ενεργές',
  notesOff: 'Σημειώσεις ανενεργές',
  pause: 'Παύση',
  pauseSpoken: 'Παύση του χρονομέτρου',
  padKey: (digit, notesMode, left) =>
    `${notesMode ? 'Σημείωση' : 'Εισαγωγή'} ${digit}, ${left <= 0 ? 'όλα τοποθετημένα' : `${left} ${left === 1 ? 'απομένει' : 'απομένουν'}`}`,
  paused: 'Σε παύση',
  resume: 'Συνέχεια',
  resumeSpoken: 'Συνέχεια του παζλ',
  grid: 'Πλέγμα σουντόκου',
  cell: (row, column, value, state, notes) => {
    const what = state === 'notes' ? `σημειώσεις ${notes.join(' ')}` : stateWord[state];
    return `Γραμμή ${row}, στήλη ${column}, ${value ? `${value}, ` : ''}${what}`;
  },
  tapHint: 'Πάτησε ένα τετράγωνο και μετά έναν αριθμό.',
  fullButWrong: 'Το πλέγμα είναι γεμάτο, αλλά κάτι επαναλαμβάνεται. Έλεγξε γραμμές, στήλες και ενότητες.',
  solvedIn: (time) => `Λύθηκε σε ${time}`,
  bestFor: (level, time) => `ρεκόρ ${level.toLowerCase()} ${time}`,
  newBest: 'Νέο ρεκόρ',
  newPuzzle: 'Νέο παζλ',
  newPuzzleSpoken: 'Έναρξη νέου παζλ',
  confirmTitle: 'Έναρξη νέου παζλ;',
  confirmBody: 'Το τρέχον παζλ και ο χρόνος του θα χαθούν.',
  keepPlaying: 'Συνέχεια παιχνιδιού',
  confirmNew: 'Νέο παζλ',
  duration: (h, m, sec) =>
    [
      h ? plural(h, 'ώρα', 'ώρες') : '',
      m ? plural(m, 'λεπτό', 'λεπτά') : '',
      sec ? plural(sec, 'δευτερόλεπτο', 'δευτερόλεπτα') : '',
    ]
      .filter(Boolean)
      .join(' '),
  zeroSeconds: '0 δευτερόλεπτα',
  settingsTitle: 'Ρυθμίσεις',
  statistics: 'Στατιστικά',
  play: 'Παιχνίδι',
  about: 'Σχετικά',
  solvedCount: (n) => `${n} ${n === 1 ? 'λυμένο' : 'λυμένα'}`,
  statsRow: (level, solved, bestSpoken) =>
    `${level}: ${solved} ${solved === 1 ? 'λυμένο' : 'λυμένα'}${bestSpoken ? `, καλύτερος χρόνος ${bestSpoken}` : ''}`,
  showMistakes: 'Εμφάνιση λαθών',
  showMistakesOn: 'Οι λάθος αριθμοί επισημαίνονται μόλις τους βάλεις.',
  showMistakesOff: 'Επισημαίνονται μόνο οι αριθμοί που επαναλαμβάνονται.',
  privacy: 'Απόρρητο',
  support: 'Υποστήριξη',
  resetStats: 'Μηδενισμός στατιστικών',
  resetTitle: 'Μηδενισμός στατιστικών;',
  resetBody: 'Τα λυμένα παζλ και οι καλύτεροι χρόνοι διαγράφονται. Το τρέχον παζλ παραμένει.',
  cancel: 'Ακύρωση',
  reset: 'Μηδενισμός',
  footer: 'Χωρίς διαφημίσεις, χωρίς λογαριασμό. Τα παιχνίδια σου μένουν σε αυτή τη συσκευή.',
};

export default s;
