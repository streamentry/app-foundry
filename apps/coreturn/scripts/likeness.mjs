/**
 * How much of Coreturn's code also stands in another app: the share of its 8-token sequences found there.
 * Usage: npm run likeness -w @foundry/coreturn -- crateback skeinlot
 * A low share does not show that two apps look different; that takes two running builds side by side.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const RUN = 8;
const apps = fileURLToPath(new URL('../../', import.meta.url));

function* files(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* files(path);
    else if (/\.tsx?$/.test(entry.name)) yield path;
  }
}
const code = (app) => ['app', 'src'].flatMap((part) => [...files(join(apps, app, part))]);
const tokens = (text) =>
  text
    .replace(/\/\*[\s\S]*?\*\/|(?<!:)\/\/.*$/gm, '')
    .match(/[\p{L}_$][\p{L}\p{N}_$]*|\d[\d_.]*|'[^'\n]*'|"[^"\n]*"|[^\s\w]/gu) ?? [];
const runs = (path) => {
  const all = tokens(readFileSync(path, 'utf8'));
  return Array.from({ length: Math.max(0, all.length - RUN + 1) }, (_, i) =>
    all.slice(i, i + RUN).join(' '),
  );
};
const share = (part, whole) => `${((100 * part) / Math.max(1, whole)).toFixed(1)}%`;

const mine = code('coreturn').map((path) => ({ path, runs: runs(path) }));
for (const other of process.argv.slice(2)) {
  const theirs = new Set(code(other).flatMap(runs));
  const rows = mine.map(({ path, runs: own }) => ({
    name: relative(join(apps, 'coreturn'), path),
    all: own.length,
    same: own.filter((run) => theirs.has(run)).length,
  }));
  const sum = (key) => rows.reduce((total, row) => total + row[key], 0);
  console.log(`${other}: ${share(sum('same'), sum('all'))} of ${sum('all')} sequences`);
  for (const row of rows.sort((a, b) => b.same / b.all - a.same / a.all).slice(0, 8))
    console.log(`  ${share(row.same, row.all).padStart(6)}  ${row.name}`);
}
