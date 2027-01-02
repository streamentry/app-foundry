import type { Strings } from '../types.ts';

const word = (n: number, one: string, few: string, many: string): string => {
  const d = n % 10;
  const h = n % 100;
  if (d === 1 && h !== 11) return one;
  return d >= 2 && d <= 4 && (h < 12 || h > 14) ? few : many;
};
const plural = (n: number, one: string, few: string, many: string): string => `${n} ${word(n, one, few, many)}`;

const buildings = (n: number): string => plural(n, 'zgradu', 'zgrade', 'zgrada');
const units = (n: number): string => plural(n, 'uređaj', 'uređaja', 'uređaja');
const tasks = (n: number): string => plural(n, 'zadatak', 'zadatka', 'zadataka');
/** Accusative, as the object of a verb. */
const visitsAcc = (n: number): string => plural(n, 'posjet', 'posjeta', 'posjeta');
const findingsAcc = (n: number): string => plural(n, 'nedostatak', 'nedostatka', 'nedostataka');
const openFindings = (n: number): string => plural(n, 'otvoreni nedostatak', 'otvorena nedostatka', 'otvorenih nedostataka');

const MONTHS = [
  'siječanj', 'veljača', 'ožujak', 'travanj', 'svibanj', 'lipanj', 'srpanj', 'kolovoz', 'rujan', 'listopad', 'studeni', 'prosinac',
] as const;

const hr: Strings = {
  status: { overdue: 'KASNI', dueMonth: 'DOSPIJEVA OVAJ MJESEC', ok: 'OK', noDate: 'BEZ DATUMA' },
  statusShort: { overdue: 'KASNI', dueMonth: 'DOSPIJEVA', ok: 'OK', noDate: 'BEZ DATUMA' },
  statusSpoken: { overdue: 'Kasni', dueMonth: 'Dospijeva ovaj mjesec', ok: 'U redu', noDate: 'Bez datuma' },
  unitTypes: { traction: 'Vučni', hydraulic: 'Hidraulički', mrl: 'MRL', freight: 'Teretni', lula: 'LULA', escalator: 'Pokretne stube', other: 'Ostalo' },
  unitTypeCodes: { traction: 'TRC', hydraulic: 'HYD', mrl: 'MRL', freight: 'FRT', lula: 'LULA', escalator: 'ESC', other: 'OTH' },
  priorities: { low: 'Nizak', med: 'Srednji', high: 'Visok' },
  fieldNames: {
    'Building name': 'Naziv zgrade', Address: 'Adresa', 'Access notes': 'Napomene o pristupu', 'Unit designation': 'Oznaka uređaja',
    'Registry number': 'Evidencijski broj', Capacity: 'Nosivost', 'Floors served': 'Posluživani katovi', 'Task name': 'Naziv zadatka',
    'Work notes': 'Bilješke o radu', Finding: 'Nedostatak', Resolution: 'Rješenje', Backup: 'Sigurnosna kopija', Template: 'Predložak',
    Building: 'Zgrada', Unit: 'Uređaj', Task: 'Zadatak', Visit: 'Posjet', 'Completed task': 'Izvršeni zadatak',
  },
  collectionNames: { templates: 'predlošci', buildings: 'zgrade', units: 'uređaji', tasks: 'zadaci', visits: 'posjeti', findings: 'nedostaci' },
  errorMessages: {
    missingId: 'Nedostaje identifikator',
    unknownUnitType: 'Nepoznata vrsta uređaja',
    unknownPriority: 'Nepoznat prioritet',
    tooManyTasks: 'Previše zadataka u jednom posjetu',
    taskListedTwice: 'Zadatak je dvaput naveden u jednom posjetu',
    intervalFormat: 'Upišite interval u cijelim mjesecima, npr. 1, 12 ili 60',
    intervalRange: (min, max) => `Interval mora biti cijeli broj mjeseci od ${min} do ${max}`,
    resolutionNeeded: 'Prije zatvaranja opišite kako je nedostatak riješen',
    closeBeforeOpen: 'Nedostatak se ne može zatvoriti prije nego što je otvoren',
    resolutionNotClosed: 'Rješenje može imati samo zatvoren nedostatak',
    findingAlreadyClosed: 'Ovaj je nedostatak već zatvoren',
    dateFormat: 'Datum mora izgledati ovako: 2026-12-04',
    dateNotExist: 'Taj datum ne postoji',
    notABackup: 'Ova datoteka nije sigurnosna kopija HoistLoga',
    backupNewer: 'Ovu je kopiju izradila novija verzija HoistLoga',
    backupVersion: 'Ova verzija kopije nije podržana',
    backupTooLarge: 'Kopija je prevelika',
    backupIncomplete: 'Kopija je nepotpuna',
    backupUnitNoBuilding: 'Kopija sadrži uređaje zgrade koja nedostaje',
    backupTaskNoUnit: 'Kopija sadrži zadatke uređaja koji nedostaje',
    backupVisitNoUnit: 'Kopija sadrži posjete uređaja koji nedostaje',
    backupVisitWrongBuilding: 'Kopija sadrži posjete povezane s pogrešnom zgradom',
    backupVisitOtherTask: 'Kopija sadrži posjet sa zadatkom drugog uređaja',
    backupFindingNoUnit: 'Kopija sadrži nedostatke uređaja koji nedostaje',
    backupFindingWrongBuilding: 'Kopija sadrži nedostatke povezane s pogrešnom zgradom',
    backupFindingWrongVisit: 'Kopija sadrži nedostatak povezan s pogrešnim posjetom',
    backupDuplicate: (collection) => `Kopija sadrži duplikate: ${collection}`,
    backupFieldMissing: (key) => `U kopiji nedostaje polje ${key}`,
    backupFieldNotText: (key) => `Polje ${key} u kopiji nije tekst`,
    backupFieldNotNumber: (key) => `Polje ${key} u kopiji nije broj`,
    backupFieldNotBoolean: (key) => `Polje ${key} u kopiji nije true ni false`,
    fieldRequired: (field) => `Obavezno polje: ${field}`,
    fieldTooLong: (field, max) => `${field}: najveći broj znakova je ${max}`,
    recordNotValid: (field) => `${field}: neispravan podatak`,
    fileSharingUnavailable: 'Dijeljenje datoteka nije dostupno na ovom uređaju.',
    fileTooLarge: 'Ta je datoteka prevelika za sigurnosnu kopiju HoistLoga.',
    recordsCouldNotOpen: 'Zapisi se nisu mogli otvoriti.',
  },

  monthName: (key) => MONTHS[Number(key.slice(5, 7)) - 1] ?? '',
  describeDue: (state) => {
    if (state.nextDue === null || state.daysToDue === null) return 'Datum zadnje izvedbe nije upisan';
    const d = state.daysToDue;
    if (d < -1) return `Kasni ${plural(-d, 'dan', 'dana', 'dana')} (rok ${state.nextDue})`;
    if (d === -1) return `Kasni 1 dan (rok ${state.nextDue})`;
    if (d === 0) return `Rok je danas (${state.nextDue})`;
    if (d === 1) return `Rok je sutra (${state.nextDue})`;
    return `Rok ${state.nextDue}, za ${plural(d, 'dan', 'dana', 'dana')}`;
  },
  describeCounts: (c, unitCount) => {
    const parts: string[] = [];
    if (c.overdue > 0) parts.push(`kasni: ${c.overdue}`);
    if (c.dueMonth > 0) parts.push(`dospijeva ovaj mjesec: ${c.dueMonth}`);
    if (c.openFindings > 0) parts.push(openFindings(c.openFindings));
    if (c.noDate > 0) parts.push(`bez datuma: ${c.noDate}`);
    if (parts.length > 0) return parts.join(' · ');
    if (unitCount === 0) return 'Još nema uređaja';
    return c.ok > 0 ? 'Ovaj mjesec ništa ne dospijeva' : 'Još nema zadataka';
  },
  intervalText: (months) => {
    if (months === 1) return 'Svaki mjesec';
    if (months === 12) return 'Svake godine';
    if (months % 12 === 0) {
      const years = months / 12;
      return `${word(years, 'Svaku', 'Svake', 'Svakih')} ${plural(years, 'godinu', 'godine', 'godina')}`;
    }
    return `${word(months, 'Svaki', 'Svaka', 'Svakih')} ${plural(months, 'mjesec', 'mjeseca', 'mjeseci')}`;
  },
  unitCount: (n) => plural(n, 'uređaj', 'uređaja', 'uređaja'),
  summaryTitle: (month) => `HoistLog: ruta – ${month}`,
  summaryBody: (due, open, month) => (
    `Kasni ili dospijeva do kraja mjeseca (${month}): ${tasks(due)} · ${openFindings(open)}. Izračunato iz zapisa pri zadnjem otvaranju aplikacije.`
  ),
  unitSpoken: (designation, type, taskLines) => `${designation}, ${type}. ${taskLines.length === 0 ? 'Još nema zadataka' : taskLines.join('. ')}.`,
  taskSpoken: (name, status) => `${name}, ${status}`,

  common: {
    cancel: 'Odustani',
    close: 'Zatvori',
    clear: 'Očisti',
    clearField: (label) => `Očisti: ${label}`,
    dismissMessage: 'Zatvori poruku',
    delete: 'Obriši',
    editNamed: (name) => `Uredi: ${name}`,
    saveChanges: 'Spremi promjene',
    done: 'GOTOVO',
    notDone: 'NIJE GOTOVO',
    selected: 'ODABRANO',
    somethingWrong: 'Nešto je pošlo po zlu.',
    loadingRecords: 'Učitavanje zapisa',
    recordsNotOpened: (detail) => `Zapisi se nisu mogli otvoriti: ${detail}`,
    backToRoute: 'Natrag na rutu',
    buildingGone: 'Ove zgrade više nema u zapisima.',
    unitGone: 'Ovog uređaja više nema u zapisima.',
    findingGone: 'Ovog nedostatka više nema u zapisima.',
    buildingWord: 'Zgrada',
    unitWord: 'Uređaj',
    logVisit: 'Upiši posjet',
    chooseDate: 'Odaberite datum',
    notSet: 'nije postavljeno',
    opensDatePicker: 'Otvara odabir datuma',
    fieldValue: (label, value) => `${label}: ${value}`,
    version: (v) => `Verzija ${v}`,
  },

  titles: {
    route: 'Ruta',
    building: 'Zgrada',
    unit: 'Uređaj',
    task: 'Zadatak',
    addTasks: 'Dodaj zadatke',
    visit: 'Novi posjet',
    finding: 'Nedostatak',
    templates: 'Predlošci zadataka',
    template: 'Predložak',
    settings: 'Postavke',
  },

  route: {
    title: 'Ruta za ovaj mjesec',
    note: 'Uređaji sa zadacima koji kasne ili dospijevaju te otvoreni nedostaci, prema upisanim datumima.',
    reference: (date) => `HOISTLOG · ${date}`,
    overdue: 'kasni',
    dueThisMonth: 'ovaj mjesec',
    openFindings: 'otvoreni nedostaci',
    buildingsSection: 'Zgrade, najhitnije prve',
    emptyTitle: 'Dodajte prvu zgradu',
    emptyHint: 'Zatim njezine uređaje i ponavljajuće zadatke.',
    addFirstBuilding: 'Dodaj prvu zgradu',
    addBuilding: 'Dodaj zgradu',
    opensBuilding: 'Otvara zgradu',
  },

  building: {
    accessLine: (notes) => `Pristup: ${notes}`,
    addUnit: 'Dodaj uređaj',
    sectionUnits: 'Uređaji',
    emptyUnitsTitle: 'Dodajte prvi uređaj',
    emptyUnitsHint: 'Svako dizalo ili pokretne stube, zatim zadaci.',
    sectionFindings: 'Nedostaci',
    noFindings: 'Za ovu zgradu nema upisanih nedostataka.',
    sectionRecentVisits: 'Nedavni posjeti',
    noVisits: 'Još nema upisanih posjeta.',
    fieldName: 'Naziv zgrade',
    namePlaceholder: 'Naziv ili šifra lokacije',
    fieldAddress: 'Adresa',
    addressPlaceholder: 'Neobavezno',
    fieldAccessNotes: 'Napomene o pristupu',
    accessNotesPlaceholder: 'Koga pitati, gdje parkirati, koji ulaz',
    accessNotesHelp: 'Običan tekst. Ne spremajte ovdje šifre vrata ili sefova za ključeve.',
    saveBuilding: 'Spremi zgradu',
    saveFailed: 'Zgradu nije bilo moguće spremiti.',
    deleteThis: 'Obriši ovu zgradu',
    deleteAction: 'Obriši zgradu',
    deleteFailed: 'Zgradu nije bilo moguće obrisati.',
    deleteTitle: (name) => `Obrisati ${name}?`,
    deleteBody: (unitTotal, visits, findings) => (
      `Time brišete i ${units(unitTotal)} u zgradi, njihove zadatke, ${visitsAcc(visits)} i ${findingsAcc(findings)}. Ne može se poništiti.`
    ),
  },

  unit: {
    sectionTasks: 'Zadaci',
    emptyTasksTitle: 'Dodajte zadatke iz predložaka',
    emptyTasksHint: 'Ponavljajući zadaci s vašeg popisa. Intervale određujete vi.',
    addFromTemplates: 'Dodaj iz predložaka',
    addCustomTask: 'Dodaj vlastiti zadatak',
    sectionFindings: 'Nedostaci',
    noFindings: 'Za ovaj uređaj nema upisanih nedostataka.',
    sectionVisitHistory: 'Povijest posjeta',
    noVisits: 'Za ovaj uređaj još nema posjeta.',
    registry: (value) => `Ev. br. ${value}`,
    capacity: (value) => `Nosivost ${value}`,
    floors: (value) => `Katovi ${value}`,
    intervalLastDone: (interval, date) => `${interval} · zadnje ${date}`,
    taskRow: (name, interval, lastDone, due, status) => (
      `${name}. ${interval}. ${lastDone ? `Zadnje izvedeno ${lastDone}. ` : ''}${due}. ${status}.`
    ),
    editTaskHint: 'Uredi ovaj zadatak',
    fieldDesignation: 'Oznaka uređaja',
    designationPlaceholder: 'Dizalo 1, Teretno A, Stube N',
    fieldType: 'Vrsta',
    fieldRegistry: 'Službeni ili evidencijski broj',
    registryPlaceholder: 'Kako piše na uređaju, neobavezno',
    fieldCapacity: 'Nosivost',
    capacityPlaceholder: 'Npr. 1000 kg, neobavezno',
    fieldFloors: 'Posluživani katovi',
    floorsPlaceholder: 'Npr. prizemlje do 6, neobavezno',
    saveUnit: 'Spremi uređaj',
    saveFailed: 'Uređaj nije bilo moguće spremiti.',
    deleteThis: 'Obriši ovaj uređaj',
    deleteAction: 'Obriši uređaj',
    deleteFailed: 'Uređaj nije bilo moguće obrisati.',
    deleteTitle: (name) => `Obrisati ${name}?`,
    deleteBody: (taskTotal, visits, findings) => (
      `Time brišete i ${tasks(taskTotal)}, ${visitsAcc(visits)} i ${findingsAcc(findings)} ovog uređaja. Ne može se poništiti.`
    ),
    opensUnit: 'Otvara ovaj uređaj',
    noTasksShort: 'BEZ ZADATAKA',
    noTasksYet: 'Još nema zadataka',
    unitsInBuilding: 'Uređaji u ovoj zgradi',
  },

  visit: {
    save: 'Spremi posjet',
    saveFailed: 'Posjet nije bilo moguće spremiti.',
    chooseBuildingAndUnit: 'Odaberite zgradu i uređaj.',
    chooseVisitDate: 'Odaberite datum posjeta.',
    future: 'Upisujte posjete nakon što su obavljeni. Datum ne može biti u budućnosti.',
    nothingRecorded: 'Označite barem jedan zadatak, dodajte nedostatak ili bilješku ili uključite intervenciju.',
    sectionBuilding: 'Zgrada',
    addUnitFirst: 'Najprije dodajte uređaj u zgradu.',
    sectionUnit: 'Uređaj',
    fieldVisitDate: 'Datum posjeta',
    sectionTasksCompleted: 'Izvršeni zadaci',
    pickDueTasks: 'Odaberi dospjele zadatke',
    pickDueHint: (count) => `Označava kao gotove zadatke koji kasne ili dospijevaju: ${count}`,
    noTasks: 'Ovaj uređaj još nema zadataka. Možete upisati intervenciju, bilješku ili nedostatke.',
    taskDetail: (status, due) => `${status} · ${due}`,
    callback: 'Intervencija (neplanirani poziv)',
    fieldWorkNotes: 'Bilješke o radu',
    workNotesPlaceholder: 'Što ste radili, dijelovi, s kim ste razgovarali',
    callbackWord: 'INTERVENCIJA',
    noTasksDone: 'Nema izvršenih zadataka',
    visitSpoken: (date, unit, callback, done, notes) => (
      `${date}. ${unit}.${callback ? ' Intervencija.' : ''} ${done ? `Izvršeno: ${done}.` : 'Nema izvršenih zadataka.'} ${notes}`
    ),
    deleteTitle: 'Obrisati ovaj posjet?',
    deleteBody: (date) => `Posjet od ${date} bit će uklonjen iz dnevnika. Datumi zadataka se ne mijenjaju. Ne može se poništiti.`,
    deleteAction: 'Obriši posjet',
    deleteOn: (date) => `Obriši posjet od ${date}`,
  },

  finding: {
    chooseCloseDate: 'Odaberite datum zatvaranja.',
    closeDateFuture: 'Datum zatvaranja ne može biti u budućnosti.',
    saveFailed: 'Nedostatak nije bilo moguće spremiti.',
    deleteTitle: 'Obrisati ovaj nedostatak?',
    deleteBody: 'Uklanja se i iz povijesti. Ne može se poništiti.',
    deleteAction: 'Obriši nedostatak',
    deleteFailed: 'Nedostatak nije bilo moguće obrisati.',
    deleteThis: 'Obriši ovaj nedostatak',
    place: (building, unit) => `${building} · ${unit}`,
    openLine: (building, unit, openedOn) => `${building} · ${unit} · OTVOREN od ${openedOn}`,
    closedBanner: (closedOn) => `ZATVOREN ${closedOn}. Zatvoreni nedostaci ostaju u povijesti.`,
    closedMeta: (priority, openedOn, redTagged) => (
      `Prioritet: ${priority} · otvoren ${openedOn}${redTagged ? ' · crvena oznaka / izvan pogona (prema upisu)' : ''}`
    ),
    sectionFinding: 'Nedostatak',
    sectionResolution: 'Rješenje',
    sectionClose: 'Zatvori ovaj nedostatak',
    fieldFinding: 'Nedostatak',
    fieldPriority: 'Prioritet',
    redTaggedToggle: 'Crvena oznaka / izvan pogona',
    redTaggedHelp: 'Bilježi se kako opišete. HoistLog ne odlučuje je li uređaj siguran.',
    fieldClosedOn: 'Datum zatvaranja',
    fieldResolution: 'Rješenje',
    resolutionPlaceholder: 'Što je učinjeno za rješavanje',
    closeFinding: 'Zatvori nedostatak',
    closeFindingHint: 'Ostaje u povijesti s datumom i rješenjem',
    redTaggedWords: 'CRVENA OZNAKA / IZVAN POGONA (PREMA UPISU)',
    openWord: 'OTVOREN',
    closedWord: 'ZATVOREN',
    opensFinding: 'Otvara ovaj nedostatak',
    openedLine: (openedOn, closedOn) => `Otvoren ${openedOn}${closedOn ? ` · zatvoren ${closedOn}` : ''}`,
    findingSpoken: (unit, description, meta, openedOn) => `${unit}. ${description}. ${meta.toLowerCase()}. Otvoren ${openedOn}.`,
    draftSpoken: (priority, redTagged, description) => (
      `Nedostatak, prioritet: ${priority}${redTagged ? ', crvena oznaka ili izvan pogona prema upisu' : ''}. ${description}`
    ),
    newFindings: 'Novi nedostaci',
    draftPlaceholder: 'Što ste utvrdili',
    addThisFinding: 'Dodaj ovaj nedostatak',
    removeAction: 'Ukloni',
    removeFinding: (description) => `Ukloni nedostatak: ${description}`,
    draftNotValid: 'Ovaj nedostatak nije ispravan.',
  },

  settings: {
    sectionTemplates: 'Predlošci zadataka',
    templatesNote: 'Vaš popis naziva zadataka i intervala, koristi se pri dodavanju zadataka uređaju.',
    editTemplates: 'Uredi predloške zadataka',
    sectionReminder: 'Podsjetnik',
    monthlySummary: 'Mjesečni sažetak 1. u mjesecu',
    summaryHelp: 'Lokalna obavijest. Dopuštenje se traži tek kad je uključite.',
    summaryOn: 'Sažetak stiže 1. u mjesecu u 9:00, izračunat iz zapisa pri zadnjem otvaranju aplikacije.',
    summaryOff: 'Mjesečni sažetak je isključen.',
    notificationsOff: 'Obavijesti za HoistLog isključene su u postavkama sustava. Aplikacija radi jednako i bez njih.',
    sectionRecords: 'Vaši zapisi',
    recordsNote: 'Zapisi ostaju na ovom uređaju. Ne prenose se osim ako sami ne odaberete kamo poslati datoteku.',
    exportVisits: 'Izvezi posjete (CSV)',
    exportVisitsHint: 'Sprema dnevnik posjeta kao CSV datoteku',
    exportedVisits: (n) => `Izvezeno: ${visitsAcc(n)}.`,
    exportTasks: 'Izvezi zadatke (CSV)',
    exportTasksHint: 'Sprema stanje zadataka kao CSV datoteku',
    exportedTasks: (n) => `Izvezeno: ${tasks(n)}.`,
    exportFindings: 'Izvezi nedostatke (CSV)',
    exportedFindings: (n) => `Izvezeno: ${findingsAcc(n)}.`,
    saveBackup: 'Spremi kopiju',
    restoreBackup: 'Vrati iz kopije',
    deleteAllRecords: 'Obriši sve zapise',
    backupSummary: (c) => (
      `Ova kopija sadrži ${buildings(c.buildings)}, ${units(c.units)}, ${tasks(c.tasks)}, ${visitsAcc(c.visits)} i ${findingsAcc(c.findings)}. Sve što je sada u HoistLogu bit će zamijenjeno. Ne može se poništiti.`
    ),
    replaceTitle: 'Zamijeniti sve zapise?',
    replace: 'Zamijeni',
    restoreCancelled: 'Vraćanje otkazano. Ništa nije promijenjeno.',
    backupRestored: 'Kopija je vraćena.',
    deleteAllTitle: 'Obrisati sve zapise?',
    deleteAllBody: 'Sve zgrade, uređaji, zadaci, posjeti i nedostaci na ovom uređaju bit će uklonjeni, a predlošci zadataka vratit će se na početni popis. Datoteke izvezene ili spremljene drugdje ostaju.',
    continue: 'Nastavi',
    deleteEverythingTitle: 'Stvarno sve obrisati?',
    deleteEverythingBody: 'Ne može se poništiti. Najprije spremite kopiju ako bi vam zapisi još mogli trebati.',
    deleteEverything: 'Obriši sve',
    allDeleted: 'Svi su zapisi obrisani s ovog uređaja.',
    sectionAbout: 'O aplikaciji',
    aboutBody: 'HoistLog je osobna evidencija ruta, zadataka, posjeta i nedostataka koje upisujete. Intervali, nazivi zadataka i prioriteti su vaši; aplikacija samo računa datume. Nije alat za inspekciju, usklađenost s propisima ni sigurnost i ne zamjenjuje vaš program upravljanja održavanjem, propise vaše nadležnosti ni postupke poslodavca.',
    accessNotesNote: 'Napomene o pristupu običan su tekst. Ne spremajte u njih šifre vrata ili sefova za ključeve.',
    privacy: 'Privatnost',
    support: 'Podrška',
  },

  templates: {
    banner: 'Početni nazivi i intervali samo su polazište koje možete urediti. Svaki interval provjerite prema propisima svoje nadležnosti i programu upravljanja održavanjem.',
    intro: 'Predlošci su nazivi zadataka koje birate pri dodavanju zadataka uređaju. Izmjena predloška ne mijenja već dodane zadatke.',
    none: 'Još nema predložaka.',
    rowSpoken: (name, interval) => `${name}. ${interval}.`,
    editHint: 'Uredi ovaj predložak',
    addTemplate: 'Dodaj predložak',
    addStarters: 'Dodaj početne',
    addStartersHint: 'Vraća obrisane od šest početnih naziva',
    saveTemplate: 'Spremi predložak',
    saveFailed: 'Predložak nije bilo moguće spremiti.',
    deleteTitle: (name) => `Obrisati „${name}”?`,
    deleteBody: 'Zadaci već dodani uređajima ne mijenjaju se. Ne može se poništiti.',
    deleteAction: 'Obriši predložak',
    deleteFailed: 'Predložak nije bilo moguće obrisati.',
    deleteThis: 'Obriši ovaj predložak',
    intervalHelp: 'Vaš vlastiti interval. Provjerite ga prema propisima svoje nadležnosti i programu upravljanja održavanjem.',
  },

  tasks: {
    fieldName: 'Naziv zadatka',
    nameExample: 'Npr. Godišnje ispitivanje',
    taskNameExample: 'Npr. Mjesečni servisni posjet',
    fieldInterval: 'Interval u mjesecima',
    intervalPlaceholder: '1, 3, 12, 60',
    intervalPrompt: 'Upišite interval u mjesecima, npr. 1, 12 ili 60.',
    taskIntervalHelp: 'Postavite prema svom programu održavanja i propisima nadležnosti. Sljedeći rok je zadnja izvedba plus toliko mjeseci.',
    fieldLastDone: 'Zadnje izvedeno',
    lastDoneHelp: 'Ostavite prazno ako ne znate. Zadatak bez datuma prikazan je kao BEZ DATUMA dok ga posjet ne izvrši.',
    lastDoneFuture: 'Datum zadnje izvedbe ne može biti u budućnosti.',
    saveTask: 'Spremi zadatak',
    saveFailed: 'Zadatak nije bilo moguće spremiti.',
    deleteThis: 'Obriši ovaj zadatak',
    deleteTitle: (name) => `Obrisati „${name}”?`,
    deleteBody: 'Zadatak se uklanja s ovog uređaja. Prošli posjeti zadržavaju njegov naziv. Ne može se poništiti.',
    deleteAction: 'Obriši zadatak',
    deleteFailed: 'Zadatak nije bilo moguće obrisati.',
    addTasksLabel: (n) => (n ? `Dodaj ${tasks(n)}` : 'Dodaj zadatke'),
    chooseOneTask: 'Odaberite barem jedan zadatak.',
    pickerSaveFailed: 'Zadatke nije bilo moguće spremiti.',
    pickerIntro: (designation) => `${designation}. Intervali dolaze iz vaših predložaka i kasnije se mogu urediti na svakom zadatku.`,
    templatesEmpty: 'Popis predložaka je prazan. Dodajte predloške u Postavkama ili vlastiti zadatak ovom uređaju.',
    onUnitWord: 'DODANO',
    alreadyOnUnit: 'Već je na ovom uređaju',
    fieldLastDoneAll: 'Zadnje izvedeno (neobavezno, za sve)',
    lastDoneAllHelp: 'Ostavite prazno ako ne znate. Zadaci bez datuma prikazani su kao BEZ DATUMA dok ih posjet ne izvrši.',
  },

  panels: {
    buildingSpoken: (name, unitText, counts) => `${name}. ${unitText}. ${counts}.`,
  },

  controls: {
    dateButtonHint: 'Otvara odabir datuma',
  },

  notifications: {
    channelName: 'Mjesečni sažetak rute',
  },

  sharing: {
    exportVisits: 'Izvoz dnevnika posjeta',
    exportTasks: 'Izvoz stanja zadataka',
    exportFindings: 'Izvoz nedostataka',
    saveBackup: 'Spremi kopiju HoistLoga',
  },
};

export default hr;
