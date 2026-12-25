import { router } from 'expo-router';
import { useTrack } from '@foundry/telemetry';
import { figures, shareOf } from '../domain/figures.ts';
import { withUnit, writePercent } from '../domain/typed.ts';
import type { Test } from '../domain/types.ts';
import { closeTicket } from '../state/act.ts';
import { ask } from '../ui/ask.ts';
import { CONFIRM, DO } from '../words.ts';

/** Says what closing will write down, asks, closes, and shows the ticket. */
export function useCloseTicket(test: Test): () => void {
  const track = useTrack();
  const { left, over } = figures(test);
  const body = over
    ? CONFIRM.closeOver(withUnit(-left, test.unit))
    : left === 0
      ? CONFIRM.closeEven
      : CONFIRM.closeLeft(withUnit(left, test.unit), writePercent(shareOf(left, test.weight)));
  return () =>
    ask(CONFIRM.close, body, DO.close, () => {
      if (!closeTicket(test.id)) return;
      track('feature_used', { feature: 'test_closed' });
      router.dismissTo({ pathname: '/test', params: { id: test.id } });
    });
}
