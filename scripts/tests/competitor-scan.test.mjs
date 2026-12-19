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
  assert.equal(listingFlags('This app is ad-supported').ads, 'mentions');
  assert.equal(listingFlags('Totally free from ads').ads, 'says none');
  assert.equal(listingFlags('Sign in with Apple to sync').account, 'mentions');
  assert.equal(listingFlags('No need to create an account').account, 'says none');
  assert.equal(listingFlags('Start your free trial of Premium').paid, 'mentions');
  assert.equal(listingFlags('No subscription and no in-app purchases').paid, 'says none');
  assert.deepEqual(listingFlags(''), { ads: '', account: '', paid: '', offline: '' });
});

test('listingFlags avoids common false hits', () => {
  assert.equal(listingFlags('Download today').ads, '', 'no hit inside a word');
  assert.equal(listingFlags('Log in seconds what you did').account, '');
  assert.equal(listingFlags('Track the cash register float').account, '');
  assert.equal(listingFlags('Advertise your business').ads, '');
});

test('rankOf is 1-based and null when absent', () => {
  const results = [{ trackId: 1 }, { trackId: 22 }, { trackId: 3 }];
  assert.equal(rankOf(results, '22'), 2);
  assert.equal(rankOf(results, 9), null);
});

test('summarize excludes our seller, ignoring case, and keeps our listing', () => {
  const results = [
    {
      trackId: 10,
      trackName: 'Rival',
      sellerName: 'OTHER',
      userRatingCount: 50,
      averageUserRating: 4.5,
      description: 'Contains ads',
    },
    { trackId: 20, trackName: 'Ours', sellerName: 'US LTD', userRatingCount: 0 },
    { trackId: 30, trackName: 'Sister', sellerName: 'Us Ltd' },
  ];
  const row = summarize({ id: 'x', primaryQuery: 'q' }, results, {
    ownId: '20',
    ownSeller: 'Us Ltd',
    country: 'gb',
  });
  assert.equal(row.rank, 2);
  assert.equal(row.own.name, 'Ours');
  assert.equal(row.ownRatings, 0);
  assert.deepEqual(
    row.others.map((c) => c.name),
    ['Rival'],
  );
  assert.equal(row.others[0].ads, 'mentions');
  assert.equal(row.others[0].url, 'https://apps.apple.com/gb/app/id10');

  assert.equal(row.ownName, 'Ours');

  const unranked = summarize({ id: 'u', primaryQuery: 'q' }, results.slice(0, 1), {
    ownId: '99',
    ownSeller: 'Us Ltd',
    ownRatings: 3,
    ownName: 'Looked Up',
  });
  assert.equal(unranked.rank, null);
  assert.equal(unranked.ownName, 'Looked Up', 'lookup name when outside the results');
  assert.equal(unranked.ownRatings, 3, 'store-facts count when outside the results');

  const notLive = summarize({ id: 'y', primaryQuery: 'q' }, results);
  assert.equal(notLive.live, false);
  assert.equal(notLive.rank, null);
  assert.equal(notLive.others.length, 3);
});

test('toMarkdown counts first places and escapes table cells', () => {
  const rows = [
    summarize(
      { id: 'a', primaryQuery: 'q|x' },
      [{ trackId: 1, trackName: 'A|B [x]\nC', sellerName: 'Us' }],
      { ownId: '1', ownSeller: 'Us' },
    ),
    summarize({ id: 'b', primaryQuery: 'q' }, [
      { trackId: 2, trackName: 'R', sellerName: 'Them', userRatingCount: 4 },
    ]),
  ];
  const md = toMarkdown(rows, { country: 'us', date: '2026-12-19' });
  assert.match(md, /Live apps: 1 of 2\. Ranked first for their own query: 1\./);
  assert.match(md, /\| a \| q\/x \| 1 \| 0 \|/);
  assert.match(md, /\[A\/B x C \(ours\)\]/);
  assert.match(md, /Not live on the App Store yet\./);
  assert.match(md, /Store name: "A\/B x C"\./);
  assert.doesNotMatch(md, /Incomplete run/);
  assert.match(
    toMarkdown(rows.slice(0, 1), { country: 'us', date: '2026-12-19', total: 2 }),
    /Incomplete run: 1 of 2 apps scanned\./,
  );
  assert.match(md, /\| \[R\]\(https:\/\/apps\.apple\.com\/us\/app\/id2\) \| Free \| \? \(4\) \|/);
});
