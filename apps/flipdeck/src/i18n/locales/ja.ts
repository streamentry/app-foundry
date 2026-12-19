import type { Strings } from '../types.ts';

// Japanese has no plural forms.
const s: Strings = {
  deckTitle: 'デッキ',
  studyTitle: '学習',
  newDeckTitle: '新規デッキ',
  renameDeckTitle: 'デッキ名を変更',
  newCardTitle: '新規カード',
  editCardTitle: 'カードを編集',
  pasteTitle: 'カードを貼り付け',
  settingsTitle: '設定',

  newDeck: '新規デッキ',
  openSettings: '設定',
  heroSpoken: (n) => `今日の学習は${n}枚`,
  heroUnit: () => '枚を学習',
  streak: (n) => `${n}日連続`,
  study: '学習',
  studyNow: '今すぐ学習',
  nothingDue: '復習なし',
  nextStudy: (count, d) => `次: ${count}枚、${d <= 1 ? '明日' : `${d}日後`}`,
  noDecksTitle: 'デッキがありません',
  noDecksHint: 'デッキを作成し、カードを追加して学習を始めましょう。',
  deckRowMeta: (n, fresh) => `${n}枚${fresh ? ` · 新規${fresh}枚` : ''}`,
  deckRowSpoken: (name, n, due) => `${name}、${n}枚、期限${due}枚`,

  renameDeck: 'デッキ名を変更',
  shareDeck: 'デッキを共有',
  deleteDeck: 'デッキを削除',
  deleteDeckTitle: (name) => `「${name}」を削除しますか？`,
  deleteDeckBody: (n) => `${n}枚のカードと復習履歴が削除されます。この操作は取り消せません。`,
  cancel: 'キャンセル',
  delete: '削除',
  deckHeaderUnit: (_due, n) => `枚が期限 · 全${n}枚`,
  deckHeaderSpoken: (due, n) => `期限${due}枚、全${n}枚`,
  addCard: 'カードを追加',
  paste: '貼り付け',
  noCardsTitle: 'カードがありません',
  noCardsHint: 'カードを追加するか、リストを貼り付けます。',
  searchCards: 'カードを検索',
  clearSearch: '検索をクリア',
  searchCount: (shown, total) => `${total}枚中${shown}枚`,
  noMatchTitle: '一致するカードなし',
  noMatchHint: '文字数を減らしてみてください。',
  chipNew: '新規',
  chipDue: '期限',
  chipDays: (d) => `${d}日`,
  dueInSpoken: (d) => `${d}日後に期限`,
  editCardHint: 'カードを編集',

  undoLast: '直前の評価を取り消す',
  undoneSpoken: '直前の評価を取り消しました',
  answerSpoken: (back) => `答え: ${back}`,
  sessionDone: '学習完了',
  sessionSummary: (reviews, remembered) => `復習${reviews}回 · 正解${remembered}`,
  addCardsToStart: 'カードを追加して学習を始めましょう。',
  back: '戻る',
  undo: '取り消す',
  progressSpoken: '学習の進捗',
  progressValue: (pos, total) => `${total}枚中${pos}枚目`,
  frontCaption: '表',
  answerCaption: '答え',
  tapToShow: 'タップして答えを表示',
  showAnswer: '答えを見る',
  cardSpoken: (front) => `${front}。タップして答えを表示`,
  cardAnsweredSpoken: (front, back) => `${front}。答え: ${back}`,
  again: 'もう一度',
  good: 'できた',
  easy: '簡単',
  againHint: '今日',
  intervalHint: (d) => `${d}日`,
  gradeSpoken: (g, d) => (d === null ? `${g}、次はこのセッション内` : `${g}、次は${d}日後`),

  front: '表',
  back_: '裏',
  frontPlaceholder: '問題または用語',
  backPlaceholder: '答え',
  added: (n) => `${n}枚追加`,
  save: '保存',
  deleteCard: 'カードを削除',
  deleteCardTitle: 'このカードを削除しますか？',
  deleteCardBody: '復習履歴も削除されます。',
  keep: '残す',
  fieldError: (code, max) => {
    switch (code) {
      case 'frontEmpty': return 'カードの表を入力してください。';
      case 'backEmpty': return 'カードの裏を入力してください。';
      case 'frontLong': return `表は${max}文字以内にしてください。`;
      case 'backLong': return `裏は${max}文字以内にしてください。`;
      case 'nameEmpty': return 'デッキ名を入力してください。';
      default: return `名前は${max}文字以内にしてください。`;
    }
  },
  cardLimit: (max) => `Flipdeckには最大${max}枚のカードを保存できます。`,
  saveCardFailed: 'このカードを保存できませんでした。',

  deckName: 'デッキ名',
  deckNamePlaceholder: 'スペイン語、生物、首都…',
  create: '作成',
  deckLimit: (max) => `Flipdeckには最大${max}個のデッキを作成できます。`,
  saveDeckFailed: 'このデッキを保存できませんでした。',

  pasteHeader: '1行に1枚: 表 - 裏',
  pasteSpoken: 'カード（1行に1枚）',
  pastePlaceholder: 'hola - こんにちは\nadiós - さようなら',
  pasteStatus: (ready, dup, skipped) =>
    [`${ready}枚準備完了`, dup ? `${dup}枚は登録済み` : '', skipped ? `${skipped}行をスキップ` : '']
      .filter(Boolean)
      .join(' · '),
  addN: (n) => (n > 0 ? `${n}枚追加` : '追加'),
  previewTitle: 'プレビュー',
  previewMore: (n) => `+ 他${n}枚`,

  studySection: '学習',
  newPerDay: '1日の新規カード数',
  less: (what) => `減らす: ${what}`,
  more: (what) => `増やす: ${what}`,
  aboutSection: '情報',
  privacy: 'プライバシー',
  support: 'サポート',
  deleteAll: 'すべてのデッキを削除',
  deleteAllTitle: 'すべてのデッキを削除しますか？',
  deleteAllBody: (decks, n) => `${decks}個のデッキと${n}枚のカード、連続記録が削除されます。この操作は取り消せません。`,
  deleteAllConfirm: 'すべて削除',
  footer: (version) => `Flipdeck ${version} · 広告なし、アカウント不要。デッキはこのデバイスに保存されます。`,
};

export default s;
