import type { Strings } from '../types.ts';

const s: Strings = {
  level: { easy: 'Kolay', medium: 'Orta', hard: 'Zor', expert: 'Uzman' },
  daily: 'Günlük',
  timeLabel: (spoken) => `Süre ${spoken}`,
  mistakesCount: (n) => `${n} hata`,
  mistakesSpoken: (n) => (n === 0 ? 'Hata yok' : `${n} hata`),
  openNewPuzzle: 'Yeni bulmaca başlat',
  closeNewPuzzle: 'Yeni bulmaca seçeneklerini kapat',
  openSettings: 'Ayarlar ve istatistikler',
  dailyButton: 'Günlük',
  dailySpoken: 'Bugünün günlük bulmacasını oyna',
  newLevelSpoken: (level) => `Yeni ${level} bulmaca`,
  undo: 'Geri al',
  undoSpoken: 'Son hamleyi geri al',
  erase: 'Sil',
  eraseSpoken: 'Seçili kareyi sil',
  notes: 'Notlar',
  notesOn: 'Notlar açık',
  notesOff: 'Notlar kapalı',
  pause: 'Duraklat',
  pauseSpoken: 'Zamanlayıcıyı duraklat',
  padKey: (digit, notesMode, left) =>
    `${notesMode ? 'Not' : 'Gir'} ${digit}, ${left <= 0 ? 'hepsi yerleştirildi' : `${left} kaldı`}`,
  paused: 'Duraklatıldı',
  resume: 'Devam',
  resumeSpoken: 'Bulmacaya devam et',
  grid: 'Sudoku ızgarası',
  cell: (row, column, value, state, notes) => {
    const names = { given: 'verilen', incorrect: 'yanlış', entered: 'girildi', empty: 'boş' } as const;
    const what = state === 'notes' ? `notlar ${notes.join(' ')}` : names[state];
    return `Satır ${row}, sütun ${column}, ${value ? `${value}, ` : ''}${what}`;
  },
  tapHint: 'Bir kareye, sonra bir sayıya dokunun.',
  fullButWrong: 'Izgara dolu ama tekrar eden sayılar var. Satırları, sütunları ve kutuları kontrol edin.',
  solvedIn: (time) => `${time} içinde çözüldü`,
  bestFor: (level, time) => `en iyi ${level.toLocaleLowerCase('tr')} ${time}`,
  newBest: 'Yeni rekor',
  newPuzzle: 'Yeni bulmaca',
  newPuzzleSpoken: 'Yeni bulmaca başlat',
  confirmTitle: 'Yeni bulmaca başlatılsın mı?',
  confirmBody: 'Mevcut bulmaca ve süresi kaybolacak.',
  keepPlaying: 'Oynamaya devam',
  confirmNew: 'Yeni bulmaca',
  duration: (h, m, s) =>
    [h ? `${h} saat` : '', m ? `${m} dakika` : '', s ? `${s} saniye` : ''].filter(Boolean).join(' '),
  zeroSeconds: '0 saniye',
  settingsTitle: 'Ayarlar',
  statistics: 'İstatistikler',
  play: 'Oyun',
  about: 'Hakkında',
  solvedCount: (n) => `${n} çözüldü`,
  statsRow: (level, solved, bestSpoken) =>
    `${level}: ${solved} çözüldü${bestSpoken ? `, en iyi süre ${bestSpoken}` : ''}`,
  showMistakes: 'Hataları göster',
  showMistakesOn: 'Yanlış sayıları yerleştirirken işaretle.',
  showMistakesOff: 'Yalnızca tekrar eden sayılar işaretlenir.',
  privacy: 'Gizlilik',
  support: 'Destek',
  resetStats: 'İstatistikleri sıfırla',
  resetTitle: 'İstatistikler sıfırlansın mı?',
  resetBody: 'Çözüm sayıları ve en iyi süreler silinir. Mevcut bulmaca kalır.',
  cancel: 'Vazgeç',
  reset: 'Sıfırla',
  footer: 'Reklam yok, hesap yok. Oyunların bu cihazda kalır.',
};

export default s;
