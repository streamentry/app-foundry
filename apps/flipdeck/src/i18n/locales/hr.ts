import type { Strings } from '../types.ts';

/** Croatian: one (1, 21, 101), few (2-4, 22-24), other (0, 5-20, 11-14, 25-30). */
const form = (n: number, one: string, few: string, many: string): string => {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
};
const cards = (n: number): string => `${n} ${form(n, 'kartica', 'kartice', 'kartica')}`;
const days = (n: number): string => `${n} ${form(n, 'dan', 'dana', 'dana')}`;

const s: Strings = {
  deckTitle: 'Špil',
  studyTitle: 'Učenje',
  newDeckTitle: 'Novi špil',
  renameDeckTitle: 'Preimenuj špil',
  newCardTitle: 'Nova kartica',
  editCardTitle: 'Uredi karticu',
  pasteTitle: 'Zalijepi kartice',
  settingsTitle: 'Postavke',

  newDeck: 'Novi špil',
  openSettings: 'Postavke',
  heroSpoken: (n) => `Za danas: ${cards(n)}`,
  heroUnit: (n) => `${form(n, 'kartica', 'kartice', 'kartica')} za danas`,
  streak: (n) => `${days(n)} zaredom`,
  study: 'Uči',
  studyNow: 'Uči sada',
  nothingDue: 'Za danas gotovo',
  nextStudy: (count, d) => `Dalje: ${cards(count)} ${d <= 1 ? 'sutra' : `za ${days(d)}`}`,
  noDecksTitle: 'Još nema špilova',
  noDecksHint: 'Napravi špil i dodaj kartice da počneš.',
  deckRowMeta: (n, fresh) => `${cards(n)}${fresh ? ` · ${fresh} ${form(fresh, 'nova', 'nove', 'novih')}` : ''}`,
  deckRowSpoken: (name, n, due) => `${name}, ${cards(n)}, za ponavljanje: ${due}`,

  renameDeck: 'Preimenuj špil',
  shareDeck: 'Podijeli špil',
  deleteDeck: 'Izbriši špil',
  deleteDeckTitle: (name) => `Izbrisati špil „${name}”?`,
  deleteDeckBody: (n) => `Bit će izbrisano: ${cards(n)} i povijest ponavljanja. To se ne može poništiti.`,
  cancel: 'Odustani',
  delete: 'Izbriši',
  deckHeaderUnit: (_due, n) => `za ponavljanje · ${cards(n)}`,
  deckHeaderSpoken: (due, n) => `Za ponavljanje: ${due}, ukupno ${cards(n)}`,
  addCard: 'Dodaj karticu',
  paste: 'Zalijepi',
  noCardsTitle: 'Još nema kartica',
  noCardsHint: 'Dodaj karticu ili zalijepi popis.',
  searchCards: 'Traži kartice',
  clearSearch: 'Očisti pretragu',
  searchCount: (shown, total) => `${shown} od ${total}`,
  noMatchTitle: 'Nema rezultata',
  noMatchHint: 'Pokušaj s manje slova.',
  chipNew: 'Nova',
  chipDue: 'Danas',
  chipDays: (d) => `${d} d`,
  dueInSpoken: (d) => `ponavljanje za ${days(d)}`,
  editCardHint: 'Uredi karticu',

  undoLast: 'Poništi zadnju ocjenu',
  undoneSpoken: 'Ocjena poništena',
  answerSpoken: (back) => `Odgovor: ${back}`,
  sessionDone: 'Sesija gotova',
  sessionSummary: (reviews, remembered) => `${reviews} ${form(reviews, 'ponavljanje', 'ponavljanja', 'ponavljanja')} · zapamćeno: ${remembered}`,
  addCardsToStart: 'Dodaj kartice da počneš.',
  back: 'Natrag',
  undo: 'Poništi',
  progressSpoken: 'Napredak učenja',
  progressValue: (pos, total) => `Kartica ${pos} od ${total}`,
  frontCaption: 'Pitanje',
  answerCaption: 'Odgovor',
  tapToShow: 'Dodirni za prikaz odgovora',
  showAnswer: 'Prikaži odgovor',
  cardSpoken: (front) => `${front}. Dodirni za prikaz odgovora`,
  cardAnsweredSpoken: (front, back) => `${front}. Odgovor: ${back}`,
  again: 'Ponovno',
  good: 'Dobro',
  easy: 'Lako',
  againHint: 'Sad',
  intervalHint: (d) => `${d} d`,
  gradeSpoken: (g, d) => (d === null ? `${g}, ponavljanje u ovoj sesiji` : `${g}, ponavljanje za ${days(d)}`),

  front: 'Prednja strana',
  back_: 'Stražnja strana',
  frontPlaceholder: 'Pitanje ili pojam',
  backPlaceholder: 'Odgovor',
  added: (n) => `Dodano: ${n}`,
  save: 'Spremi',
  deleteCard: 'Izbriši karticu',
  deleteCardTitle: 'Izbrisati ovu karticu?',
  deleteCardBody: 'Izbrisat će se i njezina povijest ponavljanja.',
  keep: 'Zadrži',
  fieldError: (code, max) => {
    switch (code) {
      case 'frontEmpty': return 'Upiši prednju stranu.';
      case 'backEmpty': return 'Upiši stražnju stranu.';
      case 'frontLong': return `Prednja strana: najviše ${max} znakova.`;
      case 'backLong': return `Stražnja strana: najviše ${max} znakova.`;
      case 'nameEmpty': return 'Upiši naziv špila.';
      default: return `Naziv: najviše ${max} znakova.`;
    }
  },
  cardLimit: (max) => `Flipdeck prima do ${max} kartica.`,
  saveCardFailed: 'Kartica nije spremljena.',

  deckName: 'Naziv špila',
  deckNamePlaceholder: 'Španjolski, biologija, glavni gradovi…',
  create: 'Stvori',
  deckLimit: (max) => `Flipdeck prima do ${max} špilova.`,
  saveDeckFailed: 'Špil nije spremljen.',

  pasteHeader: 'Jedna kartica po retku: prednja - stražnja',
  pasteSpoken: 'Kartice, jedna po retku',
  pastePlaceholder: 'hola - bok\nadiós - doviđenja',
  pasteStatus: (ready, dup, skipped) =>
    [`Spremno: ${ready}`, dup ? `već u špilu: ${dup}` : '', skipped ? `preskočeni retci: ${skipped}` : ''].filter(Boolean).join(' · '),
  addN: (n) => (n > 0 ? `Dodaj ${n}` : 'Dodaj'),
  previewTitle: 'Pregled',
  previewMore: (n) => `+ još ${n}`,

  studySection: 'Učenje',
  newPerDay: 'Novih kartica dnevno',
  less: (what) => `Manje: ${what}`,
  more: (what) => `Više: ${what}`,
  aboutSection: 'O aplikaciji',
  privacy: 'Privatnost',
  support: 'Podrška',
  deleteAll: 'Izbriši sve špilove',
  deleteAllTitle: 'Izbrisati sve špilove?',
  deleteAllBody: (decks, n) =>
    `Bit će izbrisano: ${decks} ${form(decks, 'špil', 'špila', 'špilova')}, ${cards(n)} i niz učenja. To se ne može poništiti.`,
  deleteAllConfirm: 'Izbriši sve',
  footer: (version) => `Flipdeck ${version} · Bez oglasa i računa. Špilovi ostaju na ovom uređaju.`,
};

export default s;
