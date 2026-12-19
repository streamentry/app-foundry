import type { Strings } from '../types.ts';

// Hindi nouns used here (कार्ड, दिन, डेक) do not change form with the count.
const s: Strings = {
  deckTitle: 'डेक',
  studyTitle: 'अभ्यास',
  newDeckTitle: 'नया डेक',
  renameDeckTitle: 'डेक का नाम बदलें',
  newCardTitle: 'नया कार्ड',
  editCardTitle: 'कार्ड संपादित करें',
  pasteTitle: 'कार्ड पेस्ट करें',
  settingsTitle: 'सेटिंग',

  newDeck: 'नया डेक',
  openSettings: 'सेटिंग',
  heroSpoken: (n) => `आज अभ्यास के लिए ${n} कार्ड`,
  heroUnit: () => 'कार्ड अभ्यास के लिए',
  streak: (n) => `लगातार ${n} दिन`,
  study: 'अभ्यास',
  studyNow: 'अभी अभ्यास करें',
  nothingDue: 'आज कुछ बाकी नहीं',
  nextStudy: (count, d) => `अगला: ${count} कार्ड ${d <= 1 ? 'कल' : `${d} दिन में`}`,
  noDecksTitle: 'अभी कोई डेक नहीं',
  noDecksHint: 'डेक बनाएँ और अभ्यास शुरू करने के लिए कार्ड जोड़ें।',
  deckRowMeta: (n, fresh) => `${n} कार्ड${fresh ? ` · ${fresh} नए` : ''}`,
  deckRowSpoken: (name, n, due) => `${name}, ${n} कार्ड, ${due} बाकी`,

  renameDeck: 'डेक का नाम बदलें',
  shareDeck: 'डेक शेयर करें',
  deleteDeck: 'डेक हटाएँ',
  deleteDeckTitle: (name) => `${name} हटाएँ?`,
  deleteDeckBody: (n) => `${n} कार्ड और उनका रिव्यू इतिहास हट जाएगा। इसे पूर्ववत नहीं किया जा सकता।`,
  cancel: 'रद्द करें',
  delete: 'हटाएँ',
  deckHeaderUnit: (_due, n) => `बाकी · ${n} कार्ड`,
  deckHeaderSpoken: (due, n) => `${due} बाकी, ${n} कार्ड`,
  addCard: 'कार्ड जोड़ें',
  paste: 'पेस्ट',
  noCardsTitle: 'अभी कोई कार्ड नहीं',
  noCardsHint: 'कार्ड जोड़ें या सूची पेस्ट करें।',
  searchCards: 'कार्ड खोजें',
  clearSearch: 'खोज साफ़ करें',
  searchCount: (shown, total) => `${total} में से ${shown} कार्ड`,
  noMatchTitle: 'कोई कार्ड नहीं मिला',
  noMatchHint: 'कम अक्षर आज़माएँ।',
  chipNew: 'नया',
  chipDue: 'आज',
  chipDays: (d) => `${d} दिन`,
  dueInSpoken: (d) => `${d} दिन में बाकी`,
  editCardHint: 'कार्ड संपादित करें',

  undoLast: 'पिछली ग्रेडिंग पूर्ववत करें',
  undoneSpoken: 'पिछली ग्रेडिंग पूर्ववत हुई',
  answerSpoken: (back) => `उत्तर: ${back}`,
  sessionDone: 'सत्र पूरा',
  sessionSummary: (reviews, remembered) => `${reviews} रिव्यू · ${remembered} याद`,
  addCardsToStart: 'अभ्यास शुरू करने के लिए कार्ड जोड़ें।',
  back: 'वापस',
  undo: 'पूर्ववत',
  progressSpoken: 'अभ्यास की प्रगति',
  progressValue: (pos, total) => `${total} में से कार्ड ${pos}`,
  frontCaption: 'सामने',
  answerCaption: 'उत्तर',
  tapToShow: 'उत्तर देखने के लिए टैप करें',
  showAnswer: 'उत्तर दिखाएँ',
  cardSpoken: (front) => `${front}। उत्तर देखने के लिए टैप करें`,
  cardAnsweredSpoken: (front, back) => `${front}। उत्तर: ${back}`,
  again: 'फिर से',
  good: 'ठीक',
  easy: 'आसान',
  againHint: 'आज',
  intervalHint: (d) => `${d} दिन`,
  gradeSpoken: (g, d) => (d === null ? `${g}, अगला इसी सत्र में` : `${g}, अगला ${d} दिन में`),

  front: 'सामने',
  back_: 'पीछे',
  frontPlaceholder: 'प्रश्न या शब्द',
  backPlaceholder: 'उत्तर',
  added: (n) => `${n} जोड़े गए`,
  save: 'सेव करें',
  deleteCard: 'कार्ड हटाएँ',
  deleteCardTitle: 'यह कार्ड हटाएँ?',
  deleteCardBody: 'इसका रिव्यू इतिहास भी हट जाएगा।',
  keep: 'रखें',
  fieldError: (code, max) => {
    switch (code) {
      case 'frontEmpty': return 'कार्ड का सामने वाला हिस्सा लिखें।';
      case 'backEmpty': return 'कार्ड का पीछे वाला हिस्सा लिखें।';
      case 'frontLong': return `सामने का पाठ अधिकतम ${max} अक्षर का रखें।`;
      case 'backLong': return `पीछे का पाठ अधिकतम ${max} अक्षर का रखें।`;
      case 'nameEmpty': return 'डेक को एक नाम दें।';
      default: return `नाम अधिकतम ${max} अक्षर का रखें।`;
    }
  },
  cardLimit: (max) => `Flipdeck में अधिकतम ${max} कार्ड रह सकते हैं।`,
  saveCardFailed: 'यह कार्ड सेव नहीं हो सका।',

  deckName: 'डेक का नाम',
  deckNamePlaceholder: 'स्पैनिश, जीव विज्ञान, राजधानियाँ…',
  create: 'बनाएँ',
  deckLimit: (max) => `Flipdeck में अधिकतम ${max} डेक रह सकते हैं।`,
  saveDeckFailed: 'यह डेक सेव नहीं हो सका।',

  pasteHeader: 'हर पंक्ति में एक कार्ड: सामने - पीछे',
  pasteSpoken: 'कार्ड, हर पंक्ति में एक',
  pastePlaceholder: 'hola - नमस्ते\nadiós - अलविदा',
  pasteStatus: (ready, dup, skipped) =>
    [`${ready} कार्ड तैयार`, dup ? `${dup} पहले से डेक में` : '', skipped ? `${skipped} पंक्ति छोड़ी गई` : '']
      .filter(Boolean)
      .join(' · '),
  addN: (n) => (n > 0 ? `${n} जोड़ें` : 'जोड़ें'),
  previewTitle: 'पूर्वावलोकन',
  previewMore: (n) => `+ ${n} और`,

  studySection: 'अभ्यास',
  newPerDay: 'प्रतिदिन नए कार्ड',
  less: (what) => `कम करें: ${what}`,
  more: (what) => `बढ़ाएँ: ${what}`,
  aboutSection: 'परिचय',
  privacy: 'गोपनीयता',
  support: 'सहायता',
  deleteAll: 'सभी डेक हटाएँ',
  deleteAllTitle: 'सभी डेक हटाएँ?',
  deleteAllBody: (decks, n) => `${decks} डेक और ${n} कार्ड, आपकी स्ट्रीक के साथ, हट जाएँगे। इसे पूर्ववत नहीं किया जा सकता।`,
  deleteAllConfirm: 'सभी हटाएँ',
  footer: (version) => `Flipdeck ${version} · कोई विज्ञापन नहीं, कोई खाता नहीं। डेक इसी डिवाइस पर रहते हैं।`,
};

export default s;
