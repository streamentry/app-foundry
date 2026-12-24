import { isDay } from './dates.ts';
import type { Action, Batch, Product, Section, Shop } from './types.ts';

export const EMPTY_SHOP: Shop = { sections: [], products: [], batches: [], actions: [] };

export const MAX_NAME = 40;
export const MAX_LEAD = 365;
export const MAX_QTY = 9999;
/** Minor units: far above any shelf price, far below where sums stop being exact. */
export const MAX_PRICE = 99_999_999;
export const MAX_SECTIONS = 60;
export const MAX_PRODUCTS = 2000;

/** Every refusal is a RangeError whose message can be shown as it is. */
const refuse = (message: string): never => {
  throw new RangeError(message);
};

export const cleanName = (name: string): string => name.replace(/\s+/g, ' ').trim();
const same = (a: string, b: string): boolean => a.toLocaleLowerCase() === b.toLocaleLowerCase();
const whole = (n: unknown, min: number, max: number): n is number =>
  typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max;

function put<T extends { readonly id: string }>(list: readonly T[], item: T): readonly T[] {
  return list.some((x) => x.id === item.id)
    ? list.map((x) => (x.id === item.id ? item : x))
    : [...list, item];
}

// Sections

export function saveSection(shop: Shop, section: Section): Shop {
  const name = cleanName(section.name);
  if (!name) refuse('Give the section a name.');
  if (name.length > MAX_NAME) refuse(`Keep the name to ${MAX_NAME} characters.`);
  if (shop.sections.some((s) => s.id !== section.id && same(s.name, name)))
    refuse(`There is already a section called ${name}.`);
  const isNew = !shop.sections.some((s) => s.id === section.id);
  if (isNew && shop.sections.length >= MAX_SECTIONS)
    refuse('That is the most sections a shop can have.');
  if (
    section.retired &&
    shop.products.some((p) => p.sectionId === section.id && !p.retired) &&
    !isNew
  )
    refuse('Move or retire the products in this section first.');
  return { ...shop, sections: put(shop.sections, { ...section, name }) };
}

/** Sections in walking order. */
export const walkOrder = (shop: Shop): readonly Section[] =>
  [...shop.sections].sort((a, b) => a.order - b.order || a.createdAt - b.createdAt);

/** The position for a section added now: after every other. */
export const nextOrder = (shop: Shop): number =>
  shop.sections.reduce((max, s) => Math.max(max, s.order), 0) + 1;

/** Moves a section one place earlier (-1) or later (1) on the walk, among those still in use. */
export function moveSection(shop: Shop, id: string, by: -1 | 1): Shop {
  const live = walkOrder(shop).filter((s) => !s.retired);
  const from = live.findIndex((s) => s.id === id);
  const to = from + by;
  if (from < 0 || to < 0 || to >= live.length) return shop;
  const a = live[from]!;
  const b = live[to]!;
  // Orders may tie in restored data, so both are set outright.
  const renumbered = live.map((s, i) => ({ ...s, order: i + 1 }));
  const swapped = renumbered.map((s) =>
    s.id === a.id ? { ...s, order: to + 1 } : s.id === b.id ? { ...s, order: from + 1 } : s,
  );
  const byId = new Map(swapped.map((s) => [s.id, s]));
  const after = swapped.length;
  return {
    ...shop,
    sections: shop.sections.map((s, i) => byId.get(s.id) ?? { ...s, order: after + 1 + i }),
  };
}

export function deleteSection(shop: Shop, id: string): Shop {
  if (shop.products.some((p) => p.sectionId === id))
    refuse('Products are filed under this section. Retire it instead.');
  return { ...shop, sections: shop.sections.filter((s) => s.id !== id) };
}

// Products

export function saveProduct(shop: Shop, product: Product): Shop {
  const name = cleanName(product.name);
  if (!name) refuse('Give the product a name.');
  if (name.length > MAX_NAME) refuse(`Keep the name to ${MAX_NAME} characters.`);
  if (shop.products.some((p) => p.id !== product.id && same(p.name, name)))
    refuse(`There is already a product called ${name}.`);
  const section = shop.sections.find((s) => s.id === product.sectionId);
  if (!section) refuse('Choose a section.');
  const before = shop.products.find((p) => p.id === product.id);
  if (section?.retired && !product.retired)
    refuse('That section is retired. Choose another, or bring the section back first.');
  if (!before && shop.products.length >= MAX_PRODUCTS)
    refuse('That is the most products a shop can have.');
  if (!whole(product.leadDays, 1, MAX_LEAD)) refuse(`Markdown days are from 1 to ${MAX_LEAD}.`);
  if (product.priceMinor !== null && !whole(product.priceMinor, 0, MAX_PRICE))
    refuse('That price is out of range.');
  return { ...shop, products: put(shop.products, { ...product, name }) };
}

export function deleteProduct(shop: Shop, id: string): Shop {
  if (shop.batches.some((b) => b.productId === id))
    refuse('Batches were logged for this product. Retire it instead.');
  return { ...shop, products: shop.products.filter((p) => p.id !== id) };
}

// Batches

export const actionsOf = (shop: Shop, batchId: string): readonly Action[] =>
  shop.actions.filter((a) => a.batchId === batchId);

export interface Standing {
  readonly closed: boolean;
  /** Units on the shelf at the last count; 0 once closed. */
  readonly left: number;
  /** Per cent off now. */
  readonly pct: number;
  /** The days on which a step was answered, by a markdown or by keeping the price. */
  readonly answerDays: readonly string[];
  readonly last: Action | null;
}

/** Where a batch stands after everything logged against it. */
export function standing(batch: Batch, actions: readonly Action[]): Standing {
  let left = batch.qty;
  let pct = 0;
  const answerDays: string[] = [];
  let closed = false;
  let last: Action | null = null;
  for (const a of actions) {
    last = a;
    if (a.kind === 'sold' || a.kind === 'pull') {
      closed = true;
      left = 0;
      continue;
    }
    left = a.left;
    if (a.kind === 'markdown') pct = a.pct;
    answerDays.push(a.day);
  }
  return { closed, left, pct, answerDays, last };
}

/** Every batch's standing in one pass over the actions. */
export function standings(shop: Shop): ReadonlyMap<string, Standing> {
  const grouped = new Map<string, Action[]>();
  for (const a of shop.actions) {
    const list = grouped.get(a.batchId);
    if (list) list.push(a);
    else grouped.set(a.batchId, [a]);
  }
  const out = new Map<string, Standing>();
  for (const b of shop.batches) out.set(b.id, standing(b, grouped.get(b.id) ?? []));
  return out;
}

export function addBatch(shop: Shop, batch: Batch): Shop {
  if (shop.batches.some((b) => b.id === batch.id)) refuse('That batch is already saved.');
  const product = shop.products.find((p) => p.id === batch.productId);
  if (!product) refuse('Choose a product.');
  if (product?.retired) refuse('That product is retired. Bring it back in Set up first.');
  if (!isDay(batch.date)) refuse('Type the date on the pack.');
  if (!isDay(batch.addedDay)) refuse('Try again.');
  if (!whole(batch.qty, 1, MAX_QTY)) refuse(`Units are from 1 to ${MAX_QTY}.`);
  if (batch.priceMinor !== null && !whole(batch.priceMinor, 0, MAX_PRICE))
    refuse('That price is out of range.');
  return { ...shop, batches: [...shop.batches, batch] };
}

/** Corrects the date, count or price of a batch that is still open. */
export function editBatch(
  shop: Shop,
  id: string,
  change: { readonly date: string; readonly qty: number; readonly priceMinor: number | null },
): Shop {
  const batch = shop.batches.find((b) => b.id === id);
  if (!batch) return refuse('That batch is gone.');
  const acts = actionsOf(shop, id);
  if (standing(batch, acts).closed) refuse('This batch is closed. Undo its last entry first.');
  if (!isDay(change.date)) refuse('Type the date on the pack.');
  if (!whole(change.qty, 1, MAX_QTY)) refuse(`Units are from 1 to ${MAX_QTY}.`);
  const counted = acts.reduce((max, a) => Math.max(max, a.left), 0);
  if (change.qty < counted)
    refuse(`${counted} were counted on the shelf later, so it cannot have started with fewer.`);
  if (change.priceMinor !== null && !whole(change.priceMinor, 0, MAX_PRICE))
    refuse('That price is out of range.');
  const next: Batch = {
    ...batch,
    date: change.date,
    qty: change.qty,
    priceMinor: change.priceMinor,
  };
  return { ...shop, batches: shop.batches.map((b) => (b.id === id ? next : b)) };
}

export function deleteBatch(shop: Shop, id: string): Shop {
  return {
    ...shop,
    batches: shop.batches.filter((b) => b.id !== id),
    actions: shop.actions.filter((a) => a.batchId !== id),
  };
}

export function addAction(shop: Shop, action: Action): Shop {
  if (shop.actions.some((a) => a.id === action.id)) refuse('That is already saved.');
  const batch = shop.batches.find((b) => b.id === action.batchId);
  if (!batch) return refuse('That batch is gone.');
  const now = standing(batch, actionsOf(shop, batch.id));
  if (now.closed) refuse('This batch is already closed.');
  if (!isDay(action.day)) refuse('Try again.');
  if (now.last && action.at < now.last.at)
    refuse('The clock on this phone went backwards. Check it.');
  const { kind, left, pct, step } = action;
  if (kind === 'sold') {
    if (left !== 0 || pct !== 0 || step !== null) refuse('Try again.');
  } else {
    if (!whole(left, 1, MAX_QTY)) refuse('Count at least one unit, or mark the batch sold out.');
    if (left > now.left)
      refuse(`Only ${now.left} were left at the last count. Correct the batch if more arrived.`);
  }
  if (kind === 'markdown') {
    if (!whole(pct, 1, 99)) refuse('A markdown is from 1 to 99 per cent.');
    if (pct <= now.pct)
      refuse(`It is already at ${now.pct}% off. Choose a deeper cut, or keep the price.`);
    if (step === null) refuse('Try again.');
  }
  if (kind === 'keep' && (pct !== 0 || step === null)) refuse('Try again.');
  if (kind === 'pull' && (pct !== 0 || step !== null)) refuse('Try again.');
  return { ...shop, actions: [...shop.actions, action] };
}

/** Takes back the latest entry of a batch, and only the latest: earlier ones are what later counts rest on. */
export function undoLast(shop: Shop, batchId: string): Shop {
  const last = actionsOf(shop, batchId).at(-1);
  if (!last) return shop;
  return { ...shop, actions: shop.actions.filter((a) => a.id !== last.id) };
}
