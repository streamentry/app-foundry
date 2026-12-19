import type { Strings } from '../types.ts';

// French treats 0 and 1 as singular.
const one = (n: number): boolean => n < 2;
const cards = (n: number): string => `${n} ${one(n) ? 'carte' : 'cartes'}`;
const days = (n: number): string => (one(n) ? 'jour' : 'jours');
const NB = '\u00A0';

const s: Strings = {
  deckTitle: 'Paquet',
  studyTitle: 'Révision',
  newDeckTitle: 'Nouveau paquet',
  renameDeckTitle: 'Renommer le paquet',
  newCardTitle: 'Nouvelle carte',
  editCardTitle: 'Modifier la carte',
  pasteTitle: 'Coller des cartes',
  settingsTitle: 'Réglages',

  newDeck: 'Nouveau paquet',
  openSettings: 'Réglages',
  heroSpoken: (n) => `${cards(n)} à réviser aujourd’hui`,
  heroUnit: (n) => `${one(n) ? 'carte' : 'cartes'} à réviser`,
  streak: (n) => `${n} ${days(n)} de suite`,
  study: 'Réviser',
  studyNow: 'Réviser maintenant',
  nothingDue: 'Rien à réviser',
  nextStudy: (count, d) => `Prochain${NB}: ${cards(count)} ${d <= 1 ? 'demain' : `dans ${d} jours`}`,
  noDecksTitle: 'Aucun paquet',
  noDecksHint: 'Créez un paquet et ajoutez des cartes pour commencer.',
  deckRowMeta: (n, fresh) => `${cards(n)}${fresh ? ` · ${fresh} ${one(fresh) ? 'nouvelle' : 'nouvelles'}` : ''}`,
  deckRowSpoken: (name, n, due) => `${name}, ${cards(n)}, ${due} à réviser`,

  renameDeck: 'Renommer le paquet',
  shareDeck: 'Partager le paquet',
  deleteDeck: 'Supprimer le paquet',
  deleteDeckTitle: (name) => `Supprimer ${name}${NB}?`,
  deleteDeckBody: (n) => `Cela supprime ${cards(n)} et leur historique de révision. Cette action est irréversible.`,
  cancel: 'Annuler',
  delete: 'Supprimer',
  deckHeaderUnit: (_due, n) => `à réviser · ${cards(n)}`,
  deckHeaderSpoken: (due, n) => `${due} à réviser, ${cards(n)}`,
  addCard: 'Ajouter une carte',
  paste: 'Coller',
  noCardsTitle: 'Aucune carte',
  noCardsHint: 'Ajoutez une carte ou collez une liste.',
  searchCards: 'Rechercher une carte',
  clearSearch: 'Effacer la recherche',
  searchCount: (shown, total) => `${shown} sur ${cards(total)}`,
  noMatchTitle: 'Aucune carte trouvée',
  noMatchHint: 'Essayez avec moins de lettres.',
  chipNew: 'Nouv.',
  chipDue: 'Échue',
  chipDays: (d) => `${d} j`,
  dueInSpoken: (d) => `à revoir dans ${d} ${days(d)}`,
  editCardHint: 'Modifier la carte',

  undoLast: 'Annuler la dernière note',
  undoneSpoken: 'Dernière note annulée',
  answerSpoken: (back) => `Réponse${NB}: ${back}`,
  sessionDone: 'Session terminée',
  sessionSummary: (reviews, remembered) => `${reviews} ${one(reviews) ? 'révision' : 'révisions'} · ${remembered} ${one(remembered) ? 'retenue' : 'retenues'}`,
  addCardsToStart: 'Ajoutez des cartes pour commencer.',
  back: 'Retour',
  undo: 'Annuler',
  progressSpoken: 'Progression',
  progressValue: (pos, total) => `Carte ${pos} sur ${total}`,
  frontCaption: 'Recto',
  answerCaption: 'Réponse',
  tapToShow: 'Touchez pour voir la réponse',
  showAnswer: 'Voir la réponse',
  cardSpoken: (front) => `${front}. Touchez pour voir la réponse`,
  cardAnsweredSpoken: (front, back) => `${front}. Réponse${NB}: ${back}`,
  again: 'À revoir',
  good: 'Bien',
  easy: 'Facile',
  againHint: 'Auj.',
  intervalHint: (d) => `${d} j`,
  gradeSpoken: (g, d) => (d === null ? `${g}, revient dans cette session` : `${g}, prochaine révision dans ${d} ${days(d)}`),

  front: 'Recto',
  back_: 'Verso',
  frontPlaceholder: 'Question ou terme',
  backPlaceholder: 'Réponse',
  added: (n) => `${n} ${one(n) ? 'ajoutée' : 'ajoutées'}`,
  save: 'Enregistrer',
  deleteCard: 'Supprimer la carte',
  deleteCardTitle: `Supprimer cette carte${NB}?`,
  deleteCardBody: 'Son historique de révision est aussi supprimé.',
  keep: 'Conserver',
  fieldError: (code, max) => {
    switch (code) {
      case 'frontEmpty': return 'Écrivez le recto de la carte.';
      case 'backEmpty': return 'Écrivez le verso de la carte.';
      case 'frontLong': return `Le recto doit faire moins de ${max + 1} caractères.`;
      case 'backLong': return `Le verso doit faire moins de ${max + 1} caractères.`;
      case 'nameEmpty': return 'Donnez un nom au paquet.';
      default: return `Le nom doit faire moins de ${max + 1} caractères.`;
    }
  },
  cardLimit: (max) => `Flipdeck contient jusqu’à ${max} cartes.`,
  saveCardFailed: 'Impossible d’enregistrer la carte.',

  deckName: 'Nom du paquet',
  deckNamePlaceholder: 'Espagnol, biologie, capitales…',
  create: 'Créer',
  deckLimit: (max) => `Flipdeck contient jusqu’à ${max} paquets.`,
  saveDeckFailed: 'Impossible d’enregistrer le paquet.',

  pasteHeader: `Une carte par ligne${NB}: recto - verso`,
  pasteSpoken: 'Cartes, une par ligne',
  pastePlaceholder: 'hola - bonjour\nadiós - au revoir',
  pasteStatus: (ready, dup, skipped) =>
    [`${cards(ready)} ${one(ready) ? 'prête' : 'prêtes'}`, dup ? `${dup} déjà dans le paquet` : '', skipped ? `${skipped} ${one(skipped) ? 'ligne ignorée' : 'lignes ignorées'}` : '']
      .filter(Boolean)
      .join(' · '),
  addN: (n) => (n > 0 ? `Ajouter ${n}` : 'Ajouter'),
  previewTitle: 'Aperçu',
  previewMore: (n) => `+ ${n} de plus`,

  studySection: 'Révision',
  newPerDay: 'Nouvelles cartes par jour',
  less: (what) => `Moins${NB}: ${what}`,
  more: (what) => `Plus${NB}: ${what}`,
  aboutSection: 'À propos',
  privacy: 'Confidentialité',
  support: 'Assistance',
  deleteAll: 'Supprimer tous les paquets',
  deleteAllTitle: `Supprimer tous les paquets${NB}?`,
  deleteAllBody: (decks, n) => `${decks} ${one(decks) ? 'paquet' : 'paquets'} et ${cards(n)} seront supprimés, avec votre série. Cette action est irréversible.`,
  deleteAllConfirm: 'Tout supprimer',
  footer: (version) => `Flipdeck ${version} · Sans pub, sans compte. Les paquets restent sur cet appareil.`,
};

export default s;
