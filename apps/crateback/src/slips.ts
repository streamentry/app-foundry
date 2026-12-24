import { useSyncExternalStore } from 'react';
import { dayOf } from './domain/days.ts';
import { EMPTY_SLIP, touch, type Slip } from './domain/door.ts';

/**
 * Slips in progress, one per customer. Leaving a door keeps the count until it is booked or cleared, past midnight
 * too: the slip then still carries the day it was started. Every open slip page of a customer shows this one, so a
 * booked count cannot be left on an older page and booked twice.
 */
const open = new Map<string, Slip>();
const listeners = new Set<() => void>();
const tell = (): void => {
  for (const l of listeners) l();
};
const subscribe = (l: () => void): (() => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export const slipOf = (customerId: string): Slip => open.get(customerId) ?? EMPTY_SLIP;

/** Works from what is kept, not from what was drawn, so that two quick taps count as two. */
export function updateSlip(customerId: string, next: (slip: Slip) => Slip): void {
  open.set(customerId, touch(next(slipOf(customerId)), dayOf(new Date())));
  tell();
}

export const useSlip = (customerId: string): Slip =>
  useSyncExternalStore(subscribe, () => slipOf(customerId));

export const dropSlip = (customerId: string): void => {
  open.delete(customerId);
  tell();
};

/** After a restore no half-counted slip fits the book any more. */
export const dropAllSlips = (): void => {
  open.clear();
  tell();
};
