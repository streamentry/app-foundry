/**
 * Lets a piece of work succeed once. A button that saves and then closes its page stays on the screen for a moment, and
 * a second touch in that moment would do everything again. Work that was refused may be tried again.
 */
export function latch(): (work: () => boolean) => boolean {
  let shut = false;
  return (work) => {
    if (shut) return false;
    shut = true;
    try {
      shut = work();
      return shut;
    } catch (error) {
      shut = false;
      throw error;
    }
  };
}
