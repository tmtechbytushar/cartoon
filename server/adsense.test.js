'use strict';
const test = require('node:test');
const assert = require('node:assert');
const http = require('node:http');
const express = require('express');
const { adsenseForAdmin, validateAdsense, studioAd } = require('./adsense');
const { createPublicPages, STORIES } = require('./publicPages');

const PUB = '1234567890123456';
const on = { adsense: { enabled: true, publisherId: PUB, pageSlot: '1111111111', studioSlot: '2222222222', hideForVip: true, contactEmail: 'a@example.test' } };

test('IDs are read from the bare value or from pasted code', () => {
  for (const publisherId of [`ca-pub-${PUB}`, `pub-${PUB}`, `<script src="x?client=ca-pub-${PUB}"></script>`]) {
    assert.equal(validateAdsense({ publisherId }).value.publisherId, PUB);
  }
  assert.equal(validateAdsense({ pageSlot: `<ins data-ad-client="ca-pub-${PUB}" data-ad-slot="9876543210">` }).value.pageSlot, '9876543210');
});

test('what the admin form shows can be saved again unchanged', () => {
  assert.deepEqual(validateAdsense(adsenseForAdmin(on)).value, on.adsense);
  assert.ok(!validateAdsense(adsenseForAdmin({})).error);
});

test('wrong values are refused', () => {
  assert.ok(validateAdsense({ publisherId: 'pub-12' }).error);
  assert.ok(validateAdsense({ publisherId: `pub-${PUB}7` }).error);
  assert.ok(validateAdsense({ studioSlot: '"><script>' }).error);
  assert.ok(validateAdsense({ enabled: true }).error);
  assert.ok(validateAdsense({ contactEmail: 'x"@y.z<' }).error);
});

test('the studio ad follows the switch and the plan', () => {
  assert.deepEqual(studioAd(on, { plan: 'free' }), { client: `ca-pub-${PUB}`, slot: '2222222222' });
  assert.equal(studioAd(on, { plan: 'vip' }), null);
  assert.equal(studioAd({ adsense: { ...on.adsense, enabled: false } }, { plan: 'free' }), null);
  assert.equal(studioAd({}, { plan: 'free' }), null);
});

test('public pages', async (t) => {
  let settings = {};
  const app = express();
  app.use(createPublicPages({ getSettings: () => settings, publicUrl: 'https://site.test' }));
  const server = http.createServer(app).listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  t.after(() => server.close());
  const get = async (p) => {
    const r = await fetch(`http://127.0.0.1:${server.address().port}${p}`);
    return { status: r.status, text: await r.text() };
  };
  assert.equal(STORIES.length, 7);
  assert.ok(STORIES.every((s) => s.parts.every((p) => p.place) && s.parts.flatMap((p) => p.lines).every((l) => l.audio)));

  assert.equal((await get('/ads.txt')).status, 404);
  assert.equal((await get('/contact')).status, 404);
  assert.equal((await get('/stories/none')).status, 404);
  assert.ok(!(await get('/stories')).text.includes('adsbygoogle'));

  settings = on;
  assert.equal((await get('/ads.txt')).text, `google.com, pub-${PUB}, DIRECT, f08c47fec0942fa0\n`);
  assert.ok((await get('/contact')).text.includes('a@example.test'));
  for (const p of ['/stories', '/guide', ...STORIES.map((s) => `/stories/${s.slug}`)]) {
    const r = await get(p);
    assert.equal(r.status, 200);
    assert.equal(r.text.split('<ins class="adsbygoogle"').length, 2, p);
  }
  for (const p of ['/privacy', '/terms', '/contact', '/about']) assert.ok(!(await get(p)).text.includes('<ins'), p);
});
