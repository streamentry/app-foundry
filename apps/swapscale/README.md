# Swapscale — Unit Converter

Store app (free, offline, no account). Type an amount once and read it in the chosen unit and in every other unit of
the category: length, weight, volume (US/UK cooking measures), temperature, area, speed, time, data, pressure, energy
and fuel economy. 34 languages. No currency (rates need the internet). Anonymous usage statistics (app opens, session length) go to our own server through `@foundry/telemetry`, on until turned off in Settings; what you type stays on the device.

- Design brief: [DESIGN.md](DESIGN.md) · QA: [QA-checklist.md](QA-checklist.md) · Market check:
  [docs/research/2026-12-19-swapscale-market.md](../../docs/research/2026-12-19-swapscale-market.md)
- Domain: `src/units.ts` (catalogue, exact factors), `src/convert.ts` (conversion and display), `src/entry.ts` (keypad
  input), `src/state.ts` (saved state), `src/review.ts` (native review request rules). All tested headlessly.

```sh
npm run typecheck -w @foundry/swapscale
npm test -w @foundry/swapscale
npm run ios -w @foundry/swapscale
```

Store screenshots: build with `EXPO_PUBLIC_DEMO_SEED=1` and launch with `-SwapscaleDemo cooking|weather|road|data|settings`.
