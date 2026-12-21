/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing for EAS Metadata (`eas metadata:push`). Review contact name and phone come from env vars.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

module.exports = appleMetadata({
  dir: __dirname,
  slug: 'gridwell',
  locales: require('./store-locales.cjs'),
  name: 'Gridwell',
  free: true,
  title: 'Sudoku Offline: Gridwell',
  subtitle: 'Daily puzzle, no ads, no Wi-Fi',
  categories: [['GAMES', 'GAMES_PUZZLE', 'GAMES_BOARD'], 'ENTERTAINMENT'],
  promoText: 'A calm sudoku that works anywhere: a new daily puzzle, four levels, pencil notes and undo. No ads, no account, no internet needed.',
  // Apple already indexes the title and subtitle (sudoku, offline, daily, puzzle, ads, Wi-Fi): keywords add only new words.
  keywords: ['notes', 'expert', 'easy', 'hard', 'numbers', 'logic', 'brain', 'classic', 'pencil', 'mind', 'calm', 'relax', 'airplane', 'game', 'grid', 'board'],
  releaseNotes:
    "• Gridwell now speaks your language: 34 languages, VoiceOver labels included\n• Pause hides the grid and stops the clock\n• A new day opens the new daily puzzle when yesterday's is finished\n• With Show mistakes off, numbers that repeat in a row, column or box are still marked\n• A New best mark when you beat your fastest time for a level\n• Statistics and the header stay tidy at large text sizes",
  tryIt: "the daily puzzle opens on launch. Tap an empty square, then a number at the bottom. Tap Notes to pencil in candidates, Undo to step back, Pause to hide the grid and stop the clock, and + to start an Easy, Medium, Hard or Expert puzzle. Settings shows statistics and the Show mistakes switch.",
  purpose:
    'Gridwell is a classic 9×9 sudoku puzzle game that works fully offline. Every puzzle is generated on the device and checked to have exactly one solution, with a new daily puzzle each day, four difficulty levels, pencil notes, undo and personal best times.',
  audience: 'adults and older children who enjoy number logic puzzles, including people who play without a reliable internet connection.',
  services:
    'Only our own anonymous usage statistics, described at the end of this answer. There is no account, login, advertising, AI service or payment processor, and the app sends no notifications. The Privacy and Support links in Settings open in Safari.',
  regulated: 'not applicable. Gridwell is an original puzzle game with no gambling, contests, prizes or third-party protected material.',
  description:
    "Gridwell is sudoku the way it should be: a clean grid, a pencil and nothing else.\n\nEvery puzzle is made on your phone and checked to have exactly one solution, so you can solve by logic, never by guessing. A new daily puzzle waits each morning, even in airplane mode.\n\n• Daily puzzle, plus endless Easy, Medium, Hard and Expert puzzles\n• Pencil notes that clear themselves when you place a number\n• Undo, erase, and a count of how many of each number are left\n• Show mistakes as you go, or turn it off for a pure solve\n• Pause that hides the grid, a timer that stops when you leave, and best times per level\n• Your game is saved the moment you make a move\n• In 34 languages, with light and dark appearance, large tap targets and VoiceOver labels\n• No ads or account. Core use works offline. Anonymous usage statistics (app opens, session length and feature counts) are sent to our server by default to count monthly active installs; turn them off in Settings. They never include what you enter.\n\nPick up where you left off on the train, on a plane or in a cabin with no signal. Gridwell is free.",
});
