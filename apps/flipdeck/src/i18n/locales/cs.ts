import type { Strings } from '../types.ts';

/** Czech: one (1), few (2-4), many (0, 5+). */
const form = (n: number, one: string, few: string, many: string): string => (n === 1 ? one : n >= 2 && n <= 4 ? few : many);
const cards = (n: number): string => `${n} ${form(n, 'kartička', 'kartičky', 'kartiček')}`;
const days = (n: number): string => `${n} ${form(n, 'den', 'dny', 'dní')}`;

const s: Strings = {
  deckTitle: 'Balíček',
  studyTitle: 'Učení',
  newDeckTitle: 'Nový balíček',
  renameDeckTitle: 'Přejmenovat balíček',
  newCardTitle: 'Nová kartička',
  editCardTitle: 'Upravit kartičku',
  pasteTitle: 'Vložit kartičky',
  settingsTitle: 'Nastavení',

  newDeck: 'Nový balíček',
  openSettings: 'Nastavení',
  heroSpoken: (n) => `Na dnes: ${cards(n)}`,
  heroUnit: (n) => `${form(n, 'kartička', 'kartičky', 'kartiček')} na dnes`,
  streak: (n) => `${days(n)} v řadě`,
  study: 'Učit se',
  studyNow: 'Učit se teď',
  nothingDue: 'Na dnes hotovo',
  nextStudy: (count, d) => `Dál: ${cards(count)} ${d <= 1 ? 'zítra' : `za ${days(d)}`}`,
  noDecksTitle: 'Zatím žádné balíčky',
  noDecksHint: 'Vytvořte balíček a přidejte kartičky.',
  deckRowMeta: (n, fresh) => `${cards(n)}${fresh ? ` · ${fresh} ${form(fresh, 'nová', 'nové', 'nových')}` : ''}`,
  deckRowSpoken: (name, n, due) => `${name}, ${cards(n)}, k opakování: ${due}`,

  renameDeck: 'Přejmenovat balíček',
  shareDeck: 'Sdílet balíček',
  deleteDeck: 'Smazat balíček',
  deleteDeckTitle: (name) => `Smazat balíček „${name}“?`,
  deleteDeckBody: (n) => `Bude smazáno: ${cards(n)} a historie opakování. Nelze vrátit zpět.`,
  cancel: 'Zrušit',
  delete: 'Smazat',
  deckHeaderUnit: (_due, n) => `k opakování · ${cards(n)}`,
  deckHeaderSpoken: (due, n) => `K opakování: ${due}, celkem ${cards(n)}`,
  addCard: 'Přidat kartičku',
  paste: 'Vložit',
  noCardsTitle: 'Zatím žádné kartičky',
  noCardsHint: 'Přidejte kartičku nebo vložte seznam.',
  searchCards: 'Hledat kartičky',
  clearSearch: 'Smazat hledání',
  searchCount: (shown, total) => `${shown} z ${total}`,
  noMatchTitle: 'Nic nenalezeno',
  noMatchHint: 'Zkuste méně písmen.',
  chipNew: 'Nová',
  chipDue: 'Dnes',
  chipDays: (d) => `${d} d`,
  dueInSpoken: (d) => `opakování za ${days(d)}`,
  editCardHint: 'Upravit kartičku',

  undoLast: 'Vrátit poslední hodnocení',
  undoneSpoken: 'Hodnocení vráceno',
  answerSpoken: (back) => `Odpověď: ${back}`,
  sessionDone: 'Hotovo',
  sessionSummary: (reviews, remembered) => `${reviews} ${form(reviews, 'opakování', 'opakování', 'opakování')} · zapamatováno: ${remembered}`,
  addCardsToStart: 'Přidejte kartičky a začněte.',
  back: 'Zpět',
  undo: 'Vrátit',
  progressSpoken: 'Průběh učení',
  progressValue: (pos, total) => `Kartička ${pos} z ${total}`,
  frontCaption: 'Otázka',
  answerCaption: 'Odpověď',
  tapToShow: 'Klepnutím zobrazíte odpověď',
  showAnswer: 'Zobrazit odpověď',
  cardSpoken: (front) => `${front}. Klepnutím zobrazíte odpověď`,
  cardAnsweredSpoken: (front, back) => `${front}. Odpověď: ${back}`,
  again: 'Znovu',
  good: 'Dobře',
  easy: 'Snadno',
  againHint: 'Teď',
  intervalHint: (d) => `${d} d`,
  gradeSpoken: (g, d) => (d === null ? `${g}, opakování v této relaci` : `${g}, opakování za ${days(d)}`),

  front: 'Přední strana',
  back_: 'Zadní strana',
  frontPlaceholder: 'Otázka nebo pojem',
  backPlaceholder: 'Odpověď',
  added: (n) => `Přidáno: ${n}`,
  save: 'Uložit',
  deleteCard: 'Smazat kartičku',
  deleteCardTitle: 'Smazat tuto kartičku?',
  deleteCardBody: 'Smaže se i její historie opakování.',
  keep: 'Ponechat',
  fieldError: (code, max) => {
    switch (code) {
      case 'frontEmpty': return 'Vyplňte přední stranu.';
      case 'backEmpty': return 'Vyplňte zadní stranu.';
      case 'frontLong': return `Přední strana: nejvýše ${max} znaků.`;
      case 'backLong': return `Zadní strana: nejvýše ${max} znaků.`;
      case 'nameEmpty': return 'Zadejte název balíčku.';
      default: return `Název: nejvýše ${max} znaků.`;
    }
  },
  cardLimit: (max) => `Flipdeck pojme až ${max} kartiček.`,
  saveCardFailed: 'Kartičku se nepodařilo uložit.',

  deckName: 'Název balíčku',
  deckNamePlaceholder: 'Španělština, biologie, hlavní města…',
  create: 'Vytvořit',
  deckLimit: (max) => `Flipdeck pojme až ${max} balíčků.`,
  saveDeckFailed: 'Balíček se nepodařilo uložit.',

  pasteHeader: 'Jedna kartička na řádek: přední - zadní',
  pasteSpoken: 'Kartičky, jedna na řádek',
  pastePlaceholder: 'hola - ahoj\nadiós - nashle',
  pasteStatus: (ready, dup, skipped) =>
    [`Připraveno: ${ready}`, dup ? `už v balíčku: ${dup}` : '', skipped ? `vynechané řádky: ${skipped}` : ''].filter(Boolean).join(' · '),
  addN: (n) => (n > 0 ? `Přidat ${n}` : 'Přidat'),
  previewTitle: 'Náhled',
  previewMore: (n) => `+ další: ${n}`,

  studySection: 'Učení',
  newPerDay: 'Nových kartiček denně',
  less: (what) => `Méně: ${what}`,
  more: (what) => `Více: ${what}`,
  aboutSection: 'O aplikaci',
  privacy: 'Soukromí',
  support: 'Podpora',
  deleteAll: 'Smazat všechny balíčky',
  deleteAllTitle: 'Smazat všechny balíčky?',
  deleteAllBody: (decks, n) =>
    `Bude smazáno: ${decks} ${form(decks, 'balíček', 'balíčky', 'balíčků')}, ${cards(n)} a série učení. Nelze vrátit zpět.`,
  deleteAllConfirm: 'Smazat vše',
  footer: (version) => `Flipdeck ${version} · Bez reklam a účtu. Balíčky zůstávají v tomto zařízení.`,
};

export default s;
