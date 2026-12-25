# Patchyard

A free, offline planner for quilts pieced from one repeated block. It turns a finished size into a block count, one cutting list per fabric, binding, backing and the fabric to buy, and keeps track of what is cut.

- **Status:** building. Not submitted, not released, never seen running. Demand not validated. See `BRIEF.md`, `DESIGN.md`, `QA.md` and `publishing_status.json`.
- **Name:** working name, not cleared.
- **Identifier:** `app.runlumi.tiniapps.patchyard`

## Code

| Path              | What it holds                                                                                      |
| ----------------- | -------------------------------------------------------------------------------------------------- |
| `src/core/`       | Pure logic, no device imports: measures, cut sizes, layout, cutting list, plans, backup, reminders |
| `src/store.ts`    | Saved plans, one key each, in the app's SQLite key-value store                                     |
| `src/services/`   | Notifications and files                                                                            |
| `src/ui/`, `app/` | Components and screens                                                                             |
| `plugins/`        | Launch screen for both platforms                                                                   |
| `assets/*.svg`    | Sources of the icon and splash, drawn for this app                                                 |

## Commands

```sh
npm test -w @foundry/patchyard
npm run typecheck -w @foundry/patchyard
npm run bundle -w @foundry/patchyard
```

`EXPO_PUBLIC_DEMO_SEED=1` builds with sample plans, saves nothing and schedules nothing. Never use it for a store build.

## The maths

Lengths are whole numbers: sixteenths of an inch, or millimetres. The seam is stored as both seams together, so 0.75 cm is a whole number too.

| Piece                                | 1/4 in seam                                          | Any seam `s`, rounded up to 1/8 in or 1 mm |
| ------------------------------------ | ---------------------------------------------------- | ------------------------------------------ |
| Square                               | finished + 1/2 in                                    | finished + 2s                              |
| Half-square triangles, two at a time | finished + 7/8 in                                    | finished + s(2 + √2)                       |
| Flying geese, four at a time         | one: width + 1 1/4 in, four: height + 7/8 in         | width + s(2 + 2√2), height + s(2 + √2)     |
| Cut large, then trim                 | triangles and small squares + 1/8 in, large + 1/4 in | + 4 mm, + 8 mm                             |

Choices that change the amounts, all covered by worked examples in `tests/`:

- Blocks: the nearest whole number to the target; an exact half goes up.
- Long pieces (border, sashing between rows, binding, backing panels) are joined from strips, and every join uses up cloth: both seams for a straight join, the strip width for a diagonal binding join.
- Binding: perimeter plus 10 in or 25 cm. Backing: 4 in or 10 cm extra on each side, panels in the direction that needs less.
- Fabric to buy: all strip widths, plus the chosen spare, rounded up to 1/8 yd or 10 cm. The spare is not added to the backing. Shrinkage and print matching are not included.

## Rules to keep

- One unit system per plan. Never convert a size.
- Refuse a block whose pieces are finer than 1/8 in or 1 mm, and offer sizes that work.
- A tick belongs to one exact line. If the line changes, the tick goes, and the app says so first.
- Check a whole backup before adding anything. Restoring adds plans and never replaces one.
- Never give a removed fabric's id to another fabric. Never write settings that were not read first.
- Save an edit against the plan as it is stored now (`prepareSave`), never over it blindly.
- Keep plans that cannot be read, count them, and never write over them.
