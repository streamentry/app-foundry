/** A time for screen readers: "4 minutes 28 seconds", "1 hour 2 minutes 3 seconds", "0 seconds". Units with value 0 are left out, except "0 seconds" for under one second. Singular for 1 ("1 minute 1 second"). Negative or non-finite input counts as 0. Floors to whole seconds like formatTime. */
export function spokenTime(ms: number): string {
  const total = Number.isFinite(ms) && ms > 0 ? Math.floor(ms / 1000) : 0;
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const parts = [
    unit(h, 'hour'),
    unit(m, 'minute'),
    unit(s, 'second'),
  ].filter((p): p is string => p !== null);
  return parts.length > 0 ? parts.join(' ') : '0 seconds';
}

/** "No mistakes", "1 mistake", "3 mistakes". */
export function mistakesLabel(n: number): string {
  if (n === 0) return 'No mistakes';
  return n === 1 ? '1 mistake' : `${n} mistakes`;
}

function unit(value: number, name: string): string | null {
  if (value === 0) return null;
  return `${value} ${name}${value === 1 ? '' : 's'}`;
}
