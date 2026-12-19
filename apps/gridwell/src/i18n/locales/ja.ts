import type { CellState, Strings } from '../types.ts';

const cellStates: Readonly<Record<Exclude<CellState, 'notes'>, string>> = {
  given: '初期値',
  incorrect: '間違い',
  entered: '入力済み',
  empty: '空欄',
};

const s: Strings = {
  level: { easy: '初級', medium: '中級', hard: '上級', expert: '達人' },
  daily: 'デイリー',
  timeLabel: (spoken) => `経過時間 ${spoken}`,
  mistakesCount: (n) => `ミス ${n}回`,
  mistakesSpoken: (n) => (n === 0 ? 'ミスなし' : `ミス ${n}回`),
  openNewPuzzle: '新しいパズルを始める',
  closeNewPuzzle: '新しいパズルの選択を閉じる',
  openSettings: '設定と統計',
  dailyButton: 'デイリー',
  dailySpoken: '今日のデイリーパズルをプレイ',
  newLevelSpoken: (level) => `新しいパズル、${level}`,
  undo: '元に戻す',
  undoSpoken: '直前の操作を元に戻す',
  erase: '消す',
  eraseSpoken: '選択中のマスを消す',
  notes: 'メモ',
  notesOn: 'メモ オン',
  notesOff: 'メモ オフ',
  pause: '一時停止',
  pauseSpoken: 'タイマーを一時停止',
  padKey: (digit, notesMode, left) =>
    `${notesMode ? 'メモ' : '入力'} ${digit}、${left <= 0 ? 'すべて配置済み' : `残り${left}個`}`,
  paused: '一時停止中',
  resume: '再開',
  resumeSpoken: 'パズルを再開',
  grid: '数独の盤面',
  cell: (row, column, value, state, notes) => {
    const what = state === 'notes' ? `メモ ${notes.join(' ')}` : cellStates[state];
    return `${row}行${column}列、${value ? `${value}、` : ''}${what}`;
  },
  tapHint: 'マスをタップしてから数字を選びます。',
  fullButWrong: 'すべて埋まりましたが、重複があります。行・列・ブロックを確認してください。',
  solvedIn: (time) => `クリアタイム ${time}`,
  bestFor: (level, time) => `${level}のベスト ${time}`,
  newBest: '自己ベスト更新',
  newPuzzle: '新しいパズル',
  newPuzzleSpoken: '新しいパズルを始める',
  confirmTitle: '新しいパズルを始めますか？',
  confirmBody: '現在のパズルと経過時間は失われます。',
  keepPlaying: '続ける',
  confirmNew: '新しいパズル',
  duration: (h, m, s) => `${h ? `${h}時間` : ''}${m ? `${m}分` : ''}${s ? `${s}秒` : ''}`,
  zeroSeconds: '0秒',
  settingsTitle: '設定',
  statistics: '統計',
  play: 'プレイ',
  about: 'このアプリについて',
  solvedCount: (n) => `${n}問クリア`,
  statsRow: (level, solved, bestSpoken) =>
    `${level}：${solved}問クリア${bestSpoken ? `、ベストタイム ${bestSpoken}` : ''}`,
  showMistakes: 'ミスを表示',
  showMistakesOn: '間違った数字を入力時に表示します。',
  showMistakesOff: '重複する数字のみ表示します。',
  privacy: 'プライバシー',
  support: 'サポート',
  resetStats: '統計をリセット',
  resetTitle: '統計をリセットしますか？',
  resetBody: 'クリア数とベストタイムが削除されます。現在のパズルは残ります。',
  cancel: 'キャンセル',
  reset: 'リセット',
  footer: '広告なし、アカウント不要。ゲームのデータはこのデバイス内に保存されます。',
};

export default s;
