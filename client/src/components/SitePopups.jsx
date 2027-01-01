import React, { useCallback, useEffect, useState } from 'react';
import { fetchPopups } from '../api';
import { deviceOf, isQuiet, remember } from '../engine/popupRules';
import PopupView from './PopupView';

const SEEN = 'toongram_popups_seen';
// The visitor sees the site first
const WAIT_MS = 5800;
const readSeen = () => {
  try {
    const seen = JSON.parse(localStorage.getItem(SEEN)) || {};
    // Who closed the app popup before the admin could change it is not asked again early
    const old = Number(localStorage.getItem('toongram_app_popup_quiet_until'));
    return old > Date.now() && !seen.app ? { ...seen, app: { quietUntil: old, round: 0 } } : seen;
  } catch {
    return {};
  }
};

/** The windows the admin has switched on for this kind of device, one after the other. */
export default function SitePopups() {
  const [queue, setQueue] = useState([]);

  useEffect(() => {
    let gone = false;
    const timer = setTimeout(() => fetchPopups()
      .then((all) => {
        const device = deviceOf(navigator.userAgent, navigator.maxTouchPoints);
        const seen = readSeen();
        if (!gone) setQueue(all.filter((p) => device.includes(p.audience) && !isQuiet(p, seen[p.id])));
      })
      // The studio works without them
      .catch(() => {}), WAIT_MS);
    return () => { gone = true; clearTimeout(timer); };
  }, []);

  const now = queue[0];
  const note = useCallback((followed) => {
    try {
      localStorage.setItem(SEEN, JSON.stringify(remember(readSeen(), now, followed)));
    } catch {}
  }, [now]);
  const close = useCallback(() => { note(false); setQueue((q) => q.slice(1)); }, [note]);
  // Somebody who followed a link is not stopped by the next window
  const follow = useCallback(() => { note(true); setQueue([]); }, [note]);

  return now ? <PopupView key={now.id} popup={now} onClose={close} onFollow={follow} /> : null;
}
