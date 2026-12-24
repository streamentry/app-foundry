import { createReviewRequest } from '@foundry/review-request';

/** A finished task is a return in which every view was matched or skipped, counted once for each hire. */
export const review = createReviewRequest('hireshot');
