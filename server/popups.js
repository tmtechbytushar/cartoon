'use strict';

/** The pop-up windows of the website: what the admin saved, and which of them a visitor's browser gets. */
const crypto = require('crypto');

const MOST = 20;
const AUDIENCES = ['android', 'iphone', 'phone', 'computer', 'all'];
const STYLES = ['full', 'card'];
const COLORS = ['purple', 'blue', 'green', 'red', 'dark'];
const POPUP_IMAGE_PATTERN = /^popup-[0-9a-f]{16}\.(jpg|png|webp)$/;
const TEXTS = { label: 40, title: 80, text: 400, button: 40, note: 80 };

/** What the site showed before the admin could change it. Stays until the first save. */
const APP_POPUP = {
  id: 'app', enabled: true, audience: 'android', style: 'full', color: 'purple', image: '/icon-192.png',
  label: '2D Cartoon App', title: 'আরো স্মুথ এবং ফাস্ট', text: 'এখন চলবে আপনার মোবাইল অ্যাপেই',
  button: 'এখন ডাউনলোড করুন', note: 'Android • প্রায় ২৪ MB • ফ্রি',
  link: 'https://github.com/tmtechbytushar/toongram-app/raw/main/ToonGram-1.2.0.apk',
  closeDays: 3, tapDays: 30, from: '', until: '', round: 0,
};

const readPopups = (settings) => (Array.isArray(settings?.popups) ? settings.popups : [APP_POPUP]);

const isImage = (value) => value === '' || value === '/icon-192.png' || (value[0] === '/' && POPUP_IMAGE_PATTERN.test(value.slice(1)));

/** An address on this site, or a whole https address. */
function isLink(value) {
  if (value === '') return true;
  if (value.length > 500 || /[\s\\<>"]/.test(value)) return false;
  if (value[0] === '/') return value[1] !== '/';
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

const days = (value, otherwise) => {
  const n = Number(value);
  return value !== '' && value != null && Number.isInteger(n) && n >= 0 && n <= 365 ? n : otherwise;
};
const isDay = (value) => value === '' || (/^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)));

function readPopup(given) {
  const word = (key) => String(given?.[key] ?? '').trim();
  const p = { id: /^[a-z0-9-]{1,40}$/.test(word('id')) ? word('id') : crypto.randomUUID(), enabled: given?.enabled === true };
  for (const [key, most] of Object.entries(TEXTS)) p[key] = word(key).slice(0, most);
  if (!p.title) return { error: 'শিরোনাম লিখুন।' };
  const called = `"${p.title}"`;
  p.audience = AUDIENCES.includes(given.audience) ? given.audience : 'all';
  p.style = STYLES.includes(given.style) ? given.style : 'card';
  p.color = COLORS.includes(given.color) ? given.color : 'purple';
  p.image = word('image');
  if (!isImage(p.image)) return { error: `${called}: ছবিটা আবার আপলোড করুন।` };
  p.link = word('link');
  if (!isLink(p.link)) return { error: `${called}: লিংক https:// দিয়ে শুরু হতে হবে।` };
  if (p.link && !p.button) return { error: `${called}: বাটনের লেখা দিন।` };
  p.closeDays = days(given.closeDays, 3);
  p.tapDays = days(given.tapDays, 30);
  p.from = word('from');
  p.until = word('until');
  if (!isDay(p.from) || !isDay(p.until)) return { error: `${called}: তারিখ ঠিক নেই।` };
  if (p.from && p.until && p.from > p.until) return { error: `${called}: শেষের তারিখ শুরুর আগে।` };
  p.round = Number.isSafeInteger(given.round) && given.round >= 0 ? given.round : 0;
  return { popup: p };
}

/** Returns { value } to save, or { error } to show the admin. */
function validatePopups(list) {
  if (!Array.isArray(list)) return { error: 'পপআপ পাওয়া যায়নি।' };
  if (list.length > MOST) return { error: `সর্বোচ্চ ${MOST}টি পপআপ রাখা যায়।` };
  const value = [];
  for (const given of list) {
    const { popup, error } = readPopup(given);
    if (error) return { error };
    if (value.some((p) => p.id === popup.id)) popup.id = crypto.randomUUID();
    value.push(popup);
  }
  return { value };
}

/** What everybody's browser gets: only what is on today, by the calendar of Bangladesh. */
function popupsNow(settings, now = Date.now()) {
  const today = new Date(now + 6 * 3600_000).toISOString().slice(0, 10);
  return readPopups(settings)
    .filter((p) => p.enabled && (!p.from || p.from <= today) && (!p.until || p.until >= today))
    .map(({ enabled, from, until, ...shown }) => shown);
}

/** Returns { name, bytes } of an uploaded picture, or { error }. */
function readPopupImage(dataUrl) {
  const match = /^data:image\/(?:jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(typeof dataUrl === 'string' ? dataUrl : '');
  const bytes = Buffer.from(match ? match[1] : '', 'base64');
  // The first bytes say what it is, not the name it was given
  const kind = bytes.length < 40 ? ''
    : bytes.subarray(0, 3).toString('hex') === 'ffd8ff' ? 'jpg'
      : bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' ? 'png'
        : bytes.toString('latin1', 0, 4) === 'RIFF' && bytes.toString('latin1', 8, 12) === 'WEBP' ? 'webp' : '';
  if (!kind) return { error: 'ছবিটা পড়া যাচ্ছে না। JPG, PNG বা WebP দিন।' };
  return { bytes, name: `popup-${crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 16)}.${kind}` };
}

module.exports = { APP_POPUP, POPUP_IMAGE_PATTERN, readPopups, validatePopups, popupsNow, readPopupImage };
