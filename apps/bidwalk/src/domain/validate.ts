import { assertDateKey } from './dates.ts';
import { lineTotalMinor, MAX_BPS, MAX_MONEY_MINOR, MAX_QTY_HUNDREDTHS } from './money.ts';
import {
  CATEGORIES, MAX_LINES_PER_ROOM, MAX_NAME, MAX_NOTE, MAX_NUMBER, MAX_ROOMS, MAX_TEXT, MAX_TITLE, MAX_UNIT, METHODS, ROOM_KINDS,
  STATUSES, type Acceptance, type Bid, type Declined, type Line, type Room, type Selection, type Settings, type Status, type Tombstone,
  type Voided,
} from './types.ts';

export function cleanText(value: string, max: number, label: string, required = false): string {
  // eslint-disable-next-line no-control-regex -- strip invisible control characters from user text
  const trimmed = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
  if (required && !trimmed) throw new RangeError(`${label} is required`);
  if (trimmed.length > max) throw new RangeError(`${label} must be ${max} characters or fewer`);
  return trimmed;
}

export function assertInt(value: number, min: number, max: number, label: string): number {
  if (!Number.isInteger(value) || value < min || value > max) throw new RangeError(`${label} is out of range`);
  return value;
}

export function assertCurrency(code: string): string {
  if (!/^[A-Z]{3}$/.test(code)) throw new RangeError('Currency must be a three-letter code such as USD');
  return code;
}

export function makeSelection(input: Selection): Selection {
  return {
    item: cleanText(input.item, MAX_TITLE, 'Chosen item', true),
    actualMinor: assertInt(input.actualMinor, 0, MAX_MONEY_MINOR, 'Actual price'),
    selectedOn: assertDateKey(input.selectedOn),
  };
}

export function makeLine(input: Line): Line {
  if (!input.id) throw new RangeError('Missing id');
  if (!CATEGORIES.includes(input.category)) throw new RangeError('Unknown category');
  const allowance = input.allowanceMinor === null ? null : assertInt(input.allowanceMinor, 0, MAX_MONEY_MINOR, 'Allowance');
  if (allowance === null && input.selection) throw new RangeError('Only an allowance line can have a selection');
  const line: Line = {
    id: input.id,
    description: cleanText(input.description, MAX_TITLE, 'Line description', true),
    category: input.category,
    qtyHundredths: assertInt(input.qtyHundredths, 1, MAX_QTY_HUNDREDTHS, 'Quantity'),
    unit: cleanText(input.unit, MAX_UNIT, 'Unit'),
    unitCostMinor: assertInt(input.unitCostMinor, 0, MAX_MONEY_MINOR, 'Unit cost'),
    allowanceMinor: allowance,
    selection: input.selection ? makeSelection(input.selection) : null,
  };
  if (lineTotalMinor(line.qtyHundredths, line.unitCostMinor) > MAX_MONEY_MINOR) throw new RangeError('That line total is too large');
  return line;
}

export function makeRoom(input: Room): Room {
  if (!input.id) throw new RangeError('Missing id');
  if (!ROOM_KINDS.includes(input.kind)) throw new RangeError('Unknown room type');
  if (input.lines.length > MAX_LINES_PER_ROOM) throw new RangeError(`A room can have at most ${MAX_LINES_PER_ROOM} lines`);
  const lines = input.lines.map(makeLine);
  if (new Set(lines.map((l) => l.id)).size !== lines.length) throw new RangeError('Duplicate line ids');
  return { id: input.id, kind: input.kind, name: cleanText(input.name, MAX_NAME, 'Room name', true), lines };
}

export function makeAcceptance(input: Acceptance): Acceptance {
  if (!METHODS.includes(input.method)) throw new RangeError('Choose how the acceptance was given');
  return {
    name: cleanText(input.name, MAX_NAME, 'Name', true),
    acceptedOn: assertDateKey(input.acceptedOn),
    method: input.method,
    note: cleanText(input.note, MAX_NOTE, 'Acceptance note'),
  };
}

export function makeDeclined(input: Declined): Declined {
  return { declinedOn: assertDateKey(input.declinedOn), note: cleanText(input.note, MAX_NOTE, 'Decline note') };
}

export function makeVoided(input: Voided): Voided {
  const from: string = input.from;
  if (!['draft', 'presented', 'declined'].includes(from)) throw new RangeError('Void record is not valid');
  return { voidedOn: assertDateKey(input.voidedOn), reason: cleanText(input.reason, MAX_NOTE, 'Reason for voiding', true), from: input.from };
}

/** Records and dates must agree with the status. A voided bid keeps the records of the status it had. */
function assertConsistent(bid: Bid): void {
  const was: Status = bid.voided?.from ?? bid.status;
  if ((bid.presentedOn !== null) !== (was !== 'draft')) throw new RangeError('Presented date does not match the status');
  if ((bid.acceptance !== null) !== (bid.status === 'accepted')) throw new RangeError('Acceptance record does not match the status');
  if ((bid.declined !== null) !== (was === 'declined')) throw new RangeError('Decline record does not match the status');
  if ((bid.voided !== null) !== (bid.status === 'void')) throw new RangeError('Void record does not match the status');
}

/** Validates a whole bid, including that its status and records agree. */
export function makeBid(input: Bid): Bid {
  if (!input.id) throw new RangeError('Missing id');
  if (!STATUSES.includes(input.status)) throw new RangeError('Unknown status');
  if (input.rooms.length > MAX_ROOMS) throw new RangeError(`A bid can have at most ${MAX_ROOMS} rooms`);
  const rooms = input.rooms.map(makeRoom);
  if (new Set(rooms.map((r) => r.id)).size !== rooms.length) throw new RangeError('Duplicate room ids');
  const bid: Bid = {
    id: input.id,
    number: assertInt(input.number, 1, MAX_NUMBER, 'Bid number'),
    title: cleanText(input.title, MAX_TITLE, 'Bid title', true),
    client: cleanText(input.client, MAX_NAME, 'Client'),
    address: cleanText(input.address, MAX_TEXT, 'Address'),
    currency: assertCurrency(input.currency),
    markupBps: assertInt(input.markupBps, 0, MAX_BPS, 'Markup'),
    contingencyBps: assertInt(input.contingencyBps, 0, MAX_BPS, 'Contingency'),
    taxBps: assertInt(input.taxBps, 0, MAX_BPS, 'Tax rate'),
    notes: cleanText(input.notes, MAX_NOTE, 'Notes'),
    rooms,
    status: input.status,
    createdOn: assertDateKey(input.createdOn),
    presentedOn: input.presentedOn ? assertDateKey(input.presentedOn) : null,
    acceptance: input.acceptance ? makeAcceptance(input.acceptance) : null,
    declined: input.declined ? makeDeclined(input.declined) : null,
    voided: input.voided ? makeVoided(input.voided) : null,
  };
  assertConsistent(bid);
  return bid;
}

export function makeTombstone(input: Tombstone): Tombstone {
  return { number: assertInt(input.number, 1, MAX_NUMBER, 'Bid number'), deletedOn: assertDateKey(input.deletedOn) };
}

export function makeSettings(input: Settings): Settings {
  return {
    businessName: cleanText(input.businessName, MAX_NAME, 'Business name'),
    businessContact: cleanText(input.businessContact, MAX_TEXT, 'Contact details'),
    defaultMarkupBps: assertInt(input.defaultMarkupBps, 0, MAX_BPS, 'Default markup'),
    defaultContingencyBps: assertInt(input.defaultContingencyBps, 0, MAX_BPS, 'Default contingency'),
  };
}
