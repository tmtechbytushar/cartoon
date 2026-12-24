'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const express = require('express');
const { HOME, validateSeo, readShareImage, homePage, seoForAdmin } = require('./seo');
const { createPublicPages, EDITABLE_PAGES, STORIES } = require('./publicPages');

const PAGES = [HOME, ...EDITABLE_PAGES];
const URL_ = 'https://site.test';
const CODE = 'abcDEF123_-abcDEF123_-abcDEF123_-abcDEF1234';
const SHELL = '<html><head><title>old</title><meta name="description" content="old" /></head><body><div id="root"></div></body></html>';
const jpeg = (size) => `data:image/jpeg;base64,${Buffer.concat([Buffer.from('ffd8ffe0', 'hex'), Buffer.alloc(size)]).toString('base64')}`;

test('codes are read bare or from the whole tag, and nothing else passes', () => {
  for (const googleCode of [CODE, `<meta name="google-site-verification" content="${CODE}" />`]) {
    assert.equal(validateSeo({ googleCode }, PAGES).value.googleCode, CODE);
  }
  for (const bad of [{ googleCode: '"><script>alert(1)</script>' }, { bingCode: 'xyz' }, { facebookUrl: 'javascript:alert(1)' }, { facebookUrl: 'https://facebook.com.evil.test/x' }, { youtubeUrl: 'https://example.test/@me' }, { pages: { '/': { title: 'x'.repeat(121) } } }]) {
    assert.ok(validateSeo(bad, PAGES).error, JSON.stringify(bad));
  }
});

test('only known pages and changed words are kept, and the form can be saved again as it is', () => {
  const { value } = validateSeo({ pages: { '/': { title: ' নতুন \n নাম ', description: HOME.description }, '/evil': { title: 'x' }, '/guide': { title: { a: 1 } } } }, PAGES);
  assert.deepEqual(value.pages, { '/': { title: 'নতুন নাম' } });
  const { siteUrl, shareImageUrl, ownShareImage, pageList, ...form } = seoForAdmin({ seo: value }, EDITABLE_PAGES, URL_);
  assert.deepEqual(validateSeo(form, PAGES).value, value);
  for (const body of [undefined, null, [], 'x', { pages: null }]) assert.ok(validateSeo(body, PAGES).value.indexing);
});

test('a share picture must be a real, small JPEG', () => {
  assert.match(readShareImage(jpeg(500)).name, /^share-[0-9a-f]{12}\.jpg$/);
  for (const bad of [undefined, {}, 'x', jpeg(700 * 1024), jpeg(500).replace('jpeg', 'svg+xml'), `data:image/jpeg;base64,${Buffer.alloc(500, '<').toString('base64')}`]) {
    assert.ok(readShareImage(bad).error);
  }
});

test('the home page carries the admin\'s words safely', () => {
  const title = 'A $& "b" </title><script>x</script>';
  const html = homePage(SHELL, { seo: { pages: { '/': { title } }, googleCode: CODE, facebookUrl: 'https://facebook.com/me' } }, URL_);
  assert.equal(html.split('<title>').length, 2);
  assert.ok(!html.includes('<script>x') && !html.includes('old'));
  assert.ok(html.includes('$&amp;') && html.includes(`content="${CODE}"`) && html.includes(`<link rel="canonical" href="${URL_}/">`));
  assert.ok(html.includes(`content="${URL_}/share.jpg"`) && html.includes('index, follow'));
  for (const [, json] of html.matchAll(/ld\+json">(.*?)<\/script>/g)) JSON.parse(json);
  const hidden = homePage(SHELL, { seo: { indexing: false } }, URL_);
  assert.ok(hidden.includes('content="noindex"') && !hidden.includes('index, follow'));
});

test('public pages', async (t) => {
  let settings = {};
  const app = express();
  app.use(createPublicPages({ getSettings: () => settings, publicUrl: URL_ }));
  const server = http.createServer(app).listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  t.after(() => server.close());
  const get = async (p) => (await fetch(`http://127.0.0.1:${server.address().port}${p}`)).text();
  const titles = new Set();
  for (const { path, title, description } of EDITABLE_PAGES) {
    const html = await get(path);
    assert.equal(html.split('<title>').length, 2);
    assert.ok(html.includes('<h1>') && html.includes(`<link rel="canonical" href="${URL_}${path}">`), path);
    assert.ok(description.length <= 160 && !titles.has(title), path);
    titles.add(title);
    const data = [...html.matchAll(/ld\+json">(.*?)<\/script>/g)].map(([, j]) => JSON.parse(j)['@type']);
    assert.deepEqual(data, path.startsWith('/stories/') ? ['Article', 'BreadcrumbList'] : []);
  }
  const story = `/stories/${STORIES[0].slug}`;
  assert.ok((await get(`${story}/`)).includes(`<link rel="canonical" href="${URL_}${story}">`));
  assert.ok((await get('/stories/none')).includes('content="noindex"'));
  assert.equal((await get('/sitemap.xml')).split('<url>').length, 5 + STORIES.length + 2);

  settings = { seo: { pages: { [story]: { title: 'আমার শিরোনাম' } } } };
  assert.ok((await get(story)).includes('<title>আমার শিরোনাম</title>'));
  settings = { seo: { indexing: false } };
  assert.ok((await get(story)).includes('content="noindex"'));
  assert.ok(!(await get('/sitemap.xml')).includes('<url>'));
});
