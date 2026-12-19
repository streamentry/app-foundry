/** One value of a form field, as compared for unsaved changes. */
export type FieldValue = string | number | boolean | null | Date | readonly string[];

function isList(value: unknown): value is readonly string[] {
  return Array.isArray(value);
}

function sameValue(a: FieldValue | undefined, b: FieldValue | undefined): boolean {
  if (a instanceof Date || b instanceof Date) {
    return a instanceof Date && b instanceof Date && Object.is(a.getTime(), b.getTime());
  }
  if (isList(a) || isList(b)) {
    return isList(a) && isList(b) && a.length === b.length && a.every((item, i) => item === b[i]);
  }
  return a === b;
}

/** True when any field differs between the two snapshots. A missing key counts as a change; null and '' do not match. */
export function fieldsChanged(a: Readonly<Record<string, FieldValue>>, b: Readonly<Record<string, FieldValue>>): boolean {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const key of keys) {
    if (!Object.prototype.hasOwnProperty.call(a, key) || !Object.prototype.hasOwnProperty.call(b, key)) return true;
    if (!sameValue(a[key], b[key])) return true;
  }
  return false;
}
