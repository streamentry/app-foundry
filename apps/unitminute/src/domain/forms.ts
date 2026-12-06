import type { DecimalSep } from './decimalInput.ts';
import { newClaim } from './claims.ts';
import { assertDateKey } from './dates.ts';
import { parseMoney } from './money.ts';
import { MAX_SEGMENT_MINUTES, type Claim } from './types.ts';

/** Whole minutes typed by the user, 0 to 1,440. */
export function parseMinutes(text: string): number {
  const raw = text.trim();
  if (!/^\d{1,4}$/.test(raw)) throw new RangeError('Enter whole minutes, like 23');
  const minutes = Number(raw);
  if (minutes > MAX_SEGMENT_MINUTES) throw new RangeError('Minutes must be from 0 to 1,440');
  return minutes;
}

export interface ClaimFormInput {
  readonly dateOfService: string | null;
  readonly clientCode: string;
  readonly payer: string;
  readonly amount: string;
  readonly submittedOn: string | null;
}

/** Turns the claim form's text into a validated new claim in the SUBMITTED state. */
export function parseClaimForm(input: ClaimFormInput, id: string, sep: DecimalSep): Claim {
  if (!input.dateOfService) throw new RangeError('Choose the date of service');
  if (!input.submittedOn) throw new RangeError('Choose the submitted date');
  const amountMinor = parseMoney(input.amount, sep);
  if (amountMinor === null || amountMinor < 1) throw new RangeError('Enter the claim amount');
  return newClaim({
    id, dateOfService: assertDateKey(input.dateOfService), clientCode: input.clientCode, payer: input.payer, amountMinor,
    submittedOn: assertDateKey(input.submittedOn),
  });
}
