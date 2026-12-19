# FlareCheck — product-specific design brief

Status: engineering-candidate brief, 2026-12-05. Every audience and usability statement below is an **assumption**
until five target users are observed.

**Audience / accessibility needs:** Independent fire inspectors and fire-protection service technicians who walk a
building with a phone in one hand. They often wear gloves, work in stairwells and plant rooms in poor light, and need
to see the next unchecked item at arm's length. They need large targets (≥ 56pt for the result buttons), high
contrast in both themes, and full screen-reader support for each item's result.

**One job the first screen must accomplish:** Show what needs attention: open deficiencies across all sites and sites
whose next inspection is due. One primary action starts an inspection at a site.

**Current alternative, point of improvement, and competitor screenshots:** Paper forms or a clipboard, then typing a
report at night, or enterprise inspection suites priced per seat. FlareCheck replaces the night-time retyping. The
report PDF exists the moment the walk ends, and deficiencies carry forward to the next visit. Competitor captures:
TODO before release (human).

**Design thesis and enduring principles:** _A walk, not a form._ Each inspection is a vertical rail of items. Each
item is answered with one of three large result buttons (Pass / Deficient / N/A), and the rail scrolls the next
unanswered item into view. What should endure is the clear three-state result, deficiencies that cannot be lost,
and the dated, unedited record. Platform materials and colour values can evolve.

**Distinct content hierarchy / primary action flow:**

1. Home: an "Open deficiencies" count (large numeral), then a "Due" list of sites with next-due dates, then all sites.
   Header action: New inspection.
   Tapping the count opens **Open deficiencies**: severity filter buttons (All / Critical / Major / Minor) with
   global counts, live "Showing X of Y open" count, selected state, one tap to isolate a severity and tap again to
   reset; zero-count filters are disabled. With no open findings, the screen shows a designed empty state.
2. Site: name, address, contact, inspection interval in months, inspection history, and open deficiencies.
3. Inspection walk: progress "12 of 30 answered", a section header such as "Extinguishers", then item rows. Each row
   has the item text, three result buttons and, if Deficient, a note field and a severity (Minor / Major / Critical).
   Footer: Finish walk (makes the report).
4. Report: summary counts and a deficiency list, then Share PDF.
5. Deficiency detail: mark corrected with a date and a note. A corrected deficiency stays in history.
6. Checklists: user-editable templates of sections and items. Starter template "General building walk" uses generic
   headings only (Extinguishers, Exit signs and lighting, Emergency lighting, Alarm panel, Sprinkler and standpipe,
   Fire doors, Egress paths, Kitchen hood, Housekeeping). No code citations.

Data: `sites`, `templates` (sections → items, ordered), `inspections` (site, template snapshot as JSON so later
template edits never rewrite history, date, inspector name, status draft|finished), `results` (inspection, item key,
result, severity, note), `deficiencies` (derived when an inspection is finished: site, item text, severity, found on,
corrected on, correction note). A finished inspection is read-only. A draft can be resumed or deleted with
confirmation.

**Typography / type scales / number treatment:** System condensed caps for section headers (`Avenir Next Condensed` on
iOS, `sans-serif-condensed` on Android), system body text for items, and tabular numerals for counts and dates. The
deficiency count is the largest element on home (44pt).

**Semantic light + dark palettes:** Warm paper and charcoal, with signal red reserved for deficiencies and critical
items.

- Light: canvas `#F4F1EC`, panel `#FFFFFF`, well `#E8E3DA`, ink `#1B1A19`, muted `#57524B`, rule `#CFC8BC`,
  accent (actions) `#1F4E79`, pass `#1E6B3A`, deficient `#B3261E`, na `#57524B`, onAccent `#FFFFFF`.
- Dark: canvas `#161514`, panel `#211F1D`, well `#2C2926`, ink `#F3EFE8`, muted `#BDB5AA`, rule `#45403A`,
  accent `#8DB8E8`, pass `#7FD19A`, deficient `#FF9D92`, na `#BDB5AA`, onAccent `#0B1A2A`.
  A result is always shown as a word and an icon glyph (✓ / ! / –), never colour alone.

**Shape / spacing / density:** Squared 6pt corners, which reads as a printed form. Item rows are separated by hairlines
inside a panel. Result buttons form a segmented row of three equal 56pt-tall cells. The density is low because the app
is used while walking.

**Art direction, image roles, and sources:** No illustration. The icon is an original flame-in-checkbox mark in warm
red on charcoal (SVG authored in-repo). No stock imagery.

**Motion and reduced-motion equivalent:** After an answer, the list scrolls the next unanswered item into view with a
220ms ease-out scroll, plus a selection haptic. With reduced motion the jump is instant and there is no haptic change.

**First run, empty, loading, success, offline, error and recovery states:** On first run, home explains that the app
keeps inspection records on this phone and offers "Add your first site". The empty deficiency state says "No open
deficiencies". A finished walk shows a success summary with Share PDF. The app is always offline. A database error
shows a retry action. Finishing with unanswered items asks for confirmation and marks them "Not checked" in the
report.

**Platform differences and native components:** Native stack with swipe-back, form sheets as modals, the OS date
picker, `Alert` confirmations and the system share sheet. Android uses a 48dp minimum and the hardware back button
exits the walk with a draft-saved toast.

**Localization / RTL / dynamic-type checks:** Item text wraps without truncation. Result buttons stack vertically
above the large accessibility text sizes. Layout uses start/end.

**Usability targets:** A first-time inspector creates a site, walks the 30-item starter checklist marking 3
deficiencies and shares a PDF in under 6 minutes without coaching, with zero lost answers. On the demanding
dataset (200 sites, 1,500 inspections) a critical open finding is isolated from the home count in two taps.

**Three design anti-patterns / explicit do-not-copy list:** (1) Do not show a dense spreadsheet grid of items.
(2) Do not imply code compliance: no "NFPA compliant" or "passes inspection" claims. The report says "Findings
recorded by the inspector". (3) Do not show red anywhere except deficiencies.

**Date, owner and design-review evidence:** 2026-12-05, App Foundry agent draft. 2026-12-16: open deficiencies
gained severity filters with pure `countDeficiencies` / `filterDeficiencies` tests and simulator captures
recorded in QA.md. Human design review and five-user timing remain pending.

## Performance budgets

Devices (assumed): iPhone SE (3rd gen) on iOS 26 and Pixel 6a on Android 16, both at 60Hz. Dataset: normal is 20
sites and 60 inspections; demanding is 200 sites and 1,500 inspections. Flow: open the app, start an inspection,
answer 30 items, finish and make the PDF.

```json
{
  "ios": {
    "coldStartP90Ms": 1500,
    "feedbackP95Ms": 100,
    "slowFramesPercent": 2,
    "peakMemoryMiB": 230,
    "downloadMiB": 40
  },
  "android": {
    "coldStartP90Ms": 2200,
    "feedbackP95Ms": 150,
    "slowFramesPercent": 4,
    "peakMemoryMiB": 280,
    "downloadMiB": 45
  }
}
```
