let counter = 0;

/** Sortable-ish unique id. Not secret; uniqueness comes from time, a counter and a random tail. */
export function newId(prefix: string, now: number = Date.now(), random: () => number = Math.random): string {
  counter = (counter + 1) % 1_679_616;
  const tail = Math.floor(random() * 36 ** 4).toString(36).padStart(4, '0');
  return `${prefix}_${now.toString(36)}${counter.toString(36)}${tail}`;
}
