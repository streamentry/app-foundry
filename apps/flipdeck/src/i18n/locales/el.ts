import type { Strings } from '../types.ts';

const cards = (n: number): string => `${n} ${n === 1 ? 'κάρτα' : 'κάρτες'}`;
const days = (n: number): string => `${n} ${n === 1 ? 'ημέρα' : 'ημέρες'}`;

const s: Strings = {
  deckTitle: 'Σετ',
  studyTitle: 'Μελέτη',
  newDeckTitle: 'Νέο σετ',
  renameDeckTitle: 'Μετονομασία σετ',
  newCardTitle: 'Νέα κάρτα',
  editCardTitle: 'Επεξεργασία κάρτας',
  pasteTitle: 'Επικόλληση καρτών',
  settingsTitle: 'Ρυθμίσεις',

  newDeck: 'Νέο σετ',
  openSettings: 'Ρυθμίσεις',
  heroSpoken: (n) => `${cards(n)} για μελέτη σήμερα`,
  heroUnit: (n) => `${n === 1 ? 'κάρτα' : 'κάρτες'} για μελέτη`,
  streak: (n) => `${days(n)} στη σειρά`,
  study: 'Μελέτη',
  studyNow: 'Μελέτη τώρα',
  nothingDue: 'Τίποτα για σήμερα',
  nextStudy: (count, d) => `Επόμενες: ${cards(count)} ${d <= 1 ? 'αύριο' : `σε ${days(d)}`}`,
  noDecksTitle: 'Κανένα σετ ακόμη',
  noDecksHint: 'Φτιάξε ένα σετ και πρόσθεσε κάρτες για να ξεκινήσεις.',
  deckRowMeta: (n, fresh) => `${cards(n)}${fresh ? ` · ${fresh} ${fresh === 1 ? 'νέα' : 'νέες'}` : ''}`,
  deckRowSpoken: (name, n, due) => `${name}, ${cards(n)}, ${due} για επανάληψη`,

  renameDeck: 'Μετονομασία σετ',
  shareDeck: 'Κοινή χρήση σετ',
  deleteDeck: 'Διαγραφή σετ',
  deleteDeckTitle: (name) => `Διαγραφή «${name}»;`,
  deleteDeckBody: (n) => `Θα διαγραφούν ${cards(n)} και το ιστορικό επανάληψης. Δεν μπορεί να αναιρεθεί.`,
  cancel: 'Ακύρωση',
  delete: 'Διαγραφή',
  deckHeaderUnit: (_due, n) => `για επανάληψη · ${cards(n)}`,
  deckHeaderSpoken: (due, n) => `${due} για επανάληψη, ${cards(n)}`,
  addCard: 'Προσθήκη κάρτας',
  paste: 'Επικόλληση',
  noCardsTitle: 'Καμία κάρτα ακόμη',
  noCardsHint: 'Πρόσθεσε μια κάρτα ή επικόλλησε μια λίστα.',
  searchCards: 'Αναζήτηση καρτών',
  clearSearch: 'Εκκαθάριση αναζήτησης',
  searchCount: (shown, total) => `${shown} από ${cards(total)}`,
  noMatchTitle: 'Καμία κάρτα',
  noMatchHint: 'Δοκίμασε λιγότερα γράμματα.',
  chipNew: 'Νέα',
  chipDue: 'Σήμερα',
  chipDays: (d) => `${d} ημ.`,
  dueInSpoken: (d) => `σε ${days(d)}`,
  editCardHint: 'Επεξεργασία κάρτας',

  undoLast: 'Αναίρεση τελευταίας βαθμολογίας',
  undoneSpoken: 'Η τελευταία βαθμολογία αναιρέθηκε',
  answerSpoken: (back) => `Απάντηση: ${back}`,
  sessionDone: 'Η συνεδρία ολοκληρώθηκε',
  sessionSummary: (reviews, remembered) =>
    `${reviews} ${reviews === 1 ? 'επανάληψη' : 'επαναλήψεις'} · ${remembered} θυμήθηκες`,
  addCardsToStart: 'Πρόσθεσε κάρτες για να ξεκινήσεις.',
  back: 'Πίσω',
  undo: 'Αναίρεση',
  progressSpoken: 'Πρόοδος μελέτης',
  progressValue: (pos, total) => `Κάρτα ${pos} από ${total}`,
  frontCaption: 'Μπροστά',
  answerCaption: 'Απάντηση',
  tapToShow: 'Πάτα για να δεις την απάντηση',
  showAnswer: 'Εμφάνιση απάντησης',
  cardSpoken: (front) => `${front}. Πάτα για να δεις την απάντηση`,
  cardAnsweredSpoken: (front, back) => `${front}. Απάντηση: ${back}`,
  again: 'Ξανά',
  good: 'Καλά',
  easy: 'Εύκολα',
  againHint: 'Σήμερα',
  intervalHint: (d) => `${d} ημ.`,
  gradeSpoken: (g, d) => (d === null ? `${g}, ξανά σε αυτή τη συνεδρία` : `${g}, επόμενη σε ${days(d)}`),

  front: 'Μπροστά',
  back_: 'Πίσω',
  frontPlaceholder: 'Ερώτηση ή όρος',
  backPlaceholder: 'Απάντηση',
  added: (n) => `${n} ${n === 1 ? 'προστέθηκε' : 'προστέθηκαν'}`,
  save: 'Αποθήκευση',
  deleteCard: 'Διαγραφή κάρτας',
  deleteCardTitle: 'Διαγραφή αυτής της κάρτας;',
  deleteCardBody: 'Θα διαγραφεί και το ιστορικό επανάληψής της.',
  keep: 'Διατήρηση',
  fieldError: (code, max) => {
    switch (code) {
      case 'frontEmpty': return 'Γράψε το μπροστινό μέρος της κάρτας.';
      case 'backEmpty': return 'Γράψε το πίσω μέρος της κάρτας.';
      case 'frontLong': return `Το μπροστινό μέρος δέχεται έως ${max} χαρακτήρες.`;
      case 'backLong': return `Το πίσω μέρος δέχεται έως ${max} χαρακτήρες.`;
      case 'nameEmpty': return 'Δώσε όνομα στο σετ.';
      default: return `Το όνομα δέχεται έως ${max} χαρακτήρες.`;
    }
  },
  cardLimit: (max) => `Το Flipdeck χωρά έως ${max} κάρτες.`,
  saveCardFailed: 'Δεν ήταν δυνατή η αποθήκευση της κάρτας.',

  deckName: 'Όνομα σετ',
  deckNamePlaceholder: 'Ισπανικά, βιολογία, πρωτεύουσες…',
  create: 'Δημιουργία',
  deckLimit: (max) => `Το Flipdeck χωρά έως ${max} σετ.`,
  saveDeckFailed: 'Δεν ήταν δυνατή η αποθήκευση του σετ.',

  pasteHeader: 'Μία κάρτα ανά γραμμή: μπροστά - πίσω',
  pasteSpoken: 'Κάρτες, μία ανά γραμμή',
  pastePlaceholder: 'hola - γεια\nadiós - αντίο',
  pasteStatus: (ready, dup, skipped) =>
    [
      `${cards(ready)} ${ready === 1 ? 'έτοιμη' : 'έτοιμες'}`,
      dup ? `${dup} ήδη στο σετ` : '',
      skipped ? `${skipped} ${skipped === 1 ? 'γραμμή παραλείφθηκε' : 'γραμμές παραλείφθηκαν'}` : '',
    ]
      .filter(Boolean)
      .join(' · '),
  addN: (n) => (n > 0 ? `Προσθήκη ${n}` : 'Προσθήκη'),
  previewTitle: 'Προεπισκόπηση',
  previewMore: (n) => `+ ${n} ακόμη`,

  studySection: 'Μελέτη',
  newPerDay: 'Νέες κάρτες ανά ημέρα',
  less: (what) => `Λιγότερα: ${what}`,
  more: (what) => `Περισσότερα: ${what}`,
  aboutSection: 'Σχετικά',
  privacy: 'Απόρρητο',
  support: 'Υποστήριξη',
  deleteAll: 'Διαγραφή όλων των σετ',
  deleteAllTitle: 'Διαγραφή όλων των σετ;',
  deleteAllBody: (decks, n) =>
    `Θα διαγραφούν ${decks} σετ και ${cards(n)}, μαζί με τη σειρά μελέτης σου. Δεν μπορεί να αναιρεθεί.`,
  deleteAllConfirm: 'Διαγραφή όλων',
  footer: (version) => `Flipdeck ${version} · Χωρίς διαφημίσεις και λογαριασμό. Τα σετ μένουν σε αυτή τη συσκευή.`,
};

export default s;
