import assert from 'node:assert/strict';
import test from 'node:test';

import { listingFlags, rankOf, summarize, toMarkdown } from '../competitor-scan.mjs';

test('listingFlags reads explicit "none" claims before mentions', () => {
  assert.deepEqual(listingFlags('No ads. No account needed? No sign-up. Works offline.'), {
    ads: 'says none',
    account: 'says none',
    paid: '',
    offline: 'mentions',
  });
  assert.equal(listingFlags('Upgrade to remove ads').ads, 'mentions');
  assert.equal(listingFlags('Sign in with Apple to sync').account, 'mentions');
  assert.equal(listingFlags('Start your free trial of Premium').paid, 'mentions');
  assert.deepEqual(listingFlags(''), { ads: '', account: '', paid: '', offline: '' });
  assert.equal(listingFlags('Download today').ads, '', 'no false hit inside a word');
});

test('rankOf is 1-based and null when absent', () => {
  const results = [{ trackId: 1 }, { trackId: 22 }, { trackId: 3 }];
  assert.equal(rankOf(results, '22'), 2);
  assert.equal(rankOf(results, 9), null);
});

test('summarize excludes our seller from competitors and keeps our listing', () => {
  const results = [
    {
      trackId: 10,
      trackName: 'Rival',
      sellerName: 'Other',
      userRatingCount: 50,
      averageUserRating: 4.5,
      description: 'Contains ads',
    },
    {
      trackId: 20,
      trackName: 'Ours',
      sellerName: 'Us',
      userRatingCount: 0,
      description: 'No ads. Offline.',
    },
    { trackId: 30, trackName: 'Sister', sellerName: 'Us' },
  ];
  const row = summarize({ id: 'x', primaryQuery: 'q' }, results, '20', 'Us');
  assert.equal(row.rank, 2);
  assert.equal(row.own.name, 'Ours');
  assert.deepEqual(
    row.competitors.map((c) => c.name),
    ['Rival'],
  );
  assert.equal(row.competitors[0].ads, 'mentions');

  const upper = summarize(
    { id: 'z', primaryQuery: 'q' },
    results.map((r) => ({ ...r, sellerName: r.sellerName?.toUpperCase() })),
    '20',
    'us',
  );
  assert.deepEqual(
    upper.competitors.map((c) => c.name),
    ['Rival'],
    'seller match ignores case',
  );

  const notLive = summarize({ id: 'y', primaryQuery: 'q' }, results, null, null);
  assert.equal(notLive.live, false);
  assert.equal(notLive.rank, null);
  assert.equal(notLive.competitors.length, 3);
});

test('toMarkdown counts first places and escapes pipes', () => {
  const rows = [
    summarize(
      { id: 'a', primaryQuery: 'q|x' },
      [{ trackId: 1, trackName: 'A|B', sellerName: 'Us' }],
      '1',
      'Us',
    ),
    summarize({ id: 'b', primaryQuery: 'q' }, [], null, null),
  ];
  const md = toMarkdown(rows, { country: 'us', date: '2026-12-19' });
  assert.match(md, /Live apps: 1 of 2\. Ranked first for their own query: 1\./);
  assert.match(md, /\| a \| q\/x \| 1 \|/);
  assert.match(md, /A\/B \(ours\)/);
  assert.match(md, /Not live on the App Store yet\./);
});
