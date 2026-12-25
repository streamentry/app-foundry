import { createReviewRequest } from '@foundry/review-request';

/** Completion event: every strip of one fabric is cut, counted once per fabric (src/core/progress.ts). */
export const review = createReviewRequest('patchyard');
