import type { Strings } from '../types.ts';

const cards = (n: number): string => `${n} kort`;
const days = (n: number): string => (n === 1 ? 'dag' : 'dage');

const s: Strings = {
  deckTitle: 'Bunke',
  studyTitle: 'Lær',
  newDeckTitle: 'Ny bunke',
  renameDeckTitle: 'Omdøb bunke',
  newCardTitle: 'Nyt kort',
  editCardTitle: 'Rediger kort',
  pasteTitle: 'Indsæt kort',
  settingsTitle: 'Indstillinger',

  newDeck: 'Ny bunke',
  openSettings: 'Indstillinger',
  heroSpoken: (n) => `${cards(n)} at lære i dag`,
  heroUnit: () => 'kort at lære',
  streak: (n) => `${n} ${days(n)} i træk`,
  study: 'Lær',
  studyNow: 'Lær nu',
  nothingDue: 'Intet i dag',
  nextStudy: (count, d) => `Næste: ${cards(count)} ${d <= 1 ? 'i morgen' : `om ${d} dage`}`,
  noDecksTitle: 'Ingen bunker endnu',
  noDecksHint: 'Lav en bunke og tilføj kort for at komme i gang.',
  deckRowMeta: (n, fresh) => `${cards(n)}${fresh ? ` · ${fresh} ${fresh === 1 ? 'ny' : 'nye'}` : ''}`,
  deckRowSpoken: (name, n, due) => `${name}, ${cards(n)}, ${due} til i dag`,

  renameDeck: 'Omdøb bunke',
  shareDeck: 'Del bunke',
  deleteDeck: 'Slet bunke',
  deleteDeckTitle: (name) => `Slet ${name}?`,
  deleteDeckBody: (n) => `${cards(n)} slettes sammen med historikken. Det kan ikke fortrydes.`,
  cancel: 'Annuller',
  delete: 'Slet',
  deckHeaderUnit: (_due, n) => `til i dag · ${cards(n)}`,
  deckHeaderSpoken: (due, n) => `${due} til i dag, ${cards(n)}`,
  addCard: 'Tilføj kort',
  paste: 'Indsæt',
  noCardsTitle: 'Ingen kort endnu',
  noCardsHint: 'Tilføj et kort, eller indsæt en liste.',
  searchCards: 'Søg i kort',
  clearSearch: 'Ryd søgning',
  searchCount: (shown, total) => `${shown} af ${cards(total)}`,
  noMatchTitle: 'Ingen matchende kort',
  noMatchHint: 'Prøv færre bogstaver.',
  chipNew: 'Ny',
  chipDue: 'I dag',
  chipDays: (d) => `${d} d`,
  dueInSpoken: (d) => `om ${d} ${days(d)}`,
  editCardHint: 'Rediger kort',

  undoLast: 'Fortryd sidste bedømmelse',
  undoneSpoken: 'Sidste bedømmelse fortrudt',
  answerSpoken: (back) => `Svar: ${back}`,
  sessionDone: 'Runde færdig',
  sessionSummary: (reviews, remembered) => `${reviews} ${reviews === 1 ? 'gennemgang' : 'gennemgange'} · ${remembered} husket`,
  addCardsToStart: 'Tilføj kort for at komme i gang.',
  back: 'Tilbage',
  undo: 'Fortryd',
  progressSpoken: 'Fremskridt',
  progressValue: (pos, total) => `Kort ${pos} af ${total}`,
  frontCaption: 'Forside',
  answerCaption: 'Svar',
  tapToShow: 'Tryk for at se svaret',
  showAnswer: 'Vis svar',
  cardSpoken: (front) => `${front}. Tryk for at se svaret`,
  cardAnsweredSpoken: (front, back) => `${front}. Svar: ${back}`,
  again: 'Igen',
  good: 'Godt',
  easy: 'Let',
  againHint: 'I dag',
  intervalHint: (d) => `${d} d`,
  gradeSpoken: (g, d) => (d === null ? `${g}, næste gang i denne runde` : `${g}, næste gang om ${d} ${days(d)}`),

  front: 'Forside',
  back_: 'Bagside',
  frontPlaceholder: 'Spørgsmål eller begreb',
  backPlaceholder: 'Svar',
  added: (n) => `${n} tilføjet`,
  save: 'Gem',
  deleteCard: 'Slet kort',
  deleteCardTitle: 'Slet dette kort?',
  deleteCardBody: 'Historikken slettes også.',
  keep: 'Behold',
  fieldError: (code, max) => {
    switch (code) {
      case 'frontEmpty': return 'Skriv forsiden af kortet.';
      case 'backEmpty': return 'Skriv bagsiden af kortet.';
      case 'frontLong': return `Forsiden skal være under ${max + 1} tegn.`;
      case 'backLong': return `Bagsiden skal være under ${max + 1} tegn.`;
      case 'nameEmpty': return 'Giv bunken et navn.';
      default: return `Navnet skal være under ${max + 1} tegn.`;
    }
  },
  cardLimit: (max) => `Flipdeck rummer op til ${max} kort.`,
  saveCardFailed: 'Kortet kunne ikke gemmes.',

  deckName: 'Bunkens navn',
  deckNamePlaceholder: 'Spansk, biologi, hovedstæder…',
  create: 'Opret',
  deckLimit: (max) => `Flipdeck rummer op til ${max} bunker.`,
  saveDeckFailed: 'Bunken kunne ikke gemmes.',

  pasteHeader: 'Ét kort pr. linje: forside - bagside',
  pasteSpoken: 'Kort, ét pr. linje',
  pastePlaceholder: 'hola - hej\nadiós - farvel',
  pasteStatus: (ready, dup, skipped) =>
    [`${cards(ready)} klar`, dup ? `${dup} allerede i bunken` : '', skipped ? `${skipped} ${skipped === 1 ? 'linje' : 'linjer'} sprunget over` : '']
      .filter(Boolean)
      .join(' · '),
  addN: (n) => (n > 0 ? `Tilføj ${n}` : 'Tilføj'),
  previewTitle: 'Forhåndsvisning',
  previewMore: (n) => `+ ${n} flere`,

  studySection: 'Lær',
  newPerDay: 'Nye kort pr. dag',
  less: (what) => `Færre: ${what}`,
  more: (what) => `Flere: ${what}`,
  aboutSection: 'Om',
  privacy: 'Privatliv',
  support: 'Support',
  deleteAll: 'Slet alle bunker',
  deleteAllTitle: 'Slet alle bunker?',
  deleteAllBody: (decks, n) => `${decks} ${decks === 1 ? 'bunke' : 'bunker'} og ${cards(n)} slettes sammen med din serie. Det kan ikke fortrydes.`,
  deleteAllConfirm: 'Slet alle',
  footer: (version) => `Flipdeck ${version} · Ingen reklamer, ingen konto. Bunker bliver på denne enhed.`,
};

export default s;
