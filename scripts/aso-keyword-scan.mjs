#!/usr/bin/env node
// Scan App Store keyword competition with the public iTunes Search API.
// Usage: node scripts/aso-keyword-scan.mjs <keywords.txt> [--country us] [--out scan.csv]
// See docs/research/ASO-IDEA-PLAYBOOK.md for how to read the output.
// Uses curl (not fetch) so it works behind the sandbox's HTTP proxy.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const WEAK_RATINGS = 2000;
const STALE_DAYS = 365;
const LOW_RATING = 4.4;
const DELAY_MS = 1500; // Apple throttles at roughly 20 requests a minute.
const TOP_N = 10;

function parseArgs(argv) {
  const args = { file: null, country: 'us', out: null };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--country') args.country = argv[++i];
    else if (a === '--out') args.out = argv[++i];
    else if (!args.file) args.file = a;
  }
  if (!args.file) {
    console.error(
      'Usage: node scripts/aso-keyword-scan.mjs <keywords.txt> [--country us] [--out scan.csv]',
    );
    process.exit(1);
  }
  if (!/^[a-z]{2}$/.test(args.country)) {
    console.error(`Invalid country code: ${args.country}`);
    process.exit(1);
  }
  return args;
}

function search(term, country) {
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=software&country=${country}&limit=${TOP_N}`;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const body = execFileSync('curl', ['-s', '--max-time', '20', url], { encoding: 'utf8' });
      return JSON.parse(body).results ?? [];
    } catch (error) {
      if (attempt === 3) throw new Error(`Search failed for "${term}": ${error.message}`);
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 5000);
    }
  }
  return [];
}

export function scoreKeyword(keyword, results, now = Date.now()) {
  const counts = results.map((r) => r.userRatingCount ?? 0);
  const sorted = [...counts].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)] ?? 0;
  const sum = counts.reduce((a, b) => a + b, 0);
  const weak = counts.filter((c) => c < WEAK_RATINGS).length;
  const stale = results.filter(
    (r) => (now - Date.parse(r.currentVersionReleaseDate)) / 864e5 > STALE_DAYS,
  ).length;
  const lowq = results.filter((r) => (r.averageUserRating ?? 0) < LOW_RATING).length;
  const demand = Math.log10(Math.max(sum, 1));
  const score =
    demand + 0.35 * weak + 0.15 * stale + 0.15 * lowq - 0.35 * Math.log10(Math.max(median, 1));
  const top = results
    .slice(0, 4)
    .map(
      (r) => `${r.trackName} [${r.userRatingCount ?? 0}/${(r.averageUserRating ?? 0).toFixed(1)}]`,
    );
  return {
    keyword,
    score: Number(score.toFixed(2)),
    demand: Number(demand.toFixed(1)),
    sum,
    max: Math.max(0, ...counts),
    median,
    weak,
    stale,
    lowq,
    top,
  };
}

const csvCell = (v) => {
  const s = String(v);
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s; // CSV formula-injection guard
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

function main() {
  const { file, country, out } = parseArgs(process.argv.slice(2));
  const keywords = [
    ...new Set(
      fs
        .readFileSync(file, 'utf8')
        .split('\n')
        .map((s) => s.trim().toLowerCase())
        .filter((s) => s && !s.startsWith('#')),
    ),
  ];
  const rows = [];
  for (const [i, kw] of keywords.entries()) {
    try {
      rows.push(scoreKeyword(kw, search(kw, country)));
      process.stderr.write(`[${i + 1}/${keywords.length}] ${kw}\n`);
    } catch (error) {
      process.stderr.write(`[${i + 1}/${keywords.length}] ${kw} FAILED: ${error.message}\n`);
    }
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, DELAY_MS);
  }
  const ranked = [...rows].sort((a, b) => b.score - a.score);
  const header = [
    'keyword',
    'score',
    'demand_log10',
    'sum_ratings_top10',
    'max',
    'median',
    'weak_lt2k',
    'stale_gt1y',
    'lowq_lt4.4',
    'top4',
  ];
  const csv = [
    header.join(','),
    ...ranked.map((r) =>
      [
        r.keyword,
        r.score,
        r.demand,
        r.sum,
        r.max,
        r.median,
        r.weak,
        r.stale,
        r.lowq,
        r.top.join(' | '),
      ]
        .map(csvCell)
        .join(','),
    ),
  ].join('\n');
  if (out) fs.writeFileSync(out, `${csv}\n`);
  for (const r of ranked) {
    console.log(
      `${r.score.toFixed(2).padStart(5)}  ${r.keyword.padEnd(28)} demand=${r.demand} median=${r.median} weak=${r.weak} stale=${r.stale} lowq=${r.lowq}`,
    );
    console.log(`       ${r.top.join(' | ')}`);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) main();
