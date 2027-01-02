import type { Strings } from '../types.ts';

const word = (n: number, one: string, few: string, many: string): string => {
  if (n === 1) return one;
  const d = n % 10;
  const h = n % 100;
  return d >= 2 && d <= 4 && (h < 12 || h > 14) ? few : many;
};
const plural = (n: number, one: string, few: string, many: string): string => `${n} ${word(n, one, few, many)}`;

const buildings = (n: number): string => plural(n, 'budynek', 'budynki', 'budynków');
const units = (n: number): string => plural(n, 'urządzenie', 'urządzenia', 'urządzeń');
const tasks = (n: number): string => plural(n, 'zadanie', 'zadania', 'zadań');
/** Accusative, as the object of a verb. */
const visitsAcc = (n: number): string => plural(n, 'wizytę', 'wizyty', 'wizyt');
const findingsAcc = (n: number): string => plural(n, 'usterkę', 'usterki', 'usterek');
const openFindings = (n: number): string => plural(n, 'otwarta usterka', 'otwarte usterki', 'otwartych usterek');

const MONTHS = [
  'styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec', 'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień',
] as const;

const pl: Strings = {
  status: { overdue: 'PO TERMINIE', dueMonth: 'TERMIN W TYM MIESIĄCU', ok: 'OK', noDate: 'BRAK DATY' },
  statusShort: { overdue: 'ZALEGŁE', dueMonth: 'TERMIN', ok: 'OK', noDate: 'BEZ DATY' },
  statusSpoken: { overdue: 'Po terminie', dueMonth: 'Termin w tym miesiącu', ok: 'W porządku', noDate: 'Brak daty' },
  unitTypes: { traction: 'Cierny', hydraulic: 'Hydrauliczny', mrl: 'MRL', freight: 'Towarowy', lula: 'LULA', escalator: 'Schody ruchome', other: 'Inne' },
  unitTypeCodes: { traction: 'TRC', hydraulic: 'HYD', mrl: 'MRL', freight: 'FRT', lula: 'LULA', escalator: 'ESC', other: 'OTH' },
  priorities: { low: 'Niski', med: 'Średni', high: 'Wysoki' },
  fieldNames: {
    'Building name': 'Nazwa budynku', Address: 'Adres', 'Access notes': 'Uwagi o dostępie', 'Unit designation': 'Oznaczenie urządzenia',
    'Registry number': 'Numer rejestrowy', Capacity: 'Udźwig', 'Floors served': 'Obsługiwane piętra', 'Task name': 'Nazwa zadania',
    'Work notes': 'Notatki z pracy', Finding: 'Usterka', Resolution: 'Sposób usunięcia', Backup: 'Kopia zapasowa', Template: 'Szablon',
    Building: 'Budynek', Unit: 'Urządzenie', Task: 'Zadanie', Visit: 'Wizyta', 'Completed task': 'Wykonane zadanie',
  },
  collectionNames: { templates: 'szablony', buildings: 'budynki', units: 'urządzenia', tasks: 'zadania', visits: 'wizyty', findings: 'usterki' },
  errorMessages: {
    missingId: 'Brak identyfikatora',
    unknownUnitType: 'Nieznany typ urządzenia',
    unknownPriority: 'Nieznany priorytet',
    tooManyTasks: 'Za dużo zadań w jednej wizycie',
    taskListedTwice: 'Zadanie występuje dwa razy w jednej wizycie',
    intervalFormat: 'Podaj interwał w pełnych miesiącach, np. 1, 12 lub 60',
    intervalRange: (min, max) => `Interwał musi być liczbą pełnych miesięcy od ${min} do ${max}`,
    resolutionNeeded: 'Przed zamknięciem opisz, jak usunięto usterkę',
    closeBeforeOpen: 'Usterki nie można zamknąć przed datą jej otwarcia',
    resolutionNotClosed: 'Sposób usunięcia może mieć tylko zamknięta usterka',
    findingAlreadyClosed: 'Ta usterka jest już zamknięta',
    dateFormat: 'Data musi wyglądać tak: 2026-12-04',
    dateNotExist: 'Taka data nie istnieje',
    notABackup: 'Ten plik nie jest kopią zapasową HoistLog',
    backupNewer: 'Tę kopię utworzyła nowsza wersja HoistLog',
    backupVersion: 'Ta wersja kopii nie jest obsługiwana',
    backupTooLarge: 'Kopia zapasowa jest za duża',
    backupIncomplete: 'Kopia zapasowa jest niekompletna',
    backupUnitNoBuilding: 'Kopia zawiera urządzenia z brakującego budynku',
    backupTaskNoUnit: 'Kopia zawiera zadania brakującego urządzenia',
    backupVisitNoUnit: 'Kopia zawiera wizyty do brakującego urządzenia',
    backupVisitWrongBuilding: 'Kopia zawiera wizyty przypisane do złego budynku',
    backupVisitOtherTask: 'Kopia zawiera wizytę z zadaniem innego urządzenia',
    backupFindingNoUnit: 'Kopia zawiera usterki brakującego urządzenia',
    backupFindingWrongBuilding: 'Kopia zawiera usterki przypisane do złego budynku',
    backupFindingWrongVisit: 'Kopia zawiera usterkę przypisaną do złej wizyty',
    backupDuplicate: (collection) => `Kopia zawiera duplikaty: ${collection}`,
    backupFieldMissing: (key) => `Brak pola ${key} w kopii`,
    backupFieldNotText: (key) => `Pole ${key} w kopii nie jest tekstem`,
    backupFieldNotNumber: (key) => `Pole ${key} w kopii nie jest liczbą`,
    backupFieldNotBoolean: (key) => `Pole ${key} w kopii nie ma wartości true ani false`,
    fieldRequired: (field) => `Wymagane pole: ${field}`,
    fieldTooLong: (field, max) => `${field}: maksymalna liczba znaków to ${max}`,
    recordNotValid: (field) => `${field}: nieprawidłowe dane`,
    fileSharingUnavailable: 'Udostępnianie plików nie jest dostępne na tym urządzeniu.',
    fileTooLarge: 'Ten plik jest za duży na kopię zapasową HoistLog.',
    recordsCouldNotOpen: 'Nie udało się otworzyć danych.',
  },

  monthName: (key) => MONTHS[Number(key.slice(5, 7)) - 1] ?? '',
  describeDue: (state) => {
    if (state.nextDue === null || state.daysToDue === null) return 'Brak daty ostatniego wykonania';
    const d = state.daysToDue;
    if (d < -1) return `Po terminie o ${-d} dni (termin ${state.nextDue})`;
    if (d === -1) return `Po terminie o 1 dzień (termin ${state.nextDue})`;
    if (d === 0) return `Termin dzisiaj (${state.nextDue})`;
    if (d === 1) return `Termin jutro (${state.nextDue})`;
    return `Termin ${state.nextDue}, za ${d} dni`;
  },
  describeCounts: (c, unitCount) => {
    const parts: string[] = [];
    if (c.overdue > 0) parts.push(`po terminie: ${c.overdue}`);
    if (c.dueMonth > 0) parts.push(`w tym miesiącu: ${c.dueMonth}`);
    if (c.openFindings > 0) parts.push(openFindings(c.openFindings));
    if (c.noDate > 0) parts.push(`bez daty: ${c.noDate}`);
    if (parts.length > 0) return parts.join(' · ');
    if (unitCount === 0) return 'Brak urządzeń';
    return c.ok > 0 ? 'Nic na ten miesiąc' : 'Brak zadań';
  },
  intervalText: (months) => (
    months === 1 ? 'Co miesiąc' : months === 12 ? 'Co rok' : months % 12 === 0
      ? `Co ${plural(months / 12, 'rok', 'lata', 'lat')}`
      : `Co ${plural(months, 'miesiąc', 'miesiące', 'miesięcy')}`
  ),
  unitCount: (n) => units(n),
  summaryTitle: (month) => `HoistLog: trasa – ${month}`,
  summaryBody: (due, open, month) => (
    `${tasks(due)} po terminie lub z terminem do końca miesiąca (${month}) · ${openFindings(open)}. Policzono z danych przy ostatnim otwarciu aplikacji.`
  ),
  unitSpoken: (designation, type, taskLines) => `${designation}, ${type}. ${taskLines.length === 0 ? 'Brak zadań' : taskLines.join('. ')}.`,
  taskSpoken: (name, status) => `${name}, ${status}`,

  common: {
    cancel: 'Anuluj',
    close: 'Zamknij',
    clear: 'Wyczyść',
    clearField: (label) => `Wyczyść: ${label}`,
    dismissMessage: 'Zamknij komunikat',
    delete: 'Usuń',
    editNamed: (name) => `Edytuj: ${name}`,
    saveChanges: 'Zapisz zmiany',
    done: 'ZROBIONE',
    notDone: 'NIEZROBIONE',
    selected: 'WYBRANE',
    somethingWrong: 'Coś poszło nie tak.',
    loadingRecords: 'Wczytywanie danych',
    recordsNotOpened: (detail) => `Nie udało się otworzyć danych: ${detail}`,
    backToRoute: 'Wróć do trasy',
    buildingGone: 'Tego budynku nie ma już w danych.',
    unitGone: 'Tego urządzenia nie ma już w danych.',
    findingGone: 'Tej usterki nie ma już w danych.',
    buildingWord: 'Budynek',
    unitWord: 'Urządzenie',
    logVisit: 'Zapisz wizytę',
    chooseDate: 'Wybierz datę',
    notSet: 'nie ustawiono',
    opensDatePicker: 'Otwiera wybór daty',
    fieldValue: (label, value) => `${label}: ${value}`,
    version: (v) => `Wersja ${v}`,
  },

  titles: {
    route: 'Trasa',
    building: 'Budynek',
    unit: 'Urządzenie',
    task: 'Zadanie',
    addTasks: 'Dodaj zadania',
    visit: 'Nowa wizyta',
    finding: 'Usterka',
    templates: 'Szablony zadań',
    template: 'Szablon',
    settings: 'Ustawienia',
  },

  route: {
    title: 'Trasa na ten miesiąc',
    note: 'Urządzenia z zadaniami po terminie lub na ten miesiąc oraz otwarte usterki, według wpisanych dat.',
    reference: (date) => `HOISTLOG · ${date}`,
    overdue: 'po terminie',
    dueThisMonth: 'na ten miesiąc',
    openFindings: 'otwarte usterki',
    buildingsSection: 'Budynki, od najpilniejszych',
    emptyTitle: 'Dodaj pierwszy budynek',
    emptyHint: 'Potem urządzenia i ich cykliczne zadania.',
    addFirstBuilding: 'Dodaj pierwszy budynek',
    addBuilding: 'Dodaj budynek',
    opensBuilding: 'Otwiera budynek',
  },

  building: {
    accessLine: (notes) => `Dostęp: ${notes}`,
    addUnit: 'Dodaj urządzenie',
    sectionUnits: 'Urządzenia',
    emptyUnitsTitle: 'Dodaj pierwsze urządzenie',
    emptyUnitsHint: 'Każda winda lub schody ruchome, potem ich zadania.',
    sectionFindings: 'Usterki',
    noFindings: 'Brak zapisanych usterek w tym budynku.',
    sectionRecentVisits: 'Ostatnie wizyty',
    noVisits: 'Brak zapisanych wizyt.',
    fieldName: 'Nazwa budynku',
    namePlaceholder: 'Nazwa lub kod obiektu',
    fieldAddress: 'Adres',
    addressPlaceholder: 'Opcjonalnie',
    fieldAccessNotes: 'Uwagi o dostępie',
    accessNotesPlaceholder: 'Kogo pytać, gdzie parkować, które wejście',
    accessNotesHelp: 'Zwykły tekst. Nie zapisuj tu kodów do drzwi ani skrytek na klucze.',
    saveBuilding: 'Zapisz budynek',
    saveFailed: 'Nie udało się zapisać budynku.',
    deleteThis: 'Usuń ten budynek',
    deleteAction: 'Usuń budynek',
    deleteFailed: 'Nie udało się usunąć budynku.',
    deleteTitle: (name) => `Usunąć ${name}?`,
    deleteBody: (unitTotal, visits, findings) => (
      `Usunie to też ${units(unitTotal)} z tego budynku, ich zadania, ${visitsAcc(visits)} i ${findingsAcc(findings)}. Nie można tego cofnąć.`
    ),
  },

  unit: {
    sectionTasks: 'Zadania',
    emptyTasksTitle: 'Dodaj zadania z szablonów',
    emptyTasksHint: 'Cykliczne zadania z twojej listy. Interwały ustawiasz sam.',
    addFromTemplates: 'Dodaj z szablonów',
    addCustomTask: 'Dodaj własne zadanie',
    sectionFindings: 'Usterki',
    noFindings: 'Brak zapisanych usterek tego urządzenia.',
    sectionVisitHistory: 'Historia wizyt',
    noVisits: 'Brak zapisanych wizyt dla tego urządzenia.',
    registry: (value) => `Nr rej. ${value}`,
    capacity: (value) => `Udźwig ${value}`,
    floors: (value) => `Piętra ${value}`,
    intervalLastDone: (interval, date) => `${interval} · ostatnio ${date}`,
    taskRow: (name, interval, lastDone, due, status) => (
      `${name}. ${interval}. ${lastDone ? `Ostatnio wykonano ${lastDone}. ` : ''}${due}. ${status}.`
    ),
    editTaskHint: 'Edytuj to zadanie',
    fieldDesignation: 'Oznaczenie urządzenia',
    designationPlaceholder: 'Winda 1, Towarowa A, Schody N',
    fieldType: 'Typ',
    fieldRegistry: 'Numer urzędowy lub rejestrowy',
    registryPlaceholder: 'Jak na urządzeniu, opcjonalnie',
    fieldCapacity: 'Udźwig',
    capacityPlaceholder: 'Np. 1000 kg, opcjonalnie',
    fieldFloors: 'Obsługiwane piętra',
    floorsPlaceholder: 'Np. od parteru do 6, opcjonalnie',
    saveUnit: 'Zapisz urządzenie',
    saveFailed: 'Nie udało się zapisać urządzenia.',
    deleteThis: 'Usuń to urządzenie',
    deleteAction: 'Usuń urządzenie',
    deleteFailed: 'Nie udało się usunąć urządzenia.',
    deleteTitle: (name) => `Usunąć ${name}?`,
    deleteBody: (taskTotal, visits, findings) => (
      `Usunie to też ${tasks(taskTotal)}, ${visitsAcc(visits)} i ${findingsAcc(findings)} tego urządzenia. Nie można tego cofnąć.`
    ),
    opensUnit: 'Otwiera to urządzenie',
    noTasksShort: 'BRAK ZADAŃ',
    noTasksYet: 'Brak zadań',
    unitsInBuilding: 'Urządzenia w tym budynku',
  },

  visit: {
    save: 'Zapisz wizytę',
    saveFailed: 'Nie udało się zapisać wizyty.',
    chooseBuildingAndUnit: 'Wybierz budynek i urządzenie.',
    chooseVisitDate: 'Wybierz datę wizyty.',
    future: 'Zapisuj wizyty po ich odbyciu. Data nie może być z przyszłości.',
    nothingRecorded: 'Oznacz co najmniej jedno zadanie, dodaj usterkę lub notatkę albo włącz wezwanie.',
    sectionBuilding: 'Budynek',
    addUnitFirst: 'Najpierw dodaj urządzenie do budynku.',
    sectionUnit: 'Urządzenie',
    fieldVisitDate: 'Data wizyty',
    sectionTasksCompleted: 'Wykonane zadania',
    pickDueTasks: 'Zaznacz zadania na termin',
    pickDueHint: (count) => `Oznacza jako wykonane zadania po terminie lub na termin: ${count}`,
    noTasks: 'To urządzenie nie ma jeszcze zadań. Możesz zapisać wezwanie, notatkę lub usterki.',
    taskDetail: (status, due) => `${status} · ${due}`,
    callback: 'Wezwanie (nieplanowane)',
    fieldWorkNotes: 'Notatki z pracy',
    workNotesPlaceholder: 'Co zrobiono, części, z kim rozmawiano',
    callbackWord: 'WEZWANIE',
    noTasksDone: 'Nie wykonano zadań',
    visitSpoken: (date, unit, callback, done, notes) => (
      `${date}. ${unit}.${callback ? ' Wezwanie.' : ''} ${done ? `Wykonano: ${done}.` : 'Nie wykonano zadań.'} ${notes}`
    ),
    deleteTitle: 'Usunąć tę wizytę?',
    deleteBody: (date) => `Wizyta z dnia ${date} zostanie usunięta z dziennika. Daty zadań się nie zmienią. Nie można tego cofnąć.`,
    deleteAction: 'Usuń wizytę',
    deleteOn: (date) => `Usuń wizytę z dnia ${date}`,
  },

  finding: {
    chooseCloseDate: 'Wybierz datę zamknięcia.',
    closeDateFuture: 'Data zamknięcia nie może być z przyszłości.',
    saveFailed: 'Nie udało się zapisać usterki.',
    deleteTitle: 'Usunąć tę usterkę?',
    deleteBody: 'Zostanie usunięta także z historii. Nie można tego cofnąć.',
    deleteAction: 'Usuń usterkę',
    deleteFailed: 'Nie udało się usunąć usterki.',
    deleteThis: 'Usuń tę usterkę',
    place: (building, unit) => `${building} · ${unit}`,
    openLine: (building, unit, openedOn) => `${building} · ${unit} · OTWARTA od ${openedOn}`,
    closedBanner: (closedOn) => `ZAMKNIĘTA ${closedOn}. Zamknięte usterki pozostają w historii.`,
    closedMeta: (priority, openedOn, redTagged) => (
      `Priorytet: ${priority} · otwarta ${openedOn}${redTagged ? ' · czerwona etykieta / wyłączone z eksploatacji (wg zapisu)' : ''}`
    ),
    sectionFinding: 'Usterka',
    sectionResolution: 'Sposób usunięcia',
    sectionClose: 'Zamknij tę usterkę',
    fieldFinding: 'Usterka',
    fieldPriority: 'Priorytet',
    redTaggedToggle: 'Wyłączone z eksploatacji (czerwona etykieta)',
    redTaggedHelp: 'Zapisywane tak, jak opiszesz. HoistLog nie ocenia, czy urządzenie jest bezpieczne.',
    fieldClosedOn: 'Data zamknięcia',
    fieldResolution: 'Sposób usunięcia',
    resolutionPlaceholder: 'Co zrobiono, aby ją usunąć',
    closeFinding: 'Zamknij usterkę',
    closeFindingHint: 'Zostaje w historii z datą i sposobem usunięcia',
    redTaggedWords: 'CZERWONA ETYKIETA / WYŁĄCZONE Z EKSPLOATACJI (WG ZAPISU)',
    openWord: 'OTWARTA',
    closedWord: 'ZAMKNIĘTA',
    opensFinding: 'Otwiera tę usterkę',
    openedLine: (openedOn, closedOn) => `Otwarta ${openedOn}${closedOn ? ` · zamknięta ${closedOn}` : ''}`,
    findingSpoken: (unit, description, meta, openedOn) => `${unit}. ${description}. ${meta.toLowerCase()}. Otwarta ${openedOn}.`,
    draftSpoken: (priority, redTagged, description) => (
      `Usterka, priorytet: ${priority}${redTagged ? ', czerwona etykieta lub wyłączone z eksploatacji wg zapisu' : ''}. ${description}`
    ),
    newFindings: 'Nowe usterki',
    draftPlaceholder: 'Co stwierdzono',
    addThisFinding: 'Dodaj tę usterkę',
    removeAction: 'Usuń',
    removeFinding: (description) => `Usuń usterkę: ${description}`,
    draftNotValid: 'Ta usterka jest nieprawidłowa.',
  },

  settings: {
    sectionTemplates: 'Szablony zadań',
    templatesNote: 'Twoja lista nazw zadań i interwałów, używana przy dodawaniu zadań do urządzenia.',
    editTemplates: 'Edytuj szablony zadań',
    sectionReminder: 'Przypomnienie',
    monthlySummary: 'Miesięczne podsumowanie 1. dnia',
    summaryHelp: 'Lokalne powiadomienie. O zgodę pytamy dopiero po włączeniu.',
    summaryOn: 'Pierwszego dnia miesiąca o 9:00 dostaniesz podsumowanie, liczone z danych przy ostatnim otwarciu aplikacji.',
    summaryOff: 'Miesięczne podsumowanie jest wyłączone.',
    notificationsOff: 'Powiadomienia HoistLog są wyłączone w ustawieniach systemu. Aplikacja działa tak samo bez nich.',
    sectionRecords: 'Twoje dane',
    recordsNote: 'Dane zostają na tym urządzeniu. Nie są wysyłane, dopóki sam nie wybierzesz, dokąd wysłać plik.',
    exportVisits: 'Eksportuj wizyty (CSV)',
    exportVisitsHint: 'Zapisuje dziennik wizyt jako plik CSV',
    exportedVisits: (n) => `Wyeksportowano ${visitsAcc(n)}.`,
    exportTasks: 'Eksportuj zadania (CSV)',
    exportTasksHint: 'Zapisuje stan zadań jako plik CSV',
    exportedTasks: (n) => `Wyeksportowano ${tasks(n)}.`,
    exportFindings: 'Eksportuj usterki (CSV)',
    exportedFindings: (n) => `Wyeksportowano ${findingsAcc(n)}.`,
    saveBackup: 'Zapisz kopię',
    restoreBackup: 'Przywróć z kopii',
    deleteAllRecords: 'Usuń wszystkie dane',
    backupSummary: (c) => (
      `Ta kopia zawiera ${buildings(c.buildings)}, ${units(c.units)}, ${tasks(c.tasks)}, ${visitsAcc(c.visits)} i ${findingsAcc(c.findings)}. Wszystko, co jest teraz w HoistLog, zostanie zastąpione. Nie można tego cofnąć.`
    ),
    replaceTitle: 'Zastąpić wszystkie dane?',
    replace: 'Zastąp',
    restoreCancelled: 'Przywracanie anulowane. Nic nie zmieniono.',
    backupRestored: 'Przywrócono kopię.',
    deleteAllTitle: 'Usunąć wszystkie dane?',
    deleteAllBody: 'Wszystkie budynki, urządzenia, zadania, wizyty i usterki na tym urządzeniu zostaną usunięte, a szablony zadań wrócą do listy startowej. Pliki wyeksportowane lub zapisane gdzie indziej pozostaną.',
    continue: 'Dalej',
    deleteEverythingTitle: 'Na pewno usunąć wszystko?',
    deleteEverythingBody: 'Nie można tego cofnąć. Najpierw zapisz kopię, jeśli dane mogą się jeszcze przydać.',
    deleteEverything: 'Usuń wszystko',
    allDeleted: 'Usunięto wszystkie dane z tego urządzenia.',
    sectionAbout: 'O aplikacji',
    aboutBody: 'HoistLog to osobisty zapis tras, zadań, wizyt i usterek, które wprowadzasz. Interwały, nazwy zadań i priorytety są twoje; aplikacja tylko liczy daty. Nie jest narzędziem do kontroli, zgodności z przepisami ani bezpieczeństwa i nie zastępuje twojego programu kontroli konserwacji, przepisów obowiązujących w twojej jurysdykcji ani procedur pracodawcy.',
    accessNotesNote: 'Uwagi o dostępie to zwykły tekst. Nie zapisuj w nich kodów do drzwi ani skrytek na klucze.',
    privacy: 'Prywatność',
    support: 'Pomoc',
  },

  templates: {
    banner: 'Nazwy i interwały startowe to punkt wyjścia do edycji. Potwierdź każdy interwał z przepisami swojej jurysdykcji i programem kontroli konserwacji.',
    intro: 'Szablony to nazwy zadań wybierane przy dodawaniu zadań do urządzenia. Zmiana szablonu nie zmienia zadań już przypisanych.',
    none: 'Brak szablonów.',
    rowSpoken: (name, interval) => `${name}. ${interval}.`,
    editHint: 'Edytuj ten szablon',
    addTemplate: 'Dodaj szablon',
    addStarters: 'Dodaj startowe',
    addStartersHint: 'Przywraca usunięte z sześciu nazw startowych',
    saveTemplate: 'Zapisz szablon',
    saveFailed: 'Nie udało się zapisać szablonu.',
    deleteTitle: (name) => `Usunąć „${name}”?`,
    deleteBody: 'Zadania już przypisane do urządzeń się nie zmienią. Nie można tego cofnąć.',
    deleteAction: 'Usuń szablon',
    deleteFailed: 'Nie udało się usunąć szablonu.',
    deleteThis: 'Usuń ten szablon',
    intervalHelp: 'Twój własny interwał. Potwierdź go z przepisami swojej jurysdykcji i programem kontroli konserwacji.',
  },

  tasks: {
    fieldName: 'Nazwa zadania',
    nameExample: 'Np. Próba roczna',
    taskNameExample: 'Np. Miesięczny przegląd konserwacyjny',
    fieldInterval: 'Interwał w miesiącach',
    intervalPlaceholder: '1, 3, 12, 60',
    intervalPrompt: 'Podaj interwał w miesiącach, np. 1, 12 lub 60.',
    taskIntervalHelp: 'Ustaw według swojego programu konserwacji i przepisów jurysdykcji. Następny termin to ostatnie wykonanie plus tyle miesięcy.',
    fieldLastDone: 'Ostatnio wykonano',
    lastDoneHelp: 'Zostaw puste, jeśli nie wiadomo. Zadanie bez daty ma status BRAK DATY, dopóki nie wykona go wizyta.',
    lastDoneFuture: 'Data ostatniego wykonania nie może być z przyszłości.',
    saveTask: 'Zapisz zadanie',
    saveFailed: 'Nie udało się zapisać zadania.',
    deleteThis: 'Usuń to zadanie',
    deleteTitle: (name) => `Usunąć „${name}”?`,
    deleteBody: 'Zadanie zostanie usunięte z urządzenia. Dawne wizyty zachowają jego nazwę. Nie można tego cofnąć.',
    deleteAction: 'Usuń zadanie',
    deleteFailed: 'Nie udało się usunąć zadania.',
    addTasksLabel: (n) => (n ? `Dodaj ${tasks(n)}` : 'Dodaj zadania'),
    chooseOneTask: 'Wybierz co najmniej jedno zadanie.',
    pickerSaveFailed: 'Nie udało się zapisać zadań.',
    pickerIntro: (designation) => `${designation}. Interwały pochodzą z szablonów i można je potem edytować w każdym zadaniu.`,
    templatesEmpty: 'Lista szablonów jest pusta. Dodaj szablony w Ustawieniach albo własne zadanie do urządzenia.',
    onUnitWord: 'DODANE',
    alreadyOnUnit: 'Już na tym urządzeniu',
    fieldLastDoneAll: 'Ostatnio wykonano (opcjonalnie, dla wszystkich)',
    lastDoneAllHelp: 'Zostaw puste, jeśli nie wiadomo. Zadania bez daty mają status BRAK DATY, dopóki nie wykona ich wizyta.',
  },

  panels: {
    buildingSpoken: (name, unitText, counts) => `${name}. ${unitText}. ${counts}.`,
  },

  controls: {
    dateButtonHint: 'Otwiera wybór daty',
  },

  notifications: {
    channelName: 'Miesięczne podsumowanie trasy',
  },

  sharing: {
    exportVisits: 'Eksportuj dziennik wizyt',
    exportTasks: 'Eksportuj stan zadań',
    exportFindings: 'Eksportuj usterki',
    saveBackup: 'Zapisz kopię HoistLog',
  },
};

export default pl;
