import { useEffect, useState } from 'react';
import { latch, type Latch } from '../domain/latch.ts';

/** One tap, one piece of work. The next tap counts once the page has been drawn again. */
export function useLatch(): Latch['run'] {
  const [door] = useState(latch);
  useEffect(() => door.redrawn());
  return door.run;
}
