import type { Strings } from '../types.ts';

const cards = (n: number): string => `${n} ${n === 1 ? 'Karte' : 'Karten'}`;
const days = (n: number): string => (n === 1 ? 'Tag' : 'Tagen');

const s: Strings = {
  deckTitle: 'Stapel',
  studyTitle: 'Lernen',
  newDeckTitle: 'Neuer Stapel',
  renameDeckTitle: 'Stapel umbenennen',
  newCardTitle: 'Neue Karte',
  editCardTitle: 'Karte bearbeiten',
  pasteTitle: 'Karten einfügen',
  settingsTitle: 'Einstellungen',

  newDeck: 'Neuer Stapel',
  openSettings: 'Einstellungen',
  heroSpoken: (n) => `${cards(n)} heute zu lernen`,
  heroUnit: (n) => `${n === 1 ? 'Karte' : 'Karten'} zu lernen`,
  streak: (n) => `${n} ${n === 1 ? 'Tag' : 'Tage'} in Folge`,
  study: 'Lernen',
  studyNow: 'Jetzt lernen',
  nothingDue: 'Nichts fällig',
  nextStudy: (count, d) => `Als Nächstes: ${cards(count)} ${d <= 1 ? 'morgen' : `in ${d} Tagen`}`,
  noDecksTitle: 'Noch keine Stapel',
  noDecksHint: 'Lege einen Stapel an und füge Karten hinzu.',
  deckRowMeta: (n, fresh) => `${cards(n)}${fresh ? ` · ${fresh} neu` : ''}`,
  deckRowSpoken: (name, n, due) => `${name}, ${cards(n)}, ${due} fällig`,

  renameDeck: 'Stapel umbenennen',
  shareDeck: 'Stapel teilen',
  deleteDeck: 'Stapel löschen',
  deleteDeckTitle: (name) => `${name} löschen?`,
  deleteDeckBody: (n) => `Gelöscht werden: ${cards(n)} samt Lernverlauf. Das lässt sich nicht rückgängig machen.`,
  cancel: 'Abbrechen',
  delete: 'Löschen',
  deckHeaderUnit: (_due, n) => `fällig · ${cards(n)}`,
  deckHeaderSpoken: (due, n) => `${due} fällig, ${cards(n)}`,
  addCard: 'Karte hinzufügen',
  paste: 'Einfügen',
  noCardsTitle: 'Noch keine Karten',
  noCardsHint: 'Karte hinzufügen oder Liste einfügen.',
  searchCards: 'Karten suchen',
  clearSearch: 'Suche löschen',
  searchCount: (shown, total) => `${shown} von ${cards(total)}`,
  noMatchTitle: 'Keine passenden Karten',
  noMatchHint: 'Versuche es mit weniger Buchstaben.',
  chipNew: 'Neu',
  chipDue: 'Fällig',
  chipDays: (d) => `${d} T`,
  dueInSpoken: (d) => `fällig in ${d} ${days(d)}`,
  editCardHint: 'Karte bearbeiten',

  undoLast: 'Letzte Bewertung rückgängig',
  undoneSpoken: 'Letzte Bewertung rückgängig gemacht',
  answerSpoken: (back) => `Antwort: ${back}`,
  sessionDone: 'Sitzung beendet',
  sessionSummary: (reviews, remembered) => `${reviews} ${reviews === 1 ? 'Wiederholung' : 'Wiederholungen'} · ${remembered} gewusst`,
  addCardsToStart: 'Füge Karten hinzu, um zu lernen.',
  back: 'Zurück',
  undo: 'Rückgängig',
  progressSpoken: 'Lernfortschritt',
  progressValue: (pos, total) => `Karte ${pos} von ${total}`,
  frontCaption: 'Vorderseite',
  answerCaption: 'Antwort',
  tapToShow: 'Tippen, um die Antwort zu zeigen',
  showAnswer: 'Antwort zeigen',
  cardSpoken: (front) => `${front}. Tippen, um die Antwort zu zeigen`,
  cardAnsweredSpoken: (front, back) => `${front}. Antwort: ${back}`,
  again: 'Nochmal',
  good: 'Gut',
  easy: 'Leicht',
  againHint: 'Heute',
  intervalHint: (d) => `${d} T`,
  gradeSpoken: (g, d) => (d === null ? `${g}, als Nächstes in dieser Sitzung` : `${g}, als Nächstes in ${d} ${days(d)}`),

  front: 'Vorderseite',
  back_: 'Rückseite',
  frontPlaceholder: 'Frage oder Begriff',
  backPlaceholder: 'Antwort',
  added: (n) => `${n} hinzugefügt`,
  save: 'Speichern',
  deleteCard: 'Karte löschen',
  deleteCardTitle: 'Diese Karte löschen?',
  deleteCardBody: 'Auch der Lernverlauf wird gelöscht.',
  keep: 'Behalten',
  fieldError: (code, max) => {
    switch (code) {
      case 'frontEmpty': return 'Schreibe die Vorderseite der Karte.';
      case 'backEmpty': return 'Schreibe die Rückseite der Karte.';
      case 'frontLong': return `Die Vorderseite muss kürzer als ${max + 1} Zeichen sein.`;
      case 'backLong': return `Die Rückseite muss kürzer als ${max + 1} Zeichen sein.`;
      case 'nameEmpty': return 'Gib dem Stapel einen Namen.';
      default: return `Der Name muss kürzer als ${max + 1} Zeichen sein.`;
    }
  },
  cardLimit: (max) => `Flipdeck fasst bis zu ${max} Karten.`,
  saveCardFailed: 'Karte konnte nicht gespeichert werden.',

  deckName: 'Stapelname',
  deckNamePlaceholder: 'Spanisch, Biologie, Hauptstädte…',
  create: 'Erstellen',
  deckLimit: (max) => `Flipdeck fasst bis zu ${max} Stapel.`,
  saveDeckFailed: 'Stapel konnte nicht gespeichert werden.',

  pasteHeader: 'Eine Karte pro Zeile: Vorderseite - Rückseite',
  pasteSpoken: 'Karten, eine pro Zeile',
  pastePlaceholder: 'hola - hallo\nadiós - tschüss',
  pasteStatus: (ready, dup, skipped) =>
    [`${cards(ready)} bereit`, dup ? `${dup} schon im Stapel` : '', skipped ? `${skipped} ${skipped === 1 ? 'Zeile' : 'Zeilen'} übersprungen` : '']
      .filter(Boolean)
      .join(' · '),
  addN: (n) => (n > 0 ? `${n} hinzufügen` : 'Hinzufügen'),
  previewTitle: 'Vorschau',
  previewMore: (n) => `+ ${n} weitere`,

  studySection: 'Lernen',
  newPerDay: 'Neue Karten pro Tag',
  less: (what) => `Weniger: ${what}`,
  more: (what) => `Mehr: ${what}`,
  aboutSection: 'Info',
  privacy: 'Datenschutz',
  support: 'Support',
  deleteAll: 'Alle Stapel löschen',
  deleteAllTitle: 'Alle Stapel löschen?',
  deleteAllBody: (decks, n) => `Gelöscht werden: ${decks} Stapel und ${cards(n)} samt Lernserie. Das lässt sich nicht rückgängig machen.`,
  deleteAllConfirm: 'Alle löschen',
  footer: (version) => `Flipdeck ${version} · Keine Werbung, kein Konto. Stapel bleiben auf diesem Gerät.`,
};

export default s;
