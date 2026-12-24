// Character drawing parts: limbs, hands, shoes, clothes, face and hair.
// Light comes from the upper front (the +x side the character faces).
// Outlines are a darker tone of the part itself, never black.

import { BACK_HAIR, BEARDS, EXTRAS, FACE, FRONT_HAIR, HATS, OUTFITS } from './wardrobe.js';

const TAU = Math.PI * 2;
const { sin, cos, min, max, PI } = Math;
const mixN = (a, b, t) => a + (b - a) * t;

/* ---------------------------------- Colour --------------------------------- */

const rgbCache = new Map();
function rgb(hex) {
  let v = rgbCache.get(hex);
  if (v) return v;
  let c = typeof hex === 'string' && hex[0] === '#' ? hex.slice(1) : '888888';
  if (c.length === 3) c = [...c].map((x) => x + x).join('');
  const n = parseInt(c.slice(0, 6), 16);
  v = Number.isNaN(n) ? [136, 136, 136] : [n >> 16, (n >> 8) & 255, n & 255];
  rgbCache.set(hex, v);
  return v;
}

export function blend(a, b, t) {
  const p = rgb(a);
  const q = rgb(b);
  const n = p.map((v, i) => Math.round(mixN(v, q[i], t)));
  return `#${((1 << 24) + (n[0] << 16) + (n[1] << 8) + n[2]).toString(16).slice(1)}`;
}

export const luma = (hex) => {
  const [r, g, b] = rgb(hex);
  return (r * 0.3 + g * 0.59 + b * 0.11) / 255;
};

/** Shade keeps the hue: multiply towards a warm plum instead of grey. */
export function dark(hex, t) {
  const [r, g, b] = rgb(hex);
  const m = `#${((1 << 24) + (Math.round(r * 0.36) << 16) + (Math.round(g * 0.26) << 8) + Math.round(b * 0.4)).toString(16).slice(1)}`;
  return blend(hex, m, t);
}
export const light = (hex, t) => blend(hex, '#fff3dc', t);
/** Outline tone. Very dark cloth gets a lighter line so its shape still reads. */
export const lineOf = (hex) => (luma(hex) < 0.16 ? blend(hex, '#05040a', 0.55) : dark(hex, 0.78));

/** Kept for callers that still use the old helper. */
export function shadeColor(hex, percent) {
  if (!hex || typeof hex !== 'string' || !hex.startsWith('#')) return hex || '#888888';
  return percent < 0 ? dark(hex, min(1, -percent / 42)) : light(hex, min(1, percent / 80));
}

const SHADE = 'rgba(38,14,52,0.17)';
const SHADE2 = 'rgba(38,14,52,0.1)';

function fillPath(ctx, color, path) {
  ctx.fillStyle = color;
  ctx.beginPath();
  path(ctx);
  ctx.fill();
}
function strokePath(ctx, color, width, path) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  path(ctx);
  ctx.stroke();
}
function vertical(ctx, y0, y1, a, b) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  return g;
}

/* ----------------------------------- Limbs --------------------------------- */

/** One silhouette from a list of {x,y,r}: no seams at the joints. */
function tube(ctx, P, { grow = 0, k = 1, dx = 0, dy = 0, cap0 = true, cap1 = true, from = 0 } = {}) {
  for (let i = from; i < P.length - 1; i++) {
    const a = P[i];
    const b = P[i + 1];
    const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nx = (b.y - a.y) / d;
    const ny = -(b.x - a.x) / d;
    const ra = a.r * k + grow;
    const rb = b.r * k + grow;
    ctx.moveTo(a.x + nx * ra + dx, a.y + ny * ra + dy);
    ctx.lineTo(b.x + nx * rb + dx, b.y + ny * rb + dy);
    ctx.lineTo(b.x - nx * rb + dx, b.y - ny * rb + dy);
    ctx.lineTo(a.x - nx * ra + dx, a.y - ny * ra + dy);
    ctx.closePath();
  }
  for (let i = from; i < P.length; i++) {
    if ((i === from && !cap0) || (i === P.length - 1 && !cap1)) continue;
    const r = P[i].r * k + grow;
    ctx.moveTo(P[i].x + dx + r, P[i].y + dy);
    ctx.arc(P[i].x + dx, P[i].y + dy, r, 0, TAU);
  }
}

/** Joints to a smooth sampled limb; radii at start, joint and end, plus a muscle bulge. */
export function limb(ax, ay, bx, by, cx, cy, r0, r1, r2, bulge = 0.5) {
  const l1 = Math.hypot(bx - ax, by - ay) || 1;
  const l2 = Math.hypot(cx - bx, cy - by) || 1;
  const s1 = min(7, l1 * 0.4);
  const s2 = min(7, l2 * 0.4);
  const p = { x: bx - ((bx - ax) / l1) * s1, y: by - ((by - ay) / l1) * s1 };
  const q = { x: bx + ((cx - bx) / l2) * s2, y: by + ((cy - by) / l2) * s2 };
  const out = [
    { x: ax, y: ay, r: r0 },
    { x: mixN(ax, p.x, 0.5), y: mixN(ay, p.y, 0.5), r: mixN(r0, r1, 0.45) + bulge * 0.6 },
  ];
  for (let i = 0; i <= 4; i++) {
    const t = i / 4;
    const u = 1 - t;
    out.push({
      x: u * u * p.x + 2 * u * t * bx + t * t * q.x,
      y: u * u * p.y + 2 * u * t * by + t * t * q.y,
      r: r1 + (i > 2 ? bulge * 0.4 * (i - 2) : 0),
    });
  }
  out.push({ x: mixN(q.x, cx, 0.45), y: mixN(q.y, cy, 0.45), r: mixN(r1, r2, 0.42) + bulge });
  out.push({ x: cx, y: cy, r: r2 });
  return out;
}

/** Part of a limb, measured as a share of its length. */
function cut(P, share) {
  let total = 0;
  for (let i = 1; i < P.length; i++) total += Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y);
  let left = total * share;
  const out = [P[0]];
  for (let i = 1; i < P.length; i++) {
    const d = Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y);
    if (d >= left) {
      const t = left / (d || 1);
      out.push({ x: mixN(P[i - 1].x, P[i].x, t), y: mixN(P[i - 1].y, P[i].y, t), r: mixN(P[i - 1].r, P[i].r, t) });
      return out;
    }
    left -= d;
    out.push(P[i]);
  }
  return out;
}

function paintLimb(ctx, P, color, opt = {}) {
  const line = opt.line || lineOf(color);
  fillPath(ctx, line, (c) => tube(c, P, { grow: 0.85, cap0: !opt.lineFrom, cap1: opt.cap1, from: opt.lineFrom || 0 }));
  fillPath(ctx, dark(color, 0.3), (c) => tube(c, P, { cap1: opt.cap1 }));
  fillPath(ctx, color, (c) => tube(c, P, { k: 0.8, dx: 1.05, dy: -0.25, cap1: opt.cap1 }));
}

function across(ctx, P, color, width, back = 0, grow = 0) {
  const b = P[P.length - 1];
  const a = P[P.length - 2];
  const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const ux = (b.x - a.x) / d;
  const uy = (b.y - a.y) / d;
  const x = b.x - ux * back;
  const y = b.y - uy * back;
  const r = b.r + grow;
  strokePath(ctx, color, width, (c) => {
    c.moveTo(x + uy * r, y - ux * r);
    c.quadraticCurveTo(x + ux * 1.3, y + uy * 1.3, x - uy * r, y + ux * r);
  });
}

/* ----------------------------------- Hands --------------------------------- */

/** Hand sprite: wrist at 0,0, fingers along +y, thumb on the +x side. */
export function drawHand(ctx, shape, skin, isFemale, polish) {
  const line = dark(skin, 0.62);
  const shade = dark(skin, 0.24);
  const k = isFemale ? 0.92 : 1.06;
  ctx.save();
  ctx.scale(k, k);
  const finger = (pts, r = 1.45, tone = skin) => {
    const P = pts.map(([x, y], i) => ({ x, y, r: r * (1 - i * 0.06) }));
    fillPath(ctx, line, (c) => tube(c, P, { grow: 0.6 }));
    fillPath(ctx, tone, (c) => tube(c, P));
    if (polish) {
      const e = pts[pts.length - 1];
      fillPath(ctx, polish, (c) => c.arc(e[0], e[1] + 0.3, r * 0.55, 0, TAU));
    }
  };
  const palm = (w = 3.9, len = 7.4) => {
    const path = (c) => {
      c.moveTo(-2.9, -2.4);
      c.bezierCurveTo(-w - 0.5, 1.4, -w - 0.4, 4.6, -w + 0.4, len);
      c.quadraticCurveTo(0, len + 1.6, w - 0.4, len);
      c.bezierCurveTo(w + 0.5, 4.2, w + 0.3, 1, 2.9, -2.4);
    };
    fillPath(ctx, skin, path);
    strokePath(ctx, line, 1.1, path);
    fillPath(ctx, shade, (c) => {
      c.moveTo(-2.7, -2.4);
      c.bezierCurveTo(-w - 0.2, 1.4, -w - 0.1, 4.6, -w + 0.7, len);
      c.quadraticCurveTo(-1.6, 4, -1.5, -2.4);
    });
  };
  // Hides the finger roots so the back of the hand is one smooth surface
  const merge = (y = 6.6, w = 3) => fillPath(ctx, skin, (c) => c.roundRect(-w + 0.5, y - 2, w * 2 - 0.5, 2.9, 1.2));

  if (shape === 'open') {
    finger([[2.7, 2.2], [6, 4.2], [8.4, 3.4]], 1.55);
    palm(3.9, 7);
    finger([[-2.9, 6.4], [-4.5, 9.8], [-5.4, 12.4]], 1.25);
    finger([[-1, 7], [-1.6, 11.4], [-1.9, 14.6]], 1.4);
    finger([[1, 7], [1.4, 11.6], [1.8, 15]], 1.42);
    finger([[2.7, 6.4], [4, 10.4], [5, 13.4]], 1.38);
    merge();
  } else if (shape === 'flat') {
    palm(3.7, 7);
    finger([[-2.6, 6.6], [-2.6, 10.6], [-2.3, 13]], 1.25);
    finger([[-0.8, 7], [-0.8, 11.6], [-0.6, 14.6]], 1.35);
    finger([[1, 7], [1.1, 11.8], [1.1, 15]], 1.35);
    finger([[2.6, 6.6], [2.8, 10.8], [2.7, 13.6]], 1.3);
    merge();
    finger([[2.6, 1.8], [4.7, 5], [4.6, 8.4]], 1.5);
  } else if (shape === 'fist') {
    palm(4.2, 7.4);
    [[-2.9, 7], [-1, 7.7], [1, 7.7], [2.9, 7]].forEach(([x, y]) => finger([[x, y - 1.4], [x + 0.1, y + 1]], 1.6));
    merge(5.8, 3.4);
    finger([[3.4, 2.6], [4, 5.8], [1.4, 7.6]], 1.5);
  } else if (shape === 'point') {
    finger([[2.4, 6.4], [3, 11], [3.4, 15.4]], 1.45);
    palm(4, 7.2);
    [[-2.7, 7], [-0.9, 7.7], [0.9, 7.6]].forEach(([x, y]) => finger([[x, y - 1.4], [x + 0.2, y + 0.9]], 1.55));
    merge(5.6, 3);
    finger([[3.1, 2], [4.6, 5], [2.6, 7.6]], 1.45);
  } else if (shape === 'phone' || shape === 'cup') {
    // Fingers wrap an object that sits in the palm
    palm(3.8, 7.6);
    [[2.4, 4.9], [4.6, 5.3], [6.8, 5], [8.8, 4.2]].forEach(([y, len]) =>
      finger([[-2.2, y], [1.4, y + 0.3], [len - 0.4, y]], 1.35)
    );
    fillPath(ctx, skin, (c) => c.roundRect(-3.5, 1.4, 3, 7.4, 1.4));
  } else {
    finger([[-2.7, 6], [-3, 9], [-2, 11]], 1.3);
    finger([[-1, 6.6], [-1.1, 10.2], [0, 12.6]], 1.42);
    palm(3.8, 7);
    finger([[0.9, 6.6], [1.1, 10.4], [2, 12.6]], 1.45);
    finger([[2.6, 6], [3.3, 9.4], [3.7, 11.5]], 1.4);
    merge(6.2, 3);
    finger([[2.5, 1], [5, 4.2], [5, 7.6]], 1.5);
  }
  ctx.restore();
}

/** Whole arm in one piece: skin, sleeve, cuff, jewellery and hand. */
export function drawArm(ctx, a, o) {
  const { isFemale, back, sleeve } = o;
  const skin = back ? dark(o.skin, 0.17) : o.skin;
  const cloth = back ? dark(o.cloth, 0.2) : o.cloth;
  const r = isFemale ? [4.7, 3.9, 2.9] : [5.7, 4.7, 3.5];
  const P = limb(a.sx, a.sy, a.ex, a.ey, a.wx, a.wy, ...r, isFemale ? 0.35 : 0.65);

  if (o.beforeHand) o.beforeHand(ctx, a);
  const hand = () => {
    ctx.save();
    ctx.translate(a.wx, a.wy);
    ctx.rotate(a.dir);
    drawCachedPart(ctx, `hand|${a.shape}|${skin}|${isFemale}|${o.polish || ''}`, [-9, -6, 22, 26], (g) =>
      drawHand(g, a.shape, skin, isFemale, o.polish)
    );
    ctx.restore();
  };
  hand();

  if (sleeve !== 'full') {
    paintLimb(ctx, P, skin, { lineFrom: back ? 0 : 2 });
    // The hand and forearm share one surface
    ctx.save();
    ctx.translate(a.wx, a.wy);
    ctx.rotate(a.dir);
    fillPath(ctx, skin, (c) => c.ellipse(0.5, 0.3, r[2] * 0.76, 3, 0, 0, TAU));
    ctx.restore();
  }
  if (o.bangles) {
    [[1.4, o.trim || '#eab308'], [3, '#c81e4a'], [4.6, o.trim || '#eab308'], [6.2, '#12805c']].forEach(([d, col]) =>
      across(ctx, P, back ? dark(col, 0.2) : col, 1.35, d, 0.75)
    );
  }
  if (o.watch) {
    across(ctx, P, '#2b2430', 2.7, 3.2, 0.5);
    const e = P[P.length - 1];
    const f = P[P.length - 2];
    const d = Math.hypot(e.x - f.x, e.y - f.y) || 1;
    const x = e.x - ((e.x - f.x) / d) * 3;
    const y = e.y - ((e.y - f.y) / d) * 3;
    fillPath(ctx, '#d9a441', (c) => c.arc(x + 0.8, y, 2.3, 0, TAU));
    fillPath(ctx, '#fdf8ec', (c) => c.arc(x + 0.8, y, 1.5, 0, TAU));
  }

  if (sleeve !== 'none') {
    const share = sleeve === 'full' ? 0.97 : sleeve === 'long' ? 0.72 : isFemale ? 0.31 : 0.4;
    const S = cut(P, share).map((p, i, all) => ({ ...p, r: p.r + 0.9 + (sleeve === 'full' ? 0.3 : (i / all.length) * 1.1) }));
    if (sleeve === 'full' && o.cuff) {
      const e = cut(P, 1);
      across(ctx, e, lineOf(o.cuff), 4.6, 1.2, 1.5);
      across(ctx, e, o.cuff, 3.4, 1.2, 1);
    }
    paintLimb(ctx, S, cloth, { cap1: false, lineFrom: back ? 0 : 2 });
    // Creases gather at the elbow and under the shoulder
    if (sleeve !== 'short') {
      const m = P[4];
      strokePath(ctx, dark(cloth, 0.5), 0.8, (c) => {
        c.moveTo(m.x - 2.6, m.y - 1.6);
        c.quadraticCurveTo(m.x + 0.4, m.y - 0.6, m.x + 2.4, m.y - 2.4);
        c.moveTo(m.x - 2.8, m.y + 1.2);
        c.quadraticCurveTo(m.x, m.y + 1.8, m.x + 1.8, m.y + 0.2);
      });
    }
    if (o.trim && sleeve !== 'full') {
      across(ctx, S, back ? dark(o.trim, 0.2) : o.trim, 2.4, 1.5, -0.1);
      across(ctx, S, dark(o.trim, 0.45), 0.5, 3, -0.1);
    }
    across(ctx, S, lineOf(cloth), 0.9, 0, 0.3);
  }
}

/* ------------------------------- Legs and shoes ----------------------------- */

export function drawShoe(ctx, type, skin, color, accent) {
  ctx.lineJoin = 'round';
  if (type === 'sandals') {
    const line = dark(skin, 0.6);
    fillPath(ctx, '#4a2a1a', (c) => c.roundRect(-6.4, 4.8, 23, 2.6, 1.3));
    fillPath(ctx, '#7b4b2d', (c) => c.roundRect(-6, 4.3, 22.2, 1.4, 0.7));
    const path = (c) => {
      c.moveTo(-4, -6);
      c.bezierCurveTo(-6.8, -1.5, -6.6, 2.6, -5, 4.6);
      c.lineTo(13.6, 4.6);
      c.bezierCurveTo(16.4, 4, 15.4, 1.6, 12.6, 1.2);
      c.bezierCurveTo(8, 0.4, 4.9, -1.6, 3.9, -6);
    };
    fillPath(ctx, skin, path);
    strokePath(ctx, line, 0.9, path);
    fillPath(ctx, dark(skin, 0.24), (c) => {
      c.moveTo(-3.8, -6);
      c.bezierCurveTo(-6.4, -1.5, -6.2, 2.6, -4.8, 4.3);
      c.lineTo(11, 4.3);
      c.bezierCurveTo(3, 3.6, -1.6, 0.6, -1.6, -6);
    });
    strokePath(ctx, line, 0.6, (c) => {
      c.moveTo(12.4, 4.4);
      c.lineTo(12.2, 2.6);
      c.moveTo(14.1, 4.2);
      c.lineTo(13.8, 2.8);
    });
    ctx.lineCap = 'round';
    strokePath(ctx, '#3f2114', 3.2, (c) => {
      c.moveTo(1.4, 4.6);
      c.quadraticCurveTo(4.4, -1.4, 10.4, 4.4);
    });
    strokePath(ctx, '#8b5530', 1.8, (c) => {
      c.moveTo(1.6, 4.4);
      c.quadraticCurveTo(4.4, -1.4, 10.2, 4.2);
    });
    return;
  }
  const upper = (col, top = -4.4) => {
    const path = (c) => {
      c.moveTo(-5.4, top);
      c.bezierCurveTo(-7, -1, -7.2, 2.4, -6.6, 5.4);
      c.lineTo(16.6, 5.4);
      c.bezierCurveTo(17.4, 1.8, 14.6, 0.5, 11, -0.2);
      c.bezierCurveTo(7.6, -0.8, 5.8, -2.6, 5, top);
      c.closePath();
    };
    fillPath(ctx, vertical(ctx, -4, 6, light(col, 0.14), dark(col, 0.25)), path);
    strokePath(ctx, lineOf(col), 1, path);
  };
  ctx.lineCap = 'round';
  if (type === 'sneakers') {
    upper(color);
    fillPath(ctx, '#f3f4f6', (c) => {
      c.moveTo(12, 0.1);
      c.bezierCurveTo(15.6, 0.9, 17.2, 2.4, 16.5, 5.2);
      c.lineTo(11.4, 5.2);
      c.quadraticCurveTo(10.4, 2.6, 12, 0.1);
    });
    strokePath(ctx, accent, 1.8, (c) => {
      c.moveTo(-4, 1.6);
      c.quadraticCurveTo(1.6, 4.6, 5.6, 0);
    });
    strokePath(ctx, '#ffffff', 1.1, (c) => {
      c.moveTo(5.4, -2.2);
      c.lineTo(8.2, -2.4);
      c.moveTo(7.4, -0.7);
      c.lineTo(10.2, -1);
    });
    fillPath(ctx, '#fbfbfd', (c) => c.roundRect(-7.2, 4.5, 24.8, 3, 1.5));
    strokePath(ctx, '#a6adbb', 0.7, (c) => {
      c.moveTo(-6.4, 6.3);
      c.lineTo(16.8, 6.3);
    });
    return;
  }
  if (type === 'school') {
    fillPath(ctx, '#f4f5fa', (c) => c.roundRect(-4.9, -11, 9.8, 9, 1));
    fillPath(ctx, SHADE, (c) => c.rect(-4.9, -11, 3.2, 9));
  }
  upper(type === 'boots' ? '#241f29' : '#2a2430');
  fillPath(ctx, '#0f0c13', (c) => c.roundRect(-7.1, 5, 24.4, 2.4, 1.1));
  strokePath(ctx, 'rgba(255,255,255,0.55)', 1.3, (c) => {
    c.moveTo(9.2, 1);
    c.quadraticCurveTo(13, 1.4, 14.8, 2.8);
  });
  strokePath(ctx, 'rgba(255,255,255,0.16)', 0.9, (c) => {
    c.moveTo(5.6, -0.8);
    c.quadraticCurveTo(3.4, 1.8, 4, 4.6);
  });
}

export function drawLeg(ctx, leg, o) {
  const { back, isFemale } = o;
  const cloth = back ? dark(o.cloth, 0.24) : o.cloth;
  const skin = back ? dark(o.skin, 0.17) : o.skin;
  ctx.save();
  ctx.translate(leg.ax, leg.ay);
  ctx.rotate(leg.pitch);
  drawCachedPart(ctx, `shoe|${o.shoe}|${skin}|${o.shoeColor}|${o.accent}|${back}`, [-9, -13, 29, 23], (g) =>
    drawShoe(g, o.shoe, skin, o.shoeColor, o.accent)
  );
  ctx.restore();
  const P = isFemale
    ? limb(leg.hx, leg.hy, leg.kx, leg.ky, leg.ax, leg.ay - 2.4, 7, 5.2, 3.5, 0.5)
    : limb(leg.hx, leg.hy, leg.kx, leg.ky, leg.ax, leg.ay - 2.4, 7.6, 5.7, 4, 0.6);
  if (o.shorts) {
    paintLimb(ctx, P, skin);
    const S = cut(P, 0.52).map((p) => ({ ...p, r: p.r + 1.6 }));
    paintLimb(ctx, S, cloth, { cap1: false });
    across(ctx, S, lineOf(cloth), 0.9, 0, 0.3);
    return;
  }
  if (o.bare) {
    paintLimb(ctx, cut([...P].reverse(), o.bare).reverse(), skin);
    return;
  }
  const wide = o.pants === 'salwar' ? 1.9 : 1;
  const T = P.map((p, i) => ({ ...p, r: p.r + (i > 5 ? wide : 0.3) }));
  paintLimb(ctx, T, cloth, { cap1: false });
  strokePath(ctx, dark(cloth, luma(cloth) < 0.2 ? 0.7 : 0.4), 0.8, (c) => {
    const k = T[4];
    c.moveTo(k.x - 3.6, k.y + 1.4);
    c.quadraticCurveTo(k.x, k.y + 3, k.x + 3.4, k.y - 0.4);
    c.moveTo(k.x - 3.2, k.y + 4.4);
    c.quadraticCurveTo(k.x - 0.6, k.y + 5.2, k.x + 1.6, k.y + 3.6);
  });
  if (o.pants === 'salwar') across(ctx, T, o.accent || light(cloth, 0.4), 1.6, 1.8, -0.2);
  across(ctx, T, lineOf(cloth), 0.9, 0, 0.4);
}

/* --------------------------- Lungi, saree, long hems ------------------------ */

/**
 * Hanging cloth between the hips and a hem. e = { hl, hr, y0, kl, kr, l, r, y1, dip }:
 * hip, knee and hem edges, so the cloth follows the legs.
 */
export function drawDrape(ctx, e, o) {
  const { color, trim, pattern } = o;
  const ym = (e.y0 + e.y1) / 2;
  const ctl = (a, k, b) => 2 * k - (a + b) / 2;
  const cl = ctl(e.hl, e.kl, e.l);
  const cr = ctl(e.hr, e.kr, e.r);
  const q = (a, c, b, t) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * c + t * t * b;
  const dip = e.dip ?? 3;
  const at = (u, t) => {
    const lx = q(e.hl, cl, e.l, t);
    const rx = q(e.hr, cr, e.r, t);
    return [mixN(lx, rx, u), mixN(e.y0, e.y1, t) + 4 * u * (1 - u) * dip * t];
  };
  const shape = (c) => {
    c.moveTo(e.hl, e.y0);
    c.quadraticCurveTo(cl, ym, e.l, e.y1);
    c.quadraticCurveTo((e.l + e.r) / 2, e.y1 + dip * 2, e.r, e.y1);
    c.quadraticCurveTo(cr, ym, e.hr, e.y0);
  };
  // A strip between two shares of the width
  const strip = (c, u0, u1, t0 = 0.04, t1 = 1) => {
    const [ax, ay] = at((u0 + u1) / 2, t0);
    const [bx, by] = at(u0, t1);
    const [cx, cy] = at(u1, t1);
    const [mx, my] = at(u0 * 0.6 + u1 * 0.4, 0.5);
    const [nx, ny] = at(u0 * 0.4 + u1 * 0.6, 0.5);
    c.moveTo(ax, ay);
    c.quadraticCurveTo(mx, my, bx, by);
    c.lineTo(cx, cy);
    c.quadraticCurveTo(nx, ny, ax, ay);
  };
  const row = (c, t) => {
    const [ax, ay] = at(0, t);
    const [bx, by] = at(1, t);
    c.moveTo(ax, ay);
    c.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + dip * 2 * t, bx, by);
  };
  const col = (c, u) => {
    for (let i = 0; i <= 4; i++) {
      const [x, y] = at(u, i / 4);
      if (i) c.lineTo(x, y);
      else c.moveTo(x, y);
    }
  };

  fillPath(ctx, color, shape);
  ctx.save();
  ctx.beginPath();
  shape(ctx);
  ctx.clip();
  const pale = luma(color) > 0.6;
  if (pattern === 'check') {
    const a = pale ? 'rgba(30,60,90,0.2)' : 'rgba(255,255,255,0.2)';
    const b = 'rgba(20,8,40,0.2)';
    strokePath(ctx, b, 2.6, (c) => {
      [0.14, 0.36, 0.58, 0.8].forEach((u) => col(c, u));
      [0.2, 0.44, 0.68, 0.92].forEach((t) => row(c, t));
    });
    strokePath(ctx, a, 0.9, (c) => {
      [0.07, 0.21, 0.29, 0.43, 0.51, 0.65, 0.73, 0.87].forEach((u) => col(c, u));
      [0.12, 0.28, 0.36, 0.52, 0.6, 0.76, 0.84].forEach((t) => row(c, t));
    });
  } else if (pattern === 'motif') {
    ctx.fillStyle = trim;
    ctx.globalAlpha *= 0.75;
    ctx.beginPath();
    [[0.2, 0.16], [0.86, 0.2], [0.33, 0.34], [0.12, 0.5], [0.9, 0.46], [0.3, 0.64], [0.88, 0.7], [0.12, 0.8]].forEach(([u, t]) => {
      const [x, y] = at(u, t);
      c4(ctx, x, y, 1.35);
    });
    ctx.fill();
    ctx.globalAlpha /= 0.75;
  } else if (pattern === 'print') {
    ctx.fillStyle = trim;
    ctx.globalAlpha *= 0.6;
    ctx.beginPath();
    [[0.16, 0.24], [0.5, 0.2], [0.82, 0.3], [0.3, 0.5], [0.66, 0.54], [0.12, 0.7], [0.46, 0.76], [0.85, 0.72]].forEach(([u, t]) => {
      const [x, y] = at(u, t);
      c4(ctx, x, y, 1.1);
    });
    ctx.fill();
    ctx.globalAlpha /= 0.6;
  }
  // Folds: a broad shaded back, then pleats
  ctx.fillStyle = SHADE;
  ctx.beginPath();
  const [p0x, p0y] = at(0.2, 0);
  const [p1x, p1y] = at(0.3, 0.5);
  const [p2x, p2y] = at(0.2, 1);
  ctx.moveTo(e.hl - 4, e.y0);
  ctx.lineTo(p0x, p0y);
  ctx.quadraticCurveTo(p1x, p1y, p2x, p2y);
  ctx.lineTo(e.l - 6, e.y1 + 6);
  ctx.lineTo(min(cl, e.l) - 8, ym);
  ctx.fill();
  if (pattern === 'motif') {
    // Kuchi: a fan of narrow pleats at the front
    fillPath(ctx, SHADE, (c) => [0.42, 0.5, 0.58, 0.66, 0.74].forEach((u) => strip(c, u, u + 0.045)));
    fillPath(ctx, 'rgba(255,255,255,0.16)', (c) => [0.465, 0.545, 0.625, 0.705].forEach((u) => strip(c, u, u + 0.03)));
  } else {
    fillPath(ctx, SHADE, (c) => (o.folds || [0.42, 0.7]).forEach((u) => strip(c, u, u + 0.09, 0.12)));
    fillPath(ctx, 'rgba(255,255,255,0.13)', (c) => (o.folds || [0.42, 0.7]).forEach((u) => strip(c, u + 0.09, u + 0.16, 0.2)));
  }
  if (trim && o.band) {
    const mid = (t) => row(ctx, t);
    const h = e.y1 - e.y0;
    ctx.strokeStyle = trim;
    ctx.lineWidth = o.band;
    ctx.beginPath();
    mid(1 - (o.band * 0.5 + 0.2) / h);
    ctx.stroke();
    if (o.band > 3) {
      ctx.strokeStyle = dark(trim, 0.45);
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      mid(1 - (o.band + 0.6) / h);
      ctx.stroke();
      ctx.fillStyle = dark(color, 0.35);
      ctx.beginPath();
      for (let u = 0.06; u < 1; u += 0.11) {
        const [x, y] = at(u, 1 - (o.band * 0.5 + 0.2) / h);
        c4(ctx, x, y, 1.1);
      }
      ctx.fill();
    }
  }
  if (o.split) {
    strokePath(ctx, lineOf(color), 0.9, (c) => col(c, o.split));
  }
  ctx.restore();
  strokePath(ctx, lineOf(color), 1, shape);
}

/** Tiny four-petal motif used in borders and prints. */
function c4(c, x, y, r) {
  c.moveTo(x, y - r);
  c.lineTo(x + r, y);
  c.lineTo(x, y + r);
  c.lineTo(x - r, y);
  c.closePath();
}

/** Cloth over the lap and shins when seated. k = knee, a = ankle, long = reaches the ankles. */
export function drawLapDrape(ctx, k, a, o) {
  const { color, trim, long } = o;
  const hem = long ? a.y - 5 : k.y + 11;
  const shape = (c) => {
    c.moveTo(-14, -7);
    c.bezierCurveTo(-2, -10, k.x - 12, k.y - 8.5, k.x, k.y - 7.4);
    c.bezierCurveTo(k.x + 8, k.y - 7, k.x + 9.4, k.y - 1, k.x + 8.6, k.y + 6);
    if (long) {
      c.lineTo(a.x + 9.5, hem);
      c.quadraticCurveTo(a.x + 1, hem + 3.4, a.x - 8.5, hem);
      c.lineTo(k.x - 9, k.y + 11);
    } else {
      c.lineTo(k.x + 7.4, hem);
      c.quadraticCurveTo(k.x, hem + 2, k.x - 8, hem - 1.6);
    }
    c.bezierCurveTo(k.x - 14, k.y + 9, -4, 9, -13, 7.4);
    c.quadraticCurveTo(-15, 0, -14, -7);
  };
  fillPath(ctx, color, shape);
  ctx.save();
  ctx.beginPath();
  shape(ctx);
  ctx.clip();
  if (o.pattern === 'check') {
    const grid = (c, off) => {
      for (let i = -1; i < 7; i++) {
        c.moveTo(-14 + i * 8 + off, -14);
        c.lineTo(-15 + i * 8 + off, 14);
      }
      for (let i = 0; i < 6; i++) {
        const y = hem - i * 6.5 + off * 0.5;
        c.moveTo(k.x - 14, y);
        c.lineTo(k.x + 14, y);
      }
      c.moveTo(-14, off - 2);
      c.quadraticCurveTo(k.x - 8, k.y - 2 + off, k.x + 9, k.y + off);
    };
    strokePath(ctx, 'rgba(20,8,40,0.2)', 2.4, (c) => grid(c, 0));
    strokePath(ctx, luma(color) > 0.6 ? 'rgba(30,60,90,0.2)' : 'rgba(255,255,255,0.2)', 0.9, (c) => grid(c, 3.4));
  } else if (o.pattern) {
    ctx.fillStyle = trim;
    ctx.globalAlpha *= 0.7;
    ctx.beginPath();
    [[-6, -2], [3, 1], [11, -3], [19, 2], [k.x + 3, k.y - 2], [k.x - 3, k.y + 11], [k.x + 3, k.y + 18]].forEach(([x, y]) => c4(ctx, x, y, 1.3));
    ctx.fill();
    ctx.globalAlpha /= 0.7;
  }
  // Underside of the thigh, the fold at the knee and pleats down the shin
  fillPath(ctx, SHADE, (c) => {
    c.moveTo(-15, 1);
    c.quadraticCurveTo(k.x - 12, 3, k.x - 5, k.y + 6);
    c.lineTo(a.x - 4, hem + 5);
    c.lineTo(a.x - 14, hem + 5);
    c.lineTo(-15, 12);
  });
  fillPath(ctx, SHADE, (c) => {
    c.moveTo(k.x + 1, k.y - 1);
    c.quadraticCurveTo(k.x + 4, k.y + 8, a.x + 2, hem + 4);
    c.lineTo(a.x + 5, hem + 4);
    c.quadraticCurveTo(k.x + 7, k.y + 8, k.x + 1, k.y - 1);
    c.moveTo(-6, -8);
    c.quadraticCurveTo(4, -5, 13, -5.5);
    c.quadraticCurveTo(4, -2.6, -6, -8);
  });
  if (trim && o.band) {
    strokePath(ctx, trim, o.band, (c) => {
      const y = hem - o.band * 0.5 - 0.3;
      const x = long ? a : k;
      c.moveTo(x.x - 14, y - (long ? 0 : 1.6));
      c.quadraticCurveTo(x.x + 1, y + 3, x.x + 14, y);
    });
  }
  ctx.restore();
  strokePath(ctx, lineOf(color), 1, shape);
}

/* ----------------------------------- Torso --------------------------------- */

function traceTorso(c, f) {
  if (f) {
    c.moveTo(-4.4, -52.4);
    c.bezierCurveTo(-9, -51.4, -12.8, -50, -13.4, -44.6);
    c.bezierCurveTo(-13.6, -36, -12, -27, -9.8, -17.5);
    c.bezierCurveTo(-10.4, -9, -13.4, -4, -13.8, 4);
    c.quadraticCurveTo(0, 7, 13.8, 4);
    c.bezierCurveTo(13, -4, 10.6, -9, 10.4, -17);
    c.bezierCurveTo(12.4, -21, 15.6, -26, 14.6, -32);
    c.bezierCurveTo(14, -37, 13.4, -40, 12.8, -44.8);
    c.bezierCurveTo(12.2, -50, 9.4, -51.4, 6.4, -52.4);
  } else {
    c.moveTo(-5.4, -53);
    c.bezierCurveTo(-11, -51.8, -15.8, -50.4, -16.4, -44.4);
    c.bezierCurveTo(-16.4, -34, -13.4, -22, -13, -12);
    c.quadraticCurveTo(-13, -4, -13.6, 4);
    c.quadraticCurveTo(0, 7, 14, 4);
    c.quadraticCurveTo(13.4, -4, 13.6, -12);
    c.bezierCurveTo(14.2, -22, 17.2, -32, 16.2, -44.6);
    c.bezierCurveTo(15.6, -50.4, 11.8, -51.8, 7.4, -53);
  }
  c.closePath();
}

export function gamcha(ctx, color) {
  const strip = (c) => {
    c.moveTo(-10.4, -52);
    c.bezierCurveTo(-7, -54.4, -2, -54, 0.6, -51.6);
    c.quadraticCurveTo(-0.4, -36, 0.4, -15);
    c.quadraticCurveTo(-4.4, -13.4, -9.4, -15);
    c.quadraticCurveTo(-10.8, -34, -10.4, -52);
  };
  fillPath(ctx, SHADE, (c) => {
    c.moveTo(0, -50);
    c.quadraticCurveTo(1.6, -34, 2, -13);
    c.lineTo(-7, -13);
    c.lineTo(-7, -50);
  });
  fillPath(ctx, color, strip);
  ctx.save();
  ctx.beginPath();
  strip(ctx);
  ctx.clip();
  strokePath(ctx, 'rgba(255,255,255,0.8)', 0.7, (c) => {
    [-8, -5, -2].forEach((x) => {
      c.moveTo(x - 0.6, -54);
      c.quadraticCurveTo(x - 0.4, -34, x + 0.4, -13);
    });
    for (let y = -49; y < -15; y += 4.4) {
      c.moveTo(-11, y);
      c.quadraticCurveTo(-5, y + 1.8, 2, y);
    }
  });
  strokePath(ctx, dark(color, 0.6), 1.5, (c) => {
    for (let y = -46.8; y < -15; y += 8.8) {
      c.moveTo(-11, y);
      c.quadraticCurveTo(-5, y + 1.8, 2, y);
    }
  });
  fillPath(ctx, SHADE, (c) => c.rect(-11, -55, 3.6, 44));
  ctx.restore();
  strokePath(ctx, dark(color, 0.75), 0.9, strip);
  strokePath(ctx, light(color, 0.55), 0.8, (c) => {
    for (let x = -8.8; x < 0.4; x += 1.5) {
      c.moveTo(x, -14.4);
      c.lineTo(x - 0.3, -11.4);
    }
  });
}

export function buttons(ctx, color, list, r = 0.95) {
  fillPath(ctx, color, (c) =>
    list.forEach(([x, y]) => {
      c.moveTo(x + r, y);
      c.arc(x, y, r, 0, TAU);
    })
  );
}

/** The finished upper body for one outfit, hip at 0,0. */
export function drawTorso(ctx, outfit, colors, skin, f, accessory, extras = [], mirrored = false) {
  const more = OUTFITS[outfit];
  const top = colors.top || '#4f46e5';
  const accent = colors.accent || '#facc15';
  const line = lineOf(top);
  const cloth = outfit === 'lungi-vest' || more?.skinTop ? skin : top;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const body = (c) => traceTorso(c, f);
  fillPath(ctx, cloth, body);
  ctx.save();
  ctx.beginPath();
  body(ctx);
  ctx.clip();
  // The front centre sits right of the middle in three-quarter view
  const mid = 3.8;

  if (more) {
    more.torso(ctx, { top, accent, bottom: colors.bottom || '#1e293b', skin, line, f, mirrored });
  } else if (outfit === 'lungi-vest') {
    fillPath(ctx, top, (c) => {
      c.moveTo(-11.6, -54);
      c.bezierCurveTo(-11, -44, -12.4, -38, -18, -33);
      c.lineTo(-18, 9);
      c.lineTo(18, 9);
      c.lineTo(18, -33);
      c.bezierCurveTo(12.4, -38, 11.6, -44, 11.8, -54);
      c.lineTo(8.4, -54);
      c.bezierCurveTo(8, -43, 0, -42, -4.6, -54);
    });
    strokePath(ctx, line, 1, (c) => {
      c.moveTo(-11.6, -54);
      c.bezierCurveTo(-11, -44, -12.4, -38, -18, -33);
      c.moveTo(18, -33);
      c.bezierCurveTo(12.4, -38, 11.6, -44, 11.8, -54);
    });
    strokePath(ctx, light(top, 0.4), 1.6, (c) => {
      c.moveTo(8.4, -54);
      c.bezierCurveTo(8, -43, 0, -42, -4.6, -54);
    });
    strokePath(ctx, 'rgba(255,255,255,0.12)', 0.8, (c) => {
      for (let x = -10; x < 14; x += 3) {
        c.moveTo(x, -38);
        c.lineTo(x * 0.92, 6);
      }
    });
  } else if (outfit === 'saree') {
    // Blouse, waist, then the pallu from the hip to the near shoulder
    fillPath(ctx, skin, (c) => {
      c.moveTo(-16, -19.5);
      c.quadraticCurveTo(0, -16.5, 16, -20.5);
      c.lineTo(16, -5);
      c.lineTo(-16, -5);
    });
    strokePath(ctx, accent, 1.6, (c) => {
      c.moveTo(-16, -20.3);
      c.quadraticCurveTo(0, -17.2, 16, -21.3);
    });
    fillPath(ctx, SHADE, (c) => {
      c.moveTo(-16, -19);
      c.quadraticCurveTo(0, -15.6, 16, -20);
      c.lineTo(16, -17.6);
      c.quadraticCurveTo(0, -13.6, -16, -16.6);
    });
    strokePath(ctx, dark(skin, 0.4), 0.8, (c) => {
      c.moveTo(7.4, -10.6);
      c.quadraticCurveTo(8, -9.4, 7.6, -8.4);
    });
    const s = colors.bottom || '#fb7185';
    fillPath(ctx, s, (c) => {
      c.moveTo(-16, -6.4);
      c.quadraticCurveTo(0, -3, 16, -8);
      c.lineTo(16, 9);
      c.lineTo(-16, 9);
    });
    strokePath(ctx, dark(s, 0.55), 0.9, (c) => {
      c.moveTo(-16, -6.4);
      c.quadraticCurveTo(0, -3, 16, -8);
    });
    const pallu = (c) => {
      c.moveTo(-15.5, -56);
      c.lineTo(-1.4, -56);
      c.bezierCurveTo(1, -40, 9.5, -26, 15.4, -13);
      c.lineTo(16, -2);
      c.bezierCurveTo(3, -4, -6, -14, -9.4, -26);
      c.quadraticCurveTo(-13, -38, -15.5, -56);
    };
    fillPath(ctx, light(s, 0.07), pallu);
    ctx.save();
    ctx.beginPath();
    pallu(ctx);
    ctx.clip();
    fillPath(ctx, SHADE, (c) => {
      [[-11, 7], [-7.4, 10.6], [-3.8, 14]].forEach(([a, b]) => {
        c.moveTo(a, -56);
        c.bezierCurveTo(a + 1.6, -36, b - 9, -20, b + 3, -5);
        c.lineTo(b + 3, -8);
        c.bezierCurveTo(b - 7, -22, a + 3.6, -36, a + 1.7, -56);
      });
    });
    ctx.fillStyle = accent;
    ctx.beginPath();
    [[-9, -44], [-5.6, -33], [-0.4, -23.4], [5.6, -14.6]].forEach(([x, y]) => c4(ctx, x, y, 1.2));
    ctx.fill();
    const edge = (c, d) => {
      c.moveTo(-1.4 - d, -56);
      c.bezierCurveTo(1 - d, -40 + d * 0.3, 9.5 - d * 0.8, -26 + d * 0.6, 15.4, -13 + d);
    };
    strokePath(ctx, accent, 3.4, (c) => edge(c, 1.6));
    strokePath(ctx, dark(accent, 0.5), 0.6, (c) => edge(c, 3.6));
    ctx.restore();
    strokePath(ctx, dark(s, 0.7), 0.9, pallu);
  } else if (outfit === 'kameez') {
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    [[-9, -30], [10, -24], [-6, -18], [4.5, -12], [-9, -5], [10.4, -4], [-2, 0]].forEach(([x, y]) => c4(ctx, x, y, 1.1));
    ctx.fill();
    ctx.globalAlpha = 1;
    // Embroidered yoke
    fillPath(ctx, dark(top, 0.25), (c) => {
      c.moveTo(-4.6, -54);
      c.bezierCurveTo(-4, -42, 0, -33, mid, -27);
      c.bezierCurveTo(8, -33, 10, -42, 10, -54);
    });
    strokePath(ctx, accent, 1.2, (c) => {
      c.moveTo(-4.6, -54);
      c.bezierCurveTo(-4, -42, 0, -33, mid, -27);
      c.bezierCurveTo(8, -33, 10, -42, 10, -54);
    });
    buttons(ctx, accent, [[mid - 0.2, -40], [mid, -36], [mid, -32]], 0.9);
    // Dupatta across the chest
    const d = light(accent, 0.12);
    const wrap = (c) => {
      c.moveTo(-15, -50);
      c.bezierCurveTo(-9, -38, 8, -35, 15, -49);
      c.lineTo(10.4, -53);
      c.bezierCurveTo(6, -45, -3, -45, -8.6, -54);
    };
    fillPath(ctx, d, wrap);
    strokePath(ctx, dark(d, 0.4), 0.8, (c) => {
      wrap(c);
      c.moveTo(-12, -50);
      c.bezierCurveTo(-6, -41, 6, -39.6, 12.6, -50);
      c.moveTo(-9.8, -51);
      c.bezierCurveTo(-4, -43.6, 5, -42.4, 11, -51);
    });
  } else if (outfit === 'formal') {
    fillPath(ctx, '#f7f8fc', (c) => {
      c.moveTo(-3.6, -54);
      c.lineTo(11, -54);
      c.lineTo(mid + 0.6, -21);
    });
    fillPath(ctx, SHADE2, (c) => {
      c.moveTo(-3.6, -54);
      c.lineTo(1, -54);
      c.lineTo(mid + 0.4, -23);
    });
    if (f) {
      buttons(ctx, '#c3c9d8', [[mid, -42], [mid + 0.2, -36], [mid + 0.4, -30]], 0.8);
    } else {
      fillPath(ctx, accent, (c) => {
        c.moveTo(mid - 1.5, -47.6);
        c.lineTo(mid + 1.7, -47.6);
        c.lineTo(mid + 3, -28);
        c.lineTo(mid + 0.4, -23.4);
        c.lineTo(mid - 2.2, -28);
      });
      fillPath(ctx, dark(accent, 0.3), (c) => {
        c.moveTo(mid - 2, -50.6);
        c.lineTo(mid + 2.2, -50.6);
        c.lineTo(mid + 1.5, -46.6);
        c.lineTo(mid - 1.3, -46.6);
      });
      strokePath(ctx, 'rgba(255,255,255,0.35)', 1, (c) => {
        [-43, -38, -33].forEach((y) => {
          c.moveTo(mid - 1.8, y + 1.6);
          c.lineTo(mid + 2, y - 1);
        });
      });
    }
    const lapel = light(top, 0.08);
    [-1, 1].forEach((s) => {
      const path = (c) => {
        const w = s < 0 ? 1.12 : 0.78;
        c.moveTo(mid + s * 6.6 * w, -54);
        c.lineTo(mid + s * 11.4 * w, -42.6);
        c.lineTo(mid + s * 8 * w, -40.6);
        c.lineTo(mid + s * 9.4 * w, -37.6);
        c.lineTo(mid + 0.5, -19);
        c.closePath();
      };
      fillPath(ctx, lapel, path);
      strokePath(ctx, line, 0.9, path);
    });
    strokePath(ctx, line, 0.9, (c) => {
      c.moveTo(mid + 0.5, -19);
      c.quadraticCurveTo(mid + 0.6, -6, mid + 2, 8);
      c.moveTo(-11, -9);
      c.lineTo(-4.4, -8);
    });
    buttons(ctx, dark(top, 0.6), [[mid + 2.6, -15], [mid + 2.8, -8]], 1.15);
    fillPath(ctx, '#ffffff', (c) => {
      c.moveTo(-9.6, -34);
      c.lineTo(-7.6, -37);
      c.lineTo(-6, -34.6);
      c.lineTo(-4.4, -36.4);
      c.lineTo(-4, -33.4);
    });
    strokePath(ctx, line, 0.8, (c) => {
      c.moveTo(-10.2, -33.8);
      c.lineTo(-3.6, -33);
    });
  } else if (outfit === 'doctor-coat') {
    fillPath(ctx, accent, (c) => {
      c.moveTo(-4, -54);
      c.lineTo(11, -54);
      c.lineTo(mid + 0.8, -24);
      c.lineTo(mid + 3, 9);
      c.lineTo(mid - 1.4, 9);
      c.lineTo(mid - 0.4, -24);
    });
    fillPath(ctx, skin, (c) => {
      c.moveTo(-1.4, -54);
      c.lineTo(8.6, -54);
      c.lineTo(mid, -44);
    });
    const coat = light(top, 0.02);
    [-1, 1].forEach((s) => {
      const w = s < 0 ? 1.12 : 0.78;
      const path = (c) => {
        c.moveTo(mid + s * 6.8 * w, -54);
        c.lineTo(mid + s * 11 * w, -43);
        c.lineTo(mid + s * 7.8 * w, -41);
        c.lineTo(mid + s * 9 * w, -38);
        c.lineTo(mid + s * 0.6, -22);
        c.closePath();
      };
      fillPath(ctx, coat, path);
      strokePath(ctx, line, 0.8, path);
    });
    strokePath(ctx, line, 0.9, (c) => {
      c.moveTo(mid - 0.6, -22);
      c.lineTo(mid - 1.6, 9);
      c.moveTo(mid + 0.8, -22);
      c.lineTo(mid + 3, 9);
      c.rect(-11, -14, 8, 9);
      c.rect(-11, -35, 6.4, 7);
    });
    fillPath(ctx, '#e02f3d', (c) => {
      c.rect(-9.6, -32.6, 3.6, 1.2);
      c.rect(-8.4, -33.8, 1.2, 3.6);
    });
    strokePath(ctx, '#2563eb', 1.1, (c) => {
      c.moveTo(-6, -36.6);
      c.lineTo(-6, -32);
    });
  } else if (outfit === 'police') {
    strokePath(ctx, line, 0.9, (c) => {
      c.moveTo(mid, -50);
      c.quadraticCurveTo(mid + 0.8, -26, mid, 4);
    });
    buttons(ctx, accent, [[mid + 1.8, -42], [mid + 2, -33], [mid + 1.9, -24], [mid + 1.6, -15]], 1);
    [[-10.4, 7.2], [8.4, 5.4]].forEach(([x, w]) => {
      fillPath(ctx, dark(top, 0.12), (c) => c.rect(x, -37, w, 8.4));
      strokePath(ctx, line, 0.8, (c) => {
        c.rect(x, -37, w, 8.4);
        c.moveTo(x, -34.4);
        c.lineTo(x + w / 2, -33);
        c.lineTo(x + w, -34.4);
      });
    });
    fillPath(ctx, '#f8fafc', (c) => c.rect(-10, -40.6, 6.6, 2.2));
    star(ctx, 11, -41, 2.9, accent);
    // Lanyard and duty belt
    strokePath(ctx, '#d6263b', 1.2, (c) => {
      c.moveTo(-13, -48);
      c.quadraticCurveTo(-13, -34, -7, -33);
    });
    fillPath(ctx, '#17131c', (c) => {
      c.moveTo(-18, -4.4);
      c.quadraticCurveTo(0, -1, 18, -5);
      c.lineTo(18, 0.6);
      c.quadraticCurveTo(0, 4.4, -18, 1);
    });
    fillPath(ctx, '#e2b13c', (c) => c.roundRect(mid - 2.6, -3.2, 6, 5, 1));
    fillPath(ctx, '#17131c', (c) => c.rect(mid - 1.2, -1.8, 3.2, 2.2));
  } else if (outfit === 'panjabi-pajama') {
    const trimC = blend(accent, top, 0.12);
    fillPath(ctx, light(top, luma(top) > 0.7 ? 0 : 0.12), (c) => c.roundRect(mid - 2.6, -52, 5, 28, 1));
    strokePath(ctx, trimC, 1, (c) => {
      c.moveTo(mid - 2.6, -51);
      c.lineTo(mid - 2.4, -24);
      c.lineTo(mid, -21.6);
      c.lineTo(mid + 2.4, -24);
      c.lineTo(mid + 2.4, -51);
    });
    strokePath(ctx, trimC, 0.9, (c) => {
      for (let i = 0; i < 6; i++) {
        const y = -47 + i * 4.4;
        c.moveTo(mid - 5.4, y);
        c.quadraticCurveTo(mid - 3.6, y + 2.4, mid - 5.2, y + 3.6);
        c.moveTo(mid + 5, y);
        c.quadraticCurveTo(mid + 3.6, y + 2.4, mid + 4.9, y + 3.6);
      }
    });
    buttons(ctx, '#e8b93e', [[mid, -46], [mid, -39], [mid, -32]], 1.05);
  } else if (outfit === 'uniform-boy' || outfit === 'uniform-girl') {
    if (outfit === 'uniform-boy') {
      strokePath(ctx, '#b9c1d3', 0.9, (c) => {
        c.moveTo(mid, -50);
        c.lineTo(mid, 6);
        c.rect(-10, -36, 7, 8);
      });
      fillPath(ctx, accent, (c) => {
        c.moveTo(mid - 1.4, -47.4);
        c.lineTo(mid + 1.6, -47.4);
        c.lineTo(mid + 2.8, -23);
        c.lineTo(mid + 0.2, -19);
        c.lineTo(mid - 2.4, -23);
      });
      fillPath(ctx, dark(accent, 0.3), (c) => c.roundRect(mid - 2, -50.6, 4.4, 4, 1));
      strokePath(ctx, 'rgba(255,255,255,0.6)', 1, (c) => {
        [-41, -35, -29].forEach((y) => {
          c.moveTo(mid - 2, y + 1.6);
          c.lineTo(mid + 2.2, y - 0.6);
        });
      });
      star(ctx, -6.5, -32, 2, colors.bottom || '#1e3a8a');
      fillPath(ctx, '#2b2230', (c) => {
        c.moveTo(-18, -4);
        c.quadraticCurveTo(0, -1, 18, -5);
        c.lineTo(18, 0);
        c.quadraticCurveTo(0, 3.6, -18, 0.4);
      });
      fillPath(ctx, '#d9dee8', (c) => c.roundRect(mid - 2.4, -3, 5, 4.4, 0.8));
    } else {
      // White V sash and belt over the school dress
      const sash = colors.bottom || '#f8fafc';
      ctx.lineCap = 'butt';
      strokePath(ctx, dark(sash, 0.5), 5.6, (c) => {
        c.moveTo(-10, -54);
        c.quadraticCurveTo(-4, -36, mid + 0.6, -19);
        c.moveTo(12, -54);
        c.quadraticCurveTo(9.4, -36, mid + 0.6, -19);
      });
      strokePath(ctx, sash, 4.2, (c) => {
        c.moveTo(-10, -54);
        c.quadraticCurveTo(-4, -36, mid + 0.6, -19);
        c.moveTo(12, -54);
        c.quadraticCurveTo(9.4, -36, mid + 0.6, -19);
      });
      strokePath(ctx, dark(sash, 0.5), 6, (c) => {
        c.moveTo(-18, -17.4);
        c.quadraticCurveTo(0, -14, 18, -18);
      });
      strokePath(ctx, sash, 4.6, (c) => {
        c.moveTo(-18, -17.4);
        c.quadraticCurveTo(0, -14, 18, -18);
      });
    }
  } else if (outfit === 'ghost') {
    strokePath(ctx, dark(top, 0.3), 1, (c) => {
      [[-8, -4], [-1, 2], [7, 7]].forEach(([a, b]) => {
        c.moveTo(a, -46);
        c.quadraticCurveTo(a - 1, -22, b, 8);
      });
    });
  } else if (outfit === 'lungi-fatua') {
    fillPath(ctx, light(top, 0.1), (c) => c.roundRect(mid - 2, -52, 4.4, 25, 1));
    strokePath(ctx, dark(top, 0.55), 0.8, (c) => {
      c.roundRect(mid - 2, -52, 4.4, 25, 1);
      c.rect(7.6, -11, 7, 8);
    });
    buttons(ctx, '#fdf6e6', [[mid + 0.2, -45], [mid + 0.2, -38], [mid + 0.2, -31]], 1);
  } else {
    // Casual shirt over a white tee
    fillPath(ctx, '#f8fafc', (c) => {
      c.moveTo(-2.4, -54);
      c.lineTo(10, -54);
      c.lineTo(mid + 0.4, -38);
    });
    strokePath(ctx, line, 0.9, (c) => {
      c.moveTo(-2.4, -54);
      c.lineTo(mid + 0.4, -38);
      c.lineTo(10, -54);
      c.moveTo(mid + 0.4, -38);
      c.quadraticCurveTo(mid + 1, -18, mid, 6);
    });
    strokePath(ctx, dark(top, 0.5), 0.8, (c) => {
      c.moveTo(-10.4, -36);
      c.lineTo(-3.4, -35.4);
      c.lineTo(-3.4, -28.6);
      c.lineTo(-6.8, -26.6);
      c.lineTo(-10.2, -28.8);
      c.closePath();
    });
    buttons(ctx, light(top, 0.7), [[mid + 2.2, -31], [mid + 2.2, -22], [mid + 2, -13], [mid + 1.8, -4]], 0.95);
    strokePath(ctx, light(top, 0.35), 0.7, (c) => {
      c.moveTo(-18, 1.4);
      c.quadraticCurveTo(0, 4.4, 18, 1.2);
    });
  }

  // Shape: back side in shade, creases, chin shadow, and a lit front edge
  const w = f ? 13.4 : 16;
  fillPath(ctx, SHADE, (c) => {
    c.moveTo(-w - 3, -53);
    c.bezierCurveTo(-w + 7, -36, -w + 8, -14, -w + 6, 9);
    c.lineTo(-w - 5, 9);
  });
  fillPath(ctx, SHADE, (c) => c.ellipse(2.4, -51.5, f ? 8.6 : 10.2, 5.4, 0, 0, TAU));
  fillPath(ctx, SHADE2, (c) => {
    c.moveTo(w - 1, -36);
    c.quadraticCurveTo(7, -32, 0, -31.6);
    c.quadraticCurveTo(8, -29.4, w, -32);
    c.moveTo(-8, -13);
    c.quadraticCurveTo(1, -7.6, 12, -12);
    c.quadraticCurveTo(3, -4.4, -8, -10);
    if (f) {
      c.moveTo(13.6, -29);
      c.quadraticCurveTo(8, -22.6, 0, -25);
      c.quadraticCurveTo(8, -19, 14, -26);
    }
  });
  ctx.lineCap = 'round';
  strokePath(ctx, 'rgba(255,255,255,0.28)', 1.7, (c) => {
    c.moveTo(w - 1.8, -47);
    c.quadraticCurveTo(w - 0.6, -39, w - 1.7, -31);
  });
  if (outfit === 'lungi-fatua' && accessory === 'gamcha') gamcha(ctx, accent);
  extras.forEach((id) => EXTRAS[id]?.(ctx, { top, accent, bottom: colors.bottom || '#1e293b', skin }));
  if (accessory === 'stethoscope') {
    strokePath(ctx, '#2f3646', 1.9, (c) => {
      c.moveTo(-5.4, -54);
      c.bezierCurveTo(-7, -40, -3, -34, 0.6, -31);
      c.moveTo(11.4, -54);
      c.bezierCurveTo(12.6, -40, 7.6, -34, 4, -31);
      c.moveTo(2.4, -31);
      c.quadraticCurveTo(2.6, -26, 7, -24);
    });
    buttons(ctx, '#9aa6b8', [[8.4, -23.2]], 3);
    buttons(ctx, '#e6ebf2', [[8.8, -23.8]], 1.7);
  }
  ctx.restore();
  // The hem line belongs to the garment below
  ctx.save();
  ctx.beginPath();
  const open = outfit === 'casual' || outfit === 'lungi-vest' || outfit === 'formal' || outfit === 'uniform-boy' || outfit === 'police' || (more && !more.tunic && !more.wrap);
  ctx.rect(-40, -70, 80, open ? 90 : 69);
  ctx.clip();
  strokePath(ctx, lineOf(outfit === 'saree' ? blend(top, colors.bottom || top, 0.5) : cloth), 1, body);
  ctx.restore();
}

export function star(ctx, x, y, r, color) {
  fillPath(ctx, color, (c) => {
    for (let i = 0; i < 10; i++) {
      const a = -PI / 2 + (i / 10) * TAU;
      const q = i % 2 ? r * 0.45 : r;
      c.lineTo(x + cos(a) * q, y + sin(a) * q);
    }
  });
}

/** Neck and collar in torso space. */
export function drawNeck(ctx, outfit, colors, skin, f) {
  const w = f ? 3.9 : 5.3;
  const top = colors.top || '#4f46e5';
  const deep = outfit === 'saree' ? 9 : outfit === 'kameez' || outfit === 'lungi-vest' ? 7 : 3;
  ctx.lineJoin = 'round';
  fillPath(ctx, skin, (c) => {
    c.moveTo(1 - w, -66);
    c.bezierCurveTo(1 - w, -57, -w - 1, -54.6, -w - 3.2, -52.2);
    c.quadraticCurveTo(2.6, -52 + deep * 1.7, w + 5.4, -52.2);
    c.bezierCurveTo(w + 2, -54.6, 1 + w, -57, 1 + w, -66);
  });
  // Shadow under the jaw
  fillPath(ctx, dark(skin, 0.34), (c) => {
    c.moveTo(1 - w, -66);
    c.lineTo(1 + w, -66);
    c.lineTo(1.4 + w, -58.5);
    c.quadraticCurveTo(2, -52.6, 0.6 - w, -57);
  });
  strokePath(ctx, dark(skin, 0.6), 0.9, (c) => {
    c.moveTo(1 - w, -62);
    c.bezierCurveTo(1 - w, -57, -w - 1, -54.6, -w - 3.2, -52.2);
    c.moveTo(w + 5.4, -52.2);
    c.bezierCurveTo(w + 2, -54.6, 1 + w, -57, 1 + w, -62);
  });

  const wings = (col) => {
    [-1, 1].forEach((s) => {
      const k = s < 0 ? 1.08 : 0.82;
      const path = (c) => {
        c.moveTo(3 + s * 5.4 * k, -56.8);
        c.quadraticCurveTo(3 + s * 9 * k, -54, 3 + s * 10 * k, -51);
        c.lineTo(3 + s * 5.4 * k, -44.6);
        c.lineTo(3.6, -50.2);
        c.quadraticCurveTo(3 + s * 3.4 * k, -52.4, 3 + s * 5.4 * k, -56.8);
      };
      fillPath(ctx, s < 0 ? dark(col, 0.08) : col, path);
      strokePath(ctx, lineOf(col), 0.9, path);
    });
  };
  const collar = OUTFITS[outfit]?.collar;
  if (collar === 'crew') {
    strokePath(ctx, dark(top, 0.5), 3, (c) => { c.moveTo(-w - 3, -53.4); c.quadraticCurveTo(2.6, -45.6, w + 5, -53.4); });
    strokePath(ctx, light(top, 0.16), 1.8, (c) => { c.moveTo(-w - 3, -53.4); c.quadraticCurveTo(2.6, -45.6, w + 5, -53.4); });
  } else if (collar === 'hood') {
    const hood = (c) => { c.moveTo(-w - 7, -54); c.quadraticCurveTo(-w - 8, -61, -w - 1, -60); c.quadraticCurveTo(-1, -51, 3, -48.6); c.quadraticCurveTo(8, -52, w + 4, -59); c.quadraticCurveTo(w + 9, -58, w + 7.6, -53); c.quadraticCurveTo(4, -40, -w - 7, -54); };
    fillPath(ctx, light(top, 0.08), hood);
    strokePath(ctx, lineOf(top), 0.9, hood);
  } else if (collar === 'fur' || collar === 'ruff') {
    const n = collar === 'fur' ? 8 : 7;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const [x, y, r] = [-w - 5 + u * (w * 2 + 13), -54 + sin(u * PI) * 7, collar === 'fur' ? 3.6 : 4.4];
      const col = collar === 'fur' ? '#fbf7ee' : i % 2 ? '#ffffff' : colors.accent || '#facc15';
      fillPath(ctx, dark(col, 0.4), (c) => c4(c, x, y, r + 0.7));
      fillPath(ctx, col, (c) => c4(c, x, y, r));
      if (collar === 'fur' && i % 2) fillPath(ctx, '#2a2230', (c) => c.ellipse(x, y + 0.6, 0.8, 1.6, 0, 0, TAU));
    }
  } else if (collar === 'white' || outfit === 'formal' || outfit === 'uniform-boy' || outfit === 'uniform-girl') wings('#ffffff');
  else if (collar === 'own' || outfit === 'police' || outfit === 'casual') wings(light(top, 0.08));
  else if (collar === 'band' || outfit === 'panjabi-pajama' || outfit === 'lungi-fatua') {
    const band = (c) => {
      c.moveTo(-w - 1.2, -56.4);
      c.quadraticCurveTo(2.6, -47.4, w + 4, -56.4);
      c.lineTo(w + 4.8, -52.6);
      c.quadraticCurveTo(2.8, -43.4, -w - 2.4, -52.6);
    };
    fillPath(ctx, light(top, 0.08), band);
    strokePath(ctx, outfit === 'panjabi-pajama' ? dark(colors.accent || '#b45309', 0.15) : lineOf(top), 0.9, (c) => {
      band(c);
      c.closePath();
    });
  } else if (collar === 'jewel' || outfit === 'saree' || outfit === 'kameez') {
    const drop = deep * 0.85;
    strokePath(ctx, '#b97a14', 1.7, (c) => {
      c.moveTo(-w - 1.6, -54);
      c.quadraticCurveTo(2.6, -50 + drop * 1.7, w + 3.6, -54);
    });
    strokePath(ctx, '#f3c544', 0.9, (c) => {
      c.moveTo(-w - 1.6, -54);
      c.quadraticCurveTo(2.6, -50 + drop * 1.7, w + 3.6, -54);
    });
    const y = -52 + drop * 0.86 + 1.6;
    fillPath(ctx, '#f3c544', (c) => c4(c, 2.7, y, 2.3));
    fillPath(ctx, '#c81e4a', (c) => c.arc(2.7, y, 0.9, 0, TAU));
  }
}

/* ----------------------------------- Face ---------------------------------- */

const CREASE = 'rgba(110,48,30,0.34)';

function traceFace(c, f, kid, j) {
  if (kid) {
    c.moveTo(-16, -5);
    c.bezierCurveTo(-17.4, -25, 15.4, -26, 16.2, -6);
    c.bezierCurveTo(16.4, -1.4, 15.6, 0, 16.2, 3.4);
    c.bezierCurveTo(16.8, 9, 14.2, 13.4 + j * 0.6, 9.6, 16.4 + j);
    c.bezierCurveTo(4.4, 19 + j, -2.4, 18.4 + j, -7.4, 14.8 + j * 0.5);
    c.bezierCurveTo(-12.8, 11, -15.6, 4, -16, -5);
  } else if (f) {
    c.moveTo(-15.4, -5);
    c.bezierCurveTo(-16.8, -24.6, 14.8, -25.6, 15.6, -6.4);
    c.bezierCurveTo(15.8, -2.6, 14.7, -0.8, 15.3, 2.4);
    c.bezierCurveTo(15.8, 7, 13.4, 12.4 + j * 0.6, 9.6, 16.6 + j);
    c.bezierCurveTo(7, 19.6 + j, 3.6, 19.8 + j, 0.8, 18 + j);
    c.bezierCurveTo(-6.4, 14.4 + j * 0.6, -13.4, 8, -15.4, -5);
  } else {
    c.moveTo(-15.6, -5);
    c.bezierCurveTo(-17, -24.8, 15, -25.8, 15.9, -6.6);
    c.bezierCurveTo(16.3, -3, 15, -1, 15.7, 2.4);
    c.bezierCurveTo(16.4, 7.4, 14.9, 12.6 + j * 0.6, 12.2, 16.4 + j);
    c.bezierCurveTo(10, 20.4 + j, 4.4, 21.2 + j, 0.6, 19.6 + j);
    c.bezierCurveTo(-6.4, 17 + j * 0.7, -13, 11.6, -15.6, -5);
  }
}

/** Face, ear and shading. Eyes and mouth are drawn live on top. */
export function drawFace(ctx, meta, skin, jaw) {
  const f = meta.isFemale;
  const line = dark(skin, 0.62);
  const face = (c) => traceFace(c, f, meta.kid, jaw);
  ctx.lineCap = 'round';
  const g = ctx.createRadialGradient(6, -6, 2, 1, 0, 25);
  g.addColorStop(0, light(skin, 0.22));
  g.addColorStop(0.62, skin);
  g.addColorStop(1, dark(skin, 0.13));
  fillPath(ctx, g, face);
  ctx.save();
  ctx.beginPath();
  face(ctx);
  ctx.clip();
  // Jaw and temple shade
  fillPath(ctx, dark(skin, 0.22), (c) => {
    c.moveTo(-18, -8);
    c.lineTo(-11.6, -8);
    c.bezierCurveTo(-10.6, 4, -5, 13.4 + jaw * 0.6, 4, 17.4 + jaw);
    c.bezierCurveTo(7, 18.6 + jaw, 10, 17.4 + jaw, 13, 14 + jaw);
    c.lineTo(12, 26);
    c.lineTo(-18, 24);
  });
  // Shadow the hair casts on the forehead
  fillPath(ctx, dark(skin, 0.2), (c) => {
    c.moveTo(-18, -26);
    c.lineTo(19, -26);
    c.lineTo(17, -8);
    c.quadraticCurveTo(14, -14.6, 5, -14.4);
    c.quadraticCurveTo(-8, -14.4, -12, -3);
    c.lineTo(-18, -4);
  });
  const blush = f || meta.kid ? 'rgba(232,72,92,' : 'rgba(206,84,48,';
  [[-3.4, 6.6, 5.6, 0.34], [13, 6.4, 3.6, 0.3]].forEach(([x, y, r, a]) => {
    const b = ctx.createRadialGradient(x, y, 0, x, y, r);
    b.addColorStop(0, `${blush}${f || meta.kid ? a : a * 0.55})`);
    b.addColorStop(1, `${blush}0)`);
    ctx.fillStyle = b;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  });
  // Nose: soft side plane, then tip and nostril
  fillPath(ctx, dark(skin, 0.17), (c) => {
    c.moveTo(7.2, -3.6);
    c.quadraticCurveTo(7.6, 2, 5.4, 6);
    c.quadraticCurveTo(7.4, 7.8, 9.4, 7);
    c.quadraticCurveTo(8.2, 2, 7.2, -3.6);
  });
  strokePath(ctx, 'rgba(255,255,255,0.42)', 1.3, (c) => {
    c.moveTo(9.4, -1);
    c.quadraticCurveTo(10.2, 2.6, 10.6, 4.4);
  });
  ctx.restore();
  strokePath(ctx, line, f ? 1.05 : 1.25, (c) => {
    c.moveTo(11, 2.8);
    c.quadraticCurveTo(13, 5.8, 11, 7);
    c.quadraticCurveTo(9.4, 7.7, 7.8, 7.1);
    c.moveTo(5.8, 6);
    c.quadraticCurveTo(5.3, 6.8, 6.2, 7.1);
  });
  strokePath(ctx, line, 0.9, face);
  // Near ear
  const ear = (c) => {
    c.moveTo(-11.6, -2.4);
    c.bezierCurveTo(-14.4, -6.4, -18.2, -3.4, -17, 1.4);
    c.bezierCurveTo(-16.2, 5, -14.4, 7.6, -12.2, 6.8);
    c.quadraticCurveTo(-10.6, 5.8, -11, 3.4);
  };
  fillPath(ctx, dark(skin, 0.07), ear);
  strokePath(ctx, line, 0.95, ear);
  strokePath(ctx, dark(skin, 0.42), 0.8, (c) => {
    c.moveTo(-12.6, -1.8);
    c.quadraticCurveTo(-15.6, -3.2, -15.2, 0.6);
    c.moveTo(-14.6, 1.6);
    c.quadraticCurveTo(-12.6, 1.2, -13, 4);
  });
  if (meta.elder) {
    strokePath(ctx, CREASE, 0.9, (c) => {
      c.moveTo(3, 7.6);
      c.quadraticCurveTo(0.2, 10, 0.2, 13);
      c.moveTo(-4.6, 1.4);
      c.lineTo(-7.4, 0.6);
      c.moveTo(-4.4, 2.8);
      c.lineTo(-7, 3.2);
      c.moveTo(-1.6, 4.4);
      c.quadraticCurveTo(1, 5.6, 3.6, 4.6);
      c.moveTo(1, -12.4);
      c.quadraticCurveTo(6.6, -13.6, 12, -12);
    });
  }
}

const BROW = {
  // [outer y, middle lift, inner y] relative to the resting brow
  neutral: [0, 0, 0],
  happy: [-0.4, -1.3, -0.5],
  excited: [-1, -2.2, -1],
  laugh: [-0.6, -1.8, -0.8],
  sad: [1.8, -0.4, -2.6],
  angry: [-1.9, 0.5, 2.7],
  surprised: [-2.4, -4, -2.8],
  scared: [0.4, -2.6, -4],
};

export function drawEyes(ctx, meta, hair, expression, lids, lookX, lookY) {
  const f = meta.isFemale;
  const smile = expression === 'happy' || expression === 'laugh' || expression === 'excited';
  const lash = '#2a1720';
  const close = min(1, max(-0.25, lids + (expression === 'angry' ? 0.16 : 0) + (expression === 'surprised' ? -0.2 : 0)));
  ctx.lineCap = 'round';
  [
    { x: -0.4, y: -1, rx: 4.5, ry: meta.kid ? 5.4 : 4.7, near: 1 },
    { x: 11, y: -1, rx: 3.3, ry: meta.kid ? 5.1 : 4.4, near: 0 },
  ].forEach((e) => {
    ctx.save();
    ctx.translate(e.x, e.y);
    const topY = mixN(-e.ry, e.ry * 0.42, max(0, close)) + (close < 0 ? close * 3 : 0);
    const botY = e.ry * (smile ? 0.62 : 0.86);
    const lidTop = (c) => c.bezierCurveTo(-e.rx * 0.66, topY * 1.24, e.rx * 0.62, topY * 1.28, e.rx, 0.1);
    if (close > 0.86) {
      strokePath(ctx, lash, f ? 1.8 : 1.5, (c) => {
        c.moveTo(-e.rx, smile ? 1.8 : 0.6);
        c.quadraticCurveTo(0, smile ? -2.4 : 3.6, e.rx, smile ? 1.6 : 0.6);
        if (f) {
          const o = e.near ? -1 : 1;
          c.moveTo(o * e.rx, smile ? 1.8 : 0.6);
          c.lineTo(o * (e.rx + 1.7), smile ? 1 : 1.5);
        }
      });
      ctx.restore();
      return;
    }
    const shape = (c) => {
      c.moveTo(-e.rx, 0.4);
      lidTop(c);
      c.bezierCurveTo(e.rx * 0.7, botY * 1.24, -e.rx * 0.7, botY * 1.24, -e.rx, 0.4);
    };
    fillPath(ctx, '#fffdfa', shape);
    ctx.save();
    ctx.beginPath();
    shape(ctx);
    ctx.clip();
    const ix = 0.5 + lookX * 1.05;
    const iy = 0.1 + lookY * 0.9;
    const ir = e.ry * 0.7;
    const sq = e.near ? 0.92 : 0.8; // the iris is an ellipse in perspective
    const disc = (r, col, dy = 0) => fillPath(ctx, col, (c) => c.ellipse(ix, iy + dy, r * sq, r, 0, 0, TAU));
    disc(ir, '#33190f');
    disc(ir * 0.84, '#6e3d1f', 0.25);
    fillPath(ctx, '#a9672f', (c) => c.ellipse(ix, iy + ir * 0.42, ir * 0.56 * sq, ir * 0.4, 0, 0, TAU));
    disc(ir * 0.46, '#120709');
    fillPath(ctx, 'rgba(58,26,60,0.26)', (c) => c.rect(-e.rx - 1, topY * 1.3 - 1, e.rx * 2 + 2, e.ry * 0.62 + 1));
    fillPath(ctx, '#ffffff', (c) => {
      c.ellipse(ix + 1.05, iy - 1.35, 1.05, 1.2, 0, 0, TAU);
      c.moveTo(ix - 0.6, iy + 1.5);
      c.arc(ix - 1.1, iy + 1.5, 0.5, 0, TAU);
    });
    ctx.restore();
    // Upper lash: thicker in the middle, with a small wing
    ctx.fillStyle = lash;
    ctx.beginPath();
    ctx.moveTo(-e.rx - 0.3, 0.7);
    lidTop(ctx);
    const t = f ? (meta.kid ? 1.5 : 1.9) : 1.45;
    if (e.near && f) {
      ctx.bezierCurveTo(e.rx * 0.6, topY * 1.28 - t * 0.7, -e.rx * 0.7, topY * 1.24 - t * 1.5, -e.rx - 2.2, -1.5);
    } else if (f) {
      ctx.lineTo(e.rx + 1.5, -1.5);
      ctx.bezierCurveTo(e.rx * 0.7, topY * 1.28 - t * 1.5, -e.rx * 0.7, topY * 1.24 - t * 0.8, -e.rx - 0.3, 0.7);
    } else {
      ctx.bezierCurveTo(e.rx * 0.62, topY * 1.28 - t, -e.rx * 0.7, topY * 1.24 - t * 1.1, -e.rx - 0.5, 0.2);
    }
    ctx.fill();
    strokePath(ctx, CREASE, 0.85, (c) => {
      c.moveTo(-e.rx * 0.8, topY * 0.95 - 1.7);
      c.quadraticCurveTo(0, topY * 1.18 - 2.6, e.rx * 0.8, topY * 0.95 - 1.8);
      if (smile || meta.elder) {
        c.moveTo(-e.rx * 0.62, botY + 1.1);
        c.quadraticCurveTo(0, botY + 0.5, e.rx * 0.6, botY + 0.5);
      }
    });
    ctx.restore();
  });

  const [a, b, c0] = BROW[expression] || BROW.neutral;
  const w = f ? 1.7 : meta.kid ? 1.9 : 2.7;
  const y = f ? -10 : -9.4;
  fillPath(ctx, luma(hair) > 0.6 ? dark(hair, 0.16) : blend(hair, '#1a0f0d', 0.3), (c) => {
    // near brow, then the foreshortened far brow
    c.moveTo(-6.2, y + 1.4 + a);
    c.quadraticCurveTo(-1.6, y - 2.6 + b - w * 0.3, 4.2, y - 0.6 + c0 - w * 0.4);
    c.quadraticCurveTo(4.9, y + c0, 4.2, y - 0.4 + c0 + w * 0.6);
    c.quadraticCurveTo(-1.2, y - 1.4 + b + w * 0.55, -6.2, y + 1.4 + a);
    c.moveTo(15.2, y + 1 + a);
    c.quadraticCurveTo(13.2, y - 2.4 + b - w * 0.3, 8.6, y - 0.6 + c0 - w * 0.4);
    c.quadraticCurveTo(8, y + c0, 8.6, y - 0.4 + c0 + w * 0.6);
    c.quadraticCurveTo(12.4, y - 1.4 + b + w * 0.5, 15.2, y + 1 + a);
  });
}

/** Mouth targets for each sound, eased by the renderer: open, width, smile. */
export const MOUTHS = {
  closed: { o: 0, w: 1 },
  mm: { o: 0, w: 0.9 },
  slight: { o: 0.26, w: 0.9 },
  ah: { o: 0.62, w: 0.96 },
  ee: { o: 0.32, w: 1.12 },
  oh: { o: 0.5, w: 0.6 },
};

/** Lip-sync mouth, centred on 6,12.4 in head space. m = { o, w, s }. */
export function drawMouth(ctx, m, isFemale, skin) {
  ctx.save();
  ctx.translate(6.1, 12.4);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const lip = isFemale ? '#c2305a' : blend(skin, '#8e3b34', 0.5);
  const lipDark = isFemale ? '#8f1d42' : blend(skin, '#5a1f1d', 0.68);
  const hw = 5 * m.w;
  const cy = -m.s * 1.7; // corners
  const l = [-hw, cy];
  const r = [hw * 0.86, cy * 0.9]; // far side is foreshortened
  if (m.o < 0.09) {
    const dip = m.s * 2.4 + 0.2;
    // Upper lip with a cupid's bow, fuller lower lip
    fillPath(ctx, lip, (c) => {
      c.moveTo(l[0], l[1]);
      c.quadraticCurveTo(-1.8, -1.9 + dip * 0.25, -0.7, -1.3 + dip * 0.35);
      c.quadraticCurveTo(0.2, -0.8 + dip * 0.4, 1, -1.4 + dip * 0.35);
      c.quadraticCurveTo(2.4, -1.7 + dip * 0.25, r[0], r[1]);
      c.quadraticCurveTo(0.4, 3.2 + dip * 1.4, l[0], l[1]);
    });
    if (!isFemale) {
      ctx.globalAlpha *= 0.4;
      fillPath(ctx, skin, (c) => c.ellipse(0, -0.9 + dip * 0.4, hw * 0.7, 1, 0, 0, TAU));
      ctx.globalAlpha /= 0.4;
    }
    strokePath(ctx, lipDark, 1.15, (c) => {
      c.moveTo(l[0] - 0.5, l[1] - 0.2);
      c.quadraticCurveTo(-0.2, dip * 1.5 + 0.5, r[0] + 0.4, r[1] - 0.2);
    });
    strokePath(ctx, 'rgba(255,255,255,0.3)', 0.8, (c) => {
      c.moveTo(-1.2, 1.7 + dip * 0.7);
      c.quadraticCurveTo(0.4, 2.1 + dip * 0.7, 1.8, 1.6 + dip * 0.7);
    });
    ctx.restore();
    return;
  }
  const up = -0.9 - m.o * 1.6 + max(0, m.s) * 1.2;
  const down = 1.6 + m.o * 8.4;
  const inner = (c) => {
    c.moveTo(l[0], l[1]);
    c.bezierCurveTo(-hw * 0.55, up - 0.6, hw * 0.45, up - 0.7, r[0], r[1]);
    c.bezierCurveTo(hw * 0.84, down * 0.92, -hw * 0.9, down * 0.98, l[0], l[1]);
  };
  const t = isFemale ? 1.25 : 0.95;
  strokePath(ctx, lipDark, t * 2 + 0.7, (c) => {
    inner(c);
    c.closePath();
  });
  strokePath(ctx, lip, t * 2 - 0.5, (c) => {
    inner(c);
    c.closePath();
  });
  fillPath(ctx, '#571020', inner);
  ctx.save();
  ctx.beginPath();
  inner(ctx);
  ctx.clip();
  fillPath(ctx, '#e2566c', (c) => c.ellipse(0.2, down * 0.8 + 0.4, hw * 0.66, 1 + m.o * 2.4, 0, 0, TAU));
  fillPath(ctx, '#fffefb', (c) => c.roundRect(-hw * 0.8, up - 2, hw * 1.55, 3.1 + min(1.2, m.o * 2.2), 1));
  fillPath(ctx, 'rgba(70,20,50,0.18)', (c) => c.rect(-hw, up - 2, hw * 2, 1.6));
  ctx.restore();
  if (m.o > 0.3 || m.s > 0.3) {
    strokePath(ctx, CREASE, 0.9, (c) => {
      c.moveTo(l[0] - 1.6, l[1] - 1.4);
      c.quadraticCurveTo(l[0] - 2.4, l[1] + 0.6, l[0] - 1.4, l[1] + 2.4);
    });
  }
  ctx.restore();
}

/* ----------------------------------- Hair ---------------------------------- */

const hairTones = (hair) => {
  const pale = luma(hair) > 0.55;
  return {
    pale,
    base: pale ? hair : blend(hair, '#2b1a16', 0.45),
    deep: pale ? dark(hair, 0.22) : blend(hair, '#0d0709', 0.6),
    shine: pale ? '#ffffff' : blend(hair, '#8d5a41', 0.62),
    line: pale ? dark(hair, 0.5) : '#0e0708',
  };
};

export function locks(ctx, color, width, lines) {
  ctx.lineCap = 'round';
  strokePath(ctx, color, width, (c) =>
    lines.forEach(([x0, y0, cx, cy, x1, y1]) => {
      c.moveTo(x0, y0);
      c.quadraticCurveTo(cx, cy, x1, y1);
    })
  );
}

export function flower(ctx, x, y, r, col, eye) {
  fillPath(ctx, dark(col, 0.4), (c) => {
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * TAU + x;
      c.moveTo(x + cos(a) * r + r * 0.95, y + sin(a) * r);
      c.arc(x + cos(a) * r, y + sin(a) * r, r * 0.95, 0, TAU);
    }
  });
  fillPath(ctx, col, (c) => {
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * TAU + x;
      c.moveTo(x + cos(a) * r + r * 0.72, y + sin(a) * r);
      c.arc(x + cos(a) * r, y + sin(a) * r, r * 0.72, 0, TAU);
    }
  });
  fillPath(ctx, eye, (c) => c.arc(x, y, r * 0.55, 0, TAU));
}

/** Hair behind the head and shoulders. sway moves the loose ends. */
export function drawBackHair(ctx, style, colors, isFemale, sway) {
  const h = hairTones(colors.hair || '#1c1917');
  ctx.lineJoin = 'round';
  const skull = (c) => {
    c.moveTo(-10, -22);
    c.bezierCurveTo(-23, -21, -23.6, -3, -18.4, 6);
    c.quadraticCurveTo(-14, 10.6, -9, 9);
    c.lineTo(6, -10);
  };
  if (style === 'long-side' || style === 'ghost-long') {
    const long = (c) => {
      c.moveTo(-8, -23);
      c.bezierCurveTo(-24, -22, -24.6, -4, -22.6 + sway * 0.3, 10);
      c.bezierCurveTo(-21.4 + sway * 0.6, 22, -27 + sway, 30, -25.6 + sway * 1.3, 45);
      c.quadraticCurveTo(-22 + sway, 41, -20.4 + sway * 1.3, 48);
      c.quadraticCurveTo(-17 + sway, 42, -14.4 + sway * 1.1, 46);
      c.quadraticCurveTo(-11 + sway * 0.6, 38, -8.4 + sway * 0.5, 38);
      c.bezierCurveTo(-5.4, 26, -5, 14, -4, 6);
      c.lineTo(6, -10);
    };
    fillPath(ctx, vertical(ctx, -22, 46, h.deep, h.base), long);
    strokePath(ctx, h.line, 0.9, long);
    ctx.globalAlpha *= 0.75;
    locks(ctx, h.shine, 1.3, [
      [-20.4, 2, -20 + sway * 0.5, 18, -22.4 + sway, 36],
      [-16.4, 8, -15.6 + sway * 0.5, 22, -17.4 + sway, 38],
      [-12, 14, -10.8, 24, -11.6 + sway * 0.6, 35],
    ]);
    ctx.globalAlpha /= 0.75;
    return;
  }
  const extra = BACK_HAIR[style];
  if (extra === BACK_HAIR.none || extra?.length === 0 && extra()) return;
  fillPath(ctx, h.deep, skull);
  if (extra) return void extra(ctx, h, colors, sway);
  if (style === 'bun-flower' || style === 'neat-bun' || style === 'elder-bun') {
    const bun = (c) => c.ellipse(-22.6, -1.5, 9.4, 10.4, 0.15, 0, TAU);
    fillPath(ctx, h.base, bun);
    strokePath(ctx, h.line, 1, bun);
    ctx.globalAlpha *= 0.7;
    locks(ctx, h.shine, 1.2, [
      [-29.4, -4, -24, -10, -16.4, -6.6],
      [-30.4, 0, -23.6, -5.6, -15.6, -1.6],
    ]);
    ctx.globalAlpha /= 0.7;
    locks(ctx, h.line, 0.8, [
      [-29.6, 4.4, -23, 0, -15.4, 3],
      [-26.6, 7.4, -21.6, 4.4, -16, 6.6],
    ]);
    if (style === 'bun-flower') {
      const col = colors.accent || '#facc15';
      [[-14.6, -11], [-19, -12.4], [-23.6, -12.2], [-28, -10], [-31.2, -6.4], [-32.6, -1.8]].forEach(([x, y], i) =>
        flower(ctx, x, y, 2, i % 2 ? '#fffaf0' : col, i % 2 ? '#e9a11b' : '#b4570b')
      );
    }
  } else if (style === 'pigtails') {
    [[-18.6, 3, -1], [13.6, 6, 0.6]].forEach(([x, y, d]) => {
      const tail = (c) => {
        c.moveTo(x - 2, y - 3);
        c.bezierCurveTo(x + d * 13 + sway, y - 1, x + d * 13 + sway, y + 15, x + d * 5 + sway * 1.4, y + 25);
        c.bezierCurveTo(x + d * 2, y + 19, x - d * 4, y + 12, x + 2, y + 2);
      };
      fillPath(ctx, d < 0 ? h.base : h.deep, tail);
      strokePath(ctx, h.line, 0.9, tail);
      ctx.globalAlpha *= 0.7;
      locks(ctx, h.shine, 1.2, [[x + d * 3, y + 3, x + d * 8.6 + sway, y + 9, x + d * 6 + sway, y + 18]]);
      ctx.globalAlpha /= 0.7;
      const bow = colors.accent || '#facc15';
      [bow].forEach(() => {
        const path = (c) => {
          c.moveTo(x, y);
          c.bezierCurveTo(x - 6.6, y - 5, x - 7, y + 3.6, x, y);
          c.bezierCurveTo(x + 6.6, y - 5, x + 7, y + 3.6, x, y);
        };
        fillPath(ctx, bow, path);
        strokePath(ctx, dark(bow, 0.6), 0.8, path);
        fillPath(ctx, dark(bow, 0.25), (c) => c.arc(x, y, 1.3, 0, TAU));
      });
    });
  }
}

export function drawMoreBeard(ctx, kind, colors, jaw) {
  ctx.lineCap = 'round';
  BEARDS[kind]?.(ctx, hairTones(colors.hair || '#1c1917'), jaw);
}

/** Beard sits under the mouth, so it is drawn before it and drops with the jaw. */
export function drawBeard(ctx, colors, jaw) {
  const h = hairTones(colors.hair || '#e2e8f0');
  const path = (c) => {
    c.moveTo(-14.6, -11);
    c.bezierCurveTo(-15.6, 6, -11, 17, -5, 23 + jaw);
    c.bezierCurveTo(-1, 29.6 + jaw, 4, 31 + jaw, 8, 31.6 + jaw);
    c.bezierCurveTo(13, 28 + jaw, 16.6, 20 + jaw, 16.4, 5.4);
    c.quadraticCurveTo(14.6, 8.6, 13.4, 9);
    c.quadraticCurveTo(6.6, 5.8, 0.6, 9.4);
    c.quadraticCurveTo(-7, 8.6, -9.4, -11);
  };
  fillPath(ctx, vertical(ctx, 0, 30, h.base, light(h.base, 0.3)), path);
  strokePath(ctx, h.line, 0.95, path);
  locks(ctx, dark(h.base, 0.26), 0.9, [
    [-11, 6, -9, 14, -3, 21 + jaw],
    [-4, 15, -1.4, 22, 3.4, 27 + jaw],
    [3.6, 20 + jaw, 5, 24 + jaw, 7, 28 + jaw],
    [12.4, 16, 12.4, 22, 9.6, 27 + jaw],
  ]);
}

/** Fringe, caps, moustache, glasses and jewellery: everything over the face. */
export function drawFrontHair(ctx, meta, colors) {
  const h = hairTones(colors.hair || '#1c1917');
  const style = meta.style;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const moustache = (col) => {
    const path = (c) => {
      c.moveTo(7.4, 8.4);
      c.bezierCurveTo(4.4, 7.2, 1.4, 8.8, -1.4, 12);
      c.bezierCurveTo(2, 12.4, 5, 11.6, 7.2, 10.4);
      c.bezierCurveTo(9.4, 11.4, 11.8, 11.8, 14, 11.2);
      c.bezierCurveTo(12.4, 8.6, 10, 7.4, 7.4, 8.4);
    };
    fillPath(ctx, col, path);
    if (h.pale) strokePath(ctx, dark(col, 0.35), 0.7, path);
  };
  const sideburn = (len = 3) =>
    fillPath(ctx, h.base, (c) => {
      c.moveTo(-17.4, -12);
      c.lineTo(-9.4, -12);
      c.quadraticCurveTo(-9.8, -5, -11.2, len - 2);
      c.lineTo(-13, -3);
      c.quadraticCurveTo(-17.6, -6, -17.4, -12);
    });
  const mass = (path, shine, stroke = true) => {
    fillPath(ctx, vertical(ctx, -31, 4, h.pale ? light(h.base, 0.4) : blend(h.base, h.shine, 0.28), h.base), path);
    ctx.save();
    ctx.beginPath();
    path(ctx);
    ctx.clip();
    // One soft band of light instead of separate grey lines
    ctx.globalAlpha *= h.pale ? 0.8 : 0.6;
    fillPath(ctx, h.shine, shine);
    ctx.restore();
    if (stroke) strokePath(ctx, h.line, 1, path);
  };

  if (FRONT_HAIR[style]) {
    FRONT_HAIR[style](ctx, { h, mass, sideburn, meta });
  } else if (style === 'beard-cap') {
    moustache(light(h.base, 0.2));
    const cap = (c) => {
      c.moveTo(-18.4, -8.6);
      c.bezierCurveTo(-20, -23, -14.4, -30.4, -1, -30.6);
      c.bezierCurveTo(12.6, -30.8, 18.4, -24, 17, -11);
      c.quadraticCurveTo(2, -16.6, -18.4, -8.6);
    };
    const g = ctx.createLinearGradient(-19, 0, 18, 0);
    g.addColorStop(0, '#cfd6e4');
    g.addColorStop(0.5, '#ffffff');
    g.addColorStop(1, '#f2f4f9');
    fillPath(ctx, g, cap);
    strokePath(ctx, '#77809a', 1, cap);
    strokePath(ctx, '#a5aec2', 0.9, (c) => {
      c.moveTo(-18.8, -14);
      c.quadraticCurveTo(1, -22, 17.4, -16);
    });
    // Crochet pattern
    ctx.fillStyle = '#b3bccf';
    ctx.beginPath();
    for (let i = 0; i < 9; i++) {
      const u = (i + 0.5) / 9;
      c4(ctx, mixN(-18, 17, u), -11.4 - sin(u * PI) * 5.4 - u * 1.6, 1.3);
    }
    for (let i = 0; i < 6; i++) {
      const u = (i + 0.5) / 6;
      c4(ctx, mixN(-15, 14, u), -19 - sin(u * PI) * 5.4, 1);
    }
    ctx.fill();
  } else if (style === 'police-cap') {
    sideburn(4);
    moustache(h.base);
    const c1 = colors.top || '#1e3a5f';
    const crown = (c) => {
      c.moveTo(-18.4, -13);
      c.bezierCurveTo(-25, -19, -23.6, -26, -19, -27.4);
      c.bezierCurveTo(-8, -34.4, 13, -35, 21.6, -28);
      c.bezierCurveTo(23.6, -22, 20, -17, 16.8, -14);
    };
    fillPath(ctx, vertical(ctx, -34, -12, light(c1, 0.16), dark(c1, 0.16)), crown);
    strokePath(ctx, lineOf(c1), 1, crown);
    fillPath(ctx, '#15121c', (c) => {
      c.moveTo(-18.8, -16.6);
      c.quadraticCurveTo(1, -21.6, 17.4, -17.4);
      c.lineTo(17, -11.6);
      c.quadraticCurveTo(1, -16, -18.4, -10.4);
    });
    const visor = (c) => {
      c.moveTo(-2.6, -13.4);
      c.bezierCurveTo(9, -15.6, 19, -13, 23.4, -6.8);
      c.bezierCurveTo(16, -9.6, 7, -10.6, -0.6, -9.8);
    };
    fillPath(ctx, '#15121c', visor);
    strokePath(ctx, 'rgba(255,255,255,0.45)', 1.1, (c) => {
      c.moveTo(7, -12.8);
      c.quadraticCurveTo(15, -12.4, 19.6, -9.2);
    });
    strokePath(ctx, '#e6b93c', 1.3, (c) => {
      c.moveTo(-18, -14.8);
      c.quadraticCurveTo(1, -19.4, 17, -15.8);
    });
    star(ctx, 7, -24, 4.4, '#b9801b');
    star(ctx, 7, -24.2, 3.6, '#ffd35a');
  } else if (style === 'ghost-long') {
    mass(
      (c) => {
        c.moveTo(-18, 12);
        c.bezierCurveTo(-24, -10, -18, -30, 0, -29.4);
        c.bezierCurveTo(15, -29.6, 20.6, -18, 17.6, 14);
        c.quadraticCurveTo(15.8, 4, 15.6, -6);
        c.quadraticCurveTo(12, -14, 6, -17);
        c.bezierCurveTo(-2, -12, -7, -4, -8, 8);
        c.quadraticCurveTo(-11, 2, -11.4, 6);
        c.quadraticCurveTo(-14, 6, -18, 12);
      },
      (c) => {
        c.moveTo(-17, -14);
        c.quadraticCurveTo(-6, -27, 8, -26);
        c.quadraticCurveTo(-6, -21, -14, -6);
      }
    );
  } else if (style === 'modern-spike') {
    // Textured quiff with faded sides
    sideburn(2);
    mass(
      (c) => {
        c.moveTo(-17.6, -7);
        c.bezierCurveTo(-20.6, -15, -19, -22, -14, -25);
        c.quadraticCurveTo(-13.4, -29, -9.4, -30.4);
        c.quadraticCurveTo(-7.4, -28.8, -5.4, -29);
        c.quadraticCurveTo(-2.4, -34.4, 3.4, -34.8);
        c.quadraticCurveTo(4, -32, 6, -31.4);
        c.quadraticCurveTo(12, -35.4, 18.4, -31.4);
        c.quadraticCurveTo(16, -29.6, 17.4, -27);
        c.bezierCurveTo(21, -22.4, 18.6, -15, 16.2, -8.6);
        c.quadraticCurveTo(15.6, -13.4, 12.6, -15.6);
        c.bezierCurveTo(4, -12.6, -4, -14.4, -8, -17);
        c.quadraticCurveTo(-10, -12, -10.6, -7);
      },
      (c) => {
        c.moveTo(-12, -22);
        c.bezierCurveTo(-4, -30, 7, -31, 15.6, -27.4);
        c.bezierCurveTo(8, -27, -1, -25, -7.4, -19);
      }
    );
    locks(ctx, h.line, 0.9, [
      [-6, -18, -4, -24, 1.4, -29],
      [1, -16.6, 4, -23, 10.4, -28],
      [8, -16, 12, -20, 16, -24],
    ]);
  } else if (meta.isFemale) {
    const kid = meta.kid;
    // Centre-left parting, hair sweeps over the ear
    const back = (c) => {
      c.moveTo(4.6, -20.6);
      c.bezierCurveTo(0, -30.6, -21, -29, -21, -7);
      c.bezierCurveTo(-21, 0, -19, 5.4, -16, 7.4);
      c.bezierCurveTo(-15.6, 2, -14, -1.4, -11, -3.4);
      c.bezierCurveTo(-8.4, -11, -2.4, -15.4, 4.6, -20.6);
    };
    const front = (c) => {
      c.moveTo(3.4, -21);
      c.bezierCurveTo(6, -30.6, 20, -26, 18.2, -6);
      c.quadraticCurveTo(18, -1.6, 16.4, 1.4);
      c.bezierCurveTo(16.6, -8, 13.4, -14.8, 3.4, -21);
    };
    mass(front, (c) => {
      c.moveTo(9, -23.4);
      c.quadraticCurveTo(15.4, -20, 16, -11);
      c.quadraticCurveTo(17.6, -20, 9, -23.4);
    });
    mass(back, (c) => {
      c.moveTo(1, -22.6);
      c.bezierCurveTo(-8, -26, -17, -19, -17.4, -7);
      c.bezierCurveTo(-13.6, -15, -8, -19.4, 1, -22.6);
    });
    locks(ctx, h.line, 0.8, [
      [2.6, -20.4, -9, -17.6, -14, -5],
      [0, -22.4, -14, -20.6, -17.6, -3],
    ]);
    if (kid) {
      // Soft fringe
      mass(
        (c) => {
          c.moveTo(-9.4, -16);
          c.bezierCurveTo(-4, -24, 10, -25, 15.4, -14);
          c.quadraticCurveTo(12.4, -13.6, 11, -15);
          c.quadraticCurveTo(9.4, -11.8, 6, -11.6);
          c.quadraticCurveTo(5.6, -13.4, 4.6, -14);
          c.quadraticCurveTo(1.6, -11, -2.6, -11.4);
          c.quadraticCurveTo(-2.4, -13, -3, -14);
          c.quadraticCurveTo(-6, -11.6, -9.4, -12);
        },
        (c) => c.ellipse(4, -19.4, 8, 1.6, 0, 0, TAU)
      );
    }
  } else {
    // Side parting with a full, swept fringe
    sideburn(style === 'boy-crop' ? 1 : 3);
    const formal = style === 'side-part';
    mass(
      (c) => {
        c.moveTo(-17.8, -6);
        c.bezierCurveTo(-22.4, -18, -16, -29.6, -4, -30);
        c.bezierCurveTo(1, -33.6, 13, -32.4, 17, -25);
        c.bezierCurveTo(20, -19.6, 18.4, -12, 16.2, -7.4);
        c.quadraticCurveTo(15.8, -12.6, 13, formal ? -16 : -15);
        if (formal) {
          c.bezierCurveTo(6, -13.6, -2, -15.6, -6.4, -20);
        } else {
          c.quadraticCurveTo(12.6, -12.4, 10, -11);
          c.quadraticCurveTo(9.8, -13.4, 8.4, -14.4);
          c.quadraticCurveTo(6, -11.4, 1.6, -11.2);
          c.quadraticCurveTo(1.8, -13.4, 0.8, -14.6);
          c.quadraticCurveTo(-3.4, -13, -6.6, -16.6);
        }
        c.quadraticCurveTo(-9.8, -12, -10.6, -6);
      },
      (c) => {
        c.moveTo(-6.4, -22);
        c.bezierCurveTo(-1, -29, 9, -29.4, 15, -22);
        c.bezierCurveTo(8, -25, 0, -24, -4.6, -18.6);
        c.moveTo(-16.8, -14);
        c.quadraticCurveTo(-15.4, -23, -10, -25);
        c.quadraticCurveTo(-13.6, -20, -14.6, -12);
      }
    );
    locks(ctx, h.line, 0.9, [
      [-6.6, -18, -6.4, -24, -2, -28.4],
      [-4.4, -17.6, 3.6, -23, 13, -20.6],
      [4, -15.6, 9, -18.6, 14.6, -17],
    ]);
  }

  if (meta.bindi) {
    fillPath(ctx, meta.bindi, (c) => c.arc(7, -9.6, 1.5, 0, TAU));
    fillPath(ctx, 'rgba(255,255,255,0.5)', (c) => c.arc(7.4, -10, 0.45, 0, TAU));
  }
  const covered = ['hijab', 'niqab', 'ghomta'].includes(meta.hat);
  if (meta.isFemale && style !== 'ghost-long' && !covered && !meta.plain) {
    // Jhumka
    const x = -13.6;
    strokePath(ctx, '#a96f10', 0.8, (c) => {
      c.moveTo(x, 6.6);
      c.lineTo(x, 9.4);
    });
    fillPath(ctx, '#f0bd3a', (c) => c.arc(x, 6.8, 1.5, 0, TAU));
    const bell = (c) => {
      c.moveTo(x - 3.3, 13);
      c.bezierCurveTo(x - 3.2, 8.4, x + 3.2, 8.4, x + 3.3, 13);
      c.quadraticCurveTo(x, 14.2, x - 3.3, 13);
    };
    fillPath(ctx, '#f0bd3a', bell);
    strokePath(ctx, '#a96f10', 0.8, bell);
    buttons(ctx, '#c81e4a', [[x - 2.2, 14.6], [x, 15.1], [x + 2.2, 14.6]], 0.75);
  }
  if (meta.glasses) {
    const lens = (c) => {
      c.roundRect(-6.4, -6.8, 11.6, 11.6, 4.8);
      c.roundRect(7.6, -6.8, 8.6, 11.6, 4.2);
    };
    fillPath(ctx, 'rgba(214,238,255,0.18)', lens);
    strokePath(ctx, '#33262a', 1.35, (c) => {
      lens(c);
      c.moveTo(5.2, -2);
      c.quadraticCurveTo(6.4, -3.4, 7.6, -2);
      c.moveTo(-6.4, -2);
      c.lineTo(-13, -1.6);
    });
    locks(ctx, 'rgba(255,255,255,0.75)', 1, [[-4.4, 0, -3, -3.4, -0.6, -5], [9.4, -1, 10.2, -3.8, 11.8, -5]]);
  }
  const paint = { c: meta.hatColor || colors.top || '#475569', c2: colors.accent || '#facc15', h };
  meta.extras?.forEach((id) => FACE[id]?.(ctx, paint));
  if (meta.hat) HATS[meta.hat]?.(ctx, paint);
}

/* -------------------------------- Part cache ------------------------------- */

const partCache = new Map();
const MAX_PARTS = 260;

/**
 * Paints a part that only changes with `key` once, then reuses the bitmap.
 * Resolution follows the on-screen size, so zoomed shots stay sharp.
 */
export function drawCachedPart(ctx, key, [x, y, w, h], paint) {
  const m = ctx.getTransform();
  const size = Math.hypot(m.a, m.b) * 1.3;
  const res = min(8, max(1, Math.ceil(size * 2) / 2));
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
