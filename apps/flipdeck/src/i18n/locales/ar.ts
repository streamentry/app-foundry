import type { Strings } from '../types.ts';

// Arabic plural: 1 / 2 / 3-10 / 11-99 / other. The dual uses the genitive form (-ين) next to the digit.
const word = (n: number, one: string, two: string, few: string, many: string): string => {
  if (n === 2) return two;
  const m = n % 100;
  if (m >= 3 && m <= 10) return few;
  if (m >= 11) return many;
  return one;
};
const cardWord = (n: number): string => word(n, 'بطاقة', 'بطاقتين', 'بطاقات', 'بطاقة');
const cards = (n: number): string => `${n} ${cardWord(n)}`;
const days = (n: number): string => `${n} ${word(n, 'يوم', 'يومين', 'أيام', 'يومًا')}`;
const decks = (n: number): string => `${n} ${word(n, 'مجموعة', 'مجموعتين', 'مجموعات', 'مجموعة')}`;
const reviews = (n: number): string => `${n} ${word(n, 'مراجعة', 'مراجعتين', 'مراجعات', 'مراجعة')}`;
const lines = (n: number): string => `${n} ${word(n, 'سطر', 'سطرين', 'أسطر', 'سطرًا')}`;

const s: Strings = {
  deckTitle: 'المجموعة',
  studyTitle: 'الدراسة',
  newDeckTitle: 'مجموعة جديدة',
  renameDeckTitle: 'إعادة تسمية المجموعة',
  newCardTitle: 'بطاقة جديدة',
  editCardTitle: 'تعديل البطاقة',
  pasteTitle: 'لصق البطاقات',
  settingsTitle: 'الإعدادات',

  newDeck: 'مجموعة جديدة',
  openSettings: 'الإعدادات',
  heroSpoken: (n) => `${cards(n)} للدراسة اليوم`,
  heroUnit: (n) => `${cardWord(n)} للدراسة`,
  streak: (n) => `سلسلة ${days(n)}`,
  study: 'ادرس',
  studyNow: 'ادرس الآن',
  nothingDue: 'لا شيء للمراجعة',
  nextStudy: (count, d) => `التالي: ${cards(count)} ${d <= 1 ? 'غدًا' : `بعد ${days(d)}`}`,
  noDecksTitle: 'لا توجد مجموعات بعد',
  noDecksHint: 'أنشئ مجموعة وأضف بطاقات لتبدأ الدراسة.',
  deckRowMeta: (n, fresh) => `${cards(n)}${fresh ? ` · ${fresh} جديدة` : ''}`,
  deckRowSpoken: (name, n, due) => `${name}، ${cards(n)}، ${due} مستحقة`,

  renameDeck: 'إعادة تسمية المجموعة',
  shareDeck: 'مشاركة المجموعة',
  deleteDeck: 'حذف المجموعة',
  deleteDeckTitle: (name) => `حذف ${name}؟`,
  deleteDeckBody: (n) => `سيتم حذف ${cards(n)} وسجل مراجعتها. لا يمكن التراجع عن ذلك.`,
  cancel: 'إلغاء',
  delete: 'حذف',
  deckHeaderUnit: (_due, n) => `مستحقة · ${cards(n)}`,
  deckHeaderSpoken: (due, n) => `${due} مستحقة، ${cards(n)}`,
  addCard: 'إضافة بطاقة',
  paste: 'لصق',
  noCardsTitle: 'لا توجد بطاقات بعد',
  noCardsHint: 'أضف بطاقة أو الصق قائمة.',
  searchCards: 'بحث في البطاقات',
  clearSearch: 'مسح البحث',
  searchCount: (shown, total) => `${shown} من ${cards(total)}`,
  noMatchTitle: 'لا توجد بطاقات مطابقة',
  noMatchHint: 'جرّب أحرفًا أقل.',
  chipNew: 'جديدة',
  chipDue: 'اليوم',
  chipDays: (d) => `${d} يوم`,
  dueInSpoken: (d) => `مستحقة بعد ${days(d)}`,
  editCardHint: 'تعديل البطاقة',

  undoLast: 'التراجع عن آخر تقييم',
  undoneSpoken: 'تم التراجع عن آخر تقييم',
  answerSpoken: (back) => `الإجابة: ${back}`,
  sessionDone: 'انتهت الجلسة',
  sessionSummary: (r, remembered) => `${reviews(r)} · تذكّرت ${remembered}`,
  addCardsToStart: 'أضف بطاقات لتبدأ الدراسة.',
  back: 'رجوع',
  undo: 'تراجع',
  progressSpoken: 'تقدّم الدراسة',
  progressValue: (pos, total) => `بطاقة ${pos} من ${total}`,
  frontCaption: 'الأمام',
  answerCaption: 'الإجابة',
  tapToShow: 'اضغط لإظهار الإجابة',
  showAnswer: 'إظهار الإجابة',
  cardSpoken: (front) => `${front}. اضغط لإظهار الإجابة`,
  cardAnsweredSpoken: (front, back) => `${front}. الإجابة: ${back}`,
  again: 'مرة أخرى',
  good: 'جيد',
  easy: 'سهل',
  againHint: 'اليوم',
  intervalHint: (d) => `${d} يوم`,
  gradeSpoken: (g, d) => (d === null ? `${g}، التالي في هذه الجلسة` : `${g}، التالي بعد ${days(d)}`),

  front: 'الأمام',
  back_: 'الخلف',
  frontPlaceholder: 'سؤال أو مصطلح',
  backPlaceholder: 'الإجابة',
  added: (n) => `تمت إضافة ${n}`,
  save: 'حفظ',
  deleteCard: 'حذف البطاقة',
  deleteCardTitle: 'حذف هذه البطاقة؟',
  deleteCardBody: 'سيُحذف سجل مراجعتها أيضًا.',
  keep: 'إبقاء',
  fieldError: (code, max) => {
    switch (code) {
      case 'frontEmpty': return 'اكتب الوجه الأمامي للبطاقة.';
      case 'backEmpty': return 'اكتب الوجه الخلفي للبطاقة.';
      case 'frontLong': return `اجعل الأمام ${max} حرفًا أو أقل.`;
      case 'backLong': return `اجعل الخلف ${max} حرفًا أو أقل.`;
      case 'nameEmpty': return 'أعطِ المجموعة اسمًا.';
      default: return `اجعل الاسم ${max} حرفًا أو أقل.`;
    }
  },
  cardLimit: (max) => `يتسع Flipdeck لما يصل إلى ${max} بطاقة.`,
  saveCardFailed: 'تعذّر حفظ هذه البطاقة.',

  deckName: 'اسم المجموعة',
  deckNamePlaceholder: 'إسبانية، أحياء، عواصم…',
  create: 'إنشاء',
  deckLimit: (max) => `يتسع Flipdeck لما يصل إلى ${max} مجموعة.`,
  saveDeckFailed: 'تعذّر حفظ هذه المجموعة.',

  pasteHeader: 'بطاقة في كل سطر: الأمام - الخلف',
  pasteSpoken: 'البطاقات، بطاقة في كل سطر',
  pastePlaceholder: 'hola - مرحبًا\nadiós - وداعًا',
  pasteStatus: (ready, dup, skipped) =>
    [`${cards(ready)} جاهزة`, dup ? `${dup} موجودة في المجموعة` : '', skipped ? `تم تخطي ${lines(skipped)}` : '']
      .filter(Boolean)
      .join(' · '),
  addN: (n) => (n > 0 ? `إضافة ${n}` : 'إضافة'),
  previewTitle: 'معاينة',
  previewMore: (n) => `+ ${n} أخرى`,

  studySection: 'الدراسة',
  newPerDay: 'بطاقات جديدة يوميًا',
  less: (what) => `أقل: ${what}`,
  more: (what) => `أكثر: ${what}`,
  aboutSection: 'حول',
  privacy: 'الخصوصية',
  support: 'الدعم',
  deleteAll: 'حذف كل المجموعات',
  deleteAllTitle: 'حذف كل المجموعات؟',
  deleteAllBody: (d, n) => `سيتم حذف ${decks(d)} و${cards(n)} مع سلسلة دراستك. لا يمكن التراجع عن ذلك.`,
  deleteAllConfirm: 'حذف الكل',
  footer: (version) => `Flipdeck ${version} · بلا إعلانات ولا حساب. تبقى المجموعات على هذا الجهاز.`,
};

export default s;
