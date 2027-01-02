import type { Strings } from '../types.ts';

const word = (n: number, one: string, few: string, many: string): string => (n === 1 ? one : n >= 2 && n <= 4 ? few : many);
const plural = (n: number, one: string, few: string, many: string): string => `${n} ${word(n, one, few, many)}`;

const buildings = (n: number): string => plural(n, 'budovu', 'budovy', 'budov');
const units = (n: number): string => plural(n, 'zařízení', 'zařízení', 'zařízení');
const tasks = (n: number): string => plural(n, 'úkol', 'úkoly', 'úkolů');
/** Accusative, as the object of a verb. */
const visitsAcc = (n: number): string => plural(n, 'návštěvu', 'návštěvy', 'návštěv');
const findingsAcc = (n: number): string => plural(n, 'závadu', 'závady', 'závad');
const openFindings = (n: number): string => plural(n, 'otevřená závada', 'otevřené závady', 'otevřených závad');

const MONTHS = [
  'leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec',
] as const;

const cs: Strings = {
  status: { overdue: 'PO TERMÍNU', dueMonth: 'TERMÍN TENTO MĚSÍC', ok: 'OK', noDate: 'BEZ DATA' },
  statusShort: { overdue: 'PO TERMÍNU', dueMonth: 'TERMÍN', ok: 'OK', noDate: 'BEZ DATA' },
  statusSpoken: { overdue: 'Po termínu', dueMonth: 'Termín tento měsíc', ok: 'V pořádku', noDate: 'Bez data' },
  unitTypes: { traction: 'Trakční', hydraulic: 'Hydraulický', mrl: 'MRL', freight: 'Nákladní', lula: 'LULA', escalator: 'Eskalátor', other: 'Jiné' },
  unitTypeCodes: { traction: 'TRC', hydraulic: 'HYD', mrl: 'MRL', freight: 'FRT', lula: 'LULA', escalator: 'ESC', other: 'OTH' },
  priorities: { low: 'Nízká', med: 'Střední', high: 'Vysoká' },
  fieldNames: {
    'Building name': 'Název budovy', Address: 'Adresa', 'Access notes': 'Poznámky k přístupu', 'Unit designation': 'Označení zařízení',
    'Registry number': 'Evidenční číslo', Capacity: 'Nosnost', 'Floors served': 'Obsluhovaná patra', 'Task name': 'Název úkolu',
    'Work notes': 'Poznámky k práci', Finding: 'Závada', Resolution: 'Způsob odstranění', Backup: 'Záloha', Template: 'Šablona',
    Building: 'Budova', Unit: 'Zařízení', Task: 'Úkol', Visit: 'Návštěva', 'Completed task': 'Splněný úkol',
  },
  collectionNames: { templates: 'šablony', buildings: 'budovy', units: 'zařízení', tasks: 'úkoly', visits: 'návštěvy', findings: 'závady' },
  errorMessages: {
    missingId: 'Chybí identifikátor',
    unknownUnitType: 'Neznámý typ zařízení',
    unknownPriority: 'Neznámá priorita',
    tooManyTasks: 'Příliš mnoho úkolů v jedné návštěvě',
    taskListedTwice: 'Úkol je v jedné návštěvě uveden dvakrát',
    intervalFormat: 'Zadejte interval v celých měsících, například 1, 12 nebo 60',
    intervalRange: (min, max) => `Interval musí být celý počet měsíců od ${min} do ${max}`,
    resolutionNeeded: 'Před uzavřením popište, jak byla závada odstraněna',
    closeBeforeOpen: 'Závadu nelze uzavřít před datem jejího otevření',
    resolutionNotClosed: 'Způsob odstranění může mít jen uzavřená závada',
    findingAlreadyClosed: 'Tato závada je už uzavřená',
    dateFormat: 'Datum musí vypadat takto: 2026-12-04',
    dateNotExist: 'Takové datum neexistuje',
    notABackup: 'Tento soubor není záloha HoistLog',
    backupNewer: 'Tuto zálohu vytvořila novější verze HoistLog',
    backupVersion: 'Tato verze zálohy není podporována',
    backupTooLarge: 'Záloha je příliš velká',
    backupIncomplete: 'Záloha je neúplná',
    backupUnitNoBuilding: 'Záloha obsahuje zařízení chybějící budovy',
    backupTaskNoUnit: 'Záloha obsahuje úkoly chybějícího zařízení',
    backupVisitNoUnit: 'Záloha obsahuje návštěvy chybějícího zařízení',
    backupVisitWrongBuilding: 'Záloha obsahuje návštěvy přiřazené ke špatné budově',
    backupVisitOtherTask: 'Záloha obsahuje návštěvu s úkolem z jiného zařízení',
    backupFindingNoUnit: 'Záloha obsahuje závady chybějícího zařízení',
    backupFindingWrongBuilding: 'Záloha obsahuje závady přiřazené ke špatné budově',
    backupFindingWrongVisit: 'Záloha obsahuje závadu přiřazenou ke špatné návštěvě',
    backupDuplicate: (collection) => `Záloha obsahuje duplicitní položky: ${collection}`,
    backupFieldMissing: (key) => `V záloze chybí pole ${key}`,
    backupFieldNotText: (key) => `Pole ${key} v záloze není text`,
    backupFieldNotNumber: (key) => `Pole ${key} v záloze není číslo`,
    backupFieldNotBoolean: (key) => `Pole ${key} v záloze není true ani false`,
    fieldRequired: (field) => `Povinné pole: ${field}`,
    fieldTooLong: (field, max) => `${field}: maximální počet znaků je ${max}`,
    recordNotValid: (field) => `${field}: neplatný údaj`,
    fileSharingUnavailable: 'Sdílení souborů není na tomto zařízení dostupné.',
    fileTooLarge: 'Tento soubor je na zálohu HoistLog příliš velký.',
    recordsCouldNotOpen: 'Záznamy se nepodařilo otevřít.',
  },

  monthName: (key) => MONTHS[Number(key.slice(5, 7)) - 1] ?? '',
  describeDue: (state) => {
    if (state.nextDue === null || state.daysToDue === null) return 'Datum posledního provedení není zadáno';
    const d = state.daysToDue;
    if (d < -1) return `Po termínu o ${plural(-d, 'den', 'dny', 'dní')} (termín ${state.nextDue})`;
    if (d === -1) return `Po termínu o 1 den (termín ${state.nextDue})`;
    if (d === 0) return `Termín dnes (${state.nextDue})`;
    if (d === 1) return `Termín zítra (${state.nextDue})`;
    return `Termín ${state.nextDue}, za ${plural(d, 'den', 'dny', 'dní')}`;
  },
  describeCounts: (c, unitCount) => {
    const parts: string[] = [];
    if (c.overdue > 0) parts.push(`po termínu: ${c.overdue}`);
    if (c.dueMonth > 0) parts.push(`tento měsíc: ${c.dueMonth}`);
    if (c.openFindings > 0) parts.push(openFindings(c.openFindings));
    if (c.noDate > 0) parts.push(`bez data: ${c.noDate}`);
    if (parts.length > 0) return parts.join(' · ');
    if (unitCount === 0) return 'Zatím žádná zařízení';
    return c.ok > 0 ? 'Tento měsíc nic' : 'Zatím žádné úkoly';
  },
  intervalText: (months) => {
    if (months === 1) return 'Každý měsíc';
    if (months === 12) return 'Každý rok';
    if (months % 12 === 0) {
      const years = months / 12;
      return years <= 4 ? `Každé ${years} roky` : `Každých ${years} let`;
    }
    return months <= 4 ? `Každé ${months} měsíce` : `Každých ${months} měsíců`;
  },
  unitCount: (n) => units(n),
  summaryTitle: (month) => `HoistLog: trasa – ${month}`,
  summaryBody: (due, open, month) => (
    `${tasks(due)} po termínu nebo s termínem do konce měsíce (${month}) · ${openFindings(open)}. Spočítáno ze záznamů při posledním otevření aplikace.`
  ),
  unitSpoken: (designation, type, taskLines) => `${designation}, ${type}. ${taskLines.length === 0 ? 'Zatím žádné úkoly' : taskLines.join('. ')}.`,
  taskSpoken: (name, status) => `${name}, ${status}`,

  common: {
    cancel: 'Zrušit',
    close: 'Zavřít',
    clear: 'Vymazat',
    clearField: (label) => `Vymazat: ${label}`,
    dismissMessage: 'Zavřít zprávu',
    delete: 'Smazat',
    editNamed: (name) => `Upravit: ${name}`,
    saveChanges: 'Uložit změny',
    done: 'HOTOVO',
    notDone: 'NEHOTOVO',
    selected: 'VYBRÁNO',
    somethingWrong: 'Něco se pokazilo.',
    loadingRecords: 'Načítání záznamů',
    recordsNotOpened: (detail) => `Záznamy se nepodařilo otevřít: ${detail}`,
    backToRoute: 'Zpět na trasu',
    buildingGone: 'Tato budova už v záznamech není.',
    unitGone: 'Toto zařízení už v záznamech není.',
    findingGone: 'Tato závada už v záznamech není.',
    buildingWord: 'Budova',
    unitWord: 'Zařízení',
    logVisit: 'Zapsat návštěvu',
    chooseDate: 'Vyberte datum',
    notSet: 'nenastaveno',
    opensDatePicker: 'Otevře výběr data',
    fieldValue: (label, value) => `${label}: ${value}`,
    version: (v) => `Verze ${v}`,
  },

  titles: {
    route: 'Trasa',
    building: 'Budova',
    unit: 'Zařízení',
    task: 'Úkol',
    addTasks: 'Přidat úkoly',
    visit: 'Nová návštěva',
    finding: 'Závada',
    templates: 'Šablony úkolů',
    template: 'Šablona',
    settings: 'Nastavení',
  },

  route: {
    title: 'Trasa na tento měsíc',
    note: 'Zařízení s úkoly po termínu nebo na tento měsíc a otevřené závady, podle zadaných dat.',
    reference: (date) => `HOISTLOG · ${date}`,
    overdue: 'po termínu',
    dueThisMonth: 'tento měsíc',
    openFindings: 'otevřené závady',
    buildingsSection: 'Budovy, nejnaléhavější první',
    emptyTitle: 'Přidejte první budovu',
    emptyHint: 'Potom její zařízení a opakované úkoly.',
    addFirstBuilding: 'Přidat první budovu',
    addBuilding: 'Přidat budovu',
    opensBuilding: 'Otevře budovu',
  },

  building: {
    accessLine: (notes) => `Přístup: ${notes}`,
    addUnit: 'Přidat zařízení',
    sectionUnits: 'Zařízení',
    emptyUnitsTitle: 'Přidejte první zařízení',
    emptyUnitsHint: 'Každý výtah nebo eskalátor, potom jeho úkoly.',
    sectionFindings: 'Závady',
    noFindings: 'U této budovy nejsou zapsány žádné závady.',
    sectionRecentVisits: 'Poslední návštěvy',
    noVisits: 'Zatím žádné zapsané návštěvy.',
    fieldName: 'Název budovy',
    namePlaceholder: 'Název nebo kód objektu',
    fieldAddress: 'Adresa',
    addressPlaceholder: 'Nepovinné',
    fieldAccessNotes: 'Poznámky k přístupu',
    accessNotesPlaceholder: 'Koho se ptát, kde parkovat, který vchod',
    accessNotesHelp: 'Prostý text. Neukládejte sem kódy ke dveřím ani schránkám na klíče.',
    saveBuilding: 'Uložit budovu',
    saveFailed: 'Budovu se nepodařilo uložit.',
    deleteThis: 'Smazat tuto budovu',
    deleteAction: 'Smazat budovu',
    deleteFailed: 'Budovu se nepodařilo smazat.',
    deleteTitle: (name) => `Smazat ${name}?`,
    deleteBody: (unitTotal, visits, findings) => (
      `Tím také odstraníte ${units(unitTotal)} v této budově, jejich úkoly, ${visitsAcc(visits)} a ${findingsAcc(findings)}. Nelze to vrátit zpět.`
    ),
  },

  unit: {
    sectionTasks: 'Úkoly',
    emptyTasksTitle: 'Přidejte úkoly ze šablon',
    emptyTasksHint: 'Opakované úkoly z vašeho seznamu. Intervaly nastavujete vy.',
    addFromTemplates: 'Přidat ze šablon',
    addCustomTask: 'Přidat vlastní úkol',
    sectionFindings: 'Závady',
    noFindings: 'U tohoto zařízení nejsou zapsány žádné závady.',
    sectionVisitHistory: 'Historie návštěv',
    noVisits: 'U tohoto zařízení zatím nejsou návštěvy.',
    registry: (value) => `Ev. č. ${value}`,
    capacity: (value) => `Nosnost ${value}`,
    floors: (value) => `Patra ${value}`,
    intervalLastDone: (interval, date) => `${interval} · naposledy ${date}`,
    taskRow: (name, interval, lastDone, due, status) => (
      `${name}. ${interval}. ${lastDone ? `Naposledy provedeno ${lastDone}. ` : ''}${due}. ${status}.`
    ),
    editTaskHint: 'Upravit tento úkol',
    fieldDesignation: 'Označení zařízení',
    designationPlaceholder: 'Výtah 1, Nákladní A, Eskalátor N',
    fieldType: 'Typ',
    fieldRegistry: 'Úřední nebo evidenční číslo',
    registryPlaceholder: 'Jak je na zařízení, nepovinné',
    fieldCapacity: 'Nosnost',
    capacityPlaceholder: 'Například 1000 kg, nepovinné',
    fieldFloors: 'Obsluhovaná patra',
    floorsPlaceholder: 'Například přízemí až 6, nepovinné',
    saveUnit: 'Uložit zařízení',
    saveFailed: 'Zařízení se nepodařilo uložit.',
    deleteThis: 'Smazat toto zařízení',
    deleteAction: 'Smazat zařízení',
    deleteFailed: 'Zařízení se nepodařilo smazat.',
    deleteTitle: (name) => `Smazat ${name}?`,
    deleteBody: (taskTotal, visits, findings) => (
      `Tím také odstraníte ${tasks(taskTotal)}, ${visitsAcc(visits)} a ${findingsAcc(findings)} tohoto zařízení. Nelze to vrátit zpět.`
    ),
    opensUnit: 'Otevře toto zařízení',
    noTasksShort: 'BEZ ÚKOLŮ',
    noTasksYet: 'Zatím žádné úkoly',
    unitsInBuilding: 'Zařízení v této budově',
  },

  visit: {
    save: 'Uložit návštěvu',
    saveFailed: 'Návštěvu se nepodařilo uložit.',
    chooseBuildingAndUnit: 'Vyberte budovu a zařízení.',
    chooseVisitDate: 'Vyberte datum návštěvy.',
    future: 'Zapisujte návštěvy až po jejich uskutečnění. Datum nesmí být v budoucnosti.',
    nothingRecorded: 'Označte alespoň jeden úkol, přidejte závadu či poznámku nebo zapněte výjezd na poruchu.',
    sectionBuilding: 'Budova',
    addUnitFirst: 'Nejprve přidejte do budovy zařízení.',
    sectionUnit: 'Zařízení',
    fieldVisitDate: 'Datum návštěvy',
    sectionTasksCompleted: 'Splněné úkoly',
    pickDueTasks: 'Vybrat úkoly v termínu',
    pickDueHint: (count) => `Označí jako hotové úkoly po termínu nebo v termínu: ${count}`,
    noTasks: 'Toto zařízení zatím nemá úkoly. Můžete zapsat výjezd, poznámku nebo závady.',
    taskDetail: (status, due) => `${status} · ${due}`,
    callback: 'Výjezd na poruchu (neplánovaný)',
    fieldWorkNotes: 'Poznámky k práci',
    workNotesPlaceholder: 'Co jste dělali, díly, s kým jste mluvili',
    callbackWord: 'VÝJEZD',
    noTasksDone: 'Žádné splněné úkoly',
    visitSpoken: (date, unit, callback, done, notes) => (
      `${date}. ${unit}.${callback ? ' Výjezd na poruchu.' : ''} ${done ? `Splněno: ${done}.` : 'Žádné splněné úkoly.'} ${notes}`
    ),
    deleteTitle: 'Smazat tuto návštěvu?',
    deleteBody: (date) => `Návštěva ze dne ${date} bude odstraněna z deníku. Data úkolů se nezmění. Nelze to vrátit zpět.`,
    deleteAction: 'Smazat návštěvu',
    deleteOn: (date) => `Smazat návštěvu ze dne ${date}`,
  },

  finding: {
    chooseCloseDate: 'Vyberte datum uzavření.',
    closeDateFuture: 'Datum uzavření nesmí být v budoucnosti.',
    saveFailed: 'Závadu se nepodařilo uložit.',
    deleteTitle: 'Smazat tuto závadu?',
    deleteBody: 'Odstraní se i z historie. Nelze to vrátit zpět.',
    deleteAction: 'Smazat závadu',
    deleteFailed: 'Závadu se nepodařilo smazat.',
    deleteThis: 'Smazat tuto závadu',
    place: (building, unit) => `${building} · ${unit}`,
    openLine: (building, unit, openedOn) => `${building} · ${unit} · OTEVŘENA od ${openedOn}`,
    closedBanner: (closedOn) => `UZAVŘENA ${closedOn}. Uzavřené závady zůstávají v historii.`,
    closedMeta: (priority, openedOn, redTagged) => (
      `Priorita: ${priority} · otevřena ${openedOn}${redTagged ? ' · červený štítek / mimo provoz (dle záznamu)' : ''}`
    ),
    sectionFinding: 'Závada',
    sectionResolution: 'Způsob odstranění',
    sectionClose: 'Uzavřít tuto závadu',
    fieldFinding: 'Závada',
    fieldPriority: 'Priorita',
    redTaggedToggle: 'Červený štítek / mimo provoz',
    redTaggedHelp: 'Zapíše se tak, jak to popíšete. HoistLog neposuzuje, zda je zařízení bezpečné.',
    fieldClosedOn: 'Datum uzavření',
    fieldResolution: 'Způsob odstranění',
    resolutionPlaceholder: 'Co se udělalo pro odstranění',
    closeFinding: 'Uzavřít závadu',
    closeFindingHint: 'Zůstane v historii s datem a způsobem odstranění',
    redTaggedWords: 'ČERVENÝ ŠTÍTEK / MIMO PROVOZ (DLE ZÁZNAMU)',
    openWord: 'OTEVŘENA',
    closedWord: 'UZAVŘENA',
    opensFinding: 'Otevře tuto závadu',
    openedLine: (openedOn, closedOn) => `Otevřena ${openedOn}${closedOn ? ` · uzavřena ${closedOn}` : ''}`,
    findingSpoken: (unit, description, meta, openedOn) => `${unit}. ${description}. ${meta.toLowerCase()}. Otevřena ${openedOn}.`,
    draftSpoken: (priority, redTagged, description) => (
      `Závada, priorita: ${priority}${redTagged ? ', červený štítek nebo mimo provoz dle záznamu' : ''}. ${description}`
    ),
    newFindings: 'Nové závady',
    draftPlaceholder: 'Co jste zjistili',
    addThisFinding: 'Přidat tuto závadu',
    removeAction: 'Odebrat',
    removeFinding: (description) => `Odebrat závadu: ${description}`,
    draftNotValid: 'Tato závada není platná.',
  },

  settings: {
    sectionTemplates: 'Šablony úkolů',
    templatesNote: 'Váš seznam názvů úkolů a intervalů, použitý při přidávání úkolů k zařízení.',
    editTemplates: 'Upravit šablony úkolů',
    sectionReminder: 'Připomínka',
    monthlySummary: 'Měsíční přehled 1. dne',
    summaryHelp: 'Místní oznámení. O povolení požádáme, až když ho zapnete.',
    summaryOn: 'Přehled dostanete 1. den v měsíci v 9:00, spočítaný ze záznamů při posledním otevření aplikace.',
    summaryOff: 'Měsíční přehled je vypnutý.',
    notificationsOff: 'Oznámení pro HoistLog jsou vypnutá v nastavení systému. Aplikace bez nich funguje stejně.',
    sectionRecords: 'Vaše záznamy',
    recordsNote: 'Záznamy zůstávají v tomto zařízení. Nikam se nenahrávají, dokud sami nezvolíte, kam soubor poslat.',
    exportVisits: 'Exportovat návštěvy (CSV)',
    exportVisitsHint: 'Uloží deník návštěv jako soubor CSV',
    exportedVisits: (n) => `Exportováno: ${plural(n, 'návštěva', 'návštěvy', 'návštěv')}.`,
    exportTasks: 'Exportovat úkoly (CSV)',
    exportTasksHint: 'Uloží stav úkolů jako soubor CSV',
    exportedTasks: (n) => `Exportováno: ${tasks(n)}.`,
    exportFindings: 'Exportovat závady (CSV)',
    exportedFindings: (n) => `Exportováno: ${plural(n, 'závada', 'závady', 'závad')}.`,
    saveBackup: 'Uložit zálohu',
    restoreBackup: 'Obnovit ze zálohy',
    deleteAllRecords: 'Smazat všechny záznamy',
    backupSummary: (c) => (
      `Tato záloha obsahuje ${buildings(c.buildings)}, ${units(c.units)}, ${tasks(c.tasks)}, ${visitsAcc(c.visits)} a ${findingsAcc(c.findings)}. Vše, co je nyní v HoistLog, bude nahrazeno. Nelze to vrátit zpět.`
    ),
    replaceTitle: 'Nahradit všechny záznamy?',
    replace: 'Nahradit',
    restoreCancelled: 'Obnovení zrušeno. Nic se nezměnilo.',
    backupRestored: 'Záloha obnovena.',
    deleteAllTitle: 'Smazat všechny záznamy?',
    deleteAllBody: 'Všechny budovy, zařízení, úkoly, návštěvy a závady v tomto zařízení budou odstraněny a šablony úkolů se vrátí na výchozí seznam. Soubory exportované nebo zálohované jinam zůstanou.',
    continue: 'Pokračovat',
    deleteEverythingTitle: 'Opravdu vše smazat?',
    deleteEverythingBody: 'Nelze to vrátit zpět. Pokud budete záznamy ještě potřebovat, nejprve uložte zálohu.',
    deleteEverything: 'Smazat vše',
    allDeleted: 'Všechny záznamy byly z tohoto zařízení smazány.',
    sectionAbout: 'O aplikaci',
    aboutBody: 'HoistLog je osobní záznam tras, úkolů, návštěv a závad, které zadáváte. Intervaly, názvy úkolů a priority jsou vaše; aplikace jen počítá data. Není to nástroj pro inspekce, shodu s předpisy ani bezpečnost a nenahrazuje váš program řízení údržby, předpisy vaší jurisdikce ani postupy zaměstnavatele.',
    accessNotesNote: 'Poznámky k přístupu jsou prostý text. Neukládejte do nich kódy ke dveřím ani schránkám na klíče.',
    privacy: 'Soukromí',
    support: 'Podpora',
  },

  templates: {
    banner: 'Výchozí názvy a intervaly jsou jen upravitelný začátek. Každý interval ověřte podle předpisů své jurisdikce a svého programu řízení údržby.',
    intro: 'Šablony jsou názvy úkolů, ze kterých vybíráte při přidávání úkolů k zařízení. Změna šablony nemění úkoly už přiřazené.',
    none: 'Zatím žádné šablony.',
    rowSpoken: (name, interval) => `${name}. ${interval}.`,
    editHint: 'Upravit tuto šablonu',
    addTemplate: 'Přidat šablonu',
    addStarters: 'Přidat výchozí',
    addStartersHint: 'Vrátí smazané z šesti výchozích názvů',
    saveTemplate: 'Uložit šablonu',
    saveFailed: 'Šablonu se nepodařilo uložit.',
    deleteTitle: (name) => `Smazat „${name}“?`,
    deleteBody: 'Úkoly už přiřazené k zařízením se nezmění. Nelze to vrátit zpět.',
    deleteAction: 'Smazat šablonu',
    deleteFailed: 'Šablonu se nepodařilo smazat.',
    deleteThis: 'Smazat tuto šablonu',
    intervalHelp: 'Váš vlastní interval. Ověřte ho podle předpisů své jurisdikce a svého programu řízení údržby.',
  },

  tasks: {
    fieldName: 'Název úkolu',
    nameExample: 'Například Roční zkouška',
    taskNameExample: 'Například Měsíční údržbová prohlídka',
    fieldInterval: 'Interval v měsících',
    intervalPlaceholder: '1, 3, 12, 60',
    intervalPrompt: 'Zadejte interval v měsících, například 1, 12 nebo 60.',
    taskIntervalHelp: 'Nastavte podle svého programu údržby a předpisů jurisdikce. Další termín je poslední provedení plus tolik měsíců.',
    fieldLastDone: 'Naposledy provedeno',
    lastDoneHelp: 'Pokud nevíte, nechte prázdné. Úkol bez data má stav BEZ DATA, dokud ho nesplní návštěva.',
    lastDoneFuture: 'Datum posledního provedení nesmí být v budoucnosti.',
    saveTask: 'Uložit úkol',
    saveFailed: 'Úkol se nepodařilo uložit.',
    deleteThis: 'Smazat tento úkol',
    deleteTitle: (name) => `Smazat „${name}“?`,
    deleteBody: 'Úkol se odebere z tohoto zařízení. Minulé návštěvy si ponechají jeho název. Nelze to vrátit zpět.',
    deleteAction: 'Smazat úkol',
    deleteFailed: 'Úkol se nepodařilo smazat.',
    addTasksLabel: (n) => (n ? `Přidat ${tasks(n)}` : 'Přidat úkoly'),
    chooseOneTask: 'Vyberte alespoň jeden úkol.',
    pickerSaveFailed: 'Úkoly se nepodařilo uložit.',
    pickerIntro: (designation) => `${designation}. Intervaly pocházejí z vašich šablon a u každého úkolu je lze později upravit.`,
    templatesEmpty: 'Seznam šablon je prázdný. Přidejte šablony v Nastavení nebo k zařízení vlastní úkol.',
    onUnitWord: 'PŘIDÁNO',
    alreadyOnUnit: 'Už je na tomto zařízení',
    fieldLastDoneAll: 'Naposledy provedeno (nepovinné, pro všechny)',
    lastDoneAllHelp: 'Pokud nevíte, nechte prázdné. Úkoly bez data mají stav BEZ DATA, dokud je nesplní návštěva.',
  },

  panels: {
    buildingSpoken: (name, unitText, counts) => `${name}. ${unitText}. ${counts}.`,
  },

  controls: {
    dateButtonHint: 'Otevře výběr data',
  },

  notifications: {
    channelName: 'Měsíční přehled trasy',
  },

  sharing: {
    exportVisits: 'Exportovat deník návštěv',
    exportTasks: 'Exportovat stav úkolů',
    exportFindings: 'Exportovat závady',
    saveBackup: 'Uložit zálohu HoistLog',
  },
};

export default cs;
