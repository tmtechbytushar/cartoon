'use strict';

/** Pages anyone can read without signing in: the stories, the guide and the site's policies. */

const express = require('express');
const { SCENES, CHARACTERS, PROPS_CATALOG, DEFAULT_TEMPLATES } = require('./seedData');
const { readAdsense, adsTxt } = require('./adsense');
const { SITE_NAME, esc, readSeo, pageMeta, headTags, publisher } = require('./seo');

const bn = (n) => Number(n).toLocaleString('bn-BD', { useGrouping: false });
const sceneName = Object.fromEntries(SCENES.map((s) => [s.id, s.nameBn || s.name]));

const STORY_INFO = [
  {
    id: 'tpl-story-village-2m', slug: 'sototar-puroskar', kind: 'গ্রামের গল্প',
    intro: 'সোনাপুর গ্রামের কৃষক রহিমের ঘরের চাল ভাঙা, হাতে টাকা নেই। ঠিক এমন সময় বাঁশের সাঁকোর পাশে সে পেয়ে যায় টাকাভর্তি একটা ব্যাগ। আশেপাশে কেউ দেখেনি, বন্ধু বাবুলও বলছে ভাগ করে নিতে। অভাবের দিনে সৎ থাকা কতটা কঠিন, আর তার ফল কী হয়, সেটা নিয়েই এই গল্প।',
    lesson: 'রহিম ব্যাগ ফিরিয়ে দিয়েছিল কোনো পুরস্কারের আশা না করেই। গ্রামের মানুষ তাকে যা ফিরিয়ে দিল, সেটা টাকার চেয়ে বড়: বিশ্বাস আর ভালোবাসা। বাবুলের বদলে যাওয়াটাও কম কথা নয়। ভুল বুঝতে পারলে সেখান থেকেই নতুন করে শুরু করা যায়।',
  },
  {
    id: 'tpl-story-city-2m', slug: 'prothom-chakri', kind: 'শহরের গল্প',
    intro: 'ভোরের ট্রেনে ঢাকায় নেমেছে আরাফাত। জীবনের প্রথম ইন্টারভিউ, বাড়িতে মা একা পথ চেয়ে বসে আছেন। রাস্তায় জ্যাম, হাতে মাত্র বিশ মিনিট। তখনই চোখে পড়ে একজন বিপদে পড়েছেন, অথচ সবাই পাশ কাটিয়ে চলে যাচ্ছে।',
    lesson: 'আরাফাত জানত থামলে দেরি হবে, তবু থেমেছিল। মায়ের একটা কথাই তার মনে ছিল: মানুষের উপকার করতে ভুলিস না। কাগজের যোগ্যতা অনেকেরই থাকে, কিন্তু বিপদে পাশে দাঁড়ানোর মনটাই মানুষকে আলাদা করে।',
  },
  {
    id: 'tpl-story-nishi-2m', slug: 'nishir-dak', kind: 'ভূতের গল্প',
    intro: 'গ্রামবাংলার পুরোনো বিশ্বাস, গভীর রাতে নিশি আপন মানুষের গলায় নাম ধরে ডাকে, আর ডাকে মাত্র একবার। শহর থেকে দাদির বাড়িতে বেড়াতে আসা সুমন এসব শুনে হেসেই উড়িয়ে দিয়েছিল। তারপর রাত দুইটায় জানালার বাইরে থেকে কে যেন তার নাম ধরে ডাকল।',
    lesson: 'নিশির ডাক বাংলার লোককাহিনির খুব পরিচিত অংশ। ছোটদের রাতে একা বাইরে যাওয়া থেকে আটকাতে দাদি-নানিরা এমন গল্প শোনাতেন। গল্পটা ভয়ের, তবে ভেতরে আছে দাদির ভালোবাসা আর বড়দের কথা মন দিয়ে শোনার কথা।',
  },
  {
    id: 'tpl-story-train-2m', slug: 'shesh-trainer-jatri', kind: 'রহস্য গল্প',
    intro: 'রাত বারোটা, কুয়াশায় ঢাকা নির্জন এক স্টেশন। শেষ ট্রেন ধরতে এসে সাজিদ দেখল কোথাও কেউ নেই, শুধু একজন বয়স্ক স্টেশন মাস্টার। তিনি নাকি বিশ বছর ধরে শেষ ট্রেনের অপেক্ষায় আছেন। তাঁর হাতটা বরফের মতো ঠান্ডা।',
    lesson: 'এই গল্পে সরাসরি ভয় দেখানো হয় না, ছোট ছোট অসঙ্গতি থেকে রহস্য তৈরি হয়: ঠান্ডা হাত, চুপচাপ যাত্রী, পকেটের টিকিট। শেষ প্রশ্নটার উত্তর ইচ্ছে করেই দেওয়া হয়নি। আপনার কী মনে হয়, সাজিদ কি সত্যিই ফিরে এসেছিল?',
  },
  {
    id: 'tpl-story-village-60s', slug: 'sonali-shopno', kind: 'গ্রামের গল্প',
    intro: 'মাঠভরা সোনালি ধান, বাজারে চায়ের দোকানের আড্ডা আর শহরের পথে রওনা দেওয়া ফসলের ট্রাক। রহিম, রীমা আর করিম চাচাকে নিয়ে গ্রামের একটা ভালো দিনের ছোট্ট গল্প।',
    lesson: 'কৃষক যখন ন্যায্য দামে সরাসরি ফসল পাঠাতে পারে, তখন পুরো গ্রামের মুখে হাসি ফোটে। মিলেমিশে কাজ করার আনন্দটাই এই গল্পের মূল কথা।',
  },
  {
    id: 'tpl-story-city-60s', slug: 'shohorer-notun-shokal', kind: 'শহরের গল্প',
    intro: 'তিন বন্ধু আরাফাত, সাজিদ আর নাদিয়া একটা বাংলা অ্যাপ বানিয়েছে। আজ তাদের বড় মিটিং। স্টেশন থেকে শহরের ব্যস্ত রাস্তা, তারপর ক্যাফের টেবিল, এক সকালেই বদলে যায় অনেক কিছু।',
    lesson: 'বড় শহরে সবাই ব্যস্ত, প্রতিযোগিতাও অনেক। তবু ভালো বন্ধু পাশে থাকলে আর একসাথে পরিশ্রম করলে কঠিন পথও সহজ হয়ে আসে।',
  },
  {
    id: 'tpl-story-ghost-60s', slug: 'bottolar-rohosso', kind: 'ভূতের গল্প',
    intro: 'আব্দুল দাদা সাবধান করেছিলেন, কুয়াশার রাতে পুরোনো বটতলা দিয়ে একা যেতে নেই। বাবুল মিয়া হেসে উড়িয়ে দিয়ে সেই পথেই রওনা দিল। বটতলার বেঞ্চিতে বসতেই শুরু হলো আসল কাণ্ড।',
    lesson: 'ভূতের সাথে একটু হাসিও মেশানো আছে এই গল্পে। অযথা বাহাদুরি না দেখিয়ে বড়দের সাবধানবাণী শোনা ভালো, বাবুল মিয়া সেটা এক রাতেই শিখে গেছে।',
  },
];

/** Ends at a whole word: search results show about this much. */
const shorten = (text) => (text.length <= 155 ? text : `${text.slice(0, 154).replace(/\s+\S*$/, '')}…`);

const STORIES = STORY_INFO.map((info) => {
  const t = DEFAULT_TEMPLATES.find((x) => x.id === info.id);
  if (!t) return null;
  const lines = t.actors
    .flatMap((a) => a.blocks.filter((b) => b.dialogue).map((b) => ({ at: b.startTime, who: a.name, text: b.dialogue, audio: b.voiceClip?.url || b.voiceClip?.audioUrl || '' })))
    .sort((a, b) => a.at - b.at);
  const clips = [...t.sceneClips].sort((a, b) => a.startTime - b.startTime);
  return {
    ...info,
    title: t.title.replace(/\s*\([^)]*\)\s*$/, ''),
    minutes: Math.round(t.duration / 60),
    // The picture names follow the order of the scenes
    parts: clips.map((c, i) => ({
      image: `/story-art/${info.slug}-${i + 1}.webp`,
      place: sceneName[c.sceneId] || '',
      lines: lines.filter((l) => l.at >= c.startTime - 0.01 && l.at < (clips[i + 1]?.startTime ?? Infinity) - 0.01),
    })),
  };
}).filter(Boolean);

const CSS = `
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:'Hind Siliguri',system-ui,sans-serif;background:#0b101c;color:#e2e8f0;font-size:18px;line-height:1.75}
a{color:#7dd3fc}img{display:block;width:100%;height:auto}
.wrap{max-width:1040px;margin:0 auto;padding:0 20px}.text{max-width:720px;margin:0 auto}
.top{border-bottom:1px solid #28354f;background:#111827}
.top .wrap{display:flex;align-items:center;gap:8px 24px;flex-wrap:wrap;padding-top:12px;padding-bottom:12px}
.brand{display:flex;align-items:center;gap:10px;font-weight:700;color:#f1f5f9;text-decoration:none;margin-right:auto}
.brand i{display:grid;place-items:center;width:34px;height:34px;border-radius:9px;background:linear-gradient(135deg,#0ea5e9,#8b5cf6);color:#fff;font:700 14px Inter,Arial,sans-serif}
.top nav{display:flex;gap:4px 20px;flex-wrap:wrap}.top nav a{color:#cbd5e1;text-decoration:none;padding:6px 0}.top nav a:hover,.top nav a[aria-current]{color:#fff}
.btn{display:inline-block;background:#f8fafc;color:#0f172a;font:inherit;font-weight:600;border:0;border-radius:10px;padding:9px 20px;text-decoration:none;cursor:pointer}
main.wrap{padding-top:44px;padding-bottom:64px}h1{font-size:clamp(28px,5vw,42px);line-height:1.3;color:#fff;margin-bottom:14px}
h2{font-size:24px;line-height:1.4;color:#fff;margin:40px 0 12px}p{margin-bottom:16px}ul,ol{padding-left:24px;margin-bottom:16px}li{margin-bottom:6px}
.meta{color:#94a3b8;font-size:16px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:28px;margin-top:32px}
.card{color:inherit;text-decoration:none;display:block}.card img{border-radius:12px;aspect-ratio:16/9;object-fit:cover}
.card h2{font-size:21px;margin:12px 0 2px}.card p{font-size:16px;color:#cbd5e1;margin:4px 0 0}
.scene{margin:36px 0}.scene img{border-radius:12px;aspect-ratio:16/9}.scene h2{margin:16px 0 8px;font-size:20px}
.lines{list-style:none;padding:0}.lines li{padding:7px 12px;margin:0 -12px;border-radius:8px}.lines b{color:#7dd3fc;font-weight:600}
.lines .told{color:#cbd5e1;font-style:italic}.lines li.now{background:#1e2b45}
.ad{margin:40px 0;min-height:110px}.ad span{display:block;font-size:13px;color:#94a3b8;margin-bottom:6px}
.end{margin-top:44px;padding-top:28px;border-top:1px solid #28354f}
.foot{border-top:1px solid #28354f;color:#94a3b8;font-size:16px}.foot .wrap{display:flex;flex-wrap:wrap;gap:8px 24px;padding-top:22px;padding-bottom:30px}.foot a{color:#cbd5e1;text-decoration:none}
:focus-visible{outline:3px solid #38bdf8;outline-offset:3px}
@media(max-width:560px){body{font-size:17px}main.wrap{padding-top:28px}.top nav{order:3;width:100%}}`;

const PLAYER = `<script>(function(){var b=document.getElementById('listen');if(!b)return;var l=[].slice.call(document.querySelectorAll('.lines li[data-audio]')),a=new Audio(),i=-1;
function stop(){a.pause();if(l[i])l[i].classList.remove('now');i=-1;b.textContent='গল্পটা শুনুন'}
function next(){if(l[i])l[i].classList.remove('now');i++;if(!l[i])return stop();l[i].classList.add('now');l[i].scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});a.src=l[i].dataset.audio;a.play().catch(function(e){if(e.name!=='AbortError')stop()})}
a.onended=next;a.onerror=function(){if(i>=0)next()};b.hidden=false;b.onclick=function(){if(i>=0)stop();else{b.textContent='থামান';next()}}})()</script>`;

const PAGES = {
  '/stories': { name: 'গল্পের তালিকা', title: 'বাংলা কার্টুন গল্প', description: 'গ্রামের গল্প, শহরের গল্প আর ভূতের গল্প। ছবি আর কণ্ঠসহ পড়ুন ও শুনুন, লগইন ছাড়াই।' },
  '/guide': { name: 'কীভাবে বানাবেন', title: 'কীভাবে নিজের কার্টুন গল্প বানাবেন', description: 'দৃশ্য বাছাই থেকে ভিডিও নামানো পর্যন্ত, ToonGram Studio দিয়ে বাংলা কার্টুন বানানোর পুরো নিয়ম।' },
  '/about': { name: 'পরিচিতি', title: 'পরিচিতি', description: 'ToonGram Studio কী, কাদের জন্য, আর এখানে কী কী আছে।' },
  ...Object.fromEntries(STORIES.map((s) => [`/stories/${s.slug}`, { name: `গল্প: ${s.title}`, title: s.title, description: shorten(s.intro) }])),
};
const fullTitle = (title) => `${title} | ${SITE_NAME}`;

/** The pages whose words the admin can change, with the words they come with. */
const EDITABLE_PAGES = Object.entries(PAGES).map(([path, p]) => ({ ...p, path, title: fullTitle(p.title) }));

function createPublicPages({ getSettings, publicUrl, onProduction = () => true }) {
  const router = express.Router();

  const adUnit = (ads) =>
    ads.enabled && ads.publisherId && ads.pageSlot
      ? `<aside class="ad"><span>বিজ্ঞাপন</span><ins class="adsbygoogle" style="display:block" data-ad-client="ca-pub-${esc(ads.publisherId)}" data-ad-slot="${esc(ads.pageSlot)}" data-ad-format="auto" data-full-width-responsive="true"${ads.test ? ' data-adtest="on"' : ''}></ins><script>(adsbygoogle=window.adsbygoogle||[]).push({})</script></aside>`
      : '';

  function page(req, res, { title, description, image, body, type, data, withAds = false, status = 200 }) {
    const ads = { ...readAdsense(getSettings()), test: !onProduction(req) };
    const ad = withAds ? adUnit(ads) : '';
    const path = req.path.replace(/(.)\/+$/, '$1');
    const head = headTags(getSettings(), {
      ...pageMeta(getSettings(), path, fullTitle(title), description), publicUrl, path, image, type, data, index: status === 200,
    });
    const link = (href, text) => `<a href="${href}"${req.path === href ? ' aria-current="page"' : ''}>${text}</a>`;
    res.status(status).setHeader('Cache-Control', 'public, max-age=300');
    res.type('html').send(`<!DOCTYPE html>
<html lang="bn"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="icon" type="image/png" href="/icon-192.png">
${head}
${ads.publisherId ? `<meta name="google-adsense-account" content="ca-pub-${esc(ads.publisherId)}">` : ''}
${ad ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-${esc(ads.publisherId)}" crossorigin="anonymous"></script>` : ''}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>${CSS}</style></head><body>
<header class="top"><div class="wrap"><a class="brand" href="/stories"><i>2D</i>ToonGram Studio</a><nav>${link('/stories', 'গল্প')}${link('/guide', 'কীভাবে বানাবেন')}${link('/about', 'পরিচিতি')}</nav><a class="btn" href="/">স্টুডিও খুলুন</a></div></header>
<main class="wrap">${body(ad)}</main>
<footer class="foot"><div class="wrap">${link('/privacy', 'গোপনীয়তা নীতি')}${link('/terms', 'ব্যবহারের শর্ত')}${ads.contactEmail ? link('/contact', 'যোগাযোগ') : ''}</div></footer>
</body></html>`);
  }

  router.get('/stories', (req, res) =>
    page(req, res, {
      ...PAGES['/stories'], withAds: true, image: STORIES[0].parts[0].image,
      body: (ad) => `<h1>বাংলা কার্টুন গল্প</h1><p class="text" style="margin-left:0">${bn(STORIES.length)}টি গল্প, সবগুলোই ToonGram Studio দিয়ে বানানো। এখানে পড়তে আর শুনতে পারবেন। স্টুডিওতে ঢুকলে কার্টুন হিসেবে দেখা যায়, নিজের মতো বদলানোও যায়।</p>
<div class="grid">${STORIES.map((s) => `<a class="card" href="/stories/${s.slug}"><img src="${s.parts[0].image}" alt="${esc(s.title)}: ${esc(s.parts[0].place)}" width="960" height="540" loading="lazy"><h2>${esc(s.title)}</h2><span class="meta">${s.kind}, ${bn(s.minutes)} মিনিট</span><p>${esc(s.intro.split('। ')[0].replace(/।?$/, '।'))}</p></a>`).join('')}</div>${ad}`,
    })
  );

  router.get('/stories/:slug', (req, res, next) => {
    const i = STORIES.findIndex((s) => s.slug === req.params.slug);
    if (i < 0) return next();
    const s = STORIES[i];
    const more = STORIES[(i + 1) % STORIES.length];
    const line = (l) => `<li${l.audio ? ` data-audio="${esc(l.audio)}"` : ''}${l.who === 'কথক' ? ' class="told"' : ''}>${l.who === 'কথক' ? '' : `<b>${esc(l.who)}:</b> `}${esc(l.text)}</li>`;
    return page(req, res, {
      ...PAGES[`/stories/${s.slug}`], image: s.parts[0].image, withAds: true, type: 'article',
      data: [
        {
          '@type': 'Article', headline: s.title, description: shorten(s.intro), image: publicUrl + s.parts[0].image, inLanguage: 'bn', genre: s.kind,
          mainEntityOfPage: `${publicUrl}/stories/${s.slug}`, author: publisher(getSettings(), publicUrl), publisher: publisher(getSettings(), publicUrl),
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [['গল্প', '/stories'], [s.title, `/stories/${s.slug}`]].map(([name, path], n) => ({ '@type': 'ListItem', position: n + 1, name, item: publicUrl + path })),
        },
      ],
      body: (ad) => `<article class="text"><h1>${esc(s.title)}</h1><p class="meta">${s.kind}, ${bn(s.minutes)} মিনিট</p><p>${esc(s.intro)}</p><p><button class="btn" id="listen" type="button" hidden>গল্পটা শুনুন</button></p>
${s.parts.map((p, n) => `<section class="scene"><img src="${p.image}" alt="${esc(s.title)}: ${esc(p.place)}" width="960" height="540"${n ? ' loading="lazy"' : ''}><h2>${esc(p.place)}</h2><ul class="lines">${p.lines.map(line).join('')}</ul></section>`).join('')}
<h2>গল্পটা নিয়ে দু-কথা</h2><p>${esc(s.lesson)}</p>${ad}
<div class="end"><p>পরের গল্প: <a href="/stories/${more.slug}">${esc(more.title)}</a></p><p>এই গল্পটাই স্টুডিওতে কার্টুন হিসেবে চালিয়ে দেখতে পারেন, সংলাপ আর দৃশ্য বদলে নিজের গল্পও বানাতে পারেন।</p><a class="btn" href="/">স্টুডিও খুলুন</a></div></article>${PLAYER}`,
    });
  });

  router.get('/guide', (req, res) =>
    page(req, res, {
      ...PAGES['/guide'], withAds: true, image: '/story-art/sototar-puroskar-3.webp',
      body: (ad) => `<article class="text"><h1>কীভাবে নিজের কার্টুন গল্প বানাবেন</h1><p>আঁকতে জানার দরকার নেই, কিছু ইনস্টলও করতে হয় না। ফোন বা কম্পিউটারের ব্রাউজারেই পুরো কাজ হয়।</p>
<h2>১. ছোট একটা গল্প ভাবুন</h2><p>প্রথমবার এক মিনিটের গল্প দিয়ে শুরু করুন। দুই বা তিনজন চরিত্র, একটা সমস্যা আর তার সমাধান, এটুকুই যথেষ্ট। এক মিনিটে সাধারণত আট থেকে দশটা সংলাপ আঁটে।</p>
<h2>২. দৃশ্য বাছুন</h2><p>স্টুডিওতে ${bn(SCENES.length)}টি দৃশ্য আছে: ধানক্ষেত, বাজার, রেল স্টেশন, শহরের রাস্তা, স্কুল, ভূতুড়ে বাড়ি আরও অনেক কিছু। দিন, বিকেল বা রাত বেছে নেওয়া যায়। একটা গল্পে কয়েকটা দৃশ্য পরপর বসাতে পারবেন।</p>
<h2>৩. চরিত্র আর জিনিসপত্র বসান</h2><p>${bn(CHARACTERS.length)}টি তৈরি চরিত্র থেকে বেছে নিন, জামার রংও বদলানো যায়। বেঞ্চ, চায়ের কাপ বা রিকশার মতো ${bn(PROPS_CATALOG.length)}টি জিনিসপত্র টেনে মঞ্চে বসানো যায়।</p>
<h2>৪. সংলাপ লিখুন, কণ্ঠ দিন</h2><p>চরিত্র বেছে সংলাপ লিখুন। নিজের গলা রেকর্ড করতে পারেন, অডিও ফাইল দিতে পারেন, অথবা AI কণ্ঠ বানিয়ে নিতে পারেন। কথার সাথে চরিত্রের মুখ নিজে থেকেই নড়ে।</p>
<h2>৫. টাইমলাইনে সাজান</h2><p>কে কখন হাঁটবে, বসবে, কথা বলবে, সব টাইমলাইনে টেনে ঠিক করুন। একজনের কথা শেষ হওয়ার আধা সেকেন্ড পরে আরেকজনের কথা শুরু হলে শুনতে স্বাভাবিক লাগে।</p>
<h2>৬. ভিডিও নামিয়ে নিন</h2><p>পুরোটা একবার চালিয়ে দেখুন, তারপর এক্সপোর্ট করুন। ভিডিও আপনার ডিভাইসেই তৈরি হয়।</p>
<h2>গল্প ভালো করার কয়েকটা উপায়</h2><ul><li>প্রথম পাঁচ সেকেন্ডেই কিছু একটা ঘটতে দিন, যেন দর্শক থেমে যায়।</li><li>সংলাপ ছোট রাখুন। এক দমে বলা যায় এমন বাক্য সবচেয়ে ভালো শোনায়।</li><li>চরিত্ররা যেন একে অন্যের দিকে তাকিয়ে কথা বলে।</li><li>জায়গা বদলালে গল্প এগিয়েছে বলে মনে হয়, তাই এক মিনিটে দুই থেকে তিনটা দৃশ্য রাখুন।</li></ul>${ad}
<div class="end"><p>আগে একটা তৈরি গল্প দেখে নিতে পারেন: <a href="/stories/sototar-puroskar">সততার পুরস্কার</a></p><a class="btn" href="/">স্টুডিও খুলুন</a></div></article>`,
    })
  );

  router.get('/about', (req, res) =>
    page(req, res, {
      ...PAGES['/about'], image: '/story-art/prothom-chakri-4.webp',
      body: () => `<article class="text"><h1>ToonGram Studio কী</h1><p>ToonGram Studio একটা অনলাইন কার্টুন স্টুডিও। এখানে বাংলায় সংলাপ লিখে, দৃশ্য আর চরিত্র বসিয়ে নিজের কার্টুন গল্প বানানো যায়, তারপর ভিডিও হিসেবে নামিয়ে নেওয়া যায়।</p>
<img src="/story-art/prothom-chakri-4.webp" alt="রাতের শহরে ছাদ বাগানে আরাফাত, স্টুডিওতে বানানো একটি দৃশ্য" width="960" height="540" style="border-radius:12px">
<h2>কাদের জন্য</h2><p>যারা ভিডিও বানান, ক্লাসে গল্প দিয়ে পড়ান, কিংবা শুধু নিজের মাথার গল্পটা চোখে দেখতে চান, তাদের জন্য। আঁকা বা অ্যানিমেশন শেখার দরকার হয় না।</p>
<h2>এখানে কী আছে</h2><p>গ্রাম, শহর আর ভূতুড়ে জায়গা মিলিয়ে ${bn(SCENES.length)}টি দৃশ্য, ${bn(CHARACTERS.length)}টি চরিত্র, ${bn(PROPS_CATALOG.length)}টি জিনিসপত্র আর ${bn(STORIES.length)}টি তৈরি গল্প। দৃশ্যগুলোতে আছে বাংলাদেশের চেনা পরিবেশ: ধানক্ষেত, চায়ের দোকান, রিকশার গলি, পুকুর ঘাট।</p>
<h2>আপনার কাজ আপনার কাছেই থাকে</h2><p>আপনার বানানো প্রজেক্ট আপনার নিজের ফোন বা কম্পিউটারের ব্রাউজারে জমা থাকে। তাই ব্রাউজারের ডেটা মুছে ফেললে প্রজেক্টও মুছে যায়, জরুরি কাজ ভিডিও করে নামিয়ে রাখুন।</p>
<div class="end"><p><a href="/stories">তৈরি গল্পগুলো দেখুন</a> অথবা <a href="/guide">কীভাবে বানাতে হয় পড়ুন</a>।</p></div></article>`,
    })
  );

  router.get('/privacy', (req, res) =>
    page(req, res, {
      title: 'গোপনীয়তা নীতি', description: 'ToonGram Studio কোন তথ্য নেয়, কেন নেয়, আর বিজ্ঞাপন ও কুকি কীভাবে কাজ করে।',
      body: () => `<article class="text"><h1>গোপনীয়তা নীতি</h1><p class="meta">সর্বশেষ হালনাগাদ: ২ জানুয়ারি ২০২৭</p>
<h2>লগইন করলে যা নিই</h2><p>গল্প পড়তে লগইন লাগে না। স্টুডিও ব্যবহার করতে Google দিয়ে লগইন করলে আমরা আপনার নাম, ইমেইল, প্রোফাইল ছবি আর Google অ্যাকাউন্টের পরিচিতি নম্বর রাখি। কবে অ্যাকাউন্ট খুলেছেন আর শেষ কবে ঢুকেছেন, সেটাও থাকে। আপনার Google পাসওয়ার্ড আমরা কখনো পাই না।</p>
<h2>যা আপনার ডিভাইসে থাকে</h2><p>আপনার প্রজেক্ট, নিজের আনা চরিত্র, রেকর্ড করা কণ্ঠ আর নিজের বসানো API key আপনার ব্রাউজারে জমা থাকে। আপনাকে লগইন রাখার তথ্যও সেখানেই থাকে। ব্রাউজারের ডেটা মুছলে এগুলো মুছে যায়।</p>
<h2>AI কণ্ঠ</h2><p>AI কণ্ঠ বানাতে চাইলে আপনার লেখা সংলাপ সেই সেবার কাছে পাঠানো হয় যেটা আপনি বেছে নেন, যেমন Microsoft Azure, OpenRouter বা Cartesia। সংলাপে ব্যক্তিগত তথ্য না লেখাই ভালো।</p>
<h2>গল্প থেকে কার্টুন</h2><p>"এই ব্রাউজারে" বেছে নিলে গল্পটা আপনার ডিভাইসেই পড়া হয়। কণ্ঠ বাছা থাকলে সংলাপগুলো কণ্ঠ বানাতে সেই ভয়েস সার্ভিসে যায়। "AI মডেল" বেছে নিলে আপনার পেস্ট করা গল্পটা আপনার ব্রাউজার থেকে সরাসরি Pollinations-এ যায়, আর আপনার বাছা AI মডেল সেটা পড়ে। কিছু মডেল অন্য নির্মাতারা চালান, তাই গল্পে ব্যক্তিগত তথ্য দেবেন না। গল্পটা আমাদের সার্ভারে আসে না।</p>
<h2>নোটিফিকেশন</h2><p>আপনি অনুমতি দিলে নোটিফিকেশন পাঠানোর জন্য Google Firebase-এর একটা টোকেন রাখা হয়। ব্রাউজারের সেটিংস থেকে যেকোনো সময় অনুমতি তুলে নিতে পারবেন।</p>
<h2>বিজ্ঞাপন ও কুকি</h2><p>এই সাইটে Google AdSense-এর বিজ্ঞাপন দেখানো হতে পারে।</p><ul><li>Google-সহ তৃতীয় পক্ষের বিজ্ঞাপনদাতারা কুকি ব্যবহার করে এই সাইটে বা অন্য সাইটে আপনার আগের ভিজিটের ভিত্তিতে বিজ্ঞাপন দেখাতে পারে।</li><li>বিজ্ঞাপনের কুকি দিয়ে Google ও তার অংশীদাররা এই সাইট এবং ইন্টারনেটের অন্য সাইটে আপনার ভিজিট অনুযায়ী বিজ্ঞাপন দেখাতে পারে।</li><li><a href="https://myadcenter.google.com/" rel="noopener">Google-এর বিজ্ঞাপন সেটিংস</a> থেকে আপনার পছন্দ অনুযায়ী বিজ্ঞাপন বন্ধ করতে পারবেন। অন্য কোম্পানির জন্য <a href="https://www.aboutads.info/" rel="noopener">aboutads.info</a> দেখুন।</li><li>Google এই তথ্য কীভাবে ব্যবহার করে, তা <a href="https://policies.google.com/technologies/partner-sites" rel="noopener">Google-এর এই পাতায়</a> লেখা আছে।</li></ul>
<h2>অন্য কাউকে তথ্য দেওয়া</h2><p>আমরা আপনার নাম বা ইমেইল বিক্রি করি না। ওপরে লেখা সেবাগুলো আর আইন অনুযায়ী বাধ্য হলে ছাড়া কারও সাথে ভাগ করি না।</p>
<h2>ব্যাকআপ</h2><p>তথ্য হারিয়ে গেলে ফেরত আনার জন্য লগইনের তথ্যের একটা কপি সাইটের মালিকের নিজের Google Drive-এ রাখা হতে পারে। সেখানে শেষ কিছু দিনের কপি আর নাম-ইমেইলের একটা তালিকা থাকে।</p>
<h2>তথ্য মুছে ফেলা</h2><p>আপনার অ্যাকাউন্টের তথ্য দেখতে বা মুছে ফেলতে চাইলে আমাদের জানান।${readAdsense(getSettings()).contactEmail ? ' ঠিকানা আছে <a href="/contact">যোগাযোগ</a> পাতায়।' : ''}</p></article>`,
    })
  );

  router.get('/terms', (req, res) =>
    page(req, res, {
      title: 'ব্যবহারের শর্ত', description: 'ToonGram Studio ব্যবহারের নিয়ম।',
      body: () => `<article class="text"><h1>ব্যবহারের শর্ত</h1><p class="meta">সর্বশেষ হালনাগাদ: ২৪ ডিসেম্বর ২০২৬</p>
<h2>আপনার বানানো গল্প</h2><p>আপনার লেখা গল্প, সংলাপ আর নিজের দেওয়া ছবি ও কণ্ঠ আপনারই। যা ব্যবহার করছেন, সেটা ব্যবহারের অধিকার আপনার আছে কি না, সেটা দেখার দায়িত্বও আপনার।</p>
<h2>যা করা যাবে না</h2><ul><li>কাউকে অপমান, হয়রানি বা হুমকি দেওয়া, কিংবা ঘৃণা ছড়ানো।</li><li>অনুমতি ছাড়া অন্যের ছবি, কণ্ঠ বা লেখা ব্যবহার করা।</li><li>মিথ্যা তথ্য দিয়ে মানুষকে ঠকানো।</li><li>সাইটের ক্ষতি করা বা অস্বাভাবিক চাপ তৈরি করা।</li></ul><p>নিয়ম ভাঙলে অ্যাকাউন্ট বন্ধ করা হতে পারে।</p>
<h2>সেবা নিয়ে কথা</h2><p>সাইটটা যেমন আছে তেমনই দেওয়া হচ্ছে। মাঝে মাঝে বন্ধ থাকতে পারে বা কিছু বদলাতে পারে। প্রজেক্ট আপনার ডিভাইসেই থাকে, তাই জরুরি কাজের কপি নিজের কাছে রাখুন।</p></article>`,
    })
  );

  router.get('/contact', (req, res, next) => {
    const { contactEmail } = readAdsense(getSettings());
    if (!contactEmail) return next();
    return page(req, res, {
      title: 'যোগাযোগ', description: 'ToonGram Studio-র সাথে যোগাযোগের ঠিকানা।',
      body: () => `<article class="text"><h1>যোগাযোগ</h1><p>কোনো সমস্যা, পরামর্শ বা অ্যাকাউন্টের তথ্য মুছে ফেলার অনুরোধ থাকলে ইমেইল করুন:</p><p><a href="mailto:${esc(contactEmail)}">${esc(contactEmail)}</a></p><p>সমস্যা জানালে কোন ফোন বা ব্রাউজার ব্যবহার করছেন আর ঠিক কী দেখাচ্ছে, লিখে দিলে ঠিক করা সহজ হয়।</p></article>`,
    });
  });

  const missing = (req, res) =>
    page(req, res, {
      title: 'পাতাটি পাওয়া যায়নি', description: '', status: 404,
      body: () => `<article class="text"><h1>পাতাটি পাওয়া যায়নি</h1><p><a href="/stories">সব গল্প দেখুন</a></p></article>`,
    });
  router.get(['/stories/:slug', '/contact'], missing);

  router.get('/ads.txt', (req, res) => {
    const txt = adsTxt(getSettings());
    res.setHeader('Cache-Control', 'no-cache');
    return txt ? res.type('text/plain').send(txt) : res.sendStatus(404);
  });
  router.get('/robots.txt', (req, res) =>
    res.type('text/plain').send(`User-agent: *\nDisallow: /api/\nDisallow: /uploads/\n\nSitemap: ${publicUrl}/sitemap.xml\n`)
  );
  router.get('/sitemap.xml', (req, res) => {
    const paths = ['/', '/stories', ...STORIES.map((s) => `/stories/${s.slug}`), '/guide', '/about', '/privacy', '/terms'];
    if (readAdsense(getSettings()).contactEmail) paths.push('/contact');
    // A page that asks not to be found has no place in the list
    if (!readSeo(getSettings()).indexing) paths.length = 0;
    const picture = Object.fromEntries(STORIES.map((s) => [`/stories/${s.slug}`, s.parts[0].image]));
    res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">${paths.map((p) => `<url><loc>${esc(publicUrl + p)}</loc>${picture[p] ? `<image:image><image:loc>${esc(publicUrl + picture[p])}</image:loc></image:image>` : ''}</url>`).join('')}</urlset>\n`);
  });

  return router;
}

module.exports = { createPublicPages, STORIES, EDITABLE_PAGES };
