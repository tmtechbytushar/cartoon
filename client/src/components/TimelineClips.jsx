import React, { memo, useEffect, useState } from 'react';
import { renderSceneBackground, STAGE_WIDTH, STAGE_HEIGHT } from '../engine/sceneRenderer';

const thumbs = new Map();
const THUMB_W = 96;
const THUMB_H = 54;

function drawThumb(scene, timeOfDay) {
  const canvas = document.createElement('canvas');
  canvas.width = THUMB_W;
  canvas.height = THUMB_H;
  const ctx = canvas.getContext('2d');
  ctx.scale(THUMB_W / STAGE_WIDTH, THUMB_H / STAGE_HEIGHT);
  renderSceneBackground(ctx, scene, timeOfDay, 2.5);
  return canvas.toDataURL('image/jpeg', 0.75);
}

/** Small picture of a scene for the film strip; drawn once per scene, when the browser is idle. */
export function useSceneThumb(scene, timeOfDay) {
  const key = scene ? `${scene.id}|${timeOfDay}` : '';
  const [, refresh] = useState(0);
  useEffect(() => {
    if (!key || thumbs.has(key)) return undefined;
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 60));
    const cancel = window.cancelIdleCallback || clearTimeout;
    const id = idle(() => {
      if (!thumbs.has(key)) thumbs.set(key, drawThumb(scene, timeOfDay));
      refresh((n) => n + 1);
    });
    return () => cancel(id);
  }, [key, scene, timeOfDay]);
  return thumbs.get(key) || '';
}

const LOUDNESS = { closed: 0.1, mm: 0.3, slight: 0.45, ee: 0.65, oh: 0.8, ah: 1 };

/** Speech drawn as bars from the lip-sync track, so pauses and cuts are easy to see. */
export const VoiceWave = memo(function VoiceWave({ clip, duration, width }) {
  const env = clip?.lipSyncEnvelope;
  if (!Array.isArray(env) || env.length === 0 || width < 12) return null;
  const count = Math.min(240, Math.floor(width / 3));
  const rate = clip.mode === 'browser-tts' ? 1 : Number(clip.pitchRate) || 1;
  const fps = clip.fps || 30;
  const from = Number(clip.trimStart) || 0;
  let d = '';
  for (let i = 0; i < count; i++) {
    const t = (from + (i / count) * duration) * rate;
    if (t < 0 || t >= (clip.duration || duration)) continue;
    const loud = LOUDNESS[env[Math.min(env.length - 1, Math.floor(t * fps))]] ?? 0.55;
    const h = Math.max(1, loud * (0.7 + 0.3 * Math.abs(Math.sin(i * 12.9))) * 14);
    d += `M${i * 3 + 1} ${(7 - h / 2).toFixed(1)}v${h.toFixed(1)}`;
  }
  return (
    <svg className="voice-wave" viewBox={`0 0 ${count * 3} 14`} preserveAspectRatio="none" aria-hidden="true">
      <path d={d} />
    </svg>
  );
});
