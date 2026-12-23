import { useSyncExternalStore } from 'react';

// Playhead time lives outside React state so playback only re-renders the few
// small components that show it, not the whole studio.
let time = 0;
const listeners = new Set();

export const playhead = {
  get: () => time,
  set(next) {
    if (next === time) return;
    time = next;
    listeners.forEach((fn) => fn());
  },
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};

export function usePlayheadTime() {
  return useSyncExternalStore(playhead.subscribe, playhead.get);
}
