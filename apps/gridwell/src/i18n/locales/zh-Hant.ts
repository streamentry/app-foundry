import type { CellState, Strings } from '../types.ts';

const cellStates: Readonly<Record<Exclude<CellState, 'notes'>, string>> = {
  given: '題目數字',
  incorrect: '錯誤',
  entered: '已填寫',
  empty: '空白',
};

const s: Strings = {
  level: { easy: '簡單', medium: '中等', hard: '困難', expert: '專家' },
  daily: '每日',
  timeLabel: (spoken) => `時間 ${spoken}`,
  mistakesCount: (n) => `${n} 個錯誤`,
  mistakesSpoken: (n) => (n === 0 ? '沒有錯誤' : `${n} 個錯誤`),
  openNewPuzzle: '開始新謎題',
  closeNewPuzzle: '關閉新謎題選項',
  openSettings: '設定與統計資料',
  dailyButton: '每日',
  dailySpoken: '玩今日每日謎題',
  newLevelSpoken: (level) => `新謎題，${level}`,
  undo: '復原',
  undoSpoken: '復原上一步',
  erase: '清除',
  eraseSpoken: '清除所選格子',
  notes: '筆記',
  notesOn: '筆記已開啟',
  notesOff: '筆記已關閉',
  pause: '暫停',
  pauseSpoken: '暫停計時',
  padKey: (digit, notesMode, left) =>
    `${notesMode ? '筆記' : '填入'} ${digit}，${left <= 0 ? '已全部填完' : `還剩 ${left} 個`}`,
  paused: '已暫停',
  resume: '繼續',
  resumeSpoken: '繼續遊戲',
  grid: '數獨棋盤',
  cell: (row, column, value, state, notes) => {
    const what = state === 'notes' ? `筆記 ${notes.join(' ')}` : cellStates[state];
    return `第 ${row} 列，第 ${column} 行，${value ? `${value}，` : ''}${what}`;
  },
  tapHint: '點一下格子，然後選擇數字。',
  fullButWrong: '格子已填滿，但有重複的數字。請檢查列、行和宮。',
  solvedIn: (time) => `用時 ${time} 完成`,
  bestFor: (level, time) => `${level}最佳 ${time}`,
  newBest: '新紀錄',
  newPuzzle: '新謎題',
  newPuzzleSpoken: '開始新謎題',
  confirmTitle: '開始新謎題？',
  confirmBody: '目前的謎題和時間將會遺失。',
  keepPlaying: '繼續遊戲',
  confirmNew: '新謎題',
  duration: (h, m, s) => `${h ? `${h}小時` : ''}${m ? `${m}分鐘` : ''}${s ? `${s}秒` : ''}`,
  zeroSeconds: '0秒',
  settingsTitle: '設定',
  statistics: '統計資料',
  play: '遊戲',
  about: '關於',
  solvedCount: (n) => `已完成 ${n} 題`,
  statsRow: (level, solved, bestSpoken) =>
    `${level}：已完成 ${solved} 題${bestSpoken ? `，最佳時間 ${bestSpoken}` : ''}`,
  showMistakes: '顯示錯誤',
  showMistakesOn: '填入錯誤數字時立即標示。',
  showMistakesOff: '僅標示重複的數字。',
  privacy: '隱私權',
  support: '支援',
  resetStats: '重置統計資料',
  resetTitle: '要重置統計資料嗎？',
  resetBody: '完成數量和最佳時間將被刪除。目前的謎題會保留。',
  cancel: '取消',
  reset: '重置',
  footer: '無廣告，不需帳號。所有資料都儲存在這部裝置上。',
};

export default s;
