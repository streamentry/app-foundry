import type { CellState, Strings } from '../types.ts';

const cellStates: Readonly<Record<Exclude<CellState, 'notes'>, string>> = {
  given: '题目数字',
  incorrect: '错误',
  entered: '已填写',
  empty: '空白',
};

const s: Strings = {
  level: { easy: '简单', medium: '中等', hard: '困难', expert: '专家' },
  daily: '每日',
  timeLabel: (spoken) => `用时 ${spoken}`,
  mistakesCount: (n) => `${n} 个错误`,
  mistakesSpoken: (n) => (n === 0 ? '没有错误' : `${n} 个错误`),
  openNewPuzzle: '开始新谜题',
  closeNewPuzzle: '关闭新谜题选项',
  openSettings: '设置和统计',
  dailyButton: '每日',
  dailySpoken: '玩今日每日谜题',
  newLevelSpoken: (level) => `新谜题，${level}`,
  undo: '撤销',
  undoSpoken: '撤销上一步',
  erase: '擦除',
  eraseSpoken: '擦除所选格子',
  notes: '笔记',
  notesOn: '笔记已开启',
  notesOff: '笔记已关闭',
  pause: '暂停',
  pauseSpoken: '暂停计时',
  padKey: (digit, notesMode, left) =>
    `${notesMode ? '笔记' : '填入'} ${digit}，${left <= 0 ? '已全部填完' : `还剩 ${left} 个`}`,
  paused: '已暂停',
  resume: '继续',
  resumeSpoken: '继续游戏',
  grid: '数独棋盘',
  cell: (row, column, value, state, notes) => {
    const what = state === 'notes' ? `笔记 ${notes.join(' ')}` : cellStates[state];
    return `第 ${row} 行，第 ${column} 列，${value ? `${value}，` : ''}${what}`;
  },
  tapHint: '点按格子，然后选择数字。',
  fullButWrong: '格子已填满，但有重复数字。请检查行、列和宫。',
  solvedIn: (time) => `用时 ${time} 完成`,
  bestFor: (level, time) => `${level}最佳 ${time}`,
  newBest: '新纪录',
  newPuzzle: '新谜题',
  newPuzzleSpoken: '开始新谜题',
  confirmTitle: '开始新谜题？',
  confirmBody: '当前谜题和用时将会丢失。',
  keepPlaying: '继续游戏',
  confirmNew: '新谜题',
  duration: (h, m, s) => `${h ? `${h}小时` : ''}${m ? `${m}分钟` : ''}${s ? `${s}秒` : ''}`,
  zeroSeconds: '0秒',
  settingsTitle: '设置',
  statistics: '统计',
  play: '游戏',
  about: '关于',
  solvedCount: (n) => `已完成 ${n} 题`,
  statsRow: (level, solved, bestSpoken) =>
    `${level}：已完成 ${solved} 题${bestSpoken ? `，最佳用时 ${bestSpoken}` : ''}`,
  showMistakes: '显示错误',
  showMistakesOn: '填入错误数字时立即标记。',
  showMistakesOff: '仅标记重复的数字。',
  privacy: '隐私',
  support: '支持',
  resetStats: '重置统计',
  resetTitle: '重置统计？',
  resetBody: '完成数量和最佳用时将被删除。当前谜题会保留。',
  cancel: '取消',
  reset: '重置',
  footer: '无广告，无需账号。所有数据都保存在此设备上。',
};

export default s;
