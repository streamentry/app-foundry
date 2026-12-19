import type { Strings } from '../types.ts';

// Hebrew: singular / plural (dual not used). The digit always stays in the phrase.
const cards = (n: number): string => `${n} ${n === 1 ? 'כרטיסייה' : 'כרטיסיות'}`;
const days = (n: number): string => `${n} ${n === 1 ? 'יום' : 'ימים'}`;
const decks = (n: number): string => `${n} ${n === 1 ? 'חפיסה' : 'חפיסות'}`;

const s: Strings = {
  deckTitle: 'חפיסה',
  studyTitle: 'לימוד',
  newDeckTitle: 'חפיסה חדשה',
  renameDeckTitle: 'שינוי שם החפיסה',
  newCardTitle: 'כרטיסייה חדשה',
  editCardTitle: 'עריכת כרטיסייה',
  pasteTitle: 'הדבקת כרטיסיות',
  settingsTitle: 'הגדרות',

  newDeck: 'חפיסה חדשה',
  openSettings: 'הגדרות',
  heroSpoken: (n) => `${cards(n)} ללמוד היום`,
  heroUnit: (n) => `${n === 1 ? 'כרטיסייה' : 'כרטיסיות'} ללמוד`,
  streak: (n) => `${days(n)} ברצף`,
  study: 'ללמוד',
  studyNow: 'ללמוד עכשיו',
  nothingDue: 'אין מה ללמוד',
  nextStudy: (count, d) => `הבא: ${cards(count)} ${d <= 1 ? 'מחר' : `בעוד ${days(d)}`}`,
  noDecksTitle: 'אין חפיסות עדיין',
  noDecksHint: 'צרו חפיסה והוסיפו כרטיסיות כדי להתחיל ללמוד.',
  deckRowMeta: (n, fresh) => `${cards(n)}${fresh ? ` · ${fresh} חדשות` : ''}`,
  deckRowSpoken: (name, n, due) => `${name}, ${cards(n)}, ${due} ללמוד`,

  renameDeck: 'שינוי שם החפיסה',
  shareDeck: 'שיתוף החפיסה',
  deleteDeck: 'מחיקת החפיסה',
  deleteDeckTitle: (name) => `למחוק את ${name}?`,
  deleteDeckBody: (n) => `${cards(n)} והיסטוריית החזרות שלהן יימחקו. אי אפשר לבטל פעולה זו.`,
  cancel: 'ביטול',
  delete: 'מחיקה',
  deckHeaderUnit: (_due, n) => `ללמוד · ${cards(n)}`,
  deckHeaderSpoken: (due, n) => `${due} ללמוד, ${cards(n)}`,
  addCard: 'הוספת כרטיסייה',
  paste: 'הדבקה',
  noCardsTitle: 'אין כרטיסיות עדיין',
  noCardsHint: 'הוסיפו כרטיסייה או הדביקו רשימה.',
  searchCards: 'חיפוש כרטיסיות',
  clearSearch: 'ניקוי החיפוש',
  searchCount: (shown, total) => `${shown} מתוך ${cards(total)}`,
  noMatchTitle: 'לא נמצאו כרטיסיות',
  noMatchHint: 'נסו פחות אותיות.',
  chipNew: 'חדשה',
  chipDue: 'להיום',
  chipDays: (d) => `${d} י׳`,
  dueInSpoken: (d) => `בעוד ${days(d)}`,
  editCardHint: 'עריכת כרטיסייה',

  undoLast: 'ביטול הדירוג האחרון',
  undoneSpoken: 'הדירוג האחרון בוטל',
  answerSpoken: (back) => `תשובה: ${back}`,
  sessionDone: 'הסשן הסתיים',
  sessionSummary: (reviews, remembered) => `${reviews} ${reviews === 1 ? 'חזרה' : 'חזרות'} · ${remembered} זכורות`,
  addCardsToStart: 'הוסיפו כרטיסיות כדי להתחיל ללמוד.',
  back: 'חזרה',
  undo: 'ביטול',
  progressSpoken: 'התקדמות הלימוד',
  progressValue: (pos, total) => `כרטיסייה ${pos} מתוך ${total}`,
  frontCaption: 'חזית',
  answerCaption: 'תשובה',
  tapToShow: 'הקישו כדי להציג את התשובה',
  showAnswer: 'הצגת תשובה',
  cardSpoken: (front) => `${front}. הקישו כדי להציג את התשובה`,
  cardAnsweredSpoken: (front, back) => `${front}. תשובה: ${back}`,
  again: 'שוב',
  good: 'טוב',
  easy: 'קל',
  againHint: 'היום',
  intervalHint: (d) => `${d} י׳`,
  gradeSpoken: (g, d) => (d === null ? `${g}, הבא בסשן הזה` : `${g}, הבא בעוד ${days(d)}`),

  front: 'חזית',
  back_: 'גב',
  frontPlaceholder: 'שאלה או מונח',
  backPlaceholder: 'תשובה',
  added: (n) => `${n} נוספו`,
  save: 'שמירה',
  deleteCard: 'מחיקת כרטיסייה',
  deleteCardTitle: 'למחוק את הכרטיסייה?',
  deleteCardBody: 'היסטוריית החזרות שלה תימחק גם היא.',
  keep: 'השארה',
  fieldError: (code, max) => {
    switch (code) {
      case 'frontEmpty': return 'כתבו את חזית הכרטיסייה.';
      case 'backEmpty': return 'כתבו את גב הכרטיסייה.';
      case 'frontLong': return `החזית יכולה להכיל עד ${max} תווים.`;
      case 'backLong': return `הגב יכול להכיל עד ${max} תווים.`;
      case 'nameEmpty': return 'תנו שם לחפיסה.';
      default: return `השם יכול להכיל עד ${max} תווים.`;
    }
  },
  cardLimit: (max) => `Flipdeck מכילה עד ${max} כרטיסיות.`,
  saveCardFailed: 'לא ניתן לשמור את הכרטיסייה.',

  deckName: 'שם החפיסה',
  deckNamePlaceholder: 'ספרדית, ביולוגיה, בירות…',
  create: 'יצירה',
  deckLimit: (max) => `Flipdeck מכילה עד ${max} חפיסות.`,
  saveDeckFailed: 'לא ניתן לשמור את החפיסה.',

  pasteHeader: 'כרטיסייה בכל שורה: חזית - גב',
  pasteSpoken: 'כרטיסיות, אחת בכל שורה',
  pastePlaceholder: 'hola - שלום\nadiós - להתראות',
  pasteStatus: (ready, dup, skipped) =>
    [`${cards(ready)} מוכנות`, dup ? `${dup} כבר בחפיסה` : '', skipped ? `${skipped} ${skipped === 1 ? 'שורה' : 'שורות'} דולגו` : '']
      .filter(Boolean)
      .join(' · '),
  addN: (n) => (n > 0 ? `הוספת ${n}` : 'הוספה'),
  previewTitle: 'תצוגה מקדימה',
  previewMore: (n) => `+ ${n} נוספות`,

  studySection: 'לימוד',
  newPerDay: 'כרטיסיות חדשות ליום',
  less: (what) => `פחות: ${what}`,
  more: (what) => `יותר: ${what}`,
  aboutSection: 'אודות',
  privacy: 'פרטיות',
  support: 'תמיכה',
  deleteAll: 'מחיקת כל החפיסות',
  deleteAllTitle: 'למחוק את כל החפיסות?',
  deleteAllBody: (d, n) => `${decks(d)} ו-${cards(n)} יימחקו, יחד עם רצף הלימוד. אי אפשר לבטל פעולה זו.`,
  deleteAllConfirm: 'מחיקת הכול',
  footer: (version) => `Flipdeck ${version} · בלי פרסומות ובלי חשבון. החפיסות נשארות במכשיר הזה.`,
};

export default s;
