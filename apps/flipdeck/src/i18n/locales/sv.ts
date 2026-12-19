import type { Strings } from '../types.ts';

const cards = (n: number): string => `${n} kort`;
const days = (n: number): string => (n === 1 ? 'dag' : 'dagar');

const s: Strings = {
  deckTitle: 'Kortlek',
  studyTitle: 'Plugga',
  newDeckTitle: 'Ny kortlek',
  renameDeckTitle: 'Byt namn',
  newCardTitle: 'Nytt kort',
  editCardTitle: 'Redigera kort',
  pasteTitle: 'Klistra in kort',
  settingsTitle: 'Inställningar',

  newDeck: 'Ny kortlek',
  openSettings: 'Inställningar',
  heroSpoken: (n) => `${cards(n)} att plugga i dag`,
  heroUnit: () => 'kort att plugga',
  streak: (n) => `${n} ${days(n)} i rad`,
  study: 'Plugga',
  studyNow: 'Plugga nu',
  nothingDue: 'Inget i dag',
  nextStudy: (count, d) => `Nästa: ${cards(count)} ${d <= 1 ? 'i morgon' : `om ${d} dagar`}`,
  noDecksTitle: 'Inga kortlekar än',
  noDecksHint: 'Skapa en kortlek och lägg till kort för att börja.',
  deckRowMeta: (n, fresh) => `${cards(n)}${fresh ? ` · ${fresh} ${fresh === 1 ? 'ny' : 'nya'}` : ''}`,
  deckRowSpoken: (name, n, due) => `${name}, ${cards(n)}, ${due} att repetera`,

  renameDeck: 'Byt namn på kortlek',
  shareDeck: 'Dela kortlek',
  deleteDeck: 'Ta bort kortlek',
  deleteDeckTitle: (name) => `Ta bort ${name}?`,
  deleteDeckBody: (n) => `${cards(n)} tas bort tillsammans med historiken. Det går inte att ångra.`,
  cancel: 'Avbryt',
  delete: 'Ta bort',
  deckHeaderUnit: (_due, n) => `att repetera · ${cards(n)}`,
  deckHeaderSpoken: (due, n) => `${due} att repetera, ${cards(n)}`,
  addCard: 'Lägg till kort',
  paste: 'Klistra in',
  noCardsTitle: 'Inga kort än',
  noCardsHint: 'Lägg till ett kort eller klistra in en lista.',
  searchCards: 'Sök kort',
  clearSearch: 'Rensa sökning',
  searchCount: (shown, total) => `${shown} av ${cards(total)}`,
  noMatchTitle: 'Inga kort matchar',
  noMatchHint: 'Prova färre tecken.',
  chipNew: 'Ny',
  chipDue: 'Idag',
  chipDays: (d) => `${d} d`,
  dueInSpoken: (d) => `om ${d} ${days(d)}`,
  editCardHint: 'Redigera kort',

  undoLast: 'Ångra senaste betyg',
  undoneSpoken: 'Senaste betyget ångrat',
  answerSpoken: (back) => `Svar: ${back}`,
  sessionDone: 'Passet klart',
  sessionSummary: (reviews, remembered) => `${reviews} ${reviews === 1 ? 'repetition' : 'repetitioner'} · ${remembered} ihågkomna`,
  addCardsToStart: 'Lägg till kort för att börja.',
  back: 'Tillbaka',
  undo: 'Ångra',
  progressSpoken: 'Pluggframsteg',
  progressValue: (pos, total) => `Kort ${pos} av ${total}`,
  frontCaption: 'Framsida',
  answerCaption: 'Svar',
  tapToShow: 'Tryck för att visa svaret',
  showAnswer: 'Visa svar',
  cardSpoken: (front) => `${front}. Tryck för att visa svaret`,
  cardAnsweredSpoken: (front, back) => `${front}. Svar: ${back}`,
  again: 'Igen',
  good: 'Bra',
  easy: 'Lätt',
  againHint: 'Idag',
  intervalHint: (d) => `${d} d`,
  gradeSpoken: (g, d) => (d === null ? `${g}, nästa gång i det här passet` : `${g}, nästa gång om ${d} ${days(d)}`),

  front: 'Framsida',
  back_: 'Baksida',
  frontPlaceholder: 'Fråga eller term',
  backPlaceholder: 'Svar',
  added: (n) => `${n} tillagda`,
  save: 'Spara',
  deleteCard: 'Ta bort kort',
  deleteCardTitle: 'Ta bort kortet?',
  deleteCardBody: 'Historiken tas bort också.',
  keep: 'Behåll',
  fieldError: (code, max) => {
    switch (code) {
      case 'frontEmpty': return 'Skriv kortets framsida.';
      case 'backEmpty': return 'Skriv kortets baksida.';
      case 'frontLong': return `Framsidan måste vara under ${max + 1} tecken.`;
      case 'backLong': return `Baksidan måste vara under ${max + 1} tecken.`;
      case 'nameEmpty': return 'Ge kortleken ett namn.';
      default: return `Namnet måste vara under ${max + 1} tecken.`;
    }
  },
  cardLimit: (max) => `Flipdeck rymmer upp till ${max} kort.`,
  saveCardFailed: 'Kortet kunde inte sparas.',

  deckName: 'Kortlekens namn',
  deckNamePlaceholder: 'Spanska, biologi, huvudstäder…',
  create: 'Skapa',
  deckLimit: (max) => `Flipdeck rymmer upp till ${max} kortlekar.`,
  saveDeckFailed: 'Kortleken kunde inte sparas.',

  pasteHeader: 'Ett kort per rad: framsida - baksida',
  pasteSpoken: 'Kort, ett per rad',
  pastePlaceholder: 'hola - hej\nadiós - adjö',
  pasteStatus: (ready, dup, skipped) =>
    [`${cards(ready)} redo`, dup ? `${dup} finns redan` : '', skipped ? `${skipped} ${skipped === 1 ? 'rad' : 'rader'} hoppades över` : '']
      .filter(Boolean)
      .join(' · '),
  addN: (n) => (n > 0 ? `Lägg till ${n}` : 'Lägg till'),
  previewTitle: 'Förhandsgranskning',
  previewMore: (n) => `+ ${n} till`,

  studySection: 'Plugga',
  newPerDay: 'Nya kort per dag',
  less: (what) => `Färre: ${what}`,
  more: (what) => `Fler: ${what}`,
  aboutSection: 'Om',
  privacy: 'Integritet',
  support: 'Support',
  deleteAll: 'Ta bort alla kortlekar',
  deleteAllTitle: 'Ta bort alla kortlekar?',
  deleteAllBody: (decks, n) => `${decks} ${decks === 1 ? 'kortlek' : 'kortlekar'} och ${cards(n)} tas bort, tillsammans med din serie. Det går inte att ångra.`,
  deleteAllConfirm: 'Ta bort alla',
  footer: (version) => `Flipdeck ${version} · Inga annonser, inget konto. Kortlekar stannar på den här enheten.`,
};

export default s;
