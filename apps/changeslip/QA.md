# ChangeSlip QA

Record only what was actually run. Screenshots go in `qa/`. All steps on iOS and Android, light and dark.

## Automated (run before every build)

- `npm test -w @foundry/changeslip`: money parsing and rounding, the full status machine including every rejected
  transition, never-reused numbers and tombstones, ledger and revised sum, home project search/filters, form parsing,
  CSV escaping, backup round-trip and rejection, PDF escaping, palette contrast.
- `npm run typecheck -w @foundry/changeslip`, `npx eslint apps/changeslip`,
  `node scripts/check-pro-vertical-apps.mjs changeslip`.

## Device script

### First run and empty states

- [ ] Clean install: home shows "Add a project with its original contract amount" and the button "Add your first project".
- [ ] Add a project with an empty or invalid amount ("-5", "1.234", "abc"): rejected with a clear message, nothing saved.
- [ ] Add a project (name, client, amount 250,000.00, USD). Home shows the revised sum 250,000.00 and "No pending change orders".
- [ ] Home Search/Filtered: search project name, client, address and notes; filter All, Pending COs and Changed; live "Showing X of Y projects" count updates; Clear resets; no matches shows No matching projects with Clear search; selected/active key state is announced; deleted/draft flow unaffected.
- [ ] Open the project: ledger reads "No change orders yet".

### Writing and numbering

- [ ] New change order shows "CO-001" before saving. Add two lines, e.g. 2.5 hr at 120.00 and 1.5 m at 3.33, tax 8.25.
      Live total reads 330.16 (subtotal 305.00, tax 25.16). Save.
- [ ] A second CO is CO-002. Delete its draft (confirm). The ledger shows "CO-002 deleted draft". A new CO is CO-003.
- [ ] Credit toggle: the total shows as negative and the revised sum falls when approved.
- [ ] Line with quantity 0, price "-1" or "1.234": rejected with the line number.
- [ ] Time impact "1.5" rejected; "0" accepted.

### Status machine

- [ ] Draft: Mark as sent (confirm), Edit draft, Void, Delete draft, Share PDF are offered. Nothing else.
- [ ] Sent: Record approval, Record rejection, Void are offered; Edit and Delete are not.
- [ ] Record approval: name required, date picker, method, note; confirmation shows the old and new revised sum. After
      saving: stamp reads APPROVED (lands with a short scale; instant with Reduce Motion on), slip is read-only,
      "Approval record, not an electronic signature" is shown.
- [ ] Rejected: stays on the ledger, greyed, "not counted". Void: reason required; voiding an approved CO removes it from the sum.
- [ ] Approved, rejected and void slips cannot be edited or deleted; void is terminal.
- [ ] Change the project's currency after it has COs: refused.

### Sums

- [ ] Revised sum = original + approved only; the pending line = draft + sent. Check a hand total to the cent with 3 COs.
- [ ] Edit the original amount: the revised sum recalculates.

### PDF, export, backup, restore, delete

- [ ] Share PDF on a slip (draft, sent, approved): business name and contact appear if set; slip shows the revised sum and, for
      open slips, the sum if approved. Share the project ledger as PDF: deleted-draft rows present.
- [ ] Titles or notes containing `<b>`, `&` and quotes appear literally in the PDF.
- [ ] Export CSV opens the share sheet; a title `=1+1` opens as text in a spreadsheet; no cell starts with a minus.
- [ ] Backup, delete all, restore: projects, COs, statuses, approval records and deleted-draft numbers all return and the
      next number still skips deleted ones. A malformed or edited file is rejected with no change.
- [ ] Restore asks for confirmation naming counts. Delete all asks twice. Delete project and Delete draft ask once.

### Settings

- [ ] Business name, contact and default tax save and are offered on the next CO. Privacy and Support links open.
- [ ] Settings shows "Share anonymous usage statistics" (only in a build with telemetry configuration). It is on by default; turning it off sends nothing and the choice survives a restart.

### Accessibility and layout

- [ ] VoiceOver / TalkBack: project cards read name, revised sum and pending; ledger rows read number, title, status, amount and
      counted or not counted; status is always a word; buttons and fields are labelled.
- [ ] Largest Dynamic Type / font scale: amounts shrink instead of truncating; the 34pt revised sum fits; forms scroll.
- [ ] Dark mode: slips, stamps and greyed rows stay legible. Targets are at least 44pt on iOS and 48dp on Android.
- [ ] RTL language: layout mirrors; amounts stay readable. iPad and landscape: content column stays at most 720pt.
- [ ] Error recovery: force a storage error (low disk) and confirm the banner appears and nothing is half-saved.

## Results

| Date       | Build                                         | Device | Result                                   |
| ---------- | --------------------------------------------- | ------ | ---------------------------------------- |
| 2026-12-05 | JS bundle only (`expo export --platform ios`) | none   | Bundles. No device or simulator run yet. |

| 2026-12-16 | Release simulator build (`xcodebuild`, JS entry-09f6e6a0…) | iPhone 17 Pro simulator, iOS 26.5 | Fresh build succeeded after `pod update --no-repo-update`; seeded 4 projects (one approved+one pending, one pending, one approved, one empty). Captured home light/dark and filtered-search light/dark with query "oak" + Pending COs showing "Showing 1 of 4 projects" to `/Volumes/SANDISK-Data/app-foundry-builds/changeslip/qa/`. Filtered state used a temporary initial-state change for headless capture; source restored and final build rebuilt. No physical device, Android emulator, VoiceOver/TalkBack, large-text or 150-project performance run yet. |
