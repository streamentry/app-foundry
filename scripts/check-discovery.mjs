import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const text = (v) => typeof v === 'string' && v.trim().length > 0;
const object = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const date = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v ?? '') && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v && v <= new Date().toISOString().slice(0, 10);
const positive = (v) => Number.isFinite(v) && v > 0;
const read = (p) => JSON.parse(readFileSync(resolve(root, p), 'utf8'));
const https = (v) => { try { return new URL(v).protocol === 'https:'; } catch { return false; } };

export function listingFailures(l, channel) {
  if (!object(l)) return ['missing listing'];
  const fields = channel === 'apple' ? { name: 30, subtitle: 30, description: 4000, promotional_text: 170 } : { name: 30, short_description: 80, description: 4000 };
  const failures = [];
  for (const [key, max] of Object.entries(fields)) {
    if (key !== 'promotional_text' && !text(l[key])) failures.push('missing ' + key);
    else if (l[key] !== undefined && (typeof l[key] !== 'string' || Array.from(l[key]).length > max)) failures.push(key + ' exceeds ' + max);
  }
  if (channel === 'apple') {
    if (!text(l.keywords) || Buffer.byteLength(l.keywords, 'utf8') > 100) failures.push('Apple keywords missing or exceed 100 UTF-8 bytes');
    else {
      const terms = l.keywords.split(',');
      if (terms.some((s) => s !== s.trim() || Array.from(s).length < 3) || new Set(terms.map((s) => s.toLowerCase())).size !== terms.length) failures.push('invalid or duplicate keyword terms');
    }
  }
  return failures;
}

export function manifestFailures(record, app, release = false, platforms = []) {
  if (!object(record)) return ['missing discovery.json'];
  const errors = [];
  const need = (ok, msg) => { if (!ok) errors.push(msg); };
  need(record.schema_version === 1 && record.app === app, 'schema/app mismatch');
  need(['draft', 'reviewed'].includes(record.stage), 'invalid stage');
  if (!Array.isArray(record.intents) || !record.intents.length) return [...errors, 'missing intents'];
  for (const row of record.intents) {
    if (!object(row)) { errors.push('invalid intent'); continue; }
    const label = String(row.channel) + '/' + String(row.country) + '/' + String(row.locale);
    need(['apple', 'google_play', 'web'].includes(row.channel) && /^[A-Z]{2}$/.test(row.country ?? '') && text(row.locale), label + ' invalid channel/market/locale');
    const e = row.evidence;
    if (!object(e) || !['unknown', 'outside_coverage', 'observed', 'measured'].includes(e.status)) { errors.push(label + ' invalid evidence status'); continue; }
    if (['unknown', 'outside_coverage'].includes(e.status)) need(e.value === null, label + ' unknown demand must not have value');
    if (!release) continue;
    need(text(row.query), label + ' missing query');
    need(['observed', 'measured'].includes(e.status), label + ' demand not observed');
    need(['source', 'method', 'observation', 'coverage', 'competitors', 'gap'].every((k) => text(e[k])) && date(e.date), label + ' incomplete dated evidence');
    if (e.status === 'measured') need(positive(e.value), label + ' measured demand needs positive numeric observation');
    if (row.channel !== 'web') {
      const l = row.listing;
      need(object(l) && text(l.source) && text(l.reviewer) && date(l.date) && text(l.evidence), label + ' missing native listing review');
      errors.push(...listingFailures(l, row.channel).map((s) => label + ' ' + s));
    }
  }
  if (release) {
    need(record.stage === 'reviewed', 'record not reviewed');
    need(['job', 'alternative', 'difference', 'stop_test'].every((k) => text(record[k])), 'missing job, alternative, difference or stop test');
    for (const p of platforms) {
      const channel = { ios: 'apple', android: 'google_play' }[p];
      if (channel) need(record.intents.some((i) => i?.channel === channel), 'missing selected intent for ' + p);
    }
    need(Array.isArray(record.claims) && record.claims.length > 0 && record.claims.every((c) => object(c) && text(c.claim) && text(c.test)), 'missing claim-to-test evidence');
    need(object(record.offline) && ['core_task', 'exceptions', 'test'].every((k) => text(record.offline[k])), 'missing offline task, exceptions and test');
    const w = record.web;
    need(object(w) && https(w.canonical_url) && text(w.reviewer) && date(w.date) && text(w.evidence), 'missing reviewed public canonical page');
    const m = record.measurement;
    need(object(m) && ['metric', 'source', 'attribution_limits'].every((k) => text(m[k])) && positive(m.threshold) && Number.isInteger(m.min_sample) && m.min_sample > 0 && Number.isInteger(m.window_days) && m.window_days > 0, 'missing measurable decision gate');
  }
  return errors;
}

export function duplicateIntents(records) {
  const seen = new Map(), errors = [];
  for (const [app, record] of records) {
    for (const i of Array.isArray(record?.intents) ? record.intents : []) {
      if (!text(i?.query)) continue;
      const key = [i.channel, i.country, i.locale, i.query].map((s) => String(s).trim().toLowerCase().replace(/\s+/g, ' ')).join('|');
      if (seen.has(key)) errors.push('Duplicate primary intent: ' + seen.get(key) + ' / ' + app + ' (' + key + ')');
      else seen.set(key, app);
    }
  }
  return errors;
}

function main(args) {
  if (args.length && (args.length !== 2 || args[0] !== '--release')) throw new Error('Usage: npm run discovery:check -- [--release apps/<slug>]');
  const release = args[1];
  const dirs = (folder) => readdirSync(resolve(root, folder), { withFileTypes: true }).filter((d) => d.isDirectory() && existsSync(resolve(root, folder, d.name, 'package.json'))).map((d) => folder + '/' + d.name);
  const expected = [...dirs('apps'), ...dirs('apps/ideas')].sort();
  const registry = read('docs/discovery/portfolio.json');
  const listed = registry.apps.map((a) => a.app).sort();
  const errors = [], records = [];
  if (registry.schema_version !== 1 || JSON.stringify(expected) !== JSON.stringify(listed)) errors.push('Registry coverage mismatch or duplicate paths');
  let missing = 0;
  for (const app of expected) {
    if (!existsSync(resolve(root, app, 'discovery.json'))) { missing++; if (release === app) errors.push(app + ': missing discovery.json'); continue; }
    const rec = read(app + '/discovery.json');
    records.push([app, rec]);
    const platforms = release === app ? read(app + '/app.json').expo?.platforms ?? ['ios', 'android'] : [];
    errors.push(...manifestFailures(rec, app, app === release, platforms).map((s) => app + ': ' + s));
  }
  errors.push(...duplicateIntents(records));
  if (release && (!listed.includes(release) || ['internal', 'alias'].includes(registry.apps.find((a) => a.app === release)?.kind))) errors.push('Unknown/internal/alias release target');
  console.log('Missing manifests (unverified backlog): ' + missing + ' / ' + expected.length);
  if (errors.length) throw new Error(errors.join('\n'));
  console.log('Discovery structural checks passed; not release authorization.');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(process.argv.slice(2)); } catch (err) { console.error(err.message); process.exitCode = 1; }
}
