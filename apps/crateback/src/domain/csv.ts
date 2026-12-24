import type { Book } from './types.ts';

/** A text cell that a spreadsheet will not run as a formula and that keeps commas, quotes and line breaks intact. */
export function cell(text: string): string {
  const guarded = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\r\n]/.test(guarded) ? `"${guarded.replaceAll('"', '""')}"` : guarded;
}

/** Every line ever recorded, oldest first, voided lines included and marked. */
export function entriesCsv(book: Book): string {
  const customer = (id: string): string => book.customers.find((c) => c.id === id)?.name ?? id;
  const type = (id: string): string => book.types.find((t) => t.id === id)?.name ?? id;
  const lines = [...book.entries]
    .sort((a, b) => (a.day === b.day ? a.at - b.at : a.day < b.day ? -1 : 1))
    .map((e) =>
      [
        e.day,
        cell(customer(e.customerId)),
        cell(type(e.typeId)),
        String(e.out),
        String(e.back),
        String(e.lost),
        cell(e.note),
        e.voidedAt === null ? '' : 'yes',
        cell(e.stopId),
      ].join(','),
    );
  return ['day,customer,crate,out,back,lost,note,voided,stop', ...lines].join('\r\n') + '\r\n';
}
