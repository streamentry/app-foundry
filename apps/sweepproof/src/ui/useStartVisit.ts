import { useCallback } from 'react';
import { router } from 'expo-router';
import { isOpen } from '../domain/index.ts';
import { useRecords } from '../state/AppState';
import { hapticSuccess } from './haptics';

/** Starts a visit for a site, or resumes the one already open there, then opens the visit screen. */
export function useStartVisit(): (siteId: string) => Promise<void> {
  const { visits, actions } = useRecords();
  return useCallback(async (siteId: string) => {
    const open = visits.find((v) => v.siteId === siteId && isOpen(v));
    if (open) {
      router.push({ pathname: '/visit/[id]', params: { id: open.id } });
      return;
    }
    const latest = visits.reduce<{ at: number; cleaner: string }>((best, v) => (v.startedAt > best.at ? { at: v.startedAt, cleaner: v.cleaner } : best), { at: -1, cleaner: '' });
    const id = await actions.startVisit(siteId, latest.cleaner);
    hapticSuccess();
    router.push({ pathname: '/visit/[id]', params: { id } });
  }, [visits, actions]);
}
