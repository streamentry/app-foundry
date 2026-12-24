import { createReviewRequest } from '@foundry/review-request';

/** Counts needs held in full and projects finished. Asked on the front page only, where nobody is mid-task. */
export const review = createReviewRequest('skeinlot');
