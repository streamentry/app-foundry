import {
  makeChangeOrder, makeLineItem, makeProject, makeTombstone,
  type ApprovalMethod, type ChangeOrder, type LineItem, type Project, type Reason, type Status, type Tombstone, type VoidRecord,
} from '../domain/index.ts';
import type { CoRow, LineRow, ProjectRow, TombRow } from './schema';

export const toProject = (r: ProjectRow): Project => makeProject({
  id: r.id, name: r.name, client: r.client, address: r.address, currency: r.currency,
  originalMinor: r.original_minor, nextNumber: r.next_number, notes: r.notes,
});

export const toLine = (r: LineRow): LineItem => makeLineItem({
  id: r.id, description: r.description, qtyHundredths: r.qty_hundredths, unit: r.unit, unitPriceMinor: r.unit_price_minor,
});

export const toTombstone = (r: TombRow): Tombstone => makeTombstone({ projectId: r.project_id, number: r.number, deletedOn: r.deleted_on });

export function toChangeOrder(r: CoRow, lines: readonly LineItem[]): ChangeOrder {
  return makeChangeOrder({
    id: r.id, projectId: r.project_id, number: r.number, title: r.title, description: r.description,
    reason: r.reason as Reason, isCredit: r.is_credit === 1, timeImpactDays: r.time_impact_days, taxBps: r.tax_bps, lines,
    status: r.status as Status, createdOn: r.created_on, sentOn: r.sent_on,
    approval: r.approver_name !== null && r.approved_on !== null && r.approval_method !== null
      ? { approverName: r.approver_name, approvedOn: r.approved_on, method: r.approval_method as ApprovalMethod, note: r.approval_note ?? '' }
      : null,
    rejection: r.rejected_on !== null ? { rejectedOn: r.rejected_on, note: r.rejection_note ?? '' } : null,
    voided: r.voided_on !== null && r.void_reason !== null && r.void_from !== null
      ? { voidedOn: r.voided_on, reason: r.void_reason, from: r.void_from as VoidRecord['from'] }
      : null,
  });
}

export const coParams = (c: ChangeOrder, now: string): (string | number | null)[] => [
  c.id, c.projectId, c.number, c.title, c.description, c.reason, c.isCredit ? 1 : 0, c.timeImpactDays, c.taxBps, c.status,
  c.createdOn, c.sentOn, c.approval?.approverName ?? null, c.approval?.approvedOn ?? null, c.approval?.method ?? null,
  c.approval?.note ?? null, c.rejection?.rejectedOn ?? null, c.rejection?.note ?? null, c.voided?.voidedOn ?? null,
  c.voided?.reason ?? null, c.voided?.from ?? null, now,
];

export const CO_INSERT = `INSERT INTO change_orders (id, project_id, number, title, description, reason, is_credit, time_impact_days,
  tax_bps, status, created_on, sent_on, approver_name, approved_on, approval_method, approval_note, rejected_on, rejection_note,
  voided_on, void_reason, void_from, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

export const CO_UPDATE = `UPDATE change_orders SET title=?, description=?, reason=?, is_credit=?, time_impact_days=?, tax_bps=?,
  status=?, sent_on=?, approver_name=?, approved_on=?, approval_method=?, approval_note=?, rejected_on=?, rejection_note=?,
  voided_on=?, void_reason=?, void_from=?, updated_at=? WHERE id=?`;

export const coUpdateParams = (c: ChangeOrder, now: string): (string | number | null)[] => {
  const p = coParams(c, now);
  // Drop id, project_id, number, created_on (immutable columns), then append the id for the WHERE clause.
  return [p[3], p[4], p[5], p[6], p[7], p[8], p[9], p[11], p[12], p[13], p[14], p[15], p[16], p[17], p[18], p[19], p[20], p[21], c.id] as (string | number | null)[];
};

export const LINE_INSERT = `INSERT INTO line_items (id, change_order_id, position, description, qty_hundredths, unit, unit_price_minor)
  VALUES (?, ?, ?, ?, ?, ?, ?)`;
export const lineParams = (coId: string, l: LineItem, position: number): (string | number)[] => [
  l.id, coId, position, l.description, l.qtyHundredths, l.unit, l.unitPriceMinor,
];

export const PROJECT_INSERT = `INSERT INTO projects (id, name, client, address, currency, original_minor, next_number, notes, created_at, updated_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
export const projectParams = (p: Project, now: string): (string | number)[] => [
  p.id, p.name, p.client, p.address, p.currency, p.originalMinor, p.nextNumber, p.notes, now, now,
];
