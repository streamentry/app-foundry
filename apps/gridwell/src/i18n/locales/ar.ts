import type { Strings } from '../types.ts';

/** Arabic plural categories: 0 zero, 1 one, 2 two, 3-10 few, 11-99 many, otherwise other. */
const category = (n: number): 'zero' | 'one' | 'two' | 'few' | 'many' | 'other' => {
  const r = n % 100;
  if (n === 0) return 'zero';
  if (n === 1) return 'one';
  if (n === 2) return 'two';
  if (r >= 3 && r <= 10) return 'few';
  if (r >= 11) return 'many';
  return 'other';
};

const forms = (n: number, one: string, two: string, few: string, many: string): string => {
  switch (category(n)) {
    case 'one':
      return one;
    case 'two':
      return two;
    case 'few':
      return `${n} ${few}`;
    default:
      return `${n} ${many}`;
  }
};

const mistakes = (n: number): string => forms(n, 'خطأ واحد', 'خطآن', 'أخطاء', 'خطأً');

const s: Strings = {
  level: { easy: 'سهل', medium: 'متوسط', hard: 'صعب', expert: 'خبير' },
  daily: 'يومي',
  timeLabel: (spoken) => `الوقت ${spoken}`,
  mistakesCount: (n) => (n === 0 ? '0 أخطاء' : mistakes(n)),
  mistakesSpoken: (n) => (n === 0 ? 'لا أخطاء' : mistakes(n)),
  openNewPuzzle: 'بدء لغز جديد',
  closeNewPuzzle: 'إغلاق خيارات اللغز الجديد',
  openSettings: 'الإعدادات والإحصاءات',
  dailyButton: 'يومي',
  dailySpoken: 'العب لغز اليوم',
  newLevelSpoken: (level) => `لغز جديد ${level}`,
  undo: 'تراجع',
  undoSpoken: 'التراجع عن آخر حركة',
  erase: 'مسح',
  eraseSpoken: 'مسح المربع المحدد',
  notes: 'ملاحظات',
  notesOn: 'الملاحظات مفعّلة',
  notesOff: 'الملاحظات متوقفة',
  pause: 'إيقاف مؤقت',
  pauseSpoken: 'إيقاف المؤقت',
  padKey: (digit, notesMode, left) =>
    `${notesMode ? 'ملاحظة' : 'إدخال'} ${digit}، ${left <= 0 ? 'جميعها موضوعة' : `المتبقي ${left}`}`,
  paused: 'متوقف مؤقتًا',
  resume: 'متابعة',
  resumeSpoken: 'متابعة اللغز',
  grid: 'شبكة سودوكو',
  cell: (row, column, value, state, notes) => {
    const names = { given: 'معطى', incorrect: 'غير صحيح', entered: 'مُدخل', empty: 'فارغ' } as const;
    const what = state === 'notes' ? `ملاحظات ${notes.join(' ')}` : names[state];
    return `الصف ${row}، العمود ${column}، ${value ? `${value}، ` : ''}${what}`;
  },
  tapHint: 'اضغط على مربع ثم على رقم.',
  fullButWrong: 'الشبكة ممتلئة لكن هناك تكرار. تحقق من الصفوف والأعمدة والمربعات.',
  solvedIn: (time) => `تم الحل في ${time}`,
  bestFor: (level, time) => `أفضل وقت ${level} ${time}`,
  newBest: 'رقم قياسي جديد',
  newPuzzle: 'لغز جديد',
  newPuzzleSpoken: 'بدء لغز جديد',
  confirmTitle: 'بدء لغز جديد؟',
  confirmBody: 'سيضيع اللغز الحالي ووقته.',
  keepPlaying: 'متابعة اللعب',
  confirmNew: 'لغز جديد',
  duration: (h, m, s) =>
    [
      h ? forms(h, 'ساعة', 'ساعتان', 'ساعات', 'ساعة') : '',
      m ? forms(m, 'دقيقة', 'دقيقتان', 'دقائق', 'دقيقة') : '',
      s ? forms(s, 'ثانية', 'ثانيتان', 'ثوانٍ', 'ثانية') : '',
    ]
      .filter(Boolean)
      .join(' و'),
  zeroSeconds: '0 ثانية',
  settingsTitle: 'الإعدادات',
  statistics: 'الإحصاءات',
  play: 'اللعب',
  about: 'حول',
  solvedCount: (n) => `تم حل ${n}`,
  statsRow: (level, solved, bestSpoken) =>
    `${level}: تم حل ${solved}${bestSpoken ? `، أفضل وقت ${bestSpoken}` : ''}`,
  showMistakes: 'إظهار الأخطاء',
  showMistakesOn: 'تمييز الأرقام الخاطئة عند إدخالها.',
  showMistakesOff: 'تمييز الأرقام المكررة فقط.',
  privacy: 'الخصوصية',
  support: 'الدعم',
  resetStats: 'إعادة ضبط الإحصاءات',
  resetTitle: 'إعادة ضبط الإحصاءات؟',
  resetBody: 'ستُحذف أعداد الألغاز المحلولة وأفضل الأوقات. يبقى اللغز الحالي.',
  cancel: 'إلغاء',
  reset: 'إعادة ضبط',
  footer: 'بلا إعلانات وبلا حساب. كل شيء يبقى على هذا الجهاز.',
};

export default s;
