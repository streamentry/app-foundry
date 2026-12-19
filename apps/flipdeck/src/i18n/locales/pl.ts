import type { Strings } from '../types.ts';

/** Polish: one (1), few (2-4, 22-24, not 12-14), many (0, 5-21, 25-31 ...). */
const form = (n: number, one: string, few: string, many: string): string => {
  if (n === 1) return one;
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
};
const cards = (n: number): string => `${n} ${form(n, 'fiszka', 'fiszki', 'fiszek')}`;
const days = (n: number): string => `${n} ${form(n, 'dzień', 'dni', 'dni')}`;

const s: Strings = {
  deckTitle: 'Talia',
  studyTitle: 'Nauka',
  newDeckTitle: 'Nowa talia',
  renameDeckTitle: 'Zmień nazwę talii',
  newCardTitle: 'Nowa fiszka',
  editCardTitle: 'Edytuj fiszkę',
  pasteTitle: 'Wklej fiszki',
  settingsTitle: 'Ustawienia',

  newDeck: 'Nowa talia',
  openSettings: 'Ustawienia',
  heroSpoken: (n) => `Na dziś: ${cards(n)}`,
  heroUnit: (n) => `${form(n, 'fiszka', 'fiszki', 'fiszek')} na dziś`,
  streak: (n) => `${days(n)} z rzędu`,
  study: 'Ucz się',
  studyNow: 'Ucz się teraz',
  nothingDue: 'Na dziś koniec',
  nextStudy: (count, d) => `Dalej: ${cards(count)} ${d <= 1 ? 'jutro' : `za ${days(d)}`}`,
  noDecksTitle: 'Brak talii',
  noDecksHint: 'Utwórz talię i dodaj fiszki, aby zacząć.',
  deckRowMeta: (n, fresh) => `${cards(n)}${fresh ? ` · ${fresh} ${form(fresh, 'nowa', 'nowe', 'nowych')}` : ''}`,
  deckRowSpoken: (name, n, due) => `${name}, ${cards(n)}, do powtórki: ${due}`,

  renameDeck: 'Zmień nazwę talii',
  shareDeck: 'Udostępnij talię',
  deleteDeck: 'Usuń talię',
  deleteDeckTitle: (name) => `Usunąć talię „${name}”?`,
  deleteDeckBody: (n) => `Zostanie usunięte: ${cards(n)} i historia powtórek. Tego nie można cofnąć.`,
  cancel: 'Anuluj',
  delete: 'Usuń',
  deckHeaderUnit: (_due, n) => `do powtórki · ${cards(n)}`,
  deckHeaderSpoken: (due, n) => `Do powtórki: ${due}, razem ${cards(n)}`,
  addCard: 'Dodaj fiszkę',
  paste: 'Wklej',
  noCardsTitle: 'Brak fiszek',
  noCardsHint: 'Dodaj fiszkę lub wklej listę.',
  searchCards: 'Szukaj fiszek',
  clearSearch: 'Wyczyść wyszukiwanie',
  searchCount: (shown, total) => `${shown} z ${total}`,
  noMatchTitle: 'Brak wyników',
  noMatchHint: 'Spróbuj wpisać mniej liter.',
  chipNew: 'Nowa',
  chipDue: 'Dziś',
  chipDays: (d) => `${d} dn.`,
  dueInSpoken: (d) => `powtórka za ${days(d)}`,
  editCardHint: 'Edytuj fiszkę',

  undoLast: 'Cofnij ostatnią ocenę',
  undoneSpoken: 'Ocena cofnięta',
  answerSpoken: (back) => `Odpowiedź: ${back}`,
  sessionDone: 'Sesja zakończona',
  sessionSummary: (reviews, remembered) => `${reviews} ${form(reviews, 'powtórka', 'powtórki', 'powtórek')} · zapamiętane: ${remembered}`,
  addCardsToStart: 'Dodaj fiszki, aby zacząć.',
  back: 'Wstecz',
  undo: 'Cofnij',
  progressSpoken: 'Postęp nauki',
  progressValue: (pos, total) => `Fiszka ${pos} z ${total}`,
  frontCaption: 'Pytanie',
  answerCaption: 'Odpowiedź',
  tapToShow: 'Dotknij, aby zobaczyć odpowiedź',
  showAnswer: 'Pokaż odpowiedź',
  cardSpoken: (front) => `${front}. Dotknij, aby zobaczyć odpowiedź`,
  cardAnsweredSpoken: (front, back) => `${front}. Odpowiedź: ${back}`,
  again: 'Jeszcze raz',
  good: 'Dobrze',
  easy: 'Łatwo',
  againHint: 'Teraz',
  intervalHint: (d) => `${d} dn.`,
  gradeSpoken: (g, d) => (d === null ? `${g}, powtórka w tej sesji` : `${g}, powtórka za ${days(d)}`),

  front: 'Przód',
  back_: 'Tył',
  frontPlaceholder: 'Pytanie lub pojęcie',
  backPlaceholder: 'Odpowiedź',
  added: (n) => `Dodano: ${n}`,
  save: 'Zapisz',
  deleteCard: 'Usuń fiszkę',
  deleteCardTitle: 'Usunąć tę fiszkę?',
  deleteCardBody: 'Jej historia powtórek też zostanie usunięta.',
  keep: 'Zachowaj',
  fieldError: (code, max) => {
    switch (code) {
      case 'frontEmpty': return 'Wpisz przód fiszki.';
      case 'backEmpty': return 'Wpisz tył fiszki.';
      case 'frontLong': return `Przód: maksymalnie ${max} znaków.`;
      case 'backLong': return `Tył: maksymalnie ${max} znaków.`;
      case 'nameEmpty': return 'Nadaj talii nazwę.';
      default: return `Nazwa: maksymalnie ${max} znaków.`;
    }
  },
  cardLimit: (max) => `Flipdeck mieści do ${max} fiszek.`,
  saveCardFailed: 'Nie udało się zapisać fiszki.',

  deckName: 'Nazwa talii',
  deckNamePlaceholder: 'Hiszpański, biologia, stolice…',
  create: 'Utwórz',
  deckLimit: (max) => `Flipdeck mieści do ${max} talii.`,
  saveDeckFailed: 'Nie udało się zapisać talii.',

  pasteHeader: 'Jedna fiszka w wierszu: przód - tył',
  pasteSpoken: 'Fiszki, po jednej w wierszu',
  pastePlaceholder: 'hola - cześć\nadiós - pa',
  pasteStatus: (ready, dup, skipped) =>
    [`Gotowe: ${ready}`, dup ? `już w talii: ${dup}` : '', skipped ? `pominięte wiersze: ${skipped}` : ''].filter(Boolean).join(' · '),
  addN: (n) => (n > 0 ? `Dodaj ${n}` : 'Dodaj'),
  previewTitle: 'Podgląd',
  previewMore: (n) => `+ jeszcze ${n}`,

  studySection: 'Nauka',
  newPerDay: 'Nowe fiszki dziennie',
  less: (what) => `Mniej: ${what}`,
  more: (what) => `Więcej: ${what}`,
  aboutSection: 'O aplikacji',
  privacy: 'Prywatność',
  support: 'Pomoc',
  deleteAll: 'Usuń wszystkie talie',
  deleteAllTitle: 'Usunąć wszystkie talie?',
  deleteAllBody: (decks, n) =>
    `Zostanie usunięte: ${decks} ${form(decks, 'talia', 'talie', 'talii')}, ${cards(n)} i seria nauki. Tego nie można cofnąć.`,
  deleteAllConfirm: 'Usuń wszystko',
  footer: (version) => `Flipdeck ${version} · Bez reklam i konta. Talie zostają na tym urządzeniu.`,
};

export default s;
