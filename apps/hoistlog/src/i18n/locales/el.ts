import type { Strings } from '../types.ts';

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

const buildings = (n: number): string => plural(n, 'κτίριο', 'κτίρια');
const units = (n: number): string => plural(n, 'μονάδα', 'μονάδες');
const tasks = (n: number): string => plural(n, 'εργασία', 'εργασίες');
const visits = (n: number): string => plural(n, 'επίσκεψη', 'επισκέψεις');
const findings = (n: number): string => plural(n, 'εύρημα', 'ευρήματα');
const openFindings = (n: number): string => plural(n, 'ανοιχτό εύρημα', 'ανοιχτά ευρήματα');

const MONTHS = [
  'Ιανουάριος', 'Φεβρουάριος', 'Μάρτιος', 'Απρίλιος', 'Μάιος', 'Ιούνιος', 'Ιούλιος', 'Αύγουστος', 'Σεπτέμβριος', 'Οκτώβριος',
  'Νοέμβριος', 'Δεκέμβριος',
] as const;

const el: Strings = {
  status: { overdue: 'ΕΚΠΡΟΘΕΣΜΟ', dueMonth: 'ΛΗΓΕΙ ΑΥΤΟΝ ΤΟΝ ΜΗΝΑ', ok: 'OK', noDate: 'ΧΩΡΙΣ ΗΜΕΡΟΜΗΝΙΑ' },
  statusShort: { overdue: 'ΛΗΓΜΕΝΟ', dueMonth: 'ΛΗΓΕΙ', ok: 'OK', noDate: 'ΧΩΡΙΣ ΗΜ.' },
  statusSpoken: { overdue: 'Εκπρόθεσμο', dueMonth: 'Λήγει αυτόν τον μήνα', ok: 'Εντάξει', noDate: 'Χωρίς ημερομηνία' },
  unitTypes: { traction: 'Έλξης', hydraulic: 'Υδραυλικός', mrl: 'MRL', freight: 'Φορτίων', lula: 'LULA', escalator: 'Κυλιόμενη σκάλα', other: 'Άλλο' },
  unitTypeCodes: { traction: 'TRC', hydraulic: 'HYD', mrl: 'MRL', freight: 'FRT', lula: 'LULA', escalator: 'ESC', other: 'OTH' },
  priorities: { low: 'Χαμηλή', med: 'Μέτρια', high: 'Υψηλή' },
  fieldNames: {
    'Building name': 'Όνομα κτιρίου', Address: 'Διεύθυνση', 'Access notes': 'Σημειώσεις πρόσβασης', 'Unit designation': 'Χαρακτηρισμός μονάδας',
    'Registry number': 'Αριθμός μητρώου', Capacity: 'Ανυψωτική ικανότητα', 'Floors served': 'Εξυπηρετούμενοι όροφοι', 'Task name': 'Όνομα εργασίας',
    'Work notes': 'Σημειώσεις εργασίας', Finding: 'Εύρημα', Resolution: 'Αποκατάσταση', Backup: 'Αντίγραφο ασφαλείας', Template: 'Πρότυπο',
    Building: 'Κτίριο', Unit: 'Μονάδα', Task: 'Εργασία', Visit: 'Επίσκεψη', 'Completed task': 'Ολοκληρωμένη εργασία',
  },
  collectionNames: { templates: 'πρότυπα', buildings: 'κτίρια', units: 'μονάδες', tasks: 'εργασίες', visits: 'επισκέψεις', findings: 'ευρήματα' },
  errorMessages: {
    missingId: 'Λείπει το αναγνωριστικό',
    unknownUnitType: 'Άγνωστος τύπος μονάδας',
    unknownPriority: 'Άγνωστη προτεραιότητα',
    tooManyTasks: 'Πάρα πολλές εργασίες σε μία επίσκεψη',
    taskListedTwice: 'Μια εργασία αναφέρεται δύο φορές σε μία επίσκεψη',
    intervalFormat: 'Δώστε το διάστημα σε ακέραιους μήνες, π.χ. 1, 12 ή 60',
    intervalRange: (min, max) => `Το διάστημα πρέπει να είναι ακέραιοι μήνες από ${min} έως ${max}`,
    resolutionNeeded: 'Περιγράψτε πώς αποκαταστάθηκε το εύρημα πριν το κλείσετε',
    closeBeforeOpen: 'Ένα εύρημα δεν μπορεί να κλείσει πριν ανοίξει',
    resolutionNotClosed: 'Μόνο κλειστό εύρημα μπορεί να έχει αποκατάσταση',
    findingAlreadyClosed: 'Το εύρημα είναι ήδη κλειστό',
    dateFormat: 'Η ημερομηνία πρέπει να έχει τη μορφή 2026-12-04',
    dateNotExist: 'Αυτή η ημερομηνία δεν υπάρχει',
    notABackup: 'Το αρχείο δεν είναι αντίγραφο ασφαλείας HoistLog',
    backupNewer: 'Το αντίγραφο έγινε από νεότερη έκδοση του HoistLog',
    backupVersion: 'Αυτή η έκδοση αντιγράφου δεν υποστηρίζεται',
    backupTooLarge: 'Το αντίγραφο είναι πολύ μεγάλο',
    backupIncomplete: 'Το αντίγραφο είναι ελλιπές',
    backupUnitNoBuilding: 'Το αντίγραφο έχει μονάδες κτιρίου που λείπει',
    backupTaskNoUnit: 'Το αντίγραφο έχει εργασίες μονάδας που λείπει',
    backupVisitNoUnit: 'Το αντίγραφο έχει επισκέψεις μονάδας που λείπει',
    backupVisitWrongBuilding: 'Το αντίγραφο έχει επισκέψεις συνδεδεμένες με λάθος κτίριο',
    backupVisitOtherTask: 'Το αντίγραφο έχει επίσκεψη με εργασία άλλης μονάδας',
    backupFindingNoUnit: 'Το αντίγραφο έχει ευρήματα μονάδας που λείπει',
    backupFindingWrongBuilding: 'Το αντίγραφο έχει ευρήματα συνδεδεμένα με λάθος κτίριο',
    backupFindingWrongVisit: 'Το αντίγραφο έχει εύρημα συνδεδεμένο με λάθος επίσκεψη',
    backupDuplicate: (collection) => `Το αντίγραφο έχει διπλότυπα: ${collection}`,
    backupFieldMissing: (key) => `Λείπει το πεδίο ${key} από το αντίγραφο`,
    backupFieldNotText: (key) => `Το πεδίο ${key} του αντιγράφου δεν είναι κείμενο`,
    backupFieldNotNumber: (key) => `Το πεδίο ${key} του αντιγράφου δεν είναι αριθμός`,
    backupFieldNotBoolean: (key) => `Το πεδίο ${key} του αντιγράφου δεν είναι true ή false`,
    fieldRequired: (field) => `Υποχρεωτικό πεδίο: ${field}`,
    fieldTooLong: (field, max) => `${field}: μέγιστος αριθμός χαρακτήρων ${max}`,
    recordNotValid: (field) => `${field}: μη έγκυρα δεδομένα`,
    fileSharingUnavailable: 'Η κοινοποίηση αρχείων δεν είναι διαθέσιμη σε αυτή τη συσκευή.',
    fileTooLarge: 'Το αρχείο είναι πολύ μεγάλο για αντίγραφο του HoistLog.',
    recordsCouldNotOpen: 'Δεν ήταν δυνατό το άνοιγμα των εγγραφών.',
  },

  monthName: (key) => MONTHS[Number(key.slice(5, 7)) - 1] ?? '',
  describeDue: (state) => {
    if (state.nextDue === null || state.daysToDue === null) return 'Δεν έχει καταχωριστεί ημερομηνία τελευταίας εκτέλεσης';
    const d = state.daysToDue;
    if (d < -1) return `Εκπρόθεσμο κατά ${-d} ημέρες (λήξη ${state.nextDue})`;
    if (d === -1) return `Εκπρόθεσμο κατά 1 ημέρα (λήξη ${state.nextDue})`;
    if (d === 0) return `Λήγει σήμερα (${state.nextDue})`;
    if (d === 1) return `Λήγει αύριο (${state.nextDue})`;
    return `Λήγει ${state.nextDue}, σε ${d} ημέρες`;
  },
  describeCounts: (c, unitCount) => {
    const parts: string[] = [];
    if (c.overdue > 0) parts.push(`εκπρόθεσμες: ${c.overdue}`);
    if (c.dueMonth > 0) parts.push(`λήγουν αυτόν τον μήνα: ${c.dueMonth}`);
    if (c.openFindings > 0) parts.push(openFindings(c.openFindings));
    if (c.noDate > 0) parts.push(`χωρίς ημερομηνία: ${c.noDate}`);
    if (parts.length > 0) return parts.join(' · ');
    if (unitCount === 0) return 'Δεν υπάρχουν μονάδες';
    return c.ok > 0 ? 'Τίποτα δεν λήγει αυτόν τον μήνα' : 'Δεν υπάρχουν εργασίες';
  },
  intervalText: (months) => (
    months === 1 ? 'Κάθε μήνα' : months === 12 ? 'Κάθε χρόνο' : months % 12 === 0 ? `Κάθε ${months / 12} χρόνια` : `Κάθε ${months} μήνες`
  ),
  unitCount: (n) => units(n),
  summaryTitle: (month) => `HoistLog: διαδρομή – ${month}`,
  summaryBody: (due, open, month) => (
    `Εκπρόθεσμες ή με λήξη ως το τέλος του μήνα (${month}): ${tasks(due)} · ${openFindings(open)}. Υπολογίστηκε από τις εγγραφές σας στο τελευταίο άνοιγμα της εφαρμογής.`
  ),
  unitSpoken: (designation, type, taskLines) => `${designation}, ${type}. ${taskLines.length === 0 ? 'Δεν υπάρχουν εργασίες' : taskLines.join('. ')}.`,
  taskSpoken: (name, status) => `${name}, ${status}`,

  common: {
    cancel: 'Ακύρωση',
    close: 'Κλείσιμο',
    clear: 'Απαλοιφή',
    clearField: (label) => `Απαλοιφή: ${label}`,
    dismissMessage: 'Κλείσιμο μηνύματος',
    delete: 'Διαγραφή',
    editNamed: (name) => `Επεξεργασία: ${name}`,
    saveChanges: 'Αποθήκευση αλλαγών',
    done: 'ΕΓΙΝΕ',
    notDone: 'ΔΕΝ ΕΓΙΝΕ',
    selected: 'ΕΠΙΛΕΓΜΕΝΟ',
    somethingWrong: 'Κάτι πήγε στραβά.',
    loadingRecords: 'Φόρτωση εγγραφών',
    recordsNotOpened: (detail) => `Δεν ήταν δυνατό το άνοιγμα των εγγραφών: ${detail}`,
    backToRoute: 'Πίσω στη διαδρομή',
    buildingGone: 'Το κτίριο δεν υπάρχει πια στις εγγραφές σας.',
    unitGone: 'Η μονάδα δεν υπάρχει πια στις εγγραφές σας.',
    findingGone: 'Το εύρημα δεν υπάρχει πια στις εγγραφές σας.',
    buildingWord: 'Κτίριο',
    unitWord: 'Μονάδα',
    logVisit: 'Καταγραφή επίσκεψης',
    chooseDate: 'Επιλέξτε ημερομηνία',
    notSet: 'δεν έχει οριστεί',
    opensDatePicker: 'Ανοίγει την επιλογή ημερομηνίας',
    fieldValue: (label, value) => `${label}: ${value}`,
    version: (v) => `Έκδοση ${v}`,
  },

  titles: {
    route: 'Διαδρομή',
    building: 'Κτίριο',
    unit: 'Μονάδα',
    task: 'Εργασία',
    addTasks: 'Προσθήκη εργασιών',
    visit: 'Νέα επίσκεψη',
    finding: 'Εύρημα',
    templates: 'Πρότυπα εργασιών',
    template: 'Πρότυπο',
    settings: 'Ρυθμίσεις',
  },

  route: {
    title: 'Διαδρομή του μήνα',
    note: 'Μονάδες με εκπρόθεσμες ή ληξιπρόθεσμες εργασίες και ανοιχτά ευρήματα, από τις ημερομηνίες που δίνετε.',
    reference: (date) => `HOISTLOG · ${date}`,
    overdue: 'εκπρόθεσμες',
    dueThisMonth: 'λήγουν αυτόν τον μήνα',
    openFindings: 'ανοιχτά ευρήματα',
    buildingsSection: 'Κτίρια, πρώτα τα επείγοντα',
    emptyTitle: 'Προσθέστε το πρώτο κτίριο',
    emptyHint: 'Έπειτα τις μονάδες και τις επαναλαμβανόμενες εργασίες τους.',
    addFirstBuilding: 'Προσθήκη πρώτου κτιρίου',
    addBuilding: 'Προσθήκη κτιρίου',
    opensBuilding: 'Ανοίγει το κτίριο',
  },

  building: {
    accessLine: (notes) => `Πρόσβαση: ${notes}`,
    addUnit: 'Προσθήκη μονάδας',
    sectionUnits: 'Μονάδες',
    emptyUnitsTitle: 'Προσθέστε την πρώτη μονάδα',
    emptyUnitsHint: 'Κάθε ανελκυστήρα ή κυλιόμενη σκάλα, έπειτα τις εργασίες.',
    sectionFindings: 'Ευρήματα',
    noFindings: 'Δεν υπάρχουν ευρήματα για αυτό το κτίριο.',
    sectionRecentVisits: 'Πρόσφατες επισκέψεις',
    noVisits: 'Δεν υπάρχουν επισκέψεις ακόμη.',
    fieldName: 'Όνομα κτιρίου',
    namePlaceholder: 'Όνομα ή κωδικός χώρου',
    fieldAddress: 'Διεύθυνση',
    addressPlaceholder: 'Προαιρετικό',
    fieldAccessNotes: 'Σημειώσεις πρόσβασης',
    accessNotesPlaceholder: 'Ποιον να ρωτήσετε, πού να παρκάρετε, ποια είσοδος',
    accessNotesHelp: 'Απλό κείμενο. Μην αποθηκεύετε εδώ κωδικούς πόρτας ή κλειδοθήκης.',
    saveBuilding: 'Αποθήκευση κτιρίου',
    saveFailed: 'Δεν ήταν δυνατή η αποθήκευση του κτιρίου.',
    deleteThis: 'Διαγραφή αυτού του κτιρίου',
    deleteAction: 'Διαγραφή κτιρίου',
    deleteFailed: 'Δεν ήταν δυνατή η διαγραφή του κτιρίου.',
    deleteTitle: (name) => `Διαγραφή: ${name};`,
    deleteBody: (unitTotal, visitTotal, findingTotal) => (
      `Θα διαγραφούν επίσης: ${units(unitTotal)} με τις εργασίες τους, ${visits(visitTotal)} και ${findings(findingTotal)}. Δεν αναιρείται.`
    ),
  },

  unit: {
    sectionTasks: 'Εργασίες',
    emptyTasksTitle: 'Προσθέστε εργασίες από πρότυπα',
    emptyTasksHint: 'Επαναλαμβανόμενες εργασίες από τη λίστα σας. Τα διαστήματα τα ορίζετε εσείς.',
    addFromTemplates: 'Προσθήκη από πρότυπα',
    addCustomTask: 'Προσαρμοσμένη εργασία',
    sectionFindings: 'Ευρήματα',
    noFindings: 'Δεν υπάρχουν ευρήματα για αυτή τη μονάδα.',
    sectionVisitHistory: 'Ιστορικό επισκέψεων',
    noVisits: 'Δεν υπάρχουν επισκέψεις για αυτή τη μονάδα.',
    registry: (value) => `Αρ. μητρώου ${value}`,
    capacity: (value) => `Ικανότητα ${value}`,
    floors: (value) => `Όροφοι ${value}`,
    intervalLastDone: (interval, date) => `${interval} · τελευταία ${date}`,
    taskRow: (name, interval, lastDone, due, status) => (
      `${name}. ${interval}. ${lastDone ? `Τελευταία εκτέλεση ${lastDone}. ` : ''}${due}. ${status}.`
    ),
    editTaskHint: 'Επεξεργασία εργασίας',
    fieldDesignation: 'Χαρακτηρισμός μονάδας',
    designationPlaceholder: 'Θάλαμος 1, Φορτίων Α, Σκάλα Β',
    fieldType: 'Τύπος',
    fieldRegistry: 'Κρατικός αριθμός ή αριθμός μητρώου',
    registryPlaceholder: 'Όπως αναγράφεται στη μονάδα, προαιρετικό',
    fieldCapacity: 'Ανυψωτική ικανότητα',
    capacityPlaceholder: 'Π.χ. 1000 kg, προαιρετικό',
    fieldFloors: 'Εξυπηρετούμενοι όροφοι',
    floorsPlaceholder: 'Π.χ. ισόγειο έως 6, προαιρετικό',
    saveUnit: 'Αποθήκευση μονάδας',
    saveFailed: 'Δεν ήταν δυνατή η αποθήκευση της μονάδας.',
    deleteThis: 'Διαγραφή αυτής της μονάδας',
    deleteAction: 'Διαγραφή μονάδας',
    deleteFailed: 'Δεν ήταν δυνατή η διαγραφή της μονάδας.',
    deleteTitle: (name) => `Διαγραφή: ${name};`,
    deleteBody: (taskTotal, visitTotal, findingTotal) => (
      `Θα διαγραφούν επίσης: ${tasks(taskTotal)}, ${visits(visitTotal)} και ${findings(findingTotal)}. Δεν αναιρείται.`
    ),
    opensUnit: 'Ανοίγει τη μονάδα',
    noTasksShort: 'ΧΩΡΙΣ ΕΡΓΑΣΙΕΣ',
    noTasksYet: 'Δεν υπάρχουν εργασίες',
    unitsInBuilding: 'Μονάδες σε αυτό το κτίριο',
  },

  visit: {
    save: 'Αποθήκευση επίσκεψης',
    saveFailed: 'Δεν ήταν δυνατή η αποθήκευση της επίσκεψης.',
    chooseBuildingAndUnit: 'Επιλέξτε κτίριο και μονάδα.',
    chooseVisitDate: 'Επιλέξτε ημερομηνία επίσκεψης.',
    future: 'Καταγράφετε τις επισκέψεις αφού γίνουν. Η ημερομηνία δεν μπορεί να είναι μελλοντική.',
    nothingRecorded: 'Σημειώστε τουλάχιστον μία εργασία, προσθέστε εύρημα ή σημείωση ή ενεργοποιήστε την κλήση βλάβης.',
    sectionBuilding: 'Κτίριο',
    addUnitFirst: 'Προσθέστε πρώτα μια μονάδα σε κτίριο.',
    sectionUnit: 'Μονάδα',
    fieldVisitDate: 'Ημερομηνία επίσκεψης',
    sectionTasksCompleted: 'Ολοκληρωμένες εργασίες',
    pickDueTasks: 'Επιλογή ληξιπρόθεσμων',
    pickDueHint: (count) => `Σημειώνει ως ολοκληρωμένες τις εκπρόθεσμες ή ληξιπρόθεσμες εργασίες: ${count}`,
    noTasks: 'Η μονάδα δεν έχει ακόμη εργασίες. Μπορείτε να καταγράψετε κλήση, σημείωση ή ευρήματα.',
    taskDetail: (status, due) => `${status} · ${due}`,
    callback: 'Κλήση βλάβης (μη προγραμματισμένη)',
    fieldWorkNotes: 'Σημειώσεις εργασίας',
    workNotesPlaceholder: 'Τι κάνατε, ανταλλακτικά, με ποιον μιλήσατε',
    callbackWord: 'ΚΛΗΣΗ',
    noTasksDone: 'Καμία ολοκληρωμένη εργασία',
    visitSpoken: (date, unit, callback, done, notes) => (
      `${date}. ${unit}.${callback ? ' Κλήση βλάβης.' : ''} ${done ? `Ολοκληρώθηκαν: ${done}.` : 'Καμία ολοκληρωμένη εργασία.'} ${notes}`
    ),
    deleteTitle: 'Διαγραφή της επίσκεψης;',
    deleteBody: (date) => `Η επίσκεψη της ${date} θα αφαιρεθεί από το ημερολόγιο. Οι ημερομηνίες εργασιών δεν αλλάζουν. Δεν αναιρείται.`,
    deleteAction: 'Διαγραφή επίσκεψης',
    deleteOn: (date) => `Διαγραφή επίσκεψης της ${date}`,
  },

  finding: {
    chooseCloseDate: 'Επιλέξτε ημερομηνία κλεισίματος.',
    closeDateFuture: 'Η ημερομηνία κλεισίματος δεν μπορεί να είναι μελλοντική.',
    saveFailed: 'Δεν ήταν δυνατή η αποθήκευση του ευρήματος.',
    deleteTitle: 'Διαγραφή του ευρήματος;',
    deleteBody: 'Αφαιρείται και από το ιστορικό. Δεν αναιρείται.',
    deleteAction: 'Διαγραφή ευρήματος',
    deleteFailed: 'Δεν ήταν δυνατή η διαγραφή του ευρήματος.',
    deleteThis: 'Διαγραφή αυτού του ευρήματος',
    place: (building, unit) => `${building} · ${unit}`,
    openLine: (building, unit, openedOn) => `${building} · ${unit} · ΑΝΟΙΧΤΟ από ${openedOn}`,
    closedBanner: (closedOn) => `ΚΛΕΙΣΤΟ ${closedOn}. Τα κλειστά ευρήματα μένουν στο ιστορικό.`,
    closedMeta: (priority, openedOn, redTagged) => (
      `Προτεραιότητα: ${priority} · άνοιξε ${openedOn}${redTagged ? ' · κόκκινη ετικέτα / εκτός λειτουργίας (όπως καταγράφηκε)' : ''}`
    ),
    sectionFinding: 'Εύρημα',
    sectionResolution: 'Αποκατάσταση',
    sectionClose: 'Κλείσιμο ευρήματος',
    fieldFinding: 'Εύρημα',
    fieldPriority: 'Προτεραιότητα',
    redTaggedToggle: 'Κόκκινη ετικέτα / εκτός λειτουργίας',
    redTaggedHelp: 'Καταγράφεται όπως το περιγράφετε. Το HoistLog δεν κρίνει αν μια μονάδα είναι ασφαλής.',
    fieldClosedOn: 'Έκλεισε στις',
    fieldResolution: 'Αποκατάσταση',
    resolutionPlaceholder: 'Τι έγινε για την αποκατάσταση',
    closeFinding: 'Κλείσιμο ευρήματος',
    closeFindingHint: 'Μένει στο ιστορικό με ημερομηνία και αποκατάσταση',
    redTaggedWords: 'ΚΟΚΚΙΝΗ ΕΤΙΚΕΤΑ / ΕΚΤΟΣ ΛΕΙΤΟΥΡΓΙΑΣ (ΟΠΩΣ ΚΑΤΑΓΡΑΦΗΚΕ)',
    openWord: 'ΑΝΟΙΧΤΟ',
    closedWord: 'ΚΛΕΙΣΤΟ',
    opensFinding: 'Ανοίγει το εύρημα',
    openedLine: (openedOn, closedOn) => `Άνοιξε ${openedOn}${closedOn ? ` · έκλεισε ${closedOn}` : ''}`,
    findingSpoken: (unit, description, meta, openedOn) => `${unit}. ${description}. ${meta.toLowerCase()}. Άνοιξε ${openedOn}.`,
    draftSpoken: (priority, redTagged, description) => (
      `Εύρημα, προτεραιότητα: ${priority}${redTagged ? ', κόκκινη ετικέτα ή εκτός λειτουργίας όπως καταγράφηκε' : ''}. ${description}`
    ),
    newFindings: 'Νέα ευρήματα',
    draftPlaceholder: 'Τι βρήκατε',
    addThisFinding: 'Προσθήκη ευρήματος',
    removeAction: 'Αφαίρεση',
    removeFinding: (description) => `Αφαίρεση ευρήματος: ${description}`,
    draftNotValid: 'Το εύρημα δεν είναι έγκυρο.',
  },

  settings: {
    sectionTemplates: 'Πρότυπα εργασιών',
    templatesNote: 'Η λίστα σας με ονόματα και διαστήματα εργασιών, για την προσθήκη εργασιών σε μονάδες.',
    editTemplates: 'Επεξεργασία προτύπων',
    sectionReminder: 'Υπενθύμιση',
    monthlySummary: 'Μηνιαία σύνοψη την 1η',
    summaryHelp: 'Τοπική γνωστοποίηση. Η άδεια ζητείται μόνο όταν την ενεργοποιήσετε.',
    summaryOn: 'Θα λαμβάνετε σύνοψη την 1η κάθε μήνα στις 9:00, υπολογισμένη από τις εγγραφές σας στο τελευταίο άνοιγμα της εφαρμογής.',
    summaryOff: 'Η μηνιαία σύνοψη είναι ανενεργή.',
    notificationsOff: 'Οι γνωστοποιήσεις του HoistLog είναι ανενεργές στις ρυθμίσεις συστήματος. Η εφαρμογή λειτουργεί το ίδιο χωρίς αυτές.',
    sectionRecords: 'Οι εγγραφές σας',
    recordsNote: 'Οι εγγραφές μένουν στη συσκευή. Δεν μεταφορτώνονται, εκτός αν επιλέξετε πού θα σταλεί ένα αρχείο.',
    exportVisits: 'Εξαγωγή επισκέψεων CSV',
    exportVisitsHint: 'Αποθηκεύει το ημερολόγιο επισκέψεων ως αρχείο CSV',
    exportedVisits: (n) => `Εξαγωγή: ${visits(n)}.`,
    exportTasks: 'Εξαγωγή εργασιών CSV',
    exportTasksHint: 'Αποθηκεύει την κατάσταση εργασιών ως αρχείο CSV',
    exportedTasks: (n) => `Εξαγωγή: ${tasks(n)}.`,
    exportFindings: 'Εξαγωγή ευρημάτων (CSV)',
    exportedFindings: (n) => `Εξαγωγή: ${findings(n)}.`,
    saveBackup: 'Αποθήκευση αντιγράφου',
    restoreBackup: 'Επαναφορά από αντίγραφο',
    deleteAllRecords: 'Διαγραφή όλων των εγγραφών',
    backupSummary: (c) => (
      `Το αντίγραφο έχει ${buildings(c.buildings)}, ${units(c.units)}, ${tasks(c.tasks)}, ${visits(c.visits)} και ${findings(c.findings)}. Όλα όσα υπάρχουν τώρα στο HoistLog θα αντικατασταθούν. Δεν αναιρείται.`
    ),
    replaceTitle: 'Αντικατάσταση όλων των εγγραφών;',
    replace: 'Αντικατάσταση',
    restoreCancelled: 'Η επαναφορά ακυρώθηκε. Δεν άλλαξε τίποτα.',
    backupRestored: 'Το αντίγραφο επαναφέρθηκε.',
    deleteAllTitle: 'Διαγραφή όλων των εγγραφών;',
    deleteAllBody: 'Όλα τα κτίρια, οι μονάδες, οι εργασίες, οι επισκέψεις και τα ευρήματα στη συσκευή θα αφαιρεθούν και τα πρότυπα θα επανέλθουν στην αρχική λίστα. Αρχεία που εξαγάγατε ή αποθηκεύσατε αλλού δεν επηρεάζονται.',
    continue: 'Συνέχεια',
    deleteEverythingTitle: 'Σίγουρα διαγραφή όλων;',
    deleteEverythingBody: 'Δεν αναιρείται. Αποθηκεύστε πρώτα αντίγραφο αν ίσως χρειαστείτε ξανά τις εγγραφές.',
    deleteEverything: 'Διαγραφή όλων',
    allDeleted: 'Όλες οι εγγραφές διαγράφηκαν από τη συσκευή.',
    sectionAbout: 'Πληροφορίες',
    aboutBody: 'Το HoistLog είναι προσωπικό αρχείο των διαδρομών, εργασιών, επισκέψεων και ευρημάτων που καταχωρίζετε. Τα διαστήματα, τα ονόματα εργασιών και οι προτεραιότητες είναι δικά σας· η εφαρμογή μόνο υπολογίζει ημερομηνίες. Δεν είναι εργαλείο επιθεώρησης, συμμόρφωσης με κανονισμούς ή ασφάλειας και δεν αντικαθιστά το πρόγραμμα ελέγχου συντήρησής σας, τους κανόνες της δικαιοδοσίας σας ή τις διαδικασίες του εργοδότη σας.',
    accessNotesNote: 'Οι σημειώσεις πρόσβασης είναι απλό κείμενο. Μην αποθηκεύετε σε αυτές κωδικούς πόρτας ή κλειδοθήκης.',
    privacy: 'Απόρρητο',
    support: 'Υποστήριξη',
  },

  templates: {
    banner: 'Τα αρχικά ονόματα και διαστήματα είναι επεξεργάσιμες αφετηρίες. Επιβεβαιώστε κάθε διάστημα με τη δικαιοδοσία σας και το πρόγραμμα ελέγχου συντήρησής σας.',
    intro: 'Τα πρότυπα είναι τα ονόματα εργασιών από τα οποία επιλέγετε όταν προσθέτετε εργασίες σε μονάδα. Η αλλαγή τους δεν αλλάζει εργασίες που υπάρχουν ήδη.',
    none: 'Δεν υπάρχουν πρότυπα ακόμη.',
    rowSpoken: (name, interval) => `${name}. ${interval}.`,
    editHint: 'Επεξεργασία προτύπου',
    addTemplate: 'Προσθήκη προτύπου',
    addStarters: 'Προσθήκη αρχικών',
    addStartersHint: 'Επαναφέρει όσα από τα έξι αρχικά ονόματα διαγράψατε',
    saveTemplate: 'Αποθήκευση προτύπου',
    saveFailed: 'Δεν ήταν δυνατή η αποθήκευση του προτύπου.',
    deleteTitle: (name) => `Διαγραφή «${name}»;`,
    deleteBody: 'Οι εργασίες που υπάρχουν ήδη σε μονάδες δεν αλλάζουν. Δεν αναιρείται.',
    deleteAction: 'Διαγραφή προτύπου',
    deleteFailed: 'Δεν ήταν δυνατή η διαγραφή του προτύπου.',
    deleteThis: 'Διαγραφή αυτού του προτύπου',
    intervalHelp: 'Δικό σας διάστημα. Επιβεβαιώστε το με τη δικαιοδοσία σας και το πρόγραμμα ελέγχου συντήρησής σας.',
  },

  tasks: {
    fieldName: 'Όνομα εργασίας',
    nameExample: 'Π.χ. Ετήσια δοκιμή',
    taskNameExample: 'Π.χ. Μηνιαία επίσκεψη συντήρησης',
    fieldInterval: 'Διάστημα σε μήνες',
    intervalPlaceholder: '1, 3, 12, 60',
    intervalPrompt: 'Δώστε το διάστημα σε μήνες, π.χ. 1, 12 ή 60.',
    taskIntervalHelp: 'Ορίστε το από το δικό σας πρόγραμμα συντήρησης και τη δικαιοδοσία σας. Η επόμενη λήξη είναι η τελευταία εκτέλεση συν τόσοι μήνες.',
    fieldLastDone: 'Τελευταία εκτέλεση',
    lastDoneHelp: 'Αφήστε κενό αν δεν είναι γνωστό. Εργασία χωρίς ημερομηνία εμφανίζεται ως ΧΩΡΙΣ ΗΜΕΡΟΜΗΝΙΑ μέχρι να την ολοκληρώσει μια επίσκεψη.',
    lastDoneFuture: 'Η ημερομηνία τελευταίας εκτέλεσης δεν μπορεί να είναι μελλοντική.',
    saveTask: 'Αποθήκευση εργασίας',
    saveFailed: 'Δεν ήταν δυνατή η αποθήκευση της εργασίας.',
    deleteThis: 'Διαγραφή αυτής της εργασίας',
    deleteTitle: (name) => `Διαγραφή «${name}»;`,
    deleteBody: 'Η εργασία αφαιρείται από τη μονάδα. Οι παλιές επισκέψεις κρατούν το όνομά της. Δεν αναιρείται.',
    deleteAction: 'Διαγραφή εργασίας',
    deleteFailed: 'Δεν ήταν δυνατή η διαγραφή της εργασίας.',
    addTasksLabel: (n) => (n ? `Προσθήκη ${plural(n, 'εργασίας', 'εργασιών')}` : 'Προσθήκη εργασιών'),
    chooseOneTask: 'Επιλέξτε τουλάχιστον μία εργασία.',
    pickerSaveFailed: 'Δεν ήταν δυνατή η αποθήκευση των εργασιών.',
    pickerIntro: (designation) => `${designation}. Τα διαστήματα προέρχονται από τα πρότυπά σας και αλλάζουν αργότερα σε κάθε εργασία.`,
    templatesEmpty: 'Η λίστα προτύπων είναι κενή. Προσθέστε πρότυπα στις Ρυθμίσεις ή μια προσαρμοσμένη εργασία στη μονάδα.',
    onUnitWord: 'ΥΠΑΡΧΕΙ',
    alreadyOnUnit: 'Υπάρχει ήδη στη μονάδα',
    fieldLastDoneAll: 'Τελευταία εκτέλεση (προαιρετικό, για όλες)',
    lastDoneAllHelp: 'Αφήστε κενό αν δεν είναι γνωστό. Εργασίες χωρίς ημερομηνία εμφανίζονται ως ΧΩΡΙΣ ΗΜΕΡΟΜΗΝΙΑ μέχρι να τις ολοκληρώσει μια επίσκεψη.',
  },

  panels: {
    buildingSpoken: (name, unitText, counts) => `${name}. ${unitText}. ${counts}.`,
  },

  controls: {
    dateButtonHint: 'Ανοίγει την επιλογή ημερομηνίας',
  },

  notifications: {
    channelName: 'Μηνιαία σύνοψη διαδρομής',
  },

  sharing: {
    exportVisits: 'Εξαγωγή ημερολογίου επισκέψεων',
    exportTasks: 'Εξαγωγή κατάστασης εργασιών',
    exportFindings: 'Εξαγωγή ευρημάτων',
    saveBackup: 'Αποθήκευση αντιγράφου HoistLog',
  },
};

export default el;
