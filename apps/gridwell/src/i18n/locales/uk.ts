import type { CellState, Strings } from '../types.ts';

/** Ukrainian: one (1, 21, 101), few (2-4, 22-24), many (0, 5-20, 11-14, 25-30). */
const form = (n: number, one: string, few: string, many: string): string => {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
};
const mistakes = (n: number): string => `${n} ${form(n, 'помилка', 'помилки', 'помилок')}`;

const cellStates: Readonly<Record<Exclude<CellState, 'notes'>, string>> = {
  given: 'задана',
  incorrect: 'помилка',
  entered: 'введена',
  empty: 'порожня',
};

const s: Strings = {
  level: { easy: 'Легко', medium: 'Середньо', hard: 'Складно', expert: 'Експерт' },
  daily: 'Щоденна',
  timeLabel: (spoken) => `Час: ${spoken}`,
  mistakesCount: mistakes,
  mistakesSpoken: (n) => (n === 0 ? 'Без помилок' : mistakes(n)),
  openNewPuzzle: 'Почати нову головоломку',
  closeNewPuzzle: 'Закрити вибір нової головоломки',
  openSettings: 'Налаштування та статистика',
  dailyButton: 'Задача дня',
  dailySpoken: 'Грати в головоломку дня',
  newLevelSpoken: (level) => `Нова головоломка: ${level.toLowerCase()}`,
  undo: 'Скасувати',
  undoSpoken: 'Скасувати останній хід',
  erase: 'Стерти',
  eraseSpoken: 'Стерти цифру у вибраній клітинці',
  notes: 'Нотатки',
  notesOn: 'Нотатки увімкнено',
  notesOff: 'Нотатки вимкнено',
  pause: 'Пауза',
  pauseSpoken: 'Призупинити таймер',
  padKey: (digit, notesMode, left) =>
    `${notesMode ? 'Нотатка' : 'Ввести'} ${digit}, ${left <= 0 ? 'усі розставлено' : `залишилось ${left}`}`,
  paused: 'Пауза',
  resume: 'Продовжити',
  resumeSpoken: 'Продовжити головоломку',
  grid: 'Сітка судоку',
  cell: (row, column, value, state, notes) => {
    const what = state === 'notes' ? `нотатки ${notes.join(' ')}` : cellStates[state];
    return `Рядок ${row}, стовпець ${column}, ${value ? `${value}, ` : ''}${what}`;
  },
  tapHint: 'Виберіть клітинку, потім цифру.',
  fullButWrong: 'Сітку заповнено, але десь є повтор. Перевірте рядки, стовпці та блоки.',
  solvedIn: (time) => `Розв’язано за ${time}`,
  bestFor: (level, time) => `рекорд (${level.toLowerCase()}): ${time}`,
  newBest: 'Новий рекорд',
  newPuzzle: 'Нова гра',
  newPuzzleSpoken: 'Почати нову головоломку',
  confirmTitle: 'Почати нову головоломку?',
  confirmBody: 'Поточну головоломку та час буде втрачено.',
  keepPlaying: 'Грати далі',
  confirmNew: 'Нова гра',
  duration: (h, m, s) =>
    [
      h ? `${h} ${form(h, 'година', 'години', 'годин')}` : '',
      m ? `${m} ${form(m, 'хвилина', 'хвилини', 'хвилин')}` : '',
      s ? `${s} ${form(s, 'секунда', 'секунди', 'секунд')}` : '',
    ]
      .filter(Boolean)
      .join(' '),
  zeroSeconds: '0 секунд',
  settingsTitle: 'Налаштування',
  statistics: 'Статистика',
  play: 'Гра',
  about: 'Про застосунок',
  solvedCount: (n) => `Розв’язано: ${n}`,
  statsRow: (level, solved, bestSpoken) =>
    `${level}: розв’язано ${solved}${bestSpoken ? `, найкращий час ${bestSpoken}` : ''}`,
  showMistakes: 'Показувати помилки',
  showMistakesOn: 'Неправильні цифри позначаються одразу.',
  showMistakesOff: 'Позначаються лише цифри, що повторюються.',
  privacy: 'Конфіденційність',
  support: 'Підтримка',
  resetStats: 'Скинути статистику',
  resetTitle: 'Скинути статистику?',
  resetBody: 'Кількість розв’язаних головоломок і рекорди буде видалено. Поточна головоломка залишиться.',
  cancel: 'Скасувати',
  reset: 'Скинути',
  footer: 'Без реклами та облікового запису. Ваші ігри зберігаються на цьому пристрої.',
};

export default s;
