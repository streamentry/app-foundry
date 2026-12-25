import { useCallback } from 'react';
import { useTrack } from '@foundry/telemetry';

/** Every feature that is counted. Constant names only, never anything about a roof (docs/TELEMETRY.md). */
type Feature =
  | 'job_added'
  | 'face_mapped'
  | 'camera_on'
  | 'swap'
  | 'find'
  | 'pdf'
  | 'csv'
  | 'text'
  | 'backup'
  | 'restore'
  | 'sample';
export const EVENTS = ['feature_used'] as const;

export function useCount(): (feature: Feature) => void {
  const track = useTrack();
  return useCallback((feature) => track('feature_used', { feature }), [track]);
}
