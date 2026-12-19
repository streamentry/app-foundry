import type { Strings } from '../types.ts';

const cards = (n: number): string => `${n} kort`;
const days = (n: number): string => (n === 1 ? 'dag' : 'dager');

const s: Strings = {
  deckTitle: 'Kortstokk',
  studyTitle: 'Studer',
  newDeckTitle: 'Ny kortstokk',
  renameDeckTitle: 'Endre navn',
  newCardTitle: 'Nytt kort',
  editCardTitle: 'Rediger kort',
  pasteTitle: 'Lim inn kort',
  settingsTitle: 'Innstillinger',

  newDeck: 'Ny kortstokk',
  openSettings: 'Innstillinger',
  heroSpoken: (n) => `${cards(n)} å studere i dag`,
  heroUnit: () => 'kort å studere',
  streak: (n) => `${n} ${days(n)} på rad`,
  study: 'Studer',
  studyNow: 'Studer nå',
  nothingDue: 'Ingenting i dag',
  nextStudy: (count, d) => `Neste: ${cards(count)} ${d <= 1 ? 'i morgen' : `om ${d} dager`}`,
  noDecksTitle: 'Ingen kortstokker ennå',
  noDecksHint: 'Lag en kortstokk og legg til kort for å starte.',
  deckRowMeta: (n, fresh) => `${cards(n)}${fresh ? ` · ${fresh} ${fresh === 1 ? 'nytt' : 'nye'}` : ''}`,
  deckRowSpoken: (name, n, due) => `${name}, ${cards(n)}, ${due} til repetisjon`,

  renameDeck: 'Endre navn på kortstokk',
  shareDeck: 'Del kortstokk',
  deleteDeck: 'Slett kortstokk',
  deleteDeckTitle: (name) => `Slette ${name}?`,
  deleteDeckBody: (n) => `${cards(n)} slettes sammen med historikken. Dette kan ikke angres.`,
  cancel: 'Avbryt',
  delete: 'Slett',
  deckHeaderUnit: (_due, n) => `til repetisjon · ${cards(n)}`,
  deckHeaderSpoken: (due, n) => `${due} til repetisjon, ${cards(n)}`,
  addCard: 'Legg til kort',
  paste: 'Lim inn',
  noCardsTitle: 'Ingen kort ennå',
  noCardsHint: 'Legg til et kort eller lim inn en liste.',
  searchCards: 'Søk i kort',
  clearSearch: 'Tøm søk',
  searchCount: (shown, total) => `${shown} av ${cards(total)}`,
  noMatchTitle: 'Ingen kort samsvarer',
  noMatchHint: 'Prøv færre bokstaver.',
  chipNew: 'Ny',
  chipDue: 'I dag',
  chipDays: (d) => `${d} d`,
  dueInSpoken: (d) => `om ${d} ${days(d)}`,
  editCardHint: 'Rediger kort',

  undoLast: 'Angre siste vurdering',
  undoneSpoken: 'Siste vurdering angret',
  answerSpoken: (back) => `Svar: ${back}`,
  sessionDone: 'Økten er ferdig',
  sessionSummary: (reviews, remembered) => `${reviews} ${reviews === 1 ? 'repetisjon' : 'repetisjoner'} · ${remembered} husket`,
  addCardsToStart: 'Legg til kort for å starte.',
  back: 'Tilbake',
  undo: 'Angre',
  progressSpoken: 'Studiefremdrift',
  progressValue: (pos, total) => `Kort ${pos} av ${total}`,
  frontCaption: 'Forside',
  answerCaption: 'Svar',
  tapToShow: 'Trykk for å vise svaret',
  showAnswer: 'Vis svar',
  cardSpoken: (front) => `${front}. Trykk for å vise svaret`,
  cardAnsweredSpoken: (front, back) => `${front}. Svar: ${back}`,
  again: 'Igjen',
  good: 'Bra',
  easy: 'Lett',
  againHint: 'I dag',
  intervalHint: (d) => `${d} d`,
  gradeSpoken: (g, d) => (d === null ? `${g}, neste gang i denne økten` : `${g}, neste gang om ${d} ${days(d)}`),

  front: 'Forside',
  back_: 'Bakside',
  frontPlaceholder: 'Spørsmål eller begrep',
  backPlaceholder: 'Svar',
  added: (n) => `${n} lagt til`,
  save: 'Lagre',
  deleteCard: 'Slett kort',
  deleteCardTitle: 'Slette dette kortet?',
  deleteCardBody: 'Historikken slettes også.',
  keep: 'Behold',
  fieldError: (code, max) => {
    switch (code) {
      case 'frontEmpty': return 'Skriv forsiden av kortet.';
      case 'backEmpty': return 'Skriv baksiden av kortet.';
      case 'frontLong': return `Forsiden må være under ${max + 1} tegn.`;
      case 'backLong': return `Baksiden må være under ${max + 1} tegn.`;
      case 'nameEmpty': return 'Gi kortstokken et navn.';
      default: return `Navnet må være under ${max + 1} tegn.`;
    }
  },
  cardLimit: (max) => `Flipdeck rommer opptil ${max} kort.`,
  saveCardFailed: 'Kunne ikke lagre kortet.',

  deckName: 'Navn på kortstokk',
  deckNamePlaceholder: 'Spansk, biologi, hovedsteder…',
  create: 'Opprett',
  deckLimit: (max) => `Flipdeck rommer opptil ${max} kortstokker.`,
  saveDeckFailed: 'Kunne ikke lagre kortstokken.',

  pasteHeader: 'Ett kort per linje: forside - bakside',
  pasteSpoken: 'Kort, ett per linje',
  pastePlaceholder: 'hola - hei\nadiós - ha det',
  pasteStatus: (ready, dup, skipped) =>
    [`${cards(ready)} klare`, dup ? `${dup} finnes allerede` : '', skipped ? `${skipped} ${skipped === 1 ? 'linje' : 'linjer'} hoppet over` : '']
      .filter(Boolean)
      .join(' · '),
  addN: (n) => (n > 0 ? `Legg til ${n}` : 'Legg til'),
  previewTitle: 'Forhåndsvisning',
  previewMore: (n) => `+ ${n} til`,

  studySection: 'Studer',
  newPerDay: 'Nye kort per dag',
  less: (what) => `Færre: ${what}`,
  more: (what) => `Flere: ${what}`,
  aboutSection: 'Om',
  privacy: 'Personvern',
  support: 'Støtte',
  deleteAll: 'Slett alle kortstokker',
  deleteAllTitle: 'Slette alle kortstokker?',
  deleteAllBody: (decks, n) => `${decks} ${decks === 1 ? 'kortstokk' : 'kortstokker'} og ${cards(n)} slettes, sammen med studieserien din. Dette kan ikke angres.`,
  deleteAllConfirm: 'Slett alle',
  footer: (version) => `Flipdeck ${version} · Ingen annonser, ingen konto. Kortstokkene blir på denne enheten.`,
};

export default s;
