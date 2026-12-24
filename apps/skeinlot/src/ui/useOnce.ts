import { useEffect, useState } from 'react';
import { gate } from '../domain/gate.ts';

type Once = (work: () => boolean) => boolean;

/** For a page that closes when its work is done: once that has worked, further taps do nothing. */
export function useOnce(): Once {
  const [door] = useState(gate);
  return door.pass;
}

/** For a page that stays: the second half of a double tap is dropped, and the next tap counts once the page is redrawn. */
export function useOnceAtATime(): Once {
  const [door] = useState(gate);
  useEffect(() => door.open());
  return door.pass;
}
