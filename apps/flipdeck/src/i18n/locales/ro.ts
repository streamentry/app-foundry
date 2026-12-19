import type { Strings } from '../types.ts';

/** Romanian plurals: 1 is singular; 0 and 2-19 (mod 100) are plural; 20+ take "de". */
const unit = (n: number, one: string, few: string, many: string): string => {
  if (n === 1) return `${n} ${one}`;
  const r = n % 100;
  return n === 0 || (r > 0 && r < 20) ? `${n} ${few}` : `${n} ${many}`;
};
const cards = (n: number): string => unit(n, 'card', 'carduri', 'de carduri');
const decks = (n: number): string => unit(n, 'pachet', 'pachete', 'de pachete');
const days = (n: number): string => unit(n, 'zi', 'zile', 'de zile');
const reviews = (n: number): string => unit(n, 'repetare', 'repetări', 'de repetări');
const chars = (n: number): string => unit(n, 'caracter', 'caractere', 'de caractere');
const lines = (n: number): string => unit(n, 'linie omisă', 'linii omise', 'de linii omise');

const s: Strings = {
  deckTitle: 'Pachet',
  studyTitle: 'Studiu',
  newDeckTitle: 'Pachet nou',
  renameDeckTitle: 'Redenumește pachetul',
  newCardTitle: 'Card nou',
  editCardTitle: 'Editează cardul',
  pasteTitle: 'Lipește carduri',
  settingsTitle: 'Setări',

  newDeck: 'Pachet nou',
  openSettings: 'Setări',
  heroSpoken: (n) => `${cards(n)} de studiat azi`,
  heroUnit: (n) => `${n === 1 ? 'card' : 'carduri'} de studiat`,
  streak: (n) => `${days(n)} la rând`,
  study: 'Studiază',
  studyNow: 'Studiază acum',
  nothingDue: 'Nimic de repetat',
  nextStudy: (count, d) => `Urmează: ${cards(count)} ${d <= 1 ? 'mâine' : `peste ${days(d)}`}`,
  noDecksTitle: 'Niciun pachet încă',
  noDecksHint: 'Creează un pachet și adaugă carduri ca să începi.',
  deckRowMeta: (n, fresh) => `${cards(n)}${fresh ? ` · ${fresh} ${fresh === 1 ? 'nou' : 'noi'}` : ''}`,
  deckRowSpoken: (name, n, due) => `${name}, ${cards(n)}, ${due} de repetat`,

  renameDeck: 'Redenumește pachetul',
  shareDeck: 'Partajează pachetul',
  deleteDeck: 'Șterge pachetul',
  deleteDeckTitle: (name) => `Ștergi ${name}?`,
  deleteDeckBody: (n) => `Se șterg ${cards(n)} și istoricul de repetare. Acțiunea nu poate fi anulată.`,
  cancel: 'Anulează',
  delete: 'Șterge',
  deckHeaderUnit: (_due, n) => `de repetat · ${cards(n)}`,
  deckHeaderSpoken: (due, n) => `${due} de repetat, ${cards(n)}`,
  addCard: 'Adaugă card',
  paste: 'Lipește',
  noCardsTitle: 'Niciun card încă',
  noCardsHint: 'Adaugă un card sau lipește o listă.',
  searchCards: 'Caută carduri',
  clearSearch: 'Șterge căutarea',
  searchCount: (shown, total) => `${shown} din ${cards(total)}`,
  noMatchTitle: 'Niciun card găsit',
  noMatchHint: 'Încearcă mai puține litere.',
  chipNew: 'Nou',
  chipDue: 'Azi',
  chipDays: (d) => `${d} z`,
  dueInSpoken: (d) => `peste ${days(d)}`,
  editCardHint: 'Editează cardul',

  undoLast: 'Anulează ultima notă',
  undoneSpoken: 'Ultima notă a fost anulată',
  answerSpoken: (back) => `Răspuns: ${back}`,
  sessionDone: 'Sesiune încheiată',
  sessionSummary: (r, remembered) => `${reviews(r)} · ${remembered} ${remembered === 1 ? 'reținut' : 'reținute'}`,
  addCardsToStart: 'Adaugă carduri ca să începi.',
  back: 'Înapoi',
  undo: 'Anulează',
  progressSpoken: 'Progresul studiului',
  progressValue: (pos, total) => `Cardul ${pos} din ${total}`,
  frontCaption: 'Față',
  answerCaption: 'Răspuns',
  tapToShow: 'Atinge pentru răspuns',
  showAnswer: 'Arată răspunsul',
  cardSpoken: (front) => `${front}. Atinge pentru răspuns`,
  cardAnsweredSpoken: (front, back) => `${front}. Răspuns: ${back}`,
  again: 'Din nou',
  good: 'Bine',
  easy: 'Ușor',
  againHint: 'Azi',
  intervalHint: (d) => `${d} z`,
  gradeSpoken: (g, d) => (d === null ? `${g}, revine în această sesiune` : `${g}, următoarea peste ${days(d)}`),

  front: 'Față',
  back_: 'Verso',
  frontPlaceholder: 'Întrebare sau termen',
  backPlaceholder: 'Răspuns',
  added: (n) => `${n} ${n === 1 ? 'adăugat' : 'adăugate'}`,
  save: 'Salvează',
  deleteCard: 'Șterge cardul',
  deleteCardTitle: 'Ștergi acest card?',
  deleteCardBody: 'Se șterge și istoricul lui de repetare.',
  keep: 'Păstrează',
  fieldError: (code, max) => {
    switch (code) {
      case 'frontEmpty': return 'Scrie fața cardului.';
      case 'backEmpty': return 'Scrie versoul cardului.';
      case 'frontLong': return `Fața poate avea cel mult ${chars(max)}.`;
      case 'backLong': return `Versoul poate avea cel mult ${chars(max)}.`;
      case 'nameEmpty': return 'Dă un nume pachetului.';
      default: return `Numele poate avea cel mult ${chars(max)}.`;
    }
  },
  cardLimit: (max) => `Flipdeck are loc pentru cel mult ${cards(max)}.`,
  saveCardFailed: 'Cardul nu a putut fi salvat.',

  deckName: 'Numele pachetului',
  deckNamePlaceholder: 'Spaniolă, biologie, capitale…',
  create: 'Creează',
  deckLimit: (max) => `Flipdeck are loc pentru cel mult ${decks(max)}.`,
  saveDeckFailed: 'Pachetul nu a putut fi salvat.',

  pasteHeader: 'Un card pe rând: față - verso',
  pasteSpoken: 'Carduri, câte unul pe rând',
  pastePlaceholder: 'hola - bună\nadiós - la revedere',
  pasteStatus: (ready, dup, skipped) =>
    [`${cards(ready)} gata`, dup ? `${dup} deja în pachet` : '', skipped ? lines(skipped) : '']
      .filter(Boolean)
      .join(' · '),
  addN: (n) => (n > 0 ? `Adaugă ${n}` : 'Adaugă'),
  previewTitle: 'Previzualizare',
  previewMore: (n) => `+ încă ${n}`,

  studySection: 'Studiu',
  newPerDay: 'Carduri noi pe zi',
  less: (what) => `Mai puține: ${what}`,
  more: (what) => `Mai multe: ${what}`,
  aboutSection: 'Despre',
  privacy: 'Confidențialitate',
  support: 'Asistență',
  deleteAll: 'Șterge toate pachetele',
  deleteAllTitle: 'Ștergi toate pachetele?',
  deleteAllBody: (d, n) =>
    `Se șterg ${decks(d)} și ${cards(n)}, împreună cu seria ta de studiu. Acțiunea nu poate fi anulată.`,
  deleteAllConfirm: 'Șterge tot',
  footer: (version) => `Flipdeck ${version} · Fără reclame, fără cont. Pachetele rămân pe acest dispozitiv.`,
};

export default s;
