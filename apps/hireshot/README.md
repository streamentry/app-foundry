# Hireshot: rental return photos

A free, offline camera app for people who hire equipment. It takes a set of pictures when the thing goes out, lays each
one over the camera when it comes back, and puts the pairs into one PDF.

- **Status:** built in code, not released, not submitted. Never run on a simulator, an emulator or a device; the camera
  has never been used. Demand not validated. See `BRIEF.md`, `DESIGN.md` and `QA.md`.
- **Identifier:** `app.runlumi.tiniapps.hireshot`. The name is a working name, not cleared.
- **Exports:** a PDF for each hire, the list as CSV, everything with pictures as a backup file.

## Where things are

| Path                  | What it holds                                                                          |
| --------------------- | -------------------------------------------------------------------------------------- |
| `src/core/hire.ts`    | A hire, its views, and every step it can take, with the reasons for refusing one       |
| `src/core/pairs.ts`   | Progress, the next open view, storage used, order of the first page                    |
| `src/core/box.ts`     | The layout of the backup file and everything that is checked in it                     |
| `src/core/check.ts`   | Records that come from outside, checked field by field and against the rules of a hire |
| `src/core/nudge.ts`   | Which nudges wait on the phone; lines in `lines.ts`, memory in `memory.ts`             |
| `src/core/`           | Also pure: time, sums, sizes, paths, report, CSV, settings, made-up hires              |
| `src/shelf/`          | SQLite, picture files, and `act.ts`, the one way to change a hire                      |
| `src/device/`         | Notifications, share sheet, PDF, backup and restore                                    |
| `src/pieces/`, `app/` | The app's own controls, and its pages; `app/walk.tsx` is the camera                    |
| `scripts/`            | `draw-icon.mjs` and `draw-demo.mjs` draw all artwork                                   |

## Rules the code keeps

- A picture is never replaced or deleted without the user asking for it. A retake deletes the old file only after the new
  one is saved.
- Outgoing pictures, damage marks and readings are locked when the walk-round is finished. It can be reopened until the
  first view has come back; whatever is changed then keeps its time, and the report prints it.
- A return is finished when every view has a picture or a reason.
- Paths in the database are relative and have one shape, `pictures/<id>/<id>.jpg`. Nothing else is opened or deleted.
- A file is on the list of files to delete before it is written, and comes off it in the transaction that saves its hire.
  So a crash at any moment leaves neither a hire without its file nor a file without its hire.
- A record that could not be read back is not written. A record that cannot be read is never written over or deleted.
- A backup is sound in every record and complete in every picture, or it is refused. Until the last step of a restore the
  phone keeps what it had.
- Sums are whole numbers of the smallest coin and carry their own currency. A sum that could be read two ways is refused.
- Every report says that it is the user's own record and not independently verified.
- Every text that the app writes into a sum field can be read back.
- Nothing is scheduled before a yes, and nothing after three weeks without a visit.

## Dependencies

New to this repository: `expo-camera` (the product) and `expo-image-manipulator` (pictures are made smaller on save; the
camera cannot bound the long edge). With them come `expo-image-loader`, `barcode-detector`, `zxing-wasm` and
`@types/emscripten`; barcode scanning is switched off in `app.json`. `expo-print` makes the PDF and was here already.
There is no picture picker: it would have needed one more native library.

## Commands

```sh
npm test -w @foundry/hireshot
npm run typecheck -w @foundry/hireshot
npm run art -w @foundry/hireshot                            # icons, web pictures, demo pictures
EXPO_PUBLIC_DEMO_SEED=1 npm run ios -w @foundry/hireshot    # made-up hires; reads, writes and schedules nothing
```

A normal build does not contain the demo pictures; the bundle was searched for them.
