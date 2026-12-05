# SoloLedger

A cash book on a paper tape. Income and expenses for sole traders and freelancers, with the user's own tax rates, quarter
totals and an open CSV. Rank 10 of the life-admin cohort (`docs/research/2026-12-05-life-admin-cohort.md`).

**Scope disclaimer.** SoloLedger records the figures you enter and does the arithmetic. It is a record of your entries,
not tax or accounting advice, and nothing is filed or sent anywhere. There are no built-in VAT or GST rates: every rate is
one the user names and types, and 0 is always available. No bank feeds, no WhatsApp or SMS capture, no receipt scanning,
no sync, no AI, no filing and no compliance claims.

**Launch.** Free first (`AGENTS.md`): no billing library, no Pro gate, no paywall. The report's target price of
$49/month is an **unvalidated hypothesis** from a model-generated market scan. A human may revisit it after a few months
of store analytics.

## What is in it

- Tape (home): the current quarter's Income, Expenses and Tax position pinned at the top (tax position at 30pt), and one
  continuous list of entries, oldest first, newest at the bottom like a till roll. Each line shows date, category glyph,
  description, signed gross and the running balance, all in a monospaced face. A torn zigzag edge after each earlier
  quarter carries that quarter's subtotals. At large text the line drops to two rows with the balance below.
- Add entry: a custom keypad sheet (64pt keys, decimal key follows the device), income or expense, description,
  category chips, tax-rate chips from the user's saved rates plus "No tax", includes or excludes tax, date, payment method
  label and note. A live net, tax and gross preview shows the working.
- Entry: formula, status, Edit and Void while the quarter is open; Adjust when it is in a closed quarter.
- Quarters: calendar quarters or a user-set start month for quarter 1. A quarter is OPEN or CLOSED. Closing is allowed
  after the quarter's last day. Closed lines are read-only; corrections are new adjusting lines dated in an open quarter
  that point at the original. Reopening needs a reason, and every close and reopen stays in the quarter's history.
- Settings: business name, currency, quarter start month, tax rates, categories, CSV export, JSON backup and restore,
  delete all (confirmed twice), privacy and support links, the scope note.

## Money rules

Integer cents. Rates in basis points the user typed (over 100 % is rejected). One rounding per line, half-up:
tax included `tax = round(gross x bp / (10,000 + bp))`, `net = gross - tax`; tax excluded `tax = round(net x bp / 10,000)`,
`gross = net + tax`. Each line stores its own basis points, so changing or deleting a rate never alters a past line.
Quarter: income net, expense net, tax collected = sum of income tax, tax paid = sum of expense tax, tax position =
collected minus paid, profit before tax = income net minus expense net. Running balance = sum of signed gross over active
lines. Void lines are shown struck through and left out of every total.

## Structure

`src/domain` is pure, immutable and importable by Node tests (no React Native or Expo). `src/data` is expo-sqlite (WAL,
foreign keys, `user_version`, parameterized statements, an entry counter that only goes up; status and quarter-lock
checks run against the stored rows inside the transaction). `src/services` holds the PDF share and file export. `app/`
holds the expo-router screens.

CSV column order: Ref, Date, Quarter start, Kind, Status, Description, Category, Payment method, Amount entered, Amount
type, Tax rate %, Net, Tax, Gross, Money in, Money out, Adjusts, Void reason, Note. One row per entry, voided entries
included. Amounts are plain 0.00 text and never negative. Cells starting with `= + - @` tab or CR get a leading `'`.

## Run and test

```sh
npm run ios -w @foundry/sololedger
npm test -w @foundry/sololedger
npm run typecheck -w @foundry/sololedger
npx --no-install eslint apps/sololedger
node scripts/check-pro-vertical-apps.mjs sololedger
```

## Differences from existing apps

- CabQuote and ChangeSlip: SoloLedger is one continuous tape with tear lines, not documents or slips (composition); its
  home is a pinned quarter position, not money owed or a contract sum (hierarchy); every figure is set in a monospaced face,
  not tabular sans (typography); tape lines are dense with 1pt rules and no corner radius, not panels with a chip radius
  (shape and density).
- Folio prototype and family-budget-envelopes: SoloLedger records taxable trade entries, not invoice numbers or envelopes.

## Release status

Engineering candidate, not a release candidate. `docs/RELEASE.md` still requires signed builds, physical-device QA,
measured performance budgets, independent review, store records and explicit human authorization. A human must also
review every tax-related claim and the privacy statements.
