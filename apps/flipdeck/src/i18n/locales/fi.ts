import type { Strings } from '../types.ts';

const cards = (n: number): string => (n === 1 ? '1 kortti' : `${n} korttia`);

const s: Strings = {
  deckTitle: 'Pakka',
  studyTitle: 'Opiskelu',
  newDeckTitle: 'Uusi pakka',
  renameDeckTitle: 'Nimeä pakka uudelleen',
  newCardTitle: 'Uusi kortti',
  editCardTitle: 'Muokkaa korttia',
  pasteTitle: 'Liitä kortit',
  settingsTitle: 'Asetukset',

  newDeck: 'Uusi pakka',
  openSettings: 'Asetukset',
  heroSpoken: (n) => `${cards(n)} opeteltavana tänään`,
  heroUnit: (n) => `${n === 1 ? 'kortti' : 'korttia'} opeteltavana`,
  streak: (n) => `${n} ${n === 1 ? 'päivä' : 'päivää'} putkeen`,
  study: 'Opiskele',
  studyNow: 'Opiskele nyt',
  nothingDue: 'Ei mitään tänään',
  nextStudy: (count, d) => `Seuraavaksi: ${cards(count)} ${d <= 1 ? 'huomenna' : `${d} päivän päästä`}`,
  noDecksTitle: 'Ei pakkoja vielä',
  noDecksHint: 'Luo pakka ja lisää kortteja aloittaaksesi.',
  deckRowMeta: (n, fresh) => `${cards(n)}${fresh ? ` · ${fresh} ${fresh === 1 ? 'uusi' : 'uutta'}` : ''}`,
  deckRowSpoken: (name, n, due) => `${name}, ${cards(n)}, ${due} kerrattavana`,

  renameDeck: 'Nimeä pakka uudelleen',
  shareDeck: 'Jaa pakka',
  deleteDeck: 'Poista pakka',
  deleteDeckTitle: (name) => `Poistetaanko ${name}?`,
  deleteDeckBody: (n) => `${cards(n)} ja kertaushistoria poistetaan. Tätä ei voi perua.`,
  cancel: 'Peruuta',
  delete: 'Poista',
  deckHeaderUnit: (_due, n) => `kerrattavana · ${cards(n)}`,
  deckHeaderSpoken: (due, n) => `${due} kerrattavana, ${cards(n)}`,
  addCard: 'Lisää kortti',
  paste: 'Liitä',
  noCardsTitle: 'Ei kortteja vielä',
  noCardsHint: 'Lisää kortti tai liitä lista.',
  searchCards: 'Hae kortteja',
  clearSearch: 'Tyhjennä haku',
  searchCount: (shown, total) => `${shown} / ${cards(total)}`,
  noMatchTitle: 'Ei osumia',
  noMatchHint: 'Kokeile vähemmän kirjaimia.',
  chipNew: 'Uusi',
  chipDue: 'Tänään',
  chipDays: (d) => `${d} pv`,
  dueInSpoken: (d) => `${d} päivän päästä`,
  editCardHint: 'Muokkaa korttia',

  undoLast: 'Kumoa viimeisin arvio',
  undoneSpoken: 'Viimeisin arvio kumottu',
  answerSpoken: (back) => `Vastaus: ${back}`,
  sessionDone: 'Harjoitus valmis',
  sessionSummary: (reviews, remembered) => `${reviews} ${reviews === 1 ? 'kertaus' : 'kertausta'} · ${remembered} muistettu`,
  addCardsToStart: 'Lisää kortteja aloittaaksesi.',
  back: 'Takaisin',
  undo: 'Kumoa',
  progressSpoken: 'Opiskelun eteneminen',
  progressValue: (pos, total) => `Kortti ${pos} / ${total}`,
  frontCaption: 'Etupuoli',
  answerCaption: 'Vastaus',
  tapToShow: 'Näytä vastaus napauttamalla',
  showAnswer: 'Näytä vastaus',
  cardSpoken: (front) => `${front}. Näytä vastaus napauttamalla`,
  cardAnsweredSpoken: (front, back) => `${front}. Vastaus: ${back}`,
  again: 'Uudelleen',
  good: 'Hyvä',
  easy: 'Helppo',
  againHint: 'Tänään',
  intervalHint: (d) => `${d} pv`,
  gradeSpoken: (g, d) => (d === null ? `${g}, seuraavaksi tässä harjoituksessa` : `${g}, seuraavaksi ${d} päivän päästä`),

  front: 'Etupuoli',
  back_: 'Takapuoli',
  frontPlaceholder: 'Kysymys tai termi',
  backPlaceholder: 'Vastaus',
  added: (n) => `${n} lisätty`,
  save: 'Tallenna',
  deleteCard: 'Poista kortti',
  deleteCardTitle: 'Poistetaanko tämä kortti?',
  deleteCardBody: 'Myös sen kertaushistoria poistetaan.',
  keep: 'Säilytä',
  fieldError: (code, max) => {
    switch (code) {
      case 'frontEmpty': return 'Kirjoita kortin etupuoli.';
      case 'backEmpty': return 'Kirjoita kortin takapuoli.';
      case 'frontLong': return `Etupuolessa saa olla alle ${max + 1} merkkiä.`;
      case 'backLong': return `Takapuolessa saa olla alle ${max + 1} merkkiä.`;
      case 'nameEmpty': return 'Anna pakalle nimi.';
      default: return `Nimessä saa olla alle ${max + 1} merkkiä.`;
    }
  },
  cardLimit: (max) => `Flipdeckiin mahtuu enintään ${max} korttia.`,
  saveCardFailed: 'Korttia ei voitu tallentaa.',

  deckName: 'Pakan nimi',
  deckNamePlaceholder: 'Espanja, biologia, pääkaupungit…',
  create: 'Luo',
  deckLimit: (max) => `Flipdeckiin mahtuu enintään ${max} pakkaa.`,
  saveDeckFailed: 'Pakkaa ei voitu tallentaa.',

  pasteHeader: 'Yksi kortti per rivi: etupuoli - takapuoli',
  pasteSpoken: 'Kortit, yksi per rivi',
  pastePlaceholder: 'hola - hei\nadiós - näkemiin',
  pasteStatus: (ready, dup, skipped) =>
    [`${cards(ready)} valmiina`, dup ? `${dup} jo pakassa` : '', skipped ? `${skipped} ${skipped === 1 ? 'rivi' : 'riviä'} ohitettu` : '']
      .filter(Boolean)
      .join(' · '),
  addN: (n) => (n > 0 ? `Lisää ${n}` : 'Lisää'),
  previewTitle: 'Esikatselu',
  previewMore: (n) => `+ ${n} lisää`,

  studySection: 'Opiskelu',
  newPerDay: 'Uusia kortteja päivässä',
  less: (what) => `Vähemmän: ${what}`,
  more: (what) => `Enemmän: ${what}`,
  aboutSection: 'Tietoja',
  privacy: 'Tietosuoja',
  support: 'Tuki',
  deleteAll: 'Poista kaikki pakat',
  deleteAllTitle: 'Poistetaanko kaikki pakat?',
  deleteAllBody: (decks, n) => `${decks} ${decks === 1 ? 'pakka' : 'pakkaa'} ja ${cards(n)} poistetaan opiskeluputkesi mukana. Tätä ei voi perua.`,
  deleteAllConfirm: 'Poista kaikki',
  footer: (version) => `Flipdeck ${version} · Ei mainoksia, ei tiliä. Pakat pysyvät tällä laitteella.`,
};

export default s;
