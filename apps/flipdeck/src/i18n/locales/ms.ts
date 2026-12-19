import type { Strings } from '../types.ts';

// Malay has no plural marking after a number.
const cards = (n: number): string => `${n} kad`;

const s: Strings = {
  deckTitle: 'Dek',
  studyTitle: 'Belajar',
  newDeckTitle: 'Dek baharu',
  renameDeckTitle: 'Namakan semula dek',
  newCardTitle: 'Kad baharu',
  editCardTitle: 'Edit kad',
  pasteTitle: 'Tampal kad',
  settingsTitle: 'Tetapan',

  newDeck: 'Dek baharu',
  openSettings: 'Tetapan',
  heroSpoken: (n) => `${cards(n)} untuk dipelajari hari ini`,
  heroUnit: () => 'kad untuk dipelajari',
  streak: (n) => `${n} hari berturut-turut`,
  study: 'Belajar',
  studyNow: 'Belajar sekarang',
  nothingDue: 'Tiada yang perlu diulang',
  nextStudy: (count, d) => `Seterusnya: ${cards(count)} ${d <= 1 ? 'esok' : `${d} hari lagi`}`,
  noDecksTitle: 'Belum ada dek',
  noDecksHint: 'Cipta dek dan tambah kad untuk mula belajar.',
  deckRowMeta: (n, fresh) => `${cards(n)}${fresh ? ` · ${fresh} baharu` : ''}`,
  deckRowSpoken: (name, n, due) => `${name}, ${cards(n)}, ${due} perlu diulang`,

  renameDeck: 'Namakan semula dek',
  shareDeck: 'Kongsi dek',
  deleteDeck: 'Padam dek',
  deleteDeckTitle: (name) => `Padam ${name}?`,
  deleteDeckBody: (n) => `${cards(n)} dan sejarah ulang kajinya akan dipadam. Tindakan ini tidak boleh dibatalkan.`,
  cancel: 'Batal',
  delete: 'Padam',
  deckHeaderUnit: (_due, n) => `perlu diulang · ${cards(n)}`,
  deckHeaderSpoken: (due, n) => `${due} perlu diulang, ${cards(n)}`,
  addCard: 'Tambah kad',
  paste: 'Tampal',
  noCardsTitle: 'Belum ada kad',
  noCardsHint: 'Tambah kad atau tampal senarai.',
  searchCards: 'Cari kad',
  clearSearch: 'Kosongkan carian',
  searchCount: (shown, total) => `${shown} daripada ${cards(total)}`,
  noMatchTitle: 'Tiada kad sepadan',
  noMatchHint: 'Cuba kurangkan huruf.',
  chipNew: 'Baharu',
  chipDue: 'Hari ini',
  chipDays: (d) => `${d} h`,
  dueInSpoken: (d) => `${d} hari lagi`,
  editCardHint: 'Edit kad',

  undoLast: 'Buat asal gred terakhir',
  undoneSpoken: 'Gred terakhir dibuat asal',
  answerSpoken: (back) => `Jawapan: ${back}`,
  sessionDone: 'Sesi tamat',
  sessionSummary: (reviews, remembered) => `${reviews} ulang kaji · ${remembered} diingati`,
  addCardsToStart: 'Tambah kad untuk mula belajar.',
  back: 'Kembali',
  undo: 'Buat asal',
  progressSpoken: 'Kemajuan belajar',
  progressValue: (pos, total) => `Kad ${pos} daripada ${total}`,
  frontCaption: 'Depan',
  answerCaption: 'Jawapan',
  tapToShow: 'Ketik untuk lihat jawapan',
  showAnswer: 'Tunjuk jawapan',
  cardSpoken: (front) => `${front}. Ketik untuk lihat jawapan`,
  cardAnsweredSpoken: (front, back) => `${front}. Jawapan: ${back}`,
  again: 'Lagi',
  good: 'Bagus',
  easy: 'Mudah',
  againHint: 'Hari ini',
  intervalHint: (d) => `${d} h`,
  gradeSpoken: (g, d) => (d === null ? `${g}, muncul semula dalam sesi ini` : `${g}, seterusnya ${d} hari lagi`),

  front: 'Depan',
  back_: 'Belakang',
  frontPlaceholder: 'Soalan atau istilah',
  backPlaceholder: 'Jawapan',
  added: (n) => `${n} ditambah`,
  save: 'Simpan',
  deleteCard: 'Padam kad',
  deleteCardTitle: 'Padam kad ini?',
  deleteCardBody: 'Sejarah ulang kajinya turut dipadam.',
  keep: 'Kekalkan',
  fieldError: (code, max) => {
    switch (code) {
      case 'frontEmpty': return 'Tulis bahagian depan kad.';
      case 'backEmpty': return 'Tulis bahagian belakang kad.';
      case 'frontLong': return `Bahagian depan maksimum ${max} aksara.`;
      case 'backLong': return `Bahagian belakang maksimum ${max} aksara.`;
      case 'nameEmpty': return 'Beri nama kepada dek.';
      default: return `Nama maksimum ${max} aksara.`;
    }
  },
  cardLimit: (max) => `Flipdeck menampung sehingga ${max} kad.`,
  saveCardFailed: 'Kad tidak dapat disimpan.',

  deckName: 'Nama dek',
  deckNamePlaceholder: 'Sepanyol, biologi, ibu negara…',
  create: 'Cipta',
  deckLimit: (max) => `Flipdeck menampung sehingga ${max} dek.`,
  saveDeckFailed: 'Dek tidak dapat disimpan.',

  pasteHeader: 'Satu kad setiap baris: depan - belakang',
  pasteSpoken: 'Kad, satu setiap baris',
  pastePlaceholder: 'hola - helo\nadiós - selamat tinggal',
  pasteStatus: (ready, dup, skipped) =>
    [`${cards(ready)} sedia`, dup ? `${dup} sudah ada dalam dek` : '', skipped ? `${skipped} baris dilangkau` : '']
      .filter(Boolean)
      .join(' · '),
  addN: (n) => (n > 0 ? `Tambah ${n}` : 'Tambah'),
  previewTitle: 'Pratonton',
  previewMore: (n) => `+ ${n} lagi`,

  studySection: 'Belajar',
  newPerDay: 'Kad baharu sehari',
  less: (what) => `Kurang: ${what}`,
  more: (what) => `Lebih: ${what}`,
  aboutSection: 'Perihal',
  privacy: 'Privasi',
  support: 'Sokongan',
  deleteAll: 'Padam semua dek',
  deleteAllTitle: 'Padam semua dek?',
  deleteAllBody: (decks, n) =>
    `${decks} dek dan ${cards(n)} akan dipadam, termasuk rentetan belajar anda. Tindakan ini tidak boleh dibatalkan.`,
  deleteAllConfirm: 'Padam semua',
  footer: (version) => `Flipdeck ${version} · Tiada iklan, tiada akaun. Dek kekal pada peranti ini.`,
};

export default s;
