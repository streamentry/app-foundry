import type { CellState, Strings } from '../types.ts';

/** Russian: one (1, 21, 101), few (2-4, 22-24), many (0, 5-20, 25-30, 11-14). */
const form = (n: number, one: string, few: string, many: string): string => {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
};
const mistakes = (n: number): string => `${n} ${form(n, 'ошибка', 'ошибки', 'ошибок')}`;

const cellStates: Readonly<Record<Exclude<CellState, 'notes'>, string>> = {
  given: 'задана',
  incorrect: 'ошибка',
  entered: 'введена',
  empty: 'пусто',
};

const s: Strings = {
  level: { easy: 'Легко', medium: 'Средне', hard: 'Сложно', expert: 'Эксперт' },
  daily: 'Ежедневная',
  timeLabel: (spoken) => `Время: ${spoken}`,
  mistakesCount: mistakes,
  mistakesSpoken: (n) => (n === 0 ? 'Без ошибок' : mistakes(n)),
  openNewPuzzle: 'Начать новую головоломку',
  closeNewPuzzle: 'Закрыть выбор новой головоломки',
  openSettings: 'Настройки и статистика',
  dailyButton: 'Задача дня',
  dailySpoken: 'Играть в головоломку дня',
  newLevelSpoken: (level) => `Новая головоломка: ${level.toLowerCase()}`,
  undo: 'Отменить',
  undoSpoken: 'Отменить последний ход',
  erase: 'Стереть',
  eraseSpoken: 'Стереть цифру в выбранной клетке',
  notes: 'Заметки',
  notesOn: 'Заметки включены',
  notesOff: 'Заметки выключены',
  pause: 'Пауза',
  pauseSpoken: 'Поставить таймер на паузу',
  padKey: (digit, notesMode, left) =>
    `${notesMode ? 'Заметка' : 'Ввести'} ${digit}, ${left <= 0 ? 'все поставлены' : `осталось ${left}`}`,
  paused: 'Пауза',
  resume: 'Продолжить',
  resumeSpoken: 'Продолжить головоломку',
  grid: 'Сетка судоку',
  cell: (row, column, value, state, notes) => {
    const what = state === 'notes' ? `заметки ${notes.join(' ')}` : cellStates[state];
    return `Строка ${row}, столбец ${column}, ${value ? `${value}, ` : ''}${what}`;
  },
  tapHint: 'Выберите клетку, затем цифру.',
  fullButWrong: 'Сетка заполнена, но где-то есть повтор. Проверьте строки, столбцы и блоки.',
  solvedIn: (time) => `Решено за ${time}`,
  bestFor: (level, time) => `рекорд (${level.toLowerCase()}): ${time}`,
  newBest: 'Новый рекорд',
  newPuzzle: 'Новая игра',
  newPuzzleSpoken: 'Начать новую головоломку',
  confirmTitle: 'Начать новую головоломку?',
  confirmBody: 'Текущая головоломка и время будут потеряны.',
  keepPlaying: 'Продолжить игру',
  confirmNew: 'Новая игра',
  duration: (h, m, s) =>
    [
      h ? `${h} ${form(h, 'час', 'часа', 'часов')}` : '',
      m ? `${m} ${form(m, 'минута', 'минуты', 'минут')}` : '',
      s ? `${s} ${form(s, 'секунда', 'секунды', 'секунд')}` : '',
    ]
      .filter(Boolean)
      .join(' '),
  zeroSeconds: '0 секунд',
  settingsTitle: 'Настройки',
  statistics: 'Статистика',
  play: 'Игра',
  about: 'О приложении',
  solvedCount: (n) => `Решено: ${n}`,
  statsRow: (level, solved, bestSpoken) =>
    `${level}: решено ${solved}${bestSpoken ? `, лучшее время ${bestSpoken}` : ''}`,
  showMistakes: 'Показывать ошибки',
  showMistakesOn: 'Неверные цифры отмечаются сразу.',
  showMistakesOff: 'Отмечаются только повторяющиеся цифры.',
  privacy: 'Конфиденциальность',
  support: 'Поддержка',
  resetStats: 'Сбросить статистику',
  resetTitle: 'Сбросить статистику?',
  resetBody: 'Количество решённых головоломок и рекорды будут удалены. Текущая головоломка сохранится.',
  cancel: 'Отмена',
  reset: 'Сбросить',
  footer: 'Без рекламы и аккаунта. Ваши игры хранятся на этом устройстве.',
};

export default s;
