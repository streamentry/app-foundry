import type { Strings } from '../types.ts';

/** Ukrainian: one (1, 21, 101), few (2-4, 22-24), many (0, 5-20, 25-30, 11-14). */
const form = (n: number, one: string, few: string, many: string): string => {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
};
const cards = (n: number): string => `${n} ${form(n, 'картка', 'картки', 'карток')}`;
const days = (n: number): string => `${n} ${form(n, 'день', 'дні', 'днів')}`;

const s: Strings = {
  deckTitle: 'Колода',
  studyTitle: 'Навчання',
  newDeckTitle: 'Нова колода',
  renameDeckTitle: 'Перейменувати колоду',
  newCardTitle: 'Нова картка',
  editCardTitle: 'Редагувати картку',
  pasteTitle: 'Вставити картки',
  settingsTitle: 'Налаштування',

  newDeck: 'Нова колода',
  openSettings: 'Налаштування',
  heroSpoken: (n) => `${cards(n)} на сьогодні`,
  heroUnit: (n) => `${form(n, 'картка', 'картки', 'карток')} на сьогодні`,
  streak: (n) => `${days(n)} поспіль`,
  study: 'Вчити',
  studyNow: 'Вчити зараз',
  nothingDue: 'На сьогодні все',
  nextStudy: (count, d) => `Далі: ${cards(count)} ${d <= 1 ? 'завтра' : `через ${days(d)}`}`,
  noDecksTitle: 'Колод поки немає',
  noDecksHint: 'Створіть колоду й додайте картки, щоб почати.',
  deckRowMeta: (n, fresh) => `${cards(n)}${fresh ? ` · ${fresh} ${form(fresh, 'нова', 'нові', 'нових')}` : ''}`,
  deckRowSpoken: (name, n, due) => `${name}, ${cards(n)}, до повторення: ${due}`,

  renameDeck: 'Перейменувати колоду',
  shareDeck: 'Поділитися колодою',
  deleteDeck: 'Видалити колоду',
  deleteDeckTitle: (name) => `Видалити колоду «${name}»?`,
  deleteDeckBody: (n) => `Буде видалено: ${cards(n)} та історію повторень. Скасувати не можна.`,
  cancel: 'Скасувати',
  delete: 'Видалити',
  deckHeaderUnit: (_due, n) => `до повторення · ${cards(n)}`,
  deckHeaderSpoken: (due, n) => `До повторення: ${due}, усього ${cards(n)}`,
  addCard: 'Додати',
  paste: 'Вставити',
  noCardsTitle: 'Карток поки немає',
  noCardsHint: 'Додайте картку або вставте список.',
  searchCards: 'Пошук карток',
  clearSearch: 'Очистити пошук',
  searchCount: (shown, total) => `${shown} з ${total}`,
  noMatchTitle: 'Нічого не знайдено',
  noMatchHint: 'Спробуйте менше літер.',
  chipNew: 'Нова',
  chipDue: 'Час',
  chipDays: (d) => `${d} дн`,
  dueInSpoken: (d) => `повторення через ${days(d)}`,
  editCardHint: 'Редагувати картку',

  undoLast: 'Скасувати останню оцінку',
  undoneSpoken: 'Оцінку скасовано',
  answerSpoken: (back) => `Відповідь: ${back}`,
  sessionDone: 'Заняття завершено',
  sessionSummary: (reviews, remembered) => `${reviews} ${form(reviews, 'повторення', 'повторення', 'повторень')} · запам’ятано: ${remembered}`,
  addCardsToStart: 'Додайте картки, щоб почати.',
  back: 'Назад',
  undo: 'Скасувати',
  progressSpoken: 'Прогрес заняття',
  progressValue: (pos, total) => `Картка ${pos} з ${total}`,
  frontCaption: 'Питання',
  answerCaption: 'Відповідь',
  tapToShow: 'Торкніться, щоб побачити відповідь',
  showAnswer: 'Показати відповідь',
  cardSpoken: (front) => `${front}. Торкніться, щоб побачити відповідь`,
  cardAnsweredSpoken: (front, back) => `${front}. Відповідь: ${back}`,
  again: 'Знову',
  good: 'Добре',
  easy: 'Легко',
  againHint: 'Зараз',
  intervalHint: (d) => `${d} дн`,
  gradeSpoken: (g, d) => (d === null ? `${g}, повтор у цьому занятті` : `${g}, повтор через ${days(d)}`),

  front: 'Лицьова сторона',
  back_: 'Зворотна сторона',
  frontPlaceholder: 'Питання або термін',
  backPlaceholder: 'Відповідь',
  added: (n) => `Додано: ${n}`,
  save: 'Зберегти',
  deleteCard: 'Видалити картку',
  deleteCardTitle: 'Видалити цю картку?',
  deleteCardBody: 'Історію її повторень також буде видалено.',
  keep: 'Залишити',
  fieldError: (code, max) => {
    switch (code) {
      case 'frontEmpty': return 'Заповніть лицьову сторону.';
      case 'backEmpty': return 'Заповніть зворотну сторону.';
      case 'frontLong': return `Лицьова сторона: не більше ${max} символів.`;
      case 'backLong': return `Зворотна сторона: не більше ${max} символів.`;
      case 'nameEmpty': return 'Введіть назву колоди.';
      default: return `Назва: не більше ${max} символів.`;
    }
  },
  cardLimit: (max) => `У Flipdeck вміщується до ${max} карток.`,
  saveCardFailed: 'Не вдалося зберегти картку.',

  deckName: 'Назва колоди',
  deckNamePlaceholder: 'Іспанська, біологія, столиці…',
  create: 'Створити',
  deckLimit: (max) => `У Flipdeck вміщується до ${max} колод.`,
  saveDeckFailed: 'Не вдалося зберегти колоду.',

  pasteHeader: 'Одна картка в рядку: питання - відповідь',
  pasteSpoken: 'Картки, по одній у рядку',
  pastePlaceholder: 'hola - привіт\nadiós - бувай',
  pasteStatus: (ready, dup, skipped) =>
    [`Готово: ${ready}`, dup ? `уже в колоді: ${dup}` : '', skipped ? `пропущено рядків: ${skipped}` : ''].filter(Boolean).join(' · '),
  addN: (n) => (n > 0 ? `Додати ${n}` : 'Додати'),
  previewTitle: 'Попередній перегляд',
  previewMore: (n) => `+ ще ${n}`,

  studySection: 'Навчання',
  newPerDay: 'Нових карток на день',
  less: (what) => `Менше: ${what}`,
  more: (what) => `Більше: ${what}`,
  aboutSection: 'Про застосунок',
  privacy: 'Конфіденційність',
  support: 'Підтримка',
  deleteAll: 'Видалити всі колоди',
  deleteAllTitle: 'Видалити всі колоди?',
  deleteAllBody: (decks, n) =>
    `Буде видалено: ${decks} ${form(decks, 'колода', 'колоди', 'колод')}, ${cards(n)} і серію занять. Скасувати не можна.`,
  deleteAllConfirm: 'Видалити все',
  footer: (version) => `Flipdeck ${version} · Без реклами й облікового запису. Колоди зберігаються на пристрої.`,
};

export default s;
