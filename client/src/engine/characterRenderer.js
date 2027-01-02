// Professional Lifelike 2.5D Illustrated Vector Character Rig, Custom Sprite Importer & Auto Lip-Sync Engine

import { ITEMS, drawItem } from './items.js';
import { drawRickshaw } from './rickshaw.js';
import {
  dark,
  drawArm,
  drawBackHair,
  drawBeard,
  drawCachedPart,
  drawDrape,
  drawEyes,
  drawFace,
  drawFrontHair,
  drawLapDrape,
  drawLeg,
  drawMoreBeard,
  drawMouth,
  drawNeck,
  drawTorso,
  MOUTHS,
} from './characterArt.js';
import { computePose, glide, smooth, solveKnee } from './characterPose.js';
import { drawCape, OUTFITS, SWAYING } from './wardrobe.js';

const CUSTOM_IMAGE_CACHE = new Map();
const IMAGE_LOAD_SUBSCRIBERS = new Set();

export function subscribeCharacterImageLoad(cb) {
  IMAGE_LOAD_SUBSCRIBERS.add(cb);
  return () => IMAGE_LOAD_SUBSCRIBERS.delete(cb);
}

function getCachedCharacterImage(url) {
  if (!url || typeof url !== 'string') return null;
  const cached = CUSTOM_IMAGE_CACHE.get(url);
  if (cached) return cached;

  const entry = { img: null, loaded: false, failed: false };
  if (typeof Image !== 'undefined') {
    const img = new Image();
    if (!url.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      entry.loaded = true;
      IMAGE_LOAD_SUBSCRIBERS.forEach((fn) => {
        try {
          fn(url);
        } catch {}
      });
    };
    img.onerror = () => {
      entry.failed = true;
    };
    img.src = url;
    entry.img = img;
  }
  CUSTOM_IMAGE_CACHE.set(url, entry);
  return entry;
}

export const MOVABLE_ACTIONS = new Set(['walk', 'run', 'jump', 'sneak', 'drive', 'ride']);

export function computeVisemeForBlock(block, localTime, globalTime, syncOpts = {}) {
  if (!block) return 'closed';
  if (block.action === 'sleep') return 'closed';
  if (block.action === 'laugh' && !block.voiceClip) {
    return Math.floor(globalTime * 10) % 2 === 0 ? 'ah' : 'ee';
  }
  if (block.action === 'shocked' && !block.voiceClip) {
    return 'oh';
  }

  // 1. Live Real-Time Browser TTS Phoneme Cursor (Zero drift, closes immediately when voice ends!)
  if (syncOpts.liveTtsViseme !== undefined && syncOpts.liveTtsViseme !== null) {
    return syncOpts.liveTtsViseme;
  }

  const clip = block.voiceClip;
  if (clip && Array.isArray(clip.lipSyncEnvelope) && clip.lipSyncEnvelope.length > 0) {
    // If real <audio> element state is provided, lock strictly to actual speaker playback time!
    if (syncOpts.hasAudioElement) {
      if (!syncOpts.audioPlaying) return 'closed';
      const exactT = Math.max(0, Number(syncOpts.exactAudioTime) || 0);
      const fps = clip.fps || 30;
      const idx = Math.min(
        clip.lipSyncEnvelope.length - 1,
        Math.max(0, Math.floor(exactT * fps))
      );
      return clip.lipSyncEnvelope[idx] || 'closed';
    }

    const fps = clip.fps || 30;
    const rate = clip.mode === 'browser-tts' ? 1.0 : clip.pitchRate || 1.0;
    // trimStart: the part of the voice that was cut off in the timeline
    const clipTime = (localTime + (Number(clip.trimStart) || 0)) * rate;
    const clipDur = clip.duration || block.duration;
    if (clipTime >= 0 && clipTime < clipDur - 0.04) {
      const idx = Math.min(
        clip.lipSyncEnvelope.length - 1,
        Math.max(0, Math.floor(clipTime * fps))
      );
      return clip.lipSyncEnvelope[idx] || 'closed';
    }
    return 'closed';
  }

  // 2. Unvoiced Dialogue Text -> Syllable-aware dynamic mouth cadence!
  const text = (block.dialogue || '').trim();
  if (text.length > 0) {
    const words = text.split(/\s+/);
    const blkDur = Math.max(0.5, Number(block.duration) || 3);
    // Natural speech occupies ~85% of block or ~12 chars/sec so lips rest at end of sentence
    const estSpeakDur = Math.min(blkDur * 0.92, Math.max(1.1, text.length / 12.5));
    if (localTime > estSpeakDur) return 'closed';
    const charPos = Math.min(text.length - 1, Math.floor((localTime / estSpeakDur) * text.length));
    const ch = text[charPos].toLowerCase();
    if (/\s|[,.?!।;:\-]/.test(ch)) return 'closed';
    // Brief syllable pulse every ~0.13s so consecutive vowels articulate naturally
    if (Math.floor(localTime * 15) % 4 === 0) return 'slight';
    if (/[aআাঅ]/.test(ch)) return 'ah';
    if (/[oouউঊুূওোঔৌw]/.test(ch)) return 'oh';
    if (/[eiyইঈিীএেঐৈ]/.test(ch)) return 'ee';
    if (/[mbpমবপফভ]/.test(ch)) return 'mm';
    return words.length > 0 ? 'slight' : 'closed';
  }

  if (block.action === 'talk' || block.action === 'sit-talk' || block.action === 'phone') {
    const cycle = ['closed', 'mm', 'ah', 'slight', 'ee', 'closed', 'oh', 'ah', 'slight'];
    const step = Math.floor(globalTime * 9.5) % cycle.length;
    return cycle[step];
  }

  return 'closed';
}

const SEATED_ACTIONS = new Set(['sit', 'sit-talk', 'ride']);
// These play from their own start; the others follow the shared clock
const OWN_CLOCK = new Set(['walk', 'run', 'jump', 'sneak', 'dance', 'happy', 'pickup']);

const moves = (b) =>
  Boolean(b) &&
  MOVABLE_ACTIONS.has(b.action) &&
  (Math.abs((b.toX ?? b.fromX ?? 0) - (b.fromX ?? 0)) > 2 || Math.abs((b.toY ?? b.fromY ?? 0) - (b.fromY ?? 0)) > 2);

/** Which way a block looks: true is left. */
function facing(b, actor) {
  if (!b) return Boolean(actor.flipX);
  const dx = (b.toX ?? b.fromX ?? 0) - (b.fromX ?? 0);
  if (moves(b) && Math.abs(dx) > 5) return dx < 0;
  if (b.face === 'left' || b.face === 'right') return b.face === 'left';
  return Boolean(actor.flipX);
}

/** Distance covered, 0 to 1. Speeds up from standing and slows down to a stop. */
function travelled(u, duration, easeIn, easeOut) {
  const r = Math.min(0.34, duration / 3) / duration;
  const a = easeIn ? r : 0;
  const b = easeOut ? r : 0;
  const v = 1 / (1 - a / 2 - b / 2);
  if (a && u < a) return (v * u * u) / (2 * a);
  if (b && u > 1 - b) return 1 - (v * (1 - u) * (1 - u)) / (2 * b);
  return v * (u - a / 2);
}

/** Travel speed of a block in stage pixels per second; the step cycle follows it. */
function blockSpeed(b) {
  if (!MOVABLE_ACTIONS.has(b.action)) return 0;
  const dx = (b.toX ?? b.fromX ?? 0) - (b.fromX ?? 0);
  const dy = (b.toY ?? b.fromY ?? 0) - (b.fromY ?? 0);
  return Math.hypot(dx, dy) / Math.max(0.1, b.duration);
}

/** How much the hands join in: they rise as a line starts and sink as it ends. */
function talkAmount(block, localTime, viseme) {
  if (!block?.dialogue) return viseme !== 'closed' ? 1 : 0;
  return smooth(localTime / 0.35) * smooth((block.duration - localTime) / 0.4);
}

export function evaluateActorAtTime(actor, currentTime) {
  const state = evaluateBlocks(actor, currentTime);
  // What the actor did just before, so the body can ease from one action into the next
  let from = null;
  const start = state.activeBlock ? state.activeBlock.startTime : currentTime;
  for (const b of Array.isArray(actor.blocks) ? actor.blocks : []) {
    if (b === state.activeBlock) continue;
    const end = b.startTime + b.duration;
    if (end <= start + 0.02 && (!from || end > from.startTime + from.duration)) from = b;
  }
  if (from) {
    const end = from.startTime + from.duration;
    const gap = state.activeBlock && start - end > 0.05;
    const rest = SEATED_ACTIONS.has(from.action) ? 'sit' : 'idle';
    state.prev = gap || from.action === 'hide' ? { action: rest } : { action: from.action, speed: blockSpeed(from), duration: from.duration, expression: from.expression, hold: from.hold };
    state.since = currentTime - (state.activeBlock ? start : end);
    if (from.action !== 'hide' && !gap) state.wasFlip = facing(from, actor);
  }
  if (state.activeBlock) state.speed = blockSpeed(state.activeBlock);
  // A narrator is only heard
  if (actor.offstage) state.action = 'hide';
  return state;
}

function evaluateBlocks(actor, currentTime) {
  const blocks = Array.isArray(actor.blocks) ? actor.blocks : [];
  const activeBlock = blocks.find(
    (b) => currentTime >= b.startTime && currentTime < b.startTime + b.duration
  );

  if (!activeBlock && blocks.length > 0) {
    const sorted = [...blocks].sort((a, b) => a.startTime - b.startTime);
    const pastBlocks = sorted.filter((b) => b.startTime + b.duration <= currentTime);
    if (pastBlocks.length > 0) {
      const last = pastBlocks[pastBlocks.length - 1];
      if (last.action === 'hide') {
        return {
          x: last.toX ?? actor.x,
          y: last.toY ?? actor.y,
          action: 'hide',
          expression: 'neutral',
          activeBlock: null,
          localTime: 0,
          autoFlip: actor.flipX,
        };
      }
      const holdSit = SEATED_ACTIONS.has(last.action);
      return {
        x: last.toX ?? actor.x,
        y: last.toY ?? actor.y,
        action: holdSit ? 'sit' : 'idle',
        expression: 'neutral',
        activeBlock: null,
        localTime: 0,
        autoFlip: actor.flipX,
      };
    }
    const first = sorted[0];
    const holdSit = SEATED_ACTIONS.has(first.action);
    return {
      x: first.fromX ?? actor.x,
      y: first.fromY ?? actor.y,
      action: holdSit ? 'sit' : 'idle',
      expression: 'neutral',
      activeBlock: null,
      localTime: 0,
      autoFlip: actor.flipX,
    };
  }

  if (!activeBlock) {
    return {
      x: actor.x,
      y: actor.y,
      action: 'idle',
      expression: 'neutral',
      activeBlock: null,
      localTime: 0,
      autoFlip: actor.flipX,
    };
  }

  const localTime = Math.max(0, currentTime - activeBlock.startTime);
  const progress = Math.min(1, Math.max(0, localTime / Math.max(0.1, activeBlock.duration)));

  const fromX = activeBlock.fromX ?? actor.x;
  const fromY = activeBlock.fromY ?? actor.y;
  const toX = activeBlock.toX ?? fromX;
  const toY = activeBlock.toY ?? fromY;

  const isMoving =
    MOVABLE_ACTIONS.has(activeBlock.action) &&
    (Math.abs(toX - fromX) > 2 || Math.abs(toY - fromY) > 2);

  let way = progress;
  if (isMoving && activeBlock.action !== 'jump') {
    const end = activeBlock.startTime + activeBlock.duration;
    const before = blocks.find((b) => b !== activeBlock && Math.abs(b.startTime + b.duration - activeBlock.startTime) < 0.05);
    const after = blocks.find((b) => b !== activeBlock && Math.abs(b.startTime - end) < 0.05);
    way = travelled(progress, Math.max(0.1, activeBlock.duration), !moves(before), !moves(after));
  }
  const x = isMoving ? fromX + (toX - fromX) * way : fromX;
  const y = isMoving ? fromY + (toY - fromY) * way : fromY;

  const autoFlip = facing(activeBlock, actor);

  let expression = activeBlock.expression || 'auto';
  if (expression === 'auto') {
    const act = activeBlock.action;
    if (act === 'happy' || act === 'wave' || act === 'dance' || act === 'laugh' || act === 'clap') {
      expression = 'happy';
    } else if (act === 'angry') {
      expression = 'angry';
    } else if (act === 'sad' || act === 'cry') {
      expression = 'sad';
    } else if (act === 'shocked' || act === 'scared') {
      expression = 'surprised';
    } else {
      expression = 'neutral';
    }
  }

  return {
    x,
    y,
    action: activeBlock.action || 'idle',
    expression,
    activeBlock,
    localTime,
    // Steps follow the distance covered, so the feet stay planted while speeding up
    stepTime: isMoving ? way * activeBlock.duration : localTime,
    autoFlip,
  };
}

function drawOverlayMouthAt(ctx, mx, my, mScale, viseme, expression, isFemale) {
  ctx.save();
  ctx.translate(mx, my);
  ctx.scale(mScale, mScale);
  ctx.translate(-6.1, -12.4);
  drawMouth(ctx, mouthTarget(viseme, expression), isFemale, '#d99b66');
  ctx.restore();
}

function renderCustomSpriteCharacter(ctx, actor, meta, evalState, globalTime, options = {}) {
  const { isSelected = false, liveViseme = null, syncOpts = {} } = options;
  const { x, y, action, expression, activeBlock, localTime, autoFlip } = evalState;

  const scale = actor.scale || meta?.defaultScale || 1.0;
  const isFemale = meta?.gender === 'female';
  const viseme = liveViseme || computeVisemeForBlock(activeBlock, localTime, globalTime, syncOpts);
  const isOpenMouth =
    viseme === 'ah' || viseme === 'oh' || viseme === 'ee' || viseme === 'slight';

  // Choose talkImageUrl when mouth is open (if user uploaded 2-frame sprite)
  const activeUrl =
    isOpenMouth && meta?.talkImageUrl ? meta.talkImageUrl : meta?.imageUrl;
  const imgEntry = getCachedCharacterImage(activeUrl);

  // Expressive 2.5D Puppet Squash, Stretch, Stride Bounce & Sway for all 22 actions
  let bobY = Math.sin(globalTime * 2.8) * 1.4;
  let swayX = 0;
  let tilt = Math.sin(globalTime * 1.9) * 0.018;
  let squashX = 1 + Math.sin(globalTime * 2.8 + Math.PI) * 0.008;
  let stretchY = 1 + Math.sin(globalTime * 2.8) * 0.012;
  let sitOffsetY = 0;

  if (action === 'walk') {
    const w = globalTime * 8.2;
    bobY = -Math.abs(Math.sin(w)) * 6.5;
    tilt = 0.04 + Math.sin(w) * 0.045;
    squashX = 1 - Math.abs(Math.sin(w)) * 0.025;
    stretchY = 1 + Math.abs(Math.sin(w)) * 0.03;
  } else if (action === 'run') {
    const r = globalTime * 13.8;
    bobY = -Math.abs(Math.sin(r)) * 11.5;
    tilt = 0.13 + Math.sin(r) * 0.06;
    squashX = 1 - Math.abs(Math.sin(r)) * 0.035;
    stretchY = 1 + Math.abs(Math.sin(r)) * 0.045;
  } else if (action === 'jump') {
    const j = Math.abs(Math.sin(globalTime * 5.2));
    bobY = -j * 36;
    stretchY = 1 + j * 0.07;
    squashX = 1 - j * 0.04;
  } else if (action === 'dance') {
    const d = globalTime * 8.5;
    bobY = -Math.abs(Math.sin(d)) * 11;
    swayX = Math.cos(d * 0.5) * 9;
    tilt = Math.sin(d * 0.5) * 0.14;
  } else if (action === 'laugh') {
    bobY = -Math.abs(Math.sin(globalTime * 16)) * 6;
    tilt = -0.06 + Math.sin(globalTime * 16) * 0.03;
  } else if (action === 'cry') {
    bobY = Math.abs(Math.sin(globalTime * 10)) * 2.5;
    tilt = 0.09;
    stretchY = 0.96;
  } else if (action === 'sneak') {
    const sn = globalTime * 5.5;
    sitOffsetY = 8;
    bobY = -Math.abs(Math.sin(sn)) * 4;
    tilt = 0.14;
  } else if (action === 'shocked') {
    bobY = -6;
    tilt = -0.1;
    stretchY = 1.05;
  } else if (action === 'sleep') {
    tilt = 0.08 + Math.sin(globalTime * 1.4) * 0.03;
    stretchY = 1 + Math.sin(globalTime * 1.4) * 0.02;
  } else if (action === 'talk' || action === 'phone') {
    const g = globalTime * 5.2;
    tilt = Math.sin(g) * 0.035;
    const talkPulse = isOpenMouth ? 0.022 : 0;
    stretchY = 1 + talkPulse;
    squashX = 1 - talkPulse * 0.5;
  } else if (action === 'wave' || action === 'teach' || action === 'clap' || action === 'salute') {
    tilt = Math.sin(globalTime * 6.0) * 0.065;
    bobY = -Math.abs(Math.sin(globalTime * 6.0)) * 3.5;
  } else if (action === 'happy') {
    const j = Math.abs(Math.sin(globalTime * 8.0));
    bobY = -j * 15;
    stretchY = 1 + j * 0.05;
    squashX = 1 - j * 0.03;
  } else if (action === 'angry') {
    swayX = Math.sin(globalTime * 24) * 2.2;
    tilt = 0.06;
  } else if (action === 'sad') {
    tilt = 0.08;
    stretchY = 0.96;
    squashX = 1.02;
  } else if (action === 'sit' || action === 'sit-talk') {
    sitOffsetY = 20;
    bobY = action === 'sit-talk' ? Math.sin(globalTime * 5.2) * 0.9 : 0;
  }

  const targetH = Number(meta?.spriteHeight) || 148;
  let drawW = targetH * 0.65;
  let drawH = targetH;
  if (imgEntry?.loaded && imgEntry.img?.naturalWidth && imgEntry.img?.naturalHeight) {
    const aspect = imgEntry.img.naturalWidth / imgEntry.img.naturalHeight;
    drawH = targetH;
    drawW = Math.min(targetH * 1.45, Math.max(targetH * 0.32, targetH * aspect));
  }

  ctx.save();
  ctx.translate(x + swayX, y);

  // Contact Ground Shadow
  const shadowGrad = ctx.createRadialGradient(0, 4, 4, 0, 4, 34 * scale);
  shadowGrad.addColorStop(0, 'rgba(15, 23, 42, 0.35)');
  shadowGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.ellipse(0, 4, 34 * scale, 8.5 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale((autoFlip ? -scale : scale) * squashX, scale * stretchY);
  ctx.translate(0, sitOffsetY + bobY);
  ctx.rotate(tilt);

  if (imgEntry?.loaded && imgEntry.img) {
    ctx.drawImage(imgEntry.img, -drawW / 2, -drawH + 4, drawW, drawH);
  } else {
    // Loading placeholder silhouette
    ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-28, -targetH + 8, 56, targetH - 8, 14);
    ctx.fill();
    ctx.stroke();
  }

  // Optional 25-FPS Animated Cartoon Mouth Overlay on Imported Sprite
  const mouthCfg = actor.mouthOverlay || meta?.mouthOverlay;
  if (mouthCfg?.enabled !== false && !meta?.talkImageUrl) {
    const mx = Number(mouthCfg?.x) || 0;
    const my = -drawH * 0.75 + (Number.isFinite(Number(mouthCfg?.y)) ? Number(mouthCfg.y) : 0);
    const ms = Number(mouthCfg?.scale) || 1.0;
    drawOverlayMouthAt(ctx, mx, my, ms, viseme, expression, isFemale);
  }

  ctx.restore();

  if (isSelected) {
    ctx.save();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    const boxW = Math.max(76, drawW + 14) * scale;
    const boxH = (drawH + 10) * scale;
    ctx.strokeRect(x - boxW / 2, y - boxH + 8, boxW, boxH);

    ctx.setLineDash([]);
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.roundRect(x - 48, y - boxH - 18, 96, 20, 6);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(actor.name || meta?.name || 'Custom', x, y - boxH - 4);
    ctx.restore();
  }
}

/* ------------------------------ Character rig ------------------------------ */

const isKid = (meta) => meta.age === 'kid' || ['rafi', 'tania', 'mimi'].includes(meta.id);
const isElder = (meta) => meta.age === 'elder' || ['karim-chacha', 'dadi', 'abdul-dada'].includes(meta.id);
// How broad the body is
const BUILD = { slim: 0.92, strong: 1.1, fat: 1.34 };
const TUNIC = { kameez: 27, 'panjabi-pajama': 28, 'doctor-coat': 27, 'uniform-girl': 24, 'lungi-fatua': 9, casual: 6, formal: 7 };
const LONG_WRAP = new Set(['saree', 'lungi-fatua', 'lungi-vest']);

const WARDROBE = {
  formal: { sleeve: 'full', shoe: 'formal', cuff: '#f8fafc', watch: true },
  'doctor-coat': { sleeve: 'full', shoe: 'formal' },
  police: { sleeve: 'full', shoe: 'boots' },
  'panjabi-pajama': { sleeve: 'full', shoe: 'sandals', pants: 'salwar' },
  casual: { sleeve: 'short', shoe: 'sneakers', watch: true },
  'uniform-boy': { sleeve: 'short', shoe: 'school' },
  'uniform-girl': { sleeve: 'short', shoe: 'school', pants: 'salwar' },
  'lungi-vest': { sleeve: 'none', shoe: 'sandals' },
  'lungi-fatua': { sleeve: 'long', shoe: 'sandals' },
  saree: { sleeve: 'short', shoe: 'sandals' },
  kameez: { sleeve: 'long', shoe: 'sandals', pants: 'salwar' },
  ghost: { sleeve: 'full', shoe: 'none' },
};

// Mouth shape per actor, eased between sounds so the lips glide instead of jumping
const mouthStates = new Map();
function easeMouth(id, target) {
  const now = performance.now();
  let s = mouthStates.get(id);
  if (!s || now - s.at > 250) {
    s = { ...target, at: now };
    mouthStates.set(id, s);
    if (mouthStates.size > 60) mouthStates.delete(mouthStates.keys().next().value);
    return s;
  }
  const k = 1 - Math.exp(-(now - s.at) / 42);
  ['o', 'w', 's'].forEach((n) => (s[n] += (target[n] - s[n]) * k));
  s.at = now;
  return s;
}

function mouthTarget(viseme, expression, action) {
  const smile =
    expression === 'happy' || expression === 'laugh' || expression === 'excited'
      ? 1
      : expression === 'sad' || expression === 'scared'
      ? -0.85
      : expression === 'angry'
      ? -0.7
      : 0.18;
  const base = MOUTHS[viseme] || MOUTHS.closed;
  const t = { o: base.o, w: base.w, s: base.o > 0.1 ? smile * 0.6 : smile };
  if (viseme === 'closed' && expression === 'surprised') Object.assign(t, { o: 0.5, w: 0.62, s: 0 });
  if (action === 'laugh') Object.assign(t, { o: viseme === 'ah' ? 0.8 : 0.55, w: 1.2, s: 1.2 });
  return t;
}

/** 0 open .. 1 shut, with an occasional double blink. */
function blinkAt(t, seed) {
  const u = (t + seed * 1.7) % 3.9;
  const once = (d) => (d > 0 && d < 0.2 ? Math.sin((d / 0.2) * Math.PI) : 0);
  const second = Math.floor((t + seed * 1.7) / 3.9) % 3 === 0 ? once(u - 0.3) : 0;
  return Math.max(once(u), second);
}

function drawPhone(ctx, arm) {
  ctx.save();
  ctx.translate(arm.wx, arm.wy);
  ctx.rotate(arm.dir);
  ctx.translate(1.6, 7);
  ctx.fillStyle = '#17141f';
  ctx.beginPath();
  ctx.roundRect(-3.4, -8.6, 7.4, 17, 1.7);
  ctx.fill();
  ctx.fillStyle = '#5b6b86';
  ctx.beginPath();
  ctx.roundRect(-2.4, 4.2, 2.6, 3, 0.8);
  ctx.fill();
  ctx.restore();
}

function drawTeacup(ctx, arm, lean, t, sip) {
  ctx.save();
  ctx.translate(arm.wx - Math.sin(arm.dir) * 6.2, arm.wy + Math.cos(arm.dir) * 6.2);
  ctx.rotate(-lean - sip * 0.42);
  ctx.strokeStyle = '#8d5a2c';
  ctx.lineWidth = 0.9;
  // Clear glass of milk tea, as served at a tea stall
  const glass = new Path2D('M-4.8 -6.4 L4.8 -6.4 L3.7 6 Q0 7.2 -3.7 6 Z');
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fill(glass);
  ctx.fillStyle = '#b8743a';
  ctx.fill(new Path2D('M-4.5 -3.6 L4.5 -3.6 L3.6 5.6 Q0 6.7 -3.6 5.6 Z'));
  ctx.fillStyle = '#e2b27c';
  ctx.beginPath();
  ctx.ellipse(0, -3.6, 4.5, 1.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke(glass);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-3, -4.8);
  ctx.lineTo(-2.4, 3.6);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  [-1.6, 1.8].forEach((x, i) => {
    const s = Math.sin(t * 3 + i * 2) * 1.8;
    ctx.moveTo(x, -8.4);
    ctx.bezierCurveTo(x + s, -12, x - s, -15, x + s * 0.6, -19);
  });
  ctx.stroke();
  ctx.restore();
}

function drawGroundShadow(ctx, scale, dir, pose, isGhost) {
  const air = Math.max(0, pose.air || 0);
  const lie = pose.roll;
  const cx = pose.seated * 12 * scale * dir;
  const r = (36 + pose.seated * 6 + lie * 46) * scale * (1 - Math.min(0.4, air / 90));
  ctx.save();
  ctx.translate(cx, 4.5);
  ctx.scale(1, 0.23 * (1 - lie * 0.35));
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, r);
  const a = isGhost ? 0.16 : 0.4 * (1 - Math.min(0.55, air / 60));
  g.addColorStop(0, `rgba(24,14,40,${a})`);
  g.addColorStop(0.5, `rgba(24,14,40,${a * 0.55})`);
  g.addColorStop(1, 'rgba(24,14,40,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (isGhost || lie > 0.3) return;
  // Contact shadow under each planted shoe
  ctx.fillStyle = 'rgba(24,14,40,0.3)';
  ctx.beginPath();
  [pose.nearFoot, pose.farFoot].forEach((f) => {
    const lift = Math.max(0, -1 - f.y - 2.6);
    if (lift > 5) return;
    const x = (f.x + 5) * scale * dir;
    const y = (f === pose.farFoot ? 4.6 : 6.6) * scale;
    const w = (12.4 - lift) * scale;
    ctx.moveTo(x + w, y);
    ctx.ellipse(x, y, w, 2.3 * scale, 0, 0, Math.PI * 2);
  });
  ctx.fill();
}

export function renderCharacter(ctx, actor, charMeta, evalState, globalTime, options = {}) {
  if (evalState?.action === 'hide') return;
  const effectiveMeta = charMeta || actor?.customCharMeta || {};
  if (effectiveMeta.isCustom && effectiveMeta.importType !== 'head-rig') {
    return renderCustomSpriteCharacter(ctx, actor, effectiveMeta, evalState, globalTime, options);
  }
  charMeta = effectiveMeta;

  const { isSelected = false, liveViseme = null, syncOpts = {} } = options;
  const { x, y, action, expression, activeBlock, localTime, autoFlip } = evalState;
  const hold = activeBlock ? activeBlock.hold : null;
  const colors = { ...(charMeta.defaultColors || {}), ...(actor.colors || {}) };
  const skin = colors.skin || '#e0a370';
  const scale = actor.scale || charMeta.defaultScale || 1.0;
  const outfit = charMeta.outfitStyle || 'casual';
  const isFemale = charMeta.gender === 'female';
  const isGhost = outfit === 'ghost';
  const wear = WARDROBE[outfit] || OUTFITS[outfit]?.wear || WARDROBE.casual;
  const wide = BUILD[charMeta.build] || 1;
  const jewels = outfit === 'saree' || outfit === 'kameez' || Boolean(OUTFITS[outfit]?.jewels);
  const seed = ((actor?.x || 0) * 0.017) % 6.28;
  const viseme = liveViseme || computeVisemeForBlock(activeBlock, localTime, globalTime, syncOpts);

  // Rickshaw: wheels and pedals turn with the distance covered
  const rolled = action === 'drive' ? ((evalState.speed || 0) * (evalState.stepTime || 0)) / scale : 0;
  const pose = computePose(
    action,
    {
      crank: rolled / 34,
      g: globalTime,
      lt: OWN_CLOCK.has(action) ? evalState.stepTime ?? localTime ?? 0 : globalTime,
      duration: activeBlock?.duration || 0,
      expression,
      prevExpression: evalState.prev?.expression === 'auto' ? 'neutral' : evalState.prev?.expression,
      hold,
      holdWay: ITEMS[hold]?.way,
      holdDrop: ITEMS[hold]?.h,
      listening: options.listening,
      speed: (evalState.speed || 0) / scale,
      prevSpeed: (evalState.prev?.speed || 0) / scale,
      prevDuration: evalState.prev?.duration || 0,
      isFemale,
      seed,
      talk: talkAmount(activeBlock, localTime, viseme),
    },
    evalState.prev?.action,
    evalState.since ?? Infinity
  );
  if (isGhost) {
    pose.hipY += Math.sin(globalTime * 2.2 + seed) * 5 - 8;
    pose.hipX += Math.cos(globalTime * 1.3 + seed) * 3;
    pose.drag += Math.sin(globalTime * 2.6) * 2;
  }
  const seated = pose.seated > 0.5;
  let dir = autoFlip ? -1 : 1;
  // Turning around takes a moment: the body narrows, then opens the other way
  let turn = 1;
  if (evalState.wasFlip !== undefined && evalState.wasFlip !== autoFlip && evalState.since < 0.32) {
    const u = glide(evalState.since / 0.32);
    if (u < 0.5) dir = -dir;
    turn = Math.max(0.32, Math.abs(Math.cos(u * Math.PI)));
  }
  const carried = pose.item
    ? (c, a) => {
        c.save();
        c.translate(a.wx - Math.sin(a.dir) * 5.4, a.wy + Math.cos(a.dir) * 5.4);
        c.rotate(-pose.lean + (ITEMS[hold].way === 'side' ? Math.sin(globalTime * 2.2 + seed) * 0.03 - pose.drag * 0.02 : 0));
        c.scale(dir, 1); // lettering stays readable
        drawItem(c, hold, globalTime);
        c.restore();
      }
    : null;

  ctx.save();
  ctx.translate(x, y);
  if (action === 'ride') ctx.translate(0, -30 * scale - (evalState.speed ? Math.abs(Math.sin(globalTime * 9)) * 0.8 : 0));
  else if (action !== 'drive') drawGroundShadow(ctx, scale, dir, pose, isGhost);
  ctx.scale(scale * dir * turn, scale);
  if (action === 'drive') drawRickshaw(ctx, rolled / 26, rolled / 34);
  if (pose.roll > 0) {
    // Lying down: the body turns onto its back around the feet
    ctx.translate(74 * pose.roll, -11 * pose.roll);
    ctx.rotate((-Math.PI / 2) * pose.roll);
    if (pose.roll > 0.6 && !isGhost) {
      ctx.fillStyle = '#e9e4f2';
      ctx.strokeStyle = '#8f86a8';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(-20, -158, 13, 50, 6);
      ctx.fill();
      ctx.stroke();
    }
  }
  if (isGhost) ctx.globalAlpha *= 0.86 + Math.sin(globalTime * 3.1) * 0.06;

  const armBase = {
    skin,
    cloth: colors.top || '#4f46e5',
    isFemale,
    sleeve: wear.sleeve,
    cuff: wear.cuff,
    trim: jewels ? colors.accent : null,
    bangles: jewels && !isKid(charMeta),
    polish: (outfit === 'saree' || outfit === 'lehenga') && !isElder(charMeta) ? '#c2305a' : null,
  };
  const shapes = `${pose.nearArm.shape}|${pose.farArm.shape}`;
  const inTorso = (fn) => {
    ctx.save();
    ctx.translate(pose.hipX, pose.hipY + pose.rise);
    ctx.rotate(pose.lean);
    fn();
    ctx.restore();
  };
  const farArm = () =>
    drawArm(ctx, pose.farArm, {
      ...armBase,
      back: true,
      beforeHand: shapes.endsWith('cup')
        ? (c, a) => drawTeacup(c, a, pose.lean, globalTime, pose.sip || 0)
        : pose.item === 'far'
        ? carried
        : null,
    });

  const kid = isKid(charMeta);
  const headMeta = {
    isFemale,
    kid,
    elder: isElder(charMeta),
    style: isGhost && !charMeta.age ? 'ghost-long' : charMeta.hairStyle || 'short-wave',
    hat: charMeta.headwear,
    hatColor: charMeta.hatColor || (charMeta.hatOf && colors[charMeta.hatOf]),
    extras: charMeta.extras,
    plain: Boolean(charMeta.plain),
    glasses: charMeta.accessory === 'glasses',
    bindi:
      charMeta.accessory === 'bindi' || charMeta.id === 'rima'
        ? '#d61f45'
        : charMeta.id === 'shila-apa'
        ? '#0284c7'
        : null,
  };
  const customHead = charMeta.isCustom && charMeta.importType === 'head-rig' && charMeta.imageUrl;
  const headScale = kid ? 1.1 : 0.98;
  const faceWidth = charMeta.faceWidth || (charMeta.build === 'fat' ? 1.08 : 1);
  const toHead = () => {
    ctx.translate(1, -54);
    ctx.rotate(pose.head);
    ctx.translate(-0.4, -20.5 * headScale);
    ctx.scale(headScale * faceWidth, headScale);
  };

  // 1. Behind the body: far arm, hair, loose cloth
  inTorso(() => {
    if (charMeta.cape) drawCape(ctx, charMeta.cape, pose.drag, globalTime, seated);
    if (!pose.farOver) farArm();
    if (!customHead) {
      ctx.save();
      toHead();
      const sway = Math.sin(globalTime * 1.8 + seed) * 1.2 + pose.drag;
      if (headMeta.style === 'long-side' || headMeta.style === 'pigtails' || SWAYING.has(headMeta.style) || isGhost) {
        drawBackHair(ctx, headMeta.style, colors, isFemale, sway);
      } else {
        drawCachedPart(ctx, `back|${headMeta.style}|${colors.hair}|${colors.accent}`, [-37, -26, 48, 62], (g) =>
          drawBackHair(g, headMeta.style, colors, isFemale, 0)
        );
      }
      ctx.restore();
    }
    if (outfit === 'saree' || outfit === 'kameez') {
      drawLooseEnd(ctx, outfit === 'saree' ? colors.bottom : colors.accent || '#fef08a', colors.accent || '#facc15', pose.drag, globalTime, seated, outfit === 'saree');
    }
  });

  // 2. Legs and everything that hangs from the hips
  const hy = pose.hipY;
  const leg = (f, dx, up) => {
    const hx = pose.hipX + dx;
    const top = hy - up;
    const k = solveKnee(hx, top, f.x, f.y);
    return { hx, hy: top, kx: k.x, ky: k.y, ax: f.x, ay: f.y, pitch: f.pitch };
  };
  if (isGhost) {
    drawGhostTail(ctx, pose, colors, globalTime);
  } else {
    const near = leg(pose.nearFoot, seated ? -3 : -5, 0.4);
    const far = leg(pose.farFoot, seated ? 4 : 5.5, seated ? 0.4 : 2.4);
    const legStyle = {
      isFemale,
      skin,
      cloth: outfit === 'uniform-girl' ? colors.bottom || '#f8fafc' : colors.bottom || '#1e293b',
      pants: wear.pants,
      bare: wear.bare || (LONG_WRAP.has(outfit) || OUTFITS[outfit]?.wrap ? (wear.rolled ? 0.6 : 0.3) : 0),
      shorts: wear.shorts,
      shoe: wear.shoe,
      shoeColor: '#2b3350',
      accent: colors.accent || '#38bdf8',
    };
    drawLeg(ctx, far, { ...legStyle, back: true });
    if (!LONG_WRAP.has(outfit) && !OUTFITS[outfit]?.wrap && !wear.bare) {
      // Seat and hips join the two legs
      ctx.fillStyle = legStyle.cloth;
      ctx.beginPath();
      ctx.roundRect(pose.hipX - 13, hy - 6, 26.4, seated ? 14 : 12.5, 6);
      ctx.fill();
    }
    drawLeg(ctx, near, legStyle);
    drawLowerCloth(ctx, { pose, near, far, outfit, colors, seated, hy, wide });
  }

  // 3. Upper body
  inTorso(() => {
    const paint = [colors.top, colors.bottom, colors.accent, skin].join();
    ctx.save();
    ctx.scale(wide, 1);
    const m = ctx.getTransform();
    const mirrored = Boolean(OUTFITS[outfit]?.letters) && m.a * m.d - m.b * m.c < 0;
    drawCachedPart(ctx, `torso|${mirrored}|${outfit}|${charMeta.accessory}|${charMeta.extras || ''}|${paint}|${isFemale}`, [-20, -58, 40, 68], (g) =>
      drawTorso(g, outfit, colors, skin, isFemale, charMeta.accessory, charMeta.extras, mirrored)
    );
    if (charMeta.build === 'fat') drawBelly(ctx, OUTFITS[outfit]?.skinTop ? skin : colors.top || '#4f46e5');
    ctx.restore();
    if (customHead) {
      drawCustomHead(ctx, { actor, charMeta, pose, viseme, expression, isFemale, skin });
    } else {
      drawCachedPart(ctx, `neck|${outfit}|${paint}|${isFemale}`, [-14, -68, 34, 32], (g) => drawNeck(g, outfit, colors, skin, isFemale));
      ctx.save();
      toHead();
      const mouth = easeMouth(actor.instanceId || charMeta.id, mouthTarget(viseme, expression, action));
      const jaw = Math.round(Math.max(0, Math.min(1, mouth.o)) * 4) * 0.8;
      const hairKey = `${charMeta.id}|${headMeta.style}|${charMeta.accessory}|${colors.hair}|${colors.top}|${colors.accent}`;
      const bearded = headMeta.style === 'beard-cap';
      drawCachedPart(ctx, `face|${hairKey}|${skin}|${jaw}`, [-22, -28, 44, 78], (g) => {
        drawFace(g, headMeta, skin, jaw);
        if (bearded) drawBeard(g, colors, jaw);
        if (charMeta.beard) drawMoreBeard(g, charMeta.beard, colors, jaw);
      });
      if (isGhost) {
        drawGhostEyes(ctx, colors, globalTime);
      } else {
        const lids = Math.max(pose.lids, blinkAt(globalTime, seed));
        drawEyes(ctx, headMeta, colors.hair || '#1c1917', expression, lids, pose.lookX, pose.lookY);
      }
      drawMouth(ctx, mouth, isFemale && !kid, skin);
      drawCachedPart(ctx, `front|${hairKey}`, headMeta.hat ? [-36, -64, 72, 108] : [-28, -42, 54, 62], (g) => drawFrontHair(g, headMeta, colors));
      drawFaceEffects(ctx, action, globalTime);
      ctx.restore();
    }
    if (pose.farOver) farArm();
    // 4. Near arm in front of everything
    drawArm(ctx, pose.nearArm, {
      ...armBase,
      watch: wear.watch,
      beforeHand: pose.nearArm.shape === 'phone' ? drawPhone : pose.item === 'near' ? carried : null,
    });
    if (pose.clap > 0.7) {
      ctx.strokeStyle = '#ffd75e';
      ctx.lineWidth = 1.7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      [[27, -52, 31, -57], [31, -46, 37, -48], [20, -54, 20, -60]].forEach(([a, b, c, d]) => {
        ctx.moveTo(a, b);
        ctx.lineTo(c, d);
      });
      ctx.stroke();
    }
  });
  ctx.restore();

  if (isSelected) {
    ctx.save();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    const boxW = 76 * scale;
    const boxH = 162 * scale;
    ctx.strokeRect(x - boxW / 2, y - boxH + 8, boxW, boxH);
    ctx.setLineDash([]);
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.roundRect(x - 46, y - boxH - 18, 92, 20, 6);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(actor.name || charMeta?.name || 'Actor', x, y - boxH - 4);
    ctx.restore();
  }
}

/** Round belly under the shirt. */
function drawBelly(ctx, color) {
  const g = ctx.createRadialGradient(7, -13, 1, 4, -11, 15);
  g.addColorStop(0, 'rgba(255,255,255,0.2)');
  g.addColorStop(0.7, 'rgba(255,255,255,0.03)');
  g.addColorStop(1, 'rgba(38,14,52,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(3, -11, 13, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = dark(color, 0.45);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-8, -1);
  ctx.quadraticCurveTo(4, 4.4, 14, -3);
  ctx.stroke();
}

/** Pallu or dupatta that falls behind the near shoulder. */
function drawLooseEnd(ctx, color, trim, drag, t, seated, border) {
  const b = Math.sin(t * 1.9) * 1.6 + drag * 1.6;
  const end = seated ? -4 : 6;
  const shape = (c) => {
    c.moveTo(-7, -50);
    c.bezierCurveTo(-17, -47, -17 + b * 0.3, -26, -21 + b, end);
    c.quadraticCurveTo(-15 + b, end + 3, -8 + b * 0.8, end + 0.6);
    c.bezierCurveTo(-8, -18, -6, -34, -4, -48);
  };
  ctx.fillStyle = dark(color, 0.14);
  ctx.beginPath();
  shape(ctx);
  ctx.fill();
  ctx.strokeStyle = dark(color, 0.32);
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(-11, -44);
  ctx.quadraticCurveTo(-13 + b * 0.3, -22, -16.4 + b, end);
  ctx.moveTo(-8, -44);
  ctx.quadraticCurveTo(-9.4 + b * 0.3, -22, -12 + b, end);
  ctx.stroke();
  if (border) {
    ctx.strokeStyle = trim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-20.4 + b, end - 2.6);
    ctx.quadraticCurveTo(-15 + b, end + 0.4, -8.4 + b * 0.8, end - 2);
    ctx.stroke();
  }
  ctx.strokeStyle = dark(color, 0.7);
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  shape(ctx);
  ctx.stroke();
}

function drawLowerCloth(ctx, { pose, near, far, outfit, colors, seated, hy, wide = 1 }) {
  const hx = pose.hipX;
  const more = OUTFITS[outfit];
  const wrap = LONG_WRAP.has(outfit) || Boolean(more?.wrap);
  const len = TUNIC[outfit] || more?.tunic;
  const flare = more?.flare || 0;
  const girth = (wide - 1) * 14;
  const wrapStyle = more?.wrap && { color: colors[more.wrapColor || 'bottom'], trim: colors.accent, pattern: more.pattern || null, band: more.band ?? 2 };
  const minX = (a, b) => Math.min(a, b);
  const maxX = (a, b) => Math.max(a, b);
  if (seated) {
    ctx.save();
    ctx.translate(hx, hy);
    const k = { x: near.kx - hx + 2.6, y: near.ky - hy };
    const a = { x: (near.ax + far.ax) / 2 - hx, y: near.ay - hy };
    if (wrap) {
      const saree = outfit === 'saree';
      drawLapDrape(ctx, k, a, {
        color: colors.bottom,
        trim: colors.accent || '#facc15',
        long: true,
        pattern: saree ? 'motif' : 'check',
        band: saree ? 4.6 : 2.2,
        ...wrapStyle,
      });
    }
    if (len > 20) {
      drawLapDrape(ctx, k, a, {
        color: colors.top,
        trim: outfit === 'doctor-coat' || outfit === 'uniform-girl' ? null : colors.accent,
        pattern: outfit === 'kameez' ? 'print' : null,
        band: 2.2,
      });
    } else if (len) {
      drawDrape(ctx, { hl: -13.6, hr: 14, y0: -2, kl: -14.4, kr: 16, l: -14.6, r: 17, y1: len - 1, dip: 1 }, { color: colors.top, folds: [0.5] });
    }
    ctx.restore();
    return;
  }
  const drag = pose.drag;
  if (wrap) {
    const saree = outfit === 'saree';
    const y1 = more?.wrapEnd ? hy + (maxX(near.ay, far.ay) - hy) * more.wrapEnd : maxX(near.ay, far.ay) - (more ? 5 : 7.4);
    drawDrape(
      ctx,
      {
        hl: hx - 13.4 - girth,
        hr: hx + 13.4 + girth,
        y0: hy - 3,
        kl: minX(near.kx, far.kx) - (saree ? 8 : 9.4) - flare * 0.4 - girth * 0.6 + drag * 0.3,
        kr: maxX(near.kx, far.kx) + (saree ? 7.6 : 9) + flare * 0.4 + girth * 0.6,
        l: minX(near.ax, far.ax) - (saree ? 8.4 : 9.6) - flare + drag,
        r: maxX(near.ax, far.ax) + (saree ? 9.4 : 9.8) + flare + drag * 0.4,
        y1,
        dip: 2.2,
      },
      { color: colors.bottom, trim: colors.accent || '#facc15', pattern: saree ? 'motif' : 'check', band: saree ? 5.4 : 2.2, ...wrapStyle }
    );
  }
  if (len) {
    const long = len > 20;
    const t = long ? 0.95 : 0.3;
    const at = (l, f) => l.hx + (l.kx - l.hx) * f;
    drawDrape(
      ctx,
      {
        hl: hx - 13.6 - girth,
        hr: hx + 13.9 + girth,
        y0: hy - 1,
        kl: minX(at(near, t / 2), at(far, t / 2)) - (long ? 9.8 : 9.4) - flare * 0.5 - girth + drag * 0.2,
        kr: maxX(at(near, t / 2), at(far, t / 2)) + (long ? 9.6 : 9.2) + flare * 0.5 + girth,
        l: minX(at(near, t), at(far, t)) - (long ? 12.4 : 9.9) - flare - girth * 0.7 + drag * 0.7,
        r: maxX(at(near, t), at(far, t)) + (long ? 11.8 : 9.8) + flare + girth * 0.7 + drag * 0.2,
        y1: hy + len,
        dip: long ? 2 : 1.2,
      },
      {
        color: colors.top,
        trim: outfit === 'kameez' || outfit === 'panjabi-pajama' || more?.band ? colors.accent : null,
        band: more?.band || (outfit === 'kameez' ? 3.4 : 1.5),
        pattern: more ? more.pattern || null : outfit === 'kameez' ? 'print' : null,
        folds: outfit === 'uniform-girl' ? [0.24, 0.4, 0.56, 0.72] : long ? [0.36, 0.72] : [0.5],
        split: outfit === 'doctor-coat' || outfit === 'formal' || outfit === 'lawyer' || outfit === 'sherwani' ? 0.64 : 0,
      }
    );
  }
}

function drawGhostTail(ctx, pose, colors, t) {
  const y = pose.hipY;
  const a = Math.sin(t * 2.7) * 5 + pose.drag;
  const b = Math.cos(t * 2.1) * 4 + pose.drag * 1.4;
  const g = ctx.createLinearGradient(0, y - 6, 0, y + 62);
  g.addColorStop(0, colors.top || '#e2e8f0');
  g.addColorStop(0.5, colors.bottom || '#64748b');
  g.addColorStop(1, 'rgba(120,140,170,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(pose.hipX - 13.4, y - 4);
  ctx.lineTo(pose.hipX + 13.8, y - 4);
  ctx.bezierCurveTo(20, y + 20, 16 + a, y + 34, 13 + a, y + 56);
  ctx.quadraticCurveTo(9 + a, y + 42, 5 + b, y + 60);
  ctx.quadraticCurveTo(0 + b, y + 42, -5 + a, y + 62);
  ctx.quadraticCurveTo(-8 + a, y + 40, -15 + b, y + 52);
  ctx.bezierCurveTo(-17 + b, y + 30, -18, y + 18, pose.hipX - 13.4, y - 4);
  ctx.fill();
}

function drawGhostEyes(ctx, colors, t) {
  const glow = colors.accent || '#22d3ee';
  ctx.save();
  [[-0.4, -0.6, 4.6], [11, -0.6, 3.6]].forEach(([x, y, r]) => {
    ctx.fillStyle = '#0b0f1c';
    ctx.beginPath();
    ctx.ellipse(x, y, r, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    const g = ctx.createRadialGradient(x, y, 0, x, y, 9);
    g.addColorStop(0, glow);
    g.addColorStop(0.35, `${glow}88`);
    g.addColorStop(1, `${glow}00`);
    ctx.fillStyle = g;
    ctx.fillRect(x - 9, y - 9, 18, 18);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x + 0.6 + Math.sin(t) * 0.8, y, 1.2, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

/** Tears, sleep letters, thought bubble and surprise marks, in head space. */
function drawFaceEffects(ctx, action, t) {
  if (action === 'cry') {
    ctx.fillStyle = '#7cc8f5';
    ctx.strokeStyle = '#3f8fc4';
    ctx.lineWidth = 0.6;
    [[-1.5, 0], [11.5, 0.5]].forEach(([x, o]) => {
      const u = (t * 1.1 + o) % 1;
      const y = 4 + u * 14;
      ctx.globalAlpha = 1 - u * u * 0.8;
      ctx.beginPath();
      ctx.moveTo(x, y - 3.4);
      ctx.bezierCurveTo(x + 2.8, y + 0.6, x + 1.6, y + 2.4, x, y + 2.4);
      ctx.bezierCurveTo(x - 1.6, y + 2.4, x - 2.8, y + 0.6, x, y - 3.4);
      ctx.fill();
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
  } else if (action === 'sleep') {
    ctx.save();
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = '#6fb7e8';
    [0, 0.33, 0.66].forEach((o) => {
      const u = (t * 0.35 + o) % 1;
      ctx.globalAlpha = Math.sin(u * Math.PI);
      ctx.font = `800 ${8 + u * 9}px Inter, sans-serif`;
      ctx.fillText('z', -4 + u * 16 + Math.sin(u * 6) * 3, -28 - u * 26);
    });
    ctx.restore();
  } else if (action === 'think') {
    const b = Math.sin(t * 2) * 1.6;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(70,60,110,0.55)';
    ctx.lineWidth = 0.9;
    [[21, -21, 2], [26, -28, 3.2]].forEach(([x, y, r]) => {
      ctx.beginPath();
      ctx.arc(x, y + b, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    const cloud = new Path2D();
    [[36, -42, 9], [45, -46, 9.6], [54, -41, 8.4], [45, -37, 9]].forEach(([x, y, r]) => {
      cloud.moveTo(x + r, y + b);
      cloud.arc(x, y + b, r, 0, Math.PI * 2);
    });
    ctx.lineWidth = 1.8;
    ctx.stroke(cloud);
    ctx.fill(cloud);
    ctx.fillStyle = '#6d5bd0';
    [38, 45, 52].forEach((x, i) => {
      ctx.beginPath();
      ctx.arc(x, -41 + b - Math.max(0, Math.sin(t * 4 - i * 0.8)) * 2.4, 2, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (action === 'shocked') {
    ctx.strokeStyle = '#ffd24a';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    const k = 1 + Math.sin(t * 12) * 0.05;
    ctx.beginPath();
    [[-22, -30, -28, -38], [0, -37, 0, -47], [22, -31, 28, -39]].forEach(([a, b, c, d]) => {
      ctx.moveTo(a, b);
      ctx.lineTo(c * k, d * k);
    });
    ctx.stroke();
  }
}

/** Uploaded photo head on the drawn body. */
function drawCustomHead(ctx, { actor, charMeta, pose, viseme, expression, isFemale, skin }) {
  ctx.save();
  ctx.translate(0, -52);
  ctx.rotate(pose.head);
  const neckW = isFemale ? 8.6 : 10.6;
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.roundRect(-neckW / 2, -9, neckW, 13, 3);
  ctx.fill();
  ctx.translate(0, -25);
  const open = viseme === 'ah' || viseme === 'oh' || viseme === 'ee' || viseme === 'slight';
  const entry = getCachedCharacterImage(open && charMeta.talkImageUrl ? charMeta.talkImageUrl : charMeta.imageUrl);
  const hScale = Number(charMeta.headScale) || 1.0;
  const hH = 52 * hScale;
  let hW = 48 * hScale;
  if (entry?.loaded && entry.img?.naturalWidth && entry.img?.naturalHeight) {
    hW = Math.min(72 * hScale, Math.max(36 * hScale, (hH * entry.img.naturalWidth) / entry.img.naturalHeight));
  }
  if (entry?.loaded && entry.img) {
    ctx.drawImage(entry.img, -hW / 2, -hH / 2 - 2, hW, hH);
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, 20 * hScale, 0, Math.PI * 2);
    ctx.fill();
  }
  const cfg = actor.mouthOverlay || charMeta.mouthOverlay;
  if (cfg?.enabled !== false && !charMeta.talkImageUrl) {
    const mx = Number(cfg?.x) || 2;
    const my = Number.isFinite(Number(cfg?.y)) ? Number(cfg.y) : 10;
    drawOverlayMouthAt(ctx, mx, my, Number(cfg?.scale) || 0.95, viseme, expression, isFemale);
  }
  ctx.restore();
}
