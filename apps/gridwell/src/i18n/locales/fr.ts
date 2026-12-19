import type { CellState, Strings } from '../types.ts';

const plural = (n: number, one: string, many: string): string => `${n} ${n < 2 ? one : many}`;

const stateWord: Record<CellState, string> = {
  given: 'donné',
  incorrect: 'incorrect',
  entered: 'saisi',
  notes: 'notes',
  empty: 'vide',
};

const s: Strings = {
  level: { easy: 'Facile', medium: 'Moyen', hard: 'Difficile', expert: 'Expert' },
  daily: 'Du jour',
  timeLabel: (spoken) => `Temps : ${spoken}`,
  mistakesCount: (n) => plural(n, 'erreur', 'erreurs'),
  mistakesSpoken: (n) => (n === 0 ? 'Aucune erreur' : plural(n, 'erreur', 'erreurs')),
  openNewPuzzle: 'Nouvelle grille',
  closeNewPuzzle: 'Fermer les options de nouvelle grille',
  openSettings: 'Réglages et statistiques',
  dailyButton: 'Du jour',
  dailySpoken: 'Jouer la grille du jour',
  newLevelSpoken: (level) => `Nouvelle grille, niveau ${level.toLowerCase()}`,
  undo: 'Annuler',
  undoSpoken: 'Annuler le dernier coup',
  erase: 'Effacer',
  eraseSpoken: 'Effacer la case sélectionnée',
  notes: 'Notes',
  notesOn: 'Notes activées',
  notesOff: 'Notes désactivées',
  pause: 'Pause',
  pauseSpoken: 'Mettre le chrono en pause',
  padKey: (digit, notesMode, left) =>
    `${notesMode ? 'Note' : 'Saisir'} ${digit}, ${left <= 0 ? 'tous placés' : `${left} restant${left > 1 ? 's' : ''}`}`,
  paused: 'En pause',
  resume: 'Reprendre',
  resumeSpoken: 'Reprendre la partie',
  grid: 'Grille de sudoku',
  cell: (row, column, value, state, notes) => {
    const what = state === 'notes' ? `notes ${notes.join(' ')}` : stateWord[state];
    return `Ligne ${row}, colonne ${column}, ${value ? `${value}, ` : ''}${what}`;
  },
  tapHint: 'Touchez une case, puis un chiffre.',
  fullButWrong: 'La grille est pleine, mais un chiffre se répète. Vérifiez les lignes, colonnes et blocs.',
  solvedIn: (time) => `Résolu en ${time}`,
  bestFor: (level, time) => `record ${level.toLowerCase()} ${time}`,
  newBest: 'Nouveau record',
  newPuzzle: 'Nouvelle grille',
  newPuzzleSpoken: 'Commencer une nouvelle grille',
  confirmTitle: 'Commencer une nouvelle grille ?',
  confirmBody: 'La grille en cours et son temps seront perdus.',
  keepPlaying: 'Continuer',
  confirmNew: 'Nouvelle grille',
  duration: (h, m, sec) =>
    [h ? plural(h, 'heure', 'heures') : '', m ? plural(m, 'minute', 'minutes') : '', sec ? plural(sec, 'seconde', 'secondes') : '']
      .filter(Boolean)
      .join(' '),
  zeroSeconds: '0 seconde',
  settingsTitle: 'Réglages',
  statistics: 'Statistiques',
  play: 'Jeu',
  about: 'À propos',
  solvedCount: (n) => `${n} résolu${n > 1 ? 's' : ''}`,
  statsRow: (level, solved, bestSpoken) =>
    `${level} : ${solved} résolu${solved > 1 ? 's' : ''}${bestSpoken ? `, meilleur temps ${bestSpoken}` : ''}`,
  showMistakes: 'Afficher les erreurs',
  showMistakesOn: 'Les mauvais chiffres sont signalés dès que vous les placez.',
  showMistakesOff: 'Seuls les chiffres en double sont signalés.',
  privacy: 'Confidentialité',
  support: 'Assistance',
  resetStats: 'Réinitialiser les statistiques',
  resetTitle: 'Réinitialiser les statistiques ?',
  resetBody: 'Les grilles résolues et les meilleurs temps seront supprimés. La grille en cours est conservée.',
  cancel: 'Annuler',
  reset: 'Réinitialiser',
  footer: 'Sans publicité, sans compte. Tes parties restent sur cet appareil.',
};

export default s;
