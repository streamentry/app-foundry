import { daysLeft, isOpenForAppeal, type Claim } from '../domain/index.ts';
import { count } from './format';

/** "12 days left", "Due today", "3 days past". The date is one the user set. */
export function daysText(left: number): string {
  if (left === 0) return 'Due today';
  const n = Math.abs(left);
  const unit = n === 1 ? 'day' : 'days';
  return left > 0 ? `${count(n)} ${unit} left` : `${count(n)} ${unit} past`;
}

export function appealLine(claim: Claim, today: string): string | null {
  if (!isOpenForAppeal(claim)) return null;
  const left = daysLeft(claim.appealBy, today);
  return left === null ? 'No appeal-by date set' : `Appeal by ${claim.appealBy}  ·  ${daysText(left)}`;
}
