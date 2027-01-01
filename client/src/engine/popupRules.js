/** Who sees a pop-up window, and when again. */
const DAY_MS = 24 * 60 * 60 * 1000;

/** The audiences this browser belongs to. An iPad calls itself a Mac, but has a touch screen. */
export function deviceOf(userAgent, touchPoints = 0) {
  if (/Android/i.test(userAgent)) return ['all', 'phone', 'android'];
  if (/iPhone|iPad|iPod/i.test(userAgent) || (/Macintosh/i.test(userAgent) && touchPoints > 1)) return ['all', 'phone', 'iphone'];
  return ['all', 'computer'];
}

/** Closed or followed a short while ago. The admin's days count, also when changed later. */
export function isQuiet(popup, seen, now = Date.now()) {
  if (!seen || seen.round !== popup.round) return false;
  if (seen.quietUntil) return now < seen.quietUntil;
  return now < seen.at + (seen.followed ? popup.tapDays : popup.closeDays) * DAY_MS;
}

export const remember = (seen, popup, followed, now = Date.now()) => ({ ...seen, [popup.id]: { at: now, followed, round: popup.round } });
