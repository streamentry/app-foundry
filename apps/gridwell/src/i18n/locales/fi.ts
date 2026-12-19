import type { Strings } from '../types.ts';

/** Finnish counted nouns: 1 takes the nominative singular, everything else the partitive. */
const counted = (n: number, one: string, partitive: string): string => `${n} ${n === 1 ? one : partitive}`;

const s: Strings = {
  level: { easy: 'Helppo', medium: 'Keskitaso', hard: 'Vaikea', expert: 'Ekspertti' },
  daily: 'Päivittäinen',
  timeLabel: (spoken) => `Aika ${spoken}`,
  mistakesCount: (n) => counted(n, 'virhe', 'virhettä'),
  mistakesSpoken: (n) => (n === 0 ? 'Ei virheitä' : counted(n, 'virhe', 'virhettä')),
  openNewPuzzle: 'Aloita uusi sudoku',
  closeNewPuzzle: 'Sulje uuden sudokun valinnat',
  openSettings: 'Asetukset ja tilastot',
  dailyButton: 'Päivän sudoku',
  dailySpoken: 'Pelaa päivän sudoku',
  newLevelSpoken: (level) => `Uusi sudoku, ${level}`,
  undo: 'Kumoa',
  undoSpoken: 'Kumoa viimeisin siirto',
  erase: 'Poista',
  eraseSpoken: 'Poista valittu ruutu',
  notes: 'Merkinnät',
  notesOn: 'Merkinnät päällä',
  notesOff: 'Merkinnät pois',
  pause: 'Tauko',
  pauseSpoken: 'Keskeytä ajastin',
  padKey: (digit, notesMode, left) =>
    `${notesMode ? 'Merkitse' : 'Syötä'} ${digit}, ${left <= 0 ? 'kaikki paikallaan' : `${left} jäljellä`}`,
  paused: 'Tauolla',
  resume: 'Jatka',
  resumeSpoken: 'Jatka sudokua',
  grid: 'Sudokuruudukko',
  cell: (row, column, value, state, notes) => {
    const labels = { given: 'annettu', incorrect: 'väärin', entered: 'syötetty', empty: 'tyhjä' } as const;
    const what = state === 'notes' ? `merkinnät ${notes.join(' ')}` : labels[state];
    return `Rivi ${row}, sarake ${column}, ${value ? `${value}, ` : ''}${what}`;
  },
  tapHint: 'Napauta ruutua ja sitten numeroa.',
  fullButWrong: 'Ruudukko on täynnä, mutta jokin toistuu. Tarkista rivit, sarakkeet ja lohkot.',
  solvedIn: (time) => `Ratkaistu ajassa ${time}`,
  bestFor: (level, time) => `paras ${level.toLowerCase()} ${time}`,
  newBest: 'Uusi ennätys',
  newPuzzle: 'Uusi sudoku',
  newPuzzleSpoken: 'Aloita uusi sudoku',
  confirmTitle: 'Aloitetaanko uusi sudoku?',
  confirmBody: 'Nykyinen sudoku ja sen aika menetetään.',
  keepPlaying: 'Jatka peliä',
  confirmNew: 'Uusi sudoku',
  duration: (h, m, s) =>
    [
      h ? counted(h, 'tunti', 'tuntia') : '',
      m ? counted(m, 'minuutti', 'minuuttia') : '',
      s ? counted(s, 'sekunti', 'sekuntia') : '',
    ]
      .filter(Boolean)
      .join(' '),
  zeroSeconds: '0 sekuntia',
  settingsTitle: 'Asetukset',
  statistics: 'Tilastot',
  play: 'Peli',
  about: 'Tietoja',
  solvedCount: (n) => `${n} ratkaistu`,
  statsRow: (level, solved, bestSpoken) => `${level}: ${solved} ratkaistu${bestSpoken ? `, paras aika ${bestSpoken}` : ''}`,
  showMistakes: 'Näytä virheet',
  showMistakesOn: 'Merkitse väärät numerot heti, kun asetat ne.',
  showMistakesOff: 'Vain toistuvat numerot merkitään.',
  privacy: 'Tietosuoja',
  support: 'Tuki',
  resetStats: 'Nollaa tilastot',
  resetTitle: 'Nollataanko tilastot?',
  resetBody: 'Ratkaisumäärät ja parhaat ajat poistetaan. Nykyinen sudoku säilyy.',
  cancel: 'Peruuta',
  reset: 'Nollaa',
  footer: 'Ei mainoksia, ei tiliä. Pelisi pysyvät tällä laitteella.',
};

export default s;
