/** Pictures are named by the app alone, so a path can only ever be this one shape. The database keeps it relative. */
const ID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const WHOLE_ID = new RegExp(`^${ID}$`);
const PATH = new RegExp(`^pictures/(${ID})/${ID}\\.jpg$`);

export const isId = (value: unknown): value is string =>
  typeof value === 'string' && value.length === 36 && WHOLE_ID.test(value);

export function shotPath(hireId: string, shotId: string): string {
  if (!isId(hireId) || !isId(shotId)) throw new RangeError('not an id');
  return `pictures/${hireId}/${shotId}.jpg`;
}
export const isShotPath = (value: unknown, hireId: string): value is string =>
  typeof value === 'string' && !value.endsWith('\n') && PATH.exec(value)?.[1] === hireId;
