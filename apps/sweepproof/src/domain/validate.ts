/** Small strict validators shared by the domain constructors. Pure, no React Native imports. */

const ID_PATTERN = /^[A-Za-z0-9_-]{1,80}$/;

export function cleanId(value: unknown, label: string): string {
  if (typeof value !== 'string' || !ID_PATTERN.test(value)) throw new RangeError(`${label} is not a valid id`);
  return value;
}

/** Trims and checks length. Control characters other than newline are rejected. */
export function cleanText(value: unknown, label: string, max: number, required = false): string {
  if (typeof value !== 'string') throw new RangeError(`${label} must be text`);
  const trimmed = value.trim();
  if (required && trimmed.length === 0) throw new RangeError(`${label} is required`);
  if (trimmed.length > max) throw new RangeError(`${label} is too long (max ${max})`);
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(trimmed)) throw new RangeError(`${label} has invalid characters`);
  return trimmed;
}

export function cleanInt(value: unknown, label: string, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < min || value > max) {
    throw new RangeError(`${label} must be a whole number from ${min} to ${max}`);
  }
  return value;
}

export function cleanNullableInt(value: unknown, label: string, min: number, max: number): number | null {
  return value === null ? null : cleanInt(value, label, min, max);
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function expectRecord(value: unknown, label: string): Record<string, unknown> {
  if (!isRecord(value)) throw new RangeError(`${label} must be an object`);
  return value;
}

export function expectArray(value: unknown, label: string, max: number): readonly unknown[] {
  if (!Array.isArray(value)) throw new RangeError(`${label} must be a list`);
  if (value.length > max) throw new RangeError(`${label} has too many entries (max ${max})`);
  return value;
}
