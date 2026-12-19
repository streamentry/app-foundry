import type { Strings } from '../types.ts';

const s: Strings = {
  level: { easy: 'Mudah', medium: 'Sederhana', hard: 'Sukar', expert: 'Pakar' },
  daily: 'Harian',
  timeLabel: (spoken) => `Masa ${spoken}`,
  mistakesCount: (n) => `${n} kesilapan`,
  mistakesSpoken: (n) => (n === 0 ? 'Tiada kesilapan' : `${n} kesilapan`),
  openNewPuzzle: 'Mulakan teka-teki baharu',
  closeNewPuzzle: 'Tutup pilihan teka-teki baharu',
  openSettings: 'Tetapan dan statistik',
  dailyButton: 'Harian',
  dailySpoken: 'Main teka-teki harian hari ini',
  newLevelSpoken: (level) => `Teka-teki ${level} baharu`,
  undo: 'Buat asal',
  undoSpoken: 'Buat asal langkah terakhir',
  erase: 'Padam',
  eraseSpoken: 'Padam petak yang dipilih',
  notes: 'Nota',
  notesOn: 'Nota hidup',
  notesOff: 'Nota mati',
  pause: 'Jeda',
  pauseSpoken: 'Jeda pemasa',
  padKey: (digit, notesMode, left) =>
    `${notesMode ? 'Nota' : 'Masukkan'} ${digit}, ${left <= 0 ? 'semua telah diletakkan' : `${left} lagi`}`,
  paused: 'Dijeda',
  resume: 'Sambung',
  resumeSpoken: 'Sambung teka-teki',
  grid: 'Grid Sudoku',
  cell: (row, column, value, state, notes) => {
    const names = { given: 'diberi', incorrect: 'salah', entered: 'dimasukkan', empty: 'kosong' } as const;
    const what = state === 'notes' ? `nota ${notes.join(' ')}` : names[state];
    return `Baris ${row}, lajur ${column}, ${value ? `${value}, ` : ''}${what}`;
  },
  tapHint: 'Ketik satu petak, kemudian satu nombor.',
  fullButWrong: 'Grid sudah penuh tetapi ada nombor berulang. Semak baris, lajur dan kotak.',
  solvedIn: (time) => `Selesai dalam ${time}`,
  bestFor: (level, time) => `terbaik ${level.toLowerCase()} ${time}`,
  newBest: 'Rekod baharu',
  newPuzzle: 'Teka-teki baharu',
  newPuzzleSpoken: 'Mulakan teka-teki baharu',
  confirmTitle: 'Mulakan teka-teki baharu?',
  confirmBody: 'Teka-teki semasa dan masanya akan hilang.',
  keepPlaying: 'Teruskan main',
  confirmNew: 'Teka-teki baharu',
  duration: (h, m, s) =>
    [h ? `${h} jam` : '', m ? `${m} minit` : '', s ? `${s} saat` : ''].filter(Boolean).join(' '),
  zeroSeconds: '0 saat',
  settingsTitle: 'Tetapan',
  statistics: 'Statistik',
  play: 'Permainan',
  about: 'Perihal',
  solvedCount: (n) => `${n} selesai`,
  statsRow: (level, solved, bestSpoken) =>
    `${level}: ${solved} selesai${bestSpoken ? `, masa terbaik ${bestSpoken}` : ''}`,
  showMistakes: 'Tunjuk kesilapan',
  showMistakesOn: 'Tandakan nombor salah semasa anda meletakkannya.',
  showMistakesOff: 'Hanya nombor yang berulang ditandakan.',
  privacy: 'Privasi',
  support: 'Sokongan',
  resetStats: 'Set semula statistik',
  resetTitle: 'Set semula statistik?',
  resetBody: 'Bilangan selesai dan masa terbaik akan dipadam. Teka-teki semasa kekal.',
  cancel: 'Batal',
  reset: 'Set semula',
  footer: 'Tiada iklan, tiada akaun. Permainan anda kekal pada peranti ini.',
};

export default s;
