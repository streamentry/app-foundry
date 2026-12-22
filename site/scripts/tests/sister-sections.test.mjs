// Every footer, About and llms.txt link the other runlumi.app sections. Reads source, so it runs before a build.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = (path) => readFileSync(new URL(`../../src/${path}`, import.meta.url), 'utf8');

test('the section list holds the Windows, developer tool and agent skill sites', () => {
  const urls = [...source('data/sections.ts').matchAll(/url: '([^']+)'/g)].map((m) => m[1]);
  assert.deepEqual(urls, [
    'https://runlumi.app/windows/',
    'https://runlumi.app/dev-tools/',
    'https://runlumi.app/skills/',
  ]);
});

for (const page of ['layouts/SiteLayout.astro', 'pages/about.astro', 'pages/llms.txt.ts']) {
  test(`${page} renders the section list`, () => {
    assert.match(source(page), /otherSections\.map\(/);
  });
}
