#!/usr/bin/env node
// Captures App Store screenshots of a store app in every language it is listed in.
//
// Usage: node scripts/store/capture-screenshots.mjs <app-id> --app <path/to/App.app> [--device iphone|ipad]
//        [--languages en,fr,…] [--udid <simulator>] [--out <folder>]
// Without --udid it makes and uses its own simulator and shuts it down; with it, that simulator is left running.
//
// The .app is a Release simulator build made with EXPO_PUBLIC_DEMO_SEED=1: it fills an empty database with sample
// records in the launch language and opens the screen named by the -DemoRoute launch argument. Store builds never set
// that variable. Shots come from apps/<id>/store/shots.json; the languages are the keys of its captions.
// Writes <out>/<language>/<display type>/<name>.png (default apps/<id>/store/raw, which Git ignores). Next step:
// scripts/store/frame-screenshots.swift. Simulators need CoreSimulator, so run this outside a sandbox.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { pngRows } from './png.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DEVICES = {
  iphone: {
    type: 'APP_IPHONE_67',
    name: 'Foundry Shots iPhone 17 Pro Max',
    model: 'iPhone 17 Pro Max',
  },
  ipad: {
    type: 'APP_IPAD_PRO_3GEN_129',
    name: 'Foundry Shots iPad Pro 13',
    model: 'iPad Pro 13-inch (M5)',
  },
};
const SEED_MS = 6000;
const SETTLE_MS = 700;
const SETTLE_TRIES = 6;
/** On a busy Mac an app can take many seconds to draw. */
const BLANK_TRIES = 40;
/** The status bar and the home bar show on a blank screen too, so only the part between them counts. */
const BARS_SHARE = 0.1;

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const sim = (...args) =>
  execFileSync('xcrun', ['simctl', ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
const quietly = (...args) => {
  try {
    sim(...args);
  } catch {
    // Uninstalling, terminating or shutting down something that is not there.
  }
};

/** "pt-BR" → "pt_BR", "ja" → "ja_JP": the region decides dates, numbers and the temperature scale. */
export function appleLocale(language) {
  const { language: code, region } = new Intl.Locale(language).maximize();
  return `${code}_${region}`;
}

/** Whether a capture shows nothing but one background colour between the bars: the app had not drawn yet. */
export function looksBlank(png) {
  const { rows, pixel } = pngRows(png);
  const bar = Math.ceil(rows.length * BARS_SHARE);
  const middle = rows.slice(bar, rows.length - bar);
  return middle.every((row) => row.equals(middle[0]) && row.subarray(pixel).equals(row.subarray(0, row.length - pixel)));
}

function findOrCreate({ name, model }) {
  const { devices } = JSON.parse(sim('list', 'devices', 'available', '-j'));
  const found = Object.values(devices)
    .flat()
    .find((d) => d.name === name);
  if (found) return found.udid;
  const { runtimes } = JSON.parse(sim('list', 'runtimes', 'available', '-j'));
  const runtime = runtimes.filter((r) => r.platform === 'iOS').at(-1);
  if (!runtime) throw new Error('No iOS simulator runtime is installed.');
  return sim('create', name, model, runtime.identifier).trim();
}

/**
 * Keeps a capture only when two in a row are identical, so no push animation or half-drawn list gets through. A blank screen
 * is waited out, and never kept: it would go to the store. `take` makes a capture, `pause` waits before the next.
 */
export async function settle(take, pause) {
  let before = null;
  let drawn = 0;
  for (let blank = 0; blank < BLANK_TRIES; ) {
    const png = take();
    if (before?.equals(png)) return { state: 'settled', png };
    if (looksBlank(png)) {
      before = null;
      blank += 1;
    } else {
      before = png;
      drawn += 1;
      if (drawn > SETTLE_TRIES) return { state: 'moving', png };
    }
    await pause();
  }
  return { state: 'blank', png: null };
}

async function settledScreenshot(udid, file) {
  const take = () => {
    sim('io', udid, 'screenshot', '--type=png', file);
    return readFileSync(file);
  };
  const { state, png } = await settle(take, () => sleep(SETTLE_MS));
  if (png) writeFileSync(file, png);
  else rmSync(file);
  return state;
}

const NOTES = {
  settled: '',
  moving: ' WARNING: the screen kept changing',
  blank: ' ERROR: the screen stayed blank, no picture kept',
};

async function captureLanguage({ udid, bundleId, appPath, shots, language, folder, ipad }) {
  rmSync(folder, { recursive: true, force: true });
  mkdirSync(folder, { recursive: true });
  quietly('uninstall', udid, bundleId);
  sim('install', udid, appPath);
  const launch = [
    'launch',
    '--terminate-running-process',
    udid,
    bundleId,
    '-AppleLanguages',
    `(${language})`,
    '-AppleLocale',
    appleLocale(language),
  ];
  sim(...launch);
  await sleep(SEED_MS);
  for (const shot of shots.filter((s) => !ipad || s.ipad !== false)) {
    sim('ui', udid, 'appearance', shot.appearance ?? 'light');
    sim(...launch, '-DemoRoute', shot.path);
    await sleep(shot.waitMs ?? 4500);
    const settled = await settledScreenshot(udid, join(folder, `${shot.name}.png`));
    console.log(`${language} ${shot.name}${NOTES[settled]}`);
    if (settled === 'blank') process.exitCode = 1;
  }
}

async function main() {
  const id = process.argv[2];
  const appPath = arg('app');
  const device = DEVICES[arg('device', 'iphone')];
  if (!id || !appPath || !device)
    throw new Error(
      'usage: capture-screenshots.mjs <app-id> --app <App.app> [--device iphone|ipad]',
    );
  const appDir = join(ROOT, 'apps', id);
  const { expo } = JSON.parse(readFileSync(join(appDir, 'app.json'), 'utf8'));
  const shots = JSON.parse(readFileSync(join(appDir, 'store', 'shots.json'), 'utf8'));
  const languages = arg('languages')?.split(',') ?? Object.keys(shots[0].caption);
  const out = arg('out', join(appDir, 'store', 'raw'));
  const named = arg('udid');
  const udid = named ?? findOrCreate(device);
  // Our own simulator starts cold, so no alert or leftover state ends up in a capture. One named with --udid may be in
  // use for other work: it stays on, and gets its appearance and status bar back afterwards.
  if (!named) quietly('shutdown', udid);
  quietly('boot', udid);
  sim('bootstatus', udid, '-b');
  const appearance = sim('ui', udid, 'appearance').trim();
  // The clock stays real: the sample records are timed from now, and a fixed 9:41 would sit before them.
  sim(
    'status_bar',
    udid,
    'override',
    ...['--dataNetwork', 'wifi', '--wifiMode', 'active', '--wifiBars', '3'],
    ...['--cellularMode', 'active', '--cellularBars', '4'],
    ...['--batteryState', 'charged', '--batteryLevel', '100'],
  );
  try {
    for (const language of languages) {
      const folder = join(out, language, device.type);
      const ipad = device === DEVICES.ipad;
      await captureLanguage({
        udid,
        bundleId: expo.ios.bundleIdentifier,
        appPath,
        shots,
        language,
        folder,
        ipad,
      });
    }
  } finally {
    quietly('uninstall', udid, expo.ios.bundleIdentifier);
    quietly('status_bar', udid, 'clear');
    quietly('ui', udid, 'appearance', appearance);
    if (!named) quietly('shutdown', udid);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(`FAIL ${error.message}`);
    process.exit(1);
  });
}
