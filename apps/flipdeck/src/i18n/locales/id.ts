import type { Strings } from '../types.ts';

// Indonesian has no plural marking after a number.
const cards = (n: number): string => `${n} kartu`;

const s: Strings = {
  deckTitle: 'Dek',
  studyTitle: 'Belajar',
  newDeckTitle: 'Dek baru',
  renameDeckTitle: 'Ganti nama dek',
  newCardTitle: 'Kartu baru',
  editCardTitle: 'Edit kartu',
  pasteTitle: 'Tempel kartu',
  settingsTitle: 'Pengaturan',

  newDeck: 'Dek baru',
  openSettings: 'Pengaturan',
  heroSpoken: (n) => `${cards(n)} untuk dipelajari hari ini`,
  heroUnit: () => 'kartu untuk dipelajari',
  streak: (n) => `${n} hari berturut-turut`,
  study: 'Belajar',
  studyNow: 'Belajar sekarang',
  nothingDue: 'Tidak ada yang perlu diulang',
  nextStudy: (count, d) => `Berikutnya: ${cards(count)} ${d <= 1 ? 'besok' : `${d} hari lagi`}`,
  noDecksTitle: 'Belum ada dek',
  noDecksHint: 'Buat dek dan tambahkan kartu untuk mulai belajar.',
  deckRowMeta: (n, fresh) => `${cards(n)}${fresh ? ` · ${fresh} baru` : ''}`,
  deckRowSpoken: (name, n, due) => `${name}, ${cards(n)}, ${due} perlu diulang`,

  renameDeck: 'Ganti nama dek',
  shareDeck: 'Bagikan dek',
  deleteDeck: 'Hapus dek',
  deleteDeckTitle: (name) => `Hapus ${name}?`,
  deleteDeckBody: (n) => `${cards(n)} dan riwayat ulangannya akan dihapus. Tindakan ini tidak dapat dibatalkan.`,
  cancel: 'Batal',
  delete: 'Hapus',
  deckHeaderUnit: (_due, n) => `perlu diulang · ${cards(n)}`,
  deckHeaderSpoken: (due, n) => `${due} perlu diulang, ${cards(n)}`,
  addCard: 'Tambah kartu',
  paste: 'Tempel',
  noCardsTitle: 'Belum ada kartu',
  noCardsHint: 'Tambahkan kartu atau tempel daftar.',
  searchCards: 'Cari kartu',
  clearSearch: 'Hapus pencarian',
  searchCount: (shown, total) => `${shown} dari ${cards(total)}`,
  noMatchTitle: 'Tidak ada kartu yang cocok',
  noMatchHint: 'Coba lebih sedikit huruf.',
  chipNew: 'Baru',
  chipDue: 'Hari ini',
  chipDays: (d) => `${d} hr`,
  dueInSpoken: (d) => `${d} hari lagi`,
  editCardHint: 'Edit kartu',

  undoLast: 'Urungkan nilai terakhir',
  undoneSpoken: 'Nilai terakhir diurungkan',
  answerSpoken: (back) => `Jawaban: ${back}`,
  sessionDone: 'Sesi selesai',
  sessionSummary: (reviews, remembered) => `${reviews} ulangan · ${remembered} diingat`,
  addCardsToStart: 'Tambahkan kartu untuk mulai belajar.',
  back: 'Kembali',
  undo: 'Urungkan',
  progressSpoken: 'Kemajuan belajar',
  progressValue: (pos, total) => `Kartu ${pos} dari ${total}`,
  frontCaption: 'Depan',
  answerCaption: 'Jawaban',
  tapToShow: 'Ketuk untuk lihat jawaban',
  showAnswer: 'Lihat jawaban',
  cardSpoken: (front) => `${front}. Ketuk untuk lihat jawaban`,
  cardAnsweredSpoken: (front, back) => `${front}. Jawaban: ${back}`,
  again: 'Lagi',
  good: 'Bagus',
  easy: 'Mudah',
  againHint: 'Hari ini',
  intervalHint: (d) => `${d} hr`,
  gradeSpoken: (g, d) => (d === null ? `${g}, muncul lagi di sesi ini` : `${g}, berikutnya ${d} hari lagi`),

  front: 'Depan',
  back_: 'Belakang',
  frontPlaceholder: 'Pertanyaan atau istilah',
  backPlaceholder: 'Jawaban',
  added: (n) => `${n} ditambahkan`,
  save: 'Simpan',
  deleteCard: 'Hapus kartu',
  deleteCardTitle: 'Hapus kartu ini?',
  deleteCardBody: 'Riwayat ulangannya ikut dihapus.',
  keep: 'Pertahankan',
  fieldError: (code, max) => {
    switch (code) {
      case 'frontEmpty': return 'Tulis sisi depan kartu.';
      case 'backEmpty': return 'Tulis sisi belakang kartu.';
      case 'frontLong': return `Sisi depan maksimal ${max} karakter.`;
      case 'backLong': return `Sisi belakang maksimal ${max} karakter.`;
      case 'nameEmpty': return 'Beri nama dek.';
      default: return `Nama maksimal ${max} karakter.`;
    }
  },
  cardLimit: (max) => `Flipdeck menampung hingga ${max} kartu.`,
  saveCardFailed: 'Kartu tidak dapat disimpan.',

  deckName: 'Nama dek',
  deckNamePlaceholder: 'Spanyol, biologi, ibu kota…',
  create: 'Buat',
  deckLimit: (max) => `Flipdeck menampung hingga ${max} dek.`,
  saveDeckFailed: 'Dek tidak dapat disimpan.',

  pasteHeader: 'Satu kartu per baris: depan - belakang',
  pasteSpoken: 'Kartu, satu per baris',
  pastePlaceholder: 'hola - halo\nadiós - selamat tinggal',
  pasteStatus: (ready, dup, skipped) =>
    [`${cards(ready)} siap`, dup ? `${dup} sudah ada di dek` : '', skipped ? `${skipped} baris dilewati` : '']
      .filter(Boolean)
      .join(' · '),
  addN: (n) => (n > 0 ? `Tambah ${n}` : 'Tambah'),
  previewTitle: 'Pratinjau',
  previewMore: (n) => `+ ${n} lagi`,

  studySection: 'Belajar',
  newPerDay: 'Kartu baru per hari',
  less: (what) => `Kurangi: ${what}`,
  more: (what) => `Tambah: ${what}`,
  aboutSection: 'Tentang',
  privacy: 'Privasi',
  support: 'Dukungan',
  deleteAll: 'Hapus semua dek',
  deleteAllTitle: 'Hapus semua dek?',
  deleteAllBody: (decks, n) =>
    `${decks} dek dan ${cards(n)} akan dihapus, beserta rangkaian belajarmu. Tindakan ini tidak dapat dibatalkan.`,
  deleteAllConfirm: 'Hapus semua',
  footer: (version) => `Flipdeck ${version} · Tanpa iklan, tanpa akun. Dek tetap di perangkat ini.`,
};

export default s;
