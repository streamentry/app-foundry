import type { Strings } from '../types.ts';

/** Slovak: one (1), few (2-4), many (0, 5+). */
const form = (n: number, one: string, few: string, many: string): string => (n === 1 ? one : n >= 2 && n <= 4 ? few : many);
const cards = (n: number): string => `${n} ${form(n, 'kartička', 'kartičky', 'kartičiek')}`;
const days = (n: number): string => `${n} ${form(n, 'deň', 'dni', 'dní')}`;

const s: Strings = {
  deckTitle: 'Balíček',
  studyTitle: 'Učenie',
  newDeckTitle: 'Nový balíček',
  renameDeckTitle: 'Premenovať balíček',
  newCardTitle: 'Nová kartička',
  editCardTitle: 'Upraviť kartičku',
  pasteTitle: 'Vložiť kartičky',
  settingsTitle: 'Nastavenia',

  newDeck: 'Nový balíček',
  openSettings: 'Nastavenia',
  heroSpoken: (n) => `Na dnes: ${cards(n)}`,
  heroUnit: (n) => `${form(n, 'kartička', 'kartičky', 'kartičiek')} na dnes`,
  streak: (n) => `${days(n)} po sebe`,
  study: 'Učiť sa',
  studyNow: 'Učiť sa teraz',
  nothingDue: 'Na dnes hotovo',
  nextStudy: (count, d) => `Ďalej: ${cards(count)} ${d <= 1 ? 'zajtra' : `o ${days(d)}`}`,
  noDecksTitle: 'Zatiaľ žiadne balíčky',
  noDecksHint: 'Vytvorte balíček a pridajte kartičky.',
  deckRowMeta: (n, fresh) => `${cards(n)}${fresh ? ` · ${fresh} ${form(fresh, 'nová', 'nové', 'nových')}` : ''}`,
  deckRowSpoken: (name, n, due) => `${name}, ${cards(n)}, na opakovanie: ${due}`,

  renameDeck: 'Premenovať balíček',
  shareDeck: 'Zdieľať balíček',
  deleteDeck: 'Odstrániť balíček',
  deleteDeckTitle: (name) => `Odstrániť balíček „${name}“?`,
  deleteDeckBody: (n) => `Odstráni sa: ${cards(n)} a história opakovaní. Nedá sa vrátiť späť.`,
  cancel: 'Zrušiť',
  delete: 'Odstrániť',
  deckHeaderUnit: (_due, n) => `na opakovanie · ${cards(n)}`,
  deckHeaderSpoken: (due, n) => `Na opakovanie: ${due}, spolu ${cards(n)}`,
  addCard: 'Pridať kartičku',
  paste: 'Vložiť',
  noCardsTitle: 'Zatiaľ žiadne kartičky',
  noCardsHint: 'Pridajte kartičku alebo vložte zoznam.',
  searchCards: 'Hľadať kartičky',
  clearSearch: 'Vymazať hľadanie',
  searchCount: (shown, total) => `${shown} z ${total}`,
  noMatchTitle: 'Nič sa nenašlo',
  noMatchHint: 'Skúste menej písmen.',
  chipNew: 'Nová',
  chipDue: 'Dnes',
  chipDays: (d) => `${d} d`,
  dueInSpoken: (d) => `opakovanie o ${days(d)}`,
  editCardHint: 'Upraviť kartičku',

  undoLast: 'Vrátiť posledné hodnotenie',
  undoneSpoken: 'Hodnotenie vrátené',
  answerSpoken: (back) => `Odpoveď: ${back}`,
  sessionDone: 'Hotovo',
  sessionSummary: (reviews, remembered) => `${reviews} ${form(reviews, 'opakovanie', 'opakovania', 'opakovaní')} · zapamätané: ${remembered}`,
  addCardsToStart: 'Pridajte kartičky a začnite.',
  back: 'Späť',
  undo: 'Vrátiť',
  progressSpoken: 'Priebeh učenia',
  progressValue: (pos, total) => `Kartička ${pos} z ${total}`,
  frontCaption: 'Otázka',
  answerCaption: 'Odpoveď',
  tapToShow: 'Klepnutím zobrazíte odpoveď',
  showAnswer: 'Zobraziť odpoveď',
  cardSpoken: (front) => `${front}. Klepnutím zobrazíte odpoveď`,
  cardAnsweredSpoken: (front, back) => `${front}. Odpoveď: ${back}`,
  again: 'Znova',
  good: 'Dobre',
  easy: 'Ľahko',
  againHint: 'Teraz',
  intervalHint: (d) => `${d} d`,
  gradeSpoken: (g, d) => (d === null ? `${g}, opakovanie v tejto relácii` : `${g}, opakovanie o ${days(d)}`),

  front: 'Predná strana',
  back_: 'Zadná strana',
  frontPlaceholder: 'Otázka alebo pojem',
  backPlaceholder: 'Odpoveď',
  added: (n) => `Pridané: ${n}`,
  save: 'Uložiť',
  deleteCard: 'Odstrániť kartičku',
  deleteCardTitle: 'Odstrániť túto kartičku?',
  deleteCardBody: 'Odstráni sa aj jej história opakovaní.',
  keep: 'Ponechať',
  fieldError: (code, max) => {
    switch (code) {
      case 'frontEmpty': return 'Vyplňte prednú stranu.';
      case 'backEmpty': return 'Vyplňte zadnú stranu.';
      case 'frontLong': return `Predná strana: najviac ${max} znakov.`;
      case 'backLong': return `Zadná strana: najviac ${max} znakov.`;
      case 'nameEmpty': return 'Zadajte názov balíčka.';
      default: return `Názov: najviac ${max} znakov.`;
    }
  },
  cardLimit: (max) => `Flipdeck pojme až ${max} kartičiek.`,
  saveCardFailed: 'Kartičku sa nepodarilo uložiť.',

  deckName: 'Názov balíčka',
  deckNamePlaceholder: 'Španielčina, biológia, hlavné mestá…',
  create: 'Vytvoriť',
  deckLimit: (max) => `Flipdeck pojme až ${max} balíčkov.`,
  saveDeckFailed: 'Balíček sa nepodarilo uložiť.',

  pasteHeader: 'Jedna kartička na riadok: predná - zadná',
  pasteSpoken: 'Kartičky, jedna na riadok',
  pastePlaceholder: 'hola - ahoj\nadiós - maj sa',
  pasteStatus: (ready, dup, skipped) =>
    [`Pripravené: ${ready}`, dup ? `už v balíčku: ${dup}` : '', skipped ? `vynechané riadky: ${skipped}` : ''].filter(Boolean).join(' · '),
  addN: (n) => (n > 0 ? `Pridať ${n}` : 'Pridať'),
  previewTitle: 'Náhľad',
  previewMore: (n) => `+ ďalšie: ${n}`,

  studySection: 'Učenie',
  newPerDay: 'Nových kartičiek denne',
  less: (what) => `Menej: ${what}`,
  more: (what) => `Viac: ${what}`,
  aboutSection: 'O aplikácii',
  privacy: 'Súkromie',
  support: 'Podpora',
  deleteAll: 'Odstrániť všetky balíčky',
  deleteAllTitle: 'Odstrániť všetky balíčky?',
  deleteAllBody: (decks, n) =>
    `Odstráni sa: ${decks} ${form(decks, 'balíček', 'balíčky', 'balíčkov')}, ${cards(n)} a séria učenia. Nedá sa vrátiť späť.`,
  deleteAllConfirm: 'Odstrániť všetko',
  footer: (version) => `Flipdeck ${version} · Bez reklám a účtu. Balíčky zostávajú v tomto zariadení.`,
};

export default s;
