import type { Strings } from '../types.ts';

const cards = (n: number): string => `${n} ${n === 1 ? 'tarjeta' : 'tarjetas'}`;
const days = (n: number): string => `${n} ${n === 1 ? 'día' : 'días'}`;

const s: Strings = {
  deckTitle: 'Mazo',
  studyTitle: 'Estudio',
  newDeckTitle: 'Nuevo mazo',
  renameDeckTitle: 'Renombrar mazo',
  newCardTitle: 'Nueva tarjeta',
  editCardTitle: 'Editar tarjeta',
  pasteTitle: 'Pegar tarjetas',
  settingsTitle: 'Ajustes',

  newDeck: 'Nuevo mazo',
  openSettings: 'Ajustes',
  heroSpoken: (n) => `${cards(n)} para estudiar hoy`,
  heroUnit: (n) => `${n === 1 ? 'tarjeta' : 'tarjetas'} para estudiar`,
  streak: (n) => `${n} ${n === 1 ? 'día seguido' : 'días seguidos'}`,
  study: 'Estudiar',
  studyNow: 'Estudiar ahora',
  nothingDue: 'Nada pendiente',
  nextStudy: (count, d) => `Siguiente: ${cards(count)} ${d <= 1 ? 'mañana' : `en ${days(d)}`}`,
  noDecksTitle: 'Aún no hay mazos',
  noDecksHint: 'Crea un mazo y añade tarjetas para empezar.',
  deckRowMeta: (n, fresh) => `${cards(n)}${fresh ? ` · ${fresh} ${fresh === 1 ? 'nueva' : 'nuevas'}` : ''}`,
  deckRowSpoken: (name, n, due) => `${name}, ${cards(n)}, ${due} por repasar`,

  renameDeck: 'Renombrar mazo',
  shareDeck: 'Compartir mazo',
  deleteDeck: 'Eliminar mazo',
  deleteDeckTitle: (name) => `¿Eliminar ${name}?`,
  deleteDeckBody: (n) => `${cards(n)} y su historial de repaso se eliminarán. No se puede deshacer.`,
  cancel: 'Cancelar',
  delete: 'Eliminar',
  deckHeaderUnit: (_due, n) => `por repasar · ${cards(n)}`,
  deckHeaderSpoken: (due, n) => `${due} por repasar, ${cards(n)}`,
  addCard: 'Añadir tarjeta',
  paste: 'Pegar',
  noCardsTitle: 'Aún no hay tarjetas',
  noCardsHint: 'Añade una tarjeta o pega una lista.',
  searchCards: 'Buscar tarjetas',
  clearSearch: 'Borrar búsqueda',
  searchCount: (shown, total) => `${shown} de ${cards(total)}`,
  noMatchTitle: 'Sin resultados',
  noMatchHint: 'Prueba con menos letras.',
  chipNew: 'Nueva',
  chipDue: 'Hoy',
  chipDays: (d) => `${d} d`,
  dueInSpoken: (d) => `toca en ${days(d)}`,
  editCardHint: 'Editar tarjeta',

  undoLast: 'Deshacer última calificación',
  undoneSpoken: 'Última calificación deshecha',
  answerSpoken: (back) => `Respuesta: ${back}`,
  sessionDone: 'Sesión terminada',
  sessionSummary: (reviews, remembered) =>
    `${reviews} ${reviews === 1 ? 'repaso' : 'repasos'} · ${remembered} ${remembered === 1 ? 'recordada' : 'recordadas'}`,
  addCardsToStart: 'Añade tarjetas para empezar a estudiar.',
  back: 'Atrás',
  undo: 'Deshacer',
  progressSpoken: 'Progreso del estudio',
  progressValue: (pos, total) => `Tarjeta ${pos} de ${total}`,
  frontCaption: 'Anverso',
  answerCaption: 'Respuesta',
  tapToShow: 'Toca para ver la respuesta',
  showAnswer: 'Ver respuesta',
  cardSpoken: (front) => `${front}. Toca para ver la respuesta`,
  cardAnsweredSpoken: (front, back) => `${front}. Respuesta: ${back}`,
  again: 'Otra vez',
  good: 'Bien',
  easy: 'Fácil',
  againHint: 'Hoy',
  intervalHint: (d) => `${d} d`,
  gradeSpoken: (g, d) => (d === null ? `${g}, vuelve en esta sesión` : `${g}, próxima en ${days(d)}`),

  front: 'Anverso',
  back_: 'Reverso',
  frontPlaceholder: 'Pregunta o término',
  backPlaceholder: 'Respuesta',
  added: (n) => `${n} ${n === 1 ? 'añadida' : 'añadidas'}`,
  save: 'Guardar',
  deleteCard: 'Eliminar tarjeta',
  deleteCardTitle: '¿Eliminar esta tarjeta?',
  deleteCardBody: 'Su historial de repaso también se elimina.',
  keep: 'Conservar',
  fieldError: (code, max) => {
    switch (code) {
      case 'frontEmpty': return 'Escribe el anverso de la tarjeta.';
      case 'backEmpty': return 'Escribe el reverso de la tarjeta.';
      case 'frontLong': return `El anverso admite como máximo ${max} caracteres.`;
      case 'backLong': return `El reverso admite como máximo ${max} caracteres.`;
      case 'nameEmpty': return 'Ponle un nombre al mazo.';
      default: return `El nombre admite como máximo ${max} caracteres.`;
    }
  },
  cardLimit: (max) => `Flipdeck admite hasta ${max} tarjetas.`,
  saveCardFailed: 'No se pudo guardar la tarjeta.',

  deckName: 'Nombre del mazo',
  deckNamePlaceholder: 'Español, biología, capitales…',
  create: 'Crear',
  deckLimit: (max) => `Flipdeck admite hasta ${max} mazos.`,
  saveDeckFailed: 'No se pudo guardar el mazo.',

  pasteHeader: 'Una tarjeta por línea: anverso - reverso',
  pasteSpoken: 'Tarjetas, una por línea',
  pastePlaceholder: 'hello - hola\ngoodbye - adiós',
  pasteStatus: (ready, dup, skipped) =>
    [
      `${cards(ready)} ${ready === 1 ? 'lista' : 'listas'}`,
      dup ? `${dup} ya en el mazo` : '',
      skipped ? `${skipped} ${skipped === 1 ? 'línea omitida' : 'líneas omitidas'}` : '',
    ]
      .filter(Boolean)
      .join(' · '),
  addN: (n) => (n > 0 ? `Añadir ${n}` : 'Añadir'),
  previewTitle: 'Vista previa',
  previewMore: (n) => `+ ${n} más`,

  studySection: 'Estudio',
  newPerDay: 'Tarjetas nuevas al día',
  less: (what) => `Menos: ${what}`,
  more: (what) => `Más: ${what}`,
  aboutSection: 'Acerca de',
  privacy: 'Privacidad',
  support: 'Soporte',
  deleteAll: 'Eliminar todos los mazos',
  deleteAllTitle: '¿Eliminar todos los mazos?',
  deleteAllBody: (decks, n) =>
    `${decks} ${decks === 1 ? 'mazo' : 'mazos'} y ${cards(n)} se eliminarán, junto con tu racha de estudio. No se puede deshacer.`,
  deleteAllConfirm: 'Eliminar todo',
  footer: (version) => `Flipdeck ${version} · Sin anuncios ni cuenta. Los mazos se quedan en este dispositivo.`,
};

export default s;
