/** Plain data types and labels. No React Native or Expo imports, so Node tests can load the whole domain. */

export const GRADES = ['ungraded', 'ok', 'watch', 'fix'] as const;
export type Grade = (typeof GRADES)[number];
export const GRADE_WORDS: Readonly<Record<Grade, string>> = { ungraded: 'NOT GRADED', ok: 'OK', watch: 'WATCH', fix: 'FIX' };
/** Grades that may carry an estimate line. */
export const PRICEABLE: readonly Grade[] = ['watch', 'fix'];

export const LINE_KINDS = ['labor', 'part', 'fee', 'sublet'] as const;
export type LineKind = (typeof LINE_KINDS)[number];
export const KIND_LABELS: Readonly<Record<LineKind, string>> = { labor: 'Labor', part: 'Part', fee: 'Fee', sublet: 'Sublet' };

export const DECISIONS = ['pending', 'approved', 'declined'] as const;
export type Decision = (typeof DECISIONS)[number];
export const DECISION_WORDS: Readonly<Record<Decision, string>> = { pending: 'AWAITING', approved: 'APPROVED', declined: 'DECLINED' };

export const METHODS = ['inPerson', 'text', 'phone', 'email', 'other'] as const;
export type Method = (typeof METHODS)[number];
export const METHOD_LABELS: Readonly<Record<Method, string>> = {
  inPerson: 'In person', text: 'Text', phone: 'Phone', email: 'Email', other: 'Other',
};

export const ODOMETER_UNITS = ['km', 'mi'] as const;
export type OdometerUnit = (typeof ODOMETER_UNITS)[number];

export const STATUSES = ['open', 'done'] as const;
export type InspectionStatus = (typeof STATUSES)[number];
export const STATUS_WORDS: Readonly<Record<InspectionStatus, string>> = { open: 'OPEN', done: 'DONE' };

/** Pictogram keys. The app maps each to a native symbol; the domain only stores the key. */
export const GLYPHS = [
  'brakes', 'tires', 'suspension', 'steering', 'fluids', 'battery', 'lights', 'belts', 'exhaust', 'body', 'generic',
] as const;
export type Glyph = (typeof GLYPHS)[number];

export interface DecisionRecord {
  readonly name: string;
  readonly date: string;
  readonly method: Method;
  readonly note: string;
}

export interface Inspection {
  readonly id: string;
  /** Document number, from a counter that never goes backwards. */
  readonly number: number;
  readonly status: InspectionStatus;
  readonly createdOn: string;
  readonly inspectedOn: string;
  readonly currency: string;
  readonly customerName: string;
  readonly phone: string;
  readonly year: number | null;
  readonly make: string;
  readonly model: string;
  readonly plate: string;
  readonly vin: string;
  readonly odometer: number | null;
  readonly odometerUnit: OdometerUnit;
  readonly notes: string;
  /** Optional tax rate in basis points. 0 means no tax. */
  readonly taxBps: number;
}

export interface Item {
  readonly id: string;
  readonly inspectionId: string;
  readonly position: number;
  readonly name: string;
  readonly glyph: Glyph;
  readonly grade: Grade;
  readonly note: string;
}

export interface EstimateLine {
  readonly id: string;
  readonly inspectionId: string;
  /** The inspection item this line prices, or null for a general line. */
  readonly itemId: string | null;
  readonly position: number;
  readonly description: string;
  readonly kind: LineKind;
  /** Labor only: whole minutes and the shop rate in cents per hour. Zero for other kinds. */
  readonly minutes: number;
  readonly rateMinor: number;
  /** Part, fee and sublet: quantity in hundredths and unit cost in cents. Zero for labor. */
  readonly qtyHundredths: number;
  readonly unitMinor: number;
  /** Parts only: markup in basis points. Zero for other kinds. */
  readonly markupBps: number;
  readonly decision: Decision;
  readonly record: DecisionRecord | null;
}

export interface Settings {
  readonly businessName: string;
  readonly businessContact: string;
  /** Shop labor rate in cents per hour. 0 means not set yet. */
  readonly laborRateMinor: number;
  readonly defaultMarkupBps: number;
  readonly currency: string;
  readonly odometerUnit: OdometerUnit;
  /** True once the owner has saved the shop rates once. */
  readonly onboarded: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  businessName: '', businessContact: '', laborRateMinor: 0, defaultMarkupBps: 0, currency: 'USD', odometerUnit: 'mi', onboarded: false,
};

/** The number of a deleted inspection. It is never issued again. */
export interface Tombstone {
  readonly number: number;
  readonly deletedOn: string;
}
