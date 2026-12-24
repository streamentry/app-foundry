# Zoneflag: product brief

Queue entry: rank 124, Q26-B12, "Sprinkler zone map". Written 2026-12-25, before any code.

**Demand not validated.** No homeowner was asked, no field test was run, search volume is unknown. The scheduled
launch-factory task picked this entry; ranks before it are not judged here.

**"Zoneflag" is a working name and is not cleared.** No trademark or store search was made for it.

## User and job

- **User:** a homeowner with an in-ground sprinkler system and any controller. No smart controller needed.
- **Job:** know which controller station waters what, where every head, valve box, shut-off and backflow preventer is,
  and what was repaired. Then spring start-up, a broken head or a buried valve box takes minutes instead of an
  afternoon of probing the lawn.
- **Moments:** the first walk after buying the house; spring; the day a head breaks; the day a fitter asks where the
  valves are; autumn.
- **One search phrase (hypothesis, en-US):** `sprinkler zone map`. Supporting words: offline, no account. Volume: unknown.

## What people use now, read on 2026-12-25

One web search for each. Listings and help pages only: nothing was installed, so every comparison is a hypothesis.

| Product                       | Link                                                                                                                 | What it is                                                                                                                                             | Price, ratings, version | Works offline                                       |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------- | --------------------------------------------------- |
| YardPro: Irrigation Mapping   | https://apps.apple.com/us/app/id6502873313                                                                           | Pins valves, zones and lines on Google Maps or Mapbox tiles, with photos and notes. Listing says designed for iPad. Connects to Rachio. Closest rival. | unknown                 | unknown                                             |
| Rachio Yard Map               | https://support.rachio.com/en_us/yard-map-for-rachio-3-controllers-r1I9v8yKv                                         | Zone boundaries and heads on a map, for Rachio 3 controllers only                                                                                      | unknown                 | unknown                                             |
| IrriGreen 2                   | https://apps.apple.com/us/app/irrigreen-2/id1496723952                                                               | Zone mapping for IrriGreen hardware only                                                                                                               | unknown                 | unknown                                             |
| AquaPlot                      | https://apps.apple.com/us/app/aquaplot/id6769367984                                                                  | Plans a new system; does not record an existing one                                                                                                    | unknown                 | unknown                                             |
| Tapigo Survey                 | https://apps.apple.com/app/id865727261                                                                               | Survey tool for contractors                                                                                                                            | unknown                 | unknown                                             |
| Paper sketch, flags and paint | https://www.epa.gov/sites/default/files/2020-04/documents/ws-outdoor-landscaping-find-it-flag-it-audit-checklist.pdf | The strongest free alternative. The EPA checklist has people find and flag heads; a forum answer says to draw a map and measure (link below)           | free                    | yes, until the flags are mown and the sheet is lost |

Forum advice to "draw a map, make measurements": https://texags.com/forums/61/topics/2738721

**Recurring complaint about rivals:** unknown. No reviews were sampled.

**Category leaders by revenue:** unknown.

## Our advantage (a hypothesis, not evidence)

1. **Any controller, on your own picture.** No map tiles, no account, no connection. An aerial tile rarely shows a head
   under a hedge; a photo from the porch does.
2. **The walk test.** One station on, one tap for each head that pops up. No form for each head.
3. **Two tapes find a buried box.** Distances from two fixed points put the lid at one spot on either side of the line
   between them. A dropped map pin is only as good as GPS on a small lot.
4. **The door chart.** The sheet that installers tape inside the controller door, made from the walk.

**Measurable target:** a six-station yard mapped in one walk test in under 15 minutes on a phone with its radios off; a
recorded valve box found from its card without probing. Neither is measured.

**Where we are weaker:** YardPro draws pipe runs and works on satellite tiles, and connects to a controller. Zoneflag
does none of that. A photo has perspective, so a picture is not to scale; only the tape measurements are.

**Stop condition:** if a side-by-side with YardPro on an iPhone shows that it does the same offline and as fast, park
this app or fold the door chart into another product. Also stop if three of five homeowners would rather keep paper
after one walk, or if fewer than 20 installs open the app in a second month, 60 days after a release.

## Offline promise and its test

Everything works without a connection from the first start: pictures, walk test, cards, PDF, backup, restore. There is no
download, account or activation. Test on the release build: install, switch on airplane mode, cold start, add a photo,
walk two stations, record a valve box, make the door chart PDF, make a backup, force quit, open again, restore on a second
phone. **Not checked:** no build has run anywhere.

The app sends anonymous usage statistics when there is a connection (`docs/TELEMETRY.md`); switching them off changes
nothing else.

## Standalone or part of another app

Standalone. The closest apps of our own, and why this is not a mode of one of them:

| Sibling   | What it shares                      | Why not there                                                                               |
| --------- | ----------------------------------- | ------------------------------------------------------------------------------------------- |
| Hireshot  | Photos taken by the user, a PDF     | It compares two pictures over time. Here one picture is a map that is written on for years. |
| Acrefolio | Same homeowner, dated service       | It is a list of systems with due dates. It has no place, and the question here is "where".  |
| Crateback | Nothing but the workshop's packages | Counts by customer.                                                                         |
| Skeinlot  | Nothing but the workshop's packages | Lots and amounts.                                                                           |

A reviewer should be able to tell this app apart with names and colors hidden: its home is a picture with flags on it,
not a list. `DESIGN.md` names six differences. Review date for this decision: first side-by-side on a device.

**4.3(a) risk.** Apple has rejected a product of this account as spam. What stands against that here is the picture
canvas, the walk test and the two-tape card, none of which exist in another app of ours. Whether Apple agrees is unknown.

## Not in scope

Controlling a controller, schedules, weather, water amounts or savings, pipe runs, GPS, satellite tiles, sharing one yard
between phones, advice on wiring, backflow rules or when to winterize.
