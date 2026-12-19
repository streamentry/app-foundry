import type { Strings } from '../types.ts';

// European Portuguese: only 1 takes the singular.
const cards = (n: number): string => `${n} ${n === 1 ? 'cartão' : 'cartões'}`;
const days = (n: number): string => `${n} ${n === 1 ? 'dia' : 'dias'}`;

const s: Strings = {
  deckTitle: 'Baralho',
  studyTitle: 'Estudo',
  newDeckTitle: 'Novo baralho',
  renameDeckTitle: 'Mudar nome do baralho',
  newCardTitle: 'Novo cartão',
  editCardTitle: 'Editar cartão',
  pasteTitle: 'Colar cartões',
  settingsTitle: 'Definições',

  newDeck: 'Novo baralho',
  openSettings: 'Definições',
  heroSpoken: (n) => `${cards(n)} para estudar hoje`,
  heroUnit: (n) => `${n === 1 ? 'cartão' : 'cartões'} para estudar`,
  streak: (n) => `${n} ${n === 1 ? 'dia seguido' : 'dias seguidos'}`,
  study: 'Estudar',
  studyNow: 'Estudar agora',
  nothingDue: 'Nada para hoje',
  nextStudy: (count, d) => `Seguinte: ${cards(count)} ${d <= 1 ? 'amanhã' : `daqui a ${days(d)}`}`,
  noDecksTitle: 'Ainda sem baralhos',
  noDecksHint: 'Crie um baralho e adicione cartões para começar.',
  deckRowMeta: (n, fresh) => `${cards(n)}${fresh ? ` · ${fresh} ${fresh === 1 ? 'novo' : 'novos'}` : ''}`,
  deckRowSpoken: (name, n, due) => `${name}, ${cards(n)}, ${due} para rever`,

  renameDeck: 'Mudar nome do baralho',
  shareDeck: 'Partilhar baralho',
  deleteDeck: 'Eliminar baralho',
  deleteDeckTitle: (name) => `Eliminar ${name}?`,
  deleteDeckBody: (n) => `${cards(n)} e o histórico de revisões serão eliminados. Esta ação não pode ser anulada.`,
  cancel: 'Cancelar',
  delete: 'Eliminar',
  deckHeaderUnit: (_due, n) => `para rever · ${cards(n)}`,
  deckHeaderSpoken: (due, n) => `${due} para rever, ${cards(n)}`,
  addCard: 'Adicionar cartão',
  paste: 'Colar',
  noCardsTitle: 'Ainda sem cartões',
  noCardsHint: 'Adicione um cartão ou cole uma lista.',
  searchCards: 'Pesquisar cartões',
  clearSearch: 'Limpar pesquisa',
  searchCount: (shown, total) => `${shown} de ${cards(total)}`,
  noMatchTitle: 'Nenhum cartão encontrado',
  noMatchHint: 'Experimente menos letras.',
  chipNew: 'Novo',
  chipDue: 'Hoje',
  chipDays: (d) => `${d} d`,
  dueInSpoken: (d) => `para daqui a ${days(d)}`,
  editCardHint: 'Editar cartão',

  undoLast: 'Anular última avaliação',
  undoneSpoken: 'Última avaliação anulada',
  answerSpoken: (back) => `Resposta: ${back}`,
  sessionDone: 'Sessão concluída',
  sessionSummary: (reviews, remembered) =>
    `${reviews} ${reviews === 1 ? 'revisão' : 'revisões'} · ${remembered} ${remembered === 1 ? 'recordado' : 'recordados'}`,
  addCardsToStart: 'Adicione cartões para começar a estudar.',
  back: 'Voltar',
  undo: 'Anular',
  progressSpoken: 'Progresso do estudo',
  progressValue: (pos, total) => `Cartão ${pos} de ${total}`,
  frontCaption: 'Frente',
  answerCaption: 'Resposta',
  tapToShow: 'Toque para ver a resposta',
  showAnswer: 'Mostrar resposta',
  cardSpoken: (front) => `${front}. Toque para ver a resposta`,
  cardAnsweredSpoken: (front, back) => `${front}. Resposta: ${back}`,
  again: 'Outra vez',
  good: 'Bom',
  easy: 'Fácil',
  againHint: 'Hoje',
  intervalHint: (d) => `${d} d`,
  gradeSpoken: (g, d) => (d === null ? `${g}, volta nesta sessão` : `${g}, seguinte daqui a ${days(d)}`),

  front: 'Frente',
  back_: 'Verso',
  frontPlaceholder: 'Pergunta ou termo',
  backPlaceholder: 'Resposta',
  added: (n) => `${n} ${n === 1 ? 'adicionado' : 'adicionados'}`,
  save: 'Guardar',
  deleteCard: 'Eliminar cartão',
  deleteCardTitle: 'Eliminar este cartão?',
  deleteCardBody: 'O histórico de revisões também é eliminado.',
  keep: 'Manter',
  fieldError: (code, max) => {
    switch (code) {
      case 'frontEmpty': return 'Escreva a frente do cartão.';
      case 'backEmpty': return 'Escreva o verso do cartão.';
      case 'frontLong': return `A frente admite no máximo ${max} carateres.`;
      case 'backLong': return `O verso admite no máximo ${max} carateres.`;
      case 'nameEmpty': return 'Dê um nome ao baralho.';
      default: return `O nome admite no máximo ${max} carateres.`;
    }
  },
  cardLimit: (max) => `O Flipdeck suporta até ${max} cartões.`,
  saveCardFailed: 'Não foi possível guardar este cartão.',

  deckName: 'Nome do baralho',
  deckNamePlaceholder: 'Espanhol, biologia, capitais…',
  create: 'Criar',
  deckLimit: (max) => `O Flipdeck suporta até ${max} baralhos.`,
  saveDeckFailed: 'Não foi possível guardar este baralho.',

  pasteHeader: 'Um cartão por linha: frente - verso',
  pasteSpoken: 'Cartões, um por linha',
  pastePlaceholder: 'hola - olá\nadiós - adeus',
  pasteStatus: (ready, dup, skipped) =>
    [
      `${cards(ready)} ${ready === 1 ? 'pronto' : 'prontos'}`,
      dup ? `${dup} já no baralho` : '',
      skipped ? `${skipped} ${skipped === 1 ? 'linha ignorada' : 'linhas ignoradas'}` : '',
    ]
      .filter(Boolean)
      .join(' · '),
  addN: (n) => (n > 0 ? `Adicionar ${n}` : 'Adicionar'),
  previewTitle: 'Pré-visualização',
  previewMore: (n) => `+ ${n} mais`,

  studySection: 'Estudo',
  newPerDay: 'Cartões novos por dia',
  less: (what) => `Menos: ${what}`,
  more: (what) => `Mais: ${what}`,
  aboutSection: 'Acerca de',
  privacy: 'Privacidade',
  support: 'Apoio',
  deleteAll: 'Eliminar todos os baralhos',
  deleteAllTitle: 'Eliminar todos os baralhos?',
  deleteAllBody: (decks, n) =>
    `${decks} ${decks === 1 ? 'baralho' : 'baralhos'} e ${cards(n)} serão eliminados, juntamente com a sua sequência de estudo. Esta ação não pode ser anulada.`,
  deleteAllConfirm: 'Eliminar tudo',
  footer: (version) => `Flipdeck ${version} · Sem anúncios nem conta. Os baralhos ficam neste dispositivo.`,
};

export default s;
