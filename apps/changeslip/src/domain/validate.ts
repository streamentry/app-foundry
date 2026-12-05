import { assertDateKey } from './dates.ts';
import { lineTotalMinor, MAX_BPS, MAX_MONEY_MINOR, MAX_QTY_HUNDREDTHS } from './money.ts';
import {
  MAX_LINES, MAX_NAME, MAX_NOTE, MAX_NUMBER, MAX_TEXT, MAX_TIME_DAYS, MAX_TITLE, MAX_UNIT, METHODS, REASONS, STATUSES,
  type ApprovalRecord, type ChangeOrder, type LineItem, type Project, type RejectionRecord, type Settings, type Status, type Tombstone,
  type VoidRecord,
} from './types.ts';

export function cleanText(value: string, max: number, label: string, required = false): string {
  // eslint-disable-next-line no-control-regex -- strip invisible control characters from user text
  const trimmed = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
  if (required && !trimmed) throw new RangeError(`${label} is required`);
  if (trimmed.length > max) throw new RangeError(`${label} must be ${max} characters or fewer`);
  return trimmed;
}

function assertInt(value: number, min: number, max: number, label: string): number {
  if (!Number.isInteger(value) || value < min || value > max) throw new RangeError(`${label} is out of range`);
  return value;
}

export function assertCurrency(code: string): string {
  if (!/^[A-Z]{3}$/.test(code)) throw new RangeError('Currency must be a three-letter code such as USD');
  return code;
}

export function makeProject(input: Project): Project {
  if (!input.id) throw new RangeError('Missing id');
  return {
    id: input.id,
    name: cleanText(input.name, MAX_NAME, 'Project name', true),
    client: cleanText(input.client, MAX_NAME, 'Client'),
    address: cleanText(input.address, MAX_TEXT, 'Address'),
    currency: assertCurrency(input.currency),
    originalMinor: assertInt(input.originalMinor, 0, MAX_MONEY_MINOR, 'Original contract amount'),
    nextNumber: assertInt(input.nextNumber, 1, MAX_NUMBER + 1, 'Next change order number'),
    notes: cleanText(input.notes, MAX_NOTE, 'Notes'),
  };
}

export function makeLineItem(input: LineItem): LineItem {
  if (!input.id) throw new RangeError('Missing id');
  const line: LineItem = {
    id: input.id,
    description: cleanText(input.description, MAX_TITLE, 'Line description', true),
    qtyHundredths: assertInt(input.qtyHundredths, 1, MAX_QTY_HUNDREDTHS, 'Quantity'),
    unit: cleanText(input.unit, MAX_UNIT, 'Unit'),
    unitPriceMinor: assertInt(input.unitPriceMinor, 0, MAX_MONEY_MINOR, 'Unit price'),
  };
  if (lineTotalMinor(line.qtyHundredths, line.unitPriceMinor) > MAX_MONEY_MINOR) throw new RangeError('That line total is too large');
  return line;
}

export function makeApproval(input: ApprovalRecord): ApprovalRecord {
  if (!METHODS.includes(input.method)) throw new RangeError('Choose how the approval was given');
  return {
    approverName: cleanText(input.approverName, MAX_NAME, 'Approver name', true),
    approvedOn: assertDateKey(input.approvedOn),
    method: input.method,
    note: cleanText(input.note, MAX_NOTE, 'Approval note'),
  };
}

export function makeRejection(input: RejectionRecord): RejectionRecord {
  return { rejectedOn: assertDateKey(input.rejectedOn), note: cleanText(input.note, MAX_NOTE, 'Rejection note') };
}

export function makeVoid(input: VoidRecord): VoidRecord {
  const from: string = input.from;
  if (!STATUSES.includes(from as Status) || from === 'void') throw new RangeError('Void record is not valid');
  return { voidedOn: assertDateKey(input.voidedOn), reason: cleanText(input.reason, MAX_NOTE, 'Reason for voiding', true), from: input.from };
}

function assertConsistent(co: ChangeOrder): void {
  const was = co.voided?.from ?? co.status;
  const sent = was !== 'draft';
  if ((co.sentOn !== null) !== sent) throw new RangeError('Sent date does not match the status');
  const approved = was === 'approved';
  if ((co.approval !== null) !== approved) throw new RangeError('Approval record does not match the status');
  if ((co.rejection !== null) !== (was === 'rejected')) throw new RangeError('Rejection record does not match the status');
  if ((co.voided !== null) !== (co.status === 'void')) throw new RangeError('Void record does not match the status');
}

/** Validates a whole change order, including that its status and records agree. */
export function makeChangeOrder(input: ChangeOrder): ChangeOrder {
  if (!input.id || !input.projectId) throw new RangeError('Missing id');
  if (!STATUSES.includes(input.status)) throw new RangeError('Unknown status');
  if (!REASONS.includes(input.reason)) throw new RangeError('Unknown reason');
  if (input.lines.length > MAX_LINES) throw new RangeError(`A change order can have at most ${MAX_LINES} lines`);
  const lines = input.lines.map(makeLineItem);
  if (new Set(lines.map((l) => l.id)).size !== lines.length) throw new RangeError('Duplicate line ids');
  const co: ChangeOrder = {
    id: input.id,
    projectId: input.projectId,
    number: assertInt(input.number, 1, MAX_NUMBER, 'Change order number'),
    title: cleanText(input.title, MAX_TITLE, 'Title', true),
    description: cleanText(input.description, MAX_TEXT, 'Description'),
    reason: input.reason,
    isCredit: input.isCredit === true,
    timeImpactDays: assertInt(input.timeImpactDays, 0, MAX_TIME_DAYS, 'Time impact'),
    taxBps: assertInt(input.taxBps, 0, MAX_BPS, 'Tax rate'),
    lines,
    status: input.status,
    createdOn: assertDateKey(input.createdOn),
    sentOn: input.sentOn ? assertDateKey(input.sentOn) : null,
    approval: input.approval ? makeApproval(input.approval) : null,
    rejection: input.rejection ? makeRejection(input.rejection) : null,
    voided: input.voided ? makeVoid(input.voided) : null,
  };
  assertConsistent(co);
  return co;
}

export function makeTombstone(input: Tombstone): Tombstone {
  if (!input.projectId) throw new RangeError('Missing id');
  return {
    projectId: input.projectId,
    number: assertInt(input.number, 1, MAX_NUMBER, 'Change order number'),
    deletedOn: assertDateKey(input.deletedOn),
  };
}

export function makeSettings(input: Settings): Settings {
  return {
    businessName: cleanText(input.businessName, MAX_NAME, 'Business name'),
    businessContact: cleanText(input.businessContact, MAX_TEXT, 'Contact details'),
    defaultTaxBps: assertInt(input.defaultTaxBps, 0, MAX_BPS, 'Default tax rate'),
  };
}
