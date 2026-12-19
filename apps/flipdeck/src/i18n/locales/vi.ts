import type { Strings } from '../types.ts';

// Vietnamese has no plural marking after a number.
const cards = (n: number): string => `${n} thẻ`;

const s: Strings = {
  deckTitle: 'Bộ thẻ',
  studyTitle: 'Học',
  newDeckTitle: 'Bộ thẻ mới',
  renameDeckTitle: 'Đổi tên bộ thẻ',
  newCardTitle: 'Thẻ mới',
  editCardTitle: 'Sửa thẻ',
  pasteTitle: 'Dán thẻ',
  settingsTitle: 'Cài đặt',

  newDeck: 'Bộ thẻ mới',
  openSettings: 'Cài đặt',
  heroSpoken: (n) => `${cards(n)} cần học hôm nay`,
  heroUnit: () => 'thẻ cần học',
  streak: (n) => `${n} ngày liên tiếp`,
  study: 'Học',
  studyNow: 'Học ngay',
  nothingDue: 'Không có thẻ đến hạn',
  nextStudy: (count, d) => `Tiếp theo: ${cards(count)} ${d <= 1 ? 'ngày mai' : `sau ${d} ngày`}`,
  noDecksTitle: 'Chưa có bộ thẻ',
  noDecksHint: 'Tạo bộ thẻ và thêm thẻ để bắt đầu học.',
  deckRowMeta: (n, fresh) => `${cards(n)}${fresh ? ` · ${fresh} mới` : ''}`,
  deckRowSpoken: (name, n, due) => `${name}, ${cards(n)}, ${due} đến hạn`,

  renameDeck: 'Đổi tên bộ thẻ',
  shareDeck: 'Chia sẻ bộ thẻ',
  deleteDeck: 'Xóa bộ thẻ',
  deleteDeckTitle: (name) => `Xóa ${name}?`,
  deleteDeckBody: (n) => `${cards(n)} và lịch sử ôn tập sẽ bị xóa. Không thể hoàn tác.`,
  cancel: 'Hủy',
  delete: 'Xóa',
  deckHeaderUnit: (_due, n) => `đến hạn · ${cards(n)}`,
  deckHeaderSpoken: (due, n) => `${due} đến hạn, ${cards(n)}`,
  addCard: 'Thêm thẻ',
  paste: 'Dán',
  noCardsTitle: 'Chưa có thẻ',
  noCardsHint: 'Thêm một thẻ hoặc dán danh sách.',
  searchCards: 'Tìm thẻ',
  clearSearch: 'Xóa tìm kiếm',
  searchCount: (shown, total) => `${shown} trên ${cards(total)}`,
  noMatchTitle: 'Không có thẻ khớp',
  noMatchHint: 'Thử ít chữ hơn.',
  chipNew: 'Mới',
  chipDue: 'Hôm nay',
  chipDays: (d) => `${d} ngày`,
  dueInSpoken: (d) => `sau ${d} ngày`,
  editCardHint: 'Sửa thẻ',

  undoLast: 'Hoàn tác lần chấm cuối',
  undoneSpoken: 'Đã hoàn tác lần chấm cuối',
  answerSpoken: (back) => `Đáp án: ${back}`,
  sessionDone: 'Hoàn thành phiên',
  sessionSummary: (reviews, remembered) => `${reviews} lượt ôn · nhớ ${remembered}`,
  addCardsToStart: 'Thêm thẻ để bắt đầu học.',
  back: 'Quay lại',
  undo: 'Hoàn tác',
  progressSpoken: 'Tiến độ học',
  progressValue: (pos, total) => `Thẻ ${pos} trên ${total}`,
  frontCaption: 'Mặt trước',
  answerCaption: 'Đáp án',
  tapToShow: 'Chạm để xem đáp án',
  showAnswer: 'Xem đáp án',
  cardSpoken: (front) => `${front}. Chạm để xem đáp án`,
  cardAnsweredSpoken: (front, back) => `${front}. Đáp án: ${back}`,
  again: 'Học lại',
  good: 'Tốt',
  easy: 'Dễ',
  againHint: 'Hôm nay',
  intervalHint: (d) => `${d} ngày`,
  gradeSpoken: (g, d) => (d === null ? `${g}, gặp lại trong phiên này` : `${g}, lần tới sau ${d} ngày`),

  front: 'Mặt trước',
  back_: 'Mặt sau',
  frontPlaceholder: 'Câu hỏi hoặc thuật ngữ',
  backPlaceholder: 'Đáp án',
  added: (n) => `Đã thêm ${n}`,
  save: 'Lưu',
  deleteCard: 'Xóa thẻ',
  deleteCardTitle: 'Xóa thẻ này?',
  deleteCardBody: 'Lịch sử ôn tập của thẻ cũng bị xóa.',
  keep: 'Giữ lại',
  fieldError: (code, max) => {
    switch (code) {
      case 'frontEmpty': return 'Nhập mặt trước của thẻ.';
      case 'backEmpty': return 'Nhập mặt sau của thẻ.';
      case 'frontLong': return `Mặt trước tối đa ${max} ký tự.`;
      case 'backLong': return `Mặt sau tối đa ${max} ký tự.`;
      case 'nameEmpty': return 'Đặt tên cho bộ thẻ.';
      default: return `Tên tối đa ${max} ký tự.`;
    }
  },
  cardLimit: (max) => `Flipdeck chứa tối đa ${max} thẻ.`,
  saveCardFailed: 'Không thể lưu thẻ này.',

  deckName: 'Tên bộ thẻ',
  deckNamePlaceholder: 'Tiếng Tây Ban Nha, sinh học, thủ đô…',
  create: 'Tạo',
  deckLimit: (max) => `Flipdeck chứa tối đa ${max} bộ thẻ.`,
  saveDeckFailed: 'Không thể lưu bộ thẻ này.',

  pasteHeader: 'Mỗi dòng một thẻ: mặt trước - mặt sau',
  pasteSpoken: 'Thẻ, mỗi dòng một thẻ',
  pastePlaceholder: 'hola - xin chào\nadiós - tạm biệt',
  pasteStatus: (ready, dup, skipped) =>
    [`${cards(ready)} sẵn sàng`, dup ? `${dup} đã có trong bộ` : '', skipped ? `${skipped} dòng bị bỏ qua` : '']
      .filter(Boolean)
      .join(' · '),
  addN: (n) => (n > 0 ? `Thêm ${n}` : 'Thêm'),
  previewTitle: 'Xem trước',
  previewMore: (n) => `+ ${n} thẻ nữa`,

  studySection: 'Học',
  newPerDay: 'Thẻ mới mỗi ngày',
  less: (what) => `Giảm: ${what}`,
  more: (what) => `Tăng: ${what}`,
  aboutSection: 'Giới thiệu',
  privacy: 'Quyền riêng tư',
  support: 'Hỗ trợ',
  deleteAll: 'Xóa tất cả bộ thẻ',
  deleteAllTitle: 'Xóa tất cả bộ thẻ?',
  deleteAllBody: (decks, n) =>
    `${decks} bộ thẻ và ${cards(n)} sẽ bị xóa, cùng chuỗi ngày học. Không thể hoàn tác.`,
  deleteAllConfirm: 'Xóa tất cả',
  footer: (version) => `Flipdeck ${version} · Không quảng cáo, không tài khoản. Bộ thẻ nằm trên thiết bị này.`,
};

export default s;
