import type { CellState, Strings } from '../types.ts';

/** Hungarian keeps the singular noun after a number. */
const count = (n: number, noun: string): string => `${n} ${noun}`;

const stateWord: Record<CellState, string> = {
  given: 'adott',
  incorrect: 'hibás',
  entered: 'beírt',
  notes: 'jegyzetek',
  empty: 'üres',
};

const s: Strings = {
  level: { easy: 'Könnyű', medium: 'Közepes', hard: 'Nehéz', expert: 'Szakértő' },
  daily: 'Napi',
  timeLabel: (spoken) => `Idő: ${spoken}`,
  mistakesCount: (n) => count(n, 'hiba'),
  mistakesSpoken: (n) => (n === 0 ? 'Nincs hiba' : count(n, 'hiba')),
  openNewPuzzle: 'Új feladvány indítása',
  closeNewPuzzle: 'Új feladvány beállításainak bezárása',
  openSettings: 'Beállítások és statisztika',
  dailyButton: 'Napi',
  dailySpoken: 'A mai napi feladvány játszása',
  newLevelSpoken: (level) => `Új ${level.toLowerCase()} feladvány`,
  undo: 'Visszavonás',
  undoSpoken: 'Utolsó lépés visszavonása',
  erase: 'Törlés',
  eraseSpoken: 'Kijelölt mező törlése',
  notes: 'Jegyzet',
  notesOn: 'Jegyzetelés bekapcsolva',
  notesOff: 'Jegyzetelés kikapcsolva',
  pause: 'Szünet',
  pauseSpoken: 'Az időmérő szüneteltetése',
  padKey: (digit, notesMode, left) =>
    `${digit} ${notesMode ? 'jegyzetelése' : 'beírása'}, ${left <= 0 ? 'mind elhelyezve' : `még ${left} van hátra`}`,
  paused: 'Szünet',
  resume: 'Folytatás',
  resumeSpoken: 'A feladvány folytatása',
  grid: 'Sudoku rács',
  cell: (row, column, value, state, notes) => {
    const what = state === 'notes' ? `jegyzetek ${notes.join(' ')}` : stateWord[state];
    return `${row}. sor, ${column}. oszlop, ${value ? `${value}, ` : ''}${what}`;
  },
  tapHint: 'Koppints egy mezőre, majd egy számra.',
  fullButWrong: 'A rács megtelt, de valami ismétlődik. Ellenőrizd a sorokat, oszlopokat és blokkokat.',
  solvedIn: (time) => `Megoldva ${time} alatt`,
  bestFor: (level, time) => `legjobb ${level.toLowerCase()}: ${time}`,
  newBest: 'Új rekord',
  newPuzzle: 'Új feladvány',
  newPuzzleSpoken: 'Új feladvány indítása',
  confirmTitle: 'Új feladványt kezdesz?',
  confirmBody: 'A jelenlegi feladvány és az időd elvész.',
  keepPlaying: 'Játék folytatása',
  confirmNew: 'Új feladvány',
  duration: (h, m, sec) =>
    [h ? count(h, 'óra') : '', m ? count(m, 'perc') : '', sec ? count(sec, 'másodperc') : ''].filter(Boolean).join(' '),
  zeroSeconds: '0 másodperc',
  settingsTitle: 'Beállítások',
  statistics: 'Statisztika',
  play: 'Játék',
  about: 'Névjegy',
  solvedCount: (n) => `${n} megoldva`,
  statsRow: (level, solved, bestSpoken) => `${level}: ${solved} megoldva${bestSpoken ? `, legjobb idő ${bestSpoken}` : ''}`,
  showMistakes: 'Hibák mutatása',
  showMistakesOn: 'A hibás számokat a beírásukkor jelöli.',
  showMistakesOff: 'Csak az ismétlődő számokat jelöli.',
  privacy: 'Adatvédelem',
  support: 'Támogatás',
  resetStats: 'Statisztika nullázása',
  resetTitle: 'Nullázod a statisztikát?',
  resetBody: 'A megoldott feladványok száma és a legjobb idők törlődnek. A jelenlegi feladvány megmarad.',
  cancel: 'Mégse',
  reset: 'Nullázás',
  footer: 'Reklámok és fiók nélkül. A játékaid ezen az eszközön maradnak.',
};

export default s;
