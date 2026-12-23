// Professional Lifelike 2.5D Illustrated Vector Character Rig, Custom Sprite Importer & Auto Lip-Sync Engine

import {
  shadeColor,
  volume,
  drawTaperedSegment,
  drawSleeve,
  drawIllustratedHand,
  drawFootwear,
  drawRealisticEyes,
  drawBackHairLayer,
  drawFrontHairAndAccessories,
  traceTorso,
  finishTorso,
  drawLongHem,
  drawStandingDrape,
  drawSchoolSkirt,
  drawNeckAndCollar,
  drawCachedPart,
} from './characterArt.js';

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

function drawSculptedArm(ctx, x, y, ang1, ang2, opts) {
  const {
    len1 = 25,
    len2 = 23,
    sleeveType = 'short', // 'short' | 'three-quarter' | 'full' | 'sleeveless'
    sleeveColor,
    sleeveTrimColor,
    skinBase,
    skinShadow,
    isFemale,
    hasBangles,
    hasWatch,
    isBack = false,
    heldItem = null,
    globalTime = 0,
  } = opts;

  const armSkin = isBack ? shadeColor(skinBase, -12) : skinBase;
  const armSkinDark = isBack ? shadeColor(skinShadow, -14) : skinShadow;
  const armLine = shadeColor(armSkinDark, -18);
  const topCloth = isBack ? shadeColor(sleeveColor, -15) : sleeveColor;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang1);

  const rShoulder = isFemale ? 5.6 : 6.6;
  const rElbow = isFemale ? 4.6 : 5.3;
  const rWrist = isFemale ? 3.5 : 4.2;

  // Upper Arm base
  const upperGrad = volume(ctx, -rShoulder, rShoulder, armSkin);

  if (sleeveType === 'full') {
    const clothGrad = volume(ctx, -rShoulder, rShoulder, topCloth);
    drawTaperedSegment(ctx, len1, rShoulder, rElbow, clothGrad, shadeColor(topCloth, -26));
  } else if (sleeveType === 'sleeveless') {
    drawTaperedSegment(ctx, len1, rShoulder * 0.92, rElbow, upperGrad, armLine);
  } else {
    // Skin first, then tailored short/half sleeve cap over upper arm
    drawTaperedSegment(ctx, len1, rShoulder * 0.92, rElbow, upperGrad, armLine);
    const sleeveLen = sleeveType === 'three-quarter' ? len1 * 0.95 : len1 * 0.62;
    const clothGrad = volume(ctx, -rShoulder, rShoulder, topCloth);
    drawSleeve(ctx, sleeveLen, rShoulder + 0.8, rElbow + 1.7, clothGrad, shadeColor(topCloth, -28), sleeveTrimColor);
  }

  // Forearm
  ctx.translate(0, len1);
  ctx.rotate(ang2);

  if (sleeveType === 'full') {
    const clothGrad = volume(ctx, -rElbow, rElbow, topCloth);
    drawTaperedSegment(ctx, len2 - 2, rElbow, rWrist + 0.5, clothGrad, shadeColor(topCloth, -26));
    // Crisp shirt cuff
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.roundRect(-rWrist - 0.9, len2 - 3.6, (rWrist + 0.9) * 2, 3.6, 1);
    ctx.fill();
    ctx.strokeStyle = 'rgba(20, 16, 45, 0.2)';
    ctx.beginPath();
    ctx.moveTo(-rElbow + 1, 1);
    ctx.quadraticCurveTo(0, 4, rElbow - 1, 1.5);
    ctx.moveTo(-rElbow + 2, 4.5);
    ctx.quadraticCurveTo(0, 6.5, rElbow - 2, 5);
    ctx.stroke();
  } else {
    const foreGrad = volume(ctx, -rElbow, rElbow, armSkin);
    drawTaperedSegment(ctx, len2, rElbow, rWrist, foreGrad, armLine);
  }

  // Optional Wristwatch
  if (hasWatch && !isBack) {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-rWrist - 0.5, len2 - 5.5, (rWrist + 0.5) * 2, 3);
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.arc(0, len2 - 4, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hand
  ctx.translate(0, len2);
  drawIllustratedHand(ctx, armSkin, armSkinDark, isFemale, hasBangles, sleeveTrimColor);

  // Held Action Props in Front Hand (Smartphone / Steaming Tea Cup)
  if (!isBack && heldItem === 'phone') {
    ctx.save();
    ctx.translate(2, 6);
    ctx.rotate(-0.35);
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.roundRect(-4.5, -9, 9, 17, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-3.2, -6.8, 6.4, 11.5);
    ctx.restore();
  } else if (!isBack && heldItem === 'teacup') {
    ctx.save();
    ctx.translate(4, 7);
    ctx.rotate(-(ang1 + ang2)); // keep tea cup upright!
    // Cup handle
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(6.5, 0, 3.2, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    // Ceramic/Clay Cha Cup
    ctx.fillStyle = '#fef3c7';
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-6, -5);
    ctx.lineTo(6, -5);
    ctx.lineTo(4.6, 6);
    ctx.lineTo(-4.6, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Milk tea surface
    ctx.fillStyle = '#b45309';
    ctx.fillRect(-4.8, -4, 9.6, 2.2);
    // Rising steam wisp
    const st = Math.sin(globalTime * 6) * 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.quadraticCurveTo(st, -12, 0, -16);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawSculptedLeg(ctx, x, y, ang1, ang2, opts) {
  const {
    len1 = 26,
    len2 = 25,
    pantsType = 'trousers', // 'trousers' | 'shorts-skirt' | 'salwar'
    pantsColor,
    skinBase,
    skinShadow,
    shoeType = 'formal',
    accentColor,
    isFemale,
    isBack = false,
    keepFootFlat = false,
  } = opts;

  const pCol = isBack ? shadeColor(pantsColor, -16) : pantsColor;
  const legSkin = isBack ? shadeColor(skinBase, -12) : skinBase;
  const legSkinDark = isBack ? shadeColor(skinShadow, -14) : skinShadow;

  const rThigh = isFemale ? 6.9 : 7.8;
  const rKnee = isFemale ? 5.4 : 6.0;
  const rAnkle = isFemale ? 4.0 : 4.6;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang1);

  const bareLeg = pantsType === 'shorts-skirt' && isFemale;
  const thighCol = bareLeg ? legSkin : pCol;
  const thighGrad = volume(ctx, -rThigh, rThigh, thighCol);
  drawTaperedSegment(ctx, len1, rThigh, rKnee, thighGrad, shadeColor(thighCol, -28));

  ctx.translate(0, len1);
  ctx.rotate(ang2);

  if (pantsType === 'shorts-skirt') {
    const calfGrad = volume(ctx, -rKnee, rKnee, legSkin);
    drawTaperedSegment(ctx, len2, rKnee * 0.92, rAnkle * 0.9, calfGrad, shadeColor(legSkinDark, -18));
  } else {
    const calfGrad = volume(ctx, -rKnee, rKnee, pCol);
    const ankleW = pantsType === 'salwar' ? rAnkle + 1.4 : rAnkle + 0.6;
    drawTaperedSegment(ctx, len2 - 1, rKnee, ankleW, calfGrad, shadeColor(pCol, -28));
    // Knee fold, pressed crease and hem
    ctx.strokeStyle = 'rgba(15, 12, 40, 0.2)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-rKnee + 1.5, 1.5);
    ctx.quadraticCurveTo(0, 4, rKnee - 2, 0.5);
    ctx.moveTo(1.4, 6);
    ctx.lineTo(1, len2 - 4);
    ctx.moveTo(-ankleW, len2 - 1.5);
    ctx.quadraticCurveTo(0, len2 + 0.5, ankleW, len2 - 1.5);
    ctx.stroke();
  }

  ctx.translate(0, len2);
  if (keepFootFlat) {
    ctx.rotate(-(ang1 + ang2));
  }
  drawFootwear(ctx, shoeType, legSkin, shadeColor(pCol, -32), accentColor);
  ctx.restore();
}

/**
 * Anatomically sculpted Lip-Sync Mouth with Upper/Lower Lips, Teeth & Tongue
 */
function drawRealisticMouthViseme(ctx, viseme, expression, isFemale) {
  ctx.save();
  ctx.translate(5.2, 11.5);

  const lipUpper = isFemale ? '#be185d' : '#9a5b4a';
  const lipLower = isFemale ? '#db2777' : '#ad6a58';

  if (viseme === 'ah') {
    // Open 'AA / আ' with upper teeth, tongue & sculpted lips
    ctx.fillStyle = '#450a0a';
    ctx.beginPath();
    ctx.ellipse(0, 2.2, 5.8, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    // Tongue
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.ellipse(0, 5.0, 3.8, 2.1, 0, 0, Math.PI * 2);
    ctx.fill();
    // Upper teeth
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.roundRect(-4.2, -2.4, 8.4, 2.3, 0.8);
    ctx.fill();
    // Lip outline
    ctx.strokeStyle = lipUpper;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 2.2, 5.8, 5.2, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (viseme === 'oh') {
    // Rounded 'OO / ও'
    ctx.fillStyle = '#450a0a';
    ctx.beginPath();
    ctx.ellipse(0.5, 2.2, 3.8, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(0.5, 4.4, 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = lipLower;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0.5, 2.2, 4.0, 4.9, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (viseme === 'ee') {
    // Wide articulated 'EE / ই' showing teeth
    ctx.fillStyle = '#450a0a';
    ctx.beginPath();
    ctx.roundRect(-6.2, -0.5, 12.4, 5.0, 2.5);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-5.0, 0, 10.0, 2.2);
    ctx.strokeStyle = lipUpper;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-6.2, -0.5, 12.4, 5.0, 2.5);
    ctx.stroke();
  } else if (viseme === 'slight') {
    // Natural conversational half-open syllable
    ctx.fillStyle = '#450a0a';
    ctx.beginPath();
    ctx.ellipse(0, 1.5, 4.8, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-3.4, -0.6, 6.8, 1.4);
    ctx.strokeStyle = lipLower;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, 1.5, 4.8, 2.6, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (viseme === 'mm') {
    // Bilabial pressed lips 'M / B / P'
    ctx.fillStyle = lipLower;
    ctx.beginPath();
    ctx.ellipse(0, 1.4, 5.2, 1.4, 0, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = shadeColor(lipUpper, -20);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-5.5, 1.2);
    ctx.quadraticCurveTo(0, 1.8, 5.5, 1.2);
    ctx.stroke();
  } else {
    // Closed expressive mouth with realistic upper & lower lip fullness
    ctx.lineCap = 'round';
    if (expression === 'happy') {
      ctx.fillStyle = lipLower;
      ctx.beginPath();
      ctx.moveTo(-5.5, 0.2);
      ctx.quadraticCurveTo(0, 5.2, 5.8, -0.2);
      ctx.quadraticCurveTo(0, 2.5, -5.5, 0.2);
      ctx.fill();

      ctx.strokeStyle = lipUpper;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(-5.8, 0);
      ctx.quadraticCurveTo(0, 3.6, 6.0, -0.4);
      ctx.stroke();
    } else if (expression === 'sad' || expression === 'angry') {
      ctx.strokeStyle = lipUpper;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-5.0, 3.2);
      ctx.quadraticCurveTo(0, 0.2, 5.0, 3.2);
      ctx.stroke();
    } else if (expression === 'surprised') {
      ctx.fillStyle = '#450a0a';
      ctx.beginPath();
      ctx.ellipse(0.4, 2.0, 3.2, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = lipLower;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else {
      // Relaxed realistic lips
      ctx.fillStyle = lipLower;
      ctx.beginPath();
      ctx.moveTo(-4.8, 1.2);
      ctx.quadraticCurveTo(0, 3.8, 5.0, 1.0);
      ctx.quadraticCurveTo(0, 1.8, -4.8, 1.2);
      ctx.fill();

      ctx.strokeStyle = lipUpper;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-5.2, 0.2);
      ctx.quadraticCurveTo(-1.8, 1.7, 0, 1.6);
      ctx.quadraticCurveTo(2, 1.6, 5.3, -0.1);
      ctx.stroke();
    }
  }

  ctx.restore();
}

export const MOVABLE_ACTIONS = new Set(['walk', 'run', 'jump', 'sneak']);

export function computeVisemeForBlock(block, localTime, globalTime, syncOpts = {}) {
  if (!block) return 'closed';
  if (block.action === 'sleep') return 'closed';
  if (block.action === 'laugh') {
    return Math.floor(globalTime * 10) % 2 === 0 ? 'ah' : 'ee';
  }
  if (block.action === 'shocked') {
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
    const clipTime = localTime * rate;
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

const SEATED_ACTIONS = new Set(['sit', 'sit-talk']);

export function evaluateActorAtTime(actor, currentTime) {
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

  const x = isMoving ? fromX + (toX - fromX) * progress : fromX;
  const y = isMoving ? fromY + (toY - fromY) * progress : fromY;

  let autoFlip = actor.flipX;
  if (isMoving && Math.abs(toX - fromX) > 5) {
    autoFlip = toX < fromX;
  }

  let expression = activeBlock.expression || 'auto';
  if (expression === 'auto') {
    const act = activeBlock.action;
    if (act === 'happy' || act === 'wave' || act === 'dance' || act === 'laugh' || act === 'clap') {
      expression = 'happy';
    } else if (act === 'angry') {
      expression = 'angry';
    } else if (act === 'sad' || act === 'cry') {
      expression = 'sad';
    } else if (act === 'shocked') {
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
    autoFlip,
  };
}

function drawOverlayMouthAt(ctx, mx, my, mScale, viseme, expression, isFemale) {
  ctx.save();
  ctx.translate(mx, my);
  ctx.scale(mScale, mScale);
  ctx.translate(-5.2, -11.5);
  drawRealisticMouthViseme(ctx, viseme, expression, isFemale);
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

export function renderCharacter(ctx, actor, charMeta, evalState, globalTime, options = {}) {
  if (evalState?.action === 'hide') return;
  const effectiveMeta = charMeta || actor?.customCharMeta || {};
  if (effectiveMeta.isCustom && effectiveMeta.importType !== 'head-rig') {
    return renderCustomSpriteCharacter(ctx, actor, effectiveMeta, evalState, globalTime, options);
  }
  charMeta = effectiveMeta;

  const { isSelected = false, liveViseme = null, syncOpts = {} } = options;
  const { x, y, action, expression, activeBlock, localTime, autoFlip } = evalState;

  const colors = {
    ...(charMeta?.defaultColors || {}),
    ...(actor.colors || {}),
  };
  const skinBase = colors.skin || '#e0a370';
  const skinShadow = shadeColor(skinBase, -16);
  const scale = actor.scale || charMeta?.defaultScale || 1.0;
  const outfit = charMeta?.outfitStyle || 'casual';
  const isFemale = charMeta?.gender === 'female';

  // Outfit-specific styling parameters
  let sleeveType = 'short';
  let shoeType = 'formal';
  let pantsType = 'trousers';
  if (outfit === 'formal' || outfit === 'doctor-coat' || outfit === 'police') {
    sleeveType = 'full';
    shoeType = 'formal';
  } else if (outfit === 'panjabi-pajama') {
    sleeveType = 'full';
    shoeType = 'sandals';
    pantsType = 'salwar';
  } else if (outfit === 'casual') {
    sleeveType = 'short';
    shoeType = 'sneakers';
  } else if (outfit === 'uniform-boy' || outfit === 'uniform-girl') {
    sleeveType = 'short';
    shoeType = 'school';
    if (outfit === 'uniform-girl') pantsType = 'shorts-skirt';
  } else if (outfit === 'lungi-vest') {
    sleeveType = 'sleeveless';
    shoeType = 'sandals';
  } else if (outfit === 'lungi-fatua') {
    sleeveType = 'three-quarter';
    shoeType = 'sandals';
  } else if (outfit === 'saree') {
    sleeveType = 'short';
    shoeType = 'sandals';
  } else if (outfit === 'kameez') {
    sleeveType = 'three-quarter';
    shoeType = 'sandals';
    pantsType = 'salwar';
  }

  // Smooth Procedural Animation Angles across all Movements (Feet stay planted on ground!)
  const phaseSeed = ((actor?.x || 0) * 0.017) % 6.28;
  const breath = Math.sin(globalTime * 2.3 + phaseSeed);
  let bodyBob = 0; // Root vertical bounce (only for walk/run/jump/dance/happy — standing feet stay planted!)
  let torsoBreathY = breath * 0.95; // Subtle upper-body breathing while feet stay locked to ground
  let bodyShiftX = 0;
  let torsoLean = 0.015 + breath * 0.008;
  let headTilt = Math.sin(globalTime * 1.8 + phaseSeed) * 0.024;

  // Natural relaxed 3/4 contrapposto standing stance
  let fArm1 = 0.11 - breath * 0.02, fArm2 = -0.28;
  let bArm1 = -0.07 + breath * 0.018, bArm2 = -0.20;
  let fLeg1 = 0.055, fLeg2 = 0.02;
  let bLeg1 = -0.055, bLeg2 = 0.025;
  let hipOffsetY = 0;
  let heldItem = null;

  const viseme = liveViseme || computeVisemeForBlock(activeBlock, localTime, globalTime, syncOpts);
  const isGhost = outfit === 'ghost';
  const isSeated = action === 'sit' || action === 'sit-talk';
  const isSpeakingNow =
    viseme !== 'closed' || Boolean(activeBlock?.dialogue && localTime < activeBlock.duration * 0.92);

  if (action === 'walk') {
    const w = globalTime * 8.2;
    bodyBob = Math.abs(Math.sin(w)) * -3.4;
    torsoBreathY = 0;
    torsoLean = 0.045;
    fLeg1 = Math.sin(w) * 0.5;
    fLeg2 = Math.max(0, -Math.cos(w) * 0.42);
    bLeg1 = -Math.sin(w) * 0.5;
    bLeg2 = Math.max(0, Math.cos(w) * 0.42);
    fArm1 = -Math.sin(w) * 0.42;
    fArm2 = -0.32;
    bArm1 = Math.sin(w) * 0.42;
    bArm2 = -0.32;
  } else if (action === 'run') {
    const r = globalTime * 13.8;
    bodyBob = Math.abs(Math.sin(r)) * -7.5;
    torsoBreathY = 0;
    torsoLean = 0.17;
    fLeg1 = Math.sin(r) * 0.82;
    fLeg2 = 0.42 + Math.max(0, -Math.cos(r) * 0.48);
    bLeg1 = -Math.sin(r) * 0.82;
    bLeg2 = 0.42 + Math.max(0, Math.cos(r) * 0.48);
    fArm1 = -Math.sin(r) * 0.78;
    fArm2 = -0.98;
    bArm1 = Math.sin(r) * 0.78;
    bArm2 = -0.98;
  } else if (action === 'sneak') {
    const sn = globalTime * 5.6;
    hipOffsetY = 8;
    bodyBob = Math.abs(Math.sin(sn)) * -2.8;
    torsoBreathY = 0;
    torsoLean = 0.24;
    headTilt = -0.08;
    fLeg1 = -0.25 + Math.sin(sn) * 0.42;
    fLeg2 = 0.45 + Math.max(0, -Math.cos(sn) * 0.35);
    bLeg1 = -0.25 - Math.sin(sn) * 0.42;
    bLeg2 = 0.45 + Math.max(0, Math.cos(sn) * 0.35);
    fArm1 = -0.65 + Math.sin(sn) * 0.15;
    fArm2 = -1.1;
    bArm1 = -0.5 - Math.sin(sn) * 0.15;
    bArm2 = -1.0;
  } else if (action === 'jump') {
    const phase = (globalTime * 4.8) % Math.PI;
    const air = Math.sin(phase);
    bodyBob = -air * 36;
    torsoBreathY = 0;
    torsoLean = air > 0.3 ? -0.05 : 0.12;
    fLeg1 = -air * 0.55;
    fLeg2 = air * 0.85;
    bLeg1 = -air * 0.42;
    bLeg2 = air * 0.78;
    fArm1 = -0.4 - air * 2.0;
    fArm2 = -0.25;
    bArm1 = -0.3 - air * 1.9;
    bArm2 = -0.25;
  } else if (action === 'dance') {
    const d = globalTime * 8.4;
    bodyBob = -Math.abs(Math.sin(d)) * 8.5;
    torsoBreathY = 0;
    bodyShiftX = Math.cos(d * 0.5) * 6;
    torsoLean = Math.sin(d * 0.5) * 0.14;
    headTilt = -Math.sin(d * 0.5) * 0.12;
    fLeg1 = Math.sin(d) * 0.38 - 0.12;
    fLeg2 = Math.abs(Math.sin(d)) * 0.48;
    bLeg1 = -Math.sin(d) * 0.38 - 0.12;
    bLeg2 = Math.abs(Math.cos(d)) * 0.48;
    fArm1 = -2.1 + Math.sin(d) * 0.55;
    fArm2 = -0.55 + Math.cos(d) * 0.35;
    bArm1 = -1.9 - Math.sin(d) * 0.55;
    bArm2 = -0.55 - Math.cos(d) * 0.35;
  } else if (action === 'laugh') {
    const lf = globalTime * 15;
    torsoBreathY = -Math.abs(Math.sin(lf)) * 2.6;
    torsoLean = -0.09;
    headTilt = -0.17 + Math.sin(lf) * 0.05;
    fArm1 = -0.35;
    fArm2 = -1.35; // holding belly laughing
    bArm1 = -0.25;
    bArm2 = -1.1;
  } else if (action === 'cry') {
    const sob = Math.sin(globalTime * 12) * 1.4;
    torsoBreathY = Math.abs(sob);
    torsoLean = 0.14;
    headTilt = 0.22;
    fArm1 = -1.42 + sob * 0.04;
    fArm2 = -1.32; // wiping tears near eye
    bArm1 = 0.22;
    bArm2 = -0.18;
  } else if (action === 'phone') {
    heldItem = 'phone';
    fArm1 = -1.48;
    fArm2 = -1.38; // phone held steady at ear
    bArm1 = -0.32 + Math.sin(globalTime * 4.5) * 0.16;
    bArm2 = -0.72 + Math.cos(globalTime * 4.5) * 0.14;
    headTilt = 0.05 + Math.sin(globalTime * 3.2) * 0.04;
  } else if (action === 'drink-tea') {
    heldItem = 'teacup';
    // Periodic sipping cycle: raise cup to lips, pause to sip, lower gently
    const cycle = (Math.sin(globalTime * 1.9) + 1) * 0.5; // 0..1
    const sip = Math.pow(cycle, 1.5);
    fArm1 = -0.52 - sip * 0.86;
    fArm2 = -0.88 - sip * 0.52;
    headTilt = sip * 0.09;
    bArm1 = 0.12;
    bArm2 = -0.25;
  } else if (action === 'clap') {
    const cl = Math.abs(Math.sin(globalTime * 10.5));
    fArm1 = -0.88 - cl * 0.16;
    fArm2 = -1.05 + cl * 0.26;
    bArm1 = -0.82 - cl * 0.16;
    bArm2 = -0.98 + cl * 0.26;
    headTilt = Math.sin(globalTime * 5) * 0.06;
  } else if (action === 'think') {
    torsoLean = -0.03;
    headTilt = -0.09 + Math.sin(globalTime * 2) * 0.03;
    fArm1 = -1.22;
    fArm2 = -1.42; // hand resting on chin
    bArm1 = 0.2;
    bArm2 = -1.15;
  } else if (action === 'salute') {
    torsoLean = 0.04;
    headTilt = 0.08;
    fArm1 = -1.68;
    fArm2 = -1.45; // crisp salam/salute to forehead
    bArm1 = 0.08;
    bArm2 = -0.12;
    fLeg1 = 0.02;
    bLeg1 = -0.02;
  } else if (action === 'shocked') {
    const sh = Math.sin(globalTime * 22) * 0.04;
    bodyBob = -3;
    torsoLean = -0.14;
    headTilt = -0.12;
    fArm1 = -1.85 + sh;
    fArm2 = -0.45;
    bArm1 = -1.7 - sh;
    bArm2 = -0.45;
    fLeg1 = -0.1;
    bLeg1 = 0.1;
  } else if (action === 'sleep') {
    const br = Math.sin(globalTime * 1.5);
    torsoBreathY = br * 1.6;
    torsoLean = 0.11;
    headTilt = 0.26 + br * 0.04;
    fArm1 = 0.18;
    fArm2 = -0.12;
    bArm1 = 0.14;
    bArm2 = -0.1;
  } else if (action === 'wave') {
    fArm1 = -2.28;
    fArm2 = Math.sin(globalTime * 9.5) * 0.42 - 0.18;
    headTilt = 0.07;
  } else if (action === 'talk') {
    const g = globalTime * 5.0 + phaseSeed;
    torsoLean = 0.028 + Math.sin(g * 0.5) * 0.015;
    fArm1 = -0.42 + Math.sin(g) * 0.19;
    fArm2 = -0.86 + Math.cos(g) * 0.17;
    bArm1 = 0.08 + Math.sin(g * 0.7) * 0.05;
    bArm2 = -0.38;
    headTilt = Math.sin(globalTime * 3.8) * 0.058;
  } else if (action === 'teach') {
    fArm1 = -1.36 + Math.sin(globalTime * 4) * 0.11;
    fArm2 = -0.34;
    bArm1 = 0.14;
    bArm2 = -0.36;
  } else if (isSeated) {
    // Professional Anatomical Seated Rig:
    // Hips lowered onto chair/bench surface, 90-deg bent knees in 3/4 depth, feet flat on floor!
    hipOffsetY = 23;
    bodyBob = 0;
    torsoBreathY = breath * 0.65;
    fLeg1 = -1.43;
    fLeg2 = 1.43;
    bLeg1 = -1.34;
    bLeg2 = 1.34;

    if (action === 'sit-talk' || isSpeakingNow) {
      const g = globalTime * 4.8 + phaseSeed;
      torsoLean = 0.045 + Math.sin(g * 0.5) * 0.016;
      headTilt = 0.02 + Math.sin(globalTime * 3.6) * 0.052;
      fArm1 = -0.58 + Math.sin(g) * 0.18;
      fArm2 = -0.92 + Math.cos(g) * 0.17;
      bArm1 = -0.42;
      bArm2 = -0.62;
    } else {
      torsoLean = 0.025;
      fArm1 = -0.46;
      fArm2 = -0.74; // forearm resting naturally on lap / armrest / table
      bArm1 = -0.40;
      bArm2 = -0.62;
    }
  } else if (action === 'happy') {
    const j = Math.abs(Math.sin(globalTime * 8));
    bodyBob = -j * 13;
    torsoBreathY = 0;
    fArm1 = -2.38 + Math.sin(globalTime * 10) * 0.18;
    fArm2 = -0.18;
    bArm1 = -2.2 - Math.sin(globalTime * 10) * 0.18;
    bArm2 = -0.18;
  } else if (action === 'angry') {
    torsoLean = 0.1;
    const shake = Math.sin(globalTime * 22) * 0.055;
    fArm1 = -0.58 + shake;
    fArm2 = -1.08;
    bArm1 = -0.38 - shake;
    bArm2 = -0.98;
  } else if (action === 'sad') {
    torsoLean = 0.12;
    headTilt = 0.21;
    fArm1 = 0.22;
    fArm2 = -0.05;
    bArm1 = 0.16;
    bArm2 = -0.05;
  }

  if (isGhost) {
    // Ethereal hovering spectral motion for Ghost / Bhoot characters
    bodyBob = Math.sin(globalTime * 3.1 + phaseSeed) * 6.5 - 8;
    bodyShiftX += Math.cos(globalTime * 1.9 + phaseSeed) * 3.5;
  }

  ctx.save();
  ctx.translate(x + bodyShiftX, y);

  // Soft Gradient Contact Ground Shadow + Foot/Seat Contact Occlusion
  if (isGhost) {
    const glowGrad = ctx.createRadialGradient(0, 4, 2, 0, 4, 34 * scale);
    glowGrad.addColorStop(0, 'rgba(56, 189, 248, 0.24)');
    glowGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = glowGrad;
    ctx.beginPath();
    ctx.ellipse(0, 4, 34 * scale, 7 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const dirSign = autoFlip ? -1 : 1;
    const shCenterX = isSeated ? 11 * scale * dirSign : 0;
    const shR = (isSeated ? 40 : 35) * scale;
    ctx.save();
    ctx.translate(shCenterX, 4);
    ctx.scale(1, 0.24);
    const shadowGrad = ctx.createRadialGradient(0, 0, 3, 0, 0, shR);
    shadowGrad.addColorStop(0, 'rgba(15, 23, 42, 0.42)');
    shadowGrad.addColorStop(0.55, 'rgba(15, 23, 42, 0.2)');
    shadowGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = shadowGrad;
    ctx.beginPath();
    ctx.arc(0, 0, shR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Crisp dark shoe-sole contact shadows so standing/seated feet look firmly planted
    if (bodyBob > -2) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.32)';
      const footBaseX = isSeated ? 24 * scale * dirSign : 2 * scale * dirSign;
      ctx.beginPath();
      ctx.ellipse(footBaseX - 5 * scale, 4.5, 9 * scale, 2.8 * scale, 0, 0, Math.PI * 2);
      ctx.ellipse(footBaseX + 7 * scale, 5.2, 9.5 * scale, 3.0 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.scale(autoFlip ? -scale : scale, scale);
  ctx.translate(0, hipOffsetY + bodyBob);

  if (isGhost) {
    ctx.globalAlpha = 0.86 + Math.sin(globalTime * 4.2) * 0.08;
  }

  const hasBangles = outfit === 'saree' || outfit === 'kameez';
  const hasWatch = outfit === 'formal' || outfit === 'casual';

  // Seated Cushion / Bench Contact Shadow directly under pelvis & thighs
  if (isSeated && !isGhost) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.beginPath();
    ctx.ellipse(11, -44, 19, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 1. Back Arm (Shaded for 2.5D depth — breathes subtly with upper torso)
  ctx.save();
  ctx.translate(0, -101 + torsoBreathY);
  ctx.rotate(torsoLean);
  drawSculptedArm(ctx, -6, 6, bArm1, bArm2, {
    sleeveType,
    sleeveColor: colors.top,
    sleeveTrimColor: outfit === 'saree' ? colors.accent : null,
    skinBase,
    skinShadow,
    isFemale,
    hasBangles,
    hasWatch: false,
    isBack: true,
  });
  ctx.restore();

  // 2. Back Saree Anchal / Dupatta flowing corner (if applicable)
  if (outfit === 'saree' || outfit === 'kameez') {
    const breeze = Math.sin(globalTime * 2.4) * 3.5;
    ctx.save();
    ctx.translate(0, torsoBreathY);
    ctx.fillStyle = outfit === 'saree' ? shadeColor(colors.bottom, -10) : colors.accent || '#fde047';
    ctx.globalAlpha = outfit === 'kameez' ? 0.85 : 0.95;
    ctx.beginPath();
    ctx.moveTo(-14, -96);
    ctx.quadraticCurveTo(-28 + breeze, -68, -22 + breeze * 1.4, -40);
    ctx.lineTo(-10 + breeze, -38);
    ctx.lineTo(-8, -90);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 3. Lower Body: Floating Spectral Tail for Ghost OR Sculpted Pelvis + Legs!
  if (isGhost) {
    const wisp1 = Math.sin(globalTime * 4.5) * 8;
    const wisp2 = Math.cos(globalTime * 3.7) * 6;
    const ghostGrad = ctx.createLinearGradient(0, -56, 0, 10);
    ghostGrad.addColorStop(0, shadeColor(colors.top || '#cbd5e1', -8));
    ghostGrad.addColorStop(0.65, colors.bottom || '#64748b');
    ghostGrad.addColorStop(1, 'rgba(148, 163, 184, 0.05)');
    ctx.fillStyle = ghostGrad;
    ctx.beginPath();
    ctx.moveTo(-15, -54);
    ctx.lineTo(15, -54);
    ctx.quadraticCurveTo(19 + wisp2 * 0.4, -22, 8 + wisp1, 6);
    ctx.quadraticCurveTo(1 + wisp1 * 0.6, -4, -4 + wisp2, 8);
    ctx.quadraticCurveTo(-16 + wisp1 * 0.5, -18, -15, -54);
    ctx.closePath();
    ctx.fill();
  } else {
    // Sculpted Anatomical Pelvis / Hip Bridge so waist-to-leg joint is seamless standing or sitting!
    const pelvisColor =
      outfit === 'saree' || outfit === 'lungi-fatua' || outfit === 'lungi-vest'
        ? colors.bottom
        : outfit === 'uniform-girl'
        ? colors.top
        : colors.bottom;
    const pelvisGrad = ctx.createLinearGradient(-14, -56, 15, -44);
    pelvisGrad.addColorStop(0, shadeColor(pelvisColor, -14));
    pelvisGrad.addColorStop(0.5, shadeColor(pelvisColor, 6));
    pelvisGrad.addColorStop(1, shadeColor(pelvisColor, -18));
    ctx.fillStyle = pelvisGrad;
    ctx.beginPath();
    if (isSeated) {
      ctx.roundRect(-14.2, -57, 29.5, 13.5, 6.5);
    } else {
      ctx.roundRect(-13.8, -56, 27.6, 11.5, 5.5);
    }
    ctx.fill();

    // Back Leg & Front Leg (with natural 3/4 hip spacing & flat-planted feet when standing/sitting)
    const keepFlat =
      isSeated ||
      (!MOVABLE_ACTIONS.has(action) && action !== 'dance' && action !== 'happy');

    drawSculptedLeg(ctx, isSeated ? -2.5 : -6.2, isSeated ? -52.5 : -52, bLeg1, bLeg2, {
      pantsType,
      pantsColor: colors.bottom,
      skinBase,
      skinShadow,
      shoeType,
      accentColor: colors.accent,
      isFemale,
      isBack: true,
      keepFootFlat: keepFlat,
    });

    drawSculptedLeg(ctx, isSeated ? 3.2 : 6.0, isSeated ? -50.5 : -52, fLeg1, fLeg2, {
      pantsType,
      pantsColor: colors.bottom,
      skinBase,
      skinShadow,
      shoeType,
      accentColor: colors.accent,
      isFemale,
      isBack: false,
      keepFootFlat: keepFlat,
    });
  }

  // 4. Lower Drapes: Pleated Saree / Textured Lungi / School Skirt (BOTH Standing AND Seated!)
  if (!isGhost && (outfit === 'saree' || outfit === 'lungi-fatua' || outfit === 'lungi-vest')) {
    if (isSeated) {
      // Tailored Seated Saree / Lungi Drape: wraps smoothly over lap/thighs and drapes down over shins!
      const lapGrad = ctx.createLinearGradient(-14, -55, 34, -18);
      lapGrad.addColorStop(0, shadeColor(colors.bottom, -12));
      lapGrad.addColorStop(0.45, shadeColor(colors.bottom, 10));
      lapGrad.addColorStop(1, shadeColor(colors.bottom, -16));

      ctx.fillStyle = lapGrad;
      ctx.beginPath();
      ctx.moveTo(-13.8, -54);
      ctx.quadraticCurveTo(10, -56, 30.5, -52);
      ctx.quadraticCurveTo(34.5, -50, 34.0, -44);
      ctx.lineTo(33.2, -23);
      ctx.lineTo(15.5, -23);
      ctx.quadraticCurveTo(13.5, -39, -6.5, -42.5);
      ctx.quadraticCurveTo(-14.2, -43.5, -13.8, -54);
      ctx.closePath();
      ctx.fill();

      // Seated Pleat Folds (Kuchi) along shin drape & lap
      ctx.strokeStyle = shadeColor(colors.bottom, -24);
      ctx.lineWidth = 0.9;
      [20, 24.5, 29].forEach((px) => {
        ctx.beginPath();
        ctx.moveTo(px - 2, -49);
        ctx.lineTo(px, -24);
        ctx.stroke();
      });

      if (outfit === 'lungi-fatua' || outfit === 'lungi-vest') {
        ctx.strokeStyle = 'rgba(255,255,255,0.16)';
        [-38, -31].forEach((hy) => {
          ctx.beginPath();
          ctx.moveTo(16.5, hy);
          ctx.lineTo(32.8, hy);
          ctx.stroke();
        });
      }

      // Ornamental lower border (Paar) at seated ankle hem
      ctx.fillStyle = colors.accent || '#facc15';
      ctx.fillRect(15.5, -27.2, 18.0, 4.4);
    } else {
      const stride = Math.abs(fLeg1) * 14;
      drawStandingDrape(
        ctx,
        colors.bottom,
        colors.accent || '#facc15',
        stride,
        outfit === 'lungi-fatua' || outfit === 'lungi-vest'
      );
    }
  } else if (!isGhost && outfit === 'uniform-girl') {
    // Pleated school skirt (standing or draped across lap when seated)
    if (isSeated) {
      ctx.fillStyle = volume(ctx, -14, 28, colors.top);
      ctx.beginPath();
      ctx.moveTo(-13.5, -54);
      ctx.quadraticCurveTo(10, -56, 25.5, -52);
      ctx.quadraticCurveTo(30, -47, 27.5, -40);
      ctx.quadraticCurveTo(8, -40, -12.5, -43);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = shadeColor(colors.top, -28);
      ctx.lineWidth = 1;
      ctx.stroke();
    } else {
      drawSchoolSkirt(ctx, colors.top);
    }
  }

  // 5. Torso & Tailored Upper Clothing (with subtle natural breathing!)
  ctx.save();
  ctx.translate(0, -52 + torsoBreathY);
  ctx.rotate(torsoLean);

  const partColors = [colors.top, colors.bottom, colors.accent, colors.hair, skinBase, isFemale, isGhost].join();
  const torsoKey = `torso|${outfit}|${charMeta?.accessory}|${partColors}|${isSeated}`;
  drawCachedPart(ctx, torsoKey, [-22, -56, 56, 90], (ctx) => {
    const torsoGrad = volume(ctx, -17, 17, colors.top);
    ctx.fillStyle = torsoGrad;
    ctx.beginPath();
    traceTorso(ctx, isFemale);
    ctx.fill();

    // Details stay inside the torso; long hems may hang below it
    ctx.save();
    ctx.beginPath();
    traceTorso(ctx, isFemale);
    ctx.rect(-40, -1, 90, 60);
    ctx.clip();

    // Outfit-specific Tailoring Details
    if (outfit === 'saree') {
      // Exposed midriff skin strip + diagonal pleated Saree Anchal/Pallu with gold border
      ctx.fillStyle = skinBase;
      ctx.fillRect(-13.2, -13, 26.4, 8);

      const palluGrad = ctx.createLinearGradient(-15, -50, 15, 0);
      palluGrad.addColorStop(0, shadeColor(colors.bottom, 10));
      palluGrad.addColorStop(1, shadeColor(colors.bottom, -12));
      ctx.fillStyle = palluGrad;
      ctx.beginPath();
      ctx.moveTo(-14, -50);
      ctx.lineTo(3, -50);
      ctx.lineTo(15, -2);
      ctx.lineTo(-5, -2);
      ctx.closePath();
      ctx.fill();

      // Golden Pallu border stripe
      ctx.strokeStyle = colors.accent || '#facc15';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(2.2, -50);
      ctx.lineTo(14.2, -2);
      ctx.stroke();
    } else if (outfit === 'kameez') {
      // Long Kameez skirt (drapes smoothly across lap when seated!) + embroidered neckline + draped Dupatta
      drawLongHem(ctx, isSeated, torsoGrad, colors.top, colors.accent || '#fef08a', 26, 18);

      // Neckline embroidery & hem trim
      ctx.strokeStyle = colors.accent || '#fef08a';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(1, -47, 7, 0.15, Math.PI - 0.15);
      ctx.stroke();

      // Draped Dupatta U-fold across chest
      ctx.fillStyle = colors.accent || '#fef08a';
      ctx.globalAlpha = 0.88;
      ctx.beginPath();
      ctx.moveTo(-13, -50);
      ctx.quadraticCurveTo(1, -28, 13, -49);
      ctx.lineTo(10, -49);
      ctx.quadraticCurveTo(1, -35, -9, -50);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (outfit === 'formal') {
      // Crisp White Inner Dress Shirt V + Silk Tie + Suit Lapels + Belt
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(-6.5, -50);
      ctx.lineTo(7.5, -50);
      ctx.lineTo(1.5, -24);
      ctx.closePath();
      ctx.fill();

      // Tie
      ctx.fillStyle = colors.accent || '#06b6d4';
      ctx.beginPath();
      ctx.moveTo(1, -48);
      ctx.lineTo(4, -27);
      ctx.lineTo(1.2, -22);
      ctx.lineTo(-1.6, -27);
      ctx.closePath();
      ctx.fill();

      // Notched Jacket Lapels + front edge, buttons and pocket square
      ctx.fillStyle = shadeColor(colors.top, -9);
      ctx.strokeStyle = shadeColor(colors.top, -28);
      ctx.lineWidth = 0.9;
      [-1, 1].forEach((d) => {
        ctx.beginPath();
        ctx.moveTo(1 + d * 6.6, -52);
        ctx.lineTo(1 + d * 11, -40);
        ctx.lineTo(1 + d * 7.4, -38.4);
        ctx.lineTo(1 + d * 8.6, -36);
        ctx.lineTo(1, -20);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
      ctx.beginPath();
      ctx.moveTo(1, -20);
      ctx.lineTo(1.6, -2);
      ctx.stroke();
      ctx.fillStyle = shadeColor(colors.top, -34);
      ctx.beginPath();
      ctx.arc(3, -16, 1.1, 0, Math.PI * 2);
      ctx.arc(3.2, -9, 1.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-10.4, -33, 4.4, 1.8);

      // Belt & Buckle
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-14.4, -2, 28.8, 3.6);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(-1, -2, 4, 3.6);
    } else if (outfit === 'doctor-coat') {
      // Inner scrub/shirt color V-panel + Long White Medical Lab Coat + Stethoscope!
      ctx.fillStyle = colors.accent || '#0284c7';
      ctx.beginPath();
      ctx.moveTo(-7, -50);
      ctx.lineTo(8, -50);
      ctx.lineTo(1, -18);
      ctx.closePath();
      ctx.fill();

      // Long Coat Lower Skirt (curves naturally over lap when seated)
      drawLongHem(ctx, isSeated, torsoGrad, colors.top, null, 23, 17);

      // Coat center opening & red cross pocket badge
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(1, -20);
      ctx.lineTo(1, isSeated ? 8 : 22);
      ctx.stroke();

      ctx.fillStyle = '#ef4444';
      ctx.fillRect(6, -37, 6, 2);
      ctx.fillRect(8, -39, 2, 6);

      // Stethoscope draped around neck
      if (charMeta?.accessory === 'stethoscope') {
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-8, -50);
        ctx.quadraticCurveTo(-11, -32, -7, -25);
        ctx.moveTo(8, -50);
        ctx.quadraticCurveTo(11, -32, 8, -24);
        ctx.stroke();
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath();
        ctx.arc(8, -23, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (outfit === 'police') {
      // Police Uniform Epaulettes, Golden Badge, Placket & Belt
      ctx.fillStyle = colors.accent || '#eab308';
      ctx.fillRect(-15.5, -50, 7, 3);
      ctx.fillRect(8.5, -50, 7, 3);
      // Chest Star Badge & Name Tag
      ctx.beginPath();
      ctx.arc(8, -37, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-11, -37, 7, 2.5);
      // Leather Duty Belt
      ctx.fillStyle = '#090d16';
      ctx.fillRect(-14.6, -2.5, 29.2, 4.2);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-1.5, -2.5, 4.5, 4.2);
    } else if (outfit === 'panjabi-pajama') {
      // Traditional Long Embroidered Bangladeshi Panjabi / Sherwani (drapes over lap when seated)
      drawLongHem(ctx, isSeated, torsoGrad, colors.top, colors.accent || '#facc15', 25, 17);

      // Embroidered Mandarin Collar & Chest Placket
      ctx.strokeStyle = colors.accent || '#facc15';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(1.5, -49);
      ctx.lineTo(1.5, -24);
      ctx.stroke();
    } else if (outfit === 'uniform-boy') {
      // School collar, tie & pocket badge
      ctx.fillStyle = colors.accent || '#ef4444';
      ctx.beginPath();
      ctx.moveTo(1, -47);
      ctx.lineTo(4, -25);
      ctx.lineTo(1, -20);
      ctx.lineTo(-2, -25);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(5.5, -38, 6.5, 7);
    } else if (outfit === 'lungi-fatua') {
      // Buttoned Fatua placket + Woven Checkered Gamcha on shoulder
      ctx.strokeStyle = shadeColor(colors.top, -28);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(2, -49);
      ctx.lineTo(2, -26);
      ctx.stroke();

      if (charMeta?.accessory === 'gamcha') {
        ctx.fillStyle = colors.accent || '#dc2626';
        ctx.beginPath();
        ctx.roundRect(-14.5, -51, 8.5, 31, 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 0.9;
        [-43, -35, -27].forEach((gy) => {
          ctx.beginPath();
          ctx.moveTo(-14.5, gy);
          ctx.lineTo(-6, gy);
          ctx.stroke();
        });
      }
    } else {
      // Casual shirt placket, buttons & chest pocket
      ctx.strokeStyle = shadeColor(colors.top, -24);
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(1.4, -47);
      ctx.lineTo(1.8, 2);
      if (!isFemale) ctx.rect(-10.6, -38, 7, 7.4);
      ctx.stroke();
      ctx.fillStyle = shadeColor(colors.top, 26);
      ctx.beginPath();
      [-40, -30, -20, -10].forEach((by) => {
        ctx.moveTo(4.4, by);
        ctx.arc(3.5, by, 0.9, 0, Math.PI * 2);
      });
      ctx.fill();
    }

    ctx.restore(); // end torso detail clip
    finishTorso(
      ctx,
      isFemale,
      outfit === 'saree' ? colors.bottom : colors.top,
      outfit === 'kameez' || outfit === 'doctor-coat' || outfit === 'panjabi-pajama' || outfit === 'uniform-girl'
    );
  });

  // 6. Neck & Lifelike Sculpted Head (OR Imported Custom Head Cutout!)
  ctx.save();
  ctx.translate(0, -52);
  ctx.rotate(headTilt);

  if (charMeta?.isCustom && charMeta?.importType === 'head-rig' && charMeta?.imageUrl) {
    // Neck
    const neckW = isFemale ? 8.6 : 10.6;
    ctx.fillStyle = skinBase;
    ctx.beginPath();
    ctx.roundRect(-neckW / 2, -9, neckW, 13, 3);
    ctx.fill();

    ctx.translate(0, -25);
    const headEntry = getCachedCharacterImage(
      (viseme === 'ah' || viseme === 'oh' || viseme === 'ee' || viseme === 'slight') &&
        charMeta.talkImageUrl
        ? charMeta.talkImageUrl
        : charMeta.imageUrl
    );
    const hScale = Number(charMeta.headScale) || 1.0;
    let hH = 52 * hScale;
    let hW = 48 * hScale;
    if (headEntry?.loaded && headEntry.img?.naturalWidth && headEntry.img?.naturalHeight) {
      const asp = headEntry.img.naturalWidth / headEntry.img.naturalHeight;
      hW = Math.min(72 * hScale, Math.max(36 * hScale, hH * asp));
    }
    if (headEntry?.loaded && headEntry.img) {
      ctx.drawImage(headEntry.img, -hW / 2, -hH / 2 - 2, hW, hH);
    } else {
      ctx.fillStyle = skinBase;
      ctx.beginPath();
      ctx.arc(0, 0, 20 * hScale, 0, Math.PI * 2);
      ctx.fill();
    }

    const mouthCfg = actor.mouthOverlay || charMeta?.mouthOverlay;
    if (mouthCfg?.enabled !== false && !charMeta?.talkImageUrl) {
      const mx = Number(mouthCfg?.x) || 2;
      const my = Number.isFinite(Number(mouthCfg?.y)) ? Number(mouthCfg.y) : 10;
      const ms = Number(mouthCfg?.scale) || 0.95;
      drawOverlayMouthAt(ctx, mx, my, ms, viseme, expression, isFemale);
    }
  } else {
    // Back Hair Layer (Behind neck & jaw)
    ctx.save();
    ctx.translate(0, -23);
    drawBackHairLayer(ctx, charMeta, colors, globalTime);
    ctx.restore();

    drawNeckAndCollar(ctx, outfit, colors, skinBase, skinShadow, isFemale);

    // Move to Head Center
    ctx.translate(0, -24);

    const isBlinking = action === 'sleep' || (globalTime * 10) % 39 < 1.3;
    const headKey = `head|${charMeta?.id}|${charMeta?.hairStyle}|${charMeta?.accessory}|${partColors}|${viseme}|${expression}|${isBlinking}`;
    drawCachedPart(ctx, headKey, [-27, -38, 56, 74], (ctx) => {
      // Sculpted Ear with inner helix shadow
      ctx.fillStyle = skinBase;
      ctx.strokeStyle = skinShadow;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(-15.5, 1, 4.2, 6.2, -0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-15.2, 1, 2.0, -1.2, 1.4);
      ctx.stroke();

      // Anatomically Sculpted 3/4 Human Face Silhouette + Dynamic Jaw Drop on Vowels!
      const jawDrop =
        viseme === 'ah'
          ? 2.8
          : viseme === 'oh'
          ? 2.2
          : viseme === 'ee'
          ? 1.1
          : viseme === 'slight'
          ? 0.9
          : 0;

      const faceGrad = ctx.createRadialGradient(4, -5, 3, 0, 0, 23);
      faceGrad.addColorStop(0, shadeColor(skinBase, 9));
      faceGrad.addColorStop(0.75, skinBase);
      faceGrad.addColorStop(1, skinShadow);

      ctx.fillStyle = faceGrad;
      ctx.strokeStyle = shadeColor(skinShadow, -10);
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-16.5, -4);
      // Forehead & cranium
      ctx.bezierCurveTo(-18, -24, 15, -25, 16.8, -6);
      // 3/4 Cheekbone & soft jaw taper (moves naturally with speech!)
      if (isFemale) {
        ctx.bezierCurveTo(18.2, 4, 14.5, 16.5 + jawDrop * 0.8, 4.5, 19.2 + jawDrop);
        ctx.bezierCurveTo(-6.5, 19.5 + jawDrop * 0.7, -15.5, 11, -16.5, -4);
      } else {
        ctx.bezierCurveTo(18.5, 5, 15.8, 17.5 + jawDrop * 0.8, 5.2, 19.8 + jawDrop);
        ctx.bezierCurveTo(-6.8, 20.0 + jawDrop * 0.7, -16.0, 12, -16.5, -4);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Soft shade along the back of the cheek and jaw
      ctx.fillStyle = skinShadow;
      ctx.globalAlpha *= 0.42;
      ctx.beginPath();
      ctx.moveTo(-16.2, -6);
      ctx.bezierCurveTo(-15.6, 11, -6.6, 19.4 + jawDrop * 0.7, 4.8, 19.2 + jawDrop);
      ctx.bezierCurveTo(-4, 16.5 + jawDrop * 0.7, -10.4, 9, -11.6, -6);
      ctx.fill();
      ctx.globalAlpha /= 0.42;

      // Soft Warm Cheek Blush
      ctx.fillStyle = isFemale ? 'rgba(236, 72, 98, 0.2)' : 'rgba(200, 80, 40, 0.13)';
      ctx.beginPath();
      ctx.ellipse(-2.5, 4.5, 4.6, 2.6, 0, 0, Math.PI * 2);
      ctx.ellipse(14.2, 4.2, 3.0, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Sculpted 3/4 Nose Bridge & Tip
      ctx.strokeStyle = shadeColor(skinShadow, -14);
      ctx.lineWidth = isFemale ? 1 : 1.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(9.8, 1);
      ctx.quadraticCurveTo(12, 3.6, 11, 5);
      ctx.quadraticCurveTo(9.6, 6, 7.4, 5.1);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(8.9, -1.4);
      ctx.lineTo(9.5, 2.6);
      ctx.stroke();

      // Realistic Almond Eyes + Glossy Catchlights + Eyebrows (Glowing Spectral Eyes for Ghost!)
      if (isGhost) {
        ctx.save();
        [
          { x: 2.2, y: -2.2, rx: 3.8, ry: 2.9 },
          { x: 13.6, y: -2.2, rx: 3.5, ry: 2.8 },
        ].forEach((ep) => {
          ctx.fillStyle = '#090d16';
          ctx.beginPath();
          ctx.ellipse(ep.x, ep.y, ep.rx + 1.2, ep.ry + 1.1, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = colors.accent || '#22d3ee';
          ctx.shadowColor = colors.accent || '#22d3ee';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.ellipse(ep.x + 0.3, ep.y, ep.rx * 0.72, ep.ry * 0.72, 0, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      } else {
        drawRealisticEyes(ctx, isBlinking, expression, isFemale, colors.hair, skinShadow);
      }

      // Realistic Lip-Sync Mouth (shifts slightly with jawDrop!)
      ctx.save();
      ctx.translate(0, jawDrop * 0.45);
      drawRealisticMouthViseme(ctx, viseme, expression, isFemale);
      ctx.restore();

      // Elder subtle smile lines for Karim Chacha / Rahima Dadi / Abdul Dada
      if (
        charMeta?.id === 'karim-chacha' ||
        charMeta?.id === 'dadi' ||
        charMeta?.id === 'abdul-dada'
      ) {
        ctx.strokeStyle = 'rgba(120, 53, 15, 0.28)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(-1, 6);
        ctx.quadraticCurveTo(-3, 10, -2, 14);
        ctx.stroke();
      }

      // Front Hair Strands, Beard, Cap, Bindi, Earrings & Glasses
      drawFrontHairAndAccessories(ctx, charMeta, colors);
    });

    // Falling Teardrops when Crying!
    if (action === 'cry') {
      const tearY = (globalTime * 22) % 14;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(2.5, 2 + tearY, 1.8, 0, Math.PI * 2);
      ctx.arc(14.0, 2 + ((tearY + 7) % 14), 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Expressive Head Floating FX for Sleep (Zzz), Think (?), Shocked (!)
    if (action === 'sleep') {
      const zOff = (globalTime * 14) % 18;
      ctx.fillStyle = '#7dd3fc';
      ctx.font = 'bold 11px Inter, sans-serif';
      ctx.fillText('z', 18, -14 - zOff * 0.5);
      ctx.font = 'bold 14px Inter, sans-serif';
      ctx.fillText('Z', 26, -24 - zOff * 0.7);
    } else if (action === 'think') {
      const bobT = Math.sin(globalTime * 3) * 2.5;
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.beginPath();
      ctx.arc(24, -22 + bobT, 3, 0, Math.PI * 2);
      ctx.arc(33, -33 + bobT, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0284c7';
      ctx.font = 'bold 12px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('?', 33, -29 + bobT);
    } else if (action === 'shocked') {
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2.2;
      [[-20, -26, -26, -34], [0, -30, 0, -40], [20, -26, 26, -34]].forEach(([x1, y1, x2, y2]) => {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      });
    }
  }

  ctx.restore(); // end head

  // 7. Front Arm (Foreground layer with full anatomical hand, sleeve & held props!)
  drawSculptedArm(ctx, 5, -45, fArm1, fArm2, {
    sleeveType,
    sleeveColor: colors.top,
    sleeveTrimColor: outfit === 'saree' ? colors.accent : null,
    skinBase,
    skinShadow,
    isFemale,
    hasBangles,
    hasWatch,
    isBack: false,
    heldItem,
    globalTime,
  });

  // Clap Spark Lines when hands meet
  if (action === 'clap' && Math.abs(Math.sin(globalTime * 10.5)) < 0.35) {
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.8;
    [[24, -24, 30, -28], [25, -18, 32, -18], [24, -12, 30, -8]].forEach(([x1, y1, x2, y2]) => {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    });
  }

  ctx.restore(); // end torso
  ctx.restore(); // end actor transform

  // Studio Selection Frame
  if (isSelected) {
    ctx.save();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    const boxW = 76 * scale;
    const boxH = 156 * scale;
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
