import { createReviewRequest } from '@foundry/review-request';

/** Completion event: a batch closed, sold out or pulled, so its date is dealt with for good. */
export const review = createReviewRequest('shelfdue');
