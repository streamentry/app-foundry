import type { Strings } from '../types.ts';

const word = (n: number, one: string, few: string, many: string): string => {
  const d = n % 10;
  const h = n % 100;
  if (d === 1 && h !== 11) return one;
  return d >= 2 && d <= 4 && (h < 12 || h > 14) ? few : many;
};
const plural = (n: number, one: string, few: string, many: string): string => `${n} ${word(n, one, few, many)}`;

const buildings = (n: number): string => plural(n, 'будівля', 'будівлі', 'будівель');
const units = (n: number): string => plural(n, 'пристрій', 'пристрої', 'пристроїв');
const tasks = (n: number): string => plural(n, 'завдання', 'завдання', 'завдань');
const visits = (n: number): string => plural(n, 'візит', 'візити', 'візитів');
const findings = (n: number): string => plural(n, 'зауваження', 'зауваження', 'зауважень');
const openFindings = (n: number): string => plural(n, 'відкрите зауваження', 'відкриті зауваження', 'відкритих зауважень');

const MONTHS = [
  'січень', 'лютий', 'березень', 'квітень', 'травень', 'червень', 'липень', 'серпень', 'вересень', 'жовтень', 'листопад', 'грудень',
] as const;

const uk: Strings = {
  status: { overdue: 'ПРОСТРОЧЕНО', dueMonth: 'ТЕРМІН ЦЬОГО МІСЯЦЯ', ok: 'OK', noDate: 'БЕЗ ДАТИ' },
  statusShort: { overdue: 'ПРОПУЩЕНО', dueMonth: 'ТЕРМІН', ok: 'OK', noDate: 'БЕЗ ДАТИ' },
  statusSpoken: { overdue: 'Прострочено', dueMonth: 'Термін цього місяця', ok: 'Гаразд', noDate: 'Без дати' },
  unitTypes: { traction: 'Канатний', hydraulic: 'Гідравлічний', mrl: 'MRL', freight: 'Вантажний', lula: 'LULA', escalator: 'Ескалатор', other: 'Інше' },
  unitTypeCodes: { traction: 'TRC', hydraulic: 'HYD', mrl: 'MRL', freight: 'FRT', lula: 'LULA', escalator: 'ESC', other: 'OTH' },
  priorities: { low: 'Низький', med: 'Середній', high: 'Високий' },
  fieldNames: {
    'Building name': 'Назва будівлі', Address: 'Адреса', 'Access notes': 'Нотатки про доступ', 'Unit designation': 'Позначення пристрою',
    'Registry number': 'Реєстраційний номер', Capacity: 'Вантажопідйомність', 'Floors served': 'Обслуговувані поверхи', 'Task name': 'Назва завдання',
    'Work notes': 'Нотатки про роботу', Finding: 'Зауваження', Resolution: 'Вирішення', Backup: 'Резервна копія', Template: 'Шаблон',
    Building: 'Будівля', Unit: 'Пристрій', Task: 'Завдання', Visit: 'Візит', 'Completed task': 'Виконане завдання',
  },
  collectionNames: { templates: 'шаблони', buildings: 'будівлі', units: 'пристрої', tasks: 'завдання', visits: 'візити', findings: 'зауваження' },
  errorMessages: {
    missingId: 'Немає ідентифікатора',
    unknownUnitType: 'Невідомий тип пристрою',
    unknownPriority: 'Невідомий пріоритет',
    tooManyTasks: 'Забагато завдань в одному візиті',
    taskListedTwice: 'Завдання двічі вказано в одному візиті',
    intervalFormat: 'Введіть інтервал цілими місяцями, наприклад 1, 12 або 60',
    intervalRange: (min, max) => `Інтервал: ціле число місяців від ${min} до ${max}`,
    resolutionNeeded: 'Перед закриттям опишіть, як усунено зауваження',
    closeBeforeOpen: 'Зауваження не можна закрити раніше дати відкриття',
    resolutionNotClosed: 'Вирішення може мати лише закрите зауваження',
    findingAlreadyClosed: 'Це зауваження вже закрито',
    dateFormat: 'Дата має виглядати так: 2026-12-04',
    dateNotExist: 'Такої дати не існує',
    notABackup: 'Цей файл не є резервною копією HoistLog',
    backupNewer: 'Копію створено новішою версією HoistLog',
    backupVersion: 'Ця версія копії не підтримується',
    backupTooLarge: 'Копія завелика',
    backupIncomplete: 'Копія неповна',
    backupUnitNoBuilding: 'У копії є пристрої відсутньої будівлі',
    backupTaskNoUnit: 'У копії є завдання відсутнього пристрою',
    backupVisitNoUnit: 'У копії є візити відсутнього пристрою',
    backupVisitWrongBuilding: 'У копії є візити, прив’язані не до тієї будівлі',
    backupVisitOtherTask: 'У копії є візит із завданням іншого пристрою',
    backupFindingNoUnit: 'У копії є зауваження відсутнього пристрою',
    backupFindingWrongBuilding: 'У копії є зауваження, прив’язані не до тієї будівлі',
    backupFindingWrongVisit: 'У копії є зауваження, прив’язане не до того візиту',
    backupDuplicate: (collection) => `У копії є дублікати: ${collection}`,
    backupFieldMissing: (key) => `У копії немає поля ${key}`,
    backupFieldNotText: (key) => `Поле ${key} у копії не є текстом`,
    backupFieldNotNumber: (key) => `Поле ${key} у копії не є числом`,
    backupFieldNotBoolean: (key) => `Поле ${key} у копії не дорівнює true або false`,
    fieldRequired: (field) => `Обов’язкове поле: ${field}`,
    fieldTooLong: (field, max) => `${field}: максимум символів — ${max}`,
    recordNotValid: (field) => `${field}: неприпустимі дані`,
    fileSharingUnavailable: 'Надсилання файлів недоступне на цьому пристрої.',
    fileTooLarge: 'Цей файл завеликий для резервної копії HoistLog.',
    recordsCouldNotOpen: 'Не вдалося відкрити записи.',
  },

  monthName: (key) => MONTHS[Number(key.slice(5, 7)) - 1] ?? '',
  describeDue: (state) => {
    if (state.nextDue === null || state.daysToDue === null) return 'Дату останнього виконання не вказано';
    const d = state.daysToDue;
    if (d < -1) return `Прострочено на ${plural(-d, 'день', 'дні', 'днів')} (термін ${state.nextDue})`;
    if (d === -1) return `Прострочено на 1 день (термін ${state.nextDue})`;
    if (d === 0) return `Термін сьогодні (${state.nextDue})`;
    if (d === 1) return `Термін завтра (${state.nextDue})`;
    return `Термін ${state.nextDue}, через ${plural(d, 'день', 'дні', 'днів')}`;
  },
  describeCounts: (c, unitCount) => {
    const parts: string[] = [];
    if (c.overdue > 0) parts.push(`прострочено: ${c.overdue}`);
    if (c.dueMonth > 0) parts.push(`цього місяця: ${c.dueMonth}`);
    if (c.openFindings > 0) parts.push(openFindings(c.openFindings));
    if (c.noDate > 0) parts.push(`без дати: ${c.noDate}`);
    if (parts.length > 0) return parts.join(' · ');
    if (unitCount === 0) return 'Пристроїв ще немає';
    return c.ok > 0 ? 'Цього місяця нічого' : 'Завдань ще немає';
  },
  intervalText: (months) => {
    if (months === 1) return 'Щомісяця';
    if (months === 12) return 'Щороку';
    if (months % 12 === 0) {
      const years = months / 12;
      return `${word(years, 'Кожен', 'Кожні', 'Кожні')} ${plural(years, 'рік', 'роки', 'років')}`;
    }
    return `${word(months, 'Кожен', 'Кожні', 'Кожні')} ${plural(months, 'місяць', 'місяці', 'місяців')}`;
  },
  unitCount: (n) => units(n),
  summaryTitle: (month) => `HoistLog: маршрут на ${month}`,
  summaryBody: (due, open, month) => (
    `${tasks(due)} з терміном до кінця місяця (${month}) або простроченням · ${openFindings(open)}. Підраховано за записами під час останнього відкриття застосунку.`
  ),
  unitSpoken: (designation, type, taskLines) => `${designation}, ${type}. ${taskLines.length === 0 ? 'Завдань ще немає' : taskLines.join('. ')}.`,
  taskSpoken: (name, status) => `${name}, ${status}`,

  common: {
    cancel: 'Скасувати',
    close: 'Закрити',
    clear: 'Очистити',
    clearField: (label) => `Очистити: ${label}`,
    dismissMessage: 'Закрити повідомлення',
    delete: 'Видалити',
    editNamed: (name) => `Редагувати: ${name}`,
    saveChanges: 'Зберегти зміни',
    done: 'ЗРОБЛЕНО',
    notDone: 'НЕ ЗРОБЛЕНО',
    selected: 'ВИБРАНО',
    somethingWrong: 'Щось пішло не так.',
    loadingRecords: 'Завантаження записів',
    recordsNotOpened: (detail) => `Не вдалося відкрити записи: ${detail}`,
    backToRoute: 'До маршруту',
    buildingGone: 'Цієї будівлі вже немає в записах.',
    unitGone: 'Цього пристрою вже немає в записах.',
    findingGone: 'Цього зауваження вже немає в записах.',
    buildingWord: 'Будівля',
    unitWord: 'Пристрій',
    logVisit: 'Записати візит',
    chooseDate: 'Виберіть дату',
    notSet: 'не задано',
    opensDatePicker: 'Відкриває вибір дати',
    fieldValue: (label, value) => `${label}: ${value}`,
    version: (v) => `Версія ${v}`,
  },

  titles: {
    route: 'Маршрут',
    building: 'Будівля',
    unit: 'Пристрій',
    task: 'Завдання',
    addTasks: 'Додати завдання',
    visit: 'Новий візит',
    finding: 'Зауваження',
    templates: 'Шаблони завдань',
    template: 'Шаблон',
    settings: 'Параметри',
  },

  route: {
    title: 'Маршрут на цей місяць',
    note: 'Пристрої з простроченими завданнями та завданнями з терміном, а також відкриті зауваження — за введеними датами.',
    reference: (date) => `HOISTLOG · ${date}`,
    overdue: 'прострочено',
    dueThisMonth: 'термін цього місяця',
    openFindings: 'відкриті зауваження',
    buildingsSection: 'Будівлі, спершу термінові',
    emptyTitle: 'Додайте першу будівлю',
    emptyHint: 'Потім її пристрої та повторювані завдання.',
    addFirstBuilding: 'Додати першу будівлю',
    addBuilding: 'Додати будівлю',
    opensBuilding: 'Відкриває будівлю',
  },

  building: {
    accessLine: (notes) => `Доступ: ${notes}`,
    addUnit: 'Додати пристрій',
    sectionUnits: 'Пристрої',
    emptyUnitsTitle: 'Додайте перший пристрій',
    emptyUnitsHint: 'Кожен ліфт чи ескалатор, потім його завдання.',
    sectionFindings: 'Зауваження',
    noFindings: 'Для цієї будівлі зауважень немає.',
    sectionRecentVisits: 'Останні візити',
    noVisits: 'Візитів ще немає.',
    fieldName: 'Назва будівлі',
    namePlaceholder: 'Назва або код об’єкта',
    fieldAddress: 'Адреса',
    addressPlaceholder: 'Необов’язково',
    fieldAccessNotes: 'Нотатки про доступ',
    accessNotesPlaceholder: 'Кого запитати, де паркуватися, який вхід',
    accessNotesHelp: 'Звичайний текст. Не зберігайте тут коди дверей чи ключниць.',
    saveBuilding: 'Зберегти будівлю',
    saveFailed: 'Не вдалося зберегти будівлю.',
    deleteThis: 'Видалити цю будівлю',
    deleteAction: 'Видалити будівлю',
    deleteFailed: 'Не вдалося видалити будівлю.',
    deleteTitle: (name) => `Видалити ${name}?`,
    deleteBody: (unitTotal, visitTotal, findingTotal) => (
      `Також буде видалено: ${units(unitTotal)} із завданнями, ${visits(visitTotal)} і ${findings(findingTotal)}. Цю дію не можна скасувати.`
    ),
  },

  unit: {
    sectionTasks: 'Завдання',
    emptyTasksTitle: 'Додайте завдання з шаблонів',
    emptyTasksHint: 'Повторювані завдання з вашого списку. Інтервали задаєте ви.',
    addFromTemplates: 'Додати з шаблонів',
    addCustomTask: 'Власне завдання',
    sectionFindings: 'Зауваження',
    noFindings: 'Для цього пристрою зауважень немає.',
    sectionVisitHistory: 'Історія візитів',
    noVisits: 'Для цього пристрою візитів ще немає.',
    registry: (value) => `Реєстр. № ${value}`,
    capacity: (value) => `Вантажопідйомність ${value}`,
    floors: (value) => `Поверхи ${value}`,
    intervalLastDone: (interval, date) => `${interval} · востаннє ${date}`,
    taskRow: (name, interval, lastDone, due, status) => (
      `${name}. ${interval}. ${lastDone ? `Востаннє виконано ${lastDone}. ` : ''}${due}. ${status}.`
    ),
    editTaskHint: 'Редагувати завдання',
    fieldDesignation: 'Позначення пристрою',
    designationPlaceholder: 'Ліфт 1, Вантажний А, Ескалатор N',
    fieldType: 'Тип',
    fieldRegistry: 'Державний або реєстраційний номер',
    registryPlaceholder: 'Як вказано на пристрої, необов’язково',
    fieldCapacity: 'Вантажопідйомність',
    capacityPlaceholder: 'Наприклад 1000 кг, необов’язково',
    fieldFloors: 'Обслуговувані поверхи',
    floorsPlaceholder: 'Наприклад з 1 по 6, необов’язково',
    saveUnit: 'Зберегти пристрій',
    saveFailed: 'Не вдалося зберегти пристрій.',
    deleteThis: 'Видалити цей пристрій',
    deleteAction: 'Видалити пристрій',
    deleteFailed: 'Не вдалося видалити пристрій.',
    deleteTitle: (name) => `Видалити ${name}?`,
    deleteBody: (taskTotal, visitTotal, findingTotal) => (
      `Також буде видалено: ${tasks(taskTotal)}, ${visits(visitTotal)} і ${findings(findingTotal)}. Цю дію не можна скасувати.`
    ),
    opensUnit: 'Відкриває цей пристрій',
    noTasksShort: 'БЕЗ ЗАВДАНЬ',
    noTasksYet: 'Завдань ще немає',
    unitsInBuilding: 'Пристрої в цій будівлі',
  },

  visit: {
    save: 'Зберегти візит',
    saveFailed: 'Не вдалося зберегти візит.',
    chooseBuildingAndUnit: 'Виберіть будівлю та пристрій.',
    chooseVisitDate: 'Виберіть дату візиту.',
    future: 'Записуйте візити після їх виконання. Дата не може бути в майбутньому.',
    nothingRecorded: 'Позначте хоча б одне завдання, додайте зауваження чи нотатку або ввімкніть аварійний виклик.',
    sectionBuilding: 'Будівля',
    addUnitFirst: 'Спочатку додайте пристрій до будівлі.',
    sectionUnit: 'Пристрій',
    fieldVisitDate: 'Дата візиту',
    sectionTasksCompleted: 'Виконані завдання',
    pickDueTasks: 'Позначити за терміном',
    pickDueHint: (count) => `Позначає виконаними прострочені завдання та завдання з терміном: ${count}`,
    noTasks: 'У цього пристрою ще немає завдань. Можна записати виклик, нотатку чи зауваження.',
    taskDetail: (status, due) => `${status} · ${due}`,
    callback: 'Виклик (позаплановий)',
    fieldWorkNotes: 'Нотатки про роботу',
    workNotesPlaceholder: 'Що зроблено, деталі, з ким говорили',
    callbackWord: 'ВИКЛИК',
    noTasksDone: 'Завдання не виконувалися',
    visitSpoken: (date, unit, callback, done, notes) => (
      `${date}. ${unit}.${callback ? ' Виклик.' : ''} ${done ? `Виконано: ${done}.` : 'Завдання не виконувалися.'} ${notes}`
    ),
    deleteTitle: 'Видалити цей візит?',
    deleteBody: (date) => `Візит від ${date} буде видалено з журналу. Дати завдань не зміняться. Цю дію не можна скасувати.`,
    deleteAction: 'Видалити візит',
    deleteOn: (date) => `Видалити візит від ${date}`,
  },

  finding: {
    chooseCloseDate: 'Виберіть дату закриття.',
    closeDateFuture: 'Дата закриття не може бути в майбутньому.',
    saveFailed: 'Не вдалося зберегти зауваження.',
    deleteTitle: 'Видалити це зауваження?',
    deleteBody: 'Воно зникне і з історії. Цю дію не можна скасувати.',
    deleteAction: 'Видалити зауваження',
    deleteFailed: 'Не вдалося видалити зауваження.',
    deleteThis: 'Видалити це зауваження',
    place: (building, unit) => `${building} · ${unit}`,
    openLine: (building, unit, openedOn) => `${building} · ${unit} · ВІДКРИТО з ${openedOn}`,
    closedBanner: (closedOn) => `ЗАКРИТО ${closedOn}. Закриті зауваження лишаються в історії.`,
    closedMeta: (priority, openedOn, redTagged) => (
      `Пріоритет: ${priority} · відкрито ${openedOn}${redTagged ? ' · червона бирка / виведено з експлуатації (за записом)' : ''}`
    ),
    sectionFinding: 'Зауваження',
    sectionResolution: 'Вирішення',
    sectionClose: 'Закрити зауваження',
    fieldFinding: 'Зауваження',
    fieldPriority: 'Пріоритет',
    redTaggedToggle: 'Червона бирка / виведено з експлуатації',
    redTaggedHelp: 'Записується з ваших слів. HoistLog не вирішує, чи безпечний пристрій.',
    fieldClosedOn: 'Дата закриття',
    fieldResolution: 'Вирішення',
    resolutionPlaceholder: 'Що зроблено для усунення',
    closeFinding: 'Закрити зауваження',
    closeFindingHint: 'Лишиться в історії з датою та вирішенням',
    redTaggedWords: 'ЧЕРВОНА БИРКА / ВИВЕДЕНО З ЕКСПЛУАТАЦІЇ (ЗА ЗАПИСОМ)',
    openWord: 'ВІДКРИТО',
    closedWord: 'ЗАКРИТО',
    opensFinding: 'Відкриває це зауваження',
    openedLine: (openedOn, closedOn) => `Відкрито ${openedOn}${closedOn ? ` · закрито ${closedOn}` : ''}`,
    findingSpoken: (unit, description, meta, openedOn) => `${unit}. ${description}. ${meta.toLowerCase()}. Відкрито ${openedOn}.`,
    draftSpoken: (priority, redTagged, description) => (
      `Зауваження, пріоритет: ${priority}${redTagged ? ', червона бирка або виведено з експлуатації за записом' : ''}. ${description}`
    ),
    newFindings: 'Нові зауваження',
    draftPlaceholder: 'Що виявлено',
    addThisFinding: 'Додати зауваження',
    removeAction: 'Прибрати',
    removeFinding: (description) => `Прибрати зауваження: ${description}`,
    draftNotValid: 'Це зауваження заповнено неправильно.',
  },

  settings: {
    sectionTemplates: 'Шаблони завдань',
    templatesNote: 'Ваш список назв завдань та інтервалів для додавання завдань пристроям.',
    editTemplates: 'Редагувати шаблони завдань',
    sectionReminder: 'Нагадування',
    monthlySummary: 'Підсумок 1-го числа',
    summaryHelp: 'Локальне сповіщення. Дозвіл запитується лише під час увімкнення.',
    summaryOn: '1-го числа щомісяця о 9:00 надійде підсумок, підрахований за записами під час останнього відкриття застосунку.',
    summaryOff: 'Щомісячний підсумок вимкнено.',
    notificationsOff: 'Сповіщення HoistLog вимкнено в параметрах системи. Застосунок працює так само й без них.',
    sectionRecords: 'Ваші записи',
    recordsNote: 'Записи зберігаються на цьому пристрої. Вони нікуди не завантажуються, доки ви самі не виберете, куди надіслати файл.',
    exportVisits: 'Експорт візитів CSV',
    exportVisitsHint: 'Зберігає журнал візитів у файл CSV',
    exportedVisits: (n) => `Експортовано: ${visits(n)}.`,
    exportTasks: 'Експорт завдань CSV',
    exportTasksHint: 'Зберігає стан завдань у файл CSV',
    exportedTasks: (n) => `Експортовано: ${tasks(n)}.`,
    exportFindings: 'Експорт зауважень (CSV)',
    exportedFindings: (n) => `Експортовано: ${findings(n)}.`,
    saveBackup: 'Зберегти копію',
    restoreBackup: 'Відновити з копії',
    deleteAllRecords: 'Видалити всі записи',
    backupSummary: (c) => (
      `У копії: ${buildings(c.buildings)}, ${units(c.units)}, ${tasks(c.tasks)}, ${visits(c.visits)} і ${findings(c.findings)}. Усе, що зараз є в HoistLog, буде замінено. Цю дію не можна скасувати.`
    ),
    replaceTitle: 'Замінити всі записи?',
    replace: 'Замінити',
    restoreCancelled: 'Відновлення скасовано. Нічого не змінено.',
    backupRestored: 'Копію відновлено.',
    deleteAllTitle: 'Видалити всі записи?',
    deleteAllBody: 'Усі будівлі, пристрої, завдання, візити та зауваження на цьому пристрої буде видалено, а шаблони завдань повернуться до початкового списку. Файли, експортовані чи збережені деінде, залишаться.',
    continue: 'Продовжити',
    deleteEverythingTitle: 'Справді видалити все?',
    deleteEverythingBody: 'Цю дію не можна скасувати. Якщо записи ще можуть знадобитися, спочатку збережіть копію.',
    deleteEverything: 'Видалити все',
    allDeleted: 'Усі записи видалено з цього пристрою.',
    sectionAbout: 'Про застосунок',
    aboutBody: 'HoistLog — особистий облік маршрутів, завдань, візитів і зауважень, які ви вводите. Інтервали, назви завдань і пріоритети задаєте ви; застосунок лише рахує дати. Це не інструмент інспекції, дотримання норм чи безпеки, і він не замінює вашу програму керування техобслуговуванням, правила вашої юрисдикції та процедури роботодавця.',
    accessNotesNote: 'Нотатки про доступ — звичайний текст. Не зберігайте в них коди дверей чи ключниць.',
    privacy: 'Конфіденційність',
    support: 'Підтримка',
  },

  templates: {
    banner: 'Початкові назви та інтервали — лише відправна точка, яку можна редагувати. Звірте кожен інтервал із вимогами вашої юрисдикції та програмою керування техобслуговуванням.',
    intro: 'Шаблони — це назви завдань, з яких ви вибираєте під час додавання завдань пристрою. Їх зміна не змінює вже додані завдання.',
    none: 'Шаблонів ще немає.',
    rowSpoken: (name, interval) => `${name}. ${interval}.`,
    editHint: 'Редагувати шаблон',
    addTemplate: 'Додати шаблон',
    addStarters: 'Додати початкові',
    addStartersHint: 'Повертає видалені з шести початкових назв',
    saveTemplate: 'Зберегти шаблон',
    saveFailed: 'Не вдалося зберегти шаблон.',
    deleteTitle: (name) => `Видалити «${name}»?`,
    deleteBody: 'Завдання на пристроях не зміняться. Цю дію не можна скасувати.',
    deleteAction: 'Видалити шаблон',
    deleteFailed: 'Не вдалося видалити шаблон.',
    deleteThis: 'Видалити цей шаблон',
    intervalHelp: 'Ваш інтервал. Звірте його з вимогами вашої юрисдикції та програмою керування техобслуговуванням.',
  },

  tasks: {
    fieldName: 'Назва завдання',
    nameExample: 'Наприклад, Річне випробування',
    taskNameExample: 'Наприклад, Щомісячне техобслуговування',
    fieldInterval: 'Інтервал у місяцях',
    intervalPlaceholder: '1, 3, 12, 60',
    intervalPrompt: 'Введіть інтервал у місяцях, наприклад 1, 12 або 60.',
    taskIntervalHelp: 'Задайте за своєю програмою обслуговування та вимогами юрисдикції. Наступний термін — останнє виконання плюс стільки місяців.',
    fieldLastDone: 'Востаннє виконано',
    lastDoneHelp: 'Залиште порожнім, якщо невідомо. Завдання без дати має статус БЕЗ ДАТИ, доки його не виконають під час візиту.',
    lastDoneFuture: 'Дата останнього виконання не може бути в майбутньому.',
    saveTask: 'Зберегти завдання',
    saveFailed: 'Не вдалося зберегти завдання.',
    deleteThis: 'Видалити це завдання',
    deleteTitle: (name) => `Видалити «${name}»?`,
    deleteBody: 'Завдання видаляється з цього пристрою. У минулих візитах його назва збережеться. Цю дію не можна скасувати.',
    deleteAction: 'Видалити завдання',
    deleteFailed: 'Не вдалося видалити завдання.',
    addTasksLabel: (n) => (n ? `Додати ${tasks(n)}` : 'Додати завдання'),
    chooseOneTask: 'Виберіть хоча б одне завдання.',
    pickerSaveFailed: 'Не вдалося зберегти завдання.',
    pickerIntro: (designation) => `${designation}. Інтервали беруться з шаблонів, пізніше їх можна змінити в кожному завданні.`,
    templatesEmpty: 'Список шаблонів порожній. Додайте шаблони в Параметрах або власне завдання цьому пристрою.',
    onUnitWord: 'ДОДАНО',
    alreadyOnUnit: 'Уже є на цьому пристрої',
    fieldLastDoneAll: 'Востаннє виконано (необов’язково, для всіх)',
    lastDoneAllHelp: 'Залиште порожнім, якщо невідомо. Завдання без дати мають статус БЕЗ ДАТИ, доки їх не виконають під час візиту.',
  },

  panels: {
    buildingSpoken: (name, unitText, counts) => `${name}. ${unitText}. ${counts}.`,
  },

  controls: {
    dateButtonHint: 'Відкриває вибір дати',
  },

  notifications: {
    channelName: 'Щомісячний підсумок маршруту',
  },

  sharing: {
    exportVisits: 'Експорт журналу візитів',
    exportTasks: 'Експорт стану завдань',
    exportFindings: 'Експорт зауважень',
    saveBackup: 'Зберегти копію HoistLog',
  },
};

export default uk;
