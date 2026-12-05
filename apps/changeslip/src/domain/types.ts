/**
 * ChangeSlip records: projects, numbered change orders (COs) and the revised contract sum.
 *
 * Boundaries: ChangeSlip writes down what the owner enters and adds it up. An approval is a record the
 * owner types in (name, date, method, note); it is not an electronic signature and no legal effect
 * is claimed. Numbers are never reused.
 */
import type { DateKey } from './dates.ts';

export const REASONS = ['clientRequest', 'hiddenCondition', 'designChange', 'other'] as const;
export type Reason = (typeof REASONS)[number];
export const REASON_LABELS: Readonly<Record<Reason, string>> = {
  clientRequest: 'Client request',
  hiddenCondition: 'Hidden condition',
  designChange: 'Design change',
  other: 'Other',
};

export const METHODS = ['inPerson', 'email', 'text', 'phone', 'other'] as const;
export type ApprovalMethod = (typeof METHODS)[number];
export const METHOD_LABELS: Readonly<Record<ApprovalMethod, string>> = {
  inPerson: 'In person',
  email: 'Email',
  text: 'Text message',
  phone: 'Phone',
  other: 'Other',
};

export const STATUSES = ['draft', 'sent', 'approved', 'rejected', 'void'] as const;
export type Status = (typeof STATUSES)[number];
/** Status is always shown as a word, never colour alone. */
export const STATUS_LABELS: Readonly<Record<Status, string>> = {
  draft: 'DRAFT',
  sent: 'SENT',
  approved: 'APPROVED',
  rejected: 'REJECTED',
  void: 'VOID',
};

export interface Project {
  readonly id: string;
  readonly name: string;
  readonly client: string;
  readonly address: string;
  /** ISO 4217 style code, three capital letters. Fixed once the project has change orders. */
  readonly currency: string;
  /** Original contract sum in integer minor units. */
  readonly originalMinor: number;
  /** The number the next change order will receive. Only ever increases. */
  readonly nextNumber: number;
  readonly notes: string;
}

export interface LineItem {
  readonly id: string;
  readonly description: string;
  /** Quantity x 100, so 1.5 is stored as 150. */
  readonly qtyHundredths: number;
  readonly unit: string;
  readonly unitPriceMinor: number;
}

/** The owner's record of who agreed, when and how. Not an electronic signature. */
export interface ApprovalRecord {
  readonly approverName: string;
  readonly approvedOn: DateKey;
  readonly method: ApprovalMethod;
  readonly note: string;
}

export interface RejectionRecord {
  readonly rejectedOn: DateKey;
  readonly note: string;
}

export interface VoidRecord {
  readonly voidedOn: DateKey;
  readonly reason: string;
  /** The status the change order had when it was voided. */
  readonly from: Exclude<Status, 'void'>;
}

export interface ChangeOrder {
  readonly id: string;
  readonly projectId: string;
  /** Assigned at creation, immutable, unique per project, never reused. */
  readonly number: number;
  readonly title: string;
  readonly description: string;
  readonly reason: Reason;
  /** A credit reduces the contract sum. Amounts are stored as positive magnitudes. */
  readonly isCredit: boolean;
  readonly timeImpactDays: number;
  /** Tax rate in basis points applied to the subtotal (0 for none). */
  readonly taxBps: number;
  readonly lines: readonly LineItem[];
  readonly status: Status;
  readonly createdOn: DateKey;
  readonly sentOn: DateKey | null;
  readonly approval: ApprovalRecord | null;
  readonly rejection: RejectionRecord | null;
  readonly voided: VoidRecord | null;
}

/** Remembers a number that belonged to a deleted draft, so it is skipped forever. */
export interface Tombstone {
  readonly projectId: string;
  readonly number: number;
  readonly deletedOn: DateKey;
}

export interface Settings {
  readonly businessName: string;
  readonly businessContact: string;
  /** Default tax rate in basis points offered on new change orders. */
  readonly defaultTaxBps: number;
}

export const DEFAULT_SETTINGS: Settings = { businessName: '', businessContact: '', defaultTaxBps: 0 };

export const MAX_NAME = 80;
export const MAX_TITLE = 100;
export const MAX_UNIT = 20;
export const MAX_TEXT = 1000;
export const MAX_NOTE = 500;
export const MAX_LINES = 100;
export const MAX_NUMBER = 99_999;
export const MAX_TIME_DAYS = 3_650;
