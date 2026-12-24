'use strict';

/** Google AdSense: what the admin saved, and what a page or a user may see of it. */

const digits = (value, pattern) => (String(value || '').match(pattern) || [])[1] || '';

/** Takes the bare ID or the whole code AdSense shows, whichever was pasted. */
const parsePublisherId = (value) => digits(value, /(?:^|[^\d])(?:ca-)?pub-(\d{16})(?!\d)/);
const parseSlot = (value) =>
  digits(value, /data-ad-slot\s*=\s*["'](\d{8,12})["']/) || digits(String(value || '').trim(), /^(\d{8,12})$/);

function readAdsense(settings) {
  const s = (settings && settings.adsense) || {};
  return {
    enabled: Boolean(s.enabled),
    publisherId: s.publisherId || '',
    pageSlot: s.pageSlot || '',
    studioSlot: s.studioSlot || '',
    hideForVip: s.hideForVip !== false,
    contactEmail: s.contactEmail || '',
  };
}

/** For the admin form: the ID the way AdSense writes it, so it can be saved again as it is. */
function adsenseForAdmin(settings) {
  const a = readAdsense(settings);
  return { ...a, publisherId: a.publisherId && `ca-pub-${a.publisherId}` };
}

/** Returns { value } to save, or { error } to show the admin. */
function validateAdsense(body) {
  const given = (key) => String((body && body[key]) || '').trim();
  const publisherId = parsePublisherId(given('publisherId'));
  if (given('publisherId') && !publisherId) {
    return { error: 'Publisher ID ঠিক নেই। এটা দেখতে এমন: ca-pub-1234567890123456' };
  }
  const value = { publisherId };
  for (const [key, name] of [['pageSlot', 'খোলা পাতার'], ['studioSlot', 'স্টুডিওর']]) {
    value[key] = parseSlot(given(key));
    if (given(key) && !value[key]) return { error: `${name} Ad unit ID ঠিক নেই। এটা শুধু সংখ্যা, যেমন 1234567890` };
  }
  value.enabled = Boolean(body && body.enabled);
  if (value.enabled && !publisherId) return { error: 'বিজ্ঞাপন চালু করতে আগে Publisher ID দিন।' };
  value.hideForVip = !body || body.hideForVip !== false;
  value.contactEmail = given('contactEmail').slice(0, 120);
  if (value.contactEmail && !/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(value.contactEmail)) {
    return { error: 'যোগাযোগের ইমেইল ঠিক নেই।' };
  }
  return { value };
}

/** The studio's ad for this user, or null when they should not see one. */
function studioAd(settings, user) {
  const a = readAdsense(settings);
  if (!a.enabled || !a.publisherId || !a.studioSlot) return null;
  if (a.hideForVip && user && user.plan === 'vip') return null;
  return { client: `ca-pub-${a.publisherId}`, slot: a.studioSlot };
}

const adsTxt = (settings) => {
  const { publisherId } = readAdsense(settings);
  return publisherId ? `google.com, pub-${publisherId}, DIRECT, f08c47fec0942fa0\n` : '';
};

module.exports = { readAdsense, adsenseForAdmin, validateAdsense, studioAd, adsTxt };
