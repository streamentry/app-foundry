import type { Strings } from '../types.ts';

/** The forms of one counted noun: 1, 2 (nominative), 2 (after a verb or "من"), 3–10, 11–99, and round hundreds. */
interface Noun {
  one: string;
  two: string;
  twoObl: string;
  few: string;
  many: string;
  other: string;
}

const DAY: Noun = { one: 'يوم واحد', two: 'يومان', twoObl: 'يومين', few: 'أيام', many: 'يومًا', other: 'يوم' };
const UNIT: Noun = { one: 'وحدة واحدة', two: 'وحدتان', twoObl: 'وحدتين', few: 'وحدات', many: 'وحدة', other: 'وحدة' };
const TASK: Noun = { one: 'مهمة واحدة', two: 'مهمتان', twoObl: 'مهمتين', few: 'مهام', many: 'مهمة', other: 'مهمة' };
const VISIT: Noun = { one: 'زيارة واحدة', two: 'زيارتان', twoObl: 'زيارتين', few: 'زيارات', many: 'زيارة', other: 'زيارة' };
const FINDING: Noun = { one: 'ملاحظة واحدة', two: 'ملاحظتان', twoObl: 'ملاحظتين', few: 'ملاحظات', many: 'ملاحظة', other: 'ملاحظة' };
const OPEN_FINDING: Noun = {
  one: 'ملاحظة مفتوحة واحدة', two: 'ملاحظتان مفتوحتان', twoObl: 'ملاحظتين مفتوحتين',
  few: 'ملاحظات مفتوحة', many: 'ملاحظة مفتوحة', other: 'ملاحظة مفتوحة',
};
const BUILDING: Noun = { one: 'مبنى واحد', two: 'مبنيان', twoObl: 'مبنيين', few: 'مبانٍ', many: 'مبنى', other: 'مبنى' };

/** A count with its noun, e.g. "3 مهام". `oblique` picks the dual used after a verb or preposition. */
const count = (n: number, noun: Noun, oblique = false): string => {
  if (n === 1) return noun.one;
  if (n === 2) return oblique ? noun.twoObl : noun.two;
  const rest = n % 100;
  if (rest >= 3 && rest <= 10) return `${n} ${noun.few}`;
  if (rest >= 11) return `${n} ${noun.many}`;
  return `${n} ${noun.other}`;
};

const MONTHS = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
] as const;

const ar: Strings = {
  status: { overdue: 'متأخرة', dueMonth: 'مستحقة هذا الشهر', ok: 'منتظمة', noDate: 'بلا تاريخ' },
  statusShort: { overdue: 'متأخرة', dueMonth: 'مستحقة', ok: 'منتظمة', noDate: 'بلا تاريخ' },
  statusSpoken: { overdue: 'متأخرة', dueMonth: 'مستحقة هذا الشهر', ok: 'منتظمة', noDate: 'لا يوجد تاريخ' },
  unitTypes: { traction: 'جر بالحبال', hydraulic: 'هيدروليكي', mrl: 'MRL', freight: 'بضائع', lula: 'LULA', escalator: 'سلم متحرك', other: 'أخرى' },
  unitTypeCodes: { traction: 'TRC', hydraulic: 'HYD', mrl: 'MRL', freight: 'FRT', lula: 'LULA', escalator: 'ESC', other: 'OTH' },
  priorities: { low: 'منخفضة', med: 'متوسطة', high: 'عالية' },
  fieldNames: {
    'Building name': 'اسم المبنى', Address: 'العنوان', 'Access notes': 'تعليمات الدخول', 'Unit designation': 'تسمية الوحدة',
    'Registry number': 'رقم السجل', Capacity: 'الحمولة', 'Floors served': 'الطوابق المخدومة', 'Task name': 'اسم المهمة',
    'Work notes': 'تفاصيل العمل', Finding: 'الملاحظة', Resolution: 'المعالجة', Backup: 'النسخة الاحتياطية', Template: 'القالب',
    Building: 'المبنى', Unit: 'الوحدة', Task: 'المهمة', Visit: 'الزيارة', 'Completed task': 'المهمة المنجزة',
  },
  collectionNames: { templates: 'القوالب', buildings: 'المباني', units: 'الوحدات', tasks: 'المهام', visits: 'الزيارات', findings: 'الملاحظات' },
  errorMessages: {
    missingId: 'المعرّف مفقود',
    unknownUnitType: 'نوع وحدة غير معروف',
    unknownPriority: 'أولوية غير معروفة',
    tooManyTasks: 'عدد المهام في الزيارة الواحدة كبير جدًا',
    taskListedTwice: 'توجد مهمة مكررة في الزيارة نفسها',
    intervalFormat: 'أدخل الفترة بأشهر كاملة، مثل 1 أو 12 أو 60',
    intervalRange: (min, max) => `يجب أن تكون الفترة عددًا صحيحًا من الأشهر من ${min} إلى ${max}`,
    resolutionNeeded: 'صف كيف عولجت الملاحظة قبل إغلاقها',
    closeBeforeOpen: 'لا يمكن إغلاق ملاحظة قبل تاريخ فتحها',
    resolutionNotClosed: 'المعالجة تخص الملاحظة المغلقة فقط',
    findingAlreadyClosed: 'هذه الملاحظة مغلقة بالفعل',
    dateFormat: 'يجب أن يكون التاريخ بالشكل 2026-12-04',
    dateNotExist: 'هذا التاريخ غير موجود',
    notABackup: 'هذا الملف ليس نسخة احتياطية من HoistLog',
    backupNewer: 'أُنشئت هذه النسخة بإصدار أحدث من HoistLog',
    backupVersion: 'إصدار هذه النسخة الاحتياطية غير مدعوم',
    backupTooLarge: 'النسخة الاحتياطية كبيرة جدًا',
    backupIncomplete: 'النسخة الاحتياطية غير مكتملة',
    backupUnitNoBuilding: 'تحتوي النسخة على وحدات لمبنى مفقود',
    backupTaskNoUnit: 'تحتوي النسخة على مهام لوحدة مفقودة',
    backupVisitNoUnit: 'تحتوي النسخة على زيارات لوحدة مفقودة',
    backupVisitWrongBuilding: 'تحتوي النسخة على زيارات مرتبطة بمبنى خاطئ',
    backupVisitOtherTask: 'تحتوي النسخة على زيارة تتضمن مهمة من وحدة أخرى',
    backupFindingNoUnit: 'تحتوي النسخة على ملاحظات لوحدة مفقودة',
    backupFindingWrongBuilding: 'تحتوي النسخة على ملاحظات مرتبطة بمبنى خاطئ',
    backupFindingWrongVisit: 'تحتوي النسخة على ملاحظة مرتبطة بزيارة خاطئة',
    backupDuplicate: (collection) => `في النسخة الاحتياطية تكرار في ${collection}`,
    backupFieldMissing: (key) => `الحقل ${key} مفقود في النسخة الاحتياطية`,
    backupFieldNotText: (key) => `الحقل ${key} في النسخة الاحتياطية ليس نصًا`,
    backupFieldNotNumber: (key) => `الحقل ${key} في النسخة الاحتياطية ليس رقمًا`,
    backupFieldNotBoolean: (key) => `الحقل ${key} في النسخة الاحتياطية ليس صحيحًا ولا خاطئًا`,
    fieldRequired: (field) => `حقل مطلوب: ${field}`,
    fieldTooLong: (field, max) => `${field}: الحد الأقصى ${max} حرفًا`,
    recordNotValid: (field) => `قيمة غير صالحة: ${field}`,
    fileSharingUnavailable: 'مشاركة الملفات غير متاحة على هذا الجهاز.',
    fileTooLarge: 'هذا الملف أكبر من أن يكون نسخة احتياطية من HoistLog.',
    recordsCouldNotOpen: 'تعذر فتح سجلاتك.',
  },

  monthName: (key) => MONTHS[Number(key.slice(5, 7)) - 1] ?? '',
  describeDue: (state) => {
    if (state.nextDue === null || state.daysToDue === null) return 'لم يُسجل تاريخ آخر تنفيذ';
    const d = state.daysToDue;
    if (d < -1) return `متأخرة ${count(-d, DAY, true)} (الاستحقاق ${state.nextDue})`;
    if (d === -1) return `متأخرة يومًا واحدًا (الاستحقاق ${state.nextDue})`;
    if (d === 0) return `مستحقة اليوم (${state.nextDue})`;
    if (d === 1) return `مستحقة غدًا (${state.nextDue})`;
    return `الاستحقاق ${state.nextDue}، بعد ${count(d, DAY, true)}`;
  },
  describeCounts: (c, unitCount) => {
    const parts: string[] = [];
    if (c.overdue > 0) parts.push(`المتأخرة: ${c.overdue}`);
    if (c.dueMonth > 0) parts.push(`مستحقة هذا الشهر: ${c.dueMonth}`);
    if (c.openFindings > 0) parts.push(count(c.openFindings, OPEN_FINDING));
    if (c.noDate > 0) parts.push(`بلا تاريخ: ${c.noDate}`);
    if (parts.length > 0) return parts.join(' · ');
    if (unitCount === 0) return 'لا توجد وحدات بعد';
    return c.ok > 0 ? 'لا شيء مستحق هذا الشهر' : 'لا توجد مهام بعد';
  },
  intervalText: (months) => {
    if (months === 1) return 'كل شهر';
    if (months === 12) return 'كل سنة';
    if (months % 12 === 0) {
      return `كل ${count(months / 12, { one: 'سنة', two: 'سنتان', twoObl: 'سنتين', few: 'سنوات', many: 'سنة', other: 'سنة' }, true)}`;
    }
    return `كل ${count(months, { one: 'شهر', two: 'شهران', twoObl: 'شهرين', few: 'أشهر', many: 'شهرًا', other: 'شهر' }, true)}`;
  },
  unitCount: (n) => count(n, UNIT),
  summaryTitle: (month) => `HoistLog: مسار ${month}`,
  summaryBody: (due, open, month) => (
    `المهام المستحقة حتى نهاية ${month} أو المتأخرة: ${due} · الملاحظات المفتوحة: ${open}. حُسبت من سجلاتك عند آخر فتح للتطبيق.`
  ),
  unitSpoken: (designation, type, taskLines) => `${designation}، ${type}. ${taskLines.length === 0 ? 'لا توجد مهام بعد' : taskLines.join('. ')}.`,
  taskSpoken: (name, status) => `${name}، ${status}`,

  common: {
    cancel: 'إلغاء',
    close: 'إغلاق',
    clear: 'مسح',
    clearField: (label) => `مسح ${label}`,
    dismissMessage: 'إغلاق الرسالة',
    delete: 'حذف',
    editNamed: (name) => `تعديل ${name}`,
    saveChanges: 'حفظ التغييرات',
    done: 'منجزة',
    notDone: 'غير منجزة',
    selected: 'محدد',
    somethingWrong: 'حدث خطأ ما.',
    loadingRecords: 'جارٍ تحميل السجلات',
    recordsNotOpened: (detail) => `تعذر فتح السجلات: ${detail}`,
    backToRoute: 'العودة للمسار',
    buildingGone: 'لم يعد هذا المبنى في سجلاتك.',
    unitGone: 'لم تعد هذه الوحدة في سجلاتك.',
    findingGone: 'لم تعد هذه الملاحظة في سجلاتك.',
    buildingWord: 'مبنى',
    unitWord: 'وحدة',
    logVisit: 'تسجيل زيارة',
    chooseDate: 'اختر تاريخًا',
    notSet: 'غير محدد',
    opensDatePicker: 'يفتح منتقي التاريخ',
    fieldValue: (label, value) => `${label}: ${value}`,
    version: (v) => `الإصدار ${v}`,
  },

  titles: {
    route: 'المسار',
    building: 'المبنى',
    unit: 'الوحدة',
    task: 'المهمة',
    addTasks: 'إضافة مهام',
    visit: 'تسجيل زيارة',
    finding: 'الملاحظة',
    templates: 'قوالب المهام',
    template: 'القالب',
    settings: 'الإعدادات',
  },

  route: {
    title: 'مسار هذا الشهر',
    note: 'الوحدات ذات المهام المتأخرة أو المستحقة، والملاحظات المفتوحة، حسب التواريخ التي تدخلها.',
    reference: (date) => `HOISTLOG · ${date}`,
    overdue: 'متأخرة',
    dueThisMonth: 'هذا الشهر',
    openFindings: 'ملاحظات مفتوحة',
    buildingsSection: 'المباني، الأكثر إلحاحًا أولًا',
    emptyTitle: 'أضف أول مبنى',
    emptyHint: 'ثم وحداته ومهامها المتكررة.',
    addFirstBuilding: 'أضف أول مبنى',
    addBuilding: 'إضافة مبنى',
    opensBuilding: 'يفتح المبنى',
  },

  building: {
    accessLine: (notes) => `الدخول: ${notes}`,
    addUnit: 'إضافة وحدة',
    sectionUnits: 'الوحدات',
    emptyUnitsTitle: 'أضف أول وحدة',
    emptyUnitsHint: 'كل مصعد أو سلم متحرك، ثم مهامه.',
    sectionFindings: 'الملاحظات',
    noFindings: 'لا توجد ملاحظات مسجلة لهذا المبنى.',
    sectionRecentVisits: 'آخر الزيارات',
    noVisits: 'لم تُسجل زيارات بعد.',
    fieldName: 'اسم المبنى',
    namePlaceholder: 'الاسم أو رمز الموقع',
    fieldAddress: 'العنوان',
    addressPlaceholder: 'اختياري',
    fieldAccessNotes: 'تعليمات الدخول',
    accessNotesPlaceholder: 'من تسأل، أين تقف، أي مدخل',
    accessNotesHelp: 'نص عادي. تجنب حفظ رموز الأبواب أو صناديق المفاتيح هنا.',
    saveBuilding: 'حفظ المبنى',
    saveFailed: 'تعذر حفظ هذا المبنى.',
    deleteThis: 'حذف هذا المبنى',
    deleteAction: 'حذف المبنى',
    deleteFailed: 'تعذر حذف هذا المبنى.',
    deleteTitle: (name) => `حذف ${name}؟`,
    deleteBody: (units, visits, findings) => (
      `سيُحذف معه أيضًا: الوحدات (${units}) ومهامها، والزيارات (${visits})، والملاحظات (${findings}). لا يمكن التراجع عن ذلك.`
    ),
  },

  unit: {
    sectionTasks: 'المهام',
    emptyTasksTitle: 'أضف مهام من القوالب',
    emptyTasksHint: 'مهام متكررة من قائمتك. أنت تحدد الفترات.',
    addFromTemplates: 'إضافة من القوالب',
    addCustomTask: 'مهمة مخصصة',
    sectionFindings: 'الملاحظات',
    noFindings: 'لا توجد ملاحظات مسجلة لهذه الوحدة.',
    sectionVisitHistory: 'سجل الزيارات',
    noVisits: 'لم تُسجل زيارات لهذه الوحدة بعد.',
    registry: (value) => `السجل ${value}`,
    capacity: (value) => `الحمولة ${value}`,
    floors: (value) => `الطوابق ${value}`,
    intervalLastDone: (interval, date) => `${interval} · آخر تنفيذ ${date}`,
    taskRow: (name, interval, lastDone, due, status) => (
      `${name}. ${interval}. ${lastDone ? `آخر تنفيذ ${lastDone}. ` : ''}${due}. ${status}.`
    ),
    editTaskHint: 'تعديل هذه المهمة',
    fieldDesignation: 'تسمية الوحدة',
    designationPlaceholder: 'مصعد 1، بضائع A، سلم N',
    fieldType: 'النوع',
    fieldRegistry: 'رقم الجهة الرسمية أو السجل',
    registryPlaceholder: 'كما يظهر على الوحدة، اختياري',
    fieldCapacity: 'الحمولة',
    capacityPlaceholder: 'مثلًا 1000 كغ، اختياري',
    fieldFloors: 'الطوابق المخدومة',
    floorsPlaceholder: 'مثلًا من الأرضي إلى 6، اختياري',
    saveUnit: 'حفظ الوحدة',
    saveFailed: 'تعذر حفظ هذه الوحدة.',
    deleteThis: 'حذف هذه الوحدة',
    deleteAction: 'حذف الوحدة',
    deleteFailed: 'تعذر حذف هذه الوحدة.',
    deleteTitle: (name) => `حذف ${name}؟`,
    deleteBody: (tasks, visits, findings) => (
      `سيُحذف معها أيضًا: المهام (${tasks})، والزيارات (${visits})، والملاحظات (${findings}). لا يمكن التراجع عن ذلك.`
    ),
    opensUnit: 'يفتح هذه الوحدة',
    noTasksShort: 'بلا مهام',
    noTasksYet: 'لا توجد مهام بعد',
    unitsInBuilding: 'وحدات هذا المبنى',
  },

  visit: {
    save: 'حفظ الزيارة',
    saveFailed: 'تعذر حفظ هذه الزيارة.',
    chooseBuildingAndUnit: 'اختر المبنى والوحدة.',
    chooseVisitDate: 'اختر تاريخ الزيارة.',
    future: 'سجّل الزيارات بعد حدوثها. لا يمكن أن يكون التاريخ في المستقبل.',
    nothingRecorded: 'علّم مهمة واحدة على الأقل كمنجزة، أو أضف ملاحظة أو تفاصيل عمل، أو فعّل الاستدعاء.',
    sectionBuilding: 'المبنى',
    addUnitFirst: 'أضف وحدة إلى مبنى أولًا.',
    sectionUnit: 'الوحدة',
    fieldVisitDate: 'تاريخ الزيارة',
    sectionTasksCompleted: 'المهام المنجزة',
    pickDueTasks: 'اختيار المستحقة',
    pickDueHint: (n) => `يعلّم المهام المتأخرة أو المستحقة (${n}) كمنجزة`,
    noTasks: 'لا توجد مهام لهذه الوحدة بعد. لا يزال بإمكانك تسجيل استدعاء أو تفاصيل عمل أو ملاحظات.',
    taskDetail: (status, due) => `${status} · ${due}`,
    callback: 'استدعاء (غير مجدول)',
    fieldWorkNotes: 'تفاصيل العمل',
    workNotesPlaceholder: 'ما قمت به، القطع، من تحدثت إليه',
    callbackWord: 'استدعاء',
    noTasksDone: 'لا مهام منجزة',
    visitSpoken: (date, unit, callback, done, notes) => (
      `${date}. ${unit}.${callback ? ' استدعاء.' : ''} ${done ? `المنجز: ${done}.` : 'لا مهام منجزة.'} ${notes}`
    ),
    deleteTitle: 'حذف هذه الزيارة؟',
    deleteBody: (date) => `ستُحذف زيارة ${date} من السجل. لن تتغير تواريخ المهام. لا يمكن التراجع عن ذلك.`,
    deleteAction: 'حذف الزيارة',
    deleteOn: (date) => `حذف زيارة ${date}`,
  },

  finding: {
    chooseCloseDate: 'اختر تاريخ الإغلاق.',
    closeDateFuture: 'لا يمكن أن يكون تاريخ الإغلاق في المستقبل.',
    saveFailed: 'تعذر حفظ هذه الملاحظة.',
    deleteTitle: 'حذف هذه الملاحظة؟',
    deleteBody: 'ستُحذف من السجل التاريخي أيضًا. لا يمكن التراجع عن ذلك.',
    deleteAction: 'حذف الملاحظة',
    deleteFailed: 'تعذر حذف هذه الملاحظة.',
    deleteThis: 'حذف هذه الملاحظة',
    place: (building, unit) => `${building} · ${unit}`,
    openLine: (building, unit, openedOn) => `${building} · ${unit} · مفتوحة منذ ${openedOn}`,
    closedBanner: (closedOn) => `أُغلقت ${closedOn}. تبقى الملاحظات المغلقة في السجل.`,
    closedMeta: (priority, openedOn, redTagged) => (
      `أولوية ${priority} · فُتحت ${openedOn}${redTagged ? ' · بطاقة حمراء / خارج الخدمة (كما سُجلت)' : ''}`
    ),
    sectionFinding: 'الملاحظة',
    sectionResolution: 'المعالجة',
    sectionClose: 'إغلاق هذه الملاحظة',
    fieldFinding: 'الملاحظة',
    fieldPriority: 'الأولوية',
    redTaggedToggle: 'بطاقة حمراء / خارج الخدمة',
    redTaggedHelp: 'تُسجل كما تصفها. لا يقرر HoistLog ما إذا كانت الوحدة آمنة.',
    fieldClosedOn: 'تاريخ الإغلاق',
    fieldResolution: 'المعالجة',
    resolutionPlaceholder: 'ما تم لمعالجتها',
    closeFinding: 'إغلاق الملاحظة',
    closeFindingHint: 'تبقى في السجل مع التاريخ والمعالجة',
    redTaggedWords: 'بطاقة حمراء / خارج الخدمة (كما سُجلت)',
    openWord: 'مفتوحة',
    closedWord: 'مغلقة',
    opensFinding: 'يفتح هذه الملاحظة',
    openedLine: (openedOn, closedOn) => `فُتحت ${openedOn}${closedOn ? ` · أُغلقت ${closedOn}` : ''}`,
    findingSpoken: (unit, description, meta, openedOn) => `${unit}. ${description}. ${meta.toLowerCase()}. فُتحت ${openedOn}.`,
    draftSpoken: (priority, redTagged, description) => (
      `ملاحظة بأولوية ${priority}${redTagged ? '، ببطاقة حمراء أو خارج الخدمة كما سُجلت' : ''}. ${description}`
    ),
    newFindings: 'ملاحظات جديدة',
    draftPlaceholder: 'ماذا وجدت',
    addThisFinding: 'إضافة هذه الملاحظة',
    removeAction: 'إزالة',
    removeFinding: (description) => `إزالة الملاحظة: ${description}`,
    draftNotValid: 'هذه الملاحظة غير صالحة.',
  },

  settings: {
    sectionTemplates: 'قوالب المهام',
    templatesNote: 'قائمتك بأسماء المهام وفتراتها، تُستخدم عند إضافة مهام إلى وحدة.',
    editTemplates: 'تعديل قوالب المهام',
    sectionReminder: 'التذكير',
    monthlySummary: 'ملخص شهري يوم 1',
    summaryHelp: 'إشعار محلي. لا يُطلب الإذن إلا عند تشغيله.',
    summaryOn: 'ستتلقى ملخصًا في اليوم 1 من كل شهر الساعة 9:00، محسوبًا من سجلاتك عند آخر فتح للتطبيق.',
    summaryOff: 'الملخص الشهري متوقف.',
    notificationsOff: 'إشعارات HoistLog متوقفة في إعدادات النظام. يعمل التطبيق بالطريقة نفسها بدونها.',
    sectionRecords: 'سجلاتك',
    recordsNote: 'تبقى سجلاتك على هذا الجهاز. لا تُرفع إلا إذا اخترت أنت أين ترسل ملفًا.',
    exportVisits: 'تصدير الزيارات CSV',
    exportVisitsHint: 'يحفظ سجل الزيارات كملف CSV',
    exportedVisits: (n) => `تم تصدير ${count(n, VISIT, true)}.`,
    exportTasks: 'تصدير المهام CSV',
    exportTasksHint: 'يحفظ حالة المهام كملف CSV',
    exportedTasks: (n) => `تم تصدير ${count(n, TASK, true)}.`,
    exportFindings: 'تصدير الملاحظات CSV',
    exportedFindings: (n) => `تم تصدير ${count(n, FINDING, true)}.`,
    saveBackup: 'حفظ نسخة احتياطية',
    restoreBackup: 'استعادة من نسخة',
    deleteAllRecords: 'حذف كل السجلات',
    backupSummary: (c) => (
      `تحتوي هذه النسخة على ${count(c.buildings, BUILDING, true)} و${count(c.units, UNIT, true)} و${count(c.tasks, TASK, true)} و${count(c.visits, VISIT, true)} و${count(c.findings, FINDING, true)}. سيُستبدل كل ما في HoistLog حاليًا. لا يمكن التراجع عن ذلك.`
    ),
    replaceTitle: 'استبدال كل السجلات؟',
    replace: 'استبدال',
    restoreCancelled: 'أُلغيت الاستعادة. لم يتغير شيء.',
    backupRestored: 'تمت استعادة النسخة الاحتياطية.',
    deleteAllTitle: 'حذف كل السجلات؟',
    deleteAllBody: 'سيُحذف كل مبنى ووحدة ومهمة وزيارة وملاحظة من هذا الجهاز، وتعود قوالب المهام إلى القائمة الأولية. لا تتأثر الملفات التي صدّرتها أو حفظتها في مكان آخر.',
    continue: 'متابعة',
    deleteEverythingTitle: 'هل تريد حقًا حذف كل شيء؟',
    deleteEverythingBody: 'لا يمكن التراجع عن ذلك. احفظ نسخة احتياطية أولًا إن كنت قد تحتاج هذه السجلات لاحقًا.',
    deleteEverything: 'حذف كل شيء',
    allDeleted: 'حُذفت كل السجلات من هذا الجهاز.',
    sectionAbout: 'حول التطبيق',
    aboutBody: 'HoistLog سجل شخصي للمسارات والمهام والزيارات والملاحظات التي تدخلها. الفترات وأسماء المهام والأولويات من اختيارك؛ التطبيق يحسب التواريخ فقط. وهو ليس أداة فحص أو امتثال للأنظمة أو سلامة، ولا يغني عن برنامج التحكم بالصيانة لديك ولا عن أنظمة الجهة المختصة ولا إجراءات صاحب العمل.',
    accessNotesNote: 'تعليمات الدخول نص عادي. تجنب حفظ رموز الأبواب أو صناديق المفاتيح فيها.',
    privacy: 'الخصوصية',
    support: 'الدعم',
  },

  templates: {
    banner: 'الأسماء والفترات الأولية نقاط بداية قابلة للتعديل. تأكد من كل فترة وفق أنظمة الجهة المختصة وبرنامج التحكم بالصيانة لديك.',
    intro: 'القوالب هي أسماء المهام التي تختار منها عند إضافة مهام إلى وحدة. تغيير قالب لا يغير المهام الموجودة على الوحدات.',
    none: 'لا توجد قوالب بعد.',
    rowSpoken: (name, interval) => `${name}. ${interval}.`,
    editHint: 'تعديل هذا القالب',
    addTemplate: 'إضافة قالب',
    addStarters: 'إضافة القوالب الأولية',
    addStartersHint: 'يعيد ما حذفته من الأسماء الأولية الستة',
    saveTemplate: 'حفظ القالب',
    saveFailed: 'تعذر حفظ هذا القالب.',
    deleteTitle: (name) => `حذف «${name}»؟`,
    deleteBody: 'لن تتغير المهام الموجودة على الوحدات. لا يمكن التراجع عن ذلك.',
    deleteAction: 'حذف القالب',
    deleteFailed: 'تعذر حذف هذا القالب.',
    deleteThis: 'حذف هذا القالب',
    intervalHelp: 'فترتك الخاصة. تأكد منها وفق أنظمة الجهة المختصة وبرنامج التحكم بالصيانة لديك.',
  },

  tasks: {
    fieldName: 'اسم المهمة',
    nameExample: 'مثلًا الاختبار السنوي',
    taskNameExample: 'مثلًا زيارة الصيانة الشهرية',
    fieldInterval: 'الفترة بالأشهر',
    intervalPlaceholder: '1, 3, 12, 60',
    intervalPrompt: 'أدخل الفترة بالأشهر، مثل 1 أو 12 أو 60.',
    taskIntervalHelp: 'حددها وفق برنامج الصيانة لديك وأنظمة الجهة المختصة. الاستحقاق التالي هو آخر تنفيذ مضافًا إليه هذا العدد من الأشهر.',
    fieldLastDone: 'آخر تنفيذ',
    lastDoneHelp: 'اتركه فارغًا إن لم تعرفه. المهمة بلا تاريخ تظهر «بلا تاريخ» حتى تُنجز في زيارة.',
    lastDoneFuture: 'لا يمكن أن يكون تاريخ آخر تنفيذ في المستقبل.',
    saveTask: 'حفظ المهمة',
    saveFailed: 'تعذر حفظ هذه المهمة.',
    deleteThis: 'حذف هذه المهمة',
    deleteTitle: (name) => `حذف «${name}»؟`,
    deleteBody: 'تُحذف المهمة من هذه الوحدة. تحتفظ الزيارات السابقة باسمها. لا يمكن التراجع عن ذلك.',
    deleteAction: 'حذف المهمة',
    deleteFailed: 'تعذر حذف هذه المهمة.',
    addTasksLabel: (n) => (n ? `إضافة ${count(n, TASK, true)}` : 'إضافة مهام'),
    chooseOneTask: 'اختر مهمة واحدة على الأقل.',
    pickerSaveFailed: 'تعذر حفظ هذه المهام.',
    pickerIntro: (designation) => `${designation}. الفترات مأخوذة من قوالبك ويمكن تعديلها لاحقًا في كل مهمة.`,
    templatesEmpty: 'قائمة القوالب فارغة. أضف قوالب من الإعدادات، أو أضف مهمة مخصصة لهذه الوحدة.',
    onUnitWord: 'على الوحدة',
    alreadyOnUnit: 'موجودة على هذه الوحدة',
    fieldLastDoneAll: 'آخر تنفيذ (اختياري، للكل)',
    lastDoneAllHelp: 'اتركه فارغًا إن لم تعرفه. المهام بلا تاريخ تظهر «بلا تاريخ» حتى تُنجز في زيارة.',
  },

  panels: {
    buildingSpoken: (name, units, counts) => `${name}. ${units}. ${counts}.`,
  },

  controls: {
    dateButtonHint: 'يفتح منتقي التاريخ',
  },

  notifications: {
    channelName: 'ملخص المسار الشهري',
  },

  sharing: {
    exportVisits: 'تصدير سجل الزيارات',
    exportTasks: 'تصدير حالة المهام',
    exportFindings: 'تصدير الملاحظات',
    saveBackup: 'حفظ نسخة HoistLog الاحتياطية',
  },
};

export default ar;
