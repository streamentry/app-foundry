/** Every user-facing string in Gridwell. Each locale file implements all of it, so a missing string is a type error.
 *  Functions take numbers and already-formatted values and return the whole phrase, so each language owns its own
 *  word order and plural forms. Digits on the board and the pad stay Western (1–9) in every language. */
export type CellState = 'given' | 'incorrect' | 'entered' | 'notes' | 'empty';
export type Level = 'easy' | 'medium' | 'hard' | 'expert';

export interface Strings {
  /** Difficulty names as shown on buttons and in the header ("Easy"). */
  level: Readonly<Record<Level, string>>;
  /** Header prefix before the level for today's puzzle ("Daily"). Shown upper-cased in scripts that have case. */
  daily: string;

  // Header
  /** Spoken timer: "Time 4 minutes 28 seconds". `spoken` comes from `duration`. */
  timeLabel: (spoken: string) => string;
  /** Visible mistake counter: "0 mistakes", "1 mistake", "3 mistakes". */
  mistakesCount: (n: number) => string;
  /** Spoken mistake count: "No mistakes", "1 mistake", "3 mistakes". */
  mistakesSpoken: (n: number) => string;
  openNewPuzzle: string; // icon button, spoken: "Start a new puzzle"
  closeNewPuzzle: string; // icon button, spoken: "Close new puzzle options"
  openSettings: string; // icon button, spoken: "Settings and statistics"

  // New puzzle picker
  dailyButton: string; // button label, 1 word: "Daily"
  dailySpoken: string; // "Play today's daily puzzle"
  newLevelSpoken: (level: string) => string; // "New Hard puzzle"

  // Tools (visible labels are one short word)
  undo: string;
  undoSpoken: string; // "Undo last move"
  erase: string;
  eraseSpoken: string; // "Erase selected square"
  notes: string;
  notesOn: string; // spoken state "Notes on"
  notesOff: string; // spoken state "Notes off"
  pause: string;
  pauseSpoken: string; // "Pause the timer"
  /** Number pad key: notes ? "Note 3" : "Enter 3", plus ", all placed" when left is 0, else ", 4 left". */
  padKey: (digit: number, notesMode: boolean, left: number) => string;

  // Paused cover
  paused: string; // heading "Paused"
  resume: string; // button label "Resume"
  resumeSpoken: string; // "Resume the puzzle"

  // Board
  grid: string; // "Sudoku grid"
  /** Square label: "Row 3, column 5, 7, entered". value is 0 for an empty square; notes lists the pencil digits. */
  cell: (row: number, column: number, value: number, state: CellState, notes: readonly number[]) => string;

  // Hints under the pad
  tapHint: string; // "Tap a square, then a number."
  fullButWrong: string; // "The grid is full but something repeats. Check rows, columns and boxes."

  // Solved card
  /** "Solved in 4:28" (visible, time is m:ss) and "Solved in 4 minutes 28 seconds" (spoken). */
  solvedIn: (time: string) => string;
  /** Appended after the mistakes: "best medium 4:28". level is the level name as given in `level`. */
  bestFor: (level: string, time: string) => string;
  newBest: string; // "New best"
  newPuzzle: string; // button label, 1–2 words: "New puzzle"
  newPuzzleSpoken: string; // "Start a new puzzle"

  // Start-over confirmation
  confirmTitle: string; // "Start a new puzzle?"
  confirmBody: string; // "Your current puzzle and its time will be lost."
  keepPlaying: string; // "Keep playing"
  confirmNew: string; // destructive button "New puzzle"

  // Spoken durations: "4 minutes 28 seconds", "1 hour 2 minutes 3 seconds"; units that are 0 are left out.
  // The caller passes whole numbers; h, m and s are never all 0 (zero uses `zeroSeconds`).
  duration: (h: number, m: number, s: number) => string;
  zeroSeconds: string; // "0 seconds"

  // Settings
  settingsTitle: string; // screen title "Settings"
  statistics: string; // section header "Statistics"
  play: string; // section header "Play"
  about: string; // section header "About"
  solvedCount: (n: number) => string; // "12 solved"
  /** Spoken statistics row: "Easy: 12 solved, best time 4 minutes 28 seconds" (bestSpoken null: no best time). */
  statsRow: (level: string, solved: number, bestSpoken: string | null) => string;
  showMistakes: string; // switch label "Show mistakes"
  showMistakesOn: string; // caption "Mark wrong numbers as you place them."
  showMistakesOff: string; // caption "Only numbers that repeat are marked."
  privacy: string; // "Privacy"
  support: string; // "Support"
  resetStats: string; // "Reset statistics"
  resetTitle: string; // "Reset statistics?"
  resetBody: string; // "Solve counts and best times are deleted. Your current puzzle stays."
  cancel: string; // "Cancel"
  reset: string; // destructive "Reset"
  footer: string; // "No ads, no account. Everything stays on this device."
}
