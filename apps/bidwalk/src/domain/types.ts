/**
 * BidWalk records: a bid is a house walked room by room. Rooms hold line items; some lines carry an
 * allowance that the client's selection is measured against.
 *
 * Boundaries: BidWalk writes down what the owner enters and adds it up. An acceptance is a record the
 * owner types in (name, date, method, note); it is not an electronic signature and no legal effect is
 * claimed. Bid numbers are never reused. Money is integer cents, quantities hundredths, rates basis points.
 */
import type { DateKey } from './dates.ts';

export const ROOM_KINDS = ['kitchen', 'bath', 'bedroom', 'living', 'exterior', 'basement', 'other'] as const;
export type RoomKind = (typeof ROOM_KINDS)[number];
export const ROOM_KIND_LABELS: Readonly<Record<RoomKind, string>> = {
  kitchen: 'Kitchen', bath: 'Bath', bedroom: 'Bedroom', living: 'Living', exterior: 'Exterior', basement: 'Basement', other: 'Other',
};

export const CATEGORIES = ['demo', 'framing', 'electrical', 'plumbing', 'finish', 'fixtures', 'other'] as const;
export type Category = (typeof CATEGORIES)[number];
export const CATEGORY_LABELS: Readonly<Record<Category, string>> = {
  demo: 'Demo', framing: 'Framing', electrical: 'Electrical', plumbing: 'Plumbing', finish: 'Finish', fixtures: 'Fixtures', other: 'Other',
};

export const METHODS = ['inPerson', 'email', 'text', 'phone', 'other'] as const;
export type AcceptanceMethod = (typeof METHODS)[number];
export const METHOD_LABELS: Readonly<Record<AcceptanceMethod, string>> = {
  inPerson: 'In person', email: 'Email', text: 'Text message', phone: 'Phone', other: 'Other',
};

export const STATUSES = ['draft', 'presented', 'accepted', 'declined', 'void'] as const;
export type Status = (typeof STATUSES)[number];
/** Status is always shown as a word, never colour alone. */
export const STATUS_LABELS: Readonly<Record<Status, string>> = {
  draft: 'DRAFT', presented: 'PRESENTED', accepted: 'ACCEPTED', declined: 'DECLINED', void: 'VOID',
};

/** The client's choice for an allowance line: what was picked, what it really costs, and when. */
export interface Selection {
  readonly item: string;
  readonly actualMinor: number;
  readonly selectedOn: DateKey;
}

export interface Line {
  readonly id: string;
  readonly description: string;
  readonly category: Category;
  /** Quantity x 100, so 1.5 is stored as 150. */
  readonly qtyHundredths: number;
  readonly unit: string;
  readonly unitCostMinor: number;
  /** Set when the line is an allowance; null for an ordinary priced line. */
  readonly allowanceMinor: number | null;
  /** Only an allowance line can have a selection. */
  readonly selection: Selection | null;
}

export interface Room {
  readonly id: string;
  readonly kind: RoomKind;
  readonly name: string;
  readonly lines: readonly Line[];
}

/** The owner's record of who accepted, when and how. Not an electronic signature. */
export interface Acceptance {
  readonly name: string;
  readonly acceptedOn: DateKey;
  readonly method: AcceptanceMethod;
  readonly note: string;
}

export interface Declined {
  readonly declinedOn: DateKey;
  readonly note: string;
}

export interface Voided {
  readonly voidedOn: DateKey;
  readonly reason: string;
  /** The status the bid had when it was voided. */
  readonly from: Exclude<Status, 'void' | 'accepted'>;
}

export interface Bid {
  readonly id: string;
  /** Assigned at creation, immutable, unique, never reused. */
  readonly number: number;
  readonly title: string;
  readonly client: string;
  readonly address: string;
  /** Three capital letters. Fixed once the bid has a line. */
  readonly currency: string;
  /** User-entered rates in basis points. 0 means none; there are no defaults. */
  readonly markupBps: number;
  readonly contingencyBps: number;
  readonly taxBps: number;
  readonly notes: string;
  readonly rooms: readonly Room[];
  readonly status: Status;
  readonly createdOn: DateKey;
  readonly presentedOn: DateKey | null;
  readonly acceptance: Acceptance | null;
  readonly declined: Declined | null;
  readonly voided: Voided | null;
}

/** Remembers the number of a deleted draft so it is skipped forever. */
export interface Tombstone {
  readonly number: number;
  readonly deletedOn: DateKey;
}

export interface Settings {
  readonly businessName: string;
  readonly businessContact: string;
  /** Rates offered on new bids, in basis points. They start at 0 (none). */
  readonly defaultMarkupBps: number;
  readonly defaultContingencyBps: number;
}

export const DEFAULT_SETTINGS: Settings = { businessName: '', businessContact: '', defaultMarkupBps: 0, defaultContingencyBps: 0 };

export const MAX_NAME = 80;
export const MAX_TITLE = 100;
export const MAX_UNIT = 20;
export const MAX_TEXT = 1000;
export const MAX_NOTE = 500;
export const MAX_ROOMS = 40;
export const MAX_LINES_PER_ROOM = 60;
export const MAX_NUMBER = 99_999;
