/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing for EAS Metadata (`eas metadata:push`). Review contact name and phone come from env vars.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

module.exports = appleMetadata({
  dir: __dirname,
  slug: 'flipdeck',
  locales: require('./store-locales.cjs'),
  name: 'Flipdeck',
  free: true,
  title: 'Offline Flashcards: Flipdeck',
  subtitle: 'Study with spaced repetition',
  categories: ['EDUCATION', 'PRODUCTIVITY'],
  promoText: 'Make decks, paste a list, and study the cards that are due. Spaced repetition decides when you see each card again. No ads, no account, no internet needed.',
  keywords: ['flash', 'card', 'memorize', 'vocabulary', 'vocab', 'learn', 'language', 'words', 'quiz', 'exam', 'test', 'prep', 'revision', 'memory', 'deck'],
  releaseNotes:
    'Flipdeck now speaks 34 languages. Search the cards in any deck. Paste shows a preview of the cards before you add them. Every card shows its status with a symbol: new, due, or the days until it comes back.',
  tryIt: 'tap + to create a deck, then Add card (or Paste to add several lines like "hola - hello"). On the home screen tap Study, tap the card to show the answer, then choose Again, Good or Easy. Settings sets new cards per day.',
  purpose:
    'Flipdeck is a flashcard app. The user makes decks of cards (a front and a back), and the app schedules reviews with spaced repetition: each time the user grades a card Again, Good or Easy, it sets the next day that card is due. Decks and cards are stored on the device.',
  audience: 'students, language learners and anyone memorising facts, of any age, including people studying without a reliable internet connection.',
  services:
    'Only our own anonymous usage statistics, described at the end of this answer. There is no account, login, advertising, AI service or payment processor, and the app sends no notifications. Share deck sends deck text through the system share sheet only when the user taps it. The Privacy and Support links in Settings open in Safari.',
  regulated: 'not applicable. Flipdeck makes no educational, exam or medical claims and includes no third-party content: all cards are written by the user.',
  description:
    "Flipdeck is flashcards that remember for you.\n\nMake a deck, add cards, and study. After each card you say how it went (Again, Good or Easy) and Flipdeck decides when you should see it again: soon if it was hard, much later if it was easy. That is spaced repetition, and it works without a connection.\n\n• Decks of cards, as many as you like\n• Add cards one by one, or paste a list: \"hola - hello\", with a preview (cards already in the deck are skipped)\n• A Today screen that counts the cards due, with your streak\n• Study mode with Again, Good and Easy, and the next interval shown\n• Undo a grade you tapped by mistake\n• A daily limit on new cards, so a big deck never floods you\n• Search a deck, edit or delete any card, rename or share a deck as plain text\n• In 34 languages, with light and dark appearance, large text and VoiceOver labels\n• No ads or account. Core use works offline. Anonymous usage statistics (app opens, session length and feature counts) are sent to our server by default to count monthly active installs; turn them off in Settings. They never include what you enter.\n\nYour cards stay on your phone. Flipdeck has no ready-made content: you write the cards. Flipdeck is free.",
});
