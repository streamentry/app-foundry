import { useRef } from 'react';

/** Runs work that ends a page. Once it has worked, further taps on the way out do nothing; when it failed, they try again. */
export function useOnce(): (work: () => boolean) => void {
  const done = useRef(false);
  return (work) => {
    if (!done.current) done.current = work();
  };
}
