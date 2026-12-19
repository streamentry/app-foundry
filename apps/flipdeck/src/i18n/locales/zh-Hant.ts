import type { Strings } from '../types.ts';

// Traditional Chinese (Taiwan usage) has no plural forms.
const s: Strings = {
  deckTitle: '牌組',
  studyTitle: '學習',
  newDeckTitle: '新增牌組',
  renameDeckTitle: '重新命名牌組',
  newCardTitle: '新增卡片',
  editCardTitle: '編輯卡片',
  pasteTitle: '貼上卡片',
  settingsTitle: '設定',

  newDeck: '新增牌組',
  openSettings: '設定',
  heroSpoken: (n) => `今天要學習 ${n} 張卡片`,
  heroUnit: () => '張待學習',
  streak: (n) => `連續 ${n} 天`,
  study: '開始學習',
  studyNow: '立即學習',
  nothingDue: '今天已完成',
  nextStudy: (count, d) => `下次：${count} 張，${d <= 1 ? '明天' : `${d} 天後`}`,
  noDecksTitle: '尚無牌組',
  noDecksHint: '建立牌組並新增卡片，開始學習。',
  deckRowMeta: (n, fresh) => `${n} 張${fresh ? ` · ${fresh} 張新卡` : ''}`,
  deckRowSpoken: (name, n, due) => `${name}，${n} 張卡片，${due} 張待複習`,

  renameDeck: '重新命名牌組',
  shareDeck: '分享牌組',
  deleteDeck: '刪除牌組',
  deleteDeckTitle: (name) => `刪除「${name}」？`,
  deleteDeckBody: (n) => `將刪除 ${n} 張卡片及其複習紀錄，且無法復原。`,
  cancel: '取消',
  delete: '刪除',
  deckHeaderUnit: (_due, n) => `待複習 · 共 ${n} 張`,
  deckHeaderSpoken: (due, n) => `${due} 張待複習，共 ${n} 張`,
  addCard: '新增卡片',
  paste: '貼上',
  noCardsTitle: '尚無卡片',
  noCardsHint: '新增卡片，或貼上清單。',
  searchCards: '搜尋卡片',
  clearSearch: '清除搜尋',
  searchCount: (shown, total) => `共 ${total} 張，顯示 ${shown} 張`,
  noMatchTitle: '沒有符合的卡片',
  noMatchHint: '試試更少的字。',
  chipNew: '新卡',
  chipDue: '今天',
  chipDays: (d) => `${d}天`,
  dueInSpoken: (d) => `${d} 天後複習`,
  editCardHint: '編輯卡片',

  undoLast: '復原上次評分',
  undoneSpoken: '已復原上次評分',
  answerSpoken: (back) => `答案：${back}`,
  sessionDone: '學習完成',
  sessionSummary: (reviews, remembered) => `複習 ${reviews} 次 · 記住 ${remembered}`,
  addCardsToStart: '新增卡片，開始學習。',
  back: '返回',
  undo: '復原',
  progressSpoken: '學習進度',
  progressValue: (pos, total) => `第 ${pos} 張，共 ${total} 張`,
  frontCaption: '正面',
  answerCaption: '答案',
  tapToShow: '輕點顯示答案',
  showAnswer: '顯示答案',
  cardSpoken: (front) => `${front}。輕點顯示答案`,
  cardAnsweredSpoken: (front, back) => `${front}。答案：${back}`,
  again: '重來',
  good: '記得',
  easy: '簡單',
  againHint: '今天',
  intervalHint: (d) => `${d}天`,
  gradeSpoken: (g, d) => (d === null ? `${g}，本次稍後再見` : `${g}，下次 ${d} 天後`),

  front: '正面',
  back_: '背面',
  frontPlaceholder: '問題或術語',
  backPlaceholder: '答案',
  added: (n) => `已新增 ${n} 張`,
  save: '儲存',
  deleteCard: '刪除卡片',
  deleteCardTitle: '刪除這張卡片？',
  deleteCardBody: '其複習紀錄也會一併刪除。',
  keep: '保留',
  fieldError: (code, max) => {
    switch (code) {
      case 'frontEmpty': return '請填寫卡片正面。';
      case 'backEmpty': return '請填寫卡片背面。';
      case 'frontLong': return `正面不可超過 ${max} 個字元。`;
      case 'backLong': return `背面不可超過 ${max} 個字元。`;
      case 'nameEmpty': return '請為牌組命名。';
      default: return `名稱不可超過 ${max} 個字元。`;
    }
  },
  cardLimit: (max) => `Flipdeck 最多可存 ${max} 張卡片。`,
  saveCardFailed: '無法儲存這張卡片。',

  deckName: '牌組名稱',
  deckNamePlaceholder: '西班牙語、生物、首都…',
  create: '建立',
  deckLimit: (max) => `Flipdeck 最多可存 ${max} 個牌組。`,
  saveDeckFailed: '無法儲存這個牌組。',

  pasteHeader: '每行一張卡片：正面 - 背面',
  pasteSpoken: '卡片，每行一張',
  pastePlaceholder: 'hola - 你好\nadiós - 再見',
  pasteStatus: (ready, dup, skipped) =>
    [`${ready} 張就緒`, dup ? `${dup} 張已在牌組中` : '', skipped ? `略過 ${skipped} 行` : '']
      .filter(Boolean)
      .join(' · '),
  addN: (n) => (n > 0 ? `新增 ${n} 張` : '新增'),
  previewTitle: '預覽',
  previewMore: (n) => `+ 另有 ${n} 張`,

  studySection: '學習',
  newPerDay: '每日新卡數',
  less: (what) => `減少：${what}`,
  more: (what) => `增加：${what}`,
  aboutSection: '關於',
  privacy: '隱私權',
  support: '支援',
  deleteAll: '刪除所有牌組',
  deleteAllTitle: '刪除所有牌組？',
  deleteAllBody: (decks, n) => `將刪除 ${decks} 個牌組和 ${n} 張卡片，連同連續學習紀錄，且無法復原。`,
  deleteAllConfirm: '全部刪除',
  footer: (version) => `Flipdeck ${version} · 無廣告，無需帳號。牌組僅儲存在這部裝置上。`,
};

export default s;
