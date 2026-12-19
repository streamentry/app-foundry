import type { Strings } from '../types.ts';

const cards = (n: number): string => `${n} ${n === 1 ? 'kaart' : 'kaarten'}`;
const days = (n: number): string => (n === 1 ? 'dag' : 'dagen');

const s: Strings = {
  deckTitle: 'Stapel',
  studyTitle: 'Leren',
  newDeckTitle: 'Nieuwe stapel',
  renameDeckTitle: 'Stapel hernoemen',
  newCardTitle: 'Nieuwe kaart',
  editCardTitle: 'Kaart bewerken',
  pasteTitle: 'Kaarten plakken',
  settingsTitle: 'Instellingen',

  newDeck: 'Nieuwe stapel',
  openSettings: 'Instellingen',
  heroSpoken: (n) => `${cards(n)} om vandaag te leren`,
  heroUnit: (n) => `${n === 1 ? 'kaart' : 'kaarten'} om te leren`,
  streak: (n) => `${n} ${days(n)} op rij`,
  study: 'Leren',
  studyNow: 'Nu leren',
  nothingDue: 'Niets aan de beurt',
  nextStudy: (count, d) => `Hierna: ${cards(count)} ${d <= 1 ? 'morgen' : `over ${d} dagen`}`,
  noDecksTitle: 'Nog geen stapels',
  noDecksHint: 'Maak een stapel en voeg kaarten toe om te leren.',
  deckRowMeta: (n, fresh) => `${cards(n)}${fresh ? ` · ${fresh} nieuw` : ''}`,
  deckRowSpoken: (name, n, due) => `${name}, ${cards(n)}, ${due} aan de beurt`,

  renameDeck: 'Stapel hernoemen',
  shareDeck: 'Stapel delen',
  deleteDeck: 'Stapel verwijderen',
  deleteDeckTitle: (name) => `${name} verwijderen?`,
  deleteDeckBody: (n) => `${cards(n)} en de leergeschiedenis worden verwijderd. Dit kan niet ongedaan worden gemaakt.`,
  cancel: 'Annuleren',
  delete: 'Verwijderen',
  deckHeaderUnit: (_due, n) => `aan de beurt · ${cards(n)}`,
  deckHeaderSpoken: (due, n) => `${due} aan de beurt, ${cards(n)}`,
  addCard: 'Kaart toevoegen',
  paste: 'Plakken',
  noCardsTitle: 'Nog geen kaarten',
  noCardsHint: 'Voeg een kaart toe of plak een lijst.',
  searchCards: 'Kaarten zoeken',
  clearSearch: 'Zoekopdracht wissen',
  searchCount: (shown, total) => `${shown} van ${cards(total)}`,
  noMatchTitle: 'Geen kaarten gevonden',
  noMatchHint: 'Probeer minder letters.',
  chipNew: 'Nieuw',
  chipDue: 'Nu',
  chipDays: (d) => `${d} d`,
  dueInSpoken: (d) => `over ${d} ${days(d)} aan de beurt`,
  editCardHint: 'Kaart bewerken',

  undoLast: 'Laatste beoordeling ongedaan maken',
  undoneSpoken: 'Laatste beoordeling ongedaan gemaakt',
  answerSpoken: (back) => `Antwoord: ${back}`,
  sessionDone: 'Sessie voltooid',
  sessionSummary: (reviews, remembered) => `${reviews} ${reviews === 1 ? 'herhaling' : 'herhalingen'} · ${remembered} onthouden`,
  addCardsToStart: 'Voeg kaarten toe om te leren.',
  back: 'Terug',
  undo: 'Ongedaan',
  progressSpoken: 'Leervoortgang',
  progressValue: (pos, total) => `Kaart ${pos} van ${total}`,
  frontCaption: 'Voorkant',
  answerCaption: 'Antwoord',
  tapToShow: 'Tik om het antwoord te tonen',
  showAnswer: 'Toon antwoord',
  cardSpoken: (front) => `${front}. Tik om het antwoord te tonen`,
  cardAnsweredSpoken: (front, back) => `${front}. Antwoord: ${back}`,
  again: 'Opnieuw',
  good: 'Goed',
  easy: 'Makkelijk',
  againHint: 'Vandaag',
  intervalHint: (d) => `${d} d`,
  gradeSpoken: (g, d) => (d === null ? `${g}, volgende keer in deze sessie` : `${g}, volgende keer over ${d} ${days(d)}`),

  front: 'Voorkant',
  back_: 'Achterkant',
  frontPlaceholder: 'Vraag of term',
  backPlaceholder: 'Antwoord',
  added: (n) => `${n} toegevoegd`,
  save: 'Opslaan',
  deleteCard: 'Kaart verwijderen',
  deleteCardTitle: 'Deze kaart verwijderen?',
  deleteCardBody: 'De leergeschiedenis wordt ook verwijderd.',
  keep: 'Bewaren',
  fieldError: (code, max) => {
    switch (code) {
      case 'frontEmpty': return 'Schrijf de voorkant van de kaart.';
      case 'backEmpty': return 'Schrijf de achterkant van de kaart.';
      case 'frontLong': return `Houd de voorkant onder de ${max + 1} tekens.`;
      case 'backLong': return `Houd de achterkant onder de ${max + 1} tekens.`;
      case 'nameEmpty': return 'Geef de stapel een naam.';
      default: return `Houd de naam onder de ${max + 1} tekens.`;
    }
  },
  cardLimit: (max) => `Flipdeck bevat maximaal ${max} kaarten.`,
  saveCardFailed: 'Kaart kon niet worden opgeslagen.',

  deckName: 'Naam van stapel',
  deckNamePlaceholder: 'Spaans, biologie, hoofdsteden…',
  create: 'Aanmaken',
  deckLimit: (max) => `Flipdeck bevat maximaal ${max} stapels.`,
  saveDeckFailed: 'Stapel kon niet worden opgeslagen.',

  pasteHeader: 'Eén kaart per regel: voorkant - achterkant',
  pasteSpoken: 'Kaarten, één per regel',
  pastePlaceholder: 'hola - hallo\nadiós - tot ziens',
  pasteStatus: (ready, dup, skipped) =>
    [`${cards(ready)} klaar`, dup ? `${dup} al in stapel` : '', skipped ? `${skipped} ${skipped === 1 ? 'regel' : 'regels'} overgeslagen` : '']
      .filter(Boolean)
      .join(' · '),
  addN: (n) => (n > 0 ? `${n} toevoegen` : 'Toevoegen'),
  previewTitle: 'Voorbeeld',
  previewMore: (n) => `+ ${n} meer`,

  studySection: 'Leren',
  newPerDay: 'Nieuwe kaarten per dag',
  less: (what) => `Minder: ${what}`,
  more: (what) => `Meer: ${what}`,
  aboutSection: 'Over',
  privacy: 'Privacy',
  support: 'Support',
  deleteAll: 'Alle stapels verwijderen',
  deleteAllTitle: 'Alle stapels verwijderen?',
  deleteAllBody: (decks, n) => `${decks} ${decks === 1 ? 'stapel' : 'stapels'} en ${cards(n)} worden verwijderd, samen met je leerreeks. Dit kan niet ongedaan worden gemaakt.`,
  deleteAllConfirm: 'Alles verwijderen',
  footer: (version) => `Flipdeck ${version} · Geen advertenties, geen account. Stapels blijven op dit apparaat.`,
};

export default s;
