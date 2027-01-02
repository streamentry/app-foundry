import type { Strings } from '../types.ts';

const word = (n: number, one: string, few: string, many: string): string => (n === 1 ? one : n >= 2 && n <= 4 ? few : many);
const plural = (n: number, one: string, few: string, many: string): string => `${n} ${word(n, one, few, many)}`;

const buildings = (n: number): string => plural(n, 'budovu', 'budovy', 'budov');
const units = (n: number): string => plural(n, 'zariadenie', 'zariadenia', 'zariadení');
const tasks = (n: number): string => plural(n, 'úlohu', 'úlohy', 'úloh');
/** Accusative, as the object of a verb. */
const visitsAcc = (n: number): string => plural(n, 'návštevu', 'návštevy', 'návštev');
const findingsAcc = (n: number): string => plural(n, 'nedostatok', 'nedostatky', 'nedostatkov');
const openFindings = (n: number): string => plural(n, 'otvorený nedostatok', 'otvorené nedostatky', 'otvorených nedostatkov');

const MONTHS = [
  'január', 'február', 'marec', 'apríl', 'máj', 'jún', 'júl', 'august', 'september', 'október', 'november', 'december',
] as const;

const sk: Strings = {
  status: { overdue: 'PO TERMÍNE', dueMonth: 'TERMÍN TENTO MESIAC', ok: 'OK', noDate: 'BEZ DÁTUMU' },
  statusShort: { overdue: 'PO TERMÍNE', dueMonth: 'TERMÍN', ok: 'OK', noDate: 'BEZ DÁTUMU' },
  statusSpoken: { overdue: 'Po termíne', dueMonth: 'Termín tento mesiac', ok: 'V poriadku', noDate: 'Bez dátumu' },
  unitTypes: { traction: 'Trakčný', hydraulic: 'Hydraulický', mrl: 'MRL', freight: 'Nákladný', lula: 'LULA', escalator: 'Eskalátor', other: 'Iné' },
  unitTypeCodes: { traction: 'TRC', hydraulic: 'HYD', mrl: 'MRL', freight: 'FRT', lula: 'LULA', escalator: 'ESC', other: 'OTH' },
  priorities: { low: 'Nízka', med: 'Stredná', high: 'Vysoká' },
  fieldNames: {
    'Building name': 'Názov budovy', Address: 'Adresa', 'Access notes': 'Poznámky k prístupu', 'Unit designation': 'Označenie zariadenia',
    'Registry number': 'Evidenčné číslo', Capacity: 'Nosnosť', 'Floors served': 'Obsluhované poschodia', 'Task name': 'Názov úlohy',
    'Work notes': 'Poznámky k práci', Finding: 'Nedostatok', Resolution: 'Spôsob odstránenia', Backup: 'Záloha', Template: 'Šablóna',
    Building: 'Budova', Unit: 'Zariadenie', Task: 'Úloha', Visit: 'Návšteva', 'Completed task': 'Splnená úloha',
  },
  collectionNames: { templates: 'šablóny', buildings: 'budovy', units: 'zariadenia', tasks: 'úlohy', visits: 'návštevy', findings: 'nedostatky' },
  errorMessages: {
    missingId: 'Chýba identifikátor',
    unknownUnitType: 'Neznámy typ zariadenia',
    unknownPriority: 'Neznáma priorita',
    tooManyTasks: 'Príliš veľa úloh v jednej návšteve',
    taskListedTwice: 'Úloha je v jednej návšteve uvedená dvakrát',
    intervalFormat: 'Zadajte interval v celých mesiacoch, napríklad 1, 12 alebo 60',
    intervalRange: (min, max) => `Interval musí byť celý počet mesiacov od ${min} do ${max}`,
    resolutionNeeded: 'Pred uzavretím opíšte, ako bol nedostatok odstránený',
    closeBeforeOpen: 'Nedostatok nemožno uzavrieť pred dátumom jeho otvorenia',
    resolutionNotClosed: 'Spôsob odstránenia môže mať iba uzavretý nedostatok',
    findingAlreadyClosed: 'Tento nedostatok je už uzavretý',
    dateFormat: 'Dátum musí vyzerať takto: 2026-12-04',
    dateNotExist: 'Takýto dátum neexistuje',
    notABackup: 'Tento súbor nie je záloha HoistLog',
    backupNewer: 'Túto zálohu vytvorila novšia verzia HoistLog',
    backupVersion: 'Táto verzia zálohy nie je podporovaná',
    backupTooLarge: 'Záloha je príliš veľká',
    backupIncomplete: 'Záloha je neúplná',
    backupUnitNoBuilding: 'Záloha obsahuje zariadenia chýbajúcej budovy',
    backupTaskNoUnit: 'Záloha obsahuje úlohy chýbajúceho zariadenia',
    backupVisitNoUnit: 'Záloha obsahuje návštevy chýbajúceho zariadenia',
    backupVisitWrongBuilding: 'Záloha obsahuje návštevy priradené k nesprávnej budove',
    backupVisitOtherTask: 'Záloha obsahuje návštevu s úlohou z iného zariadenia',
    backupFindingNoUnit: 'Záloha obsahuje nedostatky chýbajúceho zariadenia',
    backupFindingWrongBuilding: 'Záloha obsahuje nedostatky priradené k nesprávnej budove',
    backupFindingWrongVisit: 'Záloha obsahuje nedostatok priradený k nesprávnej návšteve',
    backupDuplicate: (collection) => `Záloha obsahuje duplicitné položky: ${collection}`,
    backupFieldMissing: (key) => `V zálohe chýba pole ${key}`,
    backupFieldNotText: (key) => `Pole ${key} v zálohe nie je text`,
    backupFieldNotNumber: (key) => `Pole ${key} v zálohe nie je číslo`,
    backupFieldNotBoolean: (key) => `Pole ${key} v zálohe nie je true ani false`,
    fieldRequired: (field) => `Povinné pole: ${field}`,
    fieldTooLong: (field, max) => `${field}: maximálny počet znakov je ${max}`,
    recordNotValid: (field) => `${field}: neplatný údaj`,
    fileSharingUnavailable: 'Zdieľanie súborov nie je na tomto zariadení dostupné.',
    fileTooLarge: 'Tento súbor je na zálohu HoistLog príliš veľký.',
    recordsCouldNotOpen: 'Záznamy sa nepodarilo otvoriť.',
  },

  monthName: (key) => MONTHS[Number(key.slice(5, 7)) - 1] ?? '',
  describeDue: (state) => {
    if (state.nextDue === null || state.daysToDue === null) return 'Dátum posledného vykonania nie je zadaný';
    const d = state.daysToDue;
    if (d < -1) return `Po termíne o ${plural(-d, 'deň', 'dni', 'dní')} (termín ${state.nextDue})`;
    if (d === -1) return `Po termíne o 1 deň (termín ${state.nextDue})`;
    if (d === 0) return `Termín dnes (${state.nextDue})`;
    if (d === 1) return `Termín zajtra (${state.nextDue})`;
    return `Termín ${state.nextDue}, o ${plural(d, 'deň', 'dni', 'dní')}`;
  },
  describeCounts: (c, unitCount) => {
    const parts: string[] = [];
    if (c.overdue > 0) parts.push(`po termíne: ${c.overdue}`);
    if (c.dueMonth > 0) parts.push(`tento mesiac: ${c.dueMonth}`);
    if (c.openFindings > 0) parts.push(openFindings(c.openFindings));
    if (c.noDate > 0) parts.push(`bez dátumu: ${c.noDate}`);
    if (parts.length > 0) return parts.join(' · ');
    if (unitCount === 0) return 'Zatiaľ žiadne zariadenia';
    return c.ok > 0 ? 'Tento mesiac nič' : 'Zatiaľ žiadne úlohy';
  },
  intervalText: (months) => {
    if (months === 1) return 'Každý mesiac';
    if (months === 12) return 'Každý rok';
    if (months % 12 === 0) {
      const years = months / 12;
      return years <= 4 ? `Každé ${years} roky` : `Každých ${years} rokov`;
    }
    return months <= 4 ? `Každé ${months} mesiace` : `Každých ${months} mesiacov`;
  },
  unitCount: (n) => units(n),
  summaryTitle: (month) => `HoistLog: trasa – ${month}`,
  summaryBody: (due, open, month) => (
    `${plural(due, 'úloha', 'úlohy', 'úloh')} po termíne alebo s termínom do konca mesiaca (${month}) · ${openFindings(open)}. Spočítané zo záznamov pri poslednom otvorení aplikácie.`
  ),
  unitSpoken: (designation, type, taskLines) => `${designation}, ${type}. ${taskLines.length === 0 ? 'Zatiaľ žiadne úlohy' : taskLines.join('. ')}.`,
  taskSpoken: (name, status) => `${name}, ${status}`,

  common: {
    cancel: 'Zrušiť',
    close: 'Zavrieť',
    clear: 'Vymazať',
    clearField: (label) => `Vymazať: ${label}`,
    dismissMessage: 'Zavrieť správu',
    delete: 'Odstrániť',
    editNamed: (name) => `Upraviť: ${name}`,
    saveChanges: 'Uložiť zmeny',
    done: 'HOTOVO',
    notDone: 'NEHOTOVO',
    selected: 'VYBRANÉ',
    somethingWrong: 'Niečo sa pokazilo.',
    loadingRecords: 'Načítavanie záznamov',
    recordsNotOpened: (detail) => `Záznamy sa nepodarilo otvoriť: ${detail}`,
    backToRoute: 'Späť na trasu',
    buildingGone: 'Táto budova už v záznamoch nie je.',
    unitGone: 'Toto zariadenie už v záznamoch nie je.',
    findingGone: 'Tento nedostatok už v záznamoch nie je.',
    buildingWord: 'Budova',
    unitWord: 'Zariadenie',
    logVisit: 'Zapísať návštevu',
    chooseDate: 'Vyberte dátum',
    notSet: 'nenastavené',
    opensDatePicker: 'Otvorí výber dátumu',
    fieldValue: (label, value) => `${label}: ${value}`,
    version: (v) => `Verzia ${v}`,
  },

  titles: {
    route: 'Trasa',
    building: 'Budova',
    unit: 'Zariadenie',
    task: 'Úloha',
    addTasks: 'Pridať úlohy',
    visit: 'Nová návšteva',
    finding: 'Nedostatok',
    templates: 'Šablóny úloh',
    template: 'Šablóna',
    settings: 'Nastavenia',
  },

  route: {
    title: 'Trasa na tento mesiac',
    note: 'Zariadenia s úlohami po termíne alebo na tento mesiac a otvorené nedostatky, podľa zadaných dátumov.',
    reference: (date) => `HOISTLOG · ${date}`,
    overdue: 'po termíne',
    dueThisMonth: 'tento mesiac',
    openFindings: 'otvorené nedostatky',
    buildingsSection: 'Budovy, najnaliehavejšie prvé',
    emptyTitle: 'Pridajte prvú budovu',
    emptyHint: 'Potom jej zariadenia a opakované úlohy.',
    addFirstBuilding: 'Pridať prvú budovu',
    addBuilding: 'Pridať budovu',
    opensBuilding: 'Otvorí budovu',
  },

  building: {
    accessLine: (notes) => `Prístup: ${notes}`,
    addUnit: 'Pridať zariadenie',
    sectionUnits: 'Zariadenia',
    emptyUnitsTitle: 'Pridajte prvé zariadenie',
    emptyUnitsHint: 'Každý výťah alebo eskalátor, potom jeho úlohy.',
    sectionFindings: 'Nedostatky',
    noFindings: 'Pre túto budovu nie sú zapísané žiadne nedostatky.',
    sectionRecentVisits: 'Posledné návštevy',
    noVisits: 'Zatiaľ žiadne zapísané návštevy.',
    fieldName: 'Názov budovy',
    namePlaceholder: 'Názov alebo kód objektu',
    fieldAddress: 'Adresa',
    addressPlaceholder: 'Nepovinné',
    fieldAccessNotes: 'Poznámky k prístupu',
    accessNotesPlaceholder: 'Koho sa pýtať, kde parkovať, ktorý vchod',
    accessNotesHelp: 'Obyčajný text. Neukladajte sem kódy k dverám ani schránkam na kľúče.',
    saveBuilding: 'Uložiť budovu',
    saveFailed: 'Budovu sa nepodarilo uložiť.',
    deleteThis: 'Odstrániť túto budovu',
    deleteAction: 'Odstrániť budovu',
    deleteFailed: 'Budovu sa nepodarilo odstrániť.',
    deleteTitle: (name) => `Odstrániť ${name}?`,
    deleteBody: (unitTotal, visits, findings) => (
      `Spolu s budovou odstránite aj ${units(unitTotal)}, ich úlohy, ${visitsAcc(visits)} a ${findingsAcc(findings)}. Nedá sa to vrátiť späť.`
    ),
  },

  unit: {
    sectionTasks: 'Úlohy',
    emptyTasksTitle: 'Pridajte úlohy zo šablón',
    emptyTasksHint: 'Opakované úlohy z vášho zoznamu. Intervaly nastavujete vy.',
    addFromTemplates: 'Pridať zo šablón',
    addCustomTask: 'Pridať vlastnú úlohu',
    sectionFindings: 'Nedostatky',
    noFindings: 'Pre toto zariadenie nie sú zapísané žiadne nedostatky.',
    sectionVisitHistory: 'História návštev',
    noVisits: 'Pre toto zariadenie zatiaľ nie sú návštevy.',
    registry: (value) => `Ev. č. ${value}`,
    capacity: (value) => `Nosnosť ${value}`,
    floors: (value) => `Poschodia ${value}`,
    intervalLastDone: (interval, date) => `${interval} · naposledy ${date}`,
    taskRow: (name, interval, lastDone, due, status) => (
      `${name}. ${interval}. ${lastDone ? `Naposledy vykonané ${lastDone}. ` : ''}${due}. ${status}.`
    ),
    editTaskHint: 'Upraviť túto úlohu',
    fieldDesignation: 'Označenie zariadenia',
    designationPlaceholder: 'Výťah 1, Nákladný A, Eskalátor N',
    fieldType: 'Typ',
    fieldRegistry: 'Úradné alebo evidenčné číslo',
    registryPlaceholder: 'Ako je na zariadení, nepovinné',
    fieldCapacity: 'Nosnosť',
    capacityPlaceholder: 'Napríklad 1000 kg, nepovinné',
    fieldFloors: 'Obsluhované poschodia',
    floorsPlaceholder: 'Napríklad prízemie až 6, nepovinné',
    saveUnit: 'Uložiť zariadenie',
    saveFailed: 'Zariadenie sa nepodarilo uložiť.',
    deleteThis: 'Odstrániť toto zariadenie',
    deleteAction: 'Odstrániť zariadenie',
    deleteFailed: 'Zariadenie sa nepodarilo odstrániť.',
    deleteTitle: (name) => `Odstrániť ${name}?`,
    deleteBody: (taskTotal, visits, findings) => (
      `Spolu so zariadením odstránite aj ${tasks(taskTotal)}, ${visitsAcc(visits)} a ${findingsAcc(findings)} tohto zariadenia. Nedá sa to vrátiť späť.`
    ),
    opensUnit: 'Otvorí toto zariadenie',
    noTasksShort: 'BEZ ÚLOH',
    noTasksYet: 'Zatiaľ žiadne úlohy',
    unitsInBuilding: 'Zariadenia v tejto budove',
  },

  visit: {
    save: 'Uložiť návštevu',
    saveFailed: 'Návštevu sa nepodarilo uložiť.',
    chooseBuildingAndUnit: 'Vyberte budovu a zariadenie.',
    chooseVisitDate: 'Vyberte dátum návštevy.',
    future: 'Zapisujte návštevy až po ich uskutočnení. Dátum nemôže byť v budúcnosti.',
    nothingRecorded: 'Označte aspoň jednu úlohu, pridajte nedostatok či poznámku alebo zapnite výjazd na poruchu.',
    sectionBuilding: 'Budova',
    addUnitFirst: 'Najprv pridajte do budovy zariadenie.',
    sectionUnit: 'Zariadenie',
    fieldVisitDate: 'Dátum návštevy',
    sectionTasksCompleted: 'Splnené úlohy',
    pickDueTasks: 'Vybrať úlohy v termíne',
    pickDueHint: (count) => `Označí ako hotové úlohy po termíne alebo v termíne: ${count}`,
    noTasks: 'Toto zariadenie zatiaľ nemá úlohy. Môžete zapísať výjazd, poznámku alebo nedostatky.',
    taskDetail: (status, due) => `${status} · ${due}`,
    callback: 'Výjazd na poruchu (neplánovaný)',
    fieldWorkNotes: 'Poznámky k práci',
    workNotesPlaceholder: 'Čo ste robili, diely, s kým ste hovorili',
    callbackWord: 'VÝJAZD',
    noTasksDone: 'Žiadne splnené úlohy',
    visitSpoken: (date, unit, callback, done, notes) => (
      `${date}. ${unit}.${callback ? ' Výjazd na poruchu.' : ''} ${done ? `Splnené: ${done}.` : 'Žiadne splnené úlohy.'} ${notes}`
    ),
    deleteTitle: 'Odstrániť túto návštevu?',
    deleteBody: (date) => `Návšteva zo dňa ${date} sa odstráni z denníka. Dátumy úloh sa nezmenia. Nedá sa to vrátiť späť.`,
    deleteAction: 'Odstrániť návštevu',
    deleteOn: (date) => `Odstrániť návštevu zo dňa ${date}`,
  },

  finding: {
    chooseCloseDate: 'Vyberte dátum uzavretia.',
    closeDateFuture: 'Dátum uzavretia nemôže byť v budúcnosti.',
    saveFailed: 'Nedostatok sa nepodarilo uložiť.',
    deleteTitle: 'Odstrániť tento nedostatok?',
    deleteBody: 'Odstráni sa aj z histórie. Nedá sa to vrátiť späť.',
    deleteAction: 'Odstrániť nedostatok',
    deleteFailed: 'Nedostatok sa nepodarilo odstrániť.',
    deleteThis: 'Odstrániť tento nedostatok',
    place: (building, unit) => `${building} · ${unit}`,
    openLine: (building, unit, openedOn) => `${building} · ${unit} · OTVORENÝ od ${openedOn}`,
    closedBanner: (closedOn) => `UZAVRETÝ ${closedOn}. Uzavreté nedostatky ostávajú v histórii.`,
    closedMeta: (priority, openedOn, redTagged) => (
      `Priorita: ${priority} · otvorený ${openedOn}${redTagged ? ' · červený štítok / mimo prevádzky (podľa záznamu)' : ''}`
    ),
    sectionFinding: 'Nedostatok',
    sectionResolution: 'Spôsob odstránenia',
    sectionClose: 'Uzavrieť tento nedostatok',
    fieldFinding: 'Nedostatok',
    fieldPriority: 'Priorita',
    redTaggedToggle: 'Červený štítok / mimo prevádzky',
    redTaggedHelp: 'Zapíše sa tak, ako to opíšete. HoistLog neposudzuje, či je zariadenie bezpečné.',
    fieldClosedOn: 'Dátum uzavretia',
    fieldResolution: 'Spôsob odstránenia',
    resolutionPlaceholder: 'Čo sa urobilo na odstránenie',
    closeFinding: 'Uzavrieť nedostatok',
    closeFindingHint: 'Ostane v histórii s dátumom a spôsobom odstránenia',
    redTaggedWords: 'ČERVENÝ ŠTÍTOK / MIMO PREVÁDZKY (PODĽA ZÁZNAMU)',
    openWord: 'OTVORENÝ',
    closedWord: 'UZAVRETÝ',
    opensFinding: 'Otvorí tento nedostatok',
    openedLine: (openedOn, closedOn) => `Otvorený ${openedOn}${closedOn ? ` · uzavretý ${closedOn}` : ''}`,
    findingSpoken: (unit, description, meta, openedOn) => `${unit}. ${description}. ${meta.toLowerCase()}. Otvorený ${openedOn}.`,
    draftSpoken: (priority, redTagged, description) => (
      `Nedostatok, priorita: ${priority}${redTagged ? ', červený štítok alebo mimo prevádzky podľa záznamu' : ''}. ${description}`
    ),
    newFindings: 'Nové nedostatky',
    draftPlaceholder: 'Čo ste zistili',
    addThisFinding: 'Pridať tento nedostatok',
    removeAction: 'Odobrať',
    removeFinding: (description) => `Odobrať nedostatok: ${description}`,
    draftNotValid: 'Tento nedostatok nie je platný.',
  },

  settings: {
    sectionTemplates: 'Šablóny úloh',
    templatesNote: 'Váš zoznam názvov úloh a intervalov, použitý pri pridávaní úloh k zariadeniu.',
    editTemplates: 'Upraviť šablóny úloh',
    sectionReminder: 'Pripomienka',
    monthlySummary: 'Mesačný prehľad 1. deň',
    summaryHelp: 'Miestne upozornenie. O povolenie požiadame, až keď ho zapnete.',
    summaryOn: 'Prehľad dostanete 1. deň v mesiaci o 9:00, spočítaný zo záznamov pri poslednom otvorení aplikácie.',
    summaryOff: 'Mesačný prehľad je vypnutý.',
    notificationsOff: 'Upozornenia pre HoistLog sú vypnuté v nastaveniach systému. Aplikácia bez nich funguje rovnako.',
    sectionRecords: 'Vaše záznamy',
    recordsNote: 'Záznamy ostávajú v tomto zariadení. Nikam sa nenahrávajú, kým sami nezvolíte, kam súbor poslať.',
    exportVisits: 'Exportovať návštevy (CSV)',
    exportVisitsHint: 'Uloží denník návštev ako súbor CSV',
    exportedVisits: (n) => `Exportované: ${plural(n, 'návšteva', 'návštevy', 'návštev')}.`,
    exportTasks: 'Exportovať úlohy (CSV)',
    exportTasksHint: 'Uloží stav úloh ako súbor CSV',
    exportedTasks: (n) => `Exportované: ${plural(n, 'úloha', 'úlohy', 'úloh')}.`,
    exportFindings: 'Exportovať nedostatky (CSV)',
    exportedFindings: (n) => `Exportované: ${findingsAcc(n)}.`,
    saveBackup: 'Uložiť zálohu',
    restoreBackup: 'Obnoviť zo zálohy',
    deleteAllRecords: 'Odstrániť všetky záznamy',
    backupSummary: (c) => (
      `Táto záloha obsahuje ${buildings(c.buildings)}, ${units(c.units)}, ${tasks(c.tasks)}, ${visitsAcc(c.visits)} a ${findingsAcc(c.findings)}. Všetko, čo je teraz v HoistLog, sa nahradí. Nedá sa to vrátiť späť.`
    ),
    replaceTitle: 'Nahradiť všetky záznamy?',
    replace: 'Nahradiť',
    restoreCancelled: 'Obnovenie zrušené. Nič sa nezmenilo.',
    backupRestored: 'Záloha obnovená.',
    deleteAllTitle: 'Odstrániť všetky záznamy?',
    deleteAllBody: 'Všetky budovy, zariadenia, úlohy, návštevy a nedostatky v tomto zariadení sa odstránia a šablóny úloh sa vrátia na východiskový zoznam. Súbory exportované alebo zálohované inde ostanú.',
    continue: 'Pokračovať',
    deleteEverythingTitle: 'Naozaj všetko odstrániť?',
    deleteEverythingBody: 'Nedá sa to vrátiť späť. Ak budete záznamy ešte potrebovať, najprv uložte zálohu.',
    deleteEverything: 'Odstrániť všetko',
    allDeleted: 'Všetky záznamy boli z tohto zariadenia odstránené.',
    sectionAbout: 'O aplikácii',
    aboutBody: 'HoistLog je osobný záznam trás, úloh, návštev a nedostatkov, ktoré zadávate. Intervaly, názvy úloh a priority sú vaše; aplikácia iba počíta dátumy. Nie je to nástroj na inšpekcie, súlad s predpismi ani bezpečnosť a nenahrádza váš program riadenia údržby, predpisy vašej jurisdikcie ani postupy zamestnávateľa.',
    accessNotesNote: 'Poznámky k prístupu sú obyčajný text. Neukladajte do nich kódy k dverám ani schránkam na kľúče.',
    privacy: 'Súkromie',
    support: 'Podpora',
  },

  templates: {
    banner: 'Východiskové názvy a intervaly sú iba upraviteľný začiatok. Každý interval overte podľa predpisov svojej jurisdikcie a svojho programu riadenia údržby.',
    intro: 'Šablóny sú názvy úloh, z ktorých vyberáte pri pridávaní úloh k zariadeniu. Zmena šablóny nemení už priradené úlohy.',
    none: 'Zatiaľ žiadne šablóny.',
    rowSpoken: (name, interval) => `${name}. ${interval}.`,
    editHint: 'Upraviť túto šablónu',
    addTemplate: 'Pridať šablónu',
    addStarters: 'Pridať východiskové',
    addStartersHint: 'Vráti odstránené zo šiestich východiskových názvov',
    saveTemplate: 'Uložiť šablónu',
    saveFailed: 'Šablónu sa nepodarilo uložiť.',
    deleteTitle: (name) => `Odstrániť „${name}“?`,
    deleteBody: 'Úlohy už priradené k zariadeniam sa nezmenia. Nedá sa to vrátiť späť.',
    deleteAction: 'Odstrániť šablónu',
    deleteFailed: 'Šablónu sa nepodarilo odstrániť.',
    deleteThis: 'Odstrániť túto šablónu',
    intervalHelp: 'Váš vlastný interval. Overte ho podľa predpisov svojej jurisdikcie a svojho programu riadenia údržby.',
  },

  tasks: {
    fieldName: 'Názov úlohy',
    nameExample: 'Napríklad Ročná skúška',
    taskNameExample: 'Napríklad Mesačná údržbová prehliadka',
    fieldInterval: 'Interval v mesiacoch',
    intervalPlaceholder: '1, 3, 12, 60',
    intervalPrompt: 'Zadajte interval v mesiacoch, napríklad 1, 12 alebo 60.',
    taskIntervalHelp: 'Nastavte podľa svojho programu údržby a predpisov jurisdikcie. Ďalší termín je posledné vykonanie plus toľko mesiacov.',
    fieldLastDone: 'Naposledy vykonané',
    lastDoneHelp: 'Ak neviete, nechajte prázdne. Úloha bez dátumu má stav BEZ DÁTUMU, kým ju nesplní návšteva.',
    lastDoneFuture: 'Dátum posledného vykonania nemôže byť v budúcnosti.',
    saveTask: 'Uložiť úlohu',
    saveFailed: 'Úlohu sa nepodarilo uložiť.',
    deleteThis: 'Odstrániť túto úlohu',
    deleteTitle: (name) => `Odstrániť „${name}“?`,
    deleteBody: 'Úloha sa odoberie z tohto zariadenia. Minulé návštevy si ponechajú jej názov. Nedá sa to vrátiť späť.',
    deleteAction: 'Odstrániť úlohu',
    deleteFailed: 'Úlohu sa nepodarilo odstrániť.',
    addTasksLabel: (n) => (n ? `Pridať ${tasks(n)}` : 'Pridať úlohy'),
    chooseOneTask: 'Vyberte aspoň jednu úlohu.',
    pickerSaveFailed: 'Úlohy sa nepodarilo uložiť.',
    pickerIntro: (designation) => `${designation}. Intervaly pochádzajú z vašich šablón a pri každej úlohe ich možno neskôr upraviť.`,
    templatesEmpty: 'Zoznam šablón je prázdny. Pridajte šablóny v Nastaveniach alebo k zariadeniu vlastnú úlohu.',
    onUnitWord: 'PRIDANÉ',
    alreadyOnUnit: 'Už je na tomto zariadení',
    fieldLastDoneAll: 'Naposledy vykonané (nepovinné, pre všetky)',
    lastDoneAllHelp: 'Ak neviete, nechajte prázdne. Úlohy bez dátumu majú stav BEZ DÁTUMU, kým ich nesplní návšteva.',
  },

  panels: {
    buildingSpoken: (name, unitText, counts) => `${name}. ${unitText}. ${counts}.`,
  },

  controls: {
    dateButtonHint: 'Otvorí výber dátumu',
  },

  notifications: {
    channelName: 'Mesačný prehľad trasy',
  },

  sharing: {
    exportVisits: 'Exportovať denník návštev',
    exportTasks: 'Exportovať stav úloh',
    exportFindings: 'Exportovať nedostatky',
    saveBackup: 'Uložiť zálohu HoistLog',
  },
};

export default sk;
