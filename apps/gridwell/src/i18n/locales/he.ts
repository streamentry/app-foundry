import type { Strings } from '../types.ts';

const mistakes = (n: number): string => (n === 1 ? 'טעות אחת' : `${n} טעויות`);

const part = (n: number, one: string, two: string, many: string): string =>
  n === 1 ? one : n === 2 ? two : `${n} ${many}`;

const s: Strings = {
  level: { easy: 'קל', medium: 'בינוני', hard: 'קשה', expert: 'מומחה' },
  daily: 'יומי',
  timeLabel: (spoken) => `זמן ${spoken}`,
  mistakesCount: (n) => mistakes(n),
  mistakesSpoken: (n) => (n === 0 ? 'אין טעויות' : mistakes(n)),
  openNewPuzzle: 'התחלת חידה חדשה',
  closeNewPuzzle: 'סגירת אפשרויות חידה חדשה',
  openSettings: 'הגדרות וסטטיסטיקה',
  dailyButton: 'יומית',
  dailySpoken: 'משחק החידה היומית של היום',
  newLevelSpoken: (level) => `חידה חדשה ברמה ${level}`,
  undo: 'ביטול',
  undoSpoken: 'ביטול המהלך האחרון',
  erase: 'מחיקה',
  eraseSpoken: 'מחיקת התא שנבחר',
  notes: 'הערות',
  notesOn: 'הערות פועלות',
  notesOff: 'הערות כבויות',
  pause: 'השהיה',
  pauseSpoken: 'השהיית הטיימר',
  padKey: (digit, notesMode, left) =>
    `${notesMode ? 'הערה' : 'הזנת'} ${digit}, ${left <= 0 ? 'כולם הוצבו' : `נותרו ${left}`}`,
  paused: 'מושהה',
  resume: 'המשך',
  resumeSpoken: 'המשך החידה',
  grid: 'לוח סודוקו',
  cell: (row, column, value, state, notes) => {
    const names = { given: 'נתון', incorrect: 'שגוי', entered: 'הוזן', empty: 'ריק' } as const;
    const what = state === 'notes' ? `הערות ${notes.join(' ')}` : names[state];
    return `שורה ${row}, עמודה ${column}, ${value ? `${value}, ` : ''}${what}`;
  },
  tapHint: 'הקש על תא ואז על מספר.',
  fullButWrong: 'הלוח מלא אבל יש חזרות. בדוק שורות, עמודות ותיבות.',
  solvedIn: (time) => `נפתר ב-${time}`,
  bestFor: (level, time) => `שיא ברמה ${level}: ${time}`,
  newBest: 'שיא חדש',
  newPuzzle: 'חידה חדשה',
  newPuzzleSpoken: 'התחלת חידה חדשה',
  confirmTitle: 'להתחיל חידה חדשה?',
  confirmBody: 'החידה הנוכחית והזמן שלה יאבדו.',
  keepPlaying: 'להמשיך לשחק',
  confirmNew: 'חידה חדשה',
  duration: (h, m, s) =>
    [
      h ? part(h, 'שעה', 'שעתיים', 'שעות') : '',
      m ? part(m, 'דקה', 'שתי דקות', 'דקות') : '',
      s ? part(s, 'שנייה', 'שתי שניות', 'שניות') : '',
    ]
      .filter(Boolean)
      .join(', '),
  zeroSeconds: '0 שניות',
  settingsTitle: 'הגדרות',
  statistics: 'סטטיסטיקה',
  play: 'משחק',
  about: 'אודות',
  solvedCount: (n) => `נפתרו ${n}`,
  statsRow: (level, solved, bestSpoken) =>
    `${level}: נפתרו ${solved}${bestSpoken ? `, זמן שיא ${bestSpoken}` : ''}`,
  showMistakes: 'הצגת טעויות',
  showMistakesOn: 'סימון מספרים שגויים בזמן ההזנה.',
  showMistakesOff: 'מסומנים רק מספרים שחוזרים.',
  privacy: 'פרטיות',
  support: 'תמיכה',
  resetStats: 'איפוס סטטיסטיקה',
  resetTitle: 'לאפס את הסטטיסטיקה?',
  resetBody: 'מספרי הפתרונות וזמני השיא יימחקו. החידה הנוכחית תישאר.',
  cancel: 'ביטול',
  reset: 'איפוס',
  footer: 'בלי פרסומות ובלי חשבון. המשחקים שלך נשארים במכשיר הזה.',
};

export default s;
