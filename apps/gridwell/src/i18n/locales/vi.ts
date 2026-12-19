import type { Strings } from '../types.ts';

const s: Strings = {
  level: { easy: 'Dễ', medium: 'Vừa', hard: 'Khó', expert: 'Chuyên gia' },
  daily: 'Hằng ngày',
  timeLabel: (spoken) => `Thời gian ${spoken}`,
  mistakesCount: (n) => `${n} lỗi`,
  mistakesSpoken: (n) => (n === 0 ? 'Không có lỗi' : `${n} lỗi`),
  openNewPuzzle: 'Bắt đầu câu đố mới',
  closeNewPuzzle: 'Đóng tùy chọn câu đố mới',
  openSettings: 'Cài đặt và thống kê',
  dailyButton: 'Hôm nay',
  dailySpoken: 'Chơi câu đố hằng ngày hôm nay',
  newLevelSpoken: (level) => `Câu đố mới mức ${level}`,
  undo: 'Hoàn tác',
  undoSpoken: 'Hoàn tác nước đi gần nhất',
  erase: 'Xóa',
  eraseSpoken: 'Xóa ô đã chọn',
  notes: 'Ghi chú',
  notesOn: 'Ghi chú đang bật',
  notesOff: 'Ghi chú đang tắt',
  pause: 'Tạm dừng',
  pauseSpoken: 'Tạm dừng đồng hồ',
  padKey: (digit, notesMode, left) =>
    `${notesMode ? 'Ghi chú' : 'Điền'} ${digit}, ${left <= 0 ? 'đã điền đủ' : `còn ${left}`}`,
  paused: 'Đã tạm dừng',
  resume: 'Tiếp tục',
  resumeSpoken: 'Tiếp tục câu đố',
  grid: 'Lưới Sudoku',
  cell: (row, column, value, state, notes) => {
    const names = { given: 'số cho sẵn', incorrect: 'sai', entered: 'đã điền', empty: 'trống' } as const;
    const what = state === 'notes' ? `ghi chú ${notes.join(' ')}` : names[state];
    return `Hàng ${row}, cột ${column}, ${value ? `${value}, ` : ''}${what}`;
  },
  tapHint: 'Chạm vào một ô, rồi chọn số.',
  fullButWrong: 'Lưới đã đầy nhưng có số bị lặp. Hãy kiểm tra hàng, cột và khối.',
  solvedIn: (time) => `Hoàn thành trong ${time}`,
  bestFor: (level, time) => `kỷ lục ${level.toLowerCase()} ${time}`,
  newBest: 'Kỷ lục mới',
  newPuzzle: 'Câu đố mới',
  newPuzzleSpoken: 'Bắt đầu câu đố mới',
  confirmTitle: 'Bắt đầu câu đố mới?',
  confirmBody: 'Câu đố hiện tại và thời gian của nó sẽ mất.',
  keepPlaying: 'Chơi tiếp',
  confirmNew: 'Câu đố mới',
  duration: (h, m, s) =>
    [h ? `${h} giờ` : '', m ? `${m} phút` : '', s ? `${s} giây` : ''].filter(Boolean).join(' '),
  zeroSeconds: '0 giây',
  settingsTitle: 'Cài đặt',
  statistics: 'Thống kê',
  play: 'Cách chơi',
  about: 'Giới thiệu',
  solvedCount: (n) => `${n} đã giải`,
  statsRow: (level, solved, bestSpoken) =>
    `${level}: ${solved} đã giải${bestSpoken ? `, thời gian tốt nhất ${bestSpoken}` : ''}`,
  showMistakes: 'Hiện lỗi',
  showMistakesOn: 'Đánh dấu số sai ngay khi điền.',
  showMistakesOff: 'Chỉ đánh dấu các số bị lặp.',
  privacy: 'Quyền riêng tư',
  support: 'Hỗ trợ',
  resetStats: 'Đặt lại thống kê',
  resetTitle: 'Đặt lại thống kê?',
  resetBody: 'Số câu đã giải và thời gian tốt nhất sẽ bị xóa. Câu đố hiện tại vẫn được giữ.',
  cancel: 'Hủy',
  reset: 'Đặt lại',
  footer: 'Không quảng cáo, không tài khoản. Ván chơi của bạn nằm trên thiết bị này.',
};

export default s;
