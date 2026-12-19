import type { CellState, Strings } from '../types.ts';

/** Croatian: one (1, 21, 101; not 11), few (2–4, 22–24; not 12–14), other. */
const form = (n: number, one: string, few: string, other: string): string => {
  const d = n % 10;
  const r = n % 100;
  const word = d === 1 && r !== 11 ? one : d >= 2 && d <= 4 && (r < 12 || r > 14) ? few : other;
  return `${n} ${word}`;
};

const stateWord: Record<CellState, string> = {
  given: 'zadano',
  incorrect: 'netočno',
  entered: 'uneseno',
  notes: 'bilješke',
  empty: 'prazno',
};

const s: Strings = {
  level: { easy: 'Lako', medium: 'Srednje', hard: 'Teško', expert: 'Ekspert' },
  daily: 'Dnevni',
  timeLabel: (spoken) => `Vrijeme: ${spoken}`,
  mistakesCount: (n) => form(n, 'greška', 'greške', 'grešaka'),
  mistakesSpoken: (n) => (n === 0 ? 'Nema grešaka' : form(n, 'greška', 'greške', 'grešaka')),
  openNewPuzzle: 'Pokreni novu igru',
  closeNewPuzzle: 'Zatvori mogućnosti nove igre',
  openSettings: 'Postavke i statistika',
  dailyButton: 'Dnevni',
  dailySpoken: 'Igraj današnju dnevnu zagonetku',
  newLevelSpoken: (level) => `Nova igra, razina: ${level.toLowerCase()}`,
  undo: 'Poništi',
  undoSpoken: 'Poništi zadnji potez',
  erase: 'Obriši',
  eraseSpoken: 'Obriši odabrano polje',
  notes: 'Bilješke',
  notesOn: 'Bilješke uključene',
  notesOff: 'Bilješke isključene',
  pause: 'Pauza',
  pauseSpoken: 'Pauziraj mjerač vremena',
  padKey: (digit, notesMode, left) =>
    `${notesMode ? 'Bilješka' : 'Unesi'} ${digit}, ${left <= 0 ? 'svi postavljeni' : `preostalo ${left}`}`,
  paused: 'Pauzirano',
  resume: 'Nastavi',
  resumeSpoken: 'Nastavi igru',
  grid: 'Sudoku mreža',
  cell: (row, column, value, state, notes) => {
    const what = state === 'notes' ? `bilješke ${notes.join(' ')}` : stateWord[state];
    return `Redak ${row}, stupac ${column}, ${value ? `${value}, ` : ''}${what}`;
  },
  tapHint: 'Dodirni polje, zatim broj.',
  fullButWrong: 'Mreža je puna, ali se nešto ponavlja. Provjeri retke, stupce i okvire.',
  solvedIn: (time) => `Riješeno za ${time}`,
  bestFor: (level, time) => `rekord ${level.toLowerCase()} ${time}`,
  newBest: 'Novi rekord',
  newPuzzle: 'Nova igra',
  newPuzzleSpoken: 'Pokreni novu igru',
  confirmTitle: 'Pokrenuti novu igru?',
  confirmBody: 'Trenutna igra i njezino vrijeme bit će izgubljeni.',
  keepPlaying: 'Nastavi igru',
  confirmNew: 'Nova igra',
  duration: (h, m, sec) =>
    [
      h ? form(h, 'sat', 'sata', 'sati') : '',
      m ? form(m, 'minuta', 'minute', 'minuta') : '',
      sec ? form(sec, 'sekunda', 'sekunde', 'sekundi') : '',
    ]
      .filter(Boolean)
      .join(' '),
  zeroSeconds: '0 sekundi',
  settingsTitle: 'Postavke',
  statistics: 'Statistika',
  play: 'Igra',
  about: 'O aplikaciji',
  solvedCount: (n) => `${n} riješeno`,
  statsRow: (level, solved, bestSpoken) => `${level}: ${solved} riješeno${bestSpoken ? `, najbolje vrijeme ${bestSpoken}` : ''}`,
  showMistakes: 'Prikaži greške',
  showMistakesOn: 'Pogrešni brojevi označavaju se čim ih postaviš.',
  showMistakesOff: 'Označavaju se samo brojevi koji se ponavljaju.',
  privacy: 'Privatnost',
  support: 'Podrška',
  resetStats: 'Resetiraj statistiku',
  resetTitle: 'Resetirati statistiku?',
  resetBody: 'Broj riješenih igara i najbolja vremena bit će izbrisani. Trenutna igra ostaje.',
  cancel: 'Odustani',
  reset: 'Resetiraj',
  footer: 'Bez oglasa i bez računa. Tvoje igre ostaju na ovom uređaju.',
};

export default s;
