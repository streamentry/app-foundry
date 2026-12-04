# 20 subscription opportunity research apps

[Research archive](../research/2026-12-04-subscription-opportunities.md) · [Machine-readable portfolio](subscription-cohort.json)

Names are keyword-led hypotheses, not trademark clearance or measured keyword volumes. IDs 101–120 add 20 independent Expo research workspaces; original 100 are unchanged.

| Rank | Title | Subtitle | Status | Score | Primary keyword |
|---:|---|---|---|---:|---|
| 1 | [Septic & Well Log: Acrefolio](../../apps/ideas/acre-folio/README.md) | Home service & upkeep dates | Strong | 91 | septic tank maintenance log |
| 2 | [RV Maintenance: RigAtlas](../../apps/ideas/rig-atlas/README.md) | Motorhome service & checklists | Strong | 89 | RV maintenance schedule |
| 3 | [Boat Maintenance: HullLedger](../../apps/ideas/hull-ledger/README.md) | Marine service & safety log | Strong | 87 | boat maintenance log |
| 4 | [IT Cert & CPE Tracker: CertOak](../../apps/ideas/cert-oak/README.md) | Renewal dates & learning log | Strong | 87 | IT certification renewal tracker |
| 5 | [Reptile Tracker: ScaleRota](../../apps/ideas/scale-rota/README.md) | Feeding, sheds & weight log | Strong | 85 | reptile feeding tracker |
| 6 | [Aquarium Log: ReefJournal](../../apps/ideas/reef-journal/README.md) | Water tests & tank upkeep | Strong | 84 | aquarium water parameter log |
| 7 | [Horse Care Log: HoofDay](../../apps/ideas/hoof-day/README.md) | Farrier, vet & care dates | Strong | 84 | horse farrier reminder app |
| 8 | [E-Bike Service: VoltCare](../../apps/ideas/volt-care/README.md) | Battery & component log | Strong | 82 | e bike maintenance tracker |
| 9 | [Passport Expiry: TripDocket](../../apps/ideas/trip-docket/README.md) | Family visa renewal dates | Plausible | 80 | family passport expiry tracker |
| 10 | [Parrot Care Log: FeatherLog](../../apps/ideas/feather-log/README.md) | Bird weight & daily care | Plausible | 80 | parrot weight tracker |
| 11 | [License & CE Tracker: CredRota](../../apps/ideas/cred-rota/README.md) | Professional renewal records | Plausible | 79 | professional license renewal tracker |
| 12 | [Chicken Egg Tracker: HenTally](../../apps/ideas/hen-tally/README.md) | Flock counts & daily egg log | Plausible | 78 | chicken egg tracker |
| 13 | [Rabbit & Guinea Pig: HutchLog](../../apps/ideas/hutch-diary/README.md) | Small pet weight & care | Plausible | 78 | guinea pig care tracker |
| 14 | [Appliance Warranty: FixFolio](../../apps/ideas/fix-folio/README.md) | Repair records & expiry dates | Plausible | 77 | appliance warranty tracker |
| 15 | [Emergency Kit: KitCycle](../../apps/ideas/kit-cycle/README.md) | Supply inventory & expiry | Plausible | 76 | emergency kit expiry tracker |
| 16 | [Schengen Trip Log: DayTally](../../apps/ideas/day-tally/README.md) | Travel dates & stay history | Speculative | 75 | Schengen 90 180 day calculator |
| 17 | [3D Print Filament: SpoolTally](../../apps/ideas/spool-tally/README.md) | Spool inventory & print notes | Speculative | 74 | 3D printer filament inventory |
| 18 | [Campsite Watch: CampWindow](../../apps/ideas/camp-window/README.md) | Booking dates & watchlist | Speculative | 68 | campsite cancellation alerts |
| 19 | [School Calendar: BellInbox](../../apps/ideas/bell-inbox/README.md) | Parent dates & school tasks | Speculative | 68 | school calendar organizer for parents |
| 20 | [Generator Log: WattRota](../../apps/ideas/watt-rota/README.md) | Run hours & service dates | Speculative | 68 | generator maintenance log |

## Run

```sh
npm ci
npm run idea:lab
npm run idea:start -- acre-folio
npm run idea:start -- rig-atlas
npm run idea:start -- cert-oak
```

Do not mass-submit or charge users. Start three staggered payment-validation experiments (#1, #2, #4). Resolve overlapping apps. Each app has README, DESIGN.md and store.json; shared offline renderer is not a finished original production design. Device QA, billing and live ASO/trademark checks are outstanding.

## Promoted to store-ready builds (2026-12-04)

The owner chose ranks 1–5 for promotion. Each now has a standalone app with its own design, data model, icon,
EAS config, on-device subscription (`@foundry/pro-access`, expo-iap) and Tini Apps identity. The research
prototypes above are unchanged.

| Rank | App | Folder | Bundle ID |
| --- | --- | --- | --- |
| 1 | Acrefolio | [apps/acrefolio](../../apps/acrefolio/README.md) | `app.runlumi.tiniapps.acrefolio` |
| 2 | RigAtlas | [apps/rigatlas](../../apps/rigatlas/README.md) | `app.runlumi.tiniapps.rigatlas` |
| 3 | HullLedger | [apps/hullledger](../../apps/hullledger/README.md) | `app.runlumi.tiniapps.hullledger` |
| 4 | CertOak | [apps/certoak](../../apps/certoak/README.md) | `app.runlumi.tiniapps.certoak` |
| 5 | ScaleRota | [apps/scalerota](../../apps/scalerota/README.md) | `app.runlumi.tiniapps.scalerota` |

Free tier: one asset with unlimited history. Pro ($1.99/month, $19.99/year hypotheses): more assets, reminders,
CSV export, backup/restore. `npm run store:check` enforces identity and billing invariants. Store submission,
IAP product creation, trademark checks and device QA remain owner-gated (see each app's STORE-LISTING-DRAFT.md).
