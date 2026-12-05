import { getPreference } from '../../data/repository';
import { parseTimer } from '../../domain/index.ts';

/** Starts the one visit timer, refusing if another is already stored (for example from a second window). */
export async function startVisitTimer(start: (quoteId: string) => Promise<void>, quoteId: string): Promise<void> {
  if (parseTimer(await getPreference('visit-timer'))) throw new RangeError('A visit timer is already running.');
  await start(quoteId);
}
