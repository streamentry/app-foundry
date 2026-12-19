import type { CellState, Strings } from '../types.ts';

const cellStates: Readonly<Record<Exclude<CellState, 'notes'>, string>> = {
  given: '기본 숫자',
  incorrect: '오답',
  entered: '입력됨',
  empty: '비어 있음',
};

const s: Strings = {
  level: { easy: '쉬움', medium: '보통', hard: '어려움', expert: '전문가' },
  daily: '오늘의',
  timeLabel: (spoken) => `시간 ${spoken}`,
  mistakesCount: (n) => `실수 ${n}회`,
  mistakesSpoken: (n) => (n === 0 ? '실수 없음' : `실수 ${n}회`),
  openNewPuzzle: '새 퍼즐 시작',
  closeNewPuzzle: '새 퍼즐 옵션 닫기',
  openSettings: '설정 및 통계',
  dailyButton: '오늘의 퍼즐',
  dailySpoken: '오늘의 퍼즐 플레이',
  newLevelSpoken: (level) => `새 퍼즐, ${level}`,
  undo: '실행 취소',
  undoSpoken: '마지막 동작 실행 취소',
  erase: '지우기',
  eraseSpoken: '선택한 칸 지우기',
  notes: '메모',
  notesOn: '메모 켜짐',
  notesOff: '메모 꺼짐',
  pause: '일시정지',
  pauseSpoken: '타이머 일시정지',
  padKey: (digit, notesMode, left) =>
    `${notesMode ? '메모' : '입력'} ${digit}, ${left <= 0 ? '모두 배치됨' : `${left}개 남음`}`,
  paused: '일시정지됨',
  resume: '계속',
  resumeSpoken: '퍼즐 계속하기',
  grid: '스도쿠 판',
  cell: (row, column, value, state, notes) => {
    const what = state === 'notes' ? `메모 ${notes.join(' ')}` : cellStates[state];
    return `${row}행 ${column}열, ${value ? `${value}, ` : ''}${what}`;
  },
  tapHint: '칸을 누른 다음 숫자를 누르세요.',
  fullButWrong: '칸이 모두 찼지만 겹치는 숫자가 있습니다. 행, 열, 블록을 확인하세요.',
  solvedIn: (time) => `${time} 만에 완료`,
  bestFor: (level, time) => `${level} 최고 기록 ${time}`,
  newBest: '신기록',
  newPuzzle: '새 퍼즐',
  newPuzzleSpoken: '새 퍼즐 시작',
  confirmTitle: '새 퍼즐을 시작할까요?',
  confirmBody: '현재 퍼즐과 시간이 사라집니다.',
  keepPlaying: '계속 플레이',
  confirmNew: '새 퍼즐',
  duration: (h, m, s) => [h ? `${h}시간` : '', m ? `${m}분` : '', s ? `${s}초` : ''].filter(Boolean).join(' '),
  zeroSeconds: '0초',
  settingsTitle: '설정',
  statistics: '통계',
  play: '플레이',
  about: '정보',
  solvedCount: (n) => `${n}개 완료`,
  statsRow: (level, solved, bestSpoken) =>
    `${level}: ${solved}개 완료${bestSpoken ? `, 최고 기록 ${bestSpoken}` : ''}`,
  showMistakes: '실수 표시',
  showMistakesOn: '틀린 숫자를 입력하는 즉시 표시합니다.',
  showMistakesOff: '겹치는 숫자만 표시합니다.',
  privacy: '개인정보 처리방침',
  support: '지원',
  resetStats: '통계 초기화',
  resetTitle: '통계를 초기화할까요?',
  resetBody: '완료 횟수와 최고 기록이 삭제됩니다. 현재 퍼즐은 유지됩니다.',
  cancel: '취소',
  reset: '초기화',
  footer: '광고 없음, 계정 없음. 모든 데이터는 이 기기에만 저장됩니다.',
};

export default s;
