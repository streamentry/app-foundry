import type { Strings } from '../types.ts';

const word = (n: number, one: string, few: string, many: string): string => {
  const d = n % 10;
  const h = n % 100;
  if (d === 1 && h !== 11) return one;
  return d >= 2 && d <= 4 && (h < 12 || h > 14) ? few : many;
};
const plural = (n: number, one: string, few: string, many: string): string => `${n} ${word(n, one, few, many)}`;

const buildings = (n: number): string => plural(n, 'здание', 'здания', 'зданий');
const units = (n: number): string => plural(n, 'устройство', 'устройства', 'устройств');
const tasks = (n: number): string => plural(n, 'задача', 'задачи', 'задач');
/** Accusative, as the object of a verb. */
const tasksAcc = (n: number): string => plural(n, 'задачу', 'задачи', 'задач');
const visits = (n: number): string => plural(n, 'визит', 'визита', 'визитов');
const findings = (n: number): string => plural(n, 'замечание', 'замечания', 'замечаний');
const openFindings = (n: number): string => plural(n, 'открытое замечание', 'открытых замечания', 'открытых замечаний');

const MONTHS = [
  'январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь',
] as const;

const ru: Strings = {
  status: { overdue: 'ПРОСРОЧЕНО', dueMonth: 'СРОК В ЭТОМ МЕСЯЦЕ', ok: 'OK', noDate: 'БЕЗ ДАТЫ' },
  statusShort: { overdue: 'ПРОСРОЧЕНО', dueMonth: 'СРОК', ok: 'OK', noDate: 'БЕЗ ДАТЫ' },
  statusSpoken: { overdue: 'Просрочено', dueMonth: 'Срок в этом месяце', ok: 'В порядке', noDate: 'Без даты' },
  unitTypes: { traction: 'Канатный', hydraulic: 'Гидравлический', mrl: 'MRL', freight: 'Грузовой', lula: 'LULA', escalator: 'Эскалатор', other: 'Другое' },
  unitTypeCodes: { traction: 'TRC', hydraulic: 'HYD', mrl: 'MRL', freight: 'FRT', lula: 'LULA', escalator: 'ESC', other: 'OTH' },
  priorities: { low: 'Низкий', med: 'Средний', high: 'Высокий' },
  fieldNames: {
    'Building name': 'Название здания', Address: 'Адрес', 'Access notes': 'Заметки о доступе', 'Unit designation': 'Обозначение устройства',
    'Registry number': 'Регистрационный номер', Capacity: 'Грузоподъёмность', 'Floors served': 'Обслуживаемые этажи', 'Task name': 'Название задачи',
    'Work notes': 'Заметки о работе', Finding: 'Замечание', Resolution: 'Решение', Backup: 'Резервная копия', Template: 'Шаблон',
    Building: 'Здание', Unit: 'Устройство', Task: 'Задача', Visit: 'Визит', 'Completed task': 'Выполненная задача',
  },
  collectionNames: { templates: 'шаблоны', buildings: 'здания', units: 'устройства', tasks: 'задачи', visits: 'визиты', findings: 'замечания' },
  errorMessages: {
    missingId: 'Отсутствует идентификатор',
    unknownUnitType: 'Неизвестный тип устройства',
    unknownPriority: 'Неизвестный приоритет',
    tooManyTasks: 'Слишком много задач в одном визите',
    taskListedTwice: 'Задача дважды указана в одном визите',
    intervalFormat: 'Введите интервал целыми месяцами, например 1, 12 или 60',
    intervalRange: (min, max) => `Интервал: целое число месяцев от ${min} до ${max}`,
    resolutionNeeded: 'Перед закрытием опишите, как устранено замечание',
    closeBeforeOpen: 'Замечание нельзя закрыть раньше даты открытия',
    resolutionNotClosed: 'Решение может быть только у закрытого замечания',
    findingAlreadyClosed: 'Это замечание уже закрыто',
    dateFormat: 'Дата должна выглядеть так: 2026-12-04',
    dateNotExist: 'Такой даты не существует',
    notABackup: 'Этот файл не является резервной копией HoistLog',
    backupNewer: 'Копия создана более новой версией HoistLog',
    backupVersion: 'Эта версия копии не поддерживается',
    backupTooLarge: 'Копия слишком большая',
    backupIncomplete: 'Копия неполная',
    backupUnitNoBuilding: 'В копии есть устройства отсутствующего здания',
    backupTaskNoUnit: 'В копии есть задачи отсутствующего устройства',
    backupVisitNoUnit: 'В копии есть визиты отсутствующего устройства',
    backupVisitWrongBuilding: 'В копии есть визиты, привязанные не к тому зданию',
    backupVisitOtherTask: 'В копии есть визит с задачей другого устройства',
    backupFindingNoUnit: 'В копии есть замечания отсутствующего устройства',
    backupFindingWrongBuilding: 'В копии есть замечания, привязанные не к тому зданию',
    backupFindingWrongVisit: 'В копии есть замечание, привязанное не к тому визиту',
    backupDuplicate: (collection) => `В копии есть дубликаты: ${collection}`,
    backupFieldMissing: (key) => `В копии нет поля ${key}`,
    backupFieldNotText: (key) => `Поле ${key} в копии не является текстом`,
    backupFieldNotNumber: (key) => `Поле ${key} в копии не является числом`,
    backupFieldNotBoolean: (key) => `Поле ${key} в копии не равно true или false`,
    fieldRequired: (field) => `Обязательное поле: ${field}`,
    fieldTooLong: (field, max) => `${field}: максимум символов — ${max}`,
    recordNotValid: (field) => `${field}: недопустимые данные`,
    fileSharingUnavailable: 'Отправка файлов недоступна на этом устройстве.',
    fileTooLarge: 'Этот файл слишком велик для резервной копии HoistLog.',
    recordsCouldNotOpen: 'Не удалось открыть записи.',
  },

  monthName: (key) => MONTHS[Number(key.slice(5, 7)) - 1] ?? '',
  describeDue: (state) => {
    if (state.nextDue === null || state.daysToDue === null) return 'Дата последнего выполнения не указана';
    const d = state.daysToDue;
    if (d < -1) return `Просрочено на ${plural(-d, 'день', 'дня', 'дней')} (срок ${state.nextDue})`;
    if (d === -1) return `Просрочено на 1 день (срок ${state.nextDue})`;
    if (d === 0) return `Срок сегодня (${state.nextDue})`;
    if (d === 1) return `Срок завтра (${state.nextDue})`;
    return `Срок ${state.nextDue}, через ${plural(d, 'день', 'дня', 'дней')}`;
  },
  describeCounts: (c, unitCount) => {
    const parts: string[] = [];
    if (c.overdue > 0) parts.push(`просрочено: ${c.overdue}`);
    if (c.dueMonth > 0) parts.push(`в этом месяце: ${c.dueMonth}`);
    if (c.openFindings > 0) parts.push(openFindings(c.openFindings));
    if (c.noDate > 0) parts.push(`без даты: ${c.noDate}`);
    if (parts.length > 0) return parts.join(' · ');
    if (unitCount === 0) return 'Пока нет устройств';
    return c.ok > 0 ? 'В этом месяце ничего' : 'Пока нет задач';
  },
  intervalText: (months) => {
    if (months === 1) return 'Каждый месяц';
    if (months === 12) return 'Каждый год';
    if (months % 12 === 0) {
      const years = months / 12;
      return `${word(years, 'Каждый', 'Каждые', 'Каждые')} ${plural(years, 'год', 'года', 'лет')}`;
    }
    return `${word(months, 'Каждый', 'Каждые', 'Каждые')} ${plural(months, 'месяц', 'месяца', 'месяцев')}`;
  },
  unitCount: (n) => units(n),
  summaryTitle: (month) => `HoistLog: маршрут на ${month}`,
  summaryBody: (due, open, month) => (
    `${tasks(due)} со сроком до конца месяца (${month}) или с просрочкой · ${openFindings(open)}. Подсчитано по записям при последнем открытии приложения.`
  ),
  unitSpoken: (designation, type, taskLines) => `${designation}, ${type}. ${taskLines.length === 0 ? 'Пока нет задач' : taskLines.join('. ')}.`,
  taskSpoken: (name, status) => `${name}, ${status}`,

  common: {
    cancel: 'Отмена',
    close: 'Закрыть',
    clear: 'Очистить',
    clearField: (label) => `Очистить: ${label}`,
    dismissMessage: 'Закрыть сообщение',
    delete: 'Удалить',
    editNamed: (name) => `Изменить: ${name}`,
    saveChanges: 'Сохранить изменения',
    done: 'СДЕЛАНО',
    notDone: 'НЕ СДЕЛАНО',
    selected: 'ВЫБРАНО',
    somethingWrong: 'Что-то пошло не так.',
    loadingRecords: 'Загрузка записей',
    recordsNotOpened: (detail) => `Не удалось открыть записи: ${detail}`,
    backToRoute: 'К маршруту',
    buildingGone: 'Этого здания больше нет в записях.',
    unitGone: 'Этого устройства больше нет в записях.',
    findingGone: 'Этого замечания больше нет в записях.',
    buildingWord: 'Здание',
    unitWord: 'Устройство',
    logVisit: 'Записать визит',
    chooseDate: 'Выберите дату',
    notSet: 'не задано',
    opensDatePicker: 'Открывает выбор даты',
    fieldValue: (label, value) => `${label}: ${value}`,
    version: (v) => `Версия ${v}`,
  },

  titles: {
    route: 'Маршрут',
    building: 'Здание',
    unit: 'Устройство',
    task: 'Задача',
    addTasks: 'Добавить задачи',
    visit: 'Новый визит',
    finding: 'Замечание',
    templates: 'Шаблоны задач',
    template: 'Шаблон',
    settings: 'Настройки',
  },

  route: {
    title: 'Маршрут на этот месяц',
    note: 'Устройства с просроченными задачами и задачами со сроком, а также открытые замечания — по введённым датам.',
    reference: (date) => `HOISTLOG · ${date}`,
    overdue: 'просрочено',
    dueThisMonth: 'срок в этом месяце',
    openFindings: 'открытые замечания',
    buildingsSection: 'Здания, сначала срочные',
    emptyTitle: 'Добавьте первое здание',
    emptyHint: 'Затем его устройства и повторяющиеся задачи.',
    addFirstBuilding: 'Добавить первое здание',
    addBuilding: 'Добавить здание',
    opensBuilding: 'Открывает здание',
  },

  building: {
    accessLine: (notes) => `Доступ: ${notes}`,
    addUnit: 'Добавить устройство',
    sectionUnits: 'Устройства',
    emptyUnitsTitle: 'Добавьте первое устройство',
    emptyUnitsHint: 'Каждый лифт или эскалатор, затем его задачи.',
    sectionFindings: 'Замечания',
    noFindings: 'Для этого здания замечаний нет.',
    sectionRecentVisits: 'Недавние визиты',
    noVisits: 'Визитов пока нет.',
    fieldName: 'Название здания',
    namePlaceholder: 'Название или код объекта',
    fieldAddress: 'Адрес',
    addressPlaceholder: 'Необязательно',
    fieldAccessNotes: 'Заметки о доступе',
    accessNotesPlaceholder: 'Кого спросить, где парковаться, какой вход',
    accessNotesHelp: 'Обычный текст. Не храните здесь коды дверей и ключниц.',
    saveBuilding: 'Сохранить здание',
    saveFailed: 'Не удалось сохранить здание.',
    deleteThis: 'Удалить это здание',
    deleteAction: 'Удалить здание',
    deleteFailed: 'Не удалось удалить здание.',
    deleteTitle: (name) => `Удалить ${name}?`,
    deleteBody: (unitTotal, visitTotal, findingTotal) => (
      `Также будут удалены: ${units(unitTotal)} с задачами, ${visits(visitTotal)} и ${findings(findingTotal)}. Это действие нельзя отменить.`
    ),
  },

  unit: {
    sectionTasks: 'Задачи',
    emptyTasksTitle: 'Добавьте задачи из шаблонов',
    emptyTasksHint: 'Повторяющиеся задачи из вашего списка. Интервалы задаёте вы.',
    addFromTemplates: 'Добавить из шаблонов',
    addCustomTask: 'Своя задача',
    sectionFindings: 'Замечания',
    noFindings: 'Для этого устройства замечаний нет.',
    sectionVisitHistory: 'История визитов',
    noVisits: 'Для этого устройства визитов пока нет.',
    registry: (value) => `Рег. № ${value}`,
    capacity: (value) => `Грузоподъёмность ${value}`,
    floors: (value) => `Этажи ${value}`,
    intervalLastDone: (interval, date) => `${interval} · в последний раз ${date}`,
    taskRow: (name, interval, lastDone, due, status) => (
      `${name}. ${interval}. ${lastDone ? `Выполнено в последний раз ${lastDone}. ` : ''}${due}. ${status}.`
    ),
    editTaskHint: 'Изменить задачу',
    fieldDesignation: 'Обозначение устройства',
    designationPlaceholder: 'Лифт 1, Грузовой А, Эскалатор N',
    fieldType: 'Тип',
    fieldRegistry: 'Государственный или регистрационный номер',
    registryPlaceholder: 'Как указано на устройстве, необязательно',
    fieldCapacity: 'Грузоподъёмность',
    capacityPlaceholder: 'Например 1000 кг, необязательно',
    fieldFloors: 'Обслуживаемые этажи',
    floorsPlaceholder: 'Например с 1 по 6, необязательно',
    saveUnit: 'Сохранить устройство',
    saveFailed: 'Не удалось сохранить устройство.',
    deleteThis: 'Удалить это устройство',
    deleteAction: 'Удалить устройство',
    deleteFailed: 'Не удалось удалить устройство.',
    deleteTitle: (name) => `Удалить ${name}?`,
    deleteBody: (taskTotal, visitTotal, findingTotal) => (
      `Также будут удалены: ${tasks(taskTotal)}, ${visits(visitTotal)} и ${findings(findingTotal)}. Это действие нельзя отменить.`
    ),
    opensUnit: 'Открывает это устройство',
    noTasksShort: 'НЕТ ЗАДАЧ',
    noTasksYet: 'Пока нет задач',
    unitsInBuilding: 'Устройства в этом здании',
  },

  visit: {
    save: 'Сохранить визит',
    saveFailed: 'Не удалось сохранить визит.',
    chooseBuildingAndUnit: 'Выберите здание и устройство.',
    chooseVisitDate: 'Выберите дату визита.',
    future: 'Записывайте визиты после их выполнения. Дата не может быть в будущем.',
    nothingRecorded: 'Отметьте хотя бы одну задачу, добавьте замечание или заметку либо включите аварийный вызов.',
    sectionBuilding: 'Здание',
    addUnitFirst: 'Сначала добавьте устройство в здание.',
    sectionUnit: 'Устройство',
    fieldVisitDate: 'Дата визита',
    sectionTasksCompleted: 'Выполненные задачи',
    pickDueTasks: 'Отметить задачи по сроку',
    pickDueHint: (count) => `Отмечает выполненными просроченные задачи и задачи со сроком: ${count}`,
    noTasks: 'У этого устройства пока нет задач. Можно записать вызов, заметку или замечания.',
    taskDetail: (status, due) => `${status} · ${due}`,
    callback: 'Вызов (внеплановый)',
    fieldWorkNotes: 'Заметки о работе',
    workNotesPlaceholder: 'Что сделано, запчасти, с кем говорили',
    callbackWord: 'ВЫЗОВ',
    noTasksDone: 'Задачи не выполнялись',
    visitSpoken: (date, unit, callback, done, notes) => (
      `${date}. ${unit}.${callback ? ' Вызов.' : ''} ${done ? `Выполнено: ${done}.` : 'Задачи не выполнялись.'} ${notes}`
    ),
    deleteTitle: 'Удалить этот визит?',
    deleteBody: (date) => `Визит от ${date} будет удалён из журнала. Даты задач не изменятся. Это действие нельзя отменить.`,
    deleteAction: 'Удалить визит',
    deleteOn: (date) => `Удалить визит от ${date}`,
  },

  finding: {
    chooseCloseDate: 'Выберите дату закрытия.',
    closeDateFuture: 'Дата закрытия не может быть в будущем.',
    saveFailed: 'Не удалось сохранить замечание.',
    deleteTitle: 'Удалить это замечание?',
    deleteBody: 'Оно будет удалено и из истории. Это действие нельзя отменить.',
    deleteAction: 'Удалить замечание',
    deleteFailed: 'Не удалось удалить замечание.',
    deleteThis: 'Удалить это замечание',
    place: (building, unit) => `${building} · ${unit}`,
    openLine: (building, unit, openedOn) => `${building} · ${unit} · ОТКРЫТО с ${openedOn}`,
    closedBanner: (closedOn) => `ЗАКРЫТО ${closedOn}. Закрытые замечания остаются в истории.`,
    closedMeta: (priority, openedOn, redTagged) => (
      `Приоритет: ${priority} · открыто ${openedOn}${redTagged ? ' · красная бирка / выведено из эксплуатации (по записи)' : ''}`
    ),
    sectionFinding: 'Замечание',
    sectionResolution: 'Решение',
    sectionClose: 'Закрыть замечание',
    fieldFinding: 'Замечание',
    fieldPriority: 'Приоритет',
    redTaggedToggle: 'Красная бирка / выведено из эксплуатации',
    redTaggedHelp: 'Записывается с ваших слов. HoistLog не решает, безопасно ли устройство.',
    fieldClosedOn: 'Дата закрытия',
    fieldResolution: 'Решение',
    resolutionPlaceholder: 'Что сделано для устранения',
    closeFinding: 'Закрыть замечание',
    closeFindingHint: 'Останется в истории с датой и решением',
    redTaggedWords: 'КРАСНАЯ БИРКА / ВЫВЕДЕНО ИЗ ЭКСПЛУАТАЦИИ (ПО ЗАПИСИ)',
    openWord: 'ОТКРЫТО',
    closedWord: 'ЗАКРЫТО',
    opensFinding: 'Открывает это замечание',
    openedLine: (openedOn, closedOn) => `Открыто ${openedOn}${closedOn ? ` · закрыто ${closedOn}` : ''}`,
    findingSpoken: (unit, description, meta, openedOn) => `${unit}. ${description}. ${meta.toLowerCase()}. Открыто ${openedOn}.`,
    draftSpoken: (priority, redTagged, description) => (
      `Замечание, приоритет: ${priority}${redTagged ? ', красная бирка или выведено из эксплуатации по записи' : ''}. ${description}`
    ),
    newFindings: 'Новые замечания',
    draftPlaceholder: 'Что обнаружено',
    addThisFinding: 'Добавить замечание',
    removeAction: 'Убрать',
    removeFinding: (description) => `Убрать замечание: ${description}`,
    draftNotValid: 'Это замечание заполнено неверно.',
  },

  settings: {
    sectionTemplates: 'Шаблоны задач',
    templatesNote: 'Ваш список названий задач и интервалов для добавления задач устройствам.',
    editTemplates: 'Изменить шаблоны задач',
    sectionReminder: 'Напоминание',
    monthlySummary: 'Сводка 1-го числа',
    summaryHelp: 'Локальное уведомление. Разрешение запрашивается только при включении.',
    summaryOn: '1-го числа каждого месяца в 9:00 придёт сводка, подсчитанная по записям при последнем открытии приложения.',
    summaryOff: 'Ежемесячная сводка выключена.',
    notificationsOff: 'Уведомления HoistLog отключены в настройках системы. Приложение работает так же и без них.',
    sectionRecords: 'Ваши записи',
    recordsNote: 'Записи хранятся на этом устройстве. Они никуда не загружаются, пока вы сами не выберете, куда отправить файл.',
    exportVisits: 'Экспорт визитов CSV',
    exportVisitsHint: 'Сохраняет журнал визитов в файл CSV',
    exportedVisits: (n) => `Экспортировано: ${visits(n)}.`,
    exportTasks: 'Экспорт задач CSV',
    exportTasksHint: 'Сохраняет состояние задач в файл CSV',
    exportedTasks: (n) => `Экспортировано: ${tasks(n)}.`,
    exportFindings: 'Экспорт замечаний (CSV)',
    exportedFindings: (n) => `Экспортировано: ${findings(n)}.`,
    saveBackup: 'Сохранить копию',
    restoreBackup: 'Восстановить из копии',
    deleteAllRecords: 'Удалить все записи',
    backupSummary: (c) => (
      `В копии: ${buildings(c.buildings)}, ${units(c.units)}, ${tasks(c.tasks)}, ${visits(c.visits)} и ${findings(c.findings)}. Всё, что сейчас есть в HoistLog, будет заменено. Это действие нельзя отменить.`
    ),
    replaceTitle: 'Заменить все записи?',
    replace: 'Заменить',
    restoreCancelled: 'Восстановление отменено. Ничего не изменено.',
    backupRestored: 'Копия восстановлена.',
    deleteAllTitle: 'Удалить все записи?',
    deleteAllBody: 'Все здания, устройства, задачи, визиты и замечания на этом устройстве будут удалены, а шаблоны задач вернутся к начальному списку. Файлы, экспортированные или сохранённые в другом месте, останутся.',
    continue: 'Продолжить',
    deleteEverythingTitle: 'Точно удалить всё?',
    deleteEverythingBody: 'Это действие нельзя отменить. Если записи ещё могут понадобиться, сначала сохраните копию.',
    deleteEverything: 'Удалить всё',
    allDeleted: 'Все записи удалены с этого устройства.',
    sectionAbout: 'О приложении',
    aboutBody: 'HoistLog — личный учёт маршрутов, задач, визитов и замечаний, которые вы вводите. Интервалы, названия задач и приоритеты задаёте вы; приложение только считает даты. Это не инструмент инспекции, соблюдения норм или безопасности, и он не заменяет вашу программу управления техобслуживанием, правила вашей юрисдикции и процедуры работодателя.',
    accessNotesNote: 'Заметки о доступе — обычный текст. Не храните в них коды дверей и ключниц.',
    privacy: 'Конфиденциальность',
    support: 'Поддержка',
  },

  templates: {
    banner: 'Начальные названия и интервалы — лишь редактируемая отправная точка. Сверьте каждый интервал с требованиями вашей юрисдикции и программой управления техобслуживанием.',
    intro: 'Шаблоны — это названия задач, из которых вы выбираете при добавлении задач устройству. Их изменение не меняет уже добавленные задачи.',
    none: 'Шаблонов пока нет.',
    rowSpoken: (name, interval) => `${name}. ${interval}.`,
    editHint: 'Изменить шаблон',
    addTemplate: 'Добавить шаблон',
    addStarters: 'Добавить начальные',
    addStartersHint: 'Возвращает удалённые из шести начальных названий',
    saveTemplate: 'Сохранить шаблон',
    saveFailed: 'Не удалось сохранить шаблон.',
    deleteTitle: (name) => `Удалить «${name}»?`,
    deleteBody: 'Задачи на устройствах не изменятся. Это действие нельзя отменить.',
    deleteAction: 'Удалить шаблон',
    deleteFailed: 'Не удалось удалить шаблон.',
    deleteThis: 'Удалить этот шаблон',
    intervalHelp: 'Ваш интервал. Сверьте его с требованиями вашей юрисдикции и программой управления техобслуживанием.',
  },

  tasks: {
    fieldName: 'Название задачи',
    nameExample: 'Например, Годовое испытание',
    taskNameExample: 'Например, Ежемесячное техобслуживание',
    fieldInterval: 'Интервал в месяцах',
    intervalPlaceholder: '1, 3, 12, 60',
    intervalPrompt: 'Введите интервал в месяцах, например 1, 12 или 60.',
    taskIntervalHelp: 'Задайте по своей программе обслуживания и требованиям юрисдикции. Следующий срок — последнее выполнение плюс столько месяцев.',
    fieldLastDone: 'Выполнено в последний раз',
    lastDoneHelp: 'Оставьте пустым, если неизвестно. Задача без даты имеет статус БЕЗ ДАТЫ, пока её не выполнят на визите.',
    lastDoneFuture: 'Дата последнего выполнения не может быть в будущем.',
    saveTask: 'Сохранить задачу',
    saveFailed: 'Не удалось сохранить задачу.',
    deleteThis: 'Удалить эту задачу',
    deleteTitle: (name) => `Удалить «${name}»?`,
    deleteBody: 'Задача удаляется с этого устройства. В прошлых визитах её название сохранится. Это действие нельзя отменить.',
    deleteAction: 'Удалить задачу',
    deleteFailed: 'Не удалось удалить задачу.',
    addTasksLabel: (n) => (n ? `Добавить ${tasksAcc(n)}` : 'Добавить задачи'),
    chooseOneTask: 'Выберите хотя бы одну задачу.',
    pickerSaveFailed: 'Не удалось сохранить задачи.',
    pickerIntro: (designation) => `${designation}. Интервалы берутся из шаблонов, позже их можно изменить в каждой задаче.`,
    templatesEmpty: 'Список шаблонов пуст. Добавьте шаблоны в Настройках или свою задачу этому устройству.',
    onUnitWord: 'ДОБАВЛЕНА',
    alreadyOnUnit: 'Уже есть на этом устройстве',
    fieldLastDoneAll: 'Выполнено в последний раз (необязательно, для всех)',
    lastDoneAllHelp: 'Оставьте пустым, если неизвестно. Задачи без даты имеют статус БЕЗ ДАТЫ, пока их не выполнят на визите.',
  },

  panels: {
    buildingSpoken: (name, unitText, counts) => `${name}. ${unitText}. ${counts}.`,
  },

  controls: {
    dateButtonHint: 'Открывает выбор даты',
  },

  notifications: {
    channelName: 'Ежемесячная сводка маршрута',
  },

  sharing: {
    exportVisits: 'Экспорт журнала визитов',
    exportTasks: 'Экспорт состояния задач',
    exportFindings: 'Экспорт замечаний',
    saveBackup: 'Сохранить копию HoistLog',
  },
};

export default ru;
