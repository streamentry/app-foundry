import type { Strings } from '../types.ts';

/** Romanian: 1 uses the singular; 0 and endings 01-19 take the plural; other numbers take "de" before the noun. */
const plural = (n: number, one: string, many: string): string => {
  if (n === 1) return `1 ${one}`;
  const h = n % 100;
  return n === 0 || (h >= 1 && h <= 19) ? `${n} ${many}` : `${n} de ${many}`;
};

const buildings = (n: number): string => plural(n, 'clădire', 'clădiri');
const units = (n: number): string => plural(n, 'instalație', 'instalații');
const tasks = (n: number): string => plural(n, 'sarcină', 'sarcini');
const visits = (n: number): string => plural(n, 'vizită', 'vizite');
const findings = (n: number): string => plural(n, 'constatare', 'constatări');
const openFindings = (n: number): string => plural(n, 'constatare deschisă', 'constatări deschise');

const MONTHS = [
  'ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie',
] as const;

const ro: Strings = {
  status: { overdue: 'RESTANT', dueMonth: 'SCADENT LUNA ACEASTA', ok: 'OK', noDate: 'FĂRĂ DATĂ' },
  statusShort: { overdue: 'RESTANT', dueMonth: 'SCADENT', ok: 'OK', noDate: 'FĂRĂ DATĂ' },
  statusSpoken: { overdue: 'Restant', dueMonth: 'Scadent luna aceasta', ok: 'În regulă', noDate: 'Fără dată' },
  unitTypes: { traction: 'Cu tracțiune', hydraulic: 'Hidraulic', mrl: 'MRL', freight: 'De marfă', lula: 'LULA', escalator: 'Scară rulantă', other: 'Altul' },
  unitTypeCodes: { traction: 'TRC', hydraulic: 'HYD', mrl: 'MRL', freight: 'FRT', lula: 'LULA', escalator: 'ESC', other: 'OTH' },
  priorities: { low: 'Scăzută', med: 'Medie', high: 'Ridicată' },
  fieldNames: {
    'Building name': 'Numele clădirii', Address: 'Adresă', 'Access notes': 'Note de acces', 'Unit designation': 'Denumirea instalației',
    'Registry number': 'Număr de registru', Capacity: 'Capacitate', 'Floors served': 'Etaje deservite', 'Task name': 'Numele sarcinii',
    'Work notes': 'Note de lucru', Finding: 'Constatare', Resolution: 'Rezolvare', Backup: 'Copie de rezervă', Template: 'Șablon',
    Building: 'Clădire', Unit: 'Instalație', Task: 'Sarcină', Visit: 'Vizită', 'Completed task': 'Sarcină efectuată',
  },
  collectionNames: { templates: 'șabloane', buildings: 'clădiri', units: 'instalații', tasks: 'sarcini', visits: 'vizite', findings: 'constatări' },
  errorMessages: {
    missingId: 'Lipsește identificatorul',
    unknownUnitType: 'Tip de instalație necunoscut',
    unknownPriority: 'Prioritate necunoscută',
    tooManyTasks: 'Prea multe sarcini într-o vizită',
    taskListedTwice: 'O sarcină apare de două ori într-o vizită',
    intervalFormat: 'Introdu intervalul în luni întregi, de exemplu 1, 12 sau 60',
    intervalRange: (min, max) => `Intervalul trebuie să fie un număr întreg de luni între ${min} și ${max}`,
    resolutionNeeded: 'Descrie cum a fost rezolvată constatarea înainte de închidere',
    closeBeforeOpen: 'O constatare nu poate fi închisă înainte de a fi deschisă',
    resolutionNotClosed: 'Doar o constatare închisă poate avea o rezolvare',
    findingAlreadyClosed: 'Această constatare este deja închisă',
    dateFormat: 'Datele trebuie să arate astfel: 2026-12-04',
    dateNotExist: 'Această dată nu există',
    notABackup: 'Fișierul nu este o copie de rezervă HoistLog',
    backupNewer: 'Copia a fost făcută de o versiune HoistLog mai nouă',
    backupVersion: 'Această versiune a copiei nu este acceptată',
    backupTooLarge: 'Copia de rezervă este prea mare',
    backupIncomplete: 'Copia de rezervă este incompletă',
    backupUnitNoBuilding: 'Copia are instalații pentru o clădire lipsă',
    backupTaskNoUnit: 'Copia are sarcini pentru o instalație lipsă',
    backupVisitNoUnit: 'Copia are vizite pentru o instalație lipsă',
    backupVisitWrongBuilding: 'Copia are vizite legate de clădirea greșită',
    backupVisitOtherTask: 'Copia are o vizită cu o sarcină de la altă instalație',
    backupFindingNoUnit: 'Copia are constatări pentru o instalație lipsă',
    backupFindingWrongBuilding: 'Copia are constatări legate de clădirea greșită',
    backupFindingWrongVisit: 'Copia are o constatare legată de vizita greșită',
    backupDuplicate: (collection) => `Copia are duplicate: ${collection}`,
    backupFieldMissing: (key) => `Din copie lipsește câmpul ${key}`,
    backupFieldNotText: (key) => `Câmpul ${key} din copie nu este text`,
    backupFieldNotNumber: (key) => `Câmpul ${key} din copie nu este un număr`,
    backupFieldNotBoolean: (key) => `Câmpul ${key} din copie nu este true sau false`,
    fieldRequired: (field) => `Câmp obligatoriu: ${field}`,
    fieldTooLong: (field, max) => `${field}: numărul maxim de caractere este ${max}`,
    recordNotValid: (field) => `${field}: date nevalide`,
    fileSharingUnavailable: 'Partajarea fișierelor nu este disponibilă pe acest dispozitiv.',
    fileTooLarge: 'Fișierul este prea mare pentru o copie de rezervă HoistLog.',
    recordsCouldNotOpen: 'Înregistrările nu au putut fi deschise.',
  },

  monthName: (key) => MONTHS[Number(key.slice(5, 7)) - 1] ?? '',
  describeDue: (state) => {
    if (state.nextDue === null || state.daysToDue === null) return 'Nu există data ultimei efectuări';
    const d = state.daysToDue;
    if (d < -1) return `Restant de ${plural(-d, 'zi', 'zile')} (scadent ${state.nextDue})`;
    if (d === -1) return `Restant de 1 zi (scadent ${state.nextDue})`;
    if (d === 0) return `Scadent astăzi (${state.nextDue})`;
    if (d === 1) return `Scadent mâine (${state.nextDue})`;
    return `Scadent ${state.nextDue}, peste ${plural(d, 'zi', 'zile')}`;
  },
  describeCounts: (c, unitCount) => {
    const parts: string[] = [];
    if (c.overdue > 0) parts.push(`restante: ${c.overdue}`);
    if (c.dueMonth > 0) parts.push(`scadente luna aceasta: ${c.dueMonth}`);
    if (c.openFindings > 0) parts.push(openFindings(c.openFindings));
    if (c.noDate > 0) parts.push(`fără dată: ${c.noDate}`);
    if (parts.length > 0) return parts.join(' · ');
    if (unitCount === 0) return 'Nicio instalație încă';
    return c.ok > 0 ? 'Nimic scadent luna aceasta' : 'Nicio sarcină încă';
  },
  intervalText: (months) => (
    months === 1 ? 'În fiecare lună' : months === 12 ? 'În fiecare an' : months % 12 === 0
      ? `La fiecare ${plural(months / 12, 'an', 'ani')}`
      : `La fiecare ${plural(months, 'lună', 'luni')}`
  ),
  unitCount: (n) => units(n),
  summaryTitle: (month) => `HoistLog: traseul pentru ${month}`,
  summaryBody: (due, open, month) => (
    `Scadente până la sfârșitul lunii ${month} sau restante: ${tasks(due)} · ${openFindings(open)}. Calculat din înregistrări la ultima deschidere a aplicației.`
  ),
  unitSpoken: (designation, type, taskLines) => `${designation}, ${type}. ${taskLines.length === 0 ? 'Nicio sarcină încă' : taskLines.join('. ')}.`,
  taskSpoken: (name, status) => `${name}, ${status}`,

  common: {
    cancel: 'Anulează',
    close: 'Închide',
    clear: 'Golește',
    clearField: (label) => `Golește: ${label}`,
    dismissMessage: 'Închide mesajul',
    delete: 'Șterge',
    editNamed: (name) => `Editează ${name}`,
    saveChanges: 'Salvează modificările',
    done: 'FĂCUT',
    notDone: 'NEFĂCUT',
    selected: 'SELECTAT',
    somethingWrong: 'Ceva nu a mers.',
    loadingRecords: 'Se încarcă înregistrările',
    recordsNotOpened: (detail) => `Înregistrările nu au putut fi deschise: ${detail}`,
    backToRoute: 'Înapoi la traseu',
    buildingGone: 'Clădirea nu mai este în înregistrări.',
    unitGone: 'Instalația nu mai este în înregistrări.',
    findingGone: 'Constatarea nu mai este în înregistrări.',
    buildingWord: 'Clădire',
    unitWord: 'Instalație',
    logVisit: 'Notează vizita',
    chooseDate: 'Alege o dată',
    notSet: 'nesetat',
    opensDatePicker: 'Deschide selectorul de dată',
    fieldValue: (label, value) => `${label}: ${value}`,
    version: (v) => `Versiunea ${v}`,
  },

  titles: {
    route: 'Traseu',
    building: 'Clădire',
    unit: 'Instalație',
    task: 'Sarcină',
    addTasks: 'Adaugă sarcini',
    visit: 'Vizită nouă',
    finding: 'Constatare',
    templates: 'Șabloane de sarcini',
    template: 'Șablon',
    settings: 'Configurări',
  },

  route: {
    title: 'Traseul lunii',
    note: 'Instalații cu sarcini restante sau scadente și constatări deschise, după datele introduse.',
    reference: (date) => `HOISTLOG · ${date}`,
    overdue: 'restante',
    dueThisMonth: 'scadente luna aceasta',
    openFindings: 'constatări deschise',
    buildingsSection: 'Clădiri, cele urgente primele',
    emptyTitle: 'Adaugă prima clădire',
    emptyHint: 'Apoi instalațiile și sarcinile lor recurente.',
    addFirstBuilding: 'Adaugă prima clădire',
    addBuilding: 'Adaugă o clădire',
    opensBuilding: 'Deschide clădirea',
  },

  building: {
    accessLine: (notes) => `Acces: ${notes}`,
    addUnit: 'Adaugă o instalație',
    sectionUnits: 'Instalații',
    emptyUnitsTitle: 'Adaugă prima instalație',
    emptyUnitsHint: 'Fiecare lift sau scară rulantă, apoi sarcinile.',
    sectionFindings: 'Constatări',
    noFindings: 'Nicio constatare pentru această clădire.',
    sectionRecentVisits: 'Vizite recente',
    noVisits: 'Nicio vizită notată încă.',
    fieldName: 'Numele clădirii',
    namePlaceholder: 'Nume sau cod de amplasament',
    fieldAddress: 'Adresă',
    addressPlaceholder: 'Opțional',
    fieldAccessNotes: 'Note de acces',
    accessNotesPlaceholder: 'Pe cine întrebi, unde parchezi, ce intrare',
    accessNotesHelp: 'Text simplu. Nu păstra aici coduri de uși sau de cutii cu chei.',
    saveBuilding: 'Salvează clădirea',
    saveFailed: 'Clădirea nu a putut fi salvată.',
    deleteThis: 'Șterge această clădire',
    deleteAction: 'Șterge clădirea',
    deleteFailed: 'Clădirea nu a putut fi ștearsă.',
    deleteTitle: (name) => `Ștergi ${name}?`,
    deleteBody: (unitTotal, visitTotal, findingTotal) => (
      `Se șterg și: ${units(unitTotal)} cu sarcinile lor, ${visits(visitTotal)} și ${findings(findingTotal)}. Nu se poate anula.`
    ),
  },

  unit: {
    sectionTasks: 'Sarcini',
    emptyTasksTitle: 'Adaugă sarcini din șabloane',
    emptyTasksHint: 'Sarcini recurente din lista ta. Intervalele le stabilești tu.',
    addFromTemplates: 'Adaugă din șabloane',
    addCustomTask: 'Adaugă sarcină proprie',
    sectionFindings: 'Constatări',
    noFindings: 'Nicio constatare pentru această instalație.',
    sectionVisitHistory: 'Istoricul vizitelor',
    noVisits: 'Nicio vizită pentru această instalație.',
    registry: (value) => `Nr. registru ${value}`,
    capacity: (value) => `Capacitate ${value}`,
    floors: (value) => `Etaje ${value}`,
    intervalLastDone: (interval, date) => `${interval} · ultima dată ${date}`,
    taskRow: (name, interval, lastDone, due, status) => (
      `${name}. ${interval}. ${lastDone ? `Efectuat ultima dată ${lastDone}. ` : ''}${due}. ${status}.`
    ),
    editTaskHint: 'Editează sarcina',
    fieldDesignation: 'Denumirea instalației',
    designationPlaceholder: 'Lift 1, Marfă A, Scară N',
    fieldType: 'Tip',
    fieldRegistry: 'Număr oficial sau de registru',
    registryPlaceholder: 'Cum apare pe instalație, opțional',
    fieldCapacity: 'Capacitate',
    capacityPlaceholder: 'De exemplu 1000 kg, opțional',
    fieldFloors: 'Etaje deservite',
    floorsPlaceholder: 'De exemplu parter–6, opțional',
    saveUnit: 'Salvează instalația',
    saveFailed: 'Instalația nu a putut fi salvată.',
    deleteThis: 'Șterge această instalație',
    deleteAction: 'Șterge instalația',
    deleteFailed: 'Instalația nu a putut fi ștearsă.',
    deleteTitle: (name) => `Ștergi ${name}?`,
    deleteBody: (taskTotal, visitTotal, findingTotal) => (
      `Se șterg și: ${tasks(taskTotal)}, ${visits(visitTotal)} și ${findings(findingTotal)}. Nu se poate anula.`
    ),
    opensUnit: 'Deschide instalația',
    noTasksShort: 'FĂRĂ SARCINI',
    noTasksYet: 'Nicio sarcină încă',
    unitsInBuilding: 'Instalații în această clădire',
  },

  visit: {
    save: 'Salvează vizita',
    saveFailed: 'Vizita nu a putut fi salvată.',
    chooseBuildingAndUnit: 'Alege clădirea și instalația.',
    chooseVisitDate: 'Alege data vizitei.',
    future: 'Notează vizitele după ce au avut loc. Data nu poate fi în viitor.',
    nothingRecorded: 'Marchează cel puțin o sarcină, adaugă o constatare sau o notă ori activează apelul de intervenție.',
    sectionBuilding: 'Clădire',
    addUnitFirst: 'Adaugă mai întâi o instalație la o clădire.',
    sectionUnit: 'Instalație',
    fieldVisitDate: 'Data vizitei',
    sectionTasksCompleted: 'Sarcini efectuate',
    pickDueTasks: 'Alege sarcinile scadente',
    pickDueHint: (count) => `Marchează ca făcute sarcinile restante sau scadente: ${count}`,
    noTasks: 'Instalația nu are încă sarcini. Poți nota un apel, o notă sau constatări.',
    taskDetail: (status, due) => `${status} · ${due}`,
    callback: 'Apel de intervenție (neprogramat)',
    fieldWorkNotes: 'Note de lucru',
    workNotesPlaceholder: 'Ce ai făcut, piese, cu cine ai vorbit',
    callbackWord: 'INTERVENȚIE',
    noTasksDone: 'Nicio sarcină efectuată',
    visitSpoken: (date, unit, callback, done, notes) => (
      `${date}. ${unit}.${callback ? ' Apel de intervenție.' : ''} ${done ? `Efectuat: ${done}.` : 'Nicio sarcină efectuată.'} ${notes}`
    ),
    deleteTitle: 'Ștergi această vizită?',
    deleteBody: (date) => `Vizita din ${date} va fi scoasă din jurnal. Datele sarcinilor nu se schimbă. Nu se poate anula.`,
    deleteAction: 'Șterge vizita',
    deleteOn: (date) => `Șterge vizita din ${date}`,
  },

  finding: {
    chooseCloseDate: 'Alege data închiderii.',
    closeDateFuture: 'Data închiderii nu poate fi în viitor.',
    saveFailed: 'Constatarea nu a putut fi salvată.',
    deleteTitle: 'Ștergi această constatare?',
    deleteBody: 'Se șterge și din istoric. Nu se poate anula.',
    deleteAction: 'Șterge constatarea',
    deleteFailed: 'Constatarea nu a putut fi ștearsă.',
    deleteThis: 'Șterge această constatare',
    place: (building, unit) => `${building} · ${unit}`,
    openLine: (building, unit, openedOn) => `${building} · ${unit} · DESCHISĂ din ${openedOn}`,
    closedBanner: (closedOn) => `ÎNCHISĂ ${closedOn}. Constatările închise rămân în istoric.`,
    closedMeta: (priority, openedOn, redTagged) => (
      `Prioritate: ${priority} · deschisă ${openedOn}${redTagged ? ' · etichetă roșie / scos din funcțiune (conform notării)' : ''}`
    ),
    sectionFinding: 'Constatare',
    sectionResolution: 'Rezolvare',
    sectionClose: 'Închide constatarea',
    fieldFinding: 'Constatare',
    fieldPriority: 'Prioritate',
    redTaggedToggle: 'Etichetă roșie / scos din funcțiune',
    redTaggedHelp: 'Se notează așa cum descrii. HoistLog nu decide dacă o instalație este sigură.',
    fieldClosedOn: 'Închisă la',
    fieldResolution: 'Rezolvare',
    resolutionPlaceholder: 'Ce s-a făcut pentru rezolvare',
    closeFinding: 'Închide constatarea',
    closeFindingHint: 'Rămâne în istoric cu data și rezolvarea',
    redTaggedWords: 'ETICHETĂ ROȘIE / SCOS DIN FUNCȚIUNE (CONFORM NOTĂRII)',
    openWord: 'DESCHISĂ',
    closedWord: 'ÎNCHISĂ',
    opensFinding: 'Deschide constatarea',
    openedLine: (openedOn, closedOn) => `Deschisă ${openedOn}${closedOn ? ` · închisă ${closedOn}` : ''}`,
    findingSpoken: (unit, description, meta, openedOn) => `${unit}. ${description}. ${meta.toLowerCase()}. Deschisă ${openedOn}.`,
    draftSpoken: (priority, redTagged, description) => (
      `Constatare, prioritate: ${priority}${redTagged ? ', etichetă roșie sau scos din funcțiune conform notării' : ''}. ${description}`
    ),
    newFindings: 'Constatări noi',
    draftPlaceholder: 'Ce ai constatat',
    addThisFinding: 'Adaugă constatarea',
    removeAction: 'Elimină',
    removeFinding: (description) => `Elimină constatarea: ${description}`,
    draftNotValid: 'Constatarea nu este validă.',
  },

  settings: {
    sectionTemplates: 'Șabloane de sarcini',
    templatesNote: 'Lista ta de nume și intervale de sarcini, folosită când adaugi sarcini la o instalație.',
    editTemplates: 'Editează șabloanele',
    sectionReminder: 'Memento',
    monthlySummary: 'Rezumat lunar pe 1',
    summaryHelp: 'Notificare locală. Permisiunea se cere doar când o activezi.',
    summaryOn: 'Vei primi un rezumat pe 1 ale fiecărei luni la 9:00, calculat din înregistrări la ultima deschidere a aplicației.',
    summaryOff: 'Rezumatul lunar este dezactivat.',
    notificationsOff: 'Notificările HoistLog sunt dezactivate în configurările sistemului. Aplicația funcționează la fel fără ele.',
    sectionRecords: 'Înregistrările tale',
    recordsNote: 'Înregistrările rămân pe acest dispozitiv. Nu se încarcă nicăieri decât dacă alegi unde să trimiți un fișier.',
    exportVisits: 'Exportă vizite CSV',
    exportVisitsHint: 'Salvează jurnalul vizitelor ca fișier CSV',
    exportedVisits: (n) => `Exportat: ${visits(n)}.`,
    exportTasks: 'Exportă sarcini CSV',
    exportTasksHint: 'Salvează starea sarcinilor ca fișier CSV',
    exportedTasks: (n) => `Exportat: ${tasks(n)}.`,
    exportFindings: 'Exportă constatări (CSV)',
    exportedFindings: (n) => `Exportat: ${findings(n)}.`,
    saveBackup: 'Salvează o copie',
    restoreBackup: 'Restaurează din copie',
    deleteAllRecords: 'Șterge toate înregistrările',
    backupSummary: (c) => (
      `Copia conține ${buildings(c.buildings)}, ${units(c.units)}, ${tasks(c.tasks)}, ${visits(c.visits)} și ${findings(c.findings)}. Tot ce se află acum în HoistLog va fi înlocuit. Nu se poate anula.`
    ),
    replaceTitle: 'Înlocuiești toate înregistrările?',
    replace: 'Înlocuiește',
    restoreCancelled: 'Restaurare anulată. Nu s-a schimbat nimic.',
    backupRestored: 'Copie restaurată.',
    deleteAllTitle: 'Ștergi toate înregistrările?',
    deleteAllBody: 'Toate clădirile, instalațiile, sarcinile, vizitele și constatările de pe acest dispozitiv vor fi șterse, iar șabloanele revin la lista inițială. Fișierele exportate sau salvate în altă parte nu sunt afectate.',
    continue: 'Continuă',
    deleteEverythingTitle: 'Sigur ștergi totul?',
    deleteEverythingBody: 'Nu se poate anula. Salvează mai întâi o copie dacă mai ai nevoie de înregistrări.',
    deleteEverything: 'Șterge tot',
    allDeleted: 'Toate înregistrările au fost șterse de pe dispozitiv.',
    sectionAbout: 'Despre',
    aboutBody: 'HoistLog este o evidență personală a traseelor, sarcinilor, vizitelor și constatărilor pe care le introduci. Intervalele, numele sarcinilor și prioritățile sunt ale tale; aplicația doar calculează date. Nu este un instrument de inspecție, de conformitate cu normele sau de siguranță și nu înlocuiește programul tău de control al întreținerii, regulile jurisdicției tale sau procedurile angajatorului.',
    accessNotesNote: 'Notele de acces sunt text simplu. Nu păstra în ele coduri de uși sau de cutii cu chei.',
    privacy: 'Confidențialitate',
    support: 'Asistență',
  },

  templates: {
    banner: 'Numele și intervalele inițiale sunt puncte de plecare editabile. Confirmă fiecare interval cu jurisdicția ta și cu programul de control al întreținerii.',
    intro: 'Șabloanele sunt numele de sarcini din care alegi când adaugi sarcini la o instalație. Modificarea lor nu schimbă sarcinile deja adăugate.',
    none: 'Niciun șablon încă.',
    rowSpoken: (name, interval) => `${name}. ${interval}.`,
    editHint: 'Editează șablonul',
    addTemplate: 'Adaugă un șablon',
    addStarters: 'Adaugă inițialele',
    addStartersHint: 'Readaugă numele inițiale șterse din cele șase',
    saveTemplate: 'Salvează șablonul',
    saveFailed: 'Șablonul nu a putut fi salvat.',
    deleteTitle: (name) => `Ștergi „${name}”?`,
    deleteBody: 'Sarcinile deja adăugate la instalații nu se schimbă. Nu se poate anula.',
    deleteAction: 'Șterge șablonul',
    deleteFailed: 'Șablonul nu a putut fi șters.',
    deleteThis: 'Șterge acest șablon',
    intervalHelp: 'Intervalul tău. Confirmă-l cu jurisdicția ta și cu programul de control al întreținerii.',
  },

  tasks: {
    fieldName: 'Numele sarcinii',
    nameExample: 'De exemplu Verificare anuală',
    taskNameExample: 'De exemplu Vizită lunară de întreținere',
    fieldInterval: 'Interval în luni',
    intervalPlaceholder: '1, 3, 12, 60',
    intervalPrompt: 'Introdu intervalul în luni, de exemplu 1, 12 sau 60.',
    taskIntervalHelp: 'Stabilește-l după programul tău de întreținere și jurisdicția ta. Următoarea scadență este ultima efectuare plus atâtea luni.',
    fieldLastDone: 'Ultima efectuare',
    lastDoneHelp: 'Lasă gol dacă nu știi. O sarcină fără dată apare ca FĂRĂ DATĂ până când o efectuează o vizită.',
    lastDoneFuture: 'Data ultimei efectuări nu poate fi în viitor.',
    saveTask: 'Salvează sarcina',
    saveFailed: 'Sarcina nu a putut fi salvată.',
    deleteThis: 'Șterge această sarcină',
    deleteTitle: (name) => `Ștergi „${name}”?`,
    deleteBody: 'Sarcina este scoasă de la instalație. Vizitele trecute îi păstrează numele. Nu se poate anula.',
    deleteAction: 'Șterge sarcina',
    deleteFailed: 'Sarcina nu a putut fi ștearsă.',
    addTasksLabel: (n) => (n ? `Adaugă ${tasks(n)}` : 'Adaugă sarcini'),
    chooseOneTask: 'Alege cel puțin o sarcină.',
    pickerSaveFailed: 'Sarcinile nu au putut fi salvate.',
    pickerIntro: (designation) => `${designation}. Intervalele vin din șabloane și pot fi editate apoi la fiecare sarcină.`,
    templatesEmpty: 'Lista de șabloane e goală. Adaugă șabloane în Configurări sau o sarcină proprie la instalație.',
    onUnitWord: 'ADĂUGATĂ',
    alreadyOnUnit: 'Deja la această instalație',
    fieldLastDoneAll: 'Ultima efectuare (opțional, pentru toate)',
    lastDoneAllHelp: 'Lasă gol dacă nu știi. Sarcinile fără dată apar ca FĂRĂ DATĂ până când le efectuează o vizită.',
  },

  panels: {
    buildingSpoken: (name, unitText, counts) => `${name}. ${unitText}. ${counts}.`,
  },

  controls: {
    dateButtonHint: 'Deschide selectorul de dată',
  },

  notifications: {
    channelName: 'Rezumat lunar al traseului',
  },

  sharing: {
    exportVisits: 'Exportă jurnalul vizitelor',
    exportTasks: 'Exportă starea sarcinilor',
    exportFindings: 'Exportă constatările',
    saveBackup: 'Salvează copia HoistLog',
  },
};

export default ro;
