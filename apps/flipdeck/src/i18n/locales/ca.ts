import type { Strings } from '../types.ts';

const cards = (n: number): string => `${n} ${n === 1 ? 'targeta' : 'targetes'}`;
const days = (n: number): string => (n === 1 ? 'dia' : 'dies');

const s: Strings = {
  deckTitle: 'Baralla',
  studyTitle: 'Estudi',
  newDeckTitle: 'Nova baralla',
  renameDeckTitle: 'Reanomena la baralla',
  newCardTitle: 'Nova targeta',
  editCardTitle: 'Edita la targeta',
  pasteTitle: 'Enganxa targetes',
  settingsTitle: 'Ajustos',

  newDeck: 'Nova baralla',
  openSettings: 'Ajustos',
  heroSpoken: (n) => `${cards(n)} per estudiar avui`,
  heroUnit: (n) => `${n === 1 ? 'targeta' : 'targetes'} per estudiar`,
  streak: (n) => `${n} ${days(n)} seguits`,
  study: 'Estudia',
  studyNow: 'Estudia ara',
  nothingDue: 'Res per avui',
  nextStudy: (count, d) => `Properament: ${cards(count)} ${d <= 1 ? 'demà' : `d’aquí a ${d} dies`}`,
  noDecksTitle: 'Encara no hi ha baralles',
  noDecksHint: 'Crea una baralla i afegeix targetes per començar.',
  deckRowMeta: (n, fresh) => `${cards(n)}${fresh ? ` · ${fresh} ${fresh === 1 ? 'nova' : 'noves'}` : ''}`,
  deckRowSpoken: (name, n, due) => `${name}, ${cards(n)}, ${due} per repassar`,

  renameDeck: 'Reanomena la baralla',
  shareDeck: 'Comparteix la baralla',
  deleteDeck: 'Elimina la baralla',
  deleteDeckTitle: (name) => `Vols eliminar ${name}?`,
  deleteDeckBody: (n) => `S’eliminaran ${cards(n)} i el seu historial. No es pot desfer.`,
  cancel: 'Cancel·la',
  delete: 'Elimina',
  deckHeaderUnit: (_due, n) => `per repassar · ${cards(n)}`,
  deckHeaderSpoken: (due, n) => `${due} per repassar, ${cards(n)}`,
  addCard: 'Afegeix targeta',
  paste: 'Enganxa',
  noCardsTitle: 'Encara no hi ha targetes',
  noCardsHint: 'Afegeix una targeta o enganxa una llista.',
  searchCards: 'Cerca targetes',
  clearSearch: 'Esborra la cerca',
  searchCount: (shown, total) => `${shown} de ${cards(total)}`,
  noMatchTitle: 'Cap targeta coincideix',
  noMatchHint: 'Prova amb menys lletres.',
  chipNew: 'Nova',
  chipDue: 'Avui',
  chipDays: (d) => `${d} d`,
  dueInSpoken: (d) => `d’aquí a ${d} ${days(d)}`,
  editCardHint: 'Edita la targeta',

  undoLast: 'Desfés l’última valoració',
  undoneSpoken: 'Última valoració desfeta',
  answerSpoken: (back) => `Resposta: ${back}`,
  sessionDone: 'Sessió acabada',
  sessionSummary: (reviews, remembered) => `${reviews} ${reviews === 1 ? 'repàs' : 'repassos'} · ${remembered} ${remembered === 1 ? 'recordada' : 'recordades'}`,
  addCardsToStart: 'Afegeix targetes per començar.',
  back: 'Enrere',
  undo: 'Desfés',
  progressSpoken: 'Progrés d’estudi',
  progressValue: (pos, total) => `Targeta ${pos} de ${total}`,
  frontCaption: 'Anvers',
  answerCaption: 'Resposta',
  tapToShow: 'Toca per veure la resposta',
  showAnswer: 'Mostra la resposta',
  cardSpoken: (front) => `${front}. Toca per veure la resposta`,
  cardAnsweredSpoken: (front, back) => `${front}. Resposta: ${back}`,
  again: 'Torna-hi',
  good: 'Bé',
  easy: 'Fàcil',
  againHint: 'Avui',
  intervalHint: (d) => `${d} d`,
  gradeSpoken: (g, d) => (d === null ? `${g}, la propera vegada en aquesta sessió` : `${g}, la propera vegada d’aquí a ${d} ${days(d)}`),

  front: 'Anvers',
  back_: 'Revers',
  frontPlaceholder: 'Pregunta o terme',
  backPlaceholder: 'Resposta',
  added: (n) => `${n} ${n === 1 ? 'afegida' : 'afegides'}`,
  save: 'Desa',
  deleteCard: 'Elimina la targeta',
  deleteCardTitle: 'Vols eliminar aquesta targeta?',
  deleteCardBody: 'També s’eliminarà el seu historial.',
  keep: 'Conserva',
  fieldError: (code, max) => {
    switch (code) {
      case 'frontEmpty': return 'Escriu l’anvers de la targeta.';
      case 'backEmpty': return 'Escriu el revers de la targeta.';
      case 'frontLong': return `L’anvers ha de tenir menys de ${max + 1} caràcters.`;
      case 'backLong': return `El revers ha de tenir menys de ${max + 1} caràcters.`;
      case 'nameEmpty': return 'Posa un nom a la baralla.';
      default: return `El nom ha de tenir menys de ${max + 1} caràcters.`;
    }
  },
  cardLimit: (max) => `Flipdeck admet fins a ${max} targetes.`,
  saveCardFailed: 'No s’ha pogut desar la targeta.',

  deckName: 'Nom de la baralla',
  deckNamePlaceholder: 'Espanyol, biologia, capitals…',
  create: 'Crea',
  deckLimit: (max) => `Flipdeck admet fins a ${max} baralles.`,
  saveDeckFailed: 'No s’ha pogut desar la baralla.',

  pasteHeader: 'Una targeta per línia: anvers - revers',
  pasteSpoken: 'Targetes, una per línia',
  pastePlaceholder: 'gracias - gràcies\nadiós - adéu',
  pasteStatus: (ready, dup, skipped) =>
    [`${cards(ready)} ${ready === 1 ? 'preparada' : 'preparades'}`, dup ? `${dup} ja a la baralla` : '', skipped ? `${skipped} ${skipped === 1 ? 'línia omesa' : 'línies omeses'}` : '']
      .filter(Boolean)
      .join(' · '),
  addN: (n) => (n > 0 ? `Afegeix ${n}` : 'Afegeix'),
  previewTitle: 'Previsualització',
  previewMore: (n) => `+ ${n} més`,

  studySection: 'Estudi',
  newPerDay: 'Targetes noves al dia',
  less: (what) => `Menys: ${what}`,
  more: (what) => `Més: ${what}`,
  aboutSection: 'Quant a',
  privacy: 'Privadesa',
  support: 'Assistència',
  deleteAll: 'Elimina totes les baralles',
  deleteAllTitle: 'Vols eliminar totes les baralles?',
  deleteAllBody: (decks, n) => `S’eliminaran ${decks} ${decks === 1 ? 'baralla' : 'baralles'} i ${cards(n)}, juntament amb la teva ratxa. No es pot desfer.`,
  deleteAllConfirm: 'Elimina-ho tot',
  footer: (version) => `Flipdeck ${version} · Sense anuncis ni compte. Les baralles es queden en aquest dispositiu.`,
};

export default s;
