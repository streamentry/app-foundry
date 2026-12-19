import type { Strings } from '../types.ts';

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

const s: Strings = {
  level: { easy: 'Fácil', medium: 'Medio', hard: 'Difícil', expert: 'Experto' },
  daily: 'Diario',
  timeLabel: (spoken) => `Tiempo ${spoken}`,
  mistakesCount: (n) => plural(n, 'error', 'errores'),
  mistakesSpoken: (n) => (n === 0 ? 'Sin errores' : plural(n, 'error', 'errores')),
  openNewPuzzle: 'Empezar un sudoku nuevo',
  closeNewPuzzle: 'Cerrar opciones de sudoku nuevo',
  openSettings: 'Ajustes y estadísticas',
  dailyButton: 'Diario',
  dailySpoken: 'Jugar el sudoku diario de hoy',
  newLevelSpoken: (level) => `Sudoku nuevo, ${level}`,
  undo: 'Deshacer',
  undoSpoken: 'Deshacer la última jugada',
  erase: 'Borrar',
  eraseSpoken: 'Borrar la casilla seleccionada',
  notes: 'Notas',
  notesOn: 'Notas activadas',
  notesOff: 'Notas desactivadas',
  pause: 'Pausa',
  pauseSpoken: 'Pausar el cronómetro',
  padKey: (digit, notesMode, left) =>
    `${notesMode ? 'Nota' : 'Introducir'} ${digit}, ${left <= 0 ? 'todos colocados' : `quedan ${left}`}`,
  paused: 'En pausa',
  resume: 'Reanudar',
  resumeSpoken: 'Reanudar el sudoku',
  grid: 'Cuadrícula de sudoku',
  cell: (row, column, value, state, notes) => {
    const labels = { given: 'dado', incorrect: 'incorrecto', entered: 'introducido', empty: 'vacía' } as const;
    const what = state === 'notes' ? `notas ${notes.join(' ')}` : labels[state];
    return `Fila ${row}, columna ${column}, ${value ? `${value}, ` : ''}${what}`;
  },
  tapHint: 'Toca una casilla y luego un número.',
  fullButWrong: 'La cuadrícula está llena, pero algo se repite. Revisa filas, columnas y cuadros.',
  solvedIn: (time) => `Resuelto en ${time}`,
  bestFor: (level, time) => `mejor ${level.toLowerCase()} ${time}`,
  newBest: 'Nuevo récord',
  newPuzzle: 'Nuevo sudoku',
  newPuzzleSpoken: 'Empezar un sudoku nuevo',
  confirmTitle: '¿Empezar un sudoku nuevo?',
  confirmBody: 'Se perderán el sudoku actual y su tiempo.',
  keepPlaying: 'Seguir jugando',
  confirmNew: 'Nuevo sudoku',
  duration: (h, m, s) =>
    [h ? plural(h, 'hora', 'horas') : '', m ? plural(m, 'minuto', 'minutos') : '', s ? plural(s, 'segundo', 'segundos') : '']
      .filter(Boolean)
      .join(' '),
  zeroSeconds: '0 segundos',
  settingsTitle: 'Ajustes',
  statistics: 'Estadísticas',
  play: 'Juego',
  about: 'Acerca de',
  solvedCount: (n) => `${n} ${n === 1 ? 'resuelto' : 'resueltos'}`,
  statsRow: (level, solved, bestSpoken) =>
    `${level}: ${solved} ${solved === 1 ? 'resuelto' : 'resueltos'}${bestSpoken ? `, mejor tiempo ${bestSpoken}` : ''}`,
  showMistakes: 'Mostrar errores',
  showMistakesOn: 'Marca los números incorrectos al colocarlos.',
  showMistakesOff: 'Solo se marcan los números repetidos.',
  privacy: 'Privacidad',
  support: 'Soporte',
  resetStats: 'Restablecer estadísticas',
  resetTitle: '¿Restablecer estadísticas?',
  resetBody: 'Se borran los recuentos de resueltos y los mejores tiempos. El sudoku actual se conserva.',
  cancel: 'Cancelar',
  reset: 'Restablecer',
  footer: 'Sin anuncios ni cuenta. Tus partidas se quedan en este dispositivo.',
};

export default s;
