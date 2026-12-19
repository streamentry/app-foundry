import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MAX_URLS,
  changedPages,
  earliestToday,
  indexNowBody,
  isRetryableStatus,
  isUnder,
  parseSitemap,
  pathUrl,
  planUrls,
  readPendingData,
  sameSitemap,
  sitemapToJson,
} from '../indexnow-plan.mjs';

const BASE = 'https://runlumi.app/apps';
const KEY = '0123456789abcdef0123456789abcdef';
const page = (path) => `${BASE}${path}`;

const sitemap = (entries) =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${entries
    .map(
      ([loc, lastmod, image]) =>
        `  <url>\n    <loc>${loc}</loc>${lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ''}${
          image ? `\n    <image:image><image:loc>${image}</image:loc></image:image>` : ''
        }\n  </url>`,
    )
    .join('\n')}\n</urlset>\n`;

test('parseSitemap maps pages to lastmod and skips image URLs', () => {
  const xml = sitemap([
    [page('/'), '2026-12-19'],
    [page('/gridwell/'), '2026-12-18', page('/icons/gridwell.png')],
    [page('/about/'), undefined],
    [page('/for/q&amp;a/'), '2026-12-01'],
    [page('/for/x&amp;amp;y/'), '2026-12-01T10:00:00+00:00'],
  ]);
  assert.deepEqual(
    [...parseSitemap(xml)],
    [
      [page('/'), '2026-12-19'],
      [page('/gridwell/'), '2026-12-18'],
      [page('/about/'), undefined],
      [page('/for/q&a/'), '2026-12-01'],
      [page('/for/x&amp;y/'), '2026-12-01T10:00:00+00:00'],
    ],
  );
});

test('parseSitemap returns an empty map for a sitemap with no pages', () => {
  assert.equal(parseSitemap('<urlset></urlset>').size, 0);
  assert.equal(parseSitemap('').size, 0);
});

test('changedPages sends new, re-dated and removed pages but not unchanged ones', () => {
  const live = new Map([
    [page('/'), '2026-12-10'],
    [page('/gridwell/'), '2026-12-01'],
    [page('/leafcue/'), '2026-12-02'],
    [page('/gone/'), '2026-11-01'],
    [page('/about/'), undefined],
  ]);
  const next = new Map([
    [page('/'), '2026-12-10'],
    [page('/gridwell/'), '2026-12-15'],
    [page('/leafcue/'), '2026-12-02'],
    [page('/new-app/'), '2026-12-15'],
    [page('/about/'), undefined],
  ]);
  assert.deepEqual(changedPages(live, next, '2026-12-19'), [
    page('/gone/'),
    page('/gridwell/'),
    page('/new-app/'),
  ]);
});

test('changedPages resends pages dated today, so a second same-day deploy is not missed', () => {
  const live = new Map([
    [page('/gridwell/'), '2026-12-19'],
    [page('/leafcue/'), '2026-12-18'],
  ]);
  const next = new Map(live);
  assert.deepEqual(changedPages(live, next, '2026-12-19'), [page('/gridwell/')]);
  const timed = new Map([[page('/a/'), '2026-12-19T08:00:00+07:00']]);
  assert.deepEqual(changedPages(timed, timed, '2026-12-19'), [page('/a/')]);
});

test('changedPages sends every page when the live sitemap could not be read', () => {
  const next = new Map([
    [page('/b/'), undefined],
    [page('/a/'), '2026-12-01'],
  ]);
  assert.deepEqual(changedPages(new Map(), next, '2026-12-19'), [page('/a/'), page('/b/')]);
});

test('changedPages sends a page that gained or lost its lastmod', () => {
  const live = new Map([
    [page('/a/'), undefined],
    [page('/b/'), '2026-12-01'],
  ]);
  const next = new Map([
    [page('/a/'), '2026-12-01'],
    [page('/b/'), undefined],
  ]);
  assert.deepEqual(changedPages(live, next, '2026-12-19'), [page('/a/'), page('/b/')]);
});

test('earliestToday returns the earlier of the UTC and local dates', () => {
  const now = new Date('2026-12-19T20:30:00Z');
  const result = earliestToday(now);
  assert.match(result, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(result <= now.toISOString().slice(0, 10));
  const local = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  assert.ok(result <= local);
  assert.ok(result === local || result === now.toISOString().slice(0, 10));
});

test('indexNowBody builds the request for URLs under the key folder', () => {
  assert.deepEqual(
    indexNowBody({
      base: BASE,
      key: KEY,
      keyFile: `${KEY}.txt`,
      urls: [page('/'), page('/gridwell/'), page('/')],
    }),
    {
      host: 'runlumi.app',
      key: KEY,
      keyLocation: `${BASE}/${KEY}.txt`,
      urlList: [page('/'), page('/gridwell/')],
    },
  );
});

test('pathUrl resolves site paths under the base, including ones that try to leave it', () => {
  assert.equal(pathUrl('/gridwell/', BASE), page('/gridwell/'));
  assert.equal(pathUrl('about/', BASE), page('/about/'));
  assert.equal(pathUrl('', BASE), page('/'));
  assert.equal(pathUrl('../mac-apps/', BASE), 'https://runlumi.app/mac-apps/');
});

test('isUnder accepts only normalized URLs inside the folder', () => {
  assert.equal(isUnder(page('/gridwell/'), BASE), true);
  assert.equal(isUnder(page('/'), BASE), true);
  for (const url of [
    'https://runlumi.app/apps/../mac-apps/',
    'https://runlumi.app/apps/%2e%2e/mac-apps/',
    'https://runlumi.app/apps',
    'https://runlumi.app/appsfoo/',
    'not a url',
  ]) {
    assert.equal(isUnder(url, BASE), false, url);
  }
});

test('indexNowBody refuses URLs outside the key folder', () => {
  for (const url of [
    'https://runlumi.app/mac-apps/',
    'https://runlumi.app/appsfoo/',
    'https://runlumi.app/apps',
    'https://runlumi.app/apps/../mac-apps/',
    'https://example.com/apps/x/',
  ]) {
    assert.throws(
      () => indexNowBody({ base: BASE, key: KEY, keyFile: `${KEY}.txt`, urls: [page('/'), url] }),
      /covers only URLs under/,
    );
  }
});

test('indexNowBody refuses an empty list, too many URLs and a malformed key', () => {
  const body = (over) => () =>
    indexNowBody({ base: BASE, key: KEY, keyFile: `${KEY}.txt`, urls: [page('/')], ...over });
  assert.throws(body({ urls: [] }), /No URLs/);
  assert.throws(
    body({ urls: Array.from({ length: MAX_URLS + 1 }, (_, i) => page(`/p${i}/`)) }),
    /at most/,
  );
  assert.throws(body({ key: 'not-a-key' }), /32 lowercase hex/);
});

test('planUrls merges carried URLs and sets aside ones the key may not send', () => {
  const live = new Map([[page('/a/'), '2026-12-01']]);
  const next = new Map([
    [page('/a/'), '2026-12-02'],
    ['https://runlumi.app/apps/caf\u00e9/', '2026-12-02'],
  ]);
  assert.deepEqual(
    planUrls({ live, next, carried: [page('/z/'), page('/a/')], since: '2026-12-19', base: BASE }),
    { urls: [page('/a/'), page('/z/')], dropped: ['https://runlumi.app/apps/caf\u00e9/'] },
  );
});

test('sameSitemap compares pages and lastmod dates, not order', () => {
  const a = new Map([
    [page('/a/'), '2026-12-01'],
    [page('/b/'), undefined],
  ]);
  assert.equal(sameSitemap(a, new Map([...a].reverse())), true);
  assert.equal(sameSitemap(a, new Map([[page('/a/'), '2026-12-01']])), false);
  assert.equal(
    sameSitemap(
      a,
      new Map([
        [page('/a/'), '2026-12-02'],
        [page('/b/'), undefined],
      ]),
    ),
    false,
  );
  assert.equal(
    sameSitemap(
      a,
      new Map([
        [page('/a/'), '2026-12-01'],
        [page('/c/'), undefined],
      ]),
    ),
    false,
  );
});

test('isRetryableStatus retries rate limits and server errors only', () => {
  for (const status of [429, 500, 502, 503]) assert.equal(isRetryableStatus(status), true, status);
  for (const status of [400, 403, 404, 422]) assert.equal(isRetryableStatus(status), false, status);
});

test('readPendingData round-trips the recorded sitemap', () => {
  const pages = new Map([
    [page('/a/'), '2026-12-01'],
    [page('/b/'), undefined],
  ]);
  const data = JSON.parse(JSON.stringify({ urls: [page('/a/')], sitemap: sitemapToJson(pages) }));
  const read = readPendingData(data, BASE);
  assert.deepEqual(read.urls, [page('/a/')]);
  assert.equal(sameSitemap(read.sitemap, pages), true);
  assert.deepEqual(readPendingData({ urls: [] }, BASE), { urls: [], sitemap: null });
});

test('readPendingData rejects malformed lists', () => {
  for (const bad of [
    null,
    {},
    { urls: 'x' },
    { urls: [1] },
    { urls: ['https://evil.example/apps/'] },
    { urls: [page('/../mac-apps/')] },
    { urls: [], sitemap: null },
    { urls: [], sitemap: [] },
    { urls: [], sitemap: { [page('/a/')]: 5 } },
  ]) {
    assert.throws(() => readPendingData(bad, BASE), /malformed/, JSON.stringify(bad));
  }
});
