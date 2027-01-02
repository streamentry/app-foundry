import { useCallback } from 'react';
import { useTrack } from '@foundry/telemetry';
import type { Feature } from '../usage.ts';

/** Counts one step. Nothing is sent when the person has turned usage statistics off. */
export function useCount(): (feature: Feature) => void {
  const track = useTrack();
  return useCallback((feature) => track('feature_used', { feature }), [track]);
}
