import { en } from '../i18n/locales/en.ts';
import type { ErrorCode, ErrorMap, FieldLabel, LabelledErrorCode, Strings } from '../i18n/types.ts';

type Arg = string | number;
type PlainErrorCode = Exclude<ErrorCode, LabelledErrorCode>;

/** Calls one entry of an error table. The table is typed per code; here the arguments are already matched to it. */
function render(table: ErrorMap, names: Strings['fieldNames'], code: ErrorCode, args: readonly Arg[], field: FieldLabel | null): string {
  const entry: unknown = table[code];
  if (typeof entry === 'string') return entry;
  const make = entry as (...values: readonly Arg[]) => string;
  return field === null ? make(...args) : make(names[field]);
}

/**
 * A RangeError whose English text is the `message` (so logs and tests read plainly) and which carries its code
 * and arguments, so the screen can show it in the app language with `errorText`.
 */
export class LocalizedError extends RangeError {
  readonly code: ErrorCode;
  readonly args: readonly Arg[];
  readonly field: FieldLabel | null;

  constructor(code: ErrorCode, args: readonly Arg[], field: FieldLabel | null) {
    super(render(en.errors, en.fieldNames, code, args, field));
    this.name = 'RangeError';
    this.code = code;
    this.args = args;
    this.field = field;
  }

  text(s: Strings): string {
    return render(s.errors, s.fieldNames, this.code, this.args, this.field);
  }
}

/** Throws a message that has no field name in it. */
export function fail<K extends PlainErrorCode>(code: K, ...args: Parameters<ErrorMap[K] extends (...a: never[]) => string ? ErrorMap[K] : () => string>): never {
  throw new LocalizedError(code, args as readonly Arg[], null);
}

/** Throws a message about one record field ("Test name is required"). */
export function failField(code: LabelledErrorCode, field: FieldLabel): never {
  throw new LocalizedError(code, [], field);
}

/** The text of a caught error in the app language. Errors that are not ours keep their own message. */
export function errorText(e: unknown, s: Strings, fallback: string): string {
  if (e instanceof LocalizedError) return e.text(s);
  return e instanceof Error ? e.message : fallback;
}
