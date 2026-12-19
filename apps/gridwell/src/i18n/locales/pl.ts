import type { CellState, Strings } from '../types.ts';

/** Polish: one (1), few (2-4, 22-24, not 12-14), many (0, 5-21, 25-31...). */
const form = (n: number, one: string, few: string, many: string): string => {
  if (n === 1) return one;
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
};
const mistakes = (n: number): string => `${n} ${form(n, 'błąd', 'błędy', 'błędów')}`;

const cellStates: Readonly<Record<Exclude<CellState, 'notes'>, string>> = {
  given: 'dana',
  incorrect: 'błąd',
  entered: 'wpisana',
  empty: 'pusta',
};

const s: Strings = {
  level: { easy: 'Łatwy', medium: 'Średni', hard: 'Trudny', expert: 'Ekspert' },
  daily: 'Dzienna',
  timeLabel: (spoken) => `Czas: ${spoken}`,
  mistakesCount: mistakes,
  mistakesSpoken: (n) => (n === 0 ? 'Bez błędów' : mistakes(n)),
  openNewPuzzle: 'Rozpocznij nową łamigłówkę',
  closeNewPuzzle: 'Zamknij wybór nowej łamigłówki',
  openSettings: 'Ustawienia i statystyki',
  dailyButton: 'Dzienna',
  dailySpoken: 'Zagraj w dzisiejszą łamigłówkę dnia',
  newLevelSpoken: (level) => `Nowa łamigłówka: ${level.toLowerCase()}`,
  undo: 'Cofnij',
  undoSpoken: 'Cofnij ostatni ruch',
  erase: 'Wymaż',
  eraseSpoken: 'Wymaż zaznaczone pole',
  notes: 'Notatki',
  notesOn: 'Notatki włączone',
  notesOff: 'Notatki wyłączone',
  pause: 'Pauza',
  pauseSpoken: 'Wstrzymaj czas',
  padKey: (digit, notesMode, left) =>
    `${notesMode ? 'Notatka' : 'Wpisz'} ${digit}, ${left <= 0 ? 'wszystkie wstawione' : `zostało ${left}`}`,
  paused: 'Wstrzymano',
  resume: 'Wznów',
  resumeSpoken: 'Wznów łamigłówkę',
  grid: 'Plansza sudoku',
  cell: (row, column, value, state, notes) => {
    const what = state === 'notes' ? `notatki ${notes.join(' ')}` : cellStates[state];
    return `Wiersz ${row}, kolumna ${column}, ${value ? `${value}, ` : ''}${what}`;
  },
  tapHint: 'Dotknij pola, a potem cyfry.',
  fullButWrong: 'Plansza jest pełna, ale coś się powtarza. Sprawdź wiersze, kolumny i bloki.',
  solvedIn: (time) => `Rozwiązano w ${time}`,
  bestFor: (level, time) => `rekord (${level.toLowerCase()}): ${time}`,
  newBest: 'Nowy rekord',
  newPuzzle: 'Nowa gra',
  newPuzzleSpoken: 'Rozpocznij nową łamigłówkę',
  confirmTitle: 'Rozpocząć nową łamigłówkę?',
  confirmBody: 'Obecna łamigłówka i czas zostaną utracone.',
  keepPlaying: 'Graj dalej',
  confirmNew: 'Nowa gra',
  duration: (h, m, s) =>
    [
      h ? `${h} ${form(h, 'godzina', 'godziny', 'godzin')}` : '',
      m ? `${m} ${form(m, 'minuta', 'minuty', 'minut')}` : '',
      s ? `${s} ${form(s, 'sekunda', 'sekundy', 'sekund')}` : '',
    ]
      .filter(Boolean)
      .join(' '),
  zeroSeconds: '0 sekund',
  settingsTitle: 'Ustawienia',
  statistics: 'Statystyki',
  play: 'Gra',
  about: 'Informacje',
  solvedCount: (n) => `Rozwiązane: ${n}`,
  statsRow: (level, solved, bestSpoken) =>
    `${level}: rozwiązane ${solved}${bestSpoken ? `, najlepszy czas ${bestSpoken}` : ''}`,
  showMistakes: 'Pokazuj błędy',
  showMistakesOn: 'Błędne cyfry są oznaczane od razu.',
  showMistakesOff: 'Oznaczane są tylko powtarzające się cyfry.',
  privacy: 'Prywatność',
  support: 'Pomoc',
  resetStats: 'Zresetuj statystyki',
  resetTitle: 'Zresetować statystyki?',
  resetBody: 'Liczba rozwiązanych łamigłówek i rekordy zostaną usunięte. Obecna łamigłówka zostanie.',
  cancel: 'Anuluj',
  reset: 'Zresetuj',
  footer: 'Bez reklam i konta. Twoje gry zostają na tym urządzeniu.',
};

export default s;
