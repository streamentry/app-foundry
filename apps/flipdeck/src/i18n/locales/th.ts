import type { Strings } from '../types.ts';

// Thai has no plural forms.
const s: Strings = {
  deckTitle: 'ชุดการ์ด',
  studyTitle: 'เรียน',
  newDeckTitle: 'ชุดการ์ดใหม่',
  renameDeckTitle: 'เปลี่ยนชื่อชุดการ์ด',
  newCardTitle: 'การ์ดใหม่',
  editCardTitle: 'แก้ไขการ์ด',
  pasteTitle: 'วางการ์ด',
  settingsTitle: 'การตั้งค่า',

  newDeck: 'ชุดการ์ดใหม่',
  openSettings: 'การตั้งค่า',
  heroSpoken: (n) => `วันนี้มี ${n} การ์ดที่ต้องทบทวน`,
  heroUnit: () => 'การ์ดที่ต้องเรียน',
  streak: (n) => `ต่อเนื่อง ${n} วัน`,
  study: 'เริ่มเรียน',
  studyNow: 'เรียนเลย',
  nothingDue: 'ไม่มีการ์ดค้าง',
  nextStudy: (count, d) => `ถัดไป: ${count} การ์ด ${d <= 1 ? 'พรุ่งนี้' : `อีก ${d} วัน`}`,
  noDecksTitle: 'ยังไม่มีชุดการ์ด',
  noDecksHint: 'สร้างชุดการ์ดแล้วเพิ่มการ์ดเพื่อเริ่มเรียน',
  deckRowMeta: (n, fresh) => `${n} การ์ด${fresh ? ` · ใหม่ ${fresh}` : ''}`,
  deckRowSpoken: (name, n, due) => `${name} ${n} การ์ด ค้าง ${due}`,

  renameDeck: 'เปลี่ยนชื่อชุดการ์ด',
  shareDeck: 'แชร์ชุดการ์ด',
  deleteDeck: 'ลบชุดการ์ด',
  deleteDeckTitle: (name) => `ลบ ${name} ไหม`,
  deleteDeckBody: (n) => `${n} การ์ดและประวัติการทบทวนจะถูกลบ ย้อนกลับไม่ได้`,
  cancel: 'ยกเลิก',
  delete: 'ลบ',
  deckHeaderUnit: (_due, n) => `ค้าง · ${n} การ์ด`,
  deckHeaderSpoken: (due, n) => `ค้าง ${due} จาก ${n} การ์ด`,
  addCard: 'เพิ่มการ์ด',
  paste: 'วาง',
  noCardsTitle: 'ยังไม่มีการ์ด',
  noCardsHint: 'เพิ่มการ์ดหรือวางรายการ',
  searchCards: 'ค้นหาการ์ด',
  clearSearch: 'ล้างการค้นหา',
  searchCount: (shown, total) => `${shown} จาก ${total} การ์ด`,
  noMatchTitle: 'ไม่พบการ์ด',
  noMatchHint: 'ลองใช้ตัวอักษรให้น้อยลง',
  chipNew: 'ใหม่',
  chipDue: 'วันนี้',
  chipDays: (d) => `${d} วัน`,
  dueInSpoken: (d) => `ครบกำหนดอีก ${d} วัน`,
  editCardHint: 'แก้ไขการ์ด',

  undoLast: 'เลิกทำการให้คะแนนล่าสุด',
  undoneSpoken: 'เลิกทำการให้คะแนนล่าสุดแล้ว',
  answerSpoken: (back) => `คำตอบ: ${back}`,
  sessionDone: 'เรียนเสร็จแล้ว',
  sessionSummary: (reviews, remembered) => `ทบทวน ${reviews} ครั้ง · จำได้ ${remembered}`,
  addCardsToStart: 'เพิ่มการ์ดเพื่อเริ่มเรียน',
  back: 'กลับ',
  undo: 'เลิกทำ',
  progressSpoken: 'ความคืบหน้าการเรียน',
  progressValue: (pos, total) => `การ์ด ${pos} จาก ${total}`,
  frontCaption: 'ด้านหน้า',
  answerCaption: 'คำตอบ',
  tapToShow: 'แตะเพื่อดูคำตอบ',
  showAnswer: 'ดูคำตอบ',
  cardSpoken: (front) => `${front}. แตะเพื่อดูคำตอบ`,
  cardAnsweredSpoken: (front, back) => `${front}. คำตอบ: ${back}`,
  again: 'อีกครั้ง',
  good: 'ดี',
  easy: 'ง่าย',
  againHint: 'วันนี้',
  intervalHint: (d) => `${d} วัน`,
  gradeSpoken: (g, d) => (d === null ? `${g} ถัดไปในรอบนี้` : `${g} ถัดไปอีก ${d} วัน`),

  front: 'ด้านหน้า',
  back_: 'ด้านหลัง',
  frontPlaceholder: 'คำถามหรือคำศัพท์',
  backPlaceholder: 'คำตอบ',
  added: (n) => `เพิ่มแล้ว ${n}`,
  save: 'บันทึก',
  deleteCard: 'ลบการ์ด',
  deleteCardTitle: 'ลบการ์ดนี้ไหม',
  deleteCardBody: 'ประวัติการทบทวนจะถูกลบด้วย',
  keep: 'เก็บไว้',
  fieldError: (code, max) => {
    switch (code) {
      case 'frontEmpty': return 'กรอกด้านหน้าของการ์ด';
      case 'backEmpty': return 'กรอกด้านหลังของการ์ด';
      case 'frontLong': return `ด้านหน้ายาวได้ไม่เกิน ${max} ตัวอักษร`;
      case 'backLong': return `ด้านหลังยาวได้ไม่เกิน ${max} ตัวอักษร`;
      case 'nameEmpty': return 'ตั้งชื่อชุดการ์ด';
      default: return `ชื่อยาวได้ไม่เกิน ${max} ตัวอักษร`;
    }
  },
  cardLimit: (max) => `Flipdeck เก็บได้สูงสุด ${max} การ์ด`,
  saveCardFailed: 'บันทึกการ์ดนี้ไม่ได้',

  deckName: 'ชื่อชุดการ์ด',
  deckNamePlaceholder: 'สเปน ชีววิทยา เมืองหลวง…',
  create: 'สร้าง',
  deckLimit: (max) => `Flipdeck เก็บได้สูงสุด ${max} ชุด`,
  saveDeckFailed: 'บันทึกชุดการ์ดนี้ไม่ได้',

  pasteHeader: 'หนึ่งการ์ดต่อบรรทัด: หน้า - หลัง',
  pasteSpoken: 'การ์ด หนึ่งการ์ดต่อบรรทัด',
  pastePlaceholder: 'hola - สวัสดี\nadiós - ลาก่อน',
  pasteStatus: (ready, dup, skipped) =>
    [`พร้อม ${ready} การ์ด`, dup ? `มีในชุดแล้ว ${dup}` : '', skipped ? `ข้าม ${skipped} บรรทัด` : '']
      .filter(Boolean)
      .join(' · '),
  addN: (n) => (n > 0 ? `เพิ่ม ${n}` : 'เพิ่ม'),
  previewTitle: 'ตัวอย่าง',
  previewMore: (n) => `+ อีก ${n}`,

  studySection: 'การเรียน',
  newPerDay: 'การ์ดใหม่ต่อวัน',
  less: (what) => `ลด: ${what}`,
  more: (what) => `เพิ่ม: ${what}`,
  aboutSection: 'เกี่ยวกับ',
  privacy: 'ความเป็นส่วนตัว',
  support: 'ช่วยเหลือ',
  deleteAll: 'ลบชุดการ์ดทั้งหมด',
  deleteAllTitle: 'ลบชุดการ์ดทั้งหมดไหม',
  deleteAllBody: (decks, n) => `${decks} ชุดและ ${n} การ์ดจะถูกลบพร้อมสถิติต่อเนื่อง ย้อนกลับไม่ได้`,
  deleteAllConfirm: 'ลบทั้งหมด',
  footer: (version) => `Flipdeck ${version} · ไม่มีโฆษณา ไม่ต้องมีบัญชี ชุดการ์ดอยู่ในเครื่องนี้`,
};

export default s;
