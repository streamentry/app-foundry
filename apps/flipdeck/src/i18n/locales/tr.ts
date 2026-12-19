import type { Strings } from '../types.ts';

// Turkish nouns stay singular after a number.
const cards = (n: number): string => `${n} kart`;

const s: Strings = {
  deckTitle: 'Deste',
  studyTitle: 'Çalışma',
  newDeckTitle: 'Yeni deste',
  renameDeckTitle: 'Desteyi yeniden adlandır',
  newCardTitle: 'Yeni kart',
  editCardTitle: 'Kartı düzenle',
  pasteTitle: 'Kart yapıştır',
  settingsTitle: 'Ayarlar',

  newDeck: 'Yeni deste',
  openSettings: 'Ayarlar',
  heroSpoken: (n) => `Bugün çalışılacak ${cards(n)}`,
  heroUnit: () => 'kart çalışılacak',
  streak: (n) => `${n} gün üst üste`,
  study: 'Çalış',
  studyNow: 'Şimdi çalış',
  nothingDue: 'Bekleyen yok',
  nextStudy: (count, d) => `Sıradaki: ${d <= 1 ? 'yarın' : `${d} gün sonra`} ${cards(count)}`,
  noDecksTitle: 'Henüz deste yok',
  noDecksHint: 'Bir deste oluştur ve çalışmak için kart ekle.',
  deckRowMeta: (n, fresh) => `${cards(n)}${fresh ? ` · ${fresh} yeni` : ''}`,
  deckRowSpoken: (name, n, due) => `${name}, ${cards(n)}, ${due} tekrar bekliyor`,

  renameDeck: 'Desteyi yeniden adlandır',
  shareDeck: 'Desteyi paylaş',
  deleteDeck: 'Desteyi sil',
  deleteDeckTitle: (name) => `${name} silinsin mi?`,
  deleteDeckBody: (n) => `${cards(n)} ve tekrar geçmişi silinecek. Bu işlem geri alınamaz.`,
  cancel: 'Vazgeç',
  delete: 'Sil',
  deckHeaderUnit: (_due, n) => `tekrar · ${cards(n)}`,
  deckHeaderSpoken: (due, n) => `${due} tekrar, ${cards(n)}`,
  addCard: 'Kart ekle',
  paste: 'Yapıştır',
  noCardsTitle: 'Henüz kart yok',
  noCardsHint: 'Bir kart ekle ya da liste yapıştır.',
  searchCards: 'Kart ara',
  clearSearch: 'Aramayı temizle',
  searchCount: (shown, total) => `${total} karttan ${shown}`,
  noMatchTitle: 'Eşleşen kart yok',
  noMatchHint: 'Daha az harf dene.',
  chipNew: 'Yeni',
  chipDue: 'Bugün',
  chipDays: (d) => `${d} gün`,
  dueInSpoken: (d) => `${d} gün sonra`,
  editCardHint: 'Kartı düzenle',

  undoLast: 'Son puanı geri al',
  undoneSpoken: 'Son puan geri alındı',
  answerSpoken: (back) => `Cevap: ${back}`,
  sessionDone: 'Oturum bitti',
  sessionSummary: (reviews, remembered) => `${reviews} tekrar · ${remembered} hatırlandı`,
  addCardsToStart: 'Çalışmaya başlamak için kart ekle.',
  back: 'Geri',
  undo: 'Geri al',
  progressSpoken: 'Çalışma ilerlemesi',
  progressValue: (pos, total) => `Kart ${pos} / ${total}`,
  frontCaption: 'Ön yüz',
  answerCaption: 'Cevap',
  tapToShow: 'Cevabı görmek için dokun',
  showAnswer: 'Cevabı göster',
  cardSpoken: (front) => `${front}. Cevabı görmek için dokun`,
  cardAnsweredSpoken: (front, back) => `${front}. Cevap: ${back}`,
  again: 'Tekrar',
  good: 'İyi',
  easy: 'Kolay',
  againHint: 'Bugün',
  intervalHint: (d) => `${d} gün`,
  gradeSpoken: (g, d) => (d === null ? `${g}, bu oturumda tekrar gelir` : `${g}, sıradaki ${d} gün sonra`),

  front: 'Ön yüz',
  back_: 'Arka yüz',
  frontPlaceholder: 'Soru veya terim',
  backPlaceholder: 'Cevap',
  added: (n) => `${n} eklendi`,
  save: 'Kaydet',
  deleteCard: 'Kartı sil',
  deleteCardTitle: 'Bu kart silinsin mi?',
  deleteCardBody: 'Tekrar geçmişi de silinir.',
  keep: 'Kalsın',
  fieldError: (code, max) => {
    switch (code) {
      case 'frontEmpty': return 'Kartın ön yüzünü yaz.';
      case 'backEmpty': return 'Kartın arka yüzünü yaz.';
      case 'frontLong': return `Ön yüz en fazla ${max} karakter olabilir.`;
      case 'backLong': return `Arka yüz en fazla ${max} karakter olabilir.`;
      case 'nameEmpty': return 'Desteye bir ad ver.';
      default: return `Ad en fazla ${max} karakter olabilir.`;
    }
  },
  cardLimit: (max) => `Flipdeck en fazla ${max} kart tutar.`,
  saveCardFailed: 'Kart kaydedilemedi.',

  deckName: 'Deste adı',
  deckNamePlaceholder: 'İspanyolca, biyoloji, başkentler…',
  create: 'Oluştur',
  deckLimit: (max) => `Flipdeck en fazla ${max} deste tutar.`,
  saveDeckFailed: 'Deste kaydedilemedi.',

  pasteHeader: 'Satır başına bir kart: ön - arka',
  pasteSpoken: 'Kartlar, satır başına bir',
  pastePlaceholder: 'hola - merhaba\nadiós - hoşça kal',
  pasteStatus: (ready, dup, skipped) =>
    [`${ready} kart hazır`, dup ? `${dup} zaten destede` : '', skipped ? `${skipped} satır atlandı` : '']
      .filter(Boolean)
      .join(' · '),
  addN: (n) => (n > 0 ? `${n} ekle` : 'Ekle'),
  previewTitle: 'Önizleme',
  previewMore: (n) => `+ ${n} tane daha`,

  studySection: 'Çalışma',
  newPerDay: 'Günlük yeni kart',
  less: (what) => `Azalt: ${what}`,
  more: (what) => `Artır: ${what}`,
  aboutSection: 'Hakkında',
  privacy: 'Gizlilik',
  support: 'Destek',
  deleteAll: 'Tüm desteleri sil',
  deleteAllTitle: 'Tüm desteler silinsin mi?',
  deleteAllBody: (decks, n) =>
    `${decks} deste ve ${cards(n)}, çalışma serinle birlikte silinecek. Bu işlem geri alınamaz.`,
  deleteAllConfirm: 'Tümünü sil',
  footer: (version) => `Flipdeck ${version} · Reklam ve hesap yok. Desteler bu cihazda kalır.`,
};

export default s;
