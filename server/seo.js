'use strict';

/** Search engines and link previews: what the admin saved, and the tags a page gets from it. */

const crypto = require('node:crypto');

const SITE_NAME = 'ToonGram Studio';
const DEFAULT_SHARE_IMAGE = '/share.jpg';
const SHARE_IMAGE_PATTERN = /^share-[0-9a-f]{12}\.jpg$/;
const MAX_IMAGE_BYTES = 600 * 1024;
const LIMITS = { title: 120, description: 320 };

const HOME = {
  path: '/',
  name: 'প্রথম পাতা',
  title: 'ToonGram: বাংলায় কার্টুন ভিডিও বানান',
  description: 'বাংলায় সংলাপ লিখে, দৃশ্য আর চরিত্র বসিয়ে নিজের কার্টুন গল্প বানান। ব্রাউজারেই, কিছু ইনস্টল ছাড়া।',
};

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const oneLine = (value) => (typeof value === 'string' ? value : '').replace(/[\s\u0000-\u001f\u007f]+/g, ' ').trim();

/** Takes the bare code or the whole meta tag, whichever was pasted. */
function parseCode(value, pattern) {
  const text = oneLine(value);
  const code = (text.match(/content\s*=\s*["']([^"']+)["']/i) || [])[1] || text;
  return pattern.test(code) ? code : '';
}

function readSeo(settings) {
  const s = (settings && settings.seo) || {};
  return {
    indexing: s.indexing !== false,
    pages: s.pages || {},
    googleCode: s.googleCode || '',
    bingCode: s.bingCode || '',
    facebookUrl: s.facebookUrl || '',
    youtubeUrl: s.youtubeUrl || '',
    shareImage: SHARE_IMAGE_PATTERN.test(s.shareImage || '') ? s.shareImage : '',
  };
}

/** The admin's own words for a page, or the ones it comes with. */
function pageMeta(settings, path, title, description) {
  const own = readSeo(settings).pages[path] || {};
  return { title: own.title || title, description: own.description || description };
}

function socialUrl(value, hosts) {
  const text = oneLine(value);
  if (!text) return '';
  try {
    const url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
    const known = hosts.some((h) => url.hostname === h || url.hostname.endsWith(`.${h}`));
    if (!known || url.username || url.password || url.port || url.pathname === '/' || url.href.length > 200) return null;
    url.protocol = 'https:';
    return url.href;
  } catch {
    return null;
  }
}

/** Returns { value } to save, or { error } to show the admin. `pages` lists the pages that can be changed. */
function validateSeo(body, pages) {
  const b = body && typeof body === 'object' ? body : {};
  const value = { indexing: b.indexing !== false, pages: {} };

  for (const page of pages) {
    const given = (b.pages && b.pages[page.path]) || {};
    const own = {};
    for (const key of ['title', 'description']) {
      const text = oneLine(given[key]);
      if (text.length > LIMITS[key]) {
        return { error: `"${page.name}" পাতার ${key === 'title' ? 'শিরোনাম' : 'বিবরণ'} অনেক বড় হয়ে গেছে।` };
      }
      // The words a page comes with are not stored, so they keep up with the site
      if (text && text !== page[key]) own[key] = text;
    }
    if (Object.keys(own).length) value.pages[page.path] = own;
  }

  value.googleCode = parseCode(b.googleCode, /^[\w-]{20,100}$/);
  if (oneLine(b.googleCode) && !value.googleCode) {
    return { error: 'Google যাচাইয়ের কোড ঠিক নেই। Search Console-এর HTML tag পুরোটা পেস্ট করুন।' };
  }
  value.bingCode = parseCode(b.bingCode, /^[0-9A-Fa-f]{32}$/);
  if (oneLine(b.bingCode) && !value.bingCode) {
    return { error: 'Bing যাচাইয়ের কোড ঠিক নেই। Bing Webmaster-এর meta tag পুরোটা পেস্ট করুন।' };
  }
  value.facebookUrl = socialUrl(b.facebookUrl, ['facebook.com', 'fb.com']);
  if (value.facebookUrl === null) return { error: 'Facebook পেজের লিঙ্ক ঠিক নেই।' };
  value.youtubeUrl = socialUrl(b.youtubeUrl, ['youtube.com']);
  if (value.youtubeUrl === null) return { error: 'YouTube চ্যানেলের লিঙ্ক ঠিক নেই।' };
  return { value };
}

/** A share picture from the admin's browser: { name, bytes }, or { error }. Only a real JPEG passes. */
function readShareImage(dataUrl) {
  const match = /^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/.exec(typeof dataUrl === 'string' ? dataUrl : '');
  const bytes = match && Buffer.from(match[1], 'base64');
  if (!bytes || bytes.length < 100 || bytes.readUIntBE(0, 3) !== 0xffd8ff) return { error: 'ছবিটা পড়া যাচ্ছে না। অন্য একটা ছবি দিন।' };
  if (bytes.length > MAX_IMAGE_BYTES) return { error: 'ছবিটা অনেক বড়।' };
  return { bytes, name: `share-${crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 12)}.jpg` };
}

const shareImagePath = (settings) => {
  const { shareImage } = readSeo(settings);
  return shareImage ? `/${shareImage}` : DEFAULT_SHARE_IMAGE;
};

/** Everything in <head> that search engines and link previews read, <title> included. */
function headTags(settings, { publicUrl, path, title, description, image, type = 'website', data = [], index = true }) {
  const seo = readSeo(settings);
  const picture = publicUrl + (image || shareImagePath(settings));
  const meta = (key, name, content) => (content ? `<meta ${key}="${name}" content="${esc(content)}">` : '');
  const tags = [
    `<title>${esc(title)}</title>`,
    meta('name', 'description', description),
    index ? `<link rel="canonical" href="${esc(publicUrl + path)}">` : '',
    index && seo.indexing ? meta('name', 'robots', 'index, follow, max-image-preview:large') : meta('name', 'robots', 'noindex'),
  ];
  if (index) {
    tags.push(
      meta('property', 'og:type', type), meta('property', 'og:site_name', SITE_NAME), meta('property', 'og:locale', 'bn_BD'),
      meta('property', 'og:url', publicUrl + path), meta('property', 'og:title', title),
      meta('property', 'og:description', description), meta('property', 'og:image', picture),
      meta('name', 'twitter:card', 'summary_large_image'),
      meta('name', 'google-site-verification', seo.googleCode), meta('name', 'msvalidate.01', seo.bingCode),
      ...data.map((d) => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...d }).replace(/</g, '\\u003c')}</script>`)
    );
  }
  return tags.filter(Boolean).join('\n');
}

const publisher = (settings, publicUrl) => {
  const { facebookUrl, youtubeUrl } = readSeo(settings);
  const sameAs = [facebookUrl, youtubeUrl].filter(Boolean);
  return { '@type': 'Organization', name: SITE_NAME, url: `${publicUrl}/`, logo: `${publicUrl}/icon-512.png`, ...(sameAs.length ? { sameAs } : {}) };
};

/** The studio's own page: the built index.html with today's tags, and words for readers without scripts. */
function homePage(shell, settings, publicUrl) {
  const { title, description } = pageMeta(settings, '/', HOME.title, HOME.description);
  const head = headTags(settings, {
    publicUrl, path: '/', title, description,
    data: [
      { '@type': 'WebSite', name: SITE_NAME, alternateName: 'ToonGram', url: `${publicUrl}/`, inLanguage: 'bn', publisher: publisher(settings, publicUrl) },
      { '@type': 'WebApplication', name: SITE_NAME, url: `${publicUrl}/`, description, inLanguage: 'bn', applicationCategory: 'MultimediaApplication', operatingSystem: 'Any', image: publicUrl + shareImagePath(settings) },
    ],
  });
  const words = `<noscript><h1>${esc(title)}</h1><p>${esc(description)}</p><p><a href="/stories">গল্প পড়ুন ও শুনুন</a> <a href="/guide">কীভাবে বানাবেন</a> <a href="/about">পরিচিতি</a></p></noscript>`;
  return shell
    .replace(/\s*<title>[\s\S]*?<\/title>/, '')
    .replace(/\s*<meta name="description"[^>]*>/, '')
    .replace('</head>', () => `${head}\n</head>`)
    .replace('<div id="root">', () => `${words}\n<div id="root">`);
}

/** For the admin form. */
function seoForAdmin(settings, pages, publicUrl) {
  const { shareImage, ...seo } = readSeo(settings);
  return { ...seo, siteUrl: publicUrl, shareImageUrl: shareImagePath(settings), ownShareImage: Boolean(shareImage), pageList: [HOME, ...pages] };
}

module.exports = {
  SITE_NAME, HOME, SHARE_IMAGE_PATTERN, esc, readSeo, pageMeta, validateSeo, readShareImage, headTags, publisher, homePage, seoForAdmin,
};
