import type { Strings } from '../types.ts';

const s: Strings = {
  level: { easy: 'ง่าย', medium: 'ปานกลาง', hard: 'ยาก', expert: 'เชี่ยวชาญ' },
  daily: 'ประจำวัน',
  timeLabel: (spoken) => `เวลา ${spoken}`,
  mistakesCount: (n) => `ผิด ${n} ครั้ง`,
  mistakesSpoken: (n) => (n === 0 ? 'ไม่มีข้อผิดพลาด' : `ผิด ${n} ครั้ง`),
  openNewPuzzle: 'เริ่มปริศนาใหม่',
  closeNewPuzzle: 'ปิดตัวเลือกปริศนาใหม่',
  openSettings: 'การตั้งค่าและสถิติ',
  dailyButton: 'รายวัน',
  dailySpoken: 'เล่นปริศนาประจำวันนี้',
  newLevelSpoken: (level) => `ปริศนาใหม่ระดับ${level}`,
  undo: 'เลิกทำ',
  undoSpoken: 'เลิกทำการเดินล่าสุด',
  erase: 'ลบ',
  eraseSpoken: 'ลบช่องที่เลือก',
  notes: 'โน้ต',
  notesOn: 'เปิดโน้ต',
  notesOff: 'ปิดโน้ต',
  pause: 'หยุดพัก',
  pauseSpoken: 'หยุดตัวจับเวลาชั่วคราว',
  padKey: (digit, notesMode, left) =>
    `${notesMode ? 'โน้ต' : 'ใส่'} ${digit} ${left <= 0 ? 'ใส่ครบแล้ว' : `เหลืออีก ${left}`}`,
  paused: 'หยุดชั่วคราว',
  resume: 'เล่นต่อ',
  resumeSpoken: 'เล่นปริศนาต่อ',
  grid: 'ตารางซูโดกุ',
  cell: (row, column, value, state, notes) => {
    const names = { given: 'โจทย์', incorrect: 'ไม่ถูกต้อง', entered: 'ใส่แล้ว', empty: 'ว่าง' } as const;
    const what = state === 'notes' ? `โน้ต ${notes.join(' ')}` : names[state];
    return `แถว ${row} คอลัมน์ ${column} ${value ? `${value} ` : ''}${what}`;
  },
  tapHint: 'แตะช่อง แล้วแตะตัวเลข',
  fullButWrong: 'ตารางเต็มแล้วแต่มีตัวเลขซ้ำ ตรวจแถว คอลัมน์ และกรอบ',
  solvedIn: (time) => `แก้ได้ใน ${time}`,
  bestFor: (level, time) => `ดีที่สุดระดับ${level} ${time}`,
  newBest: 'สถิติใหม่',
  newPuzzle: 'ปริศนาใหม่',
  newPuzzleSpoken: 'เริ่มปริศนาใหม่',
  confirmTitle: 'เริ่มปริศนาใหม่ไหม',
  confirmBody: 'ปริศนาปัจจุบันและเวลาจะหายไป',
  keepPlaying: 'เล่นต่อ',
  confirmNew: 'ปริศนาใหม่',
  duration: (h, m, s) =>
    [h ? `${h} ชั่วโมง` : '', m ? `${m} นาที` : '', s ? `${s} วินาที` : ''].filter(Boolean).join(' '),
  zeroSeconds: '0 วินาที',
  settingsTitle: 'การตั้งค่า',
  statistics: 'สถิติ',
  play: 'การเล่น',
  about: 'เกี่ยวกับ',
  solvedCount: (n) => `แก้แล้ว ${n}`,
  statsRow: (level, solved, bestSpoken) =>
    `${level}: แก้แล้ว ${solved}${bestSpoken ? ` เวลาดีที่สุด ${bestSpoken}` : ''}`,
  showMistakes: 'แสดงข้อผิดพลาด',
  showMistakesOn: 'ทำเครื่องหมายตัวเลขที่ผิดทันทีที่ใส่',
  showMistakesOff: 'ทำเครื่องหมายเฉพาะตัวเลขที่ซ้ำ',
  privacy: 'ความเป็นส่วนตัว',
  support: 'ช่วยเหลือ',
  resetStats: 'รีเซ็ตสถิติ',
  resetTitle: 'รีเซ็ตสถิติไหม',
  resetBody: 'จำนวนที่แก้ได้และเวลาดีที่สุดจะถูกลบ ปริศนาปัจจุบันยังอยู่',
  cancel: 'ยกเลิก',
  reset: 'รีเซ็ต',
  footer: 'ไม่มีโฆษณา ไม่ต้องมีบัญชี เกมของคุณอยู่บนอุปกรณ์เครื่องนี้',
};

export default s;
