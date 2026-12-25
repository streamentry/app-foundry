import { createReviewRequest } from '@foundry/review-request';

/** One budget for the whole app. What counts is decided in `domain/milestone.ts`. */
export const review = createReviewRequest('wingcall');
