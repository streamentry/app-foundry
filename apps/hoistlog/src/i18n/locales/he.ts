import type { Strings } from '../types.ts';

/** "ביקור אחד" or "3 ביקורים": the singular is a whole phrase, so each noun keeps its own gender. */
const plural = (n: number, one: string, many: string): string => (n === 1 ? one : `${n} ${many}`);

const units = (n: number): string => plural(n, 'יחידה אחת', 'יחידות');
const tasks = (n: number): string => plural(n, 'משימה אחת', 'משימות');
const visits = (n: number): string => plural(n, 'ביקור אחד', 'ביקורים');
const findings = (n: number): string => plural(n, 'ממצא אחד', 'ממצאים');
const openFindings = (n: number): string => plural(n, 'ממצא פתוח אחד', 'ממצאים פתוחים');
const buildings = (n: number): string => plural(n, 'בניין אחד', 'בניינים');
const days = (n: number): string => (n === 2 ? 'יומיים' : plural(n, 'יום אחד', 'ימים'));

const MONTHS = [
  'ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר',
] as const;

const he: Strings = {
  status: { overdue: 'באיחור', dueMonth: 'לביצוע החודש', ok: 'בסדר', noDate: 'בלי תאריך' },
  statusShort: { overdue: 'באיחור', dueMonth: 'לביצוע', ok: 'בסדר', noDate: 'בלי תאריך' },
  statusSpoken: { overdue: 'באיחור', dueMonth: 'לביצוע החודש', ok: 'בסדר', noDate: 'אין תאריך' },
  unitTypes: { traction: 'כבלים', hydraulic: 'הידראולית', mrl: 'MRL', freight: 'משא', lula: 'LULA', escalator: 'דרגנוע', other: 'אחר' },
  unitTypeCodes: { traction: 'TRC', hydraulic: 'HYD', mrl: 'MRL', freight: 'FRT', lula: 'LULA', escalator: 'ESC', other: 'OTH' },
  priorities: { low: 'נמוכה', med: 'בינונית', high: 'גבוהה' },
  fieldNames: {
    'Building name': 'שם הבניין', Address: 'כתובת', 'Access notes': 'הנחיות גישה', 'Unit designation': 'כינוי היחידה',
    'Registry number': 'מספר רישום', Capacity: 'עומס', 'Floors served': 'קומות בשירות', 'Task name': 'שם המשימה',
    'Work notes': 'הערות עבודה', Finding: 'ממצא', Resolution: 'טיפול', Backup: 'גיבוי', Template: 'תבנית',
    Building: 'בניין', Unit: 'יחידה', Task: 'משימה', Visit: 'ביקור', 'Completed task': 'משימה שבוצעה',
  },
  collectionNames: { templates: 'תבניות', buildings: 'בניינים', units: 'יחידות', tasks: 'משימות', visits: 'ביקורים', findings: 'ממצאים' },
  errorMessages: {
    missingId: 'חסר מזהה',
    unknownUnitType: 'סוג יחידה לא מוכר',
    unknownPriority: 'עדיפות לא מוכרת',
    tooManyTasks: 'יותר מדי משימות בביקור אחד',
    taskListedTwice: 'משימה מופיעה פעמיים באותו ביקור',
    intervalFormat: 'יש להזין את המרווח בחודשים שלמים, למשל 1, 12 או 60',
    intervalRange: (min, max) => `המרווח חייב להיות מספר חודשים שלם בין ${min} ל-${max}`,
    resolutionNeeded: 'יש לתאר איך טופל הממצא לפני סגירתו',
    closeBeforeOpen: 'אי אפשר לסגור ממצא לפני שנפתח',
    resolutionNotClosed: 'רק לממצא סגור יכול להיות טיפול',
    findingAlreadyClosed: 'הממצא כבר סגור',
    dateFormat: 'תאריך צריך להיראות כך: 2026-12-04',
    dateNotExist: 'התאריך הזה לא קיים',
    notABackup: 'הקובץ אינו גיבוי של HoistLog',
    backupNewer: 'הגיבוי נוצר בגרסה חדשה יותר של HoistLog',
    backupVersion: 'גרסת הגיבוי הזו אינה נתמכת',
    backupTooLarge: 'הגיבוי גדול מדי',
    backupIncomplete: 'הגיבוי חלקי',
    backupUnitNoBuilding: 'בגיבוי יש יחידות של בניין חסר',
    backupTaskNoUnit: 'בגיבוי יש משימות של יחידה חסרה',
    backupVisitNoUnit: 'בגיבוי יש ביקורים של יחידה חסרה',
    backupVisitWrongBuilding: 'בגיבוי יש ביקורים שמקושרים לבניין הלא נכון',
    backupVisitOtherTask: 'בגיבוי יש ביקור עם משימה של יחידה אחרת',
    backupFindingNoUnit: 'בגיבוי יש ממצאים של יחידה חסרה',
    backupFindingWrongBuilding: 'בגיבוי יש ממצאים שמקושרים לבניין הלא נכון',
    backupFindingWrongVisit: 'בגיבוי יש ממצא שמקושר לביקור הלא נכון',
    backupDuplicate: (collection) => `בגיבוי יש כפילויות: ${collection}`,
    backupFieldMissing: (key) => `השדה ${key} חסר בגיבוי`,
    backupFieldNotText: (key) => `השדה ${key} בגיבוי אינו טקסט`,
    backupFieldNotNumber: (key) => `השדה ${key} בגיבוי אינו מספר`,
    backupFieldNotBoolean: (key) => `השדה ${key} בגיבוי אינו אמת או שקר`,
    fieldRequired: (field) => `שדה חובה: ${field}`,
    fieldTooLong: (field, max) => `${field}: עד ${max} תווים`,
    recordNotValid: (field) => `ערך לא תקין: ${field}`,
    fileSharingUnavailable: 'שיתוף קבצים אינו זמין במכשיר הזה.',
    fileTooLarge: 'הקובץ גדול מכדי להיות גיבוי של HoistLog.',
    recordsCouldNotOpen: 'לא ניתן לפתוח את הרשומות שלך.',
  },

  monthName: (key) => MONTHS[Number(key.slice(5, 7)) - 1] ?? '',
  describeDue: (state) => {
    if (state.nextDue === null || state.daysToDue === null) return 'לא נרשם תאריך ביצוע אחרון';
    const d = state.daysToDue;
    if (d < -1) return `באיחור של ${days(-d)} (מועד ${state.nextDue})`;
    if (d === -1) return `באיחור של יום אחד (מועד ${state.nextDue})`;
    if (d === 0) return `לביצוע היום (${state.nextDue})`;
    if (d === 1) return `לביצוע מחר (${state.nextDue})`;
    return `לביצוע עד ${state.nextDue}, בעוד ${days(d)}`;
  },
  describeCounts: (c, unitCount) => {
    const parts: string[] = [];
    if (c.overdue > 0) parts.push(`${c.overdue} באיחור`);
    if (c.dueMonth > 0) parts.push(`${c.dueMonth} לביצוע החודש`);
    if (c.openFindings > 0) parts.push(openFindings(c.openFindings));
    if (c.noDate > 0) parts.push(`${c.noDate} בלי תאריך`);
    if (parts.length > 0) return parts.join(' · ');
    if (unitCount === 0) return 'אין עדיין יחידות';
    return c.ok > 0 ? 'אין מה לבצע החודש' : 'אין עדיין משימות';
  },
  intervalText: (months) => {
    if (months === 1) return 'כל חודש';
    if (months === 12) return 'כל שנה';
    if (months % 12 === 0) return months === 24 ? 'כל שנתיים' : `כל ${months / 12} שנים`;
    return months === 2 ? 'כל חודשיים' : `כל ${months} חודשים`;
  },
  unitCount: (n) => units(n),
  summaryTitle: (month) => `HoistLog: המסלול של ${month}`,
  summaryBody: (due, open, month) => (
    `${tasks(due)} לביצוע עד סוף ${month} או באיחור · ${openFindings(open)}. נספר מהרשומות שלך בפתיחה האחרונה של האפליקציה.`
  ),
  unitSpoken: (designation, type, taskLines) => `${designation}, ${type}. ${taskLines.length === 0 ? 'אין עדיין משימות' : taskLines.join('. ')}.`,
  taskSpoken: (name, status) => `${name}, ${status}`,

  common: {
    cancel: 'ביטול',
    close: 'סגירה',
    clear: 'ניקוי',
    clearField: (label) => `ניקוי ${label}`,
    dismissMessage: 'סגירת ההודעה',
    delete: 'מחיקה',
    editNamed: (name) => `עריכת ${name}`,
    saveChanges: 'שמירת שינויים',
    done: 'בוצע',
    notDone: 'לא בוצע',
    selected: 'נבחר',
    somethingWrong: 'משהו השתבש.',
    loadingRecords: 'טוען רשומות',
    recordsNotOpened: (detail) => `לא ניתן לפתוח את הרשומות: ${detail}`,
    backToRoute: 'חזרה למסלול',
    buildingGone: 'הבניין הזה כבר לא ברשומות שלך.',
    unitGone: 'היחידה הזו כבר לא ברשומות שלך.',
    findingGone: 'הממצא הזה כבר לא ברשומות שלך.',
    buildingWord: 'בניין',
    unitWord: 'יחידה',
    logVisit: 'רישום ביקור',
    chooseDate: 'בחירת תאריך',
    notSet: 'לא הוגדר',
    opensDatePicker: 'פותח בוחר תאריכים',
    fieldValue: (label, value) => `${label}: ${value}`,
    version: (v) => `גרסה ${v}`,
  },

  titles: {
    route: 'מסלול',
    building: 'בניין',
    unit: 'יחידה',
    task: 'משימה',
    addTasks: 'הוספת משימות',
    visit: 'רישום ביקור',
    finding: 'ממצא',
    templates: 'תבניות משימה',
    template: 'תבנית',
    settings: 'הגדרות',
  },

  route: {
    title: 'המסלול של החודש',
    note: 'יחידות עם משימות באיחור או לביצוע וממצאים פתוחים, לפי התאריכים שהזנת.',
    reference: (date) => `HOISTLOG · ${date}`,
    overdue: 'באיחור',
    dueThisMonth: 'החודש',
    openFindings: 'ממצאים פתוחים',
    buildingsSection: 'בניינים, הדחוף ביותר קודם',
    emptyTitle: 'הוסף את הבניין הראשון',
    emptyHint: 'אחר כך את היחידות והמשימות החוזרות שלהן.',
    addFirstBuilding: 'הוספת בניין ראשון',
    addBuilding: 'הוספת בניין',
    opensBuilding: 'פותח את הבניין',
  },

  building: {
    accessLine: (notes) => `גישה: ${notes}`,
    addUnit: 'הוספת יחידה',
    sectionUnits: 'יחידות',
    emptyUnitsTitle: 'הוסף את היחידה הראשונה',
    emptyUnitsHint: 'כל מעלית או דרגנוע, ואז המשימות.',
    sectionFindings: 'ממצאים',
    noFindings: 'לא נרשמו ממצאים לבניין הזה.',
    sectionRecentVisits: 'ביקורים אחרונים',
    noVisits: 'עדיין לא נרשמו ביקורים.',
    fieldName: 'שם הבניין',
    namePlaceholder: 'שם או קוד אתר',
    fieldAddress: 'כתובת',
    addressPlaceholder: 'לא חובה',
    fieldAccessNotes: 'הנחיות גישה',
    accessNotesPlaceholder: 'את מי לשאול, איפה לחנות, איזו כניסה',
    accessNotesHelp: 'טקסט רגיל. מומלץ לא לשמור כאן קודים של דלתות או כספות מפתחות.',
    saveBuilding: 'שמירת בניין',
    saveFailed: 'לא ניתן לשמור את הבניין.',
    deleteThis: 'מחיקת הבניין הזה',
    deleteAction: 'מחיקת בניין',
    deleteFailed: 'לא ניתן למחוק את הבניין.',
    deleteTitle: (name) => `למחוק את ${name}?`,
    deleteBody: (unitTotal, visitTotal, findingTotal) => (
      `יימחקו גם ${units(unitTotal)} והמשימות שלהן, ${visits(visitTotal)} ו${findingTotal === 1 ? '' : '-'}${findings(findingTotal)}. אי אפשר לבטל את הפעולה.`
    ),
  },

  unit: {
    sectionTasks: 'משימות',
    emptyTasksTitle: 'הוסף משימות מתבניות',
    emptyTasksHint: 'משימות חוזרות מהרשימה שלך. את המרווחים קובעים אצלך.',
    addFromTemplates: 'הוספה מתבניות',
    addCustomTask: 'משימה מותאמת',
    sectionFindings: 'ממצאים',
    noFindings: 'לא נרשמו ממצאים ליחידה הזו.',
    sectionVisitHistory: 'היסטוריית ביקורים',
    noVisits: 'עדיין לא נרשמו ביקורים ליחידה הזו.',
    registry: (value) => `רישום ${value}`,
    capacity: (value) => `עומס ${value}`,
    floors: (value) => `קומות ${value}`,
    intervalLastDone: (interval, date) => `${interval} · בוצע לאחרונה ${date}`,
    taskRow: (name, interval, lastDone, due, status) => (
      `${name}. ${interval}. ${lastDone ? `בוצע לאחרונה ${lastDone}. ` : ''}${due}. ${status}.`
    ),
    editTaskHint: 'עריכת המשימה',
    fieldDesignation: 'כינוי היחידה',
    designationPlaceholder: 'מעלית 1, משא A, דרגנוע N',
    fieldType: 'סוג',
    fieldRegistry: 'מספר רשמי או מספר רישום',
    registryPlaceholder: 'כפי שמופיע על היחידה, לא חובה',
    fieldCapacity: 'עומס',
    capacityPlaceholder: 'למשל 1000 ק״ג, לא חובה',
    fieldFloors: 'קומות בשירות',
    floorsPlaceholder: 'למשל מקרקע עד 6, לא חובה',
    saveUnit: 'שמירת יחידה',
    saveFailed: 'לא ניתן לשמור את היחידה.',
    deleteThis: 'מחיקת היחידה הזו',
    deleteAction: 'מחיקת יחידה',
    deleteFailed: 'לא ניתן למחוק את היחידה.',
    deleteTitle: (name) => `למחוק את ${name}?`,
    deleteBody: (taskTotal, visitTotal, findingTotal) => (
      `יימחקו גם ${tasks(taskTotal)}, ${visits(visitTotal)} ו${findingTotal === 1 ? '' : '-'}${findings(findingTotal)}. אי אפשר לבטל את הפעולה.`
    ),
    opensUnit: 'פותח את היחידה',
    noTasksShort: 'ללא משימות',
    noTasksYet: 'אין עדיין משימות',
    unitsInBuilding: 'יחידות בבניין',
  },

  visit: {
    save: 'שמירת ביקור',
    saveFailed: 'לא ניתן לשמור את הביקור.',
    chooseBuildingAndUnit: 'יש לבחור בניין ויחידה.',
    chooseVisitDate: 'יש לבחור את תאריך הביקור.',
    future: 'רושמים ביקורים אחרי שהתקיימו. התאריך לא יכול להיות בעתיד.',
    nothingRecorded: 'יש לסמן לפחות משימה אחת כבוצעה, להוסיף ממצא או הערה, או להפעיל קריאת שירות.',
    sectionBuilding: 'בניין',
    addUnitFirst: 'קודם יש להוסיף יחידה לבניין.',
    sectionUnit: 'יחידה',
    fieldVisitDate: 'תאריך הביקור',
    sectionTasksCompleted: 'משימות שבוצעו',
    pickDueTasks: 'בחירת משימות לביצוע',
    pickDueHint: (count) => (count === 1 ? 'מסמן משימה אחת באיחור או לביצוע כבוצעה' : `מסמן ${count} משימות באיחור או לביצוע כבוצעות`),
    noTasks: 'ליחידה הזו אין עדיין משימות. עדיין אפשר לרשום קריאת שירות, הערה או ממצאים.',
    taskDetail: (status, due) => `${status} · ${due}`,
    callback: 'קריאת שירות (לא מתוכננת)',
    fieldWorkNotes: 'הערות עבודה',
    workNotesPlaceholder: 'מה בוצע, חלקים, עם מי דיברת',
    callbackWord: 'קריאת שירות',
    noTasksDone: 'לא בוצעו משימות',
    visitSpoken: (date, unit, callback, done, notes) => (
      `${date}. ${unit}.${callback ? ' קריאת שירות.' : ''} ${done ? `בוצע: ${done}.` : 'לא בוצעו משימות.'} ${notes}`
    ),
    deleteTitle: 'למחוק את הביקור?',
    deleteBody: (date) => `הביקור מתאריך ${date} יוסר מהיומן. תאריכי המשימות לא ישתנו. אי אפשר לבטל את הפעולה.`,
    deleteAction: 'מחיקת ביקור',
    deleteOn: (date) => `מחיקת הביקור מתאריך ${date}`,
  },

  finding: {
    chooseCloseDate: 'יש לבחור את תאריך הסגירה.',
    closeDateFuture: 'תאריך הסגירה לא יכול להיות בעתיד.',
    saveFailed: 'לא ניתן לשמור את הממצא.',
    deleteTitle: 'למחוק את הממצא?',
    deleteBody: 'הוא יוסר גם מההיסטוריה. אי אפשר לבטל את הפעולה.',
    deleteAction: 'מחיקת ממצא',
    deleteFailed: 'לא ניתן למחוק את הממצא.',
    deleteThis: 'מחיקת הממצא הזה',
    place: (building, unit) => `${building} · ${unit}`,
    openLine: (building, unit, openedOn) => `${building} · ${unit} · פתוח מאז ${openedOn}`,
    closedBanner: (closedOn) => `נסגר ${closedOn}. ממצאים סגורים נשארים בהיסטוריה.`,
    closedMeta: (priority, openedOn, redTagged) => (
      `עדיפות ${priority} · נפתח ${openedOn}${redTagged ? ' · תג אדום / מושבת (כפי שנרשם)' : ''}`
    ),
    sectionFinding: 'ממצא',
    sectionResolution: 'טיפול',
    sectionClose: 'סגירת הממצא',
    fieldFinding: 'ממצא',
    fieldPriority: 'עדיפות',
    redTaggedToggle: 'תג אדום / מושבת',
    redTaggedHelp: 'נרשם כפי שתיארת. HoistLog לא מחליט אם יחידה בטוחה.',
    fieldClosedOn: 'נסגר בתאריך',
    fieldResolution: 'טיפול',
    resolutionPlaceholder: 'מה נעשה כדי לטפל בזה',
    closeFinding: 'סגירת ממצא',
    closeFindingHint: 'נשמר בהיסטוריה עם התאריך והטיפול',
    redTaggedWords: 'תג אדום / מושבת (כפי שנרשם)',
    openWord: 'פתוח',
    closedWord: 'סגור',
    opensFinding: 'פותח את הממצא',
    openedLine: (openedOn, closedOn) => `נפתח ${openedOn}${closedOn ? ` · נסגר ${closedOn}` : ''}`,
    findingSpoken: (unit, description, meta, openedOn) => `${unit}. ${description}. ${meta.toLowerCase()}. נפתח ${openedOn}.`,
    draftSpoken: (priority, redTagged, description) => (
      `ממצא בעדיפות ${priority}${redTagged ? ', עם תג אדום או מושבת כפי שנרשם' : ''}. ${description}`
    ),
    newFindings: 'ממצאים חדשים',
    draftPlaceholder: 'מה מצאת',
    addThisFinding: 'הוספת הממצא',
    removeAction: 'הסרה',
    removeFinding: (description) => `הסרת ממצא: ${description}`,
    draftNotValid: 'הממצא לא תקין.',
  },

  settings: {
    sectionTemplates: 'תבניות משימה',
    templatesNote: 'רשימת שמות המשימות והמרווחים שלך, לשימוש בהוספת משימות ליחידה.',
    editTemplates: 'עריכת תבניות משימה',
    sectionReminder: 'תזכורת',
    monthlySummary: 'סיכום חודשי ב-1 לחודש',
    summaryHelp: 'התראה מקומית. ההרשאה מתבקשת רק כשמפעילים את זה.',
    summaryOn: 'יגיע אליך סיכום ב-1 בכל חודש בשעה 9:00, לפי הרשומות שלך בפתיחה האחרונה של האפליקציה.',
    summaryOff: 'הסיכום החודשי כבוי.',
    notificationsOff: 'ההתראות של HoistLog כבויות בהגדרות המערכת. האפליקציה פועלת אותו דבר בלעדיהן.',
    sectionRecords: 'הרשומות שלך',
    recordsNote: 'הרשומות שלך נשארות במכשיר הזה. הן לא מועלות, אלא אם בוחרים לאן לשלוח קובץ.',
    exportVisits: 'ייצוא ביקורים CSV',
    exportVisitsHint: 'שומר את יומן הביקורים כקובץ CSV',
    exportedVisits: (n) => `יוצאו: ${visits(n)}.`,
    exportTasks: 'ייצוא משימות CSV',
    exportTasksHint: 'שומר את מצב המשימות כקובץ CSV',
    exportedTasks: (n) => `יוצאו: ${tasks(n)}.`,
    exportFindings: 'ייצוא ממצאים (CSV)',
    exportedFindings: (n) => `יוצאו: ${findings(n)}.`,
    saveBackup: 'שמירת גיבוי',
    restoreBackup: 'שחזור מגיבוי',
    deleteAllRecords: 'מחיקת כל הרשומות',
    backupSummary: (c) => (
      `בגיבוי הזה: ${buildings(c.buildings)}, ${units(c.units)}, ${tasks(c.tasks)}, ${visits(c.visits)}, ${findings(c.findings)}. כל מה שנמצא כעת ב-HoistLog יוחלף. אי אפשר לבטל את הפעולה.`
    ),
    replaceTitle: 'להחליף את כל הרשומות?',
    replace: 'החלפה',
    restoreCancelled: 'השחזור בוטל. שום דבר לא שונה.',
    backupRestored: 'הגיבוי שוחזר.',
    deleteAllTitle: 'למחוק את כל הרשומות?',
    deleteAllBody: 'כל הבניינים, היחידות, המשימות, הביקורים והממצאים במכשיר הזה יימחקו, ותבניות המשימה יחזרו לרשימת ההתחלה. קבצים שייצאת או גיבית למקום אחר לא יושפעו.',
    continue: 'המשך',
    deleteEverythingTitle: 'באמת למחוק הכול?',
    deleteEverythingBody: 'אי אפשר לבטל את הפעולה. אם ייתכן שהרשומות יידרשו שוב, כדאי לשמור קודם גיבוי.',
    deleteEverything: 'מחיקת הכול',
    allDeleted: 'כל הרשומות נמחקו מהמכשיר הזה.',
    sectionAbout: 'אודות',
    aboutBody: 'HoistLog הוא תיעוד אישי של המסלולים, המשימות, הביקורים והממצאים שהזנת. המרווחים, שמות המשימות והעדיפויות הם שלך; האפליקציה רק מחשבת תאריכים. זה לא כלי לבדיקה, לעמידה בתקנות או לבטיחות, והוא לא מחליף את תוכנית בקרת התחזוקה שלך, את כללי הרשות המוסמכת או את נהלי המעסיק.',
    accessNotesNote: 'הנחיות הגישה הן טקסט רגיל. מומלץ לא לשמור בהן קודים של דלתות או כספות מפתחות.',
    privacy: 'פרטיות',
    support: 'תמיכה',
  },

  templates: {
    banner: 'שמות ומרווחי ההתחלה הם נקודת פתיחה שאפשר לערוך. יש לאמת כל מרווח מול כללי הרשות המוסמכת ותוכנית בקרת התחזוקה שלך.',
    intro: 'תבניות הן שמות המשימות שבוחרים מהם בהוספת משימות ליחידה. שינוי תבנית לא משנה משימות שכבר נמצאות ביחידות.',
    none: 'אין עדיין תבניות.',
    rowSpoken: (name, interval) => `${name}. ${interval}.`,
    editHint: 'עריכת התבנית',
    addTemplate: 'הוספת תבנית',
    addStarters: 'הוספת תבניות התחלה',
    addStartersHint: 'מחזיר את מה שנמחק מתוך ששת שמות ההתחלה',
    saveTemplate: 'שמירת תבנית',
    saveFailed: 'לא ניתן לשמור את התבנית.',
    deleteTitle: (name) => `למחוק את „${name}”?`,
    deleteBody: 'משימות שכבר נמצאות ביחידות לא ישתנו. אי אפשר לבטל את הפעולה.',
    deleteAction: 'מחיקת תבנית',
    deleteFailed: 'לא ניתן למחוק את התבנית.',
    deleteThis: 'מחיקת התבנית הזו',
    intervalHelp: 'מרווח משלך. יש לאמת מול כללי הרשות המוסמכת ותוכנית בקרת התחזוקה שלך.',
  },

  tasks: {
    fieldName: 'שם המשימה',
    nameExample: 'למשל בדיקה שנתית',
    taskNameExample: 'למשל ביקור תחזוקה חודשי',
    fieldInterval: 'מרווח בחודשים',
    intervalPlaceholder: '1, 3, 12, 60',
    intervalPrompt: 'יש להזין את המרווח בחודשים, למשל 1, 12 או 60.',
    taskIntervalHelp: 'יש לקבוע לפי תוכנית התחזוקה שלך וכללי הרשות המוסמכת. המועד הבא הוא הביצוע האחרון בתוספת מספר החודשים הזה.',
    fieldLastDone: 'בוצע לאחרונה',
    lastDoneHelp: 'להשאיר ריק אם לא ידוע. משימה בלי תאריך מוצגת כ„בלי תאריך” עד שביקור משלים אותה.',
    lastDoneFuture: 'תאריך הביצוע האחרון לא יכול להיות בעתיד.',
    saveTask: 'שמירת משימה',
    saveFailed: 'לא ניתן לשמור את המשימה.',
    deleteThis: 'מחיקת המשימה הזו',
    deleteTitle: (name) => `למחוק את „${name}”?`,
    deleteBody: 'המשימה תוסר מהיחידה. ביקורים קודמים ישמרו את שמה. אי אפשר לבטל את הפעולה.',
    deleteAction: 'מחיקת משימה',
    deleteFailed: 'לא ניתן למחוק את המשימה.',
    addTasksLabel: (n) => (n ? `הוספת ${tasks(n)}` : 'הוספת משימות'),
    chooseOneTask: 'יש לבחור לפחות משימה אחת.',
    pickerSaveFailed: 'לא ניתן לשמור את המשימות.',
    pickerIntro: (designation) => `${designation}. המרווחים מגיעים מהתבניות שלך, ואפשר לערוך אותם אחר כך בכל משימה.`,
    templatesEmpty: 'רשימת התבניות ריקה. אפשר להוסיף תבניות בהגדרות, או להוסיף משימה מותאמת ליחידה הזו.',
    onUnitWord: 'ביחידה',
    alreadyOnUnit: 'כבר ביחידה הזו',
    fieldLastDoneAll: 'בוצע לאחרונה (לא חובה, לכולן)',
    lastDoneAllHelp: 'להשאיר ריק אם לא ידוע. משימות בלי תאריך מוצגות כ„בלי תאריך” עד שביקור משלים אותן.',
  },

  panels: {
    buildingSpoken: (name, unitText, counts) => `${name}. ${unitText}. ${counts}.`,
  },

  controls: {
    dateButtonHint: 'פותח בוחר תאריכים',
  },

  notifications: {
    channelName: 'סיכום מסלול חודשי',
  },

  sharing: {
    exportVisits: 'ייצוא יומן ביקורים',
    exportTasks: 'ייצוא מצב משימות',
    exportFindings: 'ייצוא ממצאים',
    saveBackup: 'שמירת גיבוי HoistLog',
  },
};

export default he;
