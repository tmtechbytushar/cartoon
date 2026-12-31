// Building blocks for the scenes: houses, shops, furniture, plants, signs.
// Everything is in stage units and sized for people about 150 units tall.

import { collect, rng, sprite } from './sceneArt.js';

export const W = 960;
export const H = 540;
const TAU = Math.PI * 2;
export const FONT = '"Hind Siliguri", Inter, sans-serif';

export const lg = (g, x0, y0, x1, y1, ...stops) => {
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((c, i) => gr.addColorStop(stops.length === 1 ? 0 : i / (stops.length - 1), c));
  return gr;
};
export const glow = (g, x, y, r, rgbText, a) => {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(${rgbText},${a})`);
  gr.addColorStop(0.4, `rgba(${rgbText},${a * 0.38})`);
  gr.addColorStop(1, `rgba(${rgbText},0)`);
  g.fillStyle = gr;
  g.fillRect(x - r, y - r, r * 2, r * 2);
};
export const rect = (g, c, x, y, w, h, r = 0) => {
  g.fillStyle = c;
  if (!r) return g.fillRect(x, y, w, h);
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
};
export const poly = (g, c, pts) => {
  g.fillStyle = c;
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fill();
};
export const line = (g, c, w, ...paths) => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.beginPath();
  paths.forEach((p) => p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))));
  g.stroke();
};
export const oval = (g, c, x, y, rx, ry = rx, a = 0) => {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, rx, ry, a, 0, TAU);
  g.fill();
};
export const path = (g, c, d) => {
  g.fillStyle = c;
  g.fill(new Path2D(d));
};
export const shadow = (g, x, y, rx, ry = rx * 0.16, a = 0.26) => oval(g, `rgba(24,18,44,${a})`, x, y, rx, ry);

export function text(g, str, x, y, size, color, max, weight = 700) {
  g.font = `${weight} ${size}px ${FONT}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = color;
  g.fillText(str, x, y, max);
  g.textBaseline = 'alphabetic';
}

/** Signboard with a frame and a soft drop shadow. */
export function board(g, str, x, y, w, h, bg, fg, frame, size = 17) {
  rect(g, 'rgba(20,12,34,0.28)', x - w / 2 + 3, y - h / 2 + 5, w, h, 5);
  rect(g, frame, x - w / 2, y - h / 2, w, h, 5);
  rect(g, bg, x - w / 2 + 4, y - h / 2 + 4, w - 8, h - 8, 3);
  rect(g, 'rgba(255,255,255,0.14)', x - w / 2 + 4, y - h / 2 + 4, w - 8, (h - 8) * 0.42, 3);
  if (str) text(g, str, x, y + 1.5, size, fg, w - 24);
}

// Evening colour for the small things that are drawn live on every frame
let shade = (hex) => hex;
export const setShade = (fn) => {
  shade = fn;
};

/* ------------------------------- Vegetation ------------------------------- */

const LEAF = {
  green: ['#1b4f33', '#2a7340', '#43964a', '#74b856', '#a9d86b', '#d3ee92'],
  deep: ['#123a2b', '#1c5638', '#2d7645', '#4c9550', '#7bb65d', '#a6d37a'],
  far: ['#4f8f74', '#64a581', '#7db98d', '#98cb99', '#b3daa7', '#cdeabb'],
  gloom: ['#1a2233', '#263347', '#34465a', '#48606c', '#61797c', '#7d9494'],
  dry: ['#6d5a24', '#8d7a30', '#ad9a42', '#cbb95b', '#e2d684', '#f4ecb0'],
};

/** Mass of leaves made of clumps lit from the upper right. */
export function leaves(g, clumps, tone = 'green', seed = 1, count = 26) {
  const r = rng(seed);
  const c = LEAF[tone];
  clumps.forEach(([x, y, q]) => {
    g.fillStyle = c[0];
    g.beginPath();
    for (let a = 0; a < TAU; a += 0.45) {
      const k = q * (0.2 + r() * 0.14);
      const px = x + Math.cos(a) * q * 0.86;
      const py = y + Math.sin(a) * q * 0.8;
      g.moveTo(px + k, py);
      g.arc(px, py, k, 0, TAU);
    }
    g.ellipse(x, y, q * 0.9, q * 0.84, 0, 0, TAU);
    g.fill();
  });
  for (let l = 1; l < 5; l++) {
    g.fillStyle = c[l];
    clumps.forEach(([x, y, q]) => {
      g.beginPath();
      const n = Math.round((count * q) / 30);
      for (let i = 0; i < n; i++) {
        const a = r() * TAU;
        const d = Math.sqrt(r()) * q * (1.02 - l * 0.13);
        const px = x + Math.cos(a) * d + q * 0.09 * l;
        const py = y + Math.sin(a) * d * 0.92 - q * 0.1 * l;
        const s = q * (0.07 + r() * 0.07);
        g.moveTo(px + s, py);
        g.ellipse(px, py, s * 1.35, s * 0.8, r() * 3, 0, TAU);
      }
      g.fill();
    });
  }
  // Single pointed leaves: dark ones in the gaps, bright ones where the sun falls, a few over the edge
  [[c[0], 0.5, 0.62, -0.16, 0.22, 0.085], [c[2], 0.5, 1.08, 0, 0, 0.1], [c[4], 0.8, 0.72, 0.24, -0.26, 0.085], [c[5], 0.5, 0.5, 0.34, -0.4, 0.075]].forEach(([col, many, reach, dx, dy, size]) => {
    g.fillStyle = col;
    clumps.forEach(([x, y, q]) => {
      if (q < 7) return;
      const n = Math.round(((count * q) / 30) * many);
      g.beginPath();
      for (let i = 0; i < n; i++) {
        const a = r() * TAU;
        const d = (reach > 1 ? 0.92 + r() * 0.14 : Math.sqrt(r()) * reach) * q;
        const px = x + dx * q + Math.cos(a) * d;
        const py = y + dy * q + Math.sin(a) * d * 0.9;
        const s = Math.min(6.5, q * size * (1.1 + r() * 0.9));
        const b = r() * TAU;
        const [ux, uy] = [Math.cos(b) * s, Math.sin(b) * s];
        g.moveTo(px - ux, py - uy);
        g.quadraticCurveTo(px - uy * 0.62, py + ux * 0.62, px + ux, py + uy);
        g.quadraticCurveTo(px + uy * 0.62, py - ux * 0.62, px - ux, py - uy);
      }
      g.fill();
    });
  });
}

/** Coconut or betel-nut palm seen from far away. */
function farPalm(g, x, y, h, c, r) {
  const lean = (r() - 0.5) * h * 0.3;
  g.lineCap = 'round';
  g.strokeStyle = c[0];
  g.lineWidth = Math.max(1, h * 0.03);
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo(x + lean * 0.2, y - h * 0.6, x + lean, y - h);
  g.stroke();
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (1.04 + (i / 8) * 0.92) + (r() - 0.5) * 0.2;
    const l = h * (0.26 + r() * 0.1);
    const [tx, ty] = [x + lean + Math.cos(a) * l, y - h + Math.sin(a) * l * 0.62 + l * 0.42];
    g.fillStyle = c[1 + (i % 3)];
    g.beginPath();
    g.moveTo(x + lean, y - h);
    g.quadraticCurveTo(x + lean + Math.cos(a) * l * 0.55, y - h + Math.sin(a) * l * 0.95, tx, ty);
    g.quadraticCurveTo(x + lean + Math.cos(a) * l * 0.5, y - h + Math.sin(a) * l * 0.5, x + lean, y - h);
    g.fill();
  }
}

/** Continuous hedge or tree line along y. */
export function treeline(g, y, height, tone = 'far', seed = 3, x0 = -20, x1 = W + 20) {
  const r = rng(seed);
  const list = [];
  for (let x = x0; x < x1; x += height * 0.55) {
    const q = height * (0.34 + r() * 0.24);
    list.push([x, y - q * (0.6 + r() * 0.7), q]);
  }
  // Palms look over the far trees here and there
  if (tone === 'far' && height >= 30 && height <= 72) for (let x = x0 + 60 + r() * 120; x < x1 - 30; x += 90 + r() * 190) farPalm(g, x, y - height * 0.3, height * (1.25 + r() * 0.5), LEAF.far, r);
  leaves(g, list, tone, seed + 5, 24);
  rect(g, lg(g, 0, y - height * 0.24, 0, y, LEAF[tone][1], LEAF[tone][0]), x0, y - height * 0.22, x1 - x0, height * 0.24);
  if (height < 16) return;
  // Undergrowth along the foot
  g.fillStyle = LEAF[tone][2];
  g.beginPath();
  for (let x = x0; x < x1; x += 5 + r() * 7) {
    const q = height * (0.05 + r() * 0.07);
    g.moveTo(x + q, y - height * 0.1);
    g.ellipse(x, y - height * 0.1, q * 1.3, q, 0, 0, TAU);
  }
  g.fill();
}

export function trunk(g, x, y, h, w, lean = 0, col = ['#4b3020', '#7d583a', '#a37c55']) {
  const top = y - h;
  const d = `M${x - w} ${y} C${x - w * 0.55} ${y - h * 0.3} ${x + lean - w * 0.6} ${y - h * 0.6} ${x + lean - w * 0.45} ${top} L${x + lean + w * 0.45} ${top} C${x + lean + w * 0.6} ${y - h * 0.6} ${x + w * 0.5} ${y - h * 0.3} ${x + w} ${y} Q${x} ${y - w * 0.3} ${x - w} ${y} Z`;
  path(g, lg(g, x - w, 0, x + w, 0, ...col), d);
  g.save();
  g.clip(new Path2D(d));
  const r = rng(Math.round(x + h));
  g.strokeStyle = 'rgba(40,22,12,0.35)';
  g.lineWidth = Math.max(0.8, w * 0.07);
  g.beginPath();
  for (let i = 0; i < 16; i++) {
    const px = x - w * 0.8 + r() * w * 1.6;
    const py = y - r() * h;
    g.moveTo(px + lean * ((y - py) / h), py);
    g.quadraticCurveTo(px + 2 + lean * ((y - py) / h), py + h * 0.05, px + lean * ((y - py) / h) - 1, py + h * 0.13);
  }
  g.stroke();
  g.restore();
}

const CROWN = {
  back: [[-26, -176, 40], [28, -182, 42], [-2, -208, 32], [80, -122, 22], [-82, -118, 22]],
  front: [[-56, -142, 36], [54, -146, 37], [0, -148, 40]],
};
/** part: 'trunk', or the 'back' or 'front' half of the leaves, for a tree that moves. Without it the whole tree. */
export function bigTree(g, x, y, s = 1, tone = 'green', seed = 4, part = null) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  if (!part || part === 'trunk') {
    [[88, 0.09], [70, 0.12], [48, 0.14]].forEach(([q, a]) => shadow(g, 0, 2, q, q * 0.16, a));
    // Roots
    path(g, '#4b3020', 'M-12 -8 Q-18 0 -34 4 Q-18 6 -6 3 Z M10 -10 Q18 0 36 3 Q20 7 4 4 Z M-3 -4 Q-2 6 6 8 Q12 3 9 -4 Z');
    trunk(g, 0, 2, 132, 15);
    g.lineCap = 'round';
    [['#5d3f29', 9, 0], ['rgba(190,146,100,0.45)', 2.4, 2.6]].forEach(([c, w, d]) => {
      line(g, c, w, [[d, -84], [-42 + d, -138]], [[2 + d, -92], [44 + d, -142]], [[d, -110], [4 + d, -164]]);
      line(g, c, w * 0.5, [[-24 + d, -114], [-58 + d, -126]], [[26 + d, -120], [66 + d, -124]]);
    });
    // Shade of the leaves on the trunk
    path(g, 'rgba(22,24,30,0.32)', 'M-9 -122 L10 -122 Q9 -96 11 -76 Q0 -66 -10 -78 Z');
  }
  if (part !== 'trunk') leaves(g, part ? CROWN[part] : [...CROWN.back, ...CROWN.front], tone, part === 'front' ? seed + 3 : seed, 40);
  g.restore();
}

export function bamboo(g, x, y, h, n = 9, seed = 2) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const bx = x + (i - n / 2) * 8 + r() * 5;
    const bh = h * (0.75 + r() * 0.3);
    const lean = (i - n / 2) * 7 + r() * 10;
    const w = 2.3 + r() * 1.4;
    g.strokeStyle = ['#5f8f35', '#7fae46', '#98bf5a'][i % 3];
    g.lineWidth = w * 1.6;
    g.beginPath();
    g.moveTo(bx, y);
    g.quadraticCurveTo(bx + lean * 0.2, y - bh * 0.6, bx + lean, y - bh);
    g.stroke();
    g.fillStyle = 'rgba(40,70,20,0.45)';
    for (let k = 1; k < 9; k++) {
      const u = k / 9;
      g.fillRect(bx + lean * u * u * 0.8 - w, y - bh * u, w * 2, 1.2);
    }
    g.fillStyle = ['#4f8a35', '#74ad48', '#9ccb62'][i % 3];
    g.beginPath();
    for (let k = 0; k < 22; k++) {
      const u = 0.45 + r() * 0.58;
      const px = bx + lean * u * u * 0.95 + (r() - 0.5) * 34;
      const py = y - bh * u + (r() - 0.3) * 14;
      const a = r() * 1.2 + (r() > 0.5 ? 0.3 : 1.7);
      g.moveTo(px, py);
      g.quadraticCurveTo(px + Math.cos(a) * 8 + 2, py + Math.sin(a) * 6 - 2, px + Math.cos(a) * 17, py + Math.sin(a) * 14);
      g.quadraticCurveTo(px + Math.cos(a) * 7 - 2, py + Math.sin(a) * 7 + 2, px, py);
    }
    g.fill();
  }
}

// Grass near the camera is collected instead of painted while a scene is being cached
let kept = null;
export function collectTufts(paint) {
  kept = [];
  try {
    paint();
    return kept;
  } finally {
    kept = null;
  }
}

export function tuft(g, x, y, s = 1, tone = 'green', seed = 1) {
  if (kept && y > 470 && s >= 0.5) {
    kept.push([x, y, s, tone, seed + Math.round(x)]);
    return;
  }
  const r = rng(seed + Math.round(x));
  const c = LEAF[tone];
  for (let i = 0; i < 9; i++) {
    g.fillStyle = c[1 + (i % 4)];
    const d = (i - 4) * 2.4 * s;
    const h = (13 + r() * 12) * s;
    g.beginPath();
    g.moveTo(x + d - 1.6 * s, y);
    g.quadraticCurveTo(x + d * 1.2, y - h * 0.6, x + d * 2.3, y - h);
    g.quadraticCurveTo(x + d * 1.5 + 1, y - h * 0.5, x + d + 1.6 * s, y);
    g.fill();
  }
}

export function potted(g, x, y, s = 1, flower = null) {
  shadow(g, x, y, 20 * s);
  if (s >= 1 && collect('plants', { x, y, s, flower })) return;
  leaves(g, [[x - 9 * s, y - 40 * s, 13 * s], [x + 9 * s, y - 42 * s, 13 * s], [x, y - 52 * s, 13 * s]], 'green', Math.round(x), 60);
  if (flower)
    [[-13, -47], [-3, -59], [9, -52], [15, -40], [-6, -38], [4, -44]].forEach(([dx, dy]) => {
      for (let k = 0; k < 5; k++) oval(g, flower, x + dx * s + Math.cos(k * 1.257) * 2.6 * s, y + dy * s + Math.sin(k * 1.257) * 2.6 * s, 2.3 * s);
      oval(g, '#ffe08a', x + dx * s, y + dy * s, 1.5 * s);
    });
  poly(g, lg(g, x - 15 * s, 0, x + 15 * s, 0, '#8d3f22', '#c9683d', '#e29062'), [[x - 14 * s, y - 28 * s], [x + 14 * s, y - 28 * s], [x + 10 * s, y], [x - 10 * s, y]]);
  rect(g, '#d97b4d', x - 16 * s, y - 32 * s, 32 * s, 6.5 * s, 2 * s);
  rect(g, 'rgba(60,18,8,0.28)', x - 13.5 * s, y - 25.5 * s, 27 * s, 2.5 * s);
}

/* -------------------------------- Buildings ------------------------------- */

function plaster(g, x, y, w, h, base, seed = 1) {
  rect(g, base, x, y, w, h);
  const r = rng(seed + Math.round(x + w));
  for (let i = 0; i < 9; i++) {
    oval(g, i % 2 ? 'rgba(255,255,255,0.06)' : 'rgba(60,30,40,0.05)', x + r() * w, y + r() * h, 14 + r() * w * 0.16, 8 + r() * 22);
  }
  g.fillStyle = 'rgba(48,26,44,0.07)';
  for (let i = 0; i < 8; i++) g.fillRect(x + r() * w, y, 2 + r() * 4, 10 + r() * h * 0.3);
  rect(g, lg(g, x, 0, x + w, 0, 'rgba(38,20,62,0.24)', 'rgba(38,20,62,0.03)', 'rgba(255,246,220,0.14)'), x, y, w, h);
}

export function panelDoor(g, x, y, w, h, col = '#2c7f78', open = false) {
  rect(g, 'rgba(40,20,20,0.35)', x - 5, y - 5, w + 10, h + 5);
  rect(g, '#d9c7a4', x - 4, y - 4, w + 8, h + 4);
  if (open) {
    rect(g, lg(g, x, 0, x + w, 0, '#2a1a22', '#4a3130'), x, y, w, h);
    poly(g, col, [[x, y], [x + w * 0.24, y + 5], [x + w * 0.24, y + h - 3], [x, y + h]]);
    poly(g, 'rgba(0,0,0,0.25)', [[x, y], [x + w * 0.24, y + 5], [x + w * 0.24, y + h - 3], [x, y + h]]);
    poly(g, col, [[x + w, y], [x + w * 0.76, y + 5], [x + w * 0.76, y + h - 3], [x + w, y + h]]);
    return;
  }
  [0, 1].forEach((i) => {
    const dx = x + (i * w) / 2;
    rect(g, col, dx, y, w / 2, h);
    [[0.07, 0.36], [0.5, 0.42]].forEach(([v, k]) => {
      rect(g, 'rgba(0,0,0,0.2)', dx + 4, y + h * v, w / 2 - 8, h * k, 1.5);
      rect(g, 'rgba(255,255,255,0.12)', dx + 5.5, y + h * v + 1.5, w / 2 - 9.5, h * k - 1.5, 1.5);
    });
  });
  rect(g, 'rgba(0,0,0,0.4)', x + w / 2 - 0.8, y, 1.6, h);
  oval(g, '#e7c25a', x + w / 2 - 5, y + h * 0.5, 2);
  oval(g, '#e7c25a', x + w / 2 + 5, y + h * 0.5, 2);
}

/** Village window with shutters and iron bars. Lit through `lamps`. */
export function shutterWindow(g, x, y, w, h, col = '#2c7f78') {
  rect(g, '#d9c7a4', x - 4, y - 4, w + 8, h + 8);
  rect(g, '#2f2230', x, y, w, h);
  g.fillStyle = '#6d5a55';
  for (let i = 1; i < 6; i++) g.fillRect(x + (w * i) / 6 - 0.8, y, 1.6, h);
  [-1, 1].forEach((d) => {
    const sx = d < 0 ? x - w * 0.42 - 4 : x + w + 4;
    rect(g, col, sx, y - 2, w * 0.42, h + 4);
    g.fillStyle = 'rgba(0,0,0,0.2)';
    for (let k = 4; k < h; k += 6) g.fillRect(sx + 3, y + k, w * 0.42 - 6, 2);
  });
  rect(g, '#c9b48d', x - 7, y + h + 4, w + 14, 5);
}

/** Tin-roofed mud house with a raised porch. (x, y) = left end of the plinth on the ground. */
export function mudHouse(g, x, y, s = 1, o = {}) {
  const { wall = '#cf9a68', roof = 'tin', door = '#2b7a86', open = false } = o;
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  shadow(g, 150, 4, 182, 12, 0.3);
  // Plinth and steps
  rect(g, lg(g, 0, -26, 0, 2, '#c58d5d', '#94603c'), -12, -26, 324, 28, 3);
  rect(g, '#dba677', -12, -27, 324, 5, 2);
  rect(g, '#b67c50', 96, -13, 92, 15, 2);
  rect(g, '#d29c6d', 96, -14, 92, 4, 2);
  // Walls
  plaster(g, 8, -178, 284, 152, wall, 7);
  rect(g, 'rgba(118,58,38,0.6)', 8, -52, 284, 26);
  // Alpona pattern along the base
  g.strokeStyle = 'rgba(255,240,214,0.75)';
  g.lineWidth = 1.6;
  g.beginPath();
  for (let i = 0; i < 13; i++) {
    const cx = 20 + i * 22;
    g.moveTo(cx, -34);
    g.quadraticCurveTo(cx + 5.5, -50, cx + 11, -34);
    g.moveTo(cx + 7.6, -44);
    g.arc(cx + 5.5, -44, 2, 0, TAU);
  }
  g.stroke();
  panelDoor(g, 112, -148, 60, 122, door, open);
  shutterWindow(g, 38, -132, 34, 46, door);
  shutterWindow(g, 212, -132, 34, 46, door);
  // Shade under the eaves
  rect(g, lg(g, 0, -182, 0, -140, 'rgba(38,16,34,0.55)', 'rgba(38,16,34,0)'), 8, -182, 284, 42);
  // Porch posts
  [-2, 94, 186, 296].forEach((px) => {
    rect(g, lg(g, px, 0, px + 7, 0, '#8a6a34', '#c9a862', '#a98645'), px, -172, 7, 148);
    g.fillStyle = 'rgba(70,46,16,0.5)';
    for (let k = -150; k < -30; k += 26) g.fillRect(px, k, 7, 1.6);
  });
  // Roof
  const top = -262;
  const eave = -166;
  const shape = `M34 ${top} L266 ${top} L330 ${eave} L-30 ${eave} Z`;
  if (roof === 'tin') {
    path(g, lg(g, 0, top, 0, eave, '#a9b4bd', '#7c8993'), shape);
    g.save();
    g.clip(new Path2D(shape));
    for (let i = 0; i <= 36; i++) {
      const u = i / 36;
      const a = 34 + 232 * u;
      const b = -30 + 360 * u;
      poly(g, 'rgba(38,40,60,0.2)', [[a, top], [a + 3, top], [b + 5, eave], [b, eave]]);
      poly(g, 'rgba(255,255,255,0.2)', [[a + 3.4, top], [a + 4.8, top], [b + 7.4, eave], [b + 5.4, eave]]);
    }
    const r = rng(12);
    for (let i = 0; i < 11; i++) oval(g, `rgba(150,78,42,${0.12 + r() * 0.16})`, r() * 300, top + r() * 96, 10 + r() * 26, 5 + r() * 9);
    line(g, 'rgba(40,40,60,0.28)', 1.6, [[-4, -214], [304, -214]]);
    g.restore();
    rect(g, '#8b98a1', 30, top - 5, 240, 9, 3);
    rect(g, '#5f6b76', -31, eave - 2, 362, 6, 2);
  } else {
    path(g, lg(g, 0, top, 0, eave, '#d6b264', '#98702f'), shape);
    g.save();
    g.clip(new Path2D(shape));
    const r = rng(5);
    g.lineWidth = 1.2;
    for (let i = 0; i < 420; i++) {
      const u = r();
      const v = r();
      const px = 34 + 232 * u + (-64 + 128 * u) * v;
      const py = top + 96 * v;
      g.strokeStyle = i % 3 ? 'rgba(92,60,18,0.35)' : 'rgba(255,232,160,0.45)';
      g.beginPath();
      g.moveTo(px, py);
      g.lineTo(px + (u - 0.5) * 9, py + 13);
      g.stroke();
    }
    g.restore();
    rect(g, '#c29a4c', 28, top - 7, 244, 13, 6);
    g.strokeStyle = '#8a652a';
    g.lineWidth = 3;
    g.beginPath();
    for (let i = 0; i < 72; i++) {
      g.moveTo(-30 + i * 5, eave - 2);
      g.lineTo(-30 + i * 5 + 1, eave + 6 + (i % 3) * 2);
    }
    g.stroke();
  }
  g.restore();
}
/** Light for the openings of mudHouse, drawn after the night tint. */
export function mudHouseLamps(g, x, y, s = 1) {
  [[112, -148, 60, 122], [38, -132, 34, 46], [212, -132, 34, 46]].slice(1).forEach(([a, b, w, h]) => {
    rect(g, 'rgba(255,205,110,0.88)', x + a * s, y + b * s, w * s, h * s);
    g.fillStyle = 'rgba(84,48,30,0.7)';
    for (let i = 1; i < 6; i++) g.fillRect(x + (a + (w * i) / 6) * s, y + b * s, 1.4 * s, h * s);
    glow(g, x + (a + w / 2) * s, y + (b + h / 2) * s, 84 * s, '255,190,90', 0.4);
  });
  glow(g, x + 142 * s, y - 120 * s, 130 * s, '255,196,104', 0.42);
}

export function haystack(g, x, y, s = 1) {
  shadow(g, x, y + 2, 62 * s, 9 * s, 0.3);
  rect(g, '#6b4a24', x - 3 * s, y - 142 * s, 6 * s, 30 * s);
  path(g, lg(g, x - 56 * s, 0, x + 56 * s, 0, '#9c7226', '#d3a744', '#efd078'), `M${x - 54 * s} ${y} C${x - 66 * s} ${y - 58 * s} ${x - 30 * s} ${y - 108 * s} ${x} ${y - 126 * s} C${x + 30 * s} ${y - 108 * s} ${x + 66 * s} ${y - 58 * s} ${x + 54 * s} ${y} Q${x} ${y + 9 * s} ${x - 54 * s} ${y} Z`);
  const r = rng(9);
  for (let i = 0; i < 150; i++) {
    const v = r();
    const u = (r() - 0.5) * 2;
    const px = x + u * 54 * s * Math.sin((0.16 + v * 0.84) * 1.75);
    const py = y - 122 * s + v * 118 * s;
    line(g, i % 3 ? 'rgba(110,74,20,0.4)' : 'rgba(255,240,180,0.6)', 1.1 * s, [[px, py], [px + u * 7 * s, py + 11 * s]]);
  }
}

export function clothesline(g, x, y, w, items) {
  rect(g, '#8a6a3c', x - 3, y - 118, 6, 120);
  rect(g, '#8a6a3c', x + w - 3, y - 118, 6, 120);
  g.strokeStyle = '#e9dcc0';
  g.lineWidth = 1.4;
  g.beginPath();
  g.moveTo(x, y - 112);
  g.quadraticCurveTo(x + w / 2, y - 102, x + w, y - 112);
  g.stroke();
  items.forEach(([u, cw, ch, col, trim]) => {
    const cx = x + w * u;
    const cy = y - 112 + 4 * u * (1 - u) * 5;
    path(g, lg(g, cx, 0, cx + cw, 0, col, col), `M${cx} ${cy} L${cx + cw} ${cy} Q${cx + cw + 3} ${cy + ch * 0.5} ${cx + cw - 1} ${cy + ch} Q${cx + cw / 2} ${cy + ch + 4} ${cx + 1} ${cy + ch - 1} Q${cx - 2} ${cy + ch * 0.5} ${cx} ${cy} Z`);
    for (let k = 0.2; k < 1; k += 0.26) rect(g, 'rgba(40,16,50,0.13)', cx + cw * k, cy + 1, cw * 0.09, ch - 1);
    if (trim) rect(g, trim, cx + 0.5, cy + ch - 7, cw - 1, 4);
  });
}

/** City house front. o: floors, cols, shop {col, label, goods}, balcony, tone */
export function facade(g, x, y, w, h, o = {}) {
  const { col = '#d9a679', trim = '#f3e3c8', ground = 158, cols = 3, floorH = 92, balcony = true, seed = 1, shop = null, old = false } = o;
  const top = y - h;
  plaster(g, x, top, w, h, col, seed);
  const r = rng(seed * 7 + 3);
  // Cornice and parapet
  rect(g, trim, x - 5, top - 9, w + 10, 13, 2);
  rect(g, 'rgba(40,20,40,0.3)', x, top + 4, w, 4);
  g.fillStyle = trim;
  for (let i = 0; i < w; i += 15) g.fillRect(x + i + 2, top - 20, 6, 12);
  rect(g, trim, x - 3, top - 23, w + 6, 5, 1);
  const cw = w / cols;
  for (let fy = y - ground - floorH; fy > top - 12; fy -= floorH) {
    rect(g, trim, x, fy + floorH - 6, w, 5);
    rect(g, 'rgba(40,20,40,0.2)', x, fy + floorH - 1, w, 3);
    for (let i = 0; i < cols; i++) {
      const ww = Math.min(38, cw * 0.54);
      const wx = x + cw * i + (cw - ww) / 2;
      const wy = fy + 15;
      const wh = 50;
      rect(g, trim, wx - 4, wy - 4, ww + 8, wh + 8, old ? ww / 2 : 1);
      g.save();
      g.beginPath();
      g.roundRect(wx, wy, ww, wh, old ? [ww / 2, ww / 2, 0, 0] : 1);
      g.clip();
      rect(g, lg(g, wx, wy, wx + ww, wy + wh, '#4c6d86', '#26364b'), wx, wy, ww, wh);
      poly(g, 'rgba(255,255,255,0.22)', [[wx, wy + wh * 0.7], [wx + ww * 0.7, wy], [wx + ww, wy], [wx, wy + wh]]);
      if (r() > 0.45) rect(g, ['#e9b4a0', '#c6dcc0', '#f1dca6'][Math.floor(r() * 3)], wx, wy, ww * 0.34, wh);
      g.restore();
      line(g, trim, 2, [[wx + ww / 2, wy], [wx + ww / 2, wy + wh]], [[wx, wy + wh * 0.42], [wx + ww, wy + wh * 0.42]]);
      rect(g, 'rgba(40,20,40,0.25)', wx - 5, wy - 7, ww + 10, 3);
      if (balcony && (i + Math.round(fy)) % 2 === 0) {
        rect(g, 'rgba(30,16,40,0.22)', wx - 10, wy + wh + 10, ww + 20, 8);
        rect(g, trim, wx - 11, wy + wh + 2, ww + 22, 7, 1);
        g.fillStyle = '#4a4152';
        for (let k = 0; k <= 9; k++) g.fillRect(wx - 10 + ((ww + 19) * k) / 9, wy + wh - 18, 1.5, 20);
        g.fillRect(wx - 11, wy + wh - 20, ww + 22, 2.6);
        if (r() > 0.4) leaves(g, [[wx, wy + wh - 20, 6], [wx + 9, wy + wh - 22, 6]], 'green', i + 3, 70);
        else rect(g, ['#d9476a', '#3b8fc4', '#f0b83a'][Math.floor(r() * 3)], wx + ww * 0.5, wy + wh - 18, ww * 0.42, 15);
      } else if (r() > 0.55) {
        rect(g, '#dfe3e6', wx + ww * 0.3, wy + wh + 8, 22, 14, 2);
        oval(g, '#9aa3ab', wx + ww * 0.3 + 8, wy + wh + 15, 4.6);
        rect(g, 'rgba(30,20,40,0.25)', wx + ww * 0.3, wy + wh + 22, 22, 3);
      }
    }
  }
  if (shop) shopFront(g, x + 6, y, w - 12, ground - 14, shop);
}

export function facadeLamps(g, x, y, w, h, o = {}) {
  const { ground = 158, cols = 3, floorH = 92, seed = 1, shop = null } = o;
  const r = rng(seed + 40);
  const cw = w / cols;
  for (let fy = y - ground - floorH; fy > y - h - 12; fy -= floorH)
    for (let i = 0; i < cols; i++) {
      if (r() < 0.36) continue;
      const ww = Math.min(38, cw * 0.54);
      const wx = x + cw * i + (cw - ww) / 2;
      rect(g, `rgba(255,${200 + Math.round(r() * 24)},120,0.8)`, wx + 1, fy + 16, ww / 2 - 2, 48);
      rect(g, 'rgba(255,214,130,0.62)', wx + ww / 2 + 1, fy + 16, ww / 2 - 2, 48);
    }
  if (shop) {
    rect(g, 'rgba(255,214,140,0.34)', x + 10, y - ground + 44, w - 20, ground - 62);
    glow(g, x + w / 2, y - ground * 0.5, w * 0.62, '255,196,104', 0.4);
  }
}

/** Shop at street level: signboard, awning, shelves with goods, counter. */
export function shopFront(g, x, y, w, h, o = {}) {
  const { label = '', sign = '#a8283c', fg = '#fff3d0', awning = ['#d6433f', '#fff4e2'], goods = 'mixed', closed = false } = o;
  const top = y - h;
  rect(g, '#3a2630', x, top, w, h);
  if (closed) {
    rect(g, lg(g, 0, top, 0, y, '#9aa5ab', '#717d85'), x + 4, top + 36, w - 8, h - 36);
    g.fillStyle = 'rgba(30,30,50,0.25)';
    for (let k = top + 40; k < y; k += 6) g.fillRect(x + 4, k, w - 8, 1.8);
  } else {
    rect(g, lg(g, 0, top, 0, y, '#6d4636', '#8f6248'), x + 4, top + 34, w - 8, h - 34);
    const r = rng(Math.round(x) + goods.length);
    const pal = {
      mixed: ['#e2574c', '#f2b63c', '#4fa3d1', '#74b35a', '#f4e6c8', '#c86aa8'],
      cloth: ['#c8385a', '#3f7fbf', '#eab13c', '#3d9a72', '#8956a8', '#e9825c'],
      books: ['#a63d40', '#2f6690', '#e9b44c', '#50808e', '#7a4f9a', '#d9d2c0'],
      sweets: ['#f7e9cc', '#e8a03c', '#c4652f', '#fff7e6', '#d98f4b', '#f3c86a'],
      phone: ['#dfe7ee', '#33404f', '#5fb3e0', '#f1f4f7', '#26323f', '#9ed0ea'],
    }[goods];
    for (let row = 0; row < 3; row++) {
      const sy = top + 70 + row * 27;
      if (sy > y - 34) break;
      rect(g, '#4f3227', x + 8, sy, w - 16, 3.4);
      for (let px = x + 11; px < x + w - 18; ) {
        const bw = goods === 'books' ? 4.5 + r() * 4 : 7 + r() * 7;
        const bh = 11 + r() * 8;
        rect(g, pal[Math.floor(r() * pal.length)], px, sy - bh, bw, bh, goods === 'sweets' ? 3 : 1);
        rect(g, 'rgba(255,255,255,0.28)', px + 1, sy - bh + 1, 1.8, bh - 3);
        px += bw + 1.6 + r() * 3;
      }
    }
    // Counter
    rect(g, lg(g, 0, y - 42, 0, y, '#b57a48', '#7c4c2a'), x + 6, y - 40, w * 0.62, 40, 2);
    rect(g, '#d9a066', x + 3, y - 44, w * 0.62 + 6, 6, 2);
    for (let k = 0; k < 4; k++) {
      const jx = x + 14 + k * 15;
      if (jx > x + w * 0.56) break;
      rect(g, 'rgba(226,242,248,0.85)', jx, y - 62, 11, 18, 2);
      rect(g, pal[k % pal.length], jx + 1.4, y - 55, 8.2, 10, 1);
      rect(g, '#b8423a', jx, y - 65, 11, 4, 1);
    }
    rect(g, lg(g, 0, top + 34, 0, top + 66, 'rgba(30,10,30,0.6)', 'rgba(30,10,30,0)'), x + 4, top + 34, w - 8, 32);
  }
  // Awning
  const n = Math.max(5, Math.round(w / 19));
  const aw = (w + 16) / n;
  for (let i = 0; i < n; i++) {
    const ax = x - 8 + i * aw;
    const c = awning[i % awning.length];
    path(g, c, `M${x + (w * i) / n} ${top + 30} L${x + (w * (i + 1)) / n} ${top + 30} L${ax + aw} ${top + 52} Q${ax + aw / 2} ${top + 62} ${ax} ${top + 52} Z`);
  }
  rect(g, lg(g, 0, top + 30, 0, top + 56, 'rgba(255,255,255,0.18)', 'rgba(40,10,40,0.22)'), x - 6, top + 30, w + 12, 24);
  board(g, label, x + w / 2, top + 15, w + 4, 32, sign, fg, 'rgba(50,24,30,0.9)', Math.min(17, 7 + w / 14));
}

export function streetLamp(g, x, y, h = 200) {
  rect(g, lg(g, x - 3, 0, x + 4, 0, '#2c3140', '#5b6376'), x - 3, y - h, 6, h);
  rect(g, '#2c3140', x - 7, y - 12, 14, 12, 2);
  g.strokeStyle = '#3b4254';
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(x, y - h + 2);
  g.quadraticCurveTo(x + 4, y - h - 16, x + 34, y - h - 13);
  g.stroke();
  path(g, '#2c3140', `M${x + 26} ${y - h - 15} L${x + 50} ${y - h - 15} L${x + 46} ${y - h - 8} L${x + 29} ${y - h - 8} Z`);
}
export function streetLampLight(g, x, y, h = 200) {
  glow(g, x + 38, y - h - 6, 60, '255,224,150', 0.9);
  poly(g, lg(g, 0, y - h, 0, y + 20, 'rgba(255,224,150,0.34)', 'rgba(255,224,150,0)'), [[x + 30, y - h - 8], [x + 46, y - h - 8], [x + 100, y + 20], [x - 24, y + 20]]);
}

/** Parked cycle rickshaw with a painted hood, facing right. */
export function rickshaw(g, x, y, s = 1) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  shadow(g, 6, 1, 74, 7, 0.32);
  const wheel = (wx, r) => {
    line(g, '#8c94a3', 0.9, ...Array.from({ length: 8 }, (_, k) => {
      const a = (k / 8) * Math.PI;
      return [[wx - Math.cos(a) * r, -r - Math.sin(a) * r], [wx + Math.cos(a) * r, -r + Math.sin(a) * r]];
    }));
    g.strokeStyle = '#26222e';
    g.lineWidth = 3.6;
    g.beginPath();
    g.arc(wx, -r, r - 1, 0, TAU);
    g.stroke();
    oval(g, '#c7ced9', wx, -r, 3);
  };
  wheel(-32, 23);
  // Body with painted panel
  path(g, lg(g, 0, -58, 0, -20, '#e23d63', '#98183f'), 'M-62 -52 Q-64 -26 -48 -22 L-6 -22 L-2 -46 L-10 -48 L-14 -40 L-56 -40 Z');
  rect(g, '#f6c343', -58, -42, 46, 3);
  [['#3fae84', -48], ['#f6c343', -36], ['#4aa3df', -24]].forEach(([c, fx]) => {
    for (let k = 0; k < 5; k++) oval(g, c, fx + Math.cos(k * 1.257) * 3.4, -31 + Math.sin(k * 1.257) * 3.4, 2.5);
    oval(g, '#fff6dd', fx, -31, 1.8);
  });
  path(g, '#2f7fc0', 'M-56 -52 L-14 -52 L-12 -44 L-54 -44 Z');
  // Folding hood
  path(g, lg(g, -70, -110, -10, -50, '#2a9c86', '#146a66'), 'M-64 -52 C-78 -92 -58 -116 -22 -112 L-6 -98 L-16 -94 C-40 -96 -46 -78 -46 -54 Z');
  line(g, '#f6c343', 2, [[-61, -56], [-50, -92], [-18, -111]], [[-54, -55], [-46, -84], [-12, -103]]);
  // Frame, seat, handlebar
  line(g, '#2f3b52', 4, [[-14, -26], [22, -30], [54, -44], [62, -22]], [[22, -30], [14, -54]], [[54, -44], [48, -66]]);
  rect(g, '#3a2530', 4, -58, 22, 6, 3);
  line(g, '#2f3b52', 3.4, [[40, -66], [56, -70]]);
  wheel(62, 21);
  g.restore();
}

/* --------------------------------- Interior ------------------------------- */

export function frame(g, x, y, w, h, col, draw) {
  rect(g, 'rgba(30,16,40,0.24)', x + 3, y + 5, w, h, 2);
  rect(g, col, x, y, w, h, 2);
  rect(g, 'rgba(255,255,255,0.22)', x, y, w, 2);
  g.save();
  g.beginPath();
  g.rect(x + 6, y + 6, w - 12, h - 12);
  g.clip();
  rect(g, '#f6ecd8', x + 6, y + 6, w - 12, h - 12);
  draw(x + 6, y + 6, w - 12, h - 12);
  g.restore();
}

/** Small landscape painting: sun, river, boat, palms. */
export function landscape(g, x, y, w, h) {
  rect(g, lg(g, 0, y, 0, y + h, '#f6a76a', '#fbe0ae'), x, y, w, h);
  oval(g, '#fff0c4', x + w * 0.68, y + h * 0.36, h * 0.13);
  treeline(g, y + h * 0.62, h * 0.24, 'deep', 5, x - 5, x + w + 5);
  rect(g, lg(g, 0, y + h * 0.6, 0, y + h, '#5ea5b8', '#2f6f8c'), x, y + h * 0.6, w, h * 0.4);
  path(g, '#3b2320', `M${x + w * 0.2} ${y + h * 0.76} Q${x + w * 0.36} ${y + h * 0.9} ${x + w * 0.54} ${y + h * 0.75} L${x + w * 0.48} ${y + h * 0.84} Q${x + w * 0.36} ${y + h * 0.9} ${x + w * 0.25} ${y + h * 0.84} Z`);
  poly(g, '#fff3e0', [[x + w * 0.37, y + h * 0.34], [x + w * 0.37, y + h * 0.75], [x + w * 0.52, y + h * 0.72]]);
}

export function shelf(g, x, y, w, h, rows = 4, seed = 1, wood = ['#8f5a34', '#5e3820']) {
  shadow(g, x + w / 2, y, w * 0.56, 7, 0.32);
  rect(g, lg(g, x, 0, x + w, 0, wood[1], wood[0]), x, y - h, w, h, 3);
  const r = rng(seed);
  const rh = (h - 16) / rows;
  for (let i = 0; i < rows; i++) {
    const sy = y - h + 8 + rh * i;
    rect(g, '#3a221a', x + 7, sy, w - 14, rh - 6);
    const base = sy + rh - 6;
    const cols = ['#b5443f', '#2f6f9c', '#e3aa45', '#4f8f66', '#7c5aa6', '#d8cbb0', '#c4703c'];
    if (i === 1 && w > 80) {
      potted(g, x + w * 0.24, base, 0.5);
      frame(g, x + w * 0.52, base - 31, w * 0.34, 30, '#d9b676', (a, b, c, d) => landscape(g, a, b, c, d));
    } else {
      for (let px = x + 10; px < x + w - 16; ) {
        const bw = 5 + r() * 5;
        const bh = (rh - 10) * (0.68 + r() * 0.3);
        if (r() > 0.93) {
          px += 9;
          continue;
        }
        rect(g, cols[Math.floor(r() * cols.length)], px, base - bh, bw, bh, 0.8);
        rect(g, 'rgba(255,255,255,0.3)', px + 1, base - bh * 0.8, bw - 2, 1.6);
        rect(g, 'rgba(0,0,0,0.18)', px + bw - 1.2, base - bh, 1.2, bh);
        px += bw + 0.6;
      }
    }
    rect(g, wood[0], x + 5, base, w - 10, 5);
    rect(g, 'rgba(255,230,190,0.25)', x + 5, base, w - 10, 1.3);
  }
}

export function clockFace(g, x, y, r, rim = '#7a4a2a') {
  oval(g, 'rgba(30,16,40,0.25)', x + 2, y + 4, r + 3);
  oval(g, rim, x, y, r + 3);
  oval(g, '#fffaf0', x, y, r - 1);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    line(g, '#4a3b46', i % 3 ? 1 : 2.2, [[x + Math.cos(a) * r * 0.76, y + Math.sin(a) * r * 0.76], [x + Math.cos(a) * r * 0.88, y + Math.sin(a) * r * 0.88]]);
  }
}
export function clockHands(ctx, x, y, r, t) {
  ctx.lineCap = 'round';
  const hand = (a, l, w, c) => line(ctx, c, w, [[x, y], [x + Math.sin(a) * l, y - Math.cos(a) * l]]);
  hand(5.3, r * 0.45, 3, '#33262f');
  hand(1.1 + t * 0.002, r * 0.66, 2.2, '#33262f');
  hand((Math.floor(t) / 60) * TAU, r * 0.72, 1, '#c8323c');
  oval(ctx, '#33262f', x, y, 2.4);
}

export function floorLamp(g, x, y, shade = '#f1c77a') {
  shadow(g, x, y, 22, 5);
  oval(g, '#5a3a2a', x, y - 2, 15, 4.4);
  rect(g, '#7a5236', x - 2, y - 170, 4, 168);
  path(g, lg(g, x - 28, 0, x + 28, 0, '#d79a4c', shade, '#fff0c8'), `M${x - 17} ${y - 206} L${x + 17} ${y - 206} L${x + 29} ${y - 166} Q${x} ${y - 160} ${x - 29} ${y - 166} Z`);
}

export function hangingLamp(g, x, len, col = '#d9622b') {
  if (collect('lamps', { x, len, col })) return;
  line(g, '#3a2630', 2, [[x, 0], [x, len]]);
  path(g, lg(g, x - 26, 0, x + 26, 0, '#8e3617', col, '#ffb27a'), `M${x - 6} ${len} L${x + 6} ${len} Q${x + 25} ${len + 6} ${x + 27} ${len + 25} L${x - 27} ${len + 25} Q${x - 25} ${len + 6} ${x - 6} ${len} Z`);
  oval(g, '#fff1b8', x, len + 25, 13, 5);
}
export function lampLight(g, x, y, r = 170, a = 0.42) {
  glow(g, x, y, r, '255,214,140', a);
}

/** Counter or cabinet run with doors and a stone top. */
export function counter(g, x, y, w, h, col = '#a9643a', top = '#e9e2d6', doorW = 74) {
  rect(g, 'rgba(24,14,34,0.3)', x + 4, y - 4, w, 9);
  rect(g, lg(g, 0, y - h, 0, y, col, col), x, y - h, w, h);
  rect(g, lg(g, 0, y - h, 0, y, 'rgba(255,220,180,0.12)', 'rgba(40,10,30,0.3)'), x, y - h, w, h);
  const n = Math.max(1, Math.round(w / doorW));
  const dw = w / n;
  for (let i = 0; i < n; i++) {
    const dx = x + i * dw;
    rect(g, 'rgba(30,10,20,0.32)', dx + 5, y - h + 14, dw - 10, h - 25, 3);
    rect(g, 'rgba(255,226,190,0.16)', dx + 7, y - h + 16.5, dw - 13, h - 29.5, 3);
    rect(g, 'rgba(30,10,20,0.13)', dx + 13, y - h + 23, dw - 26, h - 43, 2);
    rect(g, '#e8d5a6', i % 2 ? dx + 10 : dx + dw - 13, y - h / 2 - 8, 3, 15, 1.5);
  }
  rect(g, '#2f2028', x + 3, y - 7, w - 6, 7);
  rect(g, top, x - 6, y - h - 6, w + 12, 11, 2);
  rect(g, 'rgba(255,255,255,0.5)', x - 6, y - h - 6, w + 12, 2.4);
  rect(g, 'rgba(24,14,34,0.32)', x, y - h + 5, w, 4);
}

export function bunting(ctx, x0, x1, y, dip, t, cols = ['#e5484d', '#f5b83d', '#3fae6b', '#3f8fd6', '#d65fa5'], step = 34) {
  const at = (x) => {
    const u = (x - x0) / (x1 - x0);
    return y + 4 * u * (1 - u) * dip;
  };
  ctx.strokeStyle = shade('#5a4a4a');
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let x = x0; x <= x1; x += 16) ctx.lineTo(x, at(x));
  ctx.stroke();
  for (let x = x0 + 10, i = 0; x < x1 - 14; x += step, i++) {
    const s = Math.sin(t * 2.6 + i * 0.8) * 3.2;
    poly(ctx, shade(cols[i % cols.length]), [[x, at(x)], [x + 20, at(x + 20)], [x + 10 + s, at(x + 10) + 22]]);
    poly(ctx, 'rgba(255,255,255,0.22)', [[x + 10, at(x + 10)], [x + 20, at(x + 20)], [x + 10 + s, at(x + 10) + 22]]);
  }
}

export function fairyLights(ctx, x0, x1, y, dip, t, on = true) {
  ctx.strokeStyle = '#3a3340';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let x = x0; x <= x1; x += 14) {
    const u = (x - x0) / (x1 - x0);
    ctx.lineTo(x, y + 4 * u * (1 - u) * dip);
  }
  ctx.stroke();
  for (let x = x0 + 8, i = 0; x < x1; x += 27, i++) {
    const u = (x - x0) / (x1 - x0);
    const py = y + 4 * u * (1 - u) * dip + 4;
    if (on) glow(ctx, x, py, 13, '255,214,120', 0.35 + 0.35 * Math.abs(Math.sin(t * 1.8 + i)));
    oval(ctx, on ? '#fff0b8' : '#f0d9a0', x, py, 2.7, 3.4);
  }
}

/** Pecking hen or duck, small live detail. */
export function bird(ctx, x, y, s, t, kind = 'hen', dir = 1) {
  const c = { hen: [shade('#a8562c'), shade('#7b3a1d'), shade('#e6483d')], white: [shade('#f7f3ea'), shade('#d8cfc4'), shade('#e6483d')], duck: [shade('#fbfaf5'), shade('#dcd8d0'), shade('#f2a126')] }[kind];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * dir, s);
  const u = (t * 0.55 + x * 0.013) % 1;
  const peck = kind === 'duck' ? 0 : u > 0.55 ? Math.abs(Math.sin((u - 0.55) * 21)) : 0;
  if (kind !== 'duck') {
    shadow(ctx, 0, 0, 12, 2.4);
    line(ctx, shade('#d98b2b'), 1.6, [[-1, -7], [-2, 0], [2, 0]], [[3, -7], [3, 0], [7, 0]]);
  }
  path(ctx, c[0], 'M-15 -20 Q-10 -12 -2 -15 Q8 -17 10 -11 Q9 -3 0 -3.4 Q-11 -4 -15 -20 Z');
  path(ctx, c[1], 'M-8 -11 Q0 -13 5 -9 Q0 -4.6 -5 -6 Z');
  ctx.translate(7, -11);
  ctx.rotate(peck * 1.25);
  path(ctx, c[0], 'M-4 2 Q-1 -9 3 -10 Q7 -10 6.4 -6 Q5 0 3 4 Z');
  poly(ctx, shade('#f2a126'), [[6, -8], [10.6, -6.6], [6, -5.4]]);
  if (kind !== 'duck') path(ctx, c[2], 'M1 -10 Q2 -14 4 -11 Q6 -13.6 6 -9.6 Z');
  oval(ctx, shade('#20141a'), 4.2, -7.6, 0.9);
  ctx.restore();
}

export function smoke(ctx, x, y, t, n = 5, col = '240,236,232') {
  const puff = sprite(`puff|${col}`, 64, 64, 1, (g) => {
    [[32, 32, 30, 0.5], [22, 36, 18, 0.34], [40, 26, 20, 0.4]].forEach(([a, b, q, k]) => glow(g, a, b, q, col, k));
  });
  const total = n * 2;
  for (let i = 0; i < total; i++) {
    const u = (t * 0.16 + i / total) % 1;
    const q = 9 + u * 27;
    ctx.save();
    ctx.globalAlpha *= 0.62 * (1 - u) * Math.min(1, u * 5);
    ctx.translate(x + Math.sin(u * 5 + i) * 9 + u * 26, y - u * 92);
    ctx.rotate(u * 1.6 + i);
    ctx.drawImage(puff, -q, -q, q * 2, q * 2);
    ctx.restore();
  }
}

export function sailBoat(ctx, x, y, s, t, sail = '#d9573f') {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 1.3 + x * 0.01) * 1.6);
  ctx.rotate(Math.sin(t * 0.9 + x) * 0.02);
  ctx.scale(s, s);
  oval(ctx, 'rgba(12,40,66,0.26)', 0, 7, 64, 6);
  path(ctx, lg(ctx, 0, -14, 0, 8, shade('#6d4326'), shade('#38200f')), 'M-68 -18 Q-46 4 0 6 Q46 4 70 -20 Q50 -5 0 -5 Q-48 -5 -68 -18 Z');
  if (sail) {
    line(ctx, shade('#4b2f1b'), 3, [[4, -6], [4, -104]]);
    path(ctx, lg(ctx, -30, 0, 44, 0, shade('#a93c2c'), shade(sail), shade('#f0906c')), 'M6 -102 Q52 -78 46 -18 Q26 -24 6 -20 Z');
    path(ctx, 'rgba(255,255,255,0.14)', 'M6 -72 Q38 -66 48 -46 L47 -36 Q32 -50 6 -56 Z');
  }
  path(ctx, lg(ctx, 0, -28, 0, -6, shade('#cfa35a'), shade('#7d5a26')), 'M-44 -6 Q-42 -28 -22 -28 Q-2 -28 0 -6 Z');
  line(ctx, 'rgba(80,52,16,0.5)', 1, [[-36, -7], [-34, -22]], [[-26, -7], [-26, -28]], [[-14, -7], [-14, -27]]);
  ctx.restore();
}
