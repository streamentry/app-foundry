/**
 * Lets one touch through and drops those that follow at once. When a tag leaves the list, the next one slides under the
 * thumb, and the second half of a double tap would move that one too.
 */
export function oneAtATime(pauseMs: number): (now: number) => boolean {
  let last: number | null = null;
  return (now) => {
    if (last !== null && now >= last && now - last < pauseMs) return false;
    last = now;
    return true;
  };
}
