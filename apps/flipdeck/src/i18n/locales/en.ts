import type { Strings } from '../types.ts';

const cards = (n: number): string => `${n} ${n === 1 ? 'card' : 'cards'}`;

export const en: Strings = {
  deckTitle: 'Deck',
  studyTitle: 'Study',
  newDeckTitle: 'New deck',
  renameDeckTitle: 'Rename deck',
  newCardTitle: 'New card',
  editCardTitle: 'Edit card',
  pasteTitle: 'Paste cards',
  settingsTitle: 'Settings',

  newDeck: 'New deck',
  openSettings: 'Settings',
  heroSpoken: (n) => `${cards(n)} to study today`,
  heroUnit: (n) => `${n === 1 ? 'card' : 'cards'} to study`,
  streak: (n) => `${n} ${n === 1 ? 'day' : 'days'} in a row`,
  study: 'Study',
  studyNow: 'Study now',
  nothingDue: 'Nothing due',
  nextStudy: (count, days) => `Next: ${cards(count)} ${days <= 1 ? 'tomorrow' : `in ${days} days`}`,
  noDecksTitle: 'No decks yet',
  noDecksHint: 'Make a deck and add cards to start studying.',
  deckRowMeta: (n, fresh) => `${cards(n)}${fresh ? ` · ${fresh} new` : ''}`,
  deckRowSpoken: (name, n, due) => `${name}, ${cards(n)}, ${due} due`,

  renameDeck: 'Rename deck',
  shareDeck: 'Share deck',
  deleteDeck: 'Delete deck',
  deleteDeckTitle: (name) => `Delete ${name}?`,
  deleteDeckBody: (n) => `${cards(n)} and their review history are deleted. This cannot be undone.`,
  cancel: 'Cancel',
  delete: 'Delete',
  deckHeaderUnit: (_due, n) => `due · ${cards(n)}`,
  deckHeaderSpoken: (due, n) => `${due} due, ${cards(n)}`,
  addCard: 'Add card',
  paste: 'Paste',
  noCardsTitle: 'No cards yet',
  noCardsHint: 'Add a card, or paste a list.',
  searchCards: 'Search cards',
  clearSearch: 'Clear search',
  searchCount: (shown, total) => `${shown} of ${cards(total)}`,
  noMatchTitle: 'No cards match',
  noMatchHint: 'Try fewer letters.',
  chipNew: 'New',
  chipDue: 'Due',
  chipDays: (d) => `${d}d`,
  dueInSpoken: (d) => `due in ${d} ${d === 1 ? 'day' : 'days'}`,
  editCardHint: 'Edit card',

  undoLast: 'Undo last grade',
  undoneSpoken: 'Last grade undone',
  answerSpoken: (back) => `Answer: ${back}`,
  sessionDone: 'Session done',
  sessionSummary: (reviews, remembered) => `${reviews} ${reviews === 1 ? 'review' : 'reviews'} · ${remembered} remembered`,
  addCardsToStart: 'Add cards to start studying.',
  back: 'Back',
  undo: 'Undo',
  progressSpoken: 'Study progress',
  progressValue: (pos, total) => `Card ${pos} of ${total}`,
  frontCaption: 'Front',
  answerCaption: 'Answer',
  tapToShow: 'Tap to show the answer',
  showAnswer: 'Show answer',
  cardSpoken: (front) => `${front}. Tap to show the answer`,
  cardAnsweredSpoken: (front, back) => `${front}. Answer: ${back}`,
  again: 'Again',
  good: 'Good',
  easy: 'Easy',
  againHint: 'Today',
  intervalHint: (d) => `${d}d`,
  gradeSpoken: (g, d) => (d === null ? `${g}, next in this session` : `${g}, next in ${d} ${d === 1 ? 'day' : 'days'}`),

  front: 'Front',
  back_: 'Back',
  frontPlaceholder: 'Question or term',
  backPlaceholder: 'Answer',
  added: (n) => `${n} added`,
  save: 'Save',
  deleteCard: 'Delete card',
  deleteCardTitle: 'Delete this card?',
  deleteCardBody: 'Its review history is deleted too.',
  keep: 'Keep',
  fieldError: (code, max) => {
    switch (code) {
      case 'frontEmpty': return 'Write the front of the card.';
      case 'backEmpty': return 'Write the back of the card.';
      case 'frontLong': return `Keep the front under ${max + 1} characters.`;
      case 'backLong': return `Keep the back under ${max + 1} characters.`;
      case 'nameEmpty': return 'Give the deck a name.';
      default: return `Keep the name under ${max + 1} characters.`;
    }
  },
  cardLimit: (max) => `Flipdeck holds up to ${max} cards.`,
  saveCardFailed: 'Could not save this card.',

  deckName: 'Deck name',
  deckNamePlaceholder: 'Spanish, biology, capitals…',
  create: 'Create',
  deckLimit: (max) => `Flipdeck holds up to ${max} decks.`,
  saveDeckFailed: 'Could not save this deck.',

  pasteHeader: 'One card per line: front - back',
  pasteSpoken: 'Cards, one per line',
  pastePlaceholder: 'hola - hello\nadiós - goodbye',
  pasteStatus: (ready, dup, skipped) =>
    [`${cards(ready)} ready`, dup ? `${dup} already in deck` : '', skipped ? `${skipped} ${skipped === 1 ? 'line' : 'lines'} skipped` : '']
      .filter(Boolean)
      .join(' · '),
  addN: (n) => (n > 0 ? `Add ${n}` : 'Add'),
  previewTitle: 'Preview',
  previewMore: (n) => `+ ${n} more`,

  studySection: 'Study',
  newPerDay: 'New cards per day',
  less: (what) => `Less: ${what}`,
  more: (what) => `More: ${what}`,
  aboutSection: 'About',
  privacy: 'Privacy',
  support: 'Support',
  deleteAll: 'Delete all decks',
  deleteAllTitle: 'Delete all decks?',
  deleteAllBody: (decks, n) => `${decks} ${decks === 1 ? 'deck' : 'decks'} and ${cards(n)} are deleted, with your study streak. This cannot be undone.`,
  deleteAllConfirm: 'Delete all',
  footer: (version) => `Flipdeck ${version} · No ads, no account. Decks stay on this device.`,
};
