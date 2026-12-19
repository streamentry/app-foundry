import type { Strings } from '../types.ts';

/** Russian: one (1, 21, 101), few (2-4, 22-24), many (0, 5-20, 25-30, 11-14). */
const form = (n: number, one: string, few: string, many: string): string => {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
};
const cards = (n: number): string => `${n} ${form(n, 'карточка', 'карточки', 'карточек')}`;
const days = (n: number): string => `${n} ${form(n, 'день', 'дня', 'дней')}`;

const s: Strings = {
  deckTitle: 'Колода',
  studyTitle: 'Учёба',
  newDeckTitle: 'Новая колода',
  renameDeckTitle: 'Переименовать колоду',
  newCardTitle: 'Новая карточка',
  editCardTitle: 'Изменить карточку',
  pasteTitle: 'Вставить карточки',
  settingsTitle: 'Настройки',

  newDeck: 'Новая колода',
  openSettings: 'Настройки',
  heroSpoken: (n) => `${cards(n)} на сегодня`,
  heroUnit: (n) => `${form(n, 'карточка', 'карточки', 'карточек')} на сегодня`,
  streak: (n) => `${days(n)} подряд`,
  study: 'Учить',
  studyNow: 'Учить сейчас',
  nothingDue: 'На сегодня всё',
  nextStudy: (count, d) => `Дальше: ${cards(count)} ${d <= 1 ? 'завтра' : `через ${days(d)}`}`,
  noDecksTitle: 'Колод пока нет',
  noDecksHint: 'Создайте колоду и добавьте карточки, чтобы начать.',
  deckRowMeta: (n, fresh) => `${cards(n)}${fresh ? ` · ${fresh} ${form(fresh, 'новая', 'новые', 'новых')}` : ''}`,
  deckRowSpoken: (name, n, due) => `${name}, ${cards(n)}, к повторению: ${due}`,

  renameDeck: 'Переименовать колоду',
  shareDeck: 'Поделиться колодой',
  deleteDeck: 'Удалить колоду',
  deleteDeckTitle: (name) => `Удалить колоду «${name}»?`,
  deleteDeckBody: (n) => `Будет удалено: ${cards(n)} и история повторений. Отменить нельзя.`,
  cancel: 'Отмена',
  delete: 'Удалить',
  deckHeaderUnit: (_due, n) => `к повторению · ${cards(n)}`,
  deckHeaderSpoken: (due, n) => `К повторению: ${due}, всего ${cards(n)}`,
  addCard: 'Добавить',
  paste: 'Вставить',
  noCardsTitle: 'Карточек пока нет',
  noCardsHint: 'Добавьте карточку или вставьте список.',
  searchCards: 'Поиск карточек',
  clearSearch: 'Очистить поиск',
  searchCount: (shown, total) => `${shown} из ${total}`,
  noMatchTitle: 'Ничего не найдено',
  noMatchHint: 'Попробуйте меньше букв.',
  chipNew: 'Новая',
  chipDue: 'Пора',
  chipDays: (d) => `${d} д`,
  dueInSpoken: (d) => `повторение через ${days(d)}`,
  editCardHint: 'Изменить карточку',

  undoLast: 'Отменить последнюю оценку',
  undoneSpoken: 'Оценка отменена',
  answerSpoken: (back) => `Ответ: ${back}`,
  sessionDone: 'Занятие завершено',
  sessionSummary: (reviews, remembered) => `${reviews} ${form(reviews, 'повторение', 'повторения', 'повторений')} · запомнено: ${remembered}`,
  addCardsToStart: 'Добавьте карточки, чтобы начать.',
  back: 'Назад',
  undo: 'Отменить',
  progressSpoken: 'Прогресс занятия',
  progressValue: (pos, total) => `Карточка ${pos} из ${total}`,
  frontCaption: 'Вопрос',
  answerCaption: 'Ответ',
  tapToShow: 'Нажмите, чтобы увидеть ответ',
  showAnswer: 'Показать ответ',
  cardSpoken: (front) => `${front}. Нажмите, чтобы увидеть ответ`,
  cardAnsweredSpoken: (front, back) => `${front}. Ответ: ${back}`,
  again: 'Снова',
  good: 'Хорошо',
  easy: 'Легко',
  againHint: 'Сейчас',
  intervalHint: (d) => `${d} д`,
  gradeSpoken: (g, d) => (d === null ? `${g}, повтор в этом занятии` : `${g}, повтор через ${days(d)}`),

  front: 'Лицевая сторона',
  back_: 'Оборотная сторона',
  frontPlaceholder: 'Вопрос или термин',
  backPlaceholder: 'Ответ',
  added: (n) => `Добавлено: ${n}`,
  save: 'Сохранить',
  deleteCard: 'Удалить карточку',
  deleteCardTitle: 'Удалить эту карточку?',
  deleteCardBody: 'История её повторений тоже будет удалена.',
  keep: 'Оставить',
  fieldError: (code, max) => {
    switch (code) {
      case 'frontEmpty': return 'Заполните лицевую сторону.';
      case 'backEmpty': return 'Заполните оборотную сторону.';
      case 'frontLong': return `Лицевая сторона: не более ${max} символов.`;
      case 'backLong': return `Оборотная сторона: не более ${max} символов.`;
      case 'nameEmpty': return 'Введите название колоды.';
      default: return `Название: не более ${max} символов.`;
    }
  },
  cardLimit: (max) => `В Flipdeck помещается до ${max} карточек.`,
  saveCardFailed: 'Не удалось сохранить карточку.',

  deckName: 'Название колоды',
  deckNamePlaceholder: 'Испанский, биология, столицы…',
  create: 'Создать',
  deckLimit: (max) => `В Flipdeck помещается до ${max} колод.`,
  saveDeckFailed: 'Не удалось сохранить колоду.',

  pasteHeader: 'Одна карточка в строке: вопрос - ответ',
  pasteSpoken: 'Карточки, по одной в строке',
  pastePlaceholder: 'hola - привет\nadiós - пока',
  pasteStatus: (ready, dup, skipped) =>
    [`Готово: ${ready}`, dup ? `уже в колоде: ${dup}` : '', skipped ? `пропущено строк: ${skipped}` : ''].filter(Boolean).join(' · '),
  addN: (n) => (n > 0 ? `Добавить ${n}` : 'Добавить'),
  previewTitle: 'Предпросмотр',
  previewMore: (n) => `+ ещё ${n}`,

  studySection: 'Обучение',
  newPerDay: 'Новых карточек в день',
  less: (what) => `Меньше: ${what}`,
  more: (what) => `Больше: ${what}`,
  aboutSection: 'О приложении',
  privacy: 'Конфиденциальность',
  support: 'Поддержка',
  deleteAll: 'Удалить все колоды',
  deleteAllTitle: 'Удалить все колоды?',
  deleteAllBody: (decks, n) =>
    `Будет удалено: ${decks} ${form(decks, 'колода', 'колоды', 'колод')}, ${cards(n)} и серия занятий. Отменить нельзя.`,
  deleteAllConfirm: 'Удалить всё',
  footer: (version) => `Flipdeck ${version} · Без рекламы и аккаунта. Колоды хранятся на устройстве.`,
};

export default s;
