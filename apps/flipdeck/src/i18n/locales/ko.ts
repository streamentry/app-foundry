import type { Strings } from '../types.ts';

// Korean has no plural forms.
const s: Strings = {
  deckTitle: '덱',
  studyTitle: '학습',
  newDeckTitle: '새 덱',
  renameDeckTitle: '덱 이름 변경',
  newCardTitle: '새 카드',
  editCardTitle: '카드 편집',
  pasteTitle: '카드 붙여넣기',
  settingsTitle: '설정',

  newDeck: '새 덱',
  openSettings: '설정',
  heroSpoken: (n) => `오늘 학습할 카드 ${n}장`,
  heroUnit: () => '장 학습',
  streak: (n) => `${n}일 연속`,
  study: '학습',
  studyNow: '지금 학습',
  nothingDue: '복습할 카드 없음',
  nextStudy: (count, d) => `다음: ${count}장, ${d <= 1 ? '내일' : `${d}일 후`}`,
  noDecksTitle: '아직 덱이 없습니다',
  noDecksHint: '덱을 만들고 카드를 추가해 학습을 시작하세요.',
  deckRowMeta: (n, fresh) => `${n}장${fresh ? ` · 새 카드 ${fresh}장` : ''}`,
  deckRowSpoken: (name, n, due) => `${name}, ${n}장, 복습 ${due}장`,

  renameDeck: '덱 이름 변경',
  shareDeck: '덱 공유',
  deleteDeck: '덱 삭제',
  deleteDeckTitle: (name) => `‘${name}’ 덱을 삭제할까요?`,
  deleteDeckBody: (n) => `카드 ${n}장과 복습 기록이 삭제됩니다. 이 작업은 되돌릴 수 없습니다.`,
  cancel: '취소',
  delete: '삭제',
  deckHeaderUnit: (_due, n) => `복습 · 전체 ${n}장`,
  deckHeaderSpoken: (due, n) => `복습 ${due}장, 전체 ${n}장`,
  addCard: '카드 추가',
  paste: '붙여넣기',
  noCardsTitle: '아직 카드가 없습니다',
  noCardsHint: '카드를 추가하거나 목록을 붙여넣으세요.',
  searchCards: '카드 검색',
  clearSearch: '검색어 지우기',
  searchCount: (shown, total) => `${total}장 중 ${shown}장`,
  noMatchTitle: '일치하는 카드 없음',
  noMatchHint: '글자 수를 줄여 보세요.',
  chipNew: '새 카드',
  chipDue: '오늘',
  chipDays: (d) => `${d}일`,
  dueInSpoken: (d) => `${d}일 후 복습`,
  editCardHint: '카드 편집',

  undoLast: '마지막 평가 취소',
  undoneSpoken: '마지막 평가를 취소했습니다',
  answerSpoken: (back) => `정답: ${back}`,
  sessionDone: '학습 완료',
  sessionSummary: (reviews, remembered) => `복습 ${reviews}회 · 기억 ${remembered}`,
  addCardsToStart: '카드를 추가해 학습을 시작하세요.',
  back: '뒤로',
  undo: '실행 취소',
  progressSpoken: '학습 진행률',
  progressValue: (pos, total) => `${total}장 중 ${pos}번째 카드`,
  frontCaption: '앞면',
  answerCaption: '정답',
  tapToShow: '탭하여 정답 보기',
  showAnswer: '정답 보기',
  cardSpoken: (front) => `${front}. 탭하여 정답 보기`,
  cardAnsweredSpoken: (front, back) => `${front}. 정답: ${back}`,
  again: '다시',
  good: '좋음',
  easy: '쉬움',
  againHint: '오늘',
  intervalHint: (d) => `${d}일`,
  gradeSpoken: (g, d) => (d === null ? `${g}, 다음은 이번 학습 중` : `${g}, 다음은 ${d}일 후`),

  front: '앞면',
  back_: '뒷면',
  frontPlaceholder: '질문 또는 용어',
  backPlaceholder: '정답',
  added: (n) => `${n}장 추가됨`,
  save: '저장',
  deleteCard: '카드 삭제',
  deleteCardTitle: '이 카드를 삭제할까요?',
  deleteCardBody: '복습 기록도 함께 삭제됩니다.',
  keep: '유지',
  fieldError: (code, max) => {
    switch (code) {
      case 'frontEmpty': return '카드 앞면을 입력하세요.';
      case 'backEmpty': return '카드 뒷면을 입력하세요.';
      case 'frontLong': return `앞면은 ${max}자 이하로 입력하세요.`;
      case 'backLong': return `뒷면은 ${max}자 이하로 입력하세요.`;
      case 'nameEmpty': return '덱 이름을 입력하세요.';
      default: return `이름은 ${max}자 이하로 입력하세요.`;
    }
  },
  cardLimit: (max) => `Flipdeck에는 카드를 최대 ${max}장까지 저장할 수 있습니다.`,
  saveCardFailed: '이 카드를 저장하지 못했습니다.',

  deckName: '덱 이름',
  deckNamePlaceholder: '스페인어, 생물, 수도…',
  create: '만들기',
  deckLimit: (max) => `Flipdeck에는 덱을 최대 ${max}개까지 만들 수 있습니다.`,
  saveDeckFailed: '이 덱을 저장하지 못했습니다.',

  pasteHeader: '한 줄에 카드 한 장: 앞면 - 뒷면',
  pasteSpoken: '카드, 한 줄에 한 장',
  pastePlaceholder: 'hola - 안녕\nadiós - 잘 가',
  pasteStatus: (ready, dup, skipped) =>
    [`${ready}장 준비됨`, dup ? `${dup}장은 이미 덱에 있음` : '', skipped ? `${skipped}줄 건너뜀` : '']
      .filter(Boolean)
      .join(' · '),
  addN: (n) => (n > 0 ? `${n}장 추가` : '추가'),
  previewTitle: '미리보기',
  previewMore: (n) => `+ ${n}장 더`,

  studySection: '학습',
  newPerDay: '하루 새 카드 수',
  less: (what) => `줄이기: ${what}`,
  more: (what) => `늘리기: ${what}`,
  aboutSection: '정보',
  privacy: '개인정보 처리방침',
  support: '지원',
  deleteAll: '모든 덱 삭제',
  deleteAllTitle: '모든 덱을 삭제할까요?',
  deleteAllBody: (decks, n) => `덱 ${decks}개와 카드 ${n}장, 연속 학습 기록이 삭제됩니다. 이 작업은 되돌릴 수 없습니다.`,
  deleteAllConfirm: '모두 삭제',
  footer: (version) => `Flipdeck ${version} · 광고 없음, 계정 없음. 덱은 이 기기에만 저장됩니다.`,
};

export default s;
