// Character drawing parts: limbs, hands, shoes, clothing volume, face and hair.
// Light comes from the front (the +x side the character faces).

const TAU = Math.PI * 2;

export function shadeColor(hex, percent) {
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

/** Side-lit gradient: shaded back edge, lit front edge. */
export function volume(ctx, x0, x1, color) {
  const g = ctx.createLinearGradient(x0, 0, x1, 0);
  g.addColorStop(0, shadeColor(color, -17));
  g.addColorStop(0.42, color);
  g.addColorStop(0.82, shadeColor(color, 8));
  g.addColorStop(1, shadeColor(color, 2));
  return g;
}

/** Limb segment. Only its sides are outlined, so bent joints show no seam. */
export function drawTaperedSegment(ctx, length, rTop, rBottom, fillStyle, strokeColor = null, bulge = 0.7) {
  const mid = length * 0.38;
  const rMid = (rTop + rBottom) / 2 + bulge;
  ctx.fillStyle = fillStyle;
  ctx.beginPath();
  ctx.arc(0, 0, rTop, Math.PI, 0);
  ctx.quadraticCurveTo(rMid + 0.3, mid, rBottom, length);
  ctx.arc(0, length, rBottom, 0, Math.PI);
  ctx.quadraticCurveTo(-rMid - 0.3, mid, -rTop, 0);
  ctx.fill();
  if (strokeColor) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(rTop, 1);
    ctx.quadraticCurveTo(rMid + 0.3, mid, rBottom, length);
    ctx.moveTo(-rTop, 1);
    ctx.quadraticCurveTo(-rMid - 0.3, mid, -rBottom, length);
    ctx.stroke();
  }
}

export function drawIllustratedHand(ctx, skinBase, skinShadow, isFemale, hasBangles, accentColor) {
  ctx.save();
  if (hasBangles) {
    ctx.lineWidth = 1.5;
    [[accentColor || '#eab308', -1.6], ['#c81e4a', -3.4], [accentColor || '#eab308', -5.2]].forEach(([col, y]) => {
      ctx.strokeStyle = col;
      ctx.beginPath();
      ctx.moveTo(-4.1, y);
      ctx.quadraticCurveTo(0, y + 1.5, 4.1, y);
      ctx.stroke();
    });
  }
  const s = isFemale ? 0.9 : 1.02;
  ctx.scale(s, s);
  const line = shadeColor(skinShadow, -20);
  ctx.strokeStyle = line;
  ctx.lineWidth = 0.8;
  ctx.lineJoin = 'round';

  // Palm and relaxed fingers with separate tips
  ctx.fillStyle = skinBase;
  ctx.beginPath();
  ctx.moveTo(-3.8, -1);
  ctx.bezierCurveTo(-5.2, 2.5, -5.2, 5.5, -4.3, 9);
  ctx.quadraticCurveTo(-3.9, 11.6, -2.5, 11.2);
  ctx.quadraticCurveTo(-2, 13.4, -0.5, 12.9);
  ctx.quadraticCurveTo(0.5, 14, 1.7, 12.7);
  ctx.quadraticCurveTo(3.4, 12.8, 3.7, 10.6);
  ctx.quadraticCurveTo(4.9, 6.5, 3.9, -1);
  ctx.fill();
  ctx.stroke();
  // Shaded heel of the hand
  ctx.fillStyle = skinShadow;
  ctx.globalAlpha *= 0.45;
  ctx.beginPath();
  ctx.moveTo(-3.8, -1);
  ctx.bezierCurveTo(-5.2, 2.5, -5.2, 5.5, -4.3, 9);
  ctx.quadraticCurveTo(-2.2, 5, -1.6, -1);
  ctx.fill();
  ctx.globalAlpha /= 0.45;
  // Finger creases
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(-2.5, 7.6);
  ctx.lineTo(-2.4, 11);
  ctx.moveTo(-0.5, 7.4);
  ctx.lineTo(-0.4, 12.6);
  ctx.moveTo(1.6, 7.6);
  ctx.lineTo(1.7, 12.4);
  ctx.stroke();
  // Thumb
  ctx.fillStyle = skinBase;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(2.8, 0.4);
  ctx.quadraticCurveTo(7, 2.2, 6.9, 6.4);
  ctx.quadraticCurveTo(6.2, 8.4, 5, 6.8);
  ctx.quadraticCurveTo(4.4, 4.6, 2.6, 4);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawFootwear(ctx, shoeType, skinColor, primaryShoeColor, accentColor) {
  ctx.save();
  ctx.lineJoin = 'round';
  const upper = (col, outline, toe = 17) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(-6, 5.4);
    ctx.quadraticCurveTo(-7.2, 0.5, -5.2, -4);
    ctx.lineTo(4.6, -4);
    ctx.quadraticCurveTo(6.5, -0.6, 11.5, 0.4);
    ctx.quadraticCurveTo(toe, 1.6, toe, 5.4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 0.9;
    ctx.stroke();
  };
  const sole = (col, h, toe = 17.6) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.roundRect(-6.8, 7.4 - h, toe + 6.8, h, 1.3);
    ctx.fill();
  };
  if (shoeType === 'sandals') {
    ctx.fillStyle = skinColor;
    ctx.strokeStyle = shadeColor(skinColor, -30);
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-4.4, -5);
    ctx.quadraticCurveTo(-7, 1, -5.6, 5);
    ctx.lineTo(14, 5);
    ctx.quadraticCurveTo(16.4, 2.4, 12.4, 1.2);
    ctx.quadraticCurveTo(6.2, 0, 4.2, -5);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(11, 5);
    ctx.lineTo(11.4, 2.8);
    ctx.moveTo(13, 5);
    ctx.lineTo(13.2, 3.2);
    ctx.stroke();
    sole('#4b2a17', 2.7, 17);
    ctx.strokeStyle = '#7a4526';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(1.6, 5);
    ctx.quadraticCurveTo(4, -0.4, 9.6, 4.8);
    ctx.moveTo(-5.4, 0.6);
    ctx.quadraticCurveTo(0, 1.4, 3.2, 1.6);
    ctx.stroke();
  } else if (shoeType === 'sneakers') {
    const c = primaryShoeColor || '#1e293b';
    upper(c, shadeColor(c, -22));
    ctx.fillStyle = '#f1f5f9';
    ctx.beginPath();
    ctx.moveTo(11.8, 0.6);
    ctx.quadraticCurveTo(17, 1.8, 17, 5.4);
    ctx.lineTo(11, 5.4);
    ctx.quadraticCurveTo(9.8, 3, 11.8, 0.6);
    ctx.fill();
    ctx.strokeStyle = accentColor || '#38bdf8';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-3.4, 3.6);
    ctx.quadraticCurveTo(2, 4.6, 5.4, 0.4);
    ctx.stroke();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(4.6, -2);
    ctx.lineTo(7.4, -2.6);
    ctx.moveTo(6.6, -0.4);
    ctx.lineTo(9.4, -1);
    ctx.stroke();
    sole('#f8fafc', 3, 18);
    ctx.fillStyle = 'rgba(100,116,139,0.55)';
    ctx.fillRect(-6, 6.4, 23, 1);
  } else {
    if (shoeType === 'school') {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-4.8, -10, 9.4, 7.5);
      ctx.fillStyle = 'rgba(100,116,139,0.32)';
      ctx.fillRect(-4.8, -10, 3, 7.5);
    }
    upper('#23202a', '#0c0a10');
    sole('#0b0a0f', 2.2);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(8, 1.6);
    ctx.quadraticCurveTo(12.4, 1.9, 14.6, 3.4);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.17)';
    ctx.beginPath();
    ctx.moveTo(5.4, 0.6);
    ctx.quadraticCurveTo(4, 3, 4.6, 5);
    ctx.stroke();
  }
  ctx.restore();
}

/* --------------------------------- Clothing ------------------------------- */

/** Torso silhouette in torso space: shoulders near y -50, hips at y 2. */
export function traceTorso(ctx, isFemale) {
  if (isFemale) {
    ctx.moveTo(-5, -53);
    ctx.quadraticCurveTo(-12.4, -51.5, -13.2, -45);
    ctx.bezierCurveTo(-13.8, -36, -13, -30, -10.6, -17);
    ctx.quadraticCurveTo(-11.6, -7, -13.6, 2);
    ctx.lineTo(13.6, 2);
    ctx.quadraticCurveTo(11.8, -7, 11, -17);
    ctx.bezierCurveTo(15.2, -27, 15.6, -36, 12.8, -45);
    ctx.quadraticCurveTo(12, -51.5, 5.4, -53);
  } else {
    ctx.moveTo(-6, -53);
    ctx.quadraticCurveTo(-15.4, -51.5, -16.2, -44);
    ctx.bezierCurveTo(-16.4, -32, -12.4, -20, -13.4, 2);
    ctx.lineTo(13.8, 2);
    ctx.bezierCurveTo(12.6, -18, 16.8, -30, 15.8, -44);
    ctx.quadraticCurveTo(15, -51.5, 6.4, -53);
  }
  ctx.closePath();
}

/** Folds, side shade, chin shadow and outline over the finished torso. */
export function finishTorso(ctx, isFemale, color, longGarment = false) {
  const side = isFemale ? 13.4 : 16;
  ctx.save();
  ctx.beginPath();
  traceTorso(ctx, isFemale);
  ctx.clip();
  ctx.fillStyle = 'rgba(20,16,45,0.17)';
  ctx.beginPath();
  ctx.moveTo(-side - 2, -52);
  ctx.quadraticCurveTo(-side + 6, -26, -side + 7, 3);
  ctx.lineTo(-side - 6, 3);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(1.5, -51, 10.5, 5.4, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(20,16,45,0.1)';
  ctx.beginPath();
  // Soft creases pulled from the armpit and the waist
  ctx.moveTo(12, -34);
  ctx.quadraticCurveTo(5, -29, -2, -28);
  ctx.quadraticCurveTo(6, -26.5, 13, -29);
  ctx.moveTo(-9, -11);
  ctx.quadraticCurveTo(0, -5.5, 11, -10);
  ctx.quadraticCurveTo(2, -2.5, -9, -8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.3)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(side - 2.4, -48);
  ctx.quadraticCurveTo(side + 0.2, -36, side - 2.6, -20);
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = shadeColor(color, -30);
  ctx.lineWidth = 1;
  if (longGarment) {
    // No waist seam where the garment continues below the hips
    ctx.save();
    ctx.beginPath();
    ctx.rect(-40, -60, 80, 60);
    ctx.clip();
  }
  ctx.beginPath();
  traceTorso(ctx, isFemale);
  ctx.stroke();
  if (longGarment) ctx.restore();
}

/** Lower part of a long garment (kameez, panjabi, coat) with a curved hem. */
export function drawLongHem(ctx, seated, fill, color, trim, len, flare) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(-13.4, -1);
  ctx.lineTo(13.7, -1);
  if (seated) {
    ctx.quadraticCurveTo(24, -1.5, 29.5, 4.5);
    ctx.quadraticCurveTo(31, 9, 27.5, 13.5);
    ctx.quadraticCurveTo(8, 11, -13, 9.5);
    ctx.quadraticCurveTo(-15, 4, -13.4, -1);
  } else {
    ctx.quadraticCurveTo(15.4, len * 0.5, flare, len);
    ctx.quadraticCurveTo(0, len + 4, -flare, len);
    ctx.quadraticCurveTo(-15, len * 0.5, -13.4, -1);
  }
  ctx.fill();
  ctx.strokeStyle = shadeColor(color, -30);
  ctx.lineWidth = 1;
  ctx.beginPath();
  if (seated) {
    ctx.moveTo(13.7, -1);
    ctx.quadraticCurveTo(24, -1.5, 29.5, 4.5);
    ctx.quadraticCurveTo(31, 9, 27.5, 13.5);
    ctx.quadraticCurveTo(8, 11, -13, 9.5);
  } else {
    ctx.moveTo(13.7, 0);
    ctx.quadraticCurveTo(15.4, len * 0.5, flare, len);
    ctx.quadraticCurveTo(0, len + 4, -flare, len);
    ctx.quadraticCurveTo(-15, len * 0.5, -13.4, 0);
  }
  ctx.stroke();
  ctx.fillStyle = 'rgba(20,16,45,0.13)';
  ctx.beginPath();
  if (!seated) {
    [[-9, 3.4], [-2, 2.4], [7, 3]].forEach(([x, w]) => {
      ctx.moveTo(x * 0.8, 3);
      ctx.lineTo(x * 1.15 - w / 2, len + 1.6);
      ctx.lineTo(x * 1.15 + w / 2, len + 1.6);
    });
  } else {
    ctx.moveTo(4, 2);
    ctx.quadraticCurveTo(16, 3, 26, 9);
    ctx.quadraticCurveTo(15, 7.5, 4, 2);
  }
  ctx.fill();
  if (trim) {
    ctx.strokeStyle = trim;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    if (seated) {
      ctx.moveTo(26.8, 12);
      ctx.quadraticCurveTo(8, 9.6, -12.6, 8.2);
    } else {
      ctx.moveTo(flare - 0.6, len - 1.8);
      ctx.quadraticCurveTo(0, len + 2.2, -flare + 0.6, len - 1.8);
    }
    ctx.stroke();
  }
}

/** Full-length standing saree or lungi, hips at y -54 and hem near y -6. */
export function drawStandingDrape(ctx, color, trim, stride, isLungi) {
  const r = 17 + stride;
  const l = -16 - stride * 0.6;
  const shape = () => {
    ctx.moveTo(-12.4, -55);
    ctx.lineTo(12.6, -55);
    ctx.bezierCurveTo(17, -44, 15.5 + stride * 0.4, -24, r, -6.5);
    ctx.quadraticCurveTo(0, -2.6, l, -6.5);
    ctx.bezierCurveTo(-14.5 - stride * 0.2, -24, -17, -44, -12.4, -55);
  };
  ctx.fillStyle = volume(ctx, -17, 18, color);
  ctx.beginPath();
  shape();
  ctx.fill();
  // Fanned pleats: shaded wedges with a lit edge
  ctx.fillStyle = 'rgba(20,12,40,0.17)';
  ctx.beginPath();
  const pleats = isLungi ? [-7, 1, 9] : [-8, 1, 4.6, 8.2, 11.8];
  pleats.forEach((p) => {
    const foot = p * 1.12 + stride * 0.45;
    ctx.moveTo(p * 0.5 + 1, -53);
    ctx.quadraticCurveTo(p * 0.8, -28, foot - 1.5, -6);
    ctx.lineTo(foot + 1.1, -6);
    ctx.quadraticCurveTo(p * 0.9 + 0.6, -28, p * 0.5 + 1, -53);
  });
  ctx.fill();
  if (isLungi) {
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    [-45, -36, -27, -18].forEach((y) => {
      ctx.moveTo(-14.6, y);
      ctx.quadraticCurveTo(0, y + 3, 15, y);
    });
    [-10, -4, 5, 12].forEach((x) => {
      ctx.moveTo(x * 0.8, -54);
      ctx.lineTo(x * 1.1 + stride * 0.3, -8);
    });
    ctx.stroke();
    // Waist knot
    ctx.fillStyle = shadeColor(color, 10);
    ctx.strokeStyle = shadeColor(color, -30);
    ctx.beginPath();
    ctx.ellipse(3, -53, 5, 3, 0.2, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
  ctx.strokeStyle = trim;
  ctx.lineWidth = isLungi ? 2.4 : 4.4;
  ctx.beginPath();
  ctx.moveTo(r - 0.8, -9.4);
  ctx.quadraticCurveTo(0, -5.4, l + 0.8, -9.4);
  ctx.stroke();
  ctx.strokeStyle = shadeColor(color, -32);
  ctx.lineWidth = 1;
  ctx.beginPath();
  shape();
  ctx.stroke();
}

/** Standing pleated school skirt. */
export function drawSchoolSkirt(ctx, color) {
  ctx.fillStyle = volume(ctx, -19, 19, color);
  ctx.beginPath();
  ctx.moveTo(-12.5, -55);
  ctx.lineTo(12.7, -55);
  ctx.quadraticCurveTo(15.5, -40, 19, -27);
  for (let i = 0; i < 7; i++) {
    const x = 19 - ((i + 1) * 38) / 7;
    ctx.quadraticCurveTo(x + 2.7, -23.4, x, -26.6);
  }
  ctx.quadraticCurveTo(-15.5, -40, -12.5, -55);
  ctx.fill();
  ctx.strokeStyle = shadeColor(color, -30);
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = 'rgba(15,12,40,0.2)';
  ctx.beginPath();
  [-13.6, -8.1, -2.7, 2.7, 8.1, 13.6].forEach((x) => {
    ctx.moveTo(x * 0.62, -53);
    ctx.lineTo(x, -26);
    ctx.lineTo(x + 2.4, -26);
  });
  ctx.fill();
}

/** Neck that flows into the shoulders, plus the collar that sits around it. */
export function drawNeckAndCollar(ctx, outfit, colors, skinBase, skinShadow, isFemale) {
  const w = isFemale ? 4.4 : 5.6;
  const open = outfit === 'saree' || outfit === 'kameez' || outfit === 'lungi-vest';
  ctx.fillStyle = skinBase;
  ctx.beginPath();
  ctx.moveTo(-w, -12);
  ctx.quadraticCurveTo(-w, -3, -w - 3.6, 0.6);
  ctx.quadraticCurveTo(1, open ? 13 : 5.5, w + 4, 0.6);
  ctx.quadraticCurveTo(w, -3, w, -12);
  ctx.fill();
  ctx.fillStyle = skinShadow;
  ctx.beginPath();
  ctx.moveTo(-w, -11);
  ctx.lineTo(w, -11);
  ctx.lineTo(w, -6);
  ctx.quadraticCurveTo(0, -0.6, -w, -3.4);
  ctx.fill();

  const wings = (col) => {
    ctx.fillStyle = col;
    ctx.strokeStyle = shadeColor(col, -26);
    ctx.lineWidth = 0.8;
    ctx.lineJoin = 'round';
    [-1, 1].forEach((d) => {
      ctx.beginPath();
      ctx.moveTo(1 + d * 5.4, -4);
      ctx.lineTo(1 + d * 9, 2.6);
      ctx.lineTo(1 + d * 4.2, 7);
      ctx.lineTo(1, 1.8);
      ctx.quadraticCurveTo(1 + d * 3.8, 0.4, 1 + d * 5.4, -4);
      ctx.fill();
      ctx.stroke();
    });
  };
  if (outfit === 'formal' || outfit === 'uniform-boy' || outfit === 'uniform-girl') wings('#f8fafc');
  else if (outfit === 'police' || outfit === 'casual') wings(shadeColor(colors.top, outfit === 'police' ? 8 : -9));
  else if (outfit === 'doctor-coat') wings('#ffffff');
  else if (outfit === 'panjabi-pajama' || outfit === 'lungi-fatua') {
    ctx.strokeStyle = shadeColor(colors.top, -10);
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(-6.4, -2.4);
    ctx.quadraticCurveTo(1, 5.6, 7.4, -2.4);
    ctx.stroke();
    ctx.strokeStyle = outfit === 'panjabi-pajama' ? colors.accent || '#facc15' : shadeColor(colors.top, -30);
    ctx.lineWidth = 0.9;
    ctx.stroke();
  } else if (outfit === 'kameez' || outfit === 'saree') {
    // Fine chain
    ctx.strokeStyle = '#e0a92b';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-w - 1.6, -1);
    ctx.quadraticCurveTo(1, 8.6, w + 2, -1);
    ctx.stroke();
    ctx.fillStyle = '#e0a92b';
    ctx.beginPath();
    ctx.arc(1, 4.6, 1.4, 0, TAU);
    ctx.fill();
  }
}

/* ----------------------------------- Face --------------------------------- */

const BROWS = {
  angry: [[-2.6, -9, 2.4, -9.4, 6.6, -7], [16.4, -8.8, 13.4, -9.2, 9.8, -7]],
  sad: [[-2.6, -6.8, 1.4, -9.2, 6.2, -9.8], [16.4, -6.8, 13.8, -9.2, 9.8, -9.8]],
  surprised: [[-2.6, -10.4, 2, -13.6, 6.4, -11], [16.4, -10.4, 13.4, -13.6, 9.8, -11]],
  default: [[-2.8, -7.4, 1, -10.8, 6.4, -8.4], [16.4, -7.4, 13.8, -10.8, 9.8, -8.4]],
};

export function drawRealisticEyes(ctx, isBlinking, expression, isFemale, hairColor, skinShadow) {
  const smile = expression === 'happy' || expression === 'laugh' || expression === 'excited';
  [
    { x: 2, y: -1.8, rx: 4.3, ry: 4 },
    { x: 12.3, y: -1.8, rx: 3.3, ry: 3.8 },
  ].forEach((e, idx) => {
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.lineCap = 'round';
    if (isBlinking) {
      ctx.strokeStyle = '#2a1a16';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(-e.rx, 0.4);
      ctx.quadraticCurveTo(0, 2.8, e.rx, 0.4);
      ctx.stroke();
      ctx.restore();
      return;
    }
    const ry = expression === 'surprised' ? e.ry * 1.18 : expression === 'angry' ? e.ry * 0.84 : e.ry;
    const almond = () => {
      ctx.moveTo(-e.rx, 0.5);
      ctx.bezierCurveTo(-e.rx * 0.7, -ry * 1.16, e.rx * 0.7, -ry * 1.16, e.rx, 0.3);
      ctx.bezierCurveTo(e.rx * 0.7, ry * 0.98, -e.rx * 0.7, ry * 0.98, -e.rx, 0.5);
    };
    ctx.fillStyle = '#fffdf9';
    ctx.beginPath();
    almond();
    ctx.fill();
    ctx.save();
    ctx.clip();
    const ix = 0.6;
    const ir = Math.min(e.ry, 4) * 0.7;
    ctx.fillStyle = '#3a1f12';
    ctx.beginPath();
    ctx.arc(ix, -0.1, ir, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#8a5326';
    ctx.beginPath();
    ctx.arc(ix, 0.7, ir * 0.72, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#120a0a';
    ctx.beginPath();
    ctx.arc(ix, -0.1, ir * 0.48, 0, TAU);
    ctx.fill();
    // Shadow cast by the upper lid
    ctx.fillStyle = 'rgba(50,30,60,0.24)';
    ctx.fillRect(-e.rx, -ry * 1.2, e.rx * 2, ry * 0.62);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ix + 1.1, -1.2, 0.95, 0, TAU);
    ctx.arc(ix - 1, 1.2, 0.45, 0, TAU);
    ctx.fill();
    ctx.restore();
    // Lash line, lid crease, lower lid
    ctx.strokeStyle = '#22130f';
    ctx.lineWidth = isFemale ? 1.7 : 1.3;
    ctx.beginPath();
    ctx.moveTo(-e.rx - 0.2, 0.5);
    ctx.bezierCurveTo(-e.rx * 0.7, -ry * 1.2, e.rx * 0.7, -ry * 1.2, e.rx + 0.2, 0.2);
    if (isFemale) {
      const o = idx === 0 ? -1 : 1;
      ctx.moveTo(o * e.rx, 0.4);
      ctx.lineTo(o * (e.rx + 1.9), -1.5);
      ctx.moveTo(o * e.rx * 0.82, -1.3);
      ctx.lineTo(o * (e.rx + 0.9), -3);
    }
    ctx.stroke();
    ctx.strokeStyle = skinShadow || 'rgba(90,50,30,0.5)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-e.rx * 0.8, -ry * 0.92);
    ctx.quadraticCurveTo(0, -ry * 1.36, e.rx * 0.8, -ry * 0.92);
    ctx.stroke();
    if (smile) {
      // Raised lower lid when smiling
      ctx.beginPath();
      ctx.moveTo(-e.rx * 0.6, ry * 0.9);
      ctx.quadraticCurveTo(0, ry * 0.74, e.rx * 0.6, ry * 0.88);
      ctx.stroke();
    }
    ctx.restore();
  });

  // Tapered brows: thick near the nose, fine at the temple
  const w = isFemale ? 1.5 : 2.3;
  ctx.fillStyle = shadeColor(hairColor || '#1c1917', -4);
  ctx.beginPath();
  (BROWS[expression] || BROWS.default).forEach(([ox, oy, cx, cy, ix, iy]) => {
    ctx.moveTo(ox, oy);
    ctx.quadraticCurveTo(cx, cy - w * 0.35, ix, iy - w * 0.5);
    ctx.lineTo(ix, iy + w * 0.5);
    ctx.quadraticCurveTo(cx, cy + w * 0.75, ox, oy);
  });
  ctx.fill();
}

/* ----------------------------------- Hair --------------------------------- */

function strands(ctx, color, width, lines) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  lines.forEach(([x0, y0, cx, cy, x1, y1]) => {
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx, cy, x1, y1);
  });
  ctx.stroke();
}

export function drawBackHairLayer(ctx, charMeta, colors, globalTime) {
  const hair = colors.hair || '#1c1917';
  const dark = shadeColor(hair, -12);
  const light = shadeColor(hair, 17);
  const style = charMeta?.hairStyle || 'short-wave';
  const sway = Math.sin(globalTime * 2.5) * 1.6;
  ctx.save();
  if (style === 'bun-flower' || style === 'neat-bun' || style === 'elder-bun') {
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.ellipse(-20, 3, 11.5, 12.5, 0.2, 0, TAU);
    ctx.fill();
    strands(ctx, light, 1, [
      [-28, -2, -21, -8, -13, -3],
      [-30, 3, -21, -3, -12, 3],
      [-28, 9, -20, 3, -12, 8],
    ]);
    if (style === 'bun-flower') {
      const col = colors.accent || '#facc15';
      [[-15, -9], [-20, -10.5], [-25.4, -8.6], [-29.6, -4.6], [-31.4, 0.8]].forEach(([x, y], i) => {
        ctx.fillStyle = i % 2 ? '#fff7ed' : col;
        ctx.beginPath();
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * TAU;
          ctx.moveTo(x + Math.cos(a) * 2 + 1.7, y + Math.sin(a) * 2);
          ctx.arc(x + Math.cos(a) * 2, y + Math.sin(a) * 2, 1.7, 0, TAU);
        }
        ctx.fill();
        ctx.fillStyle = '#d97706';
        ctx.beginPath();
        ctx.arc(x, y, 1.1, 0, TAU);
        ctx.fill();
      });
    }
  } else if (style === 'long-side') {
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(-12, -20);
    ctx.bezierCurveTo(-30, -12, -24 + sway, 12, -27 + sway, 30);
    ctx.quadraticCurveTo(-27 + sway, 40, -20 + sway * 1.5, 45);
    ctx.quadraticCurveTo(-19 + sway, 40, -15 + sway, 43);
    ctx.quadraticCurveTo(-12, 38, -8, 39);
    ctx.quadraticCurveTo(-3, 30, -2, 14);
    ctx.lineTo(4, -12);
    ctx.fill();
    strands(ctx, light, 1.1, [
      [-20, -6, -23 + sway, 14, -22 + sway, 34],
      [-16, 0, -18 + sway, 18, -16 + sway, 36],
      [-11, 8, -12, 22, -11, 34],
    ]);
  } else if (style === 'pigtails') {
    [[-19, 0, -1], [15, 1, 1]].forEach(([x, y, d]) => {
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.moveTo(x, y - 3);
      ctx.bezierCurveTo(x + d * 14 + sway, y + 1, x + d * 13 + sway, y + 17, x + d * 6 + sway, y + 27);
      ctx.bezierCurveTo(x + d * 3, y + 20, x - d * 4, y + 13, x - d * 2, y + 2);
      ctx.fill();
      strands(ctx, light, 1, [[x + d * 3, y + 3, x + d * 9 + sway, y + 11, x + d * 6 + sway, y + 21]]);
      ctx.fillStyle = colors.accent || '#facc15';
      ctx.beginPath();
      ctx.ellipse(x - 2.6, y - 1.6, 3.7, 2.4, 0.6, 0, TAU);
      ctx.ellipse(x + 2.6, y - 1.6, 3.7, 2.4, -0.6, 0, TAU);
      ctx.fill();
    });
  }
  ctx.restore();
}

export function drawFrontHairAndAccessories(ctx, charMeta, colors) {
  const hair = colors.hair || '#1c1917';
  const dark = shadeColor(hair, -12);
  const light = shadeColor(hair, 20);
  const style = charMeta?.hairStyle || 'short-wave';
  const accessory = charMeta?.accessory || 'none';
  const isFemale = charMeta?.gender === 'female';
  ctx.save();
  ctx.lineJoin = 'round';

  const moustache = (col) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(8.4, 6.8);
    ctx.quadraticCurveTo(3, 6.2, -1.6, 9.8);
    ctx.quadraticCurveTo(4, 10.2, 8.2, 8.7);
    ctx.quadraticCurveTo(11.6, 9.8, 15.2, 9.2);
    ctx.quadraticCurveTo(12.4, 6.2, 8.4, 6.8);
    ctx.fill();
  };
  const sideburn = () => {
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.moveTo(-18.6, -11);
    ctx.lineTo(-10.6, -11);
    ctx.quadraticCurveTo(-11.4, -4, -13.6, 2.6);
    ctx.quadraticCurveTo(-18.4, -1, -18.6, -11);
    ctx.fill();
  };

  if (style === 'beard-cap') {
    // Beard leaves the mouth clear for lip-sync
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.moveTo(-15.4, -1);
    ctx.quadraticCurveTo(-16, 14, -8, 21);
    ctx.quadraticCurveTo(-3, 28, 5, 30);
    ctx.quadraticCurveTo(14, 26, 16.4, 14);
    ctx.quadraticCurveTo(17.6, 8, 16.4, 4);
    ctx.quadraticCurveTo(14.4, 9, 13.6, 12.6);
    ctx.quadraticCurveTo(7, 19.4, 0.6, 13.6);
    ctx.quadraticCurveTo(-7, 10, -10.6, -1);
    ctx.fill();
    strands(ctx, shadeColor(hair, -16), 0.8, [
      [-9, 11, -6, 18, -1, 23],
      [-1, 17, 1, 22, 4, 27],
      [6, 19, 7, 23, 7, 27],
      [13, 15, 13, 20, 10, 25],
    ]);
    moustache(shadeColor(hair, -7));
    sideburn();
    const cap = ctx.createLinearGradient(-18, 0, 18, 0);
    cap.addColorStop(0, '#c9d3e0');
    cap.addColorStop(0.55, '#ffffff');
    cap.addColorStop(1, '#eef2f7');
    ctx.fillStyle = cap;
    ctx.strokeStyle = '#8b9ab0';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-19, -9);
    ctx.bezierCurveTo(-20, -23, -13, -28, 0, -28);
    ctx.bezierCurveTo(13, -28, 19, -23, 18.2, -10);
    ctx.quadraticCurveTo(0, -14.5, -19, -9);
    ctx.fill();
    ctx.stroke();
    strands(ctx, '#aab7c9', 1, [[-19, -13.4, 0, -19, 18.4, -14.4]]);
    ctx.fillStyle = '#b7c3d3';
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const x = -14.5 + i * 4.8;
      const y = -14 - Math.sin(((i + 0.6) / 7) * Math.PI) * 2;
      ctx.moveTo(x + 1.1, y + 1);
      ctx.arc(x, y + 1, 1.1, 0, TAU);
    }
    ctx.fill();
  } else if (style === 'police-cap') {
    sideburn();
    moustache(hair);
    const c = colors.top || '#1e3a5f';
    ctx.fillStyle = volume(ctx, -23, 22, c);
    ctx.strokeStyle = shadeColor(c, -28);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-19, -12);
    ctx.quadraticCurveTo(-24.5, -19, -22, -24);
    ctx.bezierCurveTo(-10, -33, 12, -33, 22.6, -24.6);
    ctx.quadraticCurveTo(22, -18, 18, -13);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#12151f';
    ctx.beginPath();
    ctx.moveTo(-19.2, -14.6);
    ctx.quadraticCurveTo(0, -19, 18.4, -15.4);
    ctx.lineTo(18, -10.6);
    ctx.quadraticCurveTo(0, -14, -18.8, -9.4);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-1, -12.6);
    ctx.quadraticCurveTo(16, -13.6, 24.6, -7);
    ctx.quadraticCurveTo(14, -9.6, 1, -9.4);
    ctx.fill();
    strands(ctx, 'rgba(255,255,255,0.4)', 1, [[8, -11.8, 16, -11.4, 21, -8.6]]);
    strands(ctx, '#e6b93c', 1.2, [[-18.6, -14.4, 0, -18.6, 18, -15.2]]);
    ctx.fillStyle = '#f2c230';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i / 10) * TAU;
      const q = i % 2 ? 1.7 : 3.9;
      ctx.lineTo(7.4 + Math.cos(a) * q, -21.6 + Math.sin(a) * q);
    }
    ctx.fill();
  } else if (style === 'modern-spike') {
    sideburn();
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.moveTo(-18.4, -5);
    ctx.quadraticCurveTo(-22.6, -14, -18, -21);
    ctx.lineTo(-19.6, -26);
    ctx.lineTo(-12, -25.6);
    ctx.lineTo(-10, -31);
    ctx.lineTo(-4, -28);
    ctx.lineTo(1, -34);
    ctx.lineTo(6, -28.6);
    ctx.lineTo(13, -32.4);
    ctx.lineTo(14.4, -26.4);
    ctx.quadraticCurveTo(22.4, -24, 17.4, -8.6);
    ctx.quadraticCurveTo(15.6, -13, 13, -15);
    ctx.lineTo(9.6, -11.4);
    ctx.lineTo(6, -15.4);
    ctx.lineTo(0.6, -11.4);
    ctx.lineTo(-3, -15);
    ctx.quadraticCurveTo(-11, -13, -12.6, -4);
    ctx.fill();
    strands(ctx, light, 1.2, [
      [-13, -17, -11, -23, -8, -27],
      [-5, -18, -2, -24, 1, -30],
      [4, -18, 6, -23, 11, -28],
      [11, -18, 14, -21, 15, -24],
    ]);
  } else if (isFemale) {
    // Side-parted hair framing the face, with a soft lock by the ear
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.moveTo(-15.4, 9);
    ctx.bezierCurveTo(-23, -2, -23, -21, -7, -26);
    ctx.bezierCurveTo(8, -29.6, 21, -22, 18.6, -5);
    ctx.quadraticCurveTo(18.8, 1, 17, 4.4);
    ctx.bezierCurveTo(17.4, -5, 14, -13.4, 6, -18);
    ctx.bezierCurveTo(-2, -10.6, -9, -9.6, -11.4, -2);
    ctx.quadraticCurveTo(-11.4, 4, -15.4, 9);
    ctx.fill();
    strands(ctx, light, 1.1, [
      [4, -21, -9, -19, -15, -6],
      [2, -24, -13, -23, -18, -8],
      [8, -22, 14, -19, 16.4, -10],
    ]);
    strands(ctx, dark, 0.9, [
      [5, -18.6, -7, -14, -13, -3],
      [6, -26, 6.4, -22, 6, -18.4],
    ]);
    if (style === 'elder-bun') strands(ctx, 'rgba(255,255,255,0.4)', 1, [[3, -22.6, -11, -21, -16.6, -7]]);
  } else {
    // Side-parted hair with volume and a swept fringe
    sideburn();
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.moveTo(-18.2, -4);
    ctx.bezierCurveTo(-23, -18, -15, -29, -2, -29);
    ctx.bezierCurveTo(9, -32.4, 21.6, -26, 17.4, -8.6);
    ctx.quadraticCurveTo(15.6, -13, 13, -15);
    ctx.bezierCurveTo(6, -9.6, -3, -12.6, -7, -16);
    ctx.quadraticCurveTo(-11, -12, -12.6, -4);
    ctx.fill();
    strands(ctx, light, 1.2, [
      [-6, -18.6, 4, -28, 14, -23],
      [-5, -17, 4, -21, 15, -18],
      [-10, -18, -15, -17, -16, -9],
    ]);
    strands(ctx, dark, 0.9, [
      [-7, -16.4, -5, -22, 0, -26],
      [-5, -15.6, 4, -15.6, 14, -16.4],
    ]);
  }

  if (accessory === 'bindi' || charMeta?.id === 'rima' || charMeta?.id === 'shila-apa') {
    ctx.fillStyle = charMeta?.id === 'shila-apa' ? '#0284c7' : '#d61f45';
    ctx.beginPath();
    ctx.arc(8.4, -8.4, 1.6, 0, TAU);
    ctx.fill();
  }

  if (isFemale) {
    ctx.fillStyle = '#e8b02e';
    ctx.strokeStyle = '#a86f0d';
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.arc(-14.6, 8, 1.7, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-14.6, 9.4);
    ctx.quadraticCurveTo(-18, 11.4, -17.6, 14);
    ctx.lineTo(-11.6, 14);
    ctx.quadraticCurveTo(-11.2, 11.4, -14.6, 9.4);
    ctx.fill();
    ctx.stroke();
  }

  if (accessory === 'glasses') {
    ctx.fillStyle = 'rgba(224,242,254,0.2)';
    ctx.strokeStyle = '#2b2f3a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-3.6, -7, 11.2, 10.2, 4);
    ctx.roundRect(9.2, -7, 9.2, 10.2, 4);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(7.6, -3);
    ctx.quadraticCurveTo(8.4, -4, 9.2, -3);
    ctx.moveTo(-3.6, -3);
    ctx.lineTo(-13.6, -1.4);
    ctx.stroke();
    strands(ctx, 'rgba(255,255,255,0.7)', 1, [[-1.4, -1, 0, -4, 2, -5.4]]);
  }
  ctx.restore();
}

/** Loose sleeve with an open cuff over the upper arm. */
export function drawSleeve(ctx, length, rTop, rHem, fillStyle, line, trim) {
  const shape = () => {
    ctx.arc(0, 0, rTop, Math.PI, 0);
    ctx.quadraticCurveTo(rTop + 0.7, length * 0.5, rHem, length);
    ctx.quadraticCurveTo(0, length + 2.2, -rHem, length);
    ctx.quadraticCurveTo(-rTop - 0.7, length * 0.5, -rTop, 0);
  };
  ctx.fillStyle = fillStyle;
  ctx.beginPath();
  shape();
  ctx.fill();
  ctx.strokeStyle = trim || 'rgba(20,16,45,0.2)';
  ctx.lineWidth = trim ? 2.2 : 1;
  ctx.beginPath();
  ctx.moveTo(rHem - 0.4, length - 1.8);
  ctx.quadraticCurveTo(0, length + 0.6, -rHem + 0.4, length - 1.8);
  ctx.stroke();
  ctx.strokeStyle = line;
  ctx.lineWidth = 1;
  ctx.beginPath();
  // The shoulder top stays open so the sleeve flows into the torso
  ctx.moveTo(rTop, 0);
  ctx.quadraticCurveTo(rTop + 0.7, length * 0.5, rHem, length);
  ctx.quadraticCurveTo(0, length + 2.2, -rHem, length);
  ctx.quadraticCurveTo(-rTop - 0.7, length * 0.5, -rTop, 0);
  ctx.stroke();
}

/* ------------------------------- Part cache ------------------------------- */

const partCache = new Map();
const MAX_PARTS = 90;

/**
 * Paints a part that only changes with `key` once, then reuses the bitmap.
 * Resolution follows the on-screen size, so zoomed shots stay sharp.
 */
export function drawCachedPart(ctx, key, [x, y, w, h], paint) {
  const m = ctx.getTransform();
  const size = Math.hypot(m.a, m.b) * 1.25;
  const res = Math.min(6, Math.max(1, Math.ceil(size * 2) / 2));
  const id = `${key}|${res}`;
  let img = partCache.get(id);
  if (img) {
    partCache.delete(id); // refresh LRU order
  } else {
    img = document.createElement('canvas');
    img.width = Math.ceil(w * res);
    img.height = Math.ceil(h * res);
    const g = img.getContext('2d');
    g.scale(res, res);
    g.translate(-x, -y);
    paint(g);
  }
  partCache.set(id, img);
  if (partCache.size > MAX_PARTS) partCache.delete(partCache.keys().next().value);
  ctx.drawImage(img, x, y, img.width / res, img.height / res);
}
