// Professional Lifelike 2.5D Illustrated Vector Character Rig, Custom Sprite Importer & Auto Lip-Sync Engine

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

function shadeColor(hex, percent) {
  if (!hex || typeof hex !== 'string' || !hex.startsWith('#')) return hex || '#888888';
  let clean = hex.slice(1);
  if (clean.length === 3) {
    clean = clean
      .split('')
      .map((c) => c + c)
      .join('');
  }
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return hex;
  const amt = Math.round(2.55 * percent);
  const r = Math.min(255, Math.max(0, (num >> 16) + amt));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0x00ff) + amt));
  const b = Math.min(255, Math.max(0, (num & 0x0000ff) + amt));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

/**
 * Draws a tapered, shaded anatomical segment (e.g. upper arm, forearm, thigh, calf)
 */
function drawTaperedSegment(ctx, length, rTop, rBottom, fillStyle, strokeColor = null) {
  ctx.fillStyle = fillStyle;
  ctx.beginPath();
  ctx.arc(0, 0, rTop, Math.PI, 0);
  ctx.lineTo(rBottom, length);
  ctx.arc(0, length, rBottom, 0, Math.PI);
  ctx.closePath();
  ctx.fill();
  if (strokeColor) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
}

/**
 * Draws an articulated illustrated hand (palm + fingers + thumb)
 */
function drawIllustratedHand(ctx, skinBase, skinShadow, isFemale, hasBangles, accentColor) {
  ctx.save();

  // Optional Bangles (Churi) at wrist for traditional female characters
  if (hasBangles) {
    ctx.strokeStyle = accentColor || '#eab308';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-4.2, -2);
    ctx.lineTo(4.2, -2);
    ctx.stroke();
    ctx.strokeStyle = '#e11d48';
    ctx.beginPath();
    ctx.moveTo(-4, -4.5);
    ctx.lineTo(4, -4.5);
    ctx.stroke();
  }

  const scale = isFemale ? 0.92 : 1.0;
  ctx.scale(scale, scale);

  const grad = ctx.createLinearGradient(-5, 0, 6, 10);
  grad.addColorStop(0, skinBase);
  grad.addColorStop(1, skinShadow);

  // Palm + gracefully curved fingers
  ctx.fillStyle = grad;
  ctx.strokeStyle = shadeColor(skinShadow, -16);
  ctx.lineWidth = 0.8;

  ctx.beginPath();
  ctx.moveTo(-4, 0);
  ctx.quadraticCurveTo(-5.2, 6, -3.5, 11.5);
  ctx.quadraticCurveTo(-1, 13.5, 2.2, 12.2);
  ctx.quadraticCurveTo(4.8, 10.5, 4.5, 5.2);
  // Thumb bulge on forward side
  ctx.quadraticCurveTo(7.2, 5.8, 6.6, 2.8);
  ctx.quadraticCurveTo(5.2, 0.5, 3.6, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Subtle finger separation creases
  ctx.strokeStyle = shadeColor(skinShadow, -12);
  ctx.lineWidth = 0.65;
  ctx.beginPath();
  ctx.moveTo(-1.2, 7.5);
  ctx.lineTo(-1.0, 12.0);
  ctx.moveTo(1.2, 7.2);
  ctx.lineTo(1.4, 11.6);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws realistic footwear based on character outfit style
 */
function drawFootwear(ctx, shoeType, skinColor, primaryShoeColor, accentColor) {
  ctx.save();
  if (shoeType === 'sandals') {
    // Natural foot + traditional leather sandal/chappal straps
    ctx.fillStyle = skinColor;
    ctx.beginPath();
    ctx.ellipse(4.5, 2.5, 9.5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    // Sole
    ctx.fillStyle = '#451a03';
    ctx.beginPath();
    ctx.roundRect(-5.5, 4.2, 20.5, 3.2, 1.5);
    ctx.fill();
    // Leather straps
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-1, 1);
    ctx.quadraticCurveTo(3, -1.5, 6, 4.5);
    ctx.moveTo(4, 0.5);
    ctx.quadraticCurveTo(8, -0.5, 10.5, 4.5);
    ctx.stroke();
  } else if (shoeType === 'sneakers') {
    // Sporty sneaker with crisp white rubber midsole
    ctx.fillStyle = primaryShoeColor || '#1e293b';
    ctx.beginPath();
    ctx.moveTo(-5.5, -1);
    ctx.lineTo(5, -1.5);
    ctx.quadraticCurveTo(14.5, 0.5, 15.5, 5);
    ctx.lineTo(-5.5, 5);
    ctx.closePath();
    ctx.fill();
    // White sole
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-5.8, 4.5, 21.5, 2.8);
    // Accent stripe
    ctx.strokeStyle = accentColor || '#38bdf8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-1, 1.5);
    ctx.lineTo(8, 3.2);
    ctx.stroke();
  } else if (shoeType === 'school') {
    // White sock + polished black school shoe
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-4.2, -6.5, 8.4, 7);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(-5.2, -0.5);
    ctx.lineTo(4.5, -1);
    ctx.quadraticCurveTo(14, 0.5, 14.8, 5.5);
    ctx.lineTo(-5.2, 5.5);
    ctx.closePath();
    ctx.fill();
  } else {
    // Polished formal / leather shoe with subtle heel
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.moveTo(-5.5, -1);
    ctx.lineTo(5, -1.2);
    ctx.quadraticCurveTo(15.5, 1, 16.5, 5.2);
    ctx.lineTo(-5.5, 5.2);
    ctx.closePath();
    ctx.fill();
    // Subtle leather shine
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(4, 1);
    ctx.quadraticCurveTo(10, 1.5, 13, 3.2);
    ctx.stroke();
  }
  ctx.restore();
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
  const topCloth = isBack ? shadeColor(sleeveColor, -15) : sleeveColor;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang1);

  const rShoulder = isFemale ? 5.6 : 6.6;
  const rElbow = isFemale ? 4.6 : 5.3;
  const rWrist = isFemale ? 3.5 : 4.2;

  // Upper Arm base
  const upperGrad = ctx.createLinearGradient(-rShoulder, 0, rShoulder, 0);
  upperGrad.addColorStop(0, shadeColor(armSkin, 6));
  upperGrad.addColorStop(1, armSkinDark);

  if (sleeveType === 'full') {
    const clothGrad = ctx.createLinearGradient(-rShoulder, 0, rShoulder, 0);
    clothGrad.addColorStop(0, shadeColor(topCloth, 10));
    clothGrad.addColorStop(1, shadeColor(topCloth, -16));
    drawTaperedSegment(ctx, len1, rShoulder, rElbow, clothGrad, shadeColor(topCloth, -26));
  } else if (sleeveType === 'sleeveless') {
    drawTaperedSegment(ctx, len1, rShoulder * 0.92, rElbow, upperGrad, armSkinDark);
  } else {
    // Skin first, then tailored short/half sleeve cap over upper arm
    drawTaperedSegment(ctx, len1, rShoulder * 0.92, rElbow, upperGrad, armSkinDark);
    const sleeveLen = sleeveType === 'three-quarter' ? len1 * 0.95 : len1 * 0.62;
    const clothGrad = ctx.createLinearGradient(-rShoulder, 0, rShoulder, 0);
    clothGrad.addColorStop(0, shadeColor(topCloth, 10));
    clothGrad.addColorStop(1, shadeColor(topCloth, -16));
    drawTaperedSegment(ctx, sleeveLen, rShoulder + 0.6, rElbow + 0.6, clothGrad, shadeColor(topCloth, -26));
    if (sleeveTrimColor) {
      ctx.fillStyle = sleeveTrimColor;
      ctx.fillRect(-rElbow - 0.6, sleeveLen - 2.5, (rElbow + 0.6) * 2, 2.6);
    }
  }

  // Forearm
  ctx.translate(0, len1);
  ctx.rotate(ang2);

  if (sleeveType === 'full') {
    const clothGrad = ctx.createLinearGradient(-rElbow, 0, rElbow, 0);
    clothGrad.addColorStop(0, shadeColor(topCloth, 8));
    clothGrad.addColorStop(1, shadeColor(topCloth, -18));
    drawTaperedSegment(ctx, len2 - 2, rElbow, rWrist + 0.5, clothGrad, shadeColor(topCloth, -26));
    // Crisp shirt cuff
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-rWrist - 0.4, len2 - 4.5, (rWrist + 0.4) * 2, 3.2);
  } else {
    const foreGrad = ctx.createLinearGradient(-rElbow, 0, rElbow, 0);
    foreGrad.addColorStop(0, shadeColor(armSkin, 5));
    foreGrad.addColorStop(1, armSkinDark);
    drawTaperedSegment(ctx, len2, rElbow, rWrist, foreGrad, armSkinDark);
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

  const thighGrad = ctx.createLinearGradient(-rThigh, 0, rThigh, 0);
  thighGrad.addColorStop(0, shadeColor(pCol, 10));
  thighGrad.addColorStop(1, shadeColor(pCol, -18));
  drawTaperedSegment(ctx, len1, rThigh, rKnee, thighGrad, shadeColor(pCol, -28));

  ctx.translate(0, len1);
  // Smooth anatomical rounded knee joint cap so bent knees in sitting/running never notch
  ctx.fillStyle = shadeColor(pCol, -4);
  ctx.beginPath();
  ctx.arc(0, 0, rKnee * 0.96, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(ang2);

  if (pantsType === 'shorts-skirt') {
    const calfGrad = ctx.createLinearGradient(-rKnee, 0, rKnee, 0);
    calfGrad.addColorStop(0, legSkin);
    calfGrad.addColorStop(1, legSkinDark);
    drawTaperedSegment(ctx, len2, rKnee * 0.92, rAnkle * 0.9, calfGrad, legSkinDark);
  } else {
    const calfGrad = ctx.createLinearGradient(-rKnee, 0, rKnee, 0);
    calfGrad.addColorStop(0, shadeColor(pCol, 8));
    calfGrad.addColorStop(1, shadeColor(pCol, -20));
    const ankleW = pantsType === 'salwar' ? rAnkle + 1.4 : rAnkle + 0.6;
    drawTaperedSegment(ctx, len2 - 1, rKnee, ankleW, calfGrad, shadeColor(pCol, -28));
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
      ctx.moveTo(-5.0, 1.2);
      ctx.quadraticCurveTo(-1.5, 0.4, 0, 1.3);
      ctx.quadraticCurveTo(1.8, 0.4, 5.2, 1.0);
      ctx.stroke();
    }
  }

  ctx.restore();
}

/**
 * Draws detailed almond eyes with sclera, iris gradient, pupil, catchlight & eyelashes
 */
function drawRealisticEyes(ctx, isBlinking, expression, isFemale, hairColor) {
  const eyePositions = [
    { x: 2.2, y: -2.2, rx: 3.6, ry: 2.6 },
    { x: 13.6, y: -2.2, rx: 3.3, ry: 2.5 },
  ];

  eyePositions.forEach((ep, idx) => {
    ctx.save();
    ctx.translate(ep.x, ep.y);

    if (isBlinking) {
      ctx.strokeStyle = '#1e1b18';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-ep.rx, 0.4);
      ctx.quadraticCurveTo(0, 1.8, ep.rx, 0.2);
      ctx.stroke();
    } else {
      const ry = expression === 'surprised' ? ep.ry * 1.25 : ep.ry;

      // White Sclera almond shape
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(0, 0, ep.rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rich Warm Brown/Dark Iris
      ctx.fillStyle = '#3b2219';
      ctx.beginPath();
      ctx.arc(0.5, 0.1, ry * 0.82, 0, Math.PI * 2);
      ctx.fill();

      // Deep Pupil
      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.arc(0.6, 0.1, ry * 0.44, 0, Math.PI * 2);
      ctx.fill();

      // Primary & secondary glossy catchlights (makes eyes look alive!)
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(1.2, -0.7, 0.85, 0, Math.PI * 2);
      ctx.arc(-0.2, 0.8, 0.42, 0, Math.PI * 2);
      ctx.fill();

      // Defined upper eyelid lash crease
      ctx.strokeStyle = '#181311';
      ctx.lineWidth = isFemale ? 1.8 : 1.35;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-ep.rx - 0.3, 0.2);
      ctx.quadraticCurveTo(0, -ry - 1.1, ep.rx + 0.4, 0.1);
      ctx.stroke();

      // Delicate outer eyelash flick for female characters
      if (isFemale && idx === 0) {
        ctx.beginPath();
        ctx.moveTo(-ep.rx, 0.1);
        ctx.lineTo(-ep.rx - 1.7, -1.2);
        ctx.stroke();
      }
    }
    ctx.restore();
  });

  // Expressive Contoured Eyebrows
  ctx.save();
  ctx.strokeStyle = shadeColor(hairColor || '#1c1917', -5);
  ctx.lineWidth = isFemale ? 1.8 : 2.3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (expression === 'angry') {
    ctx.moveTo(-1.8, -8.8);
    ctx.quadraticCurveTo(2.5, -7.2, 6.2, -6.0);
    ctx.moveTo(17.0, -8.8);
    ctx.quadraticCurveTo(13.5, -7.2, 10.4, -6.0);
  } else if (expression === 'sad') {
    ctx.moveTo(-1.8, -6.2);
    ctx.quadraticCurveTo(2.2, -8.5, 6.0, -8.8);
    ctx.moveTo(10.5, -8.8);
    ctx.quadraticCurveTo(14.0, -8.5, 17.0, -6.2);
  } else if (expression === 'surprised') {
    ctx.moveTo(-1.8, -9.8);
    ctx.quadraticCurveTo(2.2, -12.6, 6.2, -9.8);
    ctx.moveTo(10.4, -9.8);
    ctx.quadraticCurveTo(13.8, -12.6, 17.0, -9.8);
  } else {
    ctx.moveTo(-1.8, -7.8);
    ctx.quadraticCurveTo(2.2, -9.6, 6.2, -8.0);
    ctx.moveTo(10.4, -8.0);
    ctx.quadraticCurveTo(14.0, -9.6, 17.0, -7.8);
  }
  ctx.stroke();
  ctx.restore();
}

function drawBackHairLayer(ctx, charMeta, colors, globalTime) {
  const hairColor = colors.hair || '#1c1917';
  const hairDark = shadeColor(hairColor, -18);
  const style = charMeta?.hairStyle || 'short-wave';
  const sway = Math.sin(globalTime * 2.5) * 1.6;

  ctx.save();
  if (style === 'bun-flower' || style === 'neat-bun' || style === 'elder-bun') {
    // Low sculpted chignon/khopa bun behind head
    const grad = ctx.createRadialGradient(-20, 2, 2, -20, 2, 13);
    grad.addColorStop(0, shadeColor(hairColor, 12));
    grad.addColorStop(1, hairDark);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(-20, 2, 11.5, 0, Math.PI * 2);
    ctx.fill();

    if (style === 'bun-flower') {
      // Floral garland / Gajra around bun
      const flowerCol = colors.accent || '#facc15';
      [-8, -3, 2, 7].forEach((fy, idx) => {
        ctx.fillStyle = idx % 2 === 0 ? flowerCol : '#f43f5e';
        ctx.beginPath();
        ctx.arc(-14, fy, 3.3, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  } else if (style === 'long-side') {
    // Flowing layered long hair behind shoulders
    const grad = ctx.createLinearGradient(-24, -14, -6, 36);
    grad.addColorStop(0, hairColor);
    grad.addColorStop(1, hairDark);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-18, -14);
    ctx.quadraticCurveTo(-28 + sway, 10, -21 + sway * 1.4, 38);
    ctx.quadraticCurveTo(-11, 42, -4, 34);
    ctx.lineTo(0, -10);
    ctx.closePath();
    ctx.fill();
  } else if (style === 'pigtails') {
    // Twin dynamic pigtails
    ctx.fillStyle = hairDark;
    ctx.beginPath();
    ctx.moveTo(-18, -1);
    ctx.quadraticCurveTo(-30 + sway, 6, -26 + sway, 22);
    ctx.quadraticCurveTo(-18, 20, -16, 4);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.quadraticCurveTo(24 + sway, 7, 20 + sway, 20);
    ctx.quadraticCurveTo(14, 18, 12, 4);
    ctx.closePath();
    ctx.fill();

    // Hair ribbons
    ctx.fillStyle = colors.accent || '#facc15';
    ctx.beginPath();
    ctx.arc(-19, 0, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFrontHairAndAccessories(ctx, charMeta, colors) {
  const hairColor = colors.hair || '#1c1917';
  const hairHighlight = shadeColor(hairColor, 22);
  const style = charMeta?.hairStyle || 'short-wave';
  const accessory = charMeta?.accessory || 'none';
  const isFemale = charMeta?.gender === 'female';

  ctx.save();

  if (style === 'beard-cap') {
    // Full sculpted elder beard & moustache
    const beardGrad = ctx.createLinearGradient(0, 4, 0, 24);
    beardGrad.addColorStop(0, hairColor);
    beardGrad.addColorStop(1, shadeColor(hairColor, -15));
    ctx.fillStyle = beardGrad;
    ctx.beginPath();
    ctx.moveTo(-14, 2);
    ctx.quadraticCurveTo(-13, 21, 2, 24);
    ctx.quadraticCurveTo(17, 22, 16, 7);
    ctx.lineTo(13, 7);
    ctx.quadraticCurveTo(6, 15, -4, 9);
    ctx.lineTo(-10, 0);
    ctx.closePath();
    ctx.fill();

    // Moustache above upper lip
    ctx.fillStyle = shadeColor(hairColor, -10);
    ctx.beginPath();
    ctx.moveTo(-1, 8.5);
    ctx.quadraticCurveTo(5, 6.2, 11.5, 8.8);
    ctx.quadraticCurveTo(5, 10.2, -1, 8.5);
    ctx.fill();

    // Side hair tuft + Traditional Embroidered Prayer Cap (Tupi)
    ctx.fillStyle = hairColor;
    ctx.fillRect(-17, -9, 5, 11);

    const capGrad = ctx.createLinearGradient(-18, -24, 16, -10);
    capGrad.addColorStop(0, '#ffffff');
    capGrad.addColorStop(1, '#e2e8f0');
    ctx.fillStyle = capGrad;
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-19, -9);
    ctx.quadraticCurveTo(-18, -26, 0, -26);
    ctx.quadraticCurveTo(18, -26, 18, -9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle geometric embroidery band on Tupi
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-18, -13);
    ctx.lineTo(17, -13);
    ctx.stroke();
  } else if (style === 'police-cap') {
    // Neat side hair + Police Officer Peaked Cap with Golden Badge
    ctx.fillStyle = hairColor;
    ctx.fillRect(-17.5, -10, 5.5, 13);

    // Moustache
    ctx.fillStyle = hairColor;
    ctx.beginPath();
    ctx.moveTo(1, 8.6);
    ctx.quadraticCurveTo(6.2, 6.6, 11.8, 8.8);
    ctx.quadraticCurveTo(6.2, 10.0, 1, 8.6);
    ctx.fill();

    // Cap Crown
    ctx.fillStyle = colors.top || '#1e3a5f';
    ctx.beginPath();
    ctx.moveTo(-19, -11);
    ctx.lineTo(-22, -23);
    ctx.quadraticCurveTo(0, -29, 20, -22);
    ctx.lineTo(17, -11);
    ctx.closePath();
    ctx.fill();

    // Cap Band & Glossy Black Visor Brim
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-18.5, -14, 36, 4);
    ctx.beginPath();
    ctx.moveTo(4, -11);
    ctx.quadraticCurveTo(22, -11, 24, -6.5);
    ctx.quadraticCurveTo(13, -7.5, 2, -10);
    ctx.closePath();
    ctx.fill();

    // Golden Police Emblem on Cap
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(8, -18, 2.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 'modern-spike') {
    // Stylish layered youth hair with side taper & sheen
    ctx.fillStyle = hairColor;
    ctx.beginPath();
    ctx.moveTo(-18, 2);
    ctx.lineTo(-20, -10);
    ctx.quadraticCurveTo(-18, -25, -4, -25);
    ctx.lineTo(3, -29);
    ctx.lineTo(8, -25);
    ctx.lineTo(17, -27);
    ctx.quadraticCurveTo(21, -18, 17, -11);
    ctx.quadraticCurveTo(6, -15, -7, -12);
    ctx.quadraticCurveTo(-12, -5, -13, 3);
    ctx.closePath();
    ctx.fill();

    // Glossy hair highlight arc
    ctx.strokeStyle = hairHighlight;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-10, -20);
    ctx.quadraticCurveTo(0, -23, 10, -20);
    ctx.stroke();
  } else if (isFemale) {
    // Graceful parted female hairline sweeping across forehead & temple
    ctx.fillStyle = hairColor;
    ctx.beginPath();
    ctx.moveTo(-18, 4);
    ctx.quadraticCurveTo(-22, -14, -8, -22);
    ctx.quadraticCurveTo(6, -26, 17, -15);
    ctx.quadraticCurveTo(18, -11, 16, -9);
    ctx.quadraticCurveTo(7, -16, -3, -14);
    ctx.quadraticCurveTo(-11, -10, -14, 3);
    ctx.closePath();
    ctx.fill();

    // Hair sheen highlight
    ctx.strokeStyle = hairHighlight;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-11, -17);
    ctx.quadraticCurveTo(-1, -21, 9, -16);
    ctx.stroke();
  } else {
    // Tailored classic side-parted male hair with neat sideburn
    ctx.fillStyle = hairColor;
    ctx.beginPath();
    ctx.moveTo(-18, 3);
    ctx.quadraticCurveTo(-21, -15, -8, -23);
    ctx.quadraticCurveTo(7, -26, 18, -15);
    ctx.quadraticCurveTo(18, -10, 15, -10);
    ctx.quadraticCurveTo(5, -16, -6, -13);
    ctx.quadraticCurveTo(-12, -7, -13, 3);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = hairHighlight;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-9, -19);
    ctx.quadraticCurveTo(2, -22, 11, -17);
    ctx.stroke();
  }

  // Bindi / Tip on forehead for traditional saree characters
  if (accessory === 'bindi' || charMeta?.id === 'rima' || charMeta?.id === 'shila-apa') {
    ctx.fillStyle = charMeta?.id === 'shila-apa' ? '#0284c7' : '#e11d48';
    ctx.beginPath();
    ctx.arc(8.6, -7.2, 1.7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Golden Earring (Kaner Dul / Jhumka) on visible ear for female characters
  if (isFemale) {
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.arc(-13.5, 4.5, 2.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-13.5, 6.2);
    ctx.lineTo(-15.5, 9.5);
    ctx.lineTo(-11.5, 9.5);
    ctx.closePath();
    ctx.fill();
  }

  // Realistic Spectacles with lens tint & temple arm
  if (accessory === 'glasses') {
    ctx.save();
    ctx.fillStyle = 'rgba(224, 242, 254, 0.22)';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    ctx.roundRect(-2.4, -5.8, 9.2, 7.2, 2.5);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(9.2, -5.8, 8.4, 7.2, 2.5);
    ctx.fill();
    ctx.stroke();

    // Bridge & temple stem to ear
    ctx.beginPath();
    ctx.moveTo(6.8, -2.5);
    ctx.lineTo(9.2, -2.5);
    ctx.moveTo(-2.4, -2.8);
    ctx.lineTo(-13.5, -1.0);
    ctx.stroke();
    ctx.restore();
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
    const shadowGrad = ctx.createRadialGradient(shCenterX, 4, 3, shCenterX, 4, 33 * scale);
    shadowGrad.addColorStop(0, 'rgba(15, 23, 42, 0.36)');
    shadowGrad.addColorStop(0.65, 'rgba(15, 23, 42, 0.16)');
    shadowGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = shadowGrad;
    ctx.beginPath();
    ctx.ellipse(shCenterX, 4, (isSeated ? 36 : 31) * scale, 7.5 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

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
      const skirtGrad = ctx.createLinearGradient(-16, -54, 18, -54);
      skirtGrad.addColorStop(0, shadeColor(colors.bottom, -14));
      skirtGrad.addColorStop(0.5, shadeColor(colors.bottom, 8));
      skirtGrad.addColorStop(1, shadeColor(colors.bottom, -16));

      ctx.fillStyle = skirtGrad;
      ctx.beginPath();
      ctx.moveTo(-14.5, -54);
      ctx.lineTo(14.5, -54);
      ctx.lineTo(16.5 + stride, -7);
      ctx.lineTo(-15.5 - stride * 0.6, -7);
      ctx.closePath();
      ctx.fill();

      // Realistic vertical pleat folds (Kuchi) or Lungi check lines
      ctx.strokeStyle = shadeColor(colors.bottom, -24);
      ctx.lineWidth = 0.9;
      [-6, -1, 4, 9].forEach((px) => {
        ctx.beginPath();
        ctx.moveTo(px * 0.7, -53);
        ctx.lineTo(px + stride * 0.25, -8);
        ctx.stroke();
      });

      if (outfit === 'lungi-fatua' || outfit === 'lungi-vest') {
        // Subtle horizontal lungi check pattern + waist knot
        ctx.strokeStyle = 'rgba(255,255,255,0.16)';
        [-40, -28, -18].forEach((hy) => {
          ctx.beginPath();
          ctx.moveTo(-14, hy);
          ctx.lineTo(15, hy);
          ctx.stroke();
        });
      }

      // Ornamental lower border (Paar)
      ctx.fillStyle = colors.accent || '#facc15';
      ctx.fillRect(-15.2 - stride * 0.5, -12.5, 31.5 + stride * 1.4, 5.2);
    }
  } else if (!isGhost && outfit === 'uniform-girl') {
    // Pleated school skirt (standing or draped across lap when seated)
    ctx.fillStyle = colors.top;
    ctx.beginPath();
    if (isSeated) {
      ctx.moveTo(-13.5, -54);
      ctx.lineTo(25.5, -52);
      ctx.lineTo(27.5, -40);
      ctx.lineTo(-12.5, -43);
    } else {
      ctx.moveTo(-14, -54);
      ctx.lineTo(14, -54);
      ctx.lineTo(18, -26);
      ctx.lineTo(-18, -26);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = shadeColor(colors.top, -24);
    ctx.lineWidth = 1;
    if (!isSeated) {
      [-8, 0, 8].forEach((px) => {
        ctx.beginPath();
        ctx.moveTo(px * 0.7, -53);
        ctx.lineTo(px * 1.1, -26);
        ctx.stroke();
      });
    }
  }

  // 5. Torso & Tailored Upper Clothing (with subtle natural breathing!)
  ctx.save();
  ctx.translate(0, -52 + torsoBreathY);
  ctx.rotate(torsoLean);

  const torsoGrad = ctx.createLinearGradient(-17, -50, 17, -50);
  torsoGrad.addColorStop(0, shadeColor(colors.top, -10));
  torsoGrad.addColorStop(0.45, shadeColor(colors.top, 10));
  torsoGrad.addColorStop(1, shadeColor(colors.top, -18));

  ctx.fillStyle = torsoGrad;
  ctx.beginPath();
  if (isFemale) {
    // Graceful tailored female silhouette
    ctx.moveTo(-13.5, -50);
    ctx.quadraticCurveTo(0, -53, 13.5, -50);
    ctx.quadraticCurveTo(16.5, -36, 13.2, -20);
    ctx.lineTo(14.5, 2);
    ctx.lineTo(-14.5, 2);
    ctx.lineTo(-13.2, -20);
    ctx.quadraticCurveTo(-16.5, -36, -13.5, -50);
  } else {
    // Structured anatomical male torso (shoulders tapering to waist)
    ctx.moveTo(-16.5, -50);
    ctx.quadraticCurveTo(0, -53, 16.5, -50);
    ctx.lineTo(14.2, 2);
    ctx.lineTo(-14.2, 2);
  }
  ctx.closePath();
  ctx.fill();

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
    ctx.fillStyle = torsoGrad;
    ctx.beginPath();
    if (isSeated) {
      ctx.moveTo(-14.5, 0);
      ctx.lineTo(14.5, 0);
      ctx.lineTo(28.5, 4);
      ctx.lineTo(26.5, 13);
      ctx.lineTo(-12.5, 9);
    } else {
      ctx.moveTo(-14.5, 0);
      ctx.lineTo(14.5, 0);
      ctx.lineTo(17, 25);
      ctx.lineTo(-17, 25);
    }
    ctx.closePath();
    ctx.fill();

    // Neckline embroidery & hem trim
    ctx.strokeStyle = colors.accent || '#fef08a';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(1, -47, 7, 0.15, Math.PI - 0.15);
    ctx.stroke();
    if (!isSeated) {
      ctx.fillStyle = colors.accent || '#fef08a';
      ctx.fillRect(-17, 22, 34, 3);
    }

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

    // Notched Jacket Lapels
    ctx.strokeStyle = shadeColor(colors.top, -28);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-6.8, -50);
    ctx.lineTo(-10, -37);
    ctx.lineTo(1, -23);
    ctx.lineTo(10.5, -37);
    ctx.lineTo(7.5, -50);
    ctx.stroke();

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
    ctx.fillStyle = torsoGrad;
    ctx.beginPath();
    if (isSeated) {
      ctx.moveTo(-14.5, 0);
      ctx.lineTo(14.5, 0);
      ctx.lineTo(27.5, 4);
      ctx.lineTo(25.5, 12);
      ctx.lineTo(-12.5, 8);
    } else {
      ctx.moveTo(-14.5, 0);
      ctx.lineTo(14.5, 0);
      ctx.lineTo(16.5, 22);
      ctx.lineTo(-16.5, 22);
    }
    ctx.closePath();
    ctx.fill();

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
    ctx.fillStyle = torsoGrad;
    ctx.beginPath();
    if (isSeated) {
      ctx.moveTo(-14.5, 0);
      ctx.lineTo(14.5, 0);
      ctx.lineTo(28.0, 4);
      ctx.lineTo(26.0, 12.5);
      ctx.lineTo(-12.5, 8.5);
    } else {
      ctx.moveTo(-14.5, 0);
      ctx.lineTo(14.5, 0);
      ctx.lineTo(16.5, 24);
      ctx.lineTo(-16.5, 24);
    }
    ctx.closePath();
    ctx.fill();

    // Embroidered Mandarin Collar & Chest Placket
    ctx.strokeStyle = colors.accent || '#facc15';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(1.5, -49);
    ctx.lineTo(1.5, -24);
    ctx.stroke();
    if (!isSeated) {
      ctx.fillStyle = colors.accent || '#facc15';
      ctx.fillRect(-16.5, 21.5, 33, 2.5);
    }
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
    // Casual Crew/Collar Ribbing & Subtle Center Seam
    ctx.strokeStyle = shadeColor(colors.top, -25);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(1, -49, 7, 0.1, Math.PI - 0.1);
    ctx.stroke();
  }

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

    // Neck with realistic under-chin shadow
    const neckW = isFemale ? 8.6 : 10.6;
    ctx.fillStyle = skinBase;
    ctx.beginPath();
    ctx.roundRect(-neckW / 2, -9, neckW, 13, 3);
    ctx.fill();
    ctx.fillStyle = skinShadow;
    ctx.beginPath();
    ctx.ellipse(1, -6, neckW * 0.48, 3.2, 0, 0, Math.PI);
    ctx.fill();

    // Move to Head Center
    ctx.translate(0, -24);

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
    ctx.lineWidth = 0.85;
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

    // Soft Warm Cheek Blush / Contour
    ctx.fillStyle = isFemale ? 'rgba(244, 63, 94, 0.14)' : 'rgba(180, 83, 9, 0.08)';
    ctx.beginPath();
    ctx.ellipse(-2.5, 4.5, 4.6, 2.6, 0, 0, Math.PI * 2);
    ctx.ellipse(14.2, 4.2, 3.0, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sculpted 3/4 Nose Bridge & Tip
    ctx.strokeStyle = shadeColor(skinShadow, -14);
    ctx.lineWidth = 1.35;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(8.8, -3.5);
    ctx.quadraticCurveTo(11.6, 2.2, 11.4, 4.4);
    ctx.quadraticCurveTo(10.0, 5.8, 7.6, 5.2);
    ctx.stroke();

    // Realistic Almond Eyes + Glossy Catchlights + Eyebrows (Glowing Spectral Eyes for Ghost!)
    const isBlinking = action === 'sleep' || (globalTime * 10) % 39 < 1.3;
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
      drawRealisticEyes(ctx, isBlinking, expression, isFemale, colors.hair);
    }

    // Falling Teardrops when Crying!
    if (action === 'cry') {
      const tearY = (globalTime * 22) % 14;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(2.5, 2 + tearY, 1.8, 0, Math.PI * 2);
      ctx.arc(14.0, 2 + ((tearY + 7) % 14), 1.6, 0, Math.PI * 2);
      ctx.fill();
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
