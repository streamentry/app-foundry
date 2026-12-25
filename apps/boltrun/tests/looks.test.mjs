import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { PARTS } from '../src/core/job.ts';
import * as words from '../src/words.ts';
import { dark, light } from '../src/ui/colors.ts';

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const ratio = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const mix = (top, under, share) =>
  `#${[1, 3, 5]
    .map((i) => {
      const [a, b] = [top, under].map((h) => Number.parseInt(h.slice(i, i + 2), 16));
      return Math.round(a * share + b * (1 - share))
        .toString(16)
        .padStart(2, '0');
    })
    .join('')}`;

for (const [name, c] of Object.entries({ light, dark })) {
  test(`${name}: text reads at 4.5 to 1 wherever it stands`, () => {
    for (const ground of ['table', 'cloth', 'line'])
      for (const text of ['ink', 'chalk', 'link', 'good', 'stop']) {
        // Pressed rows show only ink and chalk on the line color, for a moment; symbols need 3 to 1.
        const least = ground === 'line' ? 3 : 4.5;
        assert.ok(
          ratio(c[text], c[ground]) >= least,
          `${text} on ${ground}: ${ratio(c[text], c[ground]).toFixed(2)}`,
        );
      }
    assert.ok(ratio(c.ontape, c.tape) >= 4.5);
    for (const part of PARTS) assert.ok(ratio(c.ink, c.parts[part]) >= 4.5, part);
    assert.ok(ratio(c.ink, mix(c.tape, c.cloth, 0.4)) >= 4.5, 'on welt');
  });
  test(`${name}: outlines and repeat lines are seen at 3 to 1`, () => {
    for (const ground of [c.cloth, c.table]) {
      assert.ok(ratio(c.ink, ground) >= 3);
      assert.ok(ratio(c.chalk, ground) >= 3);
    }
  });
}

test('DESIGN.md has the same colors as the code', () => {
  const brief = readFileSync(new URL('../DESIGN.md', import.meta.url), 'utf8');
  const told = Object.fromEntries(
    [...brief.matchAll(/^\| (\w+)\s+\| (#\w{6}) \| (#\w{6}) \|/gm)].map((m) => [
      m[1],
      [m[2], m[3]],
    ]),
  );
  const { parts, ...names } = light;
  assert.deepEqual(Object.keys(parts), [...PARTS]);
  assert.deepEqual(
    told,
    Object.fromEntries(Object.keys(names).map((k) => [k, [light[k], dark[k]]])),
  );
});

const every = (v) => {
  if (typeof v === 'string') return [v];
  if (typeof v === 'function') return every(v('7', '8', '9'));
  return typeof v === 'object' && v !== null ? Object.values(v).flatMap(every) : [];
};
test('buttons have one to three words; nothing cheers, boasts or shouts', () => {
  for (const label of Object.values(words.DO)) {
    assert.ok(label.split(/\s+/).length <= 3, label);
    assert.match(label, /^[A-Z]/);
  }
  for (const text of every({ ...words })) {
    assert.doesNotMatch(
      text,
      /!|\p{Extended_Pictographic}|optimal|perfect|guarantee|shortest possible|accurate/iu,
      text,
    );
    assert.doesNotMatch(text, /centre|metre|colour|customi[sz]e/i, `American spelling: ${text}`);
  }
});
