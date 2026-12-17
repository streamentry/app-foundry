import { lineTotalMinor, taxMinor } from './money.ts';
import type { ChangeOrder, Project, Tombstone } from './types.ts';
import { formatCoNumber } from './workflow.ts';

export interface Totals {
  /** Sum of the line totals. A positive magnitude. */
  readonly subtotal: number;
  /** round-half-up(subtotal x rate / 10,000). A positive magnitude. */
  readonly tax: number;
  /** subtotal + tax. A positive magnitude. */
  readonly total: number;
  /** total, negated when the change order is a credit. This is what moves the contract sum. */
  readonly signed: number;
}

export function lineTotals(co: Pick<ChangeOrder, 'lines'>): readonly number[] {
  return co.lines.map((l) => lineTotalMinor(l.qtyHundredths, l.unitPriceMinor));
}

export function totalsOf(co: Pick<ChangeOrder, 'lines' | 'taxBps' | 'isCredit'>): Totals {
  const subtotal = lineTotals(co).reduce((sum, n) => sum + n, 0);
  const tax = taxMinor(subtotal, co.taxBps);
  const total = subtotal + tax;
  return { subtotal, tax, total, signed: co.isCredit ? -total : total };
}

export const signedTotal = (co: ChangeOrder): number => totalsOf(co).signed;

/** Only approved change orders move the contract sum. */
export const countsTowardSum = (co: Pick<ChangeOrder, 'status'>): boolean =>
  co.status === 'approved';
/** Draft and sent change orders are exposure: written or proposed but not agreed. */
export const isPending = (co: Pick<ChangeOrder, 'status'>): boolean =>
  co.status === 'draft' || co.status === 'sent';

export interface ProjectSummary {
  readonly project: Project;
  readonly originalMinor: number;
  /** Sum of approved change orders, signed. */
  readonly approvedMinor: number;
  /** original + approved. */
  readonly revisedMinor: number;
  /** Sum of draft and sent change orders, signed. */
  readonly pendingMinor: number;
  readonly pendingCount: number;
  readonly sentMinor: number;
  readonly draftMinor: number;
  readonly approvedCount: number;
  readonly rejectedCount: number;
  readonly voidCount: number;
  /** Total time impact of approved change orders, in days. */
  readonly approvedDays: number;
}

export function summarizeProject(project: Project, cos: readonly ChangeOrder[]): ProjectSummary {
  const mine = cos.filter((c) => c.projectId === project.id);
  const sum = (pick: (c: ChangeOrder) => boolean) =>
    mine.filter(pick).reduce((s, c) => s + signedTotal(c), 0);
  const approvedMinor = sum(countsTowardSum);
  const sentMinor = sum((c) => c.status === 'sent');
  const draftMinor = sum((c) => c.status === 'draft');
  const count = (status: ChangeOrder['status']) => mine.filter((c) => c.status === status).length;
  return {
    project,
    originalMinor: project.originalMinor,
    approvedMinor,
    revisedMinor: project.originalMinor + approvedMinor,
    pendingMinor: sentMinor + draftMinor,
    pendingCount: count('draft') + count('sent'),
    sentMinor,
    draftMinor,
    approvedCount: count('approved'),
    rejectedCount: count('rejected'),
    voidCount: count('void'),
    approvedDays: mine.filter(countsTowardSum).reduce((s, c) => s + c.timeImpactDays, 0),
  };
}

export type LedgerRow =
  | {
      readonly kind: 'co';
      readonly number: number;
      readonly co: ChangeOrder;
      readonly signedMinor: number;
      readonly counted: boolean;
      readonly runningMinor: number;
    }
  | { readonly kind: 'deleted'; readonly number: number; readonly tombstone: Tombstone };

/**
 * The project ledger in number order: every change order (with whether it counts and the revised sum
 * after it, by number) and a row for each deleted draft so a gap in the numbers is explained.
 */
export function buildLedger(
  project: Project,
  cos: readonly ChangeOrder[],
  tombstones: readonly Tombstone[],
): readonly LedgerRow[] {
  const rows: LedgerRow[] = [];
  let running = project.originalMinor;
  const mine = cos.filter((c) => c.projectId === project.id);
  const entries = [
    ...mine.map((co) => ({ number: co.number, co, tombstone: null as Tombstone | null })),
    ...tombstones
      .filter((t) => t.projectId === project.id)
      .map((tombstone) => ({
        number: tombstone.number,
        co: null as ChangeOrder | null,
        tombstone,
      })),
  ].sort((a, b) => a.number - b.number);
  for (const e of entries) {
    if (e.co) {
      const counted = countsTowardSum(e.co);
      const signedMinor = signedTotal(e.co);
      if (counted) running += signedMinor;
      rows.push({
        kind: 'co',
        number: e.number,
        co: e.co,
        signedMinor,
        counted,
        runningMinor: running,
      });
    } else if (e.tombstone) {
      rows.push({ kind: 'deleted', number: e.number, tombstone: e.tombstone });
    }
  }
  return rows;
}

/** Text shown for a deleted draft's row, for example "CO-004 deleted draft". */
export const deletedLabel = (number: number): string => `${formatCoNumber(number)} deleted draft`;

/** Checks the never-reuse invariant for one project: unique numbers, and a counter past all of them. */
export function assertNumberIntegrity(
  project: Project,
  cos: readonly ChangeOrder[],
  tombstones: readonly Tombstone[],
): void {
  const numbers = [
    ...cos.filter((c) => c.projectId === project.id).map((c) => c.number),
    ...tombstones.filter((t) => t.projectId === project.id).map((t) => t.number),
  ];
  if (new Set(numbers).size !== numbers.length)
    throw new RangeError(`Project "${project.name}" reuses a change order number`);
  if (numbers.some((n) => n >= project.nextNumber))
    throw new RangeError(
      `Project "${project.name}" has a next number that would reuse an existing one`,
    );
}

export type ProjectFilter = 'all' | 'pending' | 'changed';

/**
 * Narrows the home project list. Query matches project name, client, address or notes (ignoring case and surrounding
 * spaces); `pending` keeps projects with draft or sent change orders, `changed` keeps projects with approved ones.
 * Results keep their input order.
 */
export function filterProjects(
  summaries: readonly ProjectSummary[],
  query: string,
  filter: ProjectFilter = 'all',
): ProjectSummary[] {
  const needle = query.trim().toLocaleLowerCase();
  return summaries.filter((s) => {
    if (filter === 'pending' && s.pendingCount === 0) return false;
    if (filter === 'changed' && s.approvedCount === 0) return false;
    if (!needle) return true;
    return [s.project.name, s.project.client, s.project.address, s.project.notes].some((field) =>
      field.toLocaleLowerCase().includes(needle),
    );
  });
}
