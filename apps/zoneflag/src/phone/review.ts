import { createReviewRequest } from '@foundry/review-request';

/** Finished tasks: a walk with at least one tap, or a repair that closed a problem. Asked on the yard, at rest. */
export const review = createReviewRequest('zoneflag');
