import type { Strings } from '../types.ts';

// Brazilian Portuguese: 0 and 1 take the singular.
const one = (n: number): boolean => n === 0 || n === 1;
const cards = (n: number): string => `${n} ${one(n) ? 'cartão' : 'cartões'}`;
const days = (n: number): string => `${n} ${one(n) ? 'dia' : 'dias'}`;

const s: Strings = {
  deckTitle: 'Baralho',
  studyTitle: 'Estudo',
  newDeckTitle: 'Novo baralho',
  renameDeckTitle: 'Renomear baralho',
  newCardTitle: 'Novo cartão',
  editCardTitle: 'Editar cartão',
  pasteTitle: 'Colar cartões',
  settingsTitle: 'Configurações',

  newDeck: 'Novo baralho',
  openSettings: 'Configurações',
  heroSpoken: (n) => `${cards(n)} para estudar hoje`,
  heroUnit: (n) => `${one(n) ? 'cartão' : 'cartões'} para estudar`,
  streak: (n) => `${n} ${one(n) ? 'dia seguido' : 'dias seguidos'}`,
  study: 'Estudar',
  studyNow: 'Estudar agora',
  nothingDue: 'Nada para hoje',
  nextStudy: (count, d) => `Próximo: ${cards(count)} ${d <= 1 ? 'amanhã' : `em ${days(d)}`}`,
  noDecksTitle: 'Nenhum baralho ainda',
  noDecksHint: 'Crie um baralho e adicione cartões para começar.',
  deckRowMeta: (n, fresh) => `${cards(n)}${fresh ? ` · ${fresh} ${one(fresh) ? 'novo' : 'novos'}` : ''}`,
  deckRowSpoken: (name, n, due) => `${name}, ${cards(n)}, ${due} para revisar`,

  renameDeck: 'Renomear baralho',
  shareDeck: 'Compartilhar baralho',
  deleteDeck: 'Excluir baralho',
  deleteDeckTitle: (name) => `Excluir ${name}?`,
  deleteDeckBody: (n) => `${cards(n)} e o histórico de revisões serão excluídos. Isso não pode ser desfeito.`,
  cancel: 'Cancelar',
  delete: 'Excluir',
  deckHeaderUnit: (_due, n) => `para revisar · ${cards(n)}`,
  deckHeaderSpoken: (due, n) => `${due} para revisar, ${cards(n)}`,
  addCard: 'Adicionar cartão',
  paste: 'Colar',
  noCardsTitle: 'Nenhum cartão ainda',
  noCardsHint: 'Adicione um cartão ou cole uma lista.',
  searchCards: 'Buscar cartões',
  clearSearch: 'Limpar busca',
  searchCount: (shown, total) => `${shown} de ${cards(total)}`,
  noMatchTitle: 'Nenhum cartão encontrado',
  noMatchHint: 'Tente menos letras.',
  chipNew: 'Novo',
  chipDue: 'Hoje',
  chipDays: (d) => `${d} d`,
  dueInSpoken: (d) => `para daqui a ${days(d)}`,
  editCardHint: 'Editar cartão',

  undoLast: 'Desfazer última avaliação',
  undoneSpoken: 'Última avaliação desfeita',
  answerSpoken: (back) => `Resposta: ${back}`,
  sessionDone: 'Sessão concluída',
  sessionSummary: (reviews, remembered) =>
    `${reviews} ${one(reviews) ? 'revisão' : 'revisões'} · ${remembered} ${one(remembered) ? 'lembrado' : 'lembrados'}`,
  addCardsToStart: 'Adicione cartões para começar a estudar.',
  back: 'Voltar',
  undo: 'Desfazer',
  progressSpoken: 'Progresso do estudo',
  progressValue: (pos, total) => `Cartão ${pos} de ${total}`,
  frontCaption: 'Frente',
  answerCaption: 'Resposta',
  tapToShow: 'Toque para ver a resposta',
  showAnswer: 'Ver resposta',
  cardSpoken: (front) => `${front}. Toque para ver a resposta`,
  cardAnsweredSpoken: (front, back) => `${front}. Resposta: ${back}`,
  again: 'De novo',
  good: 'Bom',
  easy: 'Fácil',
  againHint: 'Hoje',
  intervalHint: (d) => `${d} d`,
  gradeSpoken: (g, d) => (d === null ? `${g}, volta nesta sessão` : `${g}, próxima em ${days(d)}`),

  front: 'Frente',
  back_: 'Verso',
  frontPlaceholder: 'Pergunta ou termo',
  backPlaceholder: 'Resposta',
  added: (n) => `${n} ${one(n) ? 'adicionado' : 'adicionados'}`,
  save: 'Salvar',
  deleteCard: 'Excluir cartão',
  deleteCardTitle: 'Excluir este cartão?',
  deleteCardBody: 'O histórico de revisões dele também será excluído.',
  keep: 'Manter',
  fieldError: (code, max) => {
    switch (code) {
      case 'frontEmpty': return 'Escreva a frente do cartão.';
      case 'backEmpty': return 'Escreva o verso do cartão.';
      case 'frontLong': return `Use no máximo ${max} caracteres na frente.`;
      case 'backLong': return `Use no máximo ${max} caracteres no verso.`;
      case 'nameEmpty': return 'Dê um nome ao baralho.';
      default: return `Use no máximo ${max} caracteres no nome.`;
    }
  },
  cardLimit: (max) => `O Flipdeck comporta até ${max} cartões.`,
  saveCardFailed: 'Não foi possível salvar este cartão.',

  deckName: 'Nome do baralho',
  deckNamePlaceholder: 'Espanhol, biologia, capitais…',
  create: 'Criar',
  deckLimit: (max) => `O Flipdeck comporta até ${max} baralhos.`,
  saveDeckFailed: 'Não foi possível salvar este baralho.',

  pasteHeader: 'Um cartão por linha: frente - verso',
  pasteSpoken: 'Cartões, um por linha',
  pastePlaceholder: 'hola - olá\nadiós - tchau',
  pasteStatus: (ready, dup, skipped) =>
    [
      `${cards(ready)} ${one(ready) ? 'pronto' : 'prontos'}`,
      dup ? `${dup} já no baralho` : '',
      skipped ? `${skipped} ${one(skipped) ? 'linha ignorada' : 'linhas ignoradas'}` : '',
    ]
      .filter(Boolean)
      .join(' · '),
  addN: (n) => (n > 0 ? `Adicionar ${n}` : 'Adicionar'),
  previewTitle: 'Prévia',
  previewMore: (n) => `+ ${n} mais`,

  studySection: 'Estudo',
  newPerDay: 'Novos cartões por dia',
  less: (what) => `Menos: ${what}`,
  more: (what) => `Mais: ${what}`,
  aboutSection: 'Sobre',
  privacy: 'Privacidade',
  support: 'Suporte',
  deleteAll: 'Excluir todos os baralhos',
  deleteAllTitle: 'Excluir todos os baralhos?',
  deleteAllBody: (decks, n) =>
    `${decks} ${one(decks) ? 'baralho' : 'baralhos'} e ${cards(n)} serão excluídos, junto com sua sequência de estudo. Isso não pode ser desfeito.`,
  deleteAllConfirm: 'Excluir tudo',
  footer: (version) => `Flipdeck ${version} · Sem anúncios e sem conta. Os baralhos ficam neste dispositivo.`,
};

export default s;
