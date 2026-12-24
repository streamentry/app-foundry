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

/** What can be read, and how many records could not. A core whose supplier is missing counts as unreadable. */
export type Inspection = { readonly shop: Shop; readonly bad: number };

export function inspect(suppliers: readonly unknown[], cores: readonly unknown[]): Inspection {
  const names = new Set<string>();
  const ids = new Set<string>();
  const goodSuppliers = suppliers.map(readSupplier).filter((s): s is Supplier => {
    if (s === null || ids.has(s.id) || names.has(nameKey(s.name))) return false;
    ids.add(s.id);
    names.add(nameKey(s.name));
    return true;
  });
  const seen = new Set<string>();
  const goodCores = cores.map(readCore).filter((c): c is Core => {
    if (c === null || seen.has(c.id) || !ids.has(c.supplierId)) return false;
    seen.add(c.id);
    return true;
  });
  const shop = {
    suppliers: goodSuppliers.slice(0, MOST_SUPPLIERS),
    cores: goodCores.slice(0, MOST_CORES),
  };
  const read = shop.suppliers.length + shop.cores.length;
  return { shop, bad: suppliers.length + cores.length - read };
}
