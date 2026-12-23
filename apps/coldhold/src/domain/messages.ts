/**
 * User-visible domain messages as descriptors. Domain code stays free of device imports: it returns or throws a
 * message key (and values), and the UI translates it with its own `t`. The English text is also kept in
 * `UserError.message` so logs, exports and tests read plainly.
 */
import { createTranslator } from '@foundry/i18n/core';
import { en } from '../i18n/en.ts';

export type MessageKey = Extract<keyof typeof en, string>;
/** A value is plain text, a number, a nested descriptor, or a list of descriptors (joined with `list.sep`). */
export type MsgVars = Readonly<Record<string, string | number | Msg | readonly Msg[]>>;
export interface Msg {
  readonly key: MessageKey;
  readonly vars?: MsgVars;
}
/** Shape of the app's `t` function (and of the English one used by tests and logs). */
export type TFn = (key: MessageKey, vars?: Readonly<Record<string, string | number>>) => string;

export const tEn: TFn = createTranslator(en, null, 'en').t;

export const msg = (key: MessageKey, vars?: MsgVars): Msg => (vars ? { key, vars } : { key });

/** Translates a descriptor; nested descriptors in its values (such as a noun) are translated first. */
export function renderMsg(t: TFn, m: Msg): string {
  const vars: Record<string, string | number> = {};
  for (const [name, value] of Object.entries(m.vars ?? {})) {
    if (typeof value !== 'object') vars[name] = value;
    else if (Array.isArray(value)) vars[name] = (value as readonly Msg[]).map((item) => renderMsg(t, item)).join(t('list.sep'));
    else vars[name] = renderMsg(t, value as Msg);
  }
  return t(m.key, vars);
}

/**
 * A RangeError the UI can translate: `msg` carries the key; `message` is the English text, or `detail` when the
 * exact cause is only useful to a developer (a damaged file, a broken invariant).
 */
export class UserError extends RangeError {
  readonly msg: Msg;

  constructor(key: MessageKey, vars?: MsgVars, detail?: string) {
    const descriptor = msg(key, vars);
    super(detail ?? renderMsg(tEn, descriptor));
    this.msg = descriptor;
  }
}

/** Translates an error if it is a UserError, otherwise returns the fallback text. */
export function errorText(t: TFn, error: unknown, fallback: MessageKey): string {
  return error instanceof UserError ? renderMsg(t, error.msg) : t(fallback);
}
