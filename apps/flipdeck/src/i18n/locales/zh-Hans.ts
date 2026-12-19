import type { Strings } from '../types.ts';

// Simplified Chinese has no plural forms.
const s: Strings = {
  deckTitle: '卡组',
  studyTitle: '学习',
  newDeckTitle: '新建卡组',
  renameDeckTitle: '重命名卡组',
  newCardTitle: '新建卡片',
  editCardTitle: '编辑卡片',
  pasteTitle: '粘贴卡片',
  settingsTitle: '设置',

  newDeck: '新建卡组',
  openSettings: '设置',
  heroSpoken: (n) => `今天要学习 ${n} 张卡片`,
  heroUnit: () => '张待学习',
  streak: (n) => `连续 ${n} 天`,
  study: '开始学习',
  studyNow: '立即学习',
  nothingDue: '今天已完成',
  nextStudy: (count, d) => `下次：${count} 张，${d <= 1 ? '明天' : `${d} 天后`}`,
  noDecksTitle: '还没有卡组',
  noDecksHint: '创建卡组并添加卡片，开始学习。',
  deckRowMeta: (n, fresh) => `${n} 张${fresh ? ` · ${fresh} 张新卡` : ''}`,
  deckRowSpoken: (name, n, due) => `${name}，${n} 张卡片，${due} 张待复习`,

  renameDeck: '重命名卡组',
  shareDeck: '分享卡组',
  deleteDeck: '删除卡组',
  deleteDeckTitle: (name) => `删除“${name}”？`,
  deleteDeckBody: (n) => `将删除 ${n} 张卡片及其复习记录，且无法撤销。`,
  cancel: '取消',
  delete: '删除',
  deckHeaderUnit: (_due, n) => `待复习 · 共 ${n} 张`,
  deckHeaderSpoken: (due, n) => `${due} 张待复习，共 ${n} 张`,
  addCard: '添加卡片',
  paste: '粘贴',
  noCardsTitle: '还没有卡片',
  noCardsHint: '添加卡片，或粘贴一个列表。',
  searchCards: '搜索卡片',
  clearSearch: '清除搜索',
  searchCount: (shown, total) => `共 ${total} 张，显示 ${shown} 张`,
  noMatchTitle: '没有匹配的卡片',
  noMatchHint: '试试更少的字。',
  chipNew: '新卡',
  chipDue: '今天',
  chipDays: (d) => `${d}天`,
  dueInSpoken: (d) => `${d} 天后复习`,
  editCardHint: '编辑卡片',

  undoLast: '撤销上次评分',
  undoneSpoken: '已撤销上次评分',
  answerSpoken: (back) => `答案：${back}`,
  sessionDone: '学习完成',
  sessionSummary: (reviews, remembered) => `复习 ${reviews} 次 · 记住 ${remembered}`,
  addCardsToStart: '添加卡片，开始学习。',
  back: '返回',
  undo: '撤销',
  progressSpoken: '学习进度',
  progressValue: (pos, total) => `第 ${pos} 张，共 ${total} 张`,
  frontCaption: '正面',
  answerCaption: '答案',
  tapToShow: '点按显示答案',
  showAnswer: '显示答案',
  cardSpoken: (front) => `${front}。点按显示答案`,
  cardAnsweredSpoken: (front, back) => `${front}。答案：${back}`,
  again: '重来',
  good: '记得',
  easy: '简单',
  againHint: '今天',
  intervalHint: (d) => `${d}天`,
  gradeSpoken: (g, d) => (d === null ? `${g}，本次稍后再见` : `${g}，下次 ${d} 天后`),

  front: '正面',
  back_: '背面',
  frontPlaceholder: '问题或术语',
  backPlaceholder: '答案',
  added: (n) => `已添加 ${n} 张`,
  save: '保存',
  deleteCard: '删除卡片',
  deleteCardTitle: '删除这张卡片？',
  deleteCardBody: '它的复习记录也会一并删除。',
  keep: '保留',
  fieldError: (code, max) => {
    switch (code) {
      case 'frontEmpty': return '请填写卡片正面。';
      case 'backEmpty': return '请填写卡片背面。';
      case 'frontLong': return `正面不能超过 ${max} 个字符。`;
      case 'backLong': return `背面不能超过 ${max} 个字符。`;
      case 'nameEmpty': return '请为卡组命名。';
      default: return `名称不能超过 ${max} 个字符。`;
    }
  },
  cardLimit: (max) => `Flipdeck 最多可存 ${max} 张卡片。`,
  saveCardFailed: '无法保存这张卡片。',

  deckName: '卡组名称',
  deckNamePlaceholder: '西班牙语、生物、首都…',
  create: '创建',
  deckLimit: (max) => `Flipdeck 最多可存 ${max} 个卡组。`,
  saveDeckFailed: '无法保存这个卡组。',

  pasteHeader: '每行一张卡片：正面 - 背面',
  pasteSpoken: '卡片，每行一张',
  pastePlaceholder: 'hola - 你好\nadiós - 再见',
  pasteStatus: (ready, dup, skipped) =>
    [`${ready} 张已就绪`, dup ? `${dup} 张已在卡组中` : '', skipped ? `跳过 ${skipped} 行` : '']
      .filter(Boolean)
      .join(' · '),
  addN: (n) => (n > 0 ? `添加 ${n} 张` : '添加'),
  previewTitle: '预览',
  previewMore: (n) => `+ 另有 ${n} 张`,

  studySection: '学习',
  newPerDay: '每日新卡数',
  less: (what) => `减少：${what}`,
  more: (what) => `增加：${what}`,
  aboutSection: '关于',
  privacy: '隐私',
  support: '支持',
  deleteAll: '删除所有卡组',
  deleteAllTitle: '删除所有卡组？',
  deleteAllBody: (decks, n) => `将删除 ${decks} 个卡组和 ${n} 张卡片，连同连续学习记录，且无法撤销。`,
  deleteAllConfirm: '全部删除',
  footer: (version) => `Flipdeck ${version} · 无广告，无需账号。卡组仅保存在本设备上。`,
};

export default s;
