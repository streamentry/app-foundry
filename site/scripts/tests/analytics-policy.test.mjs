// The site's Content Security Policy must let Google Analytics count a visit. Reads source, so it runs before a build.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { analyticsPolicyProblems } from '../analytics-policy.mjs';

const headers = readFileSync(new URL('../../public/_headers', import.meta.url), 'utf8');
const ANALYTICS =
  ' https://*.google-analytics.com https://analytics.google.com https://*.analytics.google.com';
/** The site's headers with one directive changed. */
const withDirective = (name, change) =>
  headers.replace(new RegExp(`(?<=[ ;])${name} [^;]+`), (directive) => {
    const changed = change(directive);
    assert.notEqual(changed, directive, `${name} was not changed`);
    return changed;
  });

test('the site counts visits on every Google Analytics host and blocks the advertising hosts', () => {
  assert.deepEqual(analyticsPolicyProblems(headers), []);
});

test('the policy used until 25 December 2026 is refused', () => {
  const old = withDirective('connect-src', (d) =>
    d.replace(ANALYTICS, ' https://www.google-analytics.com https://region1.google-analytics.com'),
  );
  assert.deepEqual(analyticsPolicyProblems(old), [
    'connect-src must allow analytics.google.com',
    'connect-src must allow region1.analytics.google.com',
  ]);
});

for (const name of ['connect-src', 'img-src']) {
  test(`${name} is checked by itself`, () => {
    const problems = analyticsPolicyProblems(withDirective(name, (d) => d.replace(ANALYTICS, '')));
    assert.equal(problems.length, 4);
    assert.ok(problems.every((p) => p.startsWith(`${name} must allow`)));
  });
  for (const source of [
    '*',
    'https:',
    'https://*',
    'https://www.google.com',
    'https://*.doubleclick.net',
  ]) {
    test(`${name} may not hold ${source}`, () => {
      assert.notDeepEqual(
        analyticsPolicyProblems(withDirective(name, (d) => `${d} ${source}`)),
        [],
      );
    });
  }
}

test('the Google tag must be allowed as a script', () => {
  const without = withDirective('script-src', (d) =>
    d.replace(' https://www.googletagmanager.com', ''),
  );
  assert.deepEqual(analyticsPolicyProblems(without), [
    'script-src must allow www.googletagmanager.com',
  ]);
});

test('a missing or second policy is refused', () => {
  assert.equal(analyticsPolicyProblems('/apps/*\n').length, 1);
  assert.equal(analyticsPolicyProblems(headers + headers).length, 1);
});
