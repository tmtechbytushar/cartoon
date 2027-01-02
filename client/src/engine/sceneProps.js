// Things that the newer scenes (sets 4 and 5) are put together from. (x, y) is where a thing stands.

import { paintGround, rng } from './sceneArt.js';
import { W, H, lg, glow, rect, poly, line, oval, path, shadow, text, bigTree } from './sceneKit.js';

const TAU = Math.PI * 2;
const { sin, cos, PI, floor, round, abs, max } = Math;

export const inside = (g, d, draw) => {
  g.save();
  g.clip(new Path2D(d));
  draw();
  g.restore();
};
export const box = (x, y, w, h) => `M${x} ${y} h${w} v${h} h${-w} Z`;
export const ring = (g, c, w, x, y, r, a = 0, b = TAU) => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.beginPath();
  g.arc(x, y, r, a, b);
  g.stroke();
};
export const arch = (g, c, x, y, w, h) => path(g, c, `M${x - w / 2} ${y} V${y - h + w / 2} Q${x - w / 2} ${y - h + w * 0.12} ${x} ${y - h} Q${x + w / 2} ${y - h + w * 0.12} ${x + w / 2} ${y - h + w / 2} V${y} Z`);
export const shine = (g, x, y, w, h, a = 0.3) => poly(g, `rgba(255,255,255,${a})`, [[x + w * 0.1, y + h], [x + w * 0.45, y], [x + w * 0.62, y], [x + w * 0.27, y + h]]);
export const tiles = (g, x, y, w, h, s, c) => {
  g.fillStyle = c;
  for (let i = s; i < w; i += s) g.fillRect(x + i, y, 1.4, h);
  for (let j = s; j < h; j += s) g.fillRect(x, y + j, w, 1.4);
};
export const steel = (g, x, w) => lg(g, x, 0, x + w, 0, '#8d99a5', '#eef2f5', '#93a0ac');
/** Ground from y down to the bottom. */
export function ground(g, y, cols, kind) {
  rect(g, lg(g, 0, y, 0, H, ...cols), 0, y, W, H - y);
  if (kind) paintGround(g, y, kind, 'day');
}
/** Brick wall with a few darker and lighter bricks. */
export function bricks(g, x, y, w, h, base = '#b5573f', seed = 1, bw = 22, bh = 9) {
  rect(g, base, x, y, w, h);
  inside(g, box(x, y, w, h), () => {
    const r = rng(seed);
    for (let j = 0; j * bh < h; j++)
      for (let i = -1; i * bw < w; i++) {
        const q = r();
        const bx = x + i * bw + (j % 2) * (bw / 2);
        if (q > 0.5) rect(g, q > 0.75 ? 'rgba(255,214,180,0.16)' : 'rgba(50,10,20,0.14)', bx, y + j * bh, bw, bh);
        rect(g, 'rgba(255,236,214,0.26)', bx, y + j * bh, 1.2, bh);
      }
    for (let j = 1; j * bh < h; j++) rect(g, 'rgba(255,236,214,0.26)', x, y + j * bh, w, 1.2);
  });
}

/* ---------------------------------- Fields --------------------------------- */

/** Ploughed or planted rows that run away to the horizon. */
export function furrows(g, y, a, b, n = 26) {
  for (let i = -n; i < n; i++) {
    poly(g, i % 2 ? a : b, [[480 + i * 26, y], [480 + (i + 1) * 26, y], [480 + (i + 1) * 78, H], [480 + i * 78, H]]);
  }
}
/** Rows of plants, small far away and large near by. draw(x, y, size, number) */
export function crops(y0, y1, rows, s0, s1, step, draw, seed = 3) {
  const r = rng(seed);
  for (let j = 0; j < rows; j++) {
    const u = j / max(1, rows - 1);
    const s = s0 + (s1 - s0) * u;
    for (let x = -10 + (j % 2) * step * s * 0.5, i = 0; x < W + 20; x += step * s, i++) draw(x + (r() - 0.5) * 5 * s, y0 + (y1 - y0) * u, s * (0.9 + r() * 0.2), i + j);
  }
}
export function sunflower(g, x, y, s, n = 0) {
  const h = (52 + (n % 3) * 7) * s;
  line(g, '#4f8a34', 3.4 * s, [[x, y], [x + 2 * s, y - h]]);
  oval(g, '#5f9e3c', x - 9 * s, y - h * 0.42, 10 * s, 4 * s, 0.5);
  oval(g, '#78b54a', x + 11 * s, y - h * 0.6, 10 * s, 4 * s, -0.5);
  const [cx, cy] = [x + 2 * s, y - h];
  for (let i = 0; i < 12; i++) oval(g, i % 2 ? '#ffd02c' : '#f5ab14', cx + cos(i * 0.524) * 9.5 * s, cy + sin(i * 0.524) * 9.5 * s, 5.4 * s, 2.7 * s, i * 0.524);
  oval(g, '#5d3515', cx, cy, 6.6 * s);
  oval(g, '#8a5622', cx - 1 * s, cy - 1 * s, 3.8 * s);
}
export function rose(g, x, y, s, c, d) {
  oval(g, d, x, y, 5.4 * s, 5 * s);
  oval(g, c, x - 1 * s, y - 1 * s, 4.2 * s, 3.8 * s);
  ring(g, d, 1 * s, x - 0.6 * s, y - 1 * s, 2.2 * s, 0.4, 4.6);
  oval(g, 'rgba(255,255,255,0.4)', x - 2 * s, y - 2.6 * s, 1.3 * s, 0.9 * s);
}
/** A tree in full bloom or full of fruit: the dots sit on its crown. */
export function bloomTree(g, x, y, s, cols, seed = 4, n = 170, q = 3.4) {
  bigTree(g, x, y, s, 'green', seed);
  const r = rng(seed * 3 + 1);
  for (let i = 0; i < n; i++) {
    const a = r() * TAU;
    const d = Math.sqrt(r());
    const px = x + cos(a) * d * 96 * s;
    const py = y + (-160 + sin(a) * d * 58) * s;
    const c = cols[i % cols.length];
    oval(g, c, px, py, q * s * (0.8 + r() * 0.5));
    oval(g, 'rgba(255,255,255,0.3)', px - q * 0.3 * s, py - q * 0.35 * s, q * 0.34 * s);
  }
}
export function pine(g, x, y, h, c = ['#1d4f3c', '#2f7350', '#4f9868'], snow = false) {
  rect(g, '#5b3d28', x - h * 0.03, y - h * 0.16, h * 0.06, h * 0.17);
  for (let i = 0; i < 4; i++) {
    const w = h * (0.27 - i * 0.05);
    const by = y - h * (0.12 + i * 0.2);
    poly(g, c[i % 2], [[x - w, by], [x, by - h * 0.34], [x + w, by]]);
    poly(g, c[2], [[x + w * 0.1, by - h * 0.05], [x, by - h * 0.34], [x + w, by]]);
    if (snow) poly(g, '#f4fbff', [[x - w * 0.5, by - h * 0.16], [x, by - h * 0.34], [x + w * 0.5, by - h * 0.16], [x + w * 0.16, by - h * 0.19], [x, by - h * 0.14], [x - w * 0.2, by - h * 0.19]]);
  }
}
export function rock(g, x, y, w, h, seed, col = ['#a7a59f', '#77766f', '#4c4c4a']) {
  const r = rng(seed);
  const pts = [[-0.5, 0], [-0.47, -0.4 - r() * 0.2], [-0.25, -0.8 - r() * 0.16], [0.08, -1], [0.34, -0.74 - r() * 0.16], [0.49, -0.34], [0.5, 0]].map(([a, b]) => [x + a * w, y + b * h]);
  shadow(g, x, y, w * 0.56, h * 0.1);
  poly(g, lg(g, x - w / 2, y - h, x + w / 2, y, ...col), pts);
  poly(g, 'rgba(255,255,255,0.18)', [pts[1], pts[2], pts[3], [x - w * 0.06, y - h * 0.62], [x - w * 0.3, y - h * 0.4]]);
}
/** Soft round hills, one behind the other. cols: back to front */
export function hills(g, y, h, cols, seed = 2, wide = 210) {
  cols.forEach((c, j) => {
    const r = rng(seed + j * 5);
    const base = y + j * h * 0.22;
    // Humps that overlap, so that no sky shows down in the valleys
    let d = `M-20 ${base + h * 0.12} H${W + 20} V${H} H-20 Z`;
    for (let x = -60; x < W + wide; x += wide) {
      const up = h * (0.55 + r() * 0.45) * (1 - j * 0.16);
      d += ` M${x - wide * 0.4} ${base + h * 0.5} Q${x + wide * 0.5} ${base - up * 1.9 - h * 0.5} ${x + wide * 1.4} ${base + h * 0.5} Z`;
    }
    path(g, c, d);
    path(g, lg(g, 0, base - h, 0, base + h * 0.3, 'rgba(255,250,220,0.24)', 'rgba(255,255,255,0)'), d);
  });
}
export function puff(g, x, y, s, c = '#ffffff', d = '#d5e4f5') {
  const list = [[-44, 0, 24], [-20, -16, 30], [14, -20, 34], [44, -4, 25], [0, 4, 30]];
  list.forEach(([a, b, q]) => oval(g, d, x + a * s, y + (b + 5) * s, q * s, q * s * 0.86));
  list.forEach(([a, b, q]) => oval(g, c, x + a * s + 2 * s, y + (b - 2) * s, q * s * 0.92, q * s * 0.78));
}

/* ------------------------------ Village and river ----------------------------- */

/** Country boat. hood: the round bamboo roof. */
export function nouka(g, x, y, s, c = '#6d4326', hood = true, trim = '#d9a441') {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  oval(g, 'rgba(10,40,60,0.28)', 0, 5, 128, 8);
  if (hood) {
    path(g, lg(g, 0, -62, 0, -10, '#d9b06a', '#8f6430'), 'M-52 -12 Q-48 -60 2 -62 Q50 -60 54 -12 Z');
    for (let i = -4; i < 5; i++) line(g, 'rgba(90,54,20,0.4)', 1.5, [[i * 11, -13], [i * 9.6, -58 + i * i * 1.3]]);
    for (let j = 0; j < 3; j++) line(g, 'rgba(255,236,190,0.35)', 1.2, [[-50 + j * 3, -24 - j * 11], [52 - j * 3, -24 - j * 11]]);
    path(g, '#2a1a18', 'M40 -12 Q44 -42 20 -54 Q52 -48 54 -12 Z');
  }
  path(g, lg(g, 0, -26, 0, 8, c, '#2c1a14'), 'M-142 -34 Q-92 -12 0 -12 Q92 -12 146 -38 Q114 6 58 8 L-58 8 Q-112 6 -142 -34 Z');
  path(g, trim, 'M-142 -34 Q-92 -12 0 -12 Q92 -12 146 -38 L142 -31 Q92 -7 0 -7 Q-92 -7 -138 -28 Z');
  line(g, 'rgba(255,230,190,0.2)', 1.4, [[-100, -6], [100, -6]], [[-86, 0], [86, 0]]);
  g.restore();
}
/** House on posts, as in the hills. */
export function stiltHut(g, x, y, s, wall = '#b98448') {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  shadow(g, 0, 2, 116, 11);
  [-84, -42, 0, 42, 84].forEach((a) => rect(g, lg(g, a - 4, 0, a + 4, 0, '#5b3b20', '#9a6c3c'), a - 4, -70, 8, 72));
  line(g, '#7a5228', 3, [[-84, -8], [-42, -62]], [[84, -8], [42, -62]]);
  rect(g, '#8a5c2e', -112, -76, 224, 9, 2);
  rect(g, lg(g, 0, -150, 0, -76, wall, '#8d5f30'), -90, -148, 180, 72);
  for (let i = 0; i < 15; i++) for (let j = 0; j < 6; j++) rect(g, (i + j) % 2 ? 'rgba(70,36,10,0.2)' : 'rgba(255,230,180,0.18)', -90 + i * 12, -148 + j * 12, 12, 12);
  rect(g, '#3a2418', -22, -136, 34, 60);
  rect(g, '#3a2418', 42, -126, 28, 26);
  rect(g, '#6d4524', 40, -128, 32, 3);
  path(g, lg(g, 0, -224, 0, -140, '#d8b25c', '#8f6628'), 'M-124 -136 Q-70 -176 -54 -218 L54 -218 Q70 -176 124 -136 Q0 -148 -124 -136 Z');
  for (let i = -11; i < 12; i++) line(g, i % 2 ? 'rgba(90,56,14,0.35)' : 'rgba(255,240,190,0.3)', 1.6, [[i * 4.8, -216], [i * 10.4, -143 + abs(i) * 0.5]]);
  rect(g, '#7a5426', -58, -223, 116, 8, 3);
  // Ladder
  line(g, '#6d4524', 5, [[-30, -72], [-58, 2]], [[-8, -72], [-36, 2]]);
  for (let i = 1; i < 6; i++) line(g, '#a87c48', 4, [[-30 - i * 4.7, -72 + i * 12.4], [-8 - i * 4.7, -72 + i * 12.4]]);
  g.restore();
}
export function pot(g, x, y, s, c = '#b5603a', d = '#7d3a20') {
  oval(g, 'rgba(24,18,44,0.24)', x, y, 16 * s, 3 * s);
  path(g, lg(g, x - 15 * s, 0, x + 15 * s, 0, d, c, '#e29a6c', c), `M${x - 7 * s} ${y - 29 * s} h${14 * s} q${1 * s} ${4 * s} ${-1 * s} ${6 * s} C${x + 21 * s} ${y - 18 * s} ${x + 17 * s} ${y - 2 * s} ${x + 7 * s} ${y} h${-14 * s} C${x - 17 * s} ${y - 2 * s} ${x - 21 * s} ${y - 18 * s} ${x - 6 * s} ${y - 23 * s} q${-2 * s} ${-2 * s} ${-1 * s} ${-6 * s} Z`);
  oval(g, d, x, y - 29 * s, 8.4 * s, 2.4 * s);
}
export function sack(g, x, y, s, c = '#d9c08c', label = '') {
  shadow(g, x, y, 20 * s, 4 * s);
  path(g, lg(g, x - 18 * s, 0, x + 18 * s, 0, '#9c8150', c, '#f0dfb4'), `M${x - 16 * s} ${y} Q${x - 22 * s} ${y - 24 * s} ${x - 10 * s} ${y - 42 * s} L${x - 13 * s} ${y - 50 * s} Q${x} ${y - 45 * s} ${x + 13 * s} ${y - 50 * s} L${x + 10 * s} ${y - 42 * s} Q${x + 22 * s} ${y - 24 * s} ${x + 16 * s} ${y} Q${x} ${y + 3 * s} ${x - 16 * s} ${y} Z`);
  line(g, '#8a5a2c', 2.4 * s, [[x - 11 * s, y - 42 * s], [x + 11 * s, y - 42 * s]]);
  if (label) text(g, label, x, y - 20 * s, 10 * s, '#7a4a24', 30 * s);
}
export function basket(g, x, y, s, fill) {
  shadow(g, x, y, 26 * s, 4 * s);
  for (let i = 0; i < 11; i++) {
    const px = x + ((i % 6) - 2.5) * 7.6 * s + (i > 5 ? 3.6 * s : 0);
    const py = y - (i > 5 ? 31 : 25) * s;
    oval(g, fill[i % fill.length], px, py, 5.6 * s, 5 * s);
    oval(g, 'rgba(255,255,255,0.34)', px - 1.6 * s, py - 1.8 * s, 1.5 * s, 1.1 * s);
  }
  path(g, lg(g, x - 25 * s, 0, x + 25 * s, 0, '#8a5c28', '#d8a85c', '#a87838'), `M${x - 26 * s} ${y - 23 * s} h${52 * s} L${x + 18 * s} ${y} h${-36 * s} Z`);
  for (let j = 1; j < 4; j++) line(g, 'rgba(80,44,10,0.38)', 1.3, [[x - (26 - j * 2) * s, y - (23 - j * 5.6) * s], [x + (26 - j * 2) * s, y - (23 - j * 5.6) * s]]);
  rect(g, '#b9883f', x - 28 * s, y - 25 * s, 56 * s, 4 * s, 2);
}
export function barrel(g, x, y, s, c = '#9a6234', band = '#4a4a55') {
  shadow(g, x, y, 21 * s, 4 * s);
  path(g, lg(g, x - 18 * s, 0, x + 18 * s, 0, '#4a2a18', c, '#d9a26a', c), `M${x - 15 * s} ${y - 46 * s} h${30 * s} q${7 * s} ${23 * s} 0 ${46 * s} h${-30 * s} q${-7 * s} ${-23 * s} 0 ${-46 * s} Z`);
  [-41, -25, -9].forEach((b) => rect(g, band, x - 18 * s, y + b * s, 36 * s, 4 * s, 1));
  oval(g, '#6d4424', x, y - 46 * s, 15 * s, 4 * s);
}
export function campfire(ctx, x, y, t, s = 1) {
  glow(ctx, x, y - 16 * s, 78 * s, '255,160,60', 0.5 + 0.08 * sin(t * 9));
  line(ctx, '#5b3a22', 6 * s, [[x - 20 * s, y], [x + 16 * s, y - 8 * s]], [[x + 20 * s, y], [x - 16 * s, y - 8 * s]]);
  [['#ff6a24', 13, 40, 0], ['#ffa930', 9, 29, 1], ['#fff0a0', 5, 17, 2]].forEach(([c, w, h, n]) => {
    const f = sin(t * (8 + n * 2) + n) * 3 * s;
    path(ctx, c, `M${x - w * s} ${y - 3 * s} Q${x - w * 1.1 * s + f} ${y - h * 0.6 * s} ${x + f} ${y - h * s - abs(f)} Q${x + w * 1.1 * s + f} ${y - h * 0.5 * s} ${x + w * s} ${y - 3 * s} Z`);
  });
}

/* ------------------------------ Town and buildings ----------------------------- */

export function dome(g, x, y, w, h, cols = ['#c98a2c', '#ffe08a', '#b8761c'], tip = '#f2c14e') {
  path(g, lg(g, x - w / 2, 0, x + w / 2, 0, ...cols), `M${x - w * 0.42} ${y} C${x - w * 0.68} ${y - h * 0.5} ${x - w * 0.24} ${y - h * 0.8} ${x} ${y - h} C${x + w * 0.24} ${y - h * 0.8} ${x + w * 0.68} ${y - h * 0.5} ${x + w * 0.42} ${y} Z`);
  for (let i = -1; i < 2; i++) {
    g.strokeStyle = 'rgba(70,30,10,0.16)';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(x + i * w * 0.2, y);
    g.quadraticCurveTo(x + i * w * 0.34, y - h * 0.5, x, y - h);
    g.stroke();
  }
  rect(g, tip, x - 1.4, y - h - 14, 2.8, 16);
  oval(g, tip, x, y - h - 6, 3.6);
  rect(g, 'rgba(50,20,30,0.22)', x - w * 0.43, y - 3, w * 0.86, 4);
}
/** A run of arches, for palaces, forts and old schools. */
export function arcade(g, x, y, w, h, n, wall, dark = '#4a2f3a', trim = '#fff0d4') {
  rect(g, wall, x, y - h, w, h);
  rect(g, lg(g, 0, y - h, 0, y, 'rgba(255,250,230,0.16)', 'rgba(50,10,40,0.16)'), x, y - h, w, h);
  const s = w / n;
  for (let i = 0; i < n; i++) {
    const cx = x + s * (i + 0.5);
    arch(g, trim, cx, y, s * 0.74, h * 0.84);
    arch(g, lg(g, 0, y - h, 0, y, dark, '#7d5a5a'), cx, y, s * 0.6, h * 0.76);
    rect(g, trim, x + s * i - 2.4, y - h, 4.8, h);
  }
  rect(g, trim, x - 4, y - h - 6, w + 8, 8, 1);
  rect(g, 'rgba(40,16,40,0.24)', x, y - h + 2, w, 4);
}
export function column(g, x, y, h, w = 26, c = ['#b9a684', '#fff8e6', '#a8946e']) {
  rect(g, lg(g, x - w / 2, 0, x + w / 2, 0, ...c), x - w / 2, y - h, w, h);
  for (let i = -1; i < 2; i++) rect(g, 'rgba(80,50,30,0.16)', x + i * w * 0.27 - 1, y - h + 16, 2.2, h - 32);
  rect(g, c[1], x - w * 0.72, y - h, w * 1.44, 12, 2);
  rect(g, c[1], x - w * 0.76, y - 13, w * 1.52, 13, 2);
  rect(g, 'rgba(60,30,30,0.2)', x - w * 0.6, y - h + 12, w * 1.2, 3);
}
/** People seen from behind or far away: heads and shoulders only. */
export function crowd(g, y, n, s, seed, x0 = -10, x1 = W + 10, lift = 0) {
  const r = rng(seed);
  const cloth = ['#c8434f', '#2f7fb8', '#e9a93a', '#3d9a6c', '#8a56a8', '#f0e6d2', '#e0708f', '#2d4a78'];
  const list = [];
  for (let i = 0; i < n; i++) list.push([x0 + ((i + r() * 0.8) * (x1 - x0)) / n, y + (r() - 0.5) * 12 * s, floor(r() * 8), r()]);
  list.sort((a, b) => a[1] - b[1]);
  list.forEach(([x, py, c, q]) => {
    const up = q > 1 - lift;
    if (up) line(g, '#b97a4c', 3.6 * s, [[x - 8 * s, py - 20 * s], [x - 13 * s, py - 46 * s]], [[x + 8 * s, py - 20 * s], [x + 12 * s, py - 48 * s]]);
    path(g, cloth[c], `M${x - 13 * s} ${py + 10 * s} Q${x - 13 * s} ${py - 20 * s} ${x} ${py - 22 * s} Q${x + 13 * s} ${py - 20 * s} ${x + 13 * s} ${py + 10 * s} Z`);
    rect(g, 'rgba(255,255,255,0.14)', x + 3 * s, py - 19 * s, 4 * s, 28 * s);
    oval(g, '#c98d5e', x, py - 27 * s, 6 * s, 6.6 * s);
    oval(g, c % 4 === 1 ? cloth[(c + 3) % 8] : '#241a1c', x, py - 30 * s, 6.8 * s, 5.8 * s);
  });
}
export function lightPole(g, x, y, h) {
  rect(g, lg(g, x - 4, 0, x + 4, 0, '#6b7280', '#c3c9d2', '#7d8592'), x - 4, y - h, 8, h);
  rect(g, '#4a5160', x - 34, y - h - 22, 68, 26, 2);
  for (let j = 0; j < 2; j++) for (let i = 0; i < 5; i++) oval(g, '#fffbe2', x - 26 + i * 13, y - h - 16 + j * 13, 4.6);
}
export function speaker(g, x, y, s) {
  rect(g, lg(g, x - 22 * s, 0, x + 22 * s, 0, '#1b1c26', '#3a3d4d'), x - 22 * s, y - 88 * s, 44 * s, 88 * s, 3);
  [[-62, 11], [-28, 17]].forEach(([b, q]) => { oval(g, '#0e0f16', x, y + b * s, q * s); ring(g, '#6b7080', 1.6, x, y + b * s, q * s); oval(g, '#4a4e5e', x, y + b * s, q * 0.4 * s); });
}
/** Steel lattice, across (w) or upright (h). */
export function truss(g, x, y, w, h, c = '#9aa3b2') {
  const up = h > w;
  const n = round((up ? h / w : w / h) * 1.1);
  for (let i = 0; i < n; i++) {
    const [a, b] = [i / n, (i + 1) / n];
    if (up) line(g, c, 1.8, [[x, y + h * a], [x + w, y + h * b]], [[x + w, y + h * a], [x, y + h * b]]);
    else line(g, c, 1.8, [[x + w * a, y], [x + w * b, y + h]], [[x + w * a, y + h], [x + w * b, y]]);
  }
  if (up) { rect(g, c, x - 1.5, y, 4, h); rect(g, c, x + w - 2.5, y, 4, h); } else { rect(g, c, x, y - 1.5, w, 4); rect(g, c, x, y + h - 2.5, w, 4); }
}
export function balloons(ctx, x, y, t, cols, s = 1) {
  cols.forEach((c, i) => {
    const bx = x + (i - (cols.length - 1) / 2) * 17 * s + sin(t * 1.1 + i) * 4;
    const by = y - 84 * s - (i % 3) * 15 * s + cos(t * 1.3 + i * 2) * 3;
    line(ctx, 'rgba(60,50,70,0.5)', 1, [[x, y], [bx, by + 16 * s]]);
    oval(ctx, c, bx, by, 12 * s, 15 * s);
    oval(ctx, 'rgba(255,255,255,0.5)', bx - 4 * s, by - 6 * s, 3 * s, 4.4 * s, 0.5);
    poly(ctx, c, [[bx - 3 * s, by + 18 * s], [bx, by + 14 * s], [bx + 3 * s, by + 18 * s]]);
  });
}
/** Hanging strings of marigold. */
export function garlands(g, x0, x1, y, n, len, cols = ['#f59e1c', '#ffcf3c', '#e8512c']) {
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    const l = len * (i % 2 ? 0.62 : 1);
    for (let d = 0; d < l; d += 7) oval(g, cols[(i + floor(d / 21)) % cols.length], x, y + d, 4.6, 4);
    if (i < n) {
      const w = (x1 - x0) / n;
      for (let u = 0; u < 1; u += 0.09) oval(g, cols[i % cols.length], x + w * u, y + 4 * u * (1 - u) * 20, 4.2, 3.8);
    }
  }
}

/* ------------------------------------ Rooms ----------------------------------- */

/** Open shelves. draw(x, floor of the cell, width, height, number) fills one cell. */
export function rack(g, x, y, w, h, rowsN, cols, draw, wood = ['#9a6238', '#64401f'], back = '#4a2c1c') {
  shadow(g, x + w / 2, y, w * 0.54, 7, 0.3);
  rect(g, lg(g, x, 0, x + w, 0, wood[1], wood[0]), x, y - h, w, h, 3);
  const cw = (w - 8) / cols;
  const ch = (h - 12) / rowsN;
  for (let j = 0; j < rowsN; j++)
    for (let i = 0; i < cols; i++) {
      const cx = x + 4 + i * cw;
      const cy = y - h + 6 + j * ch;
      rect(g, back, cx + 2, cy, cw - 4, ch - 5);
      rect(g, lg(g, 0, cy, 0, cy + 12, 'rgba(0,0,0,0.3)', 'rgba(0,0,0,0)'), cx + 2, cy, cw - 4, 12);
      draw(cx + 2, cy + ch - 5, cw - 4, ch - 5, j * cols + i);
      rect(g, wood[0], cx, cy + ch - 5, cw, 5);
      rect(g, 'rgba(255,235,200,0.3)', cx, cy + ch - 5, cw, 1.3);
    }
}
/** Shop counter with a glass front. draw as in rack. */
export function showcase(g, x, y, w, h, rowsN, cols, draw, c = '#8a5630', lit = '#fff6de') {
  shadow(g, x + w / 2, y + 2, w * 0.54, 8, 0.32);
  rect(g, lg(g, 0, y - h, 0, y, c, '#3f2415'), x, y - h, w, h, 4);
  const gh = h * 0.76;
  rect(g, lg(g, 0, y - h, 0, y - h + gh, lit, '#e6d3ae'), x + 6, y - h + 6, w - 12, gh);
  const ch = gh / rowsN;
  const cw = (w - 16) / cols;
  for (let j = 0; j < rowsN; j++) {
    for (let i = 0; i < cols; i++) draw(x + 8 + i * cw, y - h + 4 + (j + 1) * ch, cw, ch, j * cols + i);
    rect(g, 'rgba(90,130,150,0.55)', x + 6, y - h + 4 + (j + 1) * ch, w - 12, 2.4);
  }
  for (let i = 0; i < w - 60; i += 130) shine(g, x + 6 + i, y - h + 6, 120, gh, 0.2);
  rect(g, '#f6f1e6', x - 5, y - h - 5, w + 10, 11, 2);
  rect(g, 'rgba(255,255,255,0.6)', x - 5, y - h - 5, w + 10, 2.4);
}
export function desk(g, x, y, w, h = 52, c = '#9a5f36', top = '#c98d58') {
  shadow(g, x + w / 2, y + 2, w * 0.54, 7, 0.3);
  rect(g, lg(g, 0, y - h, 0, y, c, '#54301a'), x + 4, y - h + 6, w - 8, h - 6, 2);
  const n = max(2, round(w / 60));
  for (let i = 0; i < n; i++) {
    const dw = (w - 16) / n;
    rect(g, 'rgba(30,10,10,0.25)', x + 8 + i * dw + 3, y - h + 15, dw - 6, h - 23, 2);
    rect(g, 'rgba(255,230,196,0.14)', x + 8 + i * dw + 5, y - h + 17, dw - 9, h - 27, 2);
    rect(g, '#ecd28c', x + 8 + i * dw + dw / 2 - 6, y - h + 20, 12, 3, 1);
  }
  rect(g, top, x - 3, y - h, w + 6, 8, 2);
  rect(g, 'rgba(255,255,255,0.4)', x - 3, y - h, w + 6, 2);
}
export function couch(g, x, y, w, c = '#4f7f9c', d = '#2f5068') {
  shadow(g, x + w / 2, y + 2, w * 0.56, 8, 0.32);
  rect(g, lg(g, 0, y - 82, 0, y - 20, c, d), x + 6, y - 82, w - 12, 66, 12);
  rect(g, 'rgba(255,255,255,0.18)', x + 14, y - 79, w - 28, 5, 3);
  const n = max(1, round(w / 76));
  const cw = (w - 36) / n;
  for (let i = 0; i < n; i++) {
    rect(g, lg(g, 0, y - 74, 0, y - 30, 'rgba(255,255,255,0.2)', 'rgba(0,0,0,0.08)'), x + 18 + i * cw + 2, y - 72, cw - 4, 40, 7);
    rect(g, lg(g, 0, y - 34, 0, y - 14, c, d), x + 18 + i * cw + 1, y - 34, cw - 2, 20, 6);
    rect(g, 'rgba(255,255,255,0.24)', x + 18 + i * cw + 6, y - 32, cw - 12, 3, 2);
  }
  [x, x + w - 22].forEach((a) => { rect(g, lg(g, a, 0, a + 22, 0, d, c), a, y - 52, 22, 46, 8); rect(g, 'rgba(255,255,255,0.22)', a + 4, y - 50, 14, 4, 2); });
  rect(g, d, x + 10, y - 14, w - 20, 9, 3);
  [x + 12, x + w - 20].forEach((a) => rect(g, '#3a2418', a, y - 6, 8, 8, 1));
}
export function stool(g, x, y, s = 1, c = '#c8434f') {
  shadow(g, x, y, 17 * s, 3.4 * s);
  line(g, '#7d8592', 3 * s, [[x - 9 * s, y - 30 * s], [x - 13 * s, y]], [[x + 9 * s, y - 30 * s], [x + 13 * s, y]], [[x - 11 * s, y - 12 * s], [x + 11 * s, y - 12 * s]]);
  rect(g, c, x - 16 * s, y - 37 * s, 32 * s, 9 * s, 4 * s);
  rect(g, 'rgba(255,255,255,0.3)', x - 12 * s, y - 36 * s, 24 * s, 2.4 * s, 1);
}
export function officeChair(g, x, y, s = 1, c = '#2d3446') {
  shadow(g, x, y, 24 * s, 4 * s);
  line(g, '#6b7280', 3.6 * s, [[x, y - 24 * s], [x, y - 8 * s]], [[x - 19 * s, y - 3 * s], [x, y - 9 * s]], [[x + 19 * s, y - 3 * s], [x, y - 9 * s]]);
  [-19, 0, 19].forEach((a) => oval(g, '#1c202b', x + a * s, y - 2 * s, 3 * s));
  rect(g, lg(g, x - 20 * s, 0, x + 20 * s, 0, c, '#56607a'), x - 20 * s, y - 84 * s, 40 * s, 50 * s, 9 * s);
  rect(g, c, x - 23 * s, y - 34 * s, 46 * s, 11 * s, 5 * s);
  rect(g, 'rgba(255,255,255,0.18)', x - 14 * s, y - 80 * s, 28 * s, 4 * s, 2);
}
export function laptop(g, x, y, s = 1, c = '#5fb3e0') {
  rect(g, '#2b303d', x - 24 * s, y - 34 * s, 48 * s, 31 * s, 2);
  rect(g, lg(g, x - 22 * s, y - 32 * s, x + 22 * s, y - 6 * s, c, '#e8f6ff'), x - 21.5 * s, y - 31.5 * s, 43 * s, 26 * s, 1);
  poly(g, '#aab2c0', [[x - 24 * s, y - 3 * s], [x + 24 * s, y - 3 * s], [x + 30 * s, y], [x - 30 * s, y]]);
}
export function cup(g, x, y, s = 1, c = '#fffaf0') {
  rect(g, c, x - 6 * s, y - 10 * s, 12 * s, 10 * s, 2 * s);
  ring(g, c, 2 * s, x + 7 * s, y - 5.4 * s, 3 * s, -PI / 2, PI / 2);
  oval(g, '#8a4f28', x, y - 10 * s, 5 * s, 1.5 * s);
}
export function poster(g, x, y, w, h, c, draw) {
  rect(g, 'rgba(24,12,34,0.22)', x + 2, y + 4, w, h, 2);
  rect(g, c, x, y, w, h, 2);
  inside(g, box(x, y, w, h), () => draw(x, y, w, h));
  rect(g, 'rgba(255,255,255,0.16)', x, y, w, 2);
}
export function blackboard(g, x, y, w, h, lines, c = ['#24584a', '#183f36'], frameC = '#9a6a3c') {
  rect(g, 'rgba(24,12,34,0.24)', x - 5, y - 2, w + 14, h + 14, 3);
  rect(g, frameC, x - 7, y - 7, w + 14, h + 14, 3);
  rect(g, lg(g, 0, y, 0, y + h, ...c), x, y, w, h);
  for (let i = 0; i < 5; i++) oval(g, 'rgba(255,255,255,0.05)', x + w * (0.14 + i * 0.19), y + h * (0.3 + (i % 3) * 0.2), w * 0.11, h * 0.16);
  lines.forEach((s, i) => text(g, s, x + w / 2, y + (h * (i + 0.7)) / (lines.length + 0.4), Math.min(24, h / (lines.length + 1.2)), '#f4f8f0', w - 26, 600));
  rect(g, frameC, x + 8, y + h + 5, w - 16, 6, 1);
  rect(g, '#ffffff', x + w * 0.2, y + h + 2, 15, 4, 1);
}
/** Round table with a cloth and something on top. */
export function clothTable(g, x, y, w, c, d, top) {
  shadow(g, x, y + 2, w * 0.56, 7, 0.3);
  path(g, lg(g, x - w / 2, 0, x + w / 2, 0, d, c, d), `M${x - w / 2} ${y - 46} Q${x - w * 0.5} ${y - 12} ${x - w * 0.42} ${y - 4} q${w * 0.07} 8 ${w * 0.14} 0 q${w * 0.07} 8 ${w * 0.14} 0 q${w * 0.07} 8 ${w * 0.14} 0 q${w * 0.07} 8 ${w * 0.14} 0 q${w * 0.07} 8 ${w * 0.14} 0 q${w * 0.07} 8 ${w * 0.14} 0 Q${x + w * 0.5} ${y - 12} ${x + w / 2} ${y - 46} Z`);
  oval(g, c, x, y - 46, w / 2, 8);
  oval(g, 'rgba(255,255,255,0.2)', x - w * 0.08, y - 48, w * 0.36, 4.6);
  if (top) top(x, y - 48);
}
export function chandelier(ctx, x, y, t, s = 1, on = true) {
  const a = sin(t * 0.8 + x) * 1.6;
  line(ctx, '#a8812c', 2, [[x, 0], [x + a, y - 20 * s]]);
  if (on) glow(ctx, x + a, y, 130 * s, '255,226,160', 0.5);
  [[1, 7], [0.55, 4]].forEach(([w, n], j) => {
    const cy = y - j * 22 * s;
    line(ctx, '#e8b93c', 3 * s, [[x + a - 52 * w * s, cy], [x + a + 52 * w * s, cy]]);
    for (let i = 0; i < n; i++) {
      const px = x + a + ((i / (n - 1)) * 2 - 1) * 52 * w * s;
      rect(ctx, '#fff8e0', px - 2 * s, cy - 13 * s, 4 * s, 12 * s);
      oval(ctx, '#ffd35a', px, cy - 17 * s, 2.6 * s, 4.6 * s);
      poly(ctx, 'rgba(210,236,255,0.85)', [[px - 2.6 * s, cy + 5 * s], [px, cy + 2 * s], [px + 2.6 * s, cy + 5 * s], [px, cy + 13 * s]]);
    }
  });
}
/** Glowing line letters on a wall. */
export function neon(g, str, x, y, size, rgb, max = 300) {
  glow(g, x, y, size * 3.4, rgb, 0.34);
  text(g, str, x, y, size, `rgba(${rgb},0.45)`, max + 6, 700);
  text(g, str, x, y - 0.6, size * 0.985, '#ffffff', max, 600);
}
export function curtainWall(g, x, y, w, h, c, d, n = 16) {
  rect(g, c, x, y, w, h);
  for (let i = 0; i < n; i++) rect(g, lg(g, x + (w * i) / n, 0, x + (w * (i + 1)) / n, 0, d, c, 'rgba(255,255,255,0.14)', d), x + (w * i) / n, y, w / n + 0.5, h);
}
export function crystal(g, x, y, h, a, b, lean = 0) {
  const w = h * 0.24;
  poly(g, a, [[x - w, y], [x - w * 0.8 + lean * 0.7, y - h * 0.74], [x + lean, y - h], [x + lean * 0.4, y]]);
  poly(g, b, [[x + lean * 0.4, y], [x + lean, y - h], [x + w * 0.8 + lean * 0.7, y - h * 0.7], [x + w, y]]);
  line(g, 'rgba(255,255,255,0.6)', 1.2, [[x + lean, y - h], [x + lean * 0.4, y]]);
}
