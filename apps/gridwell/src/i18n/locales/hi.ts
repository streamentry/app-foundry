import type { Strings } from '../types.ts';

/** Hindi treats 0 and 1 as singular. */
const mistakes = (n: number): string => (n <= 1 ? `${n} गलती` : `${n} गलतियाँ`);

const s: Strings = {
  level: { easy: 'आसान', medium: 'मध्यम', hard: 'कठिन', expert: 'विशेषज्ञ' },
  daily: 'दैनिक',
  timeLabel: (spoken) => `समय ${spoken}`,
  mistakesCount: (n) => mistakes(n),
  mistakesSpoken: (n) => (n === 0 ? 'कोई गलती नहीं' : mistakes(n)),
  openNewPuzzle: 'नई पहेली शुरू करें',
  closeNewPuzzle: 'नई पहेली के विकल्प बंद करें',
  openSettings: 'सेटिंग और आँकड़े',
  dailyButton: 'दैनिक',
  dailySpoken: 'आज की दैनिक पहेली खेलें',
  newLevelSpoken: (level) => `नई ${level} पहेली`,
  undo: 'पूर्ववत',
  undoSpoken: 'आखिरी चाल पूर्ववत करें',
  erase: 'मिटाएँ',
  eraseSpoken: 'चुना हुआ खाना मिटाएँ',
  notes: 'नोट्स',
  notesOn: 'नोट्स चालू',
  notesOff: 'नोट्स बंद',
  pause: 'रोकें',
  pauseSpoken: 'टाइमर रोकें',
  padKey: (digit, notesMode, left) =>
    `${notesMode ? 'नोट' : 'भरें'} ${digit}, ${left <= 0 ? 'सभी भरे जा चुके' : `${left} बाकी`}`,
  paused: 'रुका हुआ',
  resume: 'जारी रखें',
  resumeSpoken: 'पहेली जारी रखें',
  grid: 'सुडोकू ग्रिड',
  cell: (row, column, value, state, notes) => {
    const names = { given: 'दिया हुआ', incorrect: 'गलत', entered: 'भरा हुआ', empty: 'खाली' } as const;
    const what = state === 'notes' ? `नोट्स ${notes.join(' ')}` : names[state];
    return `पंक्ति ${row}, स्तंभ ${column}, ${value ? `${value}, ` : ''}${what}`;
  },
  tapHint: 'किसी खाने पर टैप करें, फिर संख्या चुनें।',
  fullButWrong: 'ग्रिड भर गया है, पर कुछ संख्याएँ दोहराई गई हैं। पंक्तियाँ, स्तंभ और बॉक्स जाँचें।',
  solvedIn: (time) => `${time} में हल हुई`,
  bestFor: (level, time) => `${level} में सर्वश्रेष्ठ ${time}`,
  newBest: 'नया रिकॉर्ड',
  newPuzzle: 'नई पहेली',
  newPuzzleSpoken: 'नई पहेली शुरू करें',
  confirmTitle: 'नई पहेली शुरू करें?',
  confirmBody: 'आपकी मौजूदा पहेली और उसका समय खो जाएगा।',
  keepPlaying: 'खेलते रहें',
  confirmNew: 'नई पहेली',
  duration: (h, m, s) =>
    [h ? `${h} घंटा` : '', m ? `${m} मिनट` : '', s ? `${s} सेकंड` : ''].filter(Boolean).join(' '),
  zeroSeconds: '0 सेकंड',
  settingsTitle: 'सेटिंग',
  statistics: 'आँकड़े',
  play: 'खेल',
  about: 'परिचय',
  solvedCount: (n) => `${n} हल`,
  statsRow: (level, solved, bestSpoken) =>
    `${level}: ${solved} हल${bestSpoken ? `, सर्वश्रेष्ठ समय ${bestSpoken}` : ''}`,
  showMistakes: 'गलतियाँ दिखाएँ',
  showMistakesOn: 'संख्या भरते ही गलत संख्याएँ चिह्नित करें।',
  showMistakesOff: 'केवल दोहराई गई संख्याएँ चिह्नित होती हैं।',
  privacy: 'गोपनीयता',
  support: 'सहायता',
  resetStats: 'आँकड़े रीसेट करें',
  resetTitle: 'आँकड़े रीसेट करें?',
  resetBody: 'हल की गई पहेलियों की संख्या और सर्वश्रेष्ठ समय मिट जाएँगे। मौजूदा पहेली बनी रहेगी।',
  cancel: 'रद्द करें',
  reset: 'रीसेट',
  footer: 'कोई विज्ञापन नहीं, कोई खाता नहीं। आपके गेम इसी डिवाइस पर रहते हैं।',
};

export default s;
