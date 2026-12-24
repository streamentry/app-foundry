/**
 * Lets one piece of work through at a time. A second tap that lands before the page has changed is dropped. Work that
 * was refused (false) leaves the gate open, so that it can be tried again.
 */
export type Gate = { readonly pass: (work: () => boolean) => boolean; readonly open: () => void };

export function gate(): Gate {
  let shut = false;
  return {
    pass: (work) => {
      if (shut) return false;
      shut = true;
      const done = work();
      shut = done;
      return done;
    },
    open: () => {
      shut = false;
    },
  };
}
