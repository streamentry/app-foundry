import { useRef } from 'react';
import { router, type Href } from 'expo-router';

/** For work that ends the page: once it has succeeded, another tap does nothing. Work that was refused may be tried again. */
export function useOnce(): (work: () => boolean) => void {
  const done = useRef(false);
  return (work) => {
    if (!done.current) done.current = work();
  };
}

const TWICE = 600;
let last = { where: '', at: 0 };
/** Opens a page once, however fast somebody taps. */
export function turnTo(pathname: string, params: Readonly<Record<string, string>> = {}): void {
  const where = `${pathname} ${JSON.stringify(params)}`;
  const at = Date.now();
  if (last.where === where && at - last.at < TWICE) return;
  last = { where, at };
  router.push({ pathname, params } as Href);
}
