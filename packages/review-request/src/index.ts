import { useCallback, useEffect, useRef } from 'react';
import Constants from 'expo-constants';
import { useFocusEffect } from 'expo-router';
import Storage from 'expo-sqlite/kv-store';
import * as StoreReview from 'expo-store-review';
import {
  EMPTY_REVIEW_STATE,
  parseReviewState,
  recordCompletion,
  recoverReviewState,
  reserveAttempt,
  reviewDue,
  type ReviewState,
} from './core';

export * from './core';

/** Wait after reaching a resting screen, so the request never lands mid-tap or mid-transition. */
const ASK_DELAY_MS = 1500;

export type ReviewRequest = Readonly<{
  /** Call once after the app's completion event has been saved. */
  completed: () => void;
  /**
   * Call where the user is idle after finishing (usually the home screen gaining focus).
   * It asks only right after `completed` in this session, and only when the policy allows.
   */
  atRest: (stillHere?: () => boolean) => void;
}>;

/**
 * One review request budget for an app, kept in its own key-value entry. Errors are swallowed:
 * a failed read, write or platform call never affects the user's work and is never retried.
 */
export function createReviewRequest(appId: string): ReviewRequest {
  if (!/^[a-z0-9-]+$/.test(appId)) throw new RangeError(`Invalid app id: ${appId}`);
  const key = `${appId}-review-v1`;
  const version = Constants.expoConfig?.version ?? '0';
  let pending = false;

  const load = (now: number): ReviewState | null => {
    try {
      const raw = Storage.getItemSync(key);
      if (raw === null) return EMPTY_REVIEW_STATE;
      return parseReviewState(raw) ?? recoverReviewState(version, now);
    } catch {
      return null;
    }
  };
  const save = (state: ReviewState): boolean => {
    try {
      Storage.setItemSync(key, JSON.stringify(state));
      return true;
    } catch {
      return false;
    }
  };

  return Object.freeze({
    completed() {
      const now = Date.now();
      const state = load(now);
      if (state && save(recordCompletion(state, now))) pending = true;
    },
    atRest(stillHere: () => boolean = () => true) {
      if (!pending) return;
      pending = false;
      setTimeout(() => {
        if (!stillHere()) return;
        StoreReview.isAvailableAsync()
          .then((available) => {
            if (!available || !stillHere()) return;
            const now = Date.now();
            const state = load(now);
            if (!state || !reviewDue(state, version, now)) return;
            // Reserve first: if the write fails, do not ask.
            if (!save(reserveAttempt(state, version, now))) return;
            return StoreReview.requestReview();
          })
          .catch(() => undefined);
      }, ASK_DELAY_MS);
    },
  });
}

const alwaysReady = () => true;

/**
 * Calls `review.atRest` each time the screen gains focus, while it stays in front. `ready` is read
 * at the moment of asking; return false while an error, banner or other blocking state is showing.
 */
export function useReviewAtRest(review: ReviewRequest, ready: () => boolean = alwaysReady) {
  const readyRef = useRef(ready);
  useEffect(() => {
    readyRef.current = ready;
  });
  useFocusEffect(
    useCallback(() => {
      let here = true;
      review.atRest(() => here && readyRef.current());
      return () => {
        here = false;
      };
    }, [review]),
  );
}
