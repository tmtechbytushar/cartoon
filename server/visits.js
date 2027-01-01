// Who uses the site in a browser and who uses the Android app
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/** 'app', 'web', or null for anything else that calls the API. The app names itself in every call. */
function sourceOf(userAgent) {
  const ua = String(userAgent || '');
  if (/^ToonGram\b/.test(ua)) return 'app';
  return /^Mozilla\//.test(ua) ? 'web' : null;
}

/** When a user was last seen in each. Before this was kept there was only the site, and the app's own push tokens. */
function seenOf(user) {
  if (user.seen) return { app: user.seen.app || '', web: user.seen.web || '' };
  const before = user.lastLoginAt || user.createdAt || '';
  return user.appTokens?.length ? { app: before, web: '' } : { app: '', web: before };
}

/** Notes a visit, at most once an hour for each. True when there is something to save. */
function markSeen(user, userAgent, now = Date.now()) {
  const source = sourceOf(userAgent);
  if (!source) return false;
  const last = Date.parse(user.seen?.[source] || '');
  if (now - last < HOUR) return false;
  user.seen = { ...seenOf(user), [source]: new Date(now).toISOString() };
  return true;
}

function countVisits(users, now = Date.now()) {
  const out = { app: 0, web: 0, both: 0, appToday: 0, webToday: 0, today: 0 };
  for (const u of users) {
    const seen = seenOf(u);
    const today = (at) => Boolean(at) && now - Date.parse(at) < DAY;
    if (seen.app) out.app += 1;
    if (seen.web) out.web += 1;
    if (seen.app && seen.web) out.both += 1;
    if (today(seen.app)) out.appToday += 1;
    if (today(seen.web)) out.webToday += 1;
    if (today(seen.app) || today(seen.web)) out.today += 1;
  }
  return out;
}

module.exports = { sourceOf, seenOf, markSeen, countVisits };
