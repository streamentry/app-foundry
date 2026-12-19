// Validates every site/src/content/apps/<id>.json against the content rules. Run: node site/scripts/check-content.mjs
// Exits non-zero with one line per problem. The site build also refuses invalid content (src/data/content.ts).
import { readdirSync, readFileSync } from 'node:fs';

const root = new URL('../src/content/apps/', import.meta.url);
const catalog = JSON.parse(
  readFileSync(new URL('../src/data/catalog.json', import.meta.url), 'utf8'),
);
const ids = new Set(catalog.map((a) => a.id));
const words = (s) => s.trim().split(/\s+/).length;
const BANNED = [
  /\bthe best\b/i,
  /#1\b/,
  /\bnumber one\b/i,
  /\bworld'?s\b/i,
  /\bseamless/i,
  /\beffortless/i,
  /\brevolution/i,
  /\bgame[- ]chang/i,
  /\bcutting[- ]edge/i,
  /\bunlock\b/i,
  /\belevate/i,
  /\bempower/i,
  /\bAI[- ]powered/i,
  /\bcertif(y|ies|ied) (that|your)/i,
  /\bguarantee/i,
  /\bensures? compliance/i,
  /\b(is|are) compliant\b/i,
];

const problems = [];
const files = readdirSync(root).filter((f) => f.endsWith('.json'));
for (const file of files) {
  const id = file.replace(/\.json$/, '');
  const p = (msg) => problems.push(`${id}: ${msg}`);
  let c;
  try {
    c = JSON.parse(readFileSync(new URL(file, root), 'utf8'));
  } catch (e) {
    p(`invalid JSON (${e.message})`);
    continue;
  }
  const app = catalog.find((a) => a.id === id);
  if (!app) {
    p('no catalog entry');
    continue;
  }
  const str = (v, name, min, max) =>
    typeof v !== 'string' || v.trim().length < min || v.length > max
      ? p(`${name} must be a string of ${min}-${max} characters`)
      : null;
  if (c.id !== id) p('id must match the file name');
  str(c.primaryQuery, 'primaryQuery', 3, 40);
  str(c.h1, 'h1', 10, 75);
  if (typeof c.h1 === 'string' && !c.h1.startsWith(app.name)) p(`h1 must start with "${app.name}"`);
  str(c.answer, 'answer', 80, 520);
  if (typeof c.answer === 'string') {
    if (!c.answer.startsWith(`${app.name} is`)) p(`answer must start with "${app.name} is"`);
    if (words(c.answer) < 30 || words(c.answer) > 80)
      p(`answer must be 30-80 words (has ${words(c.answer)})`);
  }
  if (!c.facts || typeof c.facts !== 'object') p('facts is required');
  else {
    str(c.facts.price, 'facts.price', 4, 60);
    for (const k of ['highlight', 'export', 'reminders'])
      if (c.facts[k] !== undefined) str(c.facts[k], `facts.${k}`, 4, 70);
    for (const k of Object.keys(c.facts))
      if (!['price', 'highlight', 'export', 'reminders'].includes(k))
        p(`facts.${k} is not a known fact`);
  }
  const list = (v, name, min, max, maxWords) => {
    if (!Array.isArray(v) || v.length < min || v.length > max)
      return p(`${name} needs ${min}-${max} items`);
    v.forEach((s, i) =>
      typeof s !== 'string' || words(s) > maxWords
        ? p(`${name}[${i}] must be a string of at most ${maxWords} words`)
        : null,
    );
  };
  list(c.bestFor, 'bestFor', 3, 4, 16);
  list(c.notFor, 'notFor', 2, 3, 20);
  if (!Array.isArray(c.steps) || c.steps.length !== 3) p('steps needs exactly 3 items');
  else
    c.steps.forEach((s, i) => {
      if (typeof s?.title !== 'string' || words(s.title) > 4)
        p(`steps[${i}].title must be at most 4 words`);
      if (typeof s?.text !== 'string' || words(s.text) > 30)
        p(`steps[${i}].text must be at most 30 words`);
    });
  if (!Array.isArray(c.faq) || c.faq.length < 4 || c.faq.length > 6) p('faq needs 4-6 items');
  else {
    c.faq.forEach((f, i) => {
      if (typeof f?.q !== 'string' || !f.q.endsWith('?'))
        p(`faq[${i}].q must be a question ending in "?"`);
      if (typeof f?.a !== 'string' || words(f.a) > 70 || words(f.a) < 8)
        p(`faq[${i}].a must be 8-70 words`);
    });
    if (!c.faq.some((f) => /\bfree\b/i.test(f.q))) p('faq needs a question about price ("free")');
    if (!c.faq.some((f) => /offline|internet|signal/i.test(f.q)))
      p('faq needs a question about working offline');
  }
  if (!Array.isArray(c.related) || c.related.length < 2 || c.related.length > 3)
    p('related needs 2-3 app ids');
  else
    c.related.forEach((r) =>
      !ids.has(r) || r === id ? p(`related "${r}" is not another catalog app`) : null,
    );
  const text = JSON.stringify(c);
  for (const re of BANNED) if (re.test(text)) p(`banned phrase ${re}`);
}
for (const a of catalog)
  if (!files.includes(`${a.id}.json`)) problems.push(`${a.id}: missing content file`);
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`content: ${files.length} apps valid`);
