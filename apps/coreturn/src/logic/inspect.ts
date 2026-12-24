import {
  coreFault,
  LOST_BECAUSE,
  MOST_CORES,
  MOST_SUPPLIERS,
  nameKey,
  supplierFault,
  type Core,
  type End,
  type LostWhy,
  type Shop,
  type Supplier,
} from './shop.ts';

/** Turns text from a file or from storage back into records. Nothing is repaired and nothing is taken on trust. */
type Raw = Readonly<Record<string, unknown>>;
const raw = (v: unknown): Raw | null =>
  typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Raw) : null;
const texts = (r: Raw, keys: readonly string[]): boolean =>
  keys.every((key) => typeof r[key] === 'string');
const isId = (v: unknown): v is string => typeof v === 'string' && /^[\w-]{1,64}$/.test(v);
const dayOrNull = (v: unknown): v is string | null => v === null || typeof v === 'string';

export function readSupplier(v: unknown): Supplier | null {
  const r = raw(v);
  if (r === null || !isId(r.id) || !texts(r, ['name', 'note'])) return null;
  if (r.windowDays !== null && typeof r.windowDays !== 'number') return null;
  const supplier: Supplier = {
    id: r.id,
    name: r.name as string,
    windowDays: r.windowDays,
    note: r.note as string,
  };
  return supplierFault(supplier) === null ? supplier : null;
}

function readEnd(v: unknown): End | null {
  const r = raw(v);
  if (r === null || typeof r.day !== 'string') return null;
  if (r.kind === 'credited' && typeof r.amount === 'number')
    return { kind: 'credited', day: r.day, amount: r.amount };
  if (r.kind === 'lost' && LOST_BECAUSE.some((why) => why === r.why) && typeof r.note === 'string')
    return { kind: 'lost', day: r.day, why: r.why as LostWhy, note: r.note };
  return null;
}

export function readCore(v: unknown): Core | null {
  const r = raw(v);
  if (r === null || !isId(r.id) || !isId(r.supplierId)) return null;
  if (!texts(r, ['part', 'job', 'receipt', 'reference', 'bought'])) return null;
  const { returnBy, pulled, returned, charge, loggedAt } = r;
  if (!dayOrNull(returnBy) || !dayOrNull(pulled) || !dayOrNull(returned)) return null;
  if (typeof charge !== 'number' || !Number.isSafeInteger(loggedAt)) return null;
  const end = r.end === null ? null : readEnd(r.end);
  if (r.end !== null && end === null) return null;
  const core: Core = {
    id: r.id,
    supplierId: r.supplierId,
    part: r.part as string,
    job: r.job as string,
    receipt: r.receipt as string,
    charge,
    bought: r.bought as string,
    returnBy,
    loggedAt: loggedAt as number,
    pulled,
    returned,
    reference: r.reference as string,
    end,
  };
  return coreFault(core) === null ? core : null;
}

/**
 * What can be read. `orphans` are sound cores whose supplier is not there; `bad` counts the records that could not be
 * read, and every supplier that is missing altogether.
 */
export type Inspection = {
  readonly shop: Shop;
  readonly orphans: readonly Core[];
  readonly bad: number;
};

function unique<T extends { readonly id: string }>(
  records: readonly (T | null)[],
  most: number,
  key: (record: T) => string = ({ id }) => id,
): readonly T[] {
  const [ids, keys] = [new Set<string>(), new Set<string>()];
  return records
    .filter((record): record is T => {
      if (record === null || ids.has(record.id) || keys.has(key(record))) return false;
      ids.add(record.id);
      keys.add(key(record));
      return true;
    })
    .slice(0, most);
}

export function inspect(suppliers: readonly unknown[], cores: readonly unknown[]): Inspection {
  const known = unique(suppliers.map(readSupplier), MOST_SUPPLIERS, ({ name }) => nameKey(name));
  const sound = unique(cores.map(readCore), MOST_CORES);
  const ids = new Set(known.map(({ id }) => id));
  const orphans = sound.filter((core) => !ids.has(core.supplierId));
  const unread = suppliers.length - known.length;
  const lost = new Set(orphans.map((core) => core.supplierId)).size;
  return {
    shop: { suppliers: known, cores: sound.filter((core) => ids.has(core.supplierId)) },
    orphans,
    bad: cores.length - sound.length + Math.max(unread, lost),
  };
}

const STAND_IN = 'Unknown supplier';
/** Gives sound cores a stand-in for each lost supplier, which the owner can rename. */
export function adopt({ shop, orphans }: Inspection): Shop {
  const taken = new Set(shop.suppliers.map(({ name }) => nameKey(name)));
  const ids = [...new Set(orphans.map((core) => core.supplierId))];
  const standIns = ids.map((id): Supplier => {
    let name = STAND_IN;
    for (let n = 2; taken.has(nameKey(name)); n += 1) name = `${STAND_IN} ${n}`;
    taken.add(nameKey(name));
    return { id, name, windowDays: null, note: '' };
  });
  return {
    suppliers: [...shop.suppliers, ...standIns],
    cores: [...shop.cores, ...orphans],
  };
}
