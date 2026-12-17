import type { ClaimStatus } from './types.ts';

/** Longest action text spoken back in full; longer text is cut so the announcement stays short. */
const MAX_SPOKEN_TEXT = 80;

/** "Done: Send both reports". Long text is cut to 79 characters and an ellipsis. */
export function actionDoneMessage(text: string): string {
  const trimmed = text.trim();
  const spoken = trimmed.length > MAX_SPOKEN_TEXT ? `${trimmed.slice(0, MAX_SPOKEN_TEXT - 1)}…` : trimmed;
  return `Done: ${spoken}`;
}

/** Spoken after a claim is marked submitted or resubmitted. */
export function claimSubmittedMessage(again: boolean): string {
  return again ? 'Claim marked resubmitted' : 'Claim marked submitted';
}

/** Spoken after an insurer outcome is saved. `outstandingText` is the formatted amount still owed. */
export function claimOutcomeMessage(status: ClaimStatus, outstandingText: string): string {
  switch (status) {
    case 'reimbursed': return 'Claim reimbursed in full';
    case 'partly': return `Claim part paid. ${outstandingText} still owed`;
    case 'denied': return 'Claim marked denied';
    default: return 'Claim saved';
  }
}
