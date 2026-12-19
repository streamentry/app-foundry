import type { Strings } from '../types.ts';

const cards = (n: number): string => `${n} ${n === 1 ? 'carta' : 'carte'}`;
const days = (n: number): string => `${n} ${n === 1 ? 'giorno' : 'giorni'}`;

const s: Strings = {
  deckTitle: 'Mazzo',
  studyTitle: 'Studio',
  newDeckTitle: 'Nuovo mazzo',
  renameDeckTitle: 'Rinomina mazzo',
  newCardTitle: 'Nuova carta',
  editCardTitle: 'Modifica carta',
  pasteTitle: 'Incolla carte',
  settingsTitle: 'Impostazioni',

  newDeck: 'Nuovo mazzo',
  openSettings: 'Impostazioni',
  heroSpoken: (n) => `${cards(n)} da studiare oggi`,
  heroUnit: (n) => `${n === 1 ? 'carta' : 'carte'} da studiare`,
  streak: (n) => `${days(n)} di fila`,
  study: 'Studia',
  studyNow: 'Studia ora',
  nothingDue: 'Niente da ripassare',
  nextStudy: (count, d) => `Prossime: ${cards(count)} ${d <= 1 ? 'domani' : `tra ${days(d)}`}`,
  noDecksTitle: 'Ancora nessun mazzo',
  noDecksHint: 'Crea un mazzo e aggiungi carte per iniziare.',
  deckRowMeta: (n, fresh) => `${cards(n)}${fresh ? ` · ${fresh} ${fresh === 1 ? 'nuova' : 'nuove'}` : ''}`,
  deckRowSpoken: (name, n, due) => `${name}, ${cards(n)}, ${due} da ripassare`,

  renameDeck: 'Rinomina mazzo',
  shareDeck: 'Condividi mazzo',
  deleteDeck: 'Elimina mazzo',
  deleteDeckTitle: (name) => `Eliminare ${name}?`,
  deleteDeckBody: (n) => `${cards(n)} e la cronologia di ripasso verranno eliminate. L'azione non si può annullare.`,
  cancel: 'Annulla',
  delete: 'Elimina',
  deckHeaderUnit: (_due, n) => `da ripassare · ${cards(n)}`,
  deckHeaderSpoken: (due, n) => `${due} da ripassare, ${cards(n)}`,
  addCard: 'Aggiungi carta',
  paste: 'Incolla',
  noCardsTitle: 'Ancora nessuna carta',
  noCardsHint: 'Aggiungi una carta o incolla un elenco.',
  searchCards: 'Cerca carte',
  clearSearch: 'Cancella ricerca',
  searchCount: (shown, total) => `${shown} di ${cards(total)}`,
  noMatchTitle: 'Nessuna carta trovata',
  noMatchHint: 'Prova con meno lettere.',
  chipNew: 'Nuova',
  chipDue: 'Oggi',
  chipDays: (d) => `${d} g`,
  dueInSpoken: (d) => `da ripassare tra ${days(d)}`,
  editCardHint: 'Modifica carta',

  undoLast: 'Annulla ultima valutazione',
  undoneSpoken: 'Ultima valutazione annullata',
  answerSpoken: (back) => `Risposta: ${back}`,
  sessionDone: 'Sessione completata',
  sessionSummary: (reviews, remembered) =>
    `${reviews} ${reviews === 1 ? 'ripasso' : 'ripassi'} · ${remembered} ${remembered === 1 ? 'ricordata' : 'ricordate'}`,
  addCardsToStart: 'Aggiungi carte per iniziare a studiare.',
  back: 'Indietro',
  undo: 'Annulla',
  progressSpoken: 'Avanzamento dello studio',
  progressValue: (pos, total) => `Carta ${pos} di ${total}`,
  frontCaption: 'Fronte',
  answerCaption: 'Risposta',
  tapToShow: 'Tocca per vedere la risposta',
  showAnswer: 'Mostra risposta',
  cardSpoken: (front) => `${front}. Tocca per vedere la risposta`,
  cardAnsweredSpoken: (front, back) => `${front}. Risposta: ${back}`,
  again: 'Ancora',
  good: 'Bene',
  easy: 'Facile',
  againHint: 'Oggi',
  intervalHint: (d) => `${d} g`,
  gradeSpoken: (g, d) => (d === null ? `${g}, di nuovo in questa sessione` : `${g}, prossima tra ${days(d)}`),

  front: 'Fronte',
  back_: 'Retro',
  frontPlaceholder: 'Domanda o termine',
  backPlaceholder: 'Risposta',
  added: (n) => `${n} ${n === 1 ? 'aggiunta' : 'aggiunte'}`,
  save: 'Salva',
  deleteCard: 'Elimina carta',
  deleteCardTitle: 'Eliminare questa carta?',
  deleteCardBody: 'Verrà eliminata anche la sua cronologia di ripasso.',
  keep: 'Mantieni',
  fieldError: (code, max) => {
    switch (code) {
      case 'frontEmpty': return 'Scrivi il fronte della carta.';
      case 'backEmpty': return 'Scrivi il retro della carta.';
      case 'frontLong': return `Il fronte può avere al massimo ${max} caratteri.`;
      case 'backLong': return `Il retro può avere al massimo ${max} caratteri.`;
      case 'nameEmpty': return 'Dai un nome al mazzo.';
      default: return `Il nome può avere al massimo ${max} caratteri.`;
    }
  },
  cardLimit: (max) => `Flipdeck contiene fino a ${max} carte.`,
  saveCardFailed: 'Impossibile salvare la carta.',

  deckName: 'Nome del mazzo',
  deckNamePlaceholder: 'Spagnolo, biologia, capitali…',
  create: 'Crea',
  deckLimit: (max) => `Flipdeck contiene fino a ${max} mazzi.`,
  saveDeckFailed: 'Impossibile salvare il mazzo.',

  pasteHeader: 'Una carta per riga: fronte - retro',
  pasteSpoken: 'Carte, una per riga',
  pastePlaceholder: 'hola - ciao\nadiós - arrivederci',
  pasteStatus: (ready, dup, skipped) =>
    [
      `${cards(ready)} ${ready === 1 ? 'pronta' : 'pronte'}`,
      dup ? `${dup} già nel mazzo` : '',
      skipped ? `${skipped} ${skipped === 1 ? 'riga ignorata' : 'righe ignorate'}` : '',
    ]
      .filter(Boolean)
      .join(' · '),
  addN: (n) => (n > 0 ? `Aggiungi ${n}` : 'Aggiungi'),
  previewTitle: 'Anteprima',
  previewMore: (n) => `+ ${n} altre`,

  studySection: 'Studio',
  newPerDay: 'Carte nuove al giorno',
  less: (what) => `Meno: ${what}`,
  more: (what) => `Più: ${what}`,
  aboutSection: 'Info',
  privacy: 'Privacy',
  support: 'Assistenza',
  deleteAll: 'Elimina tutti i mazzi',
  deleteAllTitle: 'Eliminare tutti i mazzi?',
  deleteAllBody: (decks, n) =>
    `Verranno eliminati ${decks} ${decks === 1 ? 'mazzo' : 'mazzi'} e ${cards(n)}, insieme alla tua serie di studio. L'azione non si può annullare.`,
  deleteAllConfirm: 'Elimina tutto',
  footer: (version) => `Flipdeck ${version} · Niente pubblicità né account. I mazzi restano su questo dispositivo.`,
};

export default s;
