# Hireshot: product brief

Queue entry: rank 78, Q26-A21, "Rental return inspection". Written 2026-12-25 by the launch-factory run of 02:30,
before any code. Status: **demand not validated**. Built under the owner's request for one new product per run; no
field test was done first. "Hireshot" is a working name, checked with one web search on 2026-12-25 (no product of
that name found; not a trademark search).

## User and job

- **User:** a person or a small crew that hires equipment for a job and gives it back: a mini excavator, a trailer,
  a scissor lift, a floor sander, a pressure washer, a camera or lens kit, a van. A landscaper, a builder, a
  weekend renovator, a freelance camera operator.
- **Job:** at pick-up, record the condition the thing was in (dents, scratches, tyres, glass, hour meter, fuel
  gauge). At return, take the same views again, so that each "going out" picture has a matching "coming back"
  picture, and hand the hire desk or keep a dated record that shows both side by side.
- **Today's workaround:** a burst of photos in the camera roll at pick-up, forgotten at return, never matched, and
  hard to find three weeks later when a damage charge arrives (assumption; nobody was observed).
- **Search phrase (one, hypothesis, en-US):** `rental return inspection`. Search volume: unknown.
- **Where it is used:** in a hire yard or on a site, standing, outdoors, often in bright light or dusk, with gloves
  on or dirty hands, often with no signal. No account.

## Competitors (store data and pages read 2026-12-25 through web search and Apple's public lookup; none installed)

Every comparison below is a hypothesis taken from listings and vendors' own pages. Rating counts are US App Store
counts on 2026-12-25; Google Play numbers are unknown.

| Product         | Link                                                                      | What it does                                                                               | Why it is comparable                                      | Price                                 |
| --------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | --------------------------------------------------------- | ------------------------------------- |
| Record360       | https://record360.com/ , https://apps.apple.com/app/record360/id890582784 | Photo and video condition records for rental companies, with an account and a back office. | The same record, made by the owner's side of the counter. | Business subscription; price not read |
| DAMAGE iD       | https://apps.apple.com/app/id1024284443                                   | Before and after photos for rental fleets (19 ratings, updated 2026-12-19).                | Same pairing idea, sold to the rental business.           | Subscription; price not read          |
| SceneSeal       | https://alternativeto.net/software/sceneseal/about/                       | For people renting a car: shows the pick-up photo while taking the return photo.           | The closest thing to our idea, for cars only.             | Not read                              |
| CarProof        | https://apps.apple.com/app/id6736399110                                   | Rental car photo record (1 rating, updated 2026-11-29).                                    | Renter's side, cars only.                                 | $1.99                                 |
| RentCheck       | https://apps.apple.com/app/id1134017691                                   | Guided property inspections for tenants and landlords (21,601 ratings).                    | The leader in guided photo inspections, for homes.        | Free for tenants; account             |
| The camera roll | (built in)                                                                | The strongest free alternative.                                                            | What a renter uses today (assumption).                    | Free                                  |

One round of searches on 2026-12-25 found no phone app aimed at the person who hires equipment. That is a few
searches, not proof that none exists.

## Recurring complaint

For the renter's side of equipment hire: **unknown** (no rival to read reviews of). In neighbouring apps, recent
low-star reviews repeat two things: freezes and failed uploads (DAMAGE iD, 2026-06-15 and 2024-07-10) and camera
failures and very long inspections (RentCheck, 2026-01-26 and 2026-07-22). Sample: at most the newest 50 reviews of
each, read by a research agent; not a count.

## Our measurable advantage (hypothesis, not tested against anything)

1. **Every outgoing picture gets its match.** At return the camera shows the outgoing picture as a faint ghost over
   the live view, so the new picture is taken from the same place. The return is finished when every view is
   matched, and the app says how many are left. The camera roll cannot do this; SceneSeal does it for cars only.
2. **Nothing to upload.** Pictures stay on the phone. No account, no signal, nothing that can fail in a hire yard.
3. **A short walk-round.** A view list (front, left, rear, right, controls, hour meter, fuel gauge, existing
   damage) that the user can cut down or extend, taken one after another without leaving the camera.
4. **A paper to hand over.** One PDF per hire with the pairs side by side, the phone's times, meter readings and
   notes, shared from the phone.

Targets to measure on a phone (none measured yet): a pick-up walk-round of eight views in under 90 seconds; a
return of eight views with every pair matched in under 2 minutes; the record of a hire from three weeks ago found
in two touches from a cold start.

## Stop condition

Stop and park the idea if a screen check shows that the ghost does not help a person retake the same view (pairs
no better aligned than free-hand), or if five people who hire equipment see no use for it. Do not submit before a
run on a real phone: the camera is the product and a simulator has none.

## Standalone or suite

Standalone. No Foundry app takes or compares photos. Nearest siblings by subject: **LiftSheet** (a mechanic grades
a customer's car and prices repairs; no photos, a sheet of lines) and **SweepProof** (a cleaner's visit log; no
photos). Neither overlaps the task. By structure the nearest are the trackers of this task (Crateback, Coreturn):
Hireshot must not reuse their home board, supplier lists or statement flow. Its first screen is the hires with
their picture strips, and its main screen is a camera. Before submission it must be looked at beside them on a
screen (Apple guideline 4.3).

## Scope of 1.0

- **A hire:** what it is, who it is from (free text, remembered for next time), agreement number (optional), out
  time, due-back time (optional), deposit (optional, whole minor units), a note.
- **Going out:** a walk-round with a view list. Each picture has a view name, the phone's time, and optionally a
  mark "already damaged" with a short note. Hour-meter and fuel readings can be typed next to their pictures.
  Extra views can be added.
- **Coming back:** the same views in the same order, each with the outgoing picture as a ghost over the camera
  (strength adjustable, can be switched off). A view can be skipped with a reason. Progress "5 of 8 matched".
- **Compare:** each pair side by side and with a slider or a press-and-hold flip between the two; mark a pair
  "changed" with a note.
- **Report:** one PDF per hire (pairs, times, readings, notes, marks), shared through the share sheet. It carries
  the line that the pictures and times are the user's own record from this phone and are not independently
  verified.
- **Deposit:** a returned hire stays "deposit open" until the user marks it refunded (amount may be short) or
  kept. No payments.
- **Housekeeping:** pictures are stored reduced in size in the app's own folder; the app shows how much space each
  hire uses; deleting a hire deletes its pictures after confirmation; backup and restore including pictures; CSV
  of the hire list.
- **Return nudges (local notifications, asked for after the first finished walk-round):** due back tomorrow with
  the count of views to match; returned but deposit still open after the user's chosen number of days; an old
  finished hire whose pictures could be cleared. Caps, quiet hours, back-off and a switch per kind.
- **Review prompt** after three finished returns on three different days, under the repo's limits.
- Free. No billing, no account, no location, no upload. Anonymous usage statistics through `@foundry/telemetry`
  only (never a picture, a name or a note).

## Not in 1.0

Video, automatic damage detection, signatures, GPS or map, cloud sync, sharing a hire between phones, the rental
company's side (fleets, customers), anything that calls the record legal proof.

## Unknown

Demand; whether renters would open an app at the yard; how well a ghost helps on large machines; picture storage
growth over a season; names in other languages; the trademark state of the name.
