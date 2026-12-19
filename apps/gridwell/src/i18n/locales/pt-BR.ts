import type { CellState, Strings } from '../types.ts';

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

const stateWord: Record<CellState, string> = {
  given: 'dado',
  incorrect: 'incorreto',
  entered: 'preenchido',
  notes: 'notas',
  empty: 'vazio',
};

const s: Strings = {
  level: { easy: 'Fácil', medium: 'Médio', hard: 'Difícil', expert: 'Especialista' },
  daily: 'Diário',
  timeLabel: (spoken) => `Tempo: ${spoken}`,
  mistakesCount: (n) => plural(n, 'erro', 'erros'),
  mistakesSpoken: (n) => (n === 0 ? 'Nenhum erro' : plural(n, 'erro', 'erros')),
  openNewPuzzle: 'Iniciar um novo jogo',
  closeNewPuzzle: 'Fechar as opções de novo jogo',
  openSettings: 'Ajustes e estatísticas',
  dailyButton: 'Diário',
  dailySpoken: 'Jogar o desafio de hoje',
  newLevelSpoken: (level) => `Novo jogo ${level.toLowerCase()}`,
  undo: 'Desfazer',
  undoSpoken: 'Desfazer a última jogada',
  erase: 'Apagar',
  eraseSpoken: 'Apagar o quadrado selecionado',
  notes: 'Notas',
  notesOn: 'Notas ativadas',
  notesOff: 'Notas desativadas',
  pause: 'Pausar',
  pauseSpoken: 'Pausar o cronômetro',
  padKey: (digit, notesMode, left) =>
    `${notesMode ? 'Nota' : 'Inserir'} ${digit}, ${left <= 0 ? 'todos colocados' : `${left} ${left === 1 ? 'restante' : 'restantes'}`}`,
  paused: 'Pausado',
  resume: 'Retomar',
  resumeSpoken: 'Retomar o jogo',
  grid: 'Grade de sudoku',
  cell: (row, column, value, state, notes) => {
    const what = state === 'notes' ? `notas ${notes.join(' ')}` : stateWord[state];
    return `Linha ${row}, coluna ${column}, ${value ? `${value}, ` : ''}${what}`;
  },
  tapHint: 'Toque em um quadrado e depois em um número.',
  fullButWrong: 'A grade está cheia, mas há números repetidos. Confira linhas, colunas e blocos.',
  solvedIn: (time) => `Resolvido em ${time}`,
  bestFor: (level, time) => `recorde ${level.toLowerCase()} ${time}`,
  newBest: 'Novo recorde',
  newPuzzle: 'Novo jogo',
  newPuzzleSpoken: 'Iniciar um novo jogo',
  confirmTitle: 'Iniciar um novo jogo?',
  confirmBody: 'O jogo atual e o respectivo tempo serão perdidos.',
  keepPlaying: 'Continuar',
  confirmNew: 'Novo jogo',
  duration: (h, m, sec) =>
    [h ? plural(h, 'hora', 'horas') : '', m ? plural(m, 'minuto', 'minutos') : '', sec ? plural(sec, 'segundo', 'segundos') : '']
      .filter(Boolean)
      .join(' '),
  zeroSeconds: '0 segundos',
  settingsTitle: 'Ajustes',
  statistics: 'Estatísticas',
  play: 'Jogo',
  about: 'Sobre',
  solvedCount: (n) => `${n} ${n === 1 ? 'resolvido' : 'resolvidos'}`,
  statsRow: (level, solved, bestSpoken) =>
    `${level}: ${solved} ${solved === 1 ? 'resolvido' : 'resolvidos'}${bestSpoken ? `, melhor tempo ${bestSpoken}` : ''}`,
  showMistakes: 'Mostrar erros',
  showMistakesOn: 'Os números errados são assinalados ao colocá-los.',
  showMistakesOff: 'Só os números repetidos são assinalados.',
  privacy: 'Privacidade',
  support: 'Suporte',
  resetStats: 'Redefinir estatísticas',
  resetTitle: 'Redefinir as estatísticas?',
  resetBody: 'As contagens de resolvidos e os melhores tempos são apagados. O jogo atual é mantido.',
  cancel: 'Cancelar',
  reset: 'Redefinir',
  footer: 'Sem anúncios, sem conta. Suas partidas ficam neste dispositivo.',
};

export default s;
