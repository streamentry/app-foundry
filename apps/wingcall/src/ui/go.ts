import { router, type Href } from 'expo-router';

const SAME_MOMENT = 600;
let last = 0;
/** Opens a page. The second half of a double tap does not open it a second time on top of itself. */
export function go(to: Href): void {
  const now = Date.now();
  if (Math.abs(now - last) < SAME_MOMENT) return;
  last = now;
  router.push(to);
}
