/** `refused`: nothing happened, try again. `stays`: done, and the page is still here. `left`: the page is closing. */
export type Outcome = 'refused' | 'stays' | 'left';
export type Latch = {
  readonly run: (work: () => Outcome) => void;
  readonly redrawn: () => void;
};

/** Drops the second half of a double tap, so that no line is written twice and no page is closed twice. */
export function latch(): Latch {
  let last: Outcome = 'refused';
  return {
    run: (work) => {
      if (last === 'refused') last = work();
    },
    redrawn: () => {
      if (last === 'stays') last = 'refused';
    },
  };
}
