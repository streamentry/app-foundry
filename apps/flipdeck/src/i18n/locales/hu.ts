import type { Strings } from '../types.ts';

/** Hungarian uses the singular after a number, so no plural forms are needed. */
const cards = (n: number): string => `${n} kártya`;
const days = (n: number): string => `${n} nap`;

const s: Strings = {
  deckTitle: 'Pakli',
  studyTitle: 'Tanulás',
  newDeckTitle: 'Új pakli',
  renameDeckTitle: 'Pakli átnevezése',
  newCardTitle: 'Új kártya',
  editCardTitle: 'Kártya szerkesztése',
  pasteTitle: 'Kártyák beillesztése',
  settingsTitle: 'Beállítások',

  newDeck: 'Új pakli',
  openSettings: 'Beállítások',
  heroSpoken: (n) => `Mára ${cards(n)}`,
  heroUnit: () => 'kártya mára',
  streak: (n) => `${days(n)} egymás után`,
  study: 'Tanulás',
  studyNow: 'Tanulás most',
  nothingDue: 'Mára kész',
  nextStudy: (count, d) => `Következő: ${cards(count)} ${d <= 1 ? 'holnap' : `${days(d)} múlva`}`,
  noDecksTitle: 'Még nincs pakli',
  noDecksHint: 'Hozz létre egy paklit, és adj hozzá kártyákat.',
  deckRowMeta: (n, fresh) => `${cards(n)}${fresh ? ` · ${fresh} új` : ''}`,
  deckRowSpoken: (name, n, due) => `${name}, ${cards(n)}, ismétlendő: ${due}`,

  renameDeck: 'Pakli átnevezése',
  shareDeck: 'Pakli megosztása',
  deleteDeck: 'Pakli törlése',
  deleteDeckTitle: (name) => `Pakli törlése: „${name}”?`,
  deleteDeckBody: (n) => `Törlődik: ${cards(n)} és az ismétlési előzmények. Ez nem vonható vissza.`,
  cancel: 'Mégse',
  delete: 'Törlés',
  deckHeaderUnit: (_due, n) => `ismétlendő · ${cards(n)}`,
  deckHeaderSpoken: (due, n) => `Ismétlendő: ${due}, összesen ${cards(n)}`,
  addCard: 'Kártya hozzáadása',
  paste: 'Beillesztés',
  noCardsTitle: 'Még nincs kártya',
  noCardsHint: 'Adj hozzá egy kártyát, vagy illessz be egy listát.',
  searchCards: 'Kártyák keresése',
  clearSearch: 'Keresés törlése',
  searchCount: (shown, total) => `${shown} / ${total}`,
  noMatchTitle: 'Nincs találat',
  noMatchHint: 'Próbálj kevesebb betűt.',
  chipNew: 'Új',
  chipDue: 'Ma',
  chipDays: (d) => `${d} n`,
  dueInSpoken: (d) => `ismétlés ${days(d)} múlva`,
  editCardHint: 'Kártya szerkesztése',

  undoLast: 'Utolsó értékelés visszavonása',
  undoneSpoken: 'Értékelés visszavonva',
  answerSpoken: (back) => `Válasz: ${back}`,
  sessionDone: 'Kész a gyakorlás',
  sessionSummary: (reviews, remembered) => `${reviews} ismétlés · megjegyezve: ${remembered}`,
  addCardsToStart: 'Adj hozzá kártyákat a kezdéshez.',
  back: 'Vissza',
  undo: 'Visszavonás',
  progressSpoken: 'Tanulás előrehaladása',
  progressValue: (pos, total) => `${pos}. kártya / ${total}`,
  frontCaption: 'Kérdés',
  answerCaption: 'Válasz',
  tapToShow: 'Koppints a válaszhoz',
  showAnswer: 'Válasz mutatása',
  cardSpoken: (front) => `${front}. Koppints a válaszhoz`,
  cardAnsweredSpoken: (front, back) => `${front}. Válasz: ${back}`,
  again: 'Újra',
  good: 'Jó',
  easy: 'Könnyű',
  againHint: 'Most',
  intervalHint: (d) => `${d} n`,
  gradeSpoken: (g, d) => (d === null ? `${g}, legközelebb ebben a körben` : `${g}, legközelebb ${days(d)} múlva`),

  front: 'Előlap',
  back_: 'Hátlap',
  frontPlaceholder: 'Kérdés vagy fogalom',
  backPlaceholder: 'Válasz',
  added: (n) => `Hozzáadva: ${n}`,
  save: 'Mentés',
  deleteCard: 'Kártya törlése',
  deleteCardTitle: 'Törlöd ezt a kártyát?',
  deleteCardBody: 'Az ismétlési előzményei is törlődnek.',
  keep: 'Megtartom',
  fieldError: (code, max) => {
    switch (code) {
      case 'frontEmpty': return 'Írd be az előlapot.';
      case 'backEmpty': return 'Írd be a hátlapot.';
      case 'frontLong': return `Az előlap legfeljebb ${max} karakter lehet.`;
      case 'backLong': return `A hátlap legfeljebb ${max} karakter lehet.`;
      case 'nameEmpty': return 'Adj nevet a paklinak.';
      default: return `A név legfeljebb ${max} karakter lehet.`;
    }
  },
  cardLimit: (max) => `A Flipdeck legfeljebb ${max} kártyát tárol.`,
  saveCardFailed: 'A kártyát nem sikerült menteni.',

  deckName: 'Pakli neve',
  deckNamePlaceholder: 'Spanyol, biológia, fővárosok…',
  create: 'Létrehozás',
  deckLimit: (max) => `A Flipdeck legfeljebb ${max} paklit tárol.`,
  saveDeckFailed: 'A paklit nem sikerült menteni.',

  pasteHeader: 'Soronként egy kártya: előlap - hátlap',
  pasteSpoken: 'Kártyák, soronként egy',
  pastePlaceholder: 'hola - szia\nadiós - viszlát',
  pasteStatus: (ready, dup, skipped) =>
    [`Kész: ${ready}`, dup ? `már a pakliban: ${dup}` : '', skipped ? `kihagyott sor: ${skipped}` : ''].filter(Boolean).join(' · '),
  addN: (n) => (n > 0 ? `Hozzáadás (${n})` : 'Hozzáadás'),
  previewTitle: 'Előnézet',
  previewMore: (n) => `+ még ${n}`,

  studySection: 'Tanulás',
  newPerDay: 'Új kártya naponta',
  less: (what) => `Kevesebb: ${what}`,
  more: (what) => `Több: ${what}`,
  aboutSection: 'Névjegy',
  privacy: 'Adatvédelem',
  support: 'Támogatás',
  deleteAll: 'Minden pakli törlése',
  deleteAllTitle: 'Törlöd az összes paklit?',
  deleteAllBody: (decks, n) => `Törlődik: ${decks} pakli, ${cards(n)} és a tanulási sorozat. Ez nem vonható vissza.`,
  deleteAllConfirm: 'Összes törlése',
  footer: (version) => `Flipdeck ${version} · Reklám és fiók nélkül. A paklik ezen az eszközön maradnak.`,
};

export default s;
