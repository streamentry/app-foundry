import type { Strings } from '../types.ts';

const s: Strings = {
  level: { easy: 'Mudah', medium: 'Sedang', hard: 'Sulit', expert: 'Ahli' },
  daily: 'Harian',
  timeLabel: (spoken) => `Waktu ${spoken}`,
  mistakesCount: (n) => `${n} kesalahan`,
  mistakesSpoken: (n) => (n === 0 ? 'Tidak ada kesalahan' : `${n} kesalahan`),
  openNewPuzzle: 'Mulai teka-teki baru',
  closeNewPuzzle: 'Tutup pilihan teka-teki baru',
  openSettings: 'Pengaturan dan statistik',
  dailyButton: 'Harian',
  dailySpoken: 'Mainkan teka-teki harian hari ini',
  newLevelSpoken: (level) => `Teka-teki ${level} baru`,
  undo: 'Urungkan',
  undoSpoken: 'Urungkan langkah terakhir',
  erase: 'Hapus',
  eraseSpoken: 'Hapus kotak yang dipilih',
  notes: 'Catatan',
  notesOn: 'Catatan aktif',
  notesOff: 'Catatan nonaktif',
  pause: 'Jeda',
  pauseSpoken: 'Jeda pengatur waktu',
  padKey: (digit, notesMode, left) =>
    `${notesMode ? 'Catat' : 'Isi'} ${digit}, ${left <= 0 ? 'semua sudah terisi' : `sisa ${left}`}`,
  paused: 'Dijeda',
  resume: 'Lanjutkan',
  resumeSpoken: 'Lanjutkan teka-teki',
  grid: 'Kotak Sudoku',
  cell: (row, column, value, state, notes) => {
    const names = { given: 'bawaan', incorrect: 'salah', entered: 'terisi', empty: 'kosong' } as const;
    const what = state === 'notes' ? `catatan ${notes.join(' ')}` : names[state];
    return `Baris ${row}, kolom ${column}, ${value ? `${value}, ` : ''}${what}`;
  },
  tapHint: 'Ketuk sebuah kotak, lalu pilih angka.',
  fullButWrong: 'Kotak sudah penuh tetapi ada angka yang berulang. Periksa baris, kolom, dan blok.',
  solvedIn: (time) => `Selesai dalam ${time}`,
  bestFor: (level, time) => `terbaik ${level.toLowerCase()} ${time}`,
  newBest: 'Rekor baru',
  newPuzzle: 'Teka-teki baru',
  newPuzzleSpoken: 'Mulai teka-teki baru',
  confirmTitle: 'Mulai teka-teki baru?',
  confirmBody: 'Teka-teki saat ini beserta waktunya akan hilang.',
  keepPlaying: 'Lanjut main',
  confirmNew: 'Teka-teki baru',
  duration: (h, m, s) =>
    [h ? `${h} jam` : '', m ? `${m} menit` : '', s ? `${s} detik` : ''].filter(Boolean).join(' '),
  zeroSeconds: '0 detik',
  settingsTitle: 'Pengaturan',
  statistics: 'Statistik',
  play: 'Permainan',
  about: 'Tentang',
  solvedCount: (n) => `${n} selesai`,
  statsRow: (level, solved, bestSpoken) =>
    `${level}: ${solved} selesai${bestSpoken ? `, waktu terbaik ${bestSpoken}` : ''}`,
  showMistakes: 'Tampilkan kesalahan',
  showMistakesOn: 'Tandai angka yang salah saat diisi.',
  showMistakesOff: 'Hanya angka yang berulang yang ditandai.',
  privacy: 'Privasi',
  support: 'Dukungan',
  resetStats: 'Atur ulang statistik',
  resetTitle: 'Atur ulang statistik?',
  resetBody: 'Jumlah selesai dan waktu terbaik akan dihapus. Teka-teki saat ini tetap ada.',
  cancel: 'Batal',
  reset: 'Atur ulang',
  footer: 'Tanpa iklan, tanpa akun. Permainan Anda tetap di perangkat ini.',
};

export default s;
