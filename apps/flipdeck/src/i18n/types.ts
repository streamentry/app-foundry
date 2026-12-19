import type { FieldErrorCode } from '../domain.ts';

/**
 * Every user-facing string in Flipdeck. Each locale file implements all of it, so a missing string is a type error.
 * Functions take numbers and return whole phrases, so each language applies its own plural rules ("1 card",
 * "2 карты", "5 карт"). Counts use Western digits 0–9 in every language. Card text is the user's own and is never
 * translated. Visible button labels stay at one to three words; spoken labels may be longer.
 */
export interface Strings {
  // Screen titles (navigation bar)
  deckTitle: string; // "Deck" (shown briefly before the deck's own name loads)
  studyTitle: string; // "Study"
  newDeckTitle: string; // "New deck"
  renameDeckTitle: string; // "Rename deck"
  newCardTitle: string; // "New card"
  editCardTitle: string; // "Edit card"
  pasteTitle: string; // "Paste cards"
  settingsTitle: string; // "Settings"

  // Home
  newDeck: string; // icon button and empty-state button: "New deck"
  openSettings: string; // icon button, spoken: "Settings"
  /** Spoken hero: "12 cards to study today". */
  heroSpoken: (n: number) => string;
  /** Words beside the big number: "cards to study" (n decides the plural; the number itself is drawn separately). */
  heroUnit: (n: number) => string;
  /** Streak line: "3 days in a row". */
  streak: (n: number) => string;
  study: string; // primary button: "Study"
  studyNow: string; // spoken primary button: "Study now"
  nothingDue: string; // "Nothing due"
  /** When nothing is due: "Next: 12 cards tomorrow" (days = 1) or "Next: 12 cards in 3 days" (days >= 2). */
  nextStudy: (count: number, days: number) => string;
  noDecksTitle: string; // "No decks yet"
  noDecksHint: string; // "Make a deck and add cards to start studying."
  /** Deck row second line: "24 cards" or "24 cards · 5 new" (fresh = 0 leaves out the new part). */
  deckRowMeta: (cards: number, fresh: number) => string;
  /** Spoken deck row: "Spanish, 24 cards, 7 due". */
  deckRowSpoken: (name: string, cards: number, due: number) => string;

  // Deck
  renameDeck: string; // icon button, spoken: "Rename deck"
  shareDeck: string; // icon button, spoken: "Share deck"
  deleteDeck: string; // icon button, spoken: "Delete deck"
  /** Alert title: "Delete Spanish?" */
  deleteDeckTitle: (name: string) => string;
  /** Alert body: "24 cards and their review history are deleted. This cannot be undone." */
  deleteDeckBody: (cards: number) => string;
  cancel: string; // "Cancel"
  delete: string; // destructive alert button: "Delete"
  /** Words after the big due number in the deck header: "due · 24 cards". */
  deckHeaderUnit: (due: number, cards: number) => string;
  /** Spoken deck header: "7 due, 24 cards". */
  deckHeaderSpoken: (due: number, cards: number) => string;
  addCard: string; // button: "Add card"
  paste: string; // button: "Paste"
  noCardsTitle: string; // "No cards yet"
  noCardsHint: string; // "Add a card, or paste a list."
  searchCards: string; // search field placeholder and spoken label: "Search cards"
  clearSearch: string; // icon button, spoken: "Clear search"
  /** Under the search field: "3 of 240 cards". */
  searchCount: (shown: number, total: number) => string;
  noMatchTitle: string; // "No cards match"
  noMatchHint: string; // "Try fewer letters."
  chipNew: string; // status chip on a never-studied card, one short word: "New"
  chipDue: string; // status chip on a card due today, one short word: "Due"
  /** Status chip on a card due later, very short: "3d". */
  chipDays: (days: number) => string;
  /** Spoken status of a card due later: "due in 3 days". */
  dueInSpoken: (days: number) => string;
  editCardHint: string; // spoken hint on a card row: "Edit card"

  // Study
  undoLast: string; // icon button, spoken: "Undo last grade"
  undoneSpoken: string; // announcement: "Last grade undone"
  /** Announcement when the answer appears: "Answer: hello". */
  answerSpoken: (back: string) => string;
  sessionDone: string; // "Session done"
  /** "12 reviews · 9 remembered". */
  sessionSummary: (reviews: number, remembered: number) => string;
  addCardsToStart: string; // "Add cards to start studying."
  back: string; // button: "Back"
  undo: string; // button: "Undo"
  progressSpoken: string; // progress bar name: "Study progress"
  /** Progress value, spoken: "Card 3 of 10". */
  progressValue: (pos: number, total: number) => string;
  frontCaption: string; // small caption over the card's front, shown in capitals where the script has them: "Front"
  answerCaption: string; // small caption over the answer: "Answer"
  tapToShow: string; // hint on the card: "Tap to show the answer"
  showAnswer: string; // button: "Show answer"
  /** Spoken card before the answer: "hola. Tap to show the answer". */
  cardSpoken: (front: string) => string;
  /** Spoken card after the answer: "hola. Answer: hello". */
  cardAnsweredSpoken: (front: string, back: string) => string;
  again: string; // grade button: "Again"
  good: string; // grade button: "Good"
  easy: string; // grade button: "Easy"
  againHint: string; // under Again, very short: "Today"
  /** Under Good and Easy, the next interval, very short: "3d". */
  intervalHint: (days: number) => string;
  /** Spoken grade button: "Good, next in 3 days"; days = null for Again: "Again, next in this session". */
  gradeSpoken: (grade: string, days: number | null) => string;

  // Card editor
  front: string; // field label: "Front"
  back_: string; // field label: "Back" (the card's back side, not the navigation word)
  frontPlaceholder: string; // "Question or term"
  backPlaceholder: string; // "Answer"
  /** After adding cards in a row: "3 added". */
  added: (n: number) => string;
  save: string; // button: "Save"
  deleteCard: string; // button: "Delete card"
  deleteCardTitle: string; // "Delete this card?"
  deleteCardBody: string; // "Its review history is deleted too."
  keep: string; // alert cancel button: "Keep"
  /** A field error, from the domain's code. max is the length limit. */
  fieldError: (code: FieldErrorCode, max: number) => string;
  /** "Flipdeck holds up to 2000 cards." */
  cardLimit: (max: number) => string;
  saveCardFailed: string; // "Could not save this card."

  // Deck name
  deckName: string; // field label: "Deck name"
  deckNamePlaceholder: string; // "Spanish, biology, capitals…"
  create: string; // button: "Create"
  /** "Flipdeck holds up to 100 decks." */
  deckLimit: (max: number) => string;
  saveDeckFailed: string; // "Could not save this deck."

  // Paste
  pasteHeader: string; // section header: "One card per line: front - back" (keep the " - " separator literally)
  pasteSpoken: string; // field label, spoken: "Cards, one per line"
  /** Example placeholder, two lines in the user's language, each "word - translation" with " - ". */
  pastePlaceholder: string;
  /** Status line: "12 cards ready · 2 already in deck · 1 line skipped" (parts with 0 are left out, except ready). */
  pasteStatus: (ready: number, duplicates: number, skipped: number) => string;
  /** Add button: "Add 12"; n = 0 gives just "Add". */
  addN: (n: number) => string;
  previewTitle: string; // section header over the parsed cards: "Preview"
  /** Last preview line when more cards follow: "+ 7 more". */
  previewMore: (n: number) => string;

  // Settings
  studySection: string; // section header: "Study"
  newPerDay: string; // "New cards per day"
  /** Stepper buttons, spoken: "Less: New cards per day" / "More: New cards per day". */
  less: (what: string) => string;
  more: (what: string) => string;
  aboutSection: string; // section header: "About"
  privacy: string; // "Privacy"
  support: string; // "Support"
  deleteAll: string; // row: "Delete all decks"
  deleteAllTitle: string; // "Delete all decks?"
  /** "3 decks and 240 cards are deleted, with your study streak. This cannot be undone." */
  deleteAllBody: (decks: number, cards: number) => string;
  deleteAllConfirm: string; // destructive button: "Delete all"
  /** Footer: "Flipdeck 1.0.2 · No ads, no account. Decks stay on this device." */
  footer: (version: string) => string;
}
