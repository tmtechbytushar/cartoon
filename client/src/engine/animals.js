// Animals for the stage. They stand still, walk, run, hop or fly, by how far they have moved.
// (0,0) is the ground under the middle of the animal, y grows downwards, and all of them look right.
import { lg, line, oval, path, poly, rect } from './sceneKit.js';

const TAU = Math.PI * 2;
const { sin, cos, abs, PI, max, min, hypot, atan2, acos } = Math;
const INK = '#38242a';
const EDGE = 1.25;

const mixHex = (a, b, k) => {
  const [x, y] = [a, b].map((h) => parseInt(h.slice(1), 16));
  const c = [16, 8, 0].map((s) => Math.round(((x >> s) & 255) * (1 - k) + ((y >> s) & 255) * k));
  return `#${((1 << 24) + (c[0] << 16) + (c[1] << 8) + c[2]).toString(16).slice(1)}`;
};
const dark = (c, k) => mixHex(c, '#1a0c14', k);
const light = (c, k) => mixHex(c, '#ffffff', k);

/** Two circles and everything between them: legs, necks, tails. */
function limb(x0, y0, r0, x1, y1, r1) {
  const p = new Path2D();
  const d = hypot(x1 - x0, y1 - y0) || 0.01;
  const a = atan2(y1 - y0, x1 - x0);
  if (d <= abs(r0 - r1)) {
    p.arc(r0 > r1 ? x0 : x1, r0 > r1 ? y0 : y1, max(r0, r1), 0, TAU);
    return p;
  }
  const b = acos((r0 - r1) / d);
  p.arc(x0, y0, r0, a + b, a - b + TAU);
  p.arc(x1, y1, r1, a - b, a + b);
  p.closePath();
  return p;
}
const round = (x, y, rx, ry = rx, a = 0) => {
  const p = new Path2D();
  p.ellipse(x, y, rx, ry, a, 0, TAU);
  return p;
};
/** Closed soft shape through the given points. */
function blob(pts) {
  const p = new Path2D();
  const n = pts.length;
  const at = (i) => pts[(i + n) % n];
  p.moveTo(...pts[0]);
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    p.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
  }
  p.closePath();
  return p;
}
/** Several shapes that look like one body: outline behind, colour on top. */
function joined(g, fill, shapes, ink = INK, w = EDGE) {
  g.strokeStyle = ink;
  g.lineWidth = w * 2;
  shapes.forEach((s) => g.stroke(s));
  g.fillStyle = fill;
  shapes.forEach((s) => g.fill(s));
}
const clipped = (g, shape, draw) => {
  g.save();
  g.clip(shape);
  draw();
  g.restore();
};
const curve = (g, c, w, d) => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.stroke(new Path2D(d));
};
/** A line with an outline: tails, trunks. */
const cord = (g, c, w, d) => {
  curve(g, INK, w + EDGE * 2, d);
  curve(g, c, w, d);
};
const at = (g, x, y, a, draw) => {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  draw();
  g.restore();
};
function eye(g, x, y, r, t, seed = 0, iris) {
  if ((t * 0.29 + seed) % 1 > 0.966) return line(g, INK, 1.4, [[x - r, y], [x + r, y]]);
  if (iris) {
    oval(g, INK, x, y, r * 1.5, r * 1.5);
    oval(g, iris, x, y, r * 1.25, r * 1.25);
  }
  oval(g, '#1d1218', x, y, r * (iris ? 0.62 : 1), r * 1.12);
  oval(g, '#ffffff', x + r * 0.32, y - r * 0.4, r * 0.36);
}

/* -------------------------------- Four legs -------------------------------- */

/** Where a foot is within its step. u: 0–1, on the ground until `down`. */
function step(u, stride, lift, down) {
  u = ((u % 1) + 1) % 1;
  if (u < down) return [stride * (0.5 - u / down), 0, 0];
  const s = (u - down) / (1 - down);
  const k = s * s * (3 - 2 * s);
  return [stride * (k - 0.5), -lift * sin(PI * s), sin(PI * s)];
}

function drawLeg(g, S, x, hind, foot, col, far) {
  const [r0, r1, r2] = hind ? S.r : [S.r[0] * 0.78, S.r[1], S.r[2]];
  const hy = -S.leg - (hind ? 1 : 0);
  const [fx, fy] = [x + foot[0] + (hind ? -S.leg * 0.04 : S.leg * 0.02), foot[1] - r2 * 0.7];
  const d = min(hypot(fx - x, fy - hy), S.leg * 1.16);
  const half = (S.leg * 1.17) / 2;
  const bend = Math.sqrt(max(0, half * half - (d * d) / 4)) * (S.bend ?? (S.leg > 42 ? 0.3 : 0.55));
  const nx = (fy - hy) / d;
  const ny = -(fx - x) / d;
  const s = hind ? -1 : 0.6; // hocks point back, front knees forward
  const kx = (x + fx) / 2 + nx * bend * s;
  const ky = (hy + fy) / 2 + ny * bend * s + (hind ? 2 : 0);
  joined(g, col, [limb(x, hy, r0, kx, ky, r1), limb(kx, ky, r1, fx, fy, r2)]);
  if (S.socks) {
    g.fillStyle = far ? dark(S.socks, 0.2) : S.socks;
    g.fill(limb((kx + fx * 2) / 3, (ky + fy * 2) / 3, r2 * 1.02, fx, fy, r2));
  }
  if (S.legMarks) S.legMarks(g, [x, hy], [kx, ky], [fx, fy], far);
  if (S.paw) {
    const p = blob([[fx - r2, fy + r2 * 0.7], [fx - r2, fy - r2 * 0.4], [fx + r2 * 0.6, fy - r2 * 0.8], [fx + r2 * 2, fy], [fx + r2 * 2.1, fy + r2 * 0.7]]);
    joined(g, S.paw === true ? col : S.paw, [p], INK, 1);
    line(g, 'rgba(50,24,28,0.5)', 0.8, [[fx + r2 * 0.9, fy - r2 * 0.1], [fx + r2 * 1.1, fy + r2 * 0.6]]);
  } else {
    const tilt = foot[2] * 0.5;
    at(g, fx, fy, tilt, () => {
      if (S.nails) return [0.1, 0.55, 0.95].forEach((k) => joined(g, S.nails, [round(r2 * k, r2 * 0.42, r2 * 0.22, r2 * 0.3)], INK, 0.7));
      const w = r2 * 1.16;
      poly(g, S.hoof || '#33262a', [[-w, -r2 * 0.3], [w * 0.9, -r2 * 0.3], [w * 1.35, r2 * 0.75], [-w * 1.05, r2 * 0.75]]);
    });
  }
}

/** Skull and muzzle, with ears, eye and nose. Origin: middle of the skull. */
function drawHead(g, t, S, col) {
  const h = S.head;
  const [R, L, M, drop] = [h.r, h.len, h.muzzle, h.drop ?? R0(h)];
  const ears = (far) => {
    const e = h.ear;
    if (!e) return;
    const tw = sin(t * 1.7 + (far ? 1 : 0)) > 0.93 ? 0.22 : 0;
    const c = far ? dark(h.earC || S.c, 0.24) : h.earC || S.c;
    at(g, (e.x ?? -R * 0.35) + (far ? R * 0.62 : 0), (e.y ?? -R * 0.72) + (far ? R * 0.08 : 0), (e.a ?? 0) + (far ? 0.16 : 0) + tw, () => {
      const s = e.s;
      const shapes = {
        leaf: [[0, 2], [-s * 0.5, -s * 0.34], [-s, -s * 0.1], [-s * 0.62, s * 0.34]],
        up: [[-s * 0.3, s * 0.2], [-s * 0.32, -s * 0.4], [0, -s], [s * 0.3, -s * 0.36], [s * 0.34, s * 0.2]],
        long: [[-s * 0.13, s * 0.1], [-s * 0.2, -s * 0.5], [-s * 0.04, -s], [s * 0.14, -s * 0.5], [s * 0.13, s * 0.1]],
        flop: [[-s * 0.24, -s * 0.12], [s * 0.2, -s * 0.12], [s * 0.26, s * 0.5], [0, s], [-s * 0.34, s * 0.5]],
        ball: [[-s, 0], [0, -s], [s, 0], [0, s]],
      }[e.type];
      const p = e.type === 'up' ? (() => { const q = new Path2D(`M${-s * 0.42} ${s * 0.25} Q${-s * 0.3} ${-s * 0.5} ${-s * 0.02} ${-s} Q${s * 0.36} ${-s * 0.42} ${s * 0.42} ${s * 0.25} Z`); return q; })() : blob(shapes);
      joined(g, c, [p], INK, 1);
      if (!far && h.earIn) {
        g.fillStyle = h.earIn;
        g.save();
        g.translate(e.type === 'leaf' ? -s * 0.06 : 0, e.type === 'flop' ? 0 : s * 0.06);
        g.scale(0.6, 0.66);
        g.fill(p);
        g.restore();
      }
    });
  };
  ears(true);
  h.behind?.(g, t);
  const skull = round(0, 0, R, R * (h.tall ?? 0.96));
  const snout = limb(R * 0.12, R * 0.12, R * (h.cheek ?? 0.8), L, drop, M);
  joined(g, col, [skull, snout]);
  const all = new Path2D(skull);
  all.addPath(snout);
  if (h.nose2) clipped(g, all, () => { // pale or dark muzzle
    g.fillStyle = h.nose2;
    g.fill(round(L + M * 0.1, drop + M * 0.12, M * (h.noseW ?? 1.7), M * 1.5));
  });
  if (h.marks) clipped(g, all, () => h.marks(g, R, L, M, drop));
  // Mouth
  if (h.mouth !== false) curve(g, 'rgba(56,30,34,0.75)', 1.1, `M${L + M * 0.72} ${drop + M * 0.45} Q${L - M * 0.2} ${drop + M * 0.85} ${L - M * 1.3} ${drop + M * 0.42}`);
  if (h.nostril) oval(g, h.nostril, L + M * 0.5, drop - M * 0.12, max(0.9, M * 0.17), max(1.1, M * 0.23), 0.4);
  if (h.nose) oval(g, h.nose, L + M * 0.78, drop - M * 0.42, M * 0.42, M * 0.34);
  const er = h.eye ?? max(1.5, R * 0.16);
  eye(g, h.eyeX ?? R * 0.36, h.eyeY ?? -R * 0.2, er, t, R * 0.037, h.iris);
  if (h.lashes) curve(g, INK, 1, `M${(h.eyeX ?? R * 0.36) - er * 1.4} ${(h.eyeY ?? -R * 0.2) - er * 0.9} Q${h.eyeX ?? R * 0.36} ${(h.eyeY ?? -R * 0.2) - er * 2} ${(h.eyeX ?? R * 0.36) + er * 1.5} ${(h.eyeY ?? -R * 0.2) - er * 0.6}`);
  h.front?.(g, t);
  ears(false);
  h.top?.(g, t);
}
const R0 = (h) => h.r * 0.42;

function quad(S) {
  return (g, t = 0, m = {}) => {
    const speed = m.speed || 0;
    const going = speed > 3;
    const fast = speed > (S.runAt ?? 130);
    const stride = S.leg * (fast ? 1.25 : 0.86) * (S.stride ?? 1);
    const down = fast ? 0.46 : 0.62;
    const u = (m.dist || 0) / (stride / down);
    // Walk: one foot after another. Run: both front feet, then both hind feet
    const order = S.hop ? [0, 0.04, 0.46, 0.5] : fast ? [0, 0.1, 0.5, 0.6] : [0, 0.5, 0.75, 0.25];
    const foot = (i) => (going ? step(u + order[i], stride, S.leg * (fast || S.hop ? 0.34 : 0.2), down) : [0, 0, 0]);
    const bob = going ? (fast || S.hop ? -abs(sin(u * PI)) * S.leg * 0.2 : -abs(sin(u * TAU)) * S.leg * 0.03) : sin(t * 1.9) * 0.35;
    const pitch = going && (fast || S.hop) ? sin(u * TAU) * 0.05 : 0;
    const [hx, fx] = S.legs;
    const gap = S.gap ?? S.r[0] * 0.75;
    const col = S.c;
    const far = dark(col, 0.26);
    const top = -S.leg - S.rump * 2;
    const skin = lg(g, 0, top - 4, 0, -S.leg * 0.7, light(col, 0.16), col, dark(col, 0.13));
    g.save();
    g.translate(0, bob);
    if (S.farLegs !== false) {
      const lift = (f) => [f[0], f[1] - bob - 1.2, f[2]];
      drawLeg(g, S, hx + gap, true, lift(foot(1)), S.legC ? dark(S.legC, 0.24) : far, true);
      drawLeg(g, S, fx + gap, false, lift(foot(3)), S.legC ? dark(S.legC, 0.24) : far, true);
    }
    g.save();
    g.translate(0, -S.leg);
    g.rotate(pitch);
    g.translate(0, S.leg);
    S.tail?.(g, t, going, S);
    const r1 = S.rump;
    const r2 = S.chest;
    const body = limb(hx - r1 * 0.05, -S.leg - r1 * 0.72, r1, fx - r2 * 0.05, -S.leg - r2 * 0.72, r2);
    const parts = [body];
    if (S.belly) parts.push(round((hx + fx) / 2, -S.leg - r1 * 0.55 + S.belly, (fx - hx) * 0.52, r1 * 0.9));
    if (S.hump) parts.push(S.hump());
    const n = S.neck;
    const nod = (S.nod ?? 0.05) * sin(t * 0.9) + (going ? sin(u * TAU * 2) * 0.03 : 0);
    const [nx, ny] = [fx + n[0], -S.leg - r2 * 0.8 + n[1]];
    const [jx, jy] = [nx + cos(n[3] + nod) * n[2], ny + sin(n[3] + nod) * n[2]];
    parts.push(limb(nx, ny, n[4], jx, jy, n[5]));
    joined(g, skin, parts);
    const all = new Path2D();
    parts.forEach((p) => all.addPath(p));
    clipped(g, all, () => {
      if (S.under) { // pale underside
        g.fillStyle = S.under;
        g.fill(round((hx + fx) / 2, -S.leg + r1 * 0.34, (fx - hx) * 0.72 + r1, r1 * 0.72));
      }
      S.marks?.(g, { hx, fx, top, nx, ny, jx, jy, r1, r2 });
      g.fillStyle = 'rgba(40,14,30,0.13)';
      g.fill(round((hx + fx) / 2, -S.leg + r1 * 0.5, (fx - hx) * 0.8 + r1, r1 * 0.72));
      g.fillStyle = 'rgba(255,255,255,0.16)';
      g.fill(round((hx + fx) / 2 - 2, top + r1 * 0.34, (fx - hx) * 0.44, r1 * 0.2));
    });
    S.mane?.(g, { nx, ny, jx, jy, fx, t, going });
    S.over?.(g, { hx, fx, top, t });
    g.restore();
    const lift = (f) => [f[0], f[1] - bob, f[2]];
    // Thigh and shoulder melt into the body
    drawLeg(g, S, hx, true, lift(foot(0)), S.legC || col, false);
    drawLeg(g, S, fx, false, lift(foot(2)), S.legC || col, false);
    if (!S.legC) {
      clipped(g, all, () => {
        g.fillStyle = mixHex(col, dark(col, 0.13), 0.35);
        g.fill(round(hx, -S.leg - r1 * 0.3, S.r[0] * 1.24, r1 * 0.84, 0.16));
        g.fill(round(fx, -S.leg - r2 * 0.3, S.r[0] * 1, r2 * 0.8, -0.1));
        S.marksOver?.(g, { hx, fx, top });
      });
    } else clipped(g, all, () => { g.fillStyle = skin; g.fill(round(hx, -S.leg - r1 * 0.3, S.r[0] * 1.2, r1 * 0.8)); g.fill(round(fx, -S.leg - r2 * 0.3, S.r[0], r2 * 0.8)); });
    at(g, jx + (S.headAt?.[0] ?? 0), jy + (S.headAt?.[1] ?? 0), (S.headTurn ?? 0) + nod * 0.8, () => drawHead(g, t, S, S.headC || col));
    S.last?.(g, { jx, jy, t });
    g.restore();
  };
}

/* ---------------------------------- Tails --------------------------------- */

const tuftTail = (x, y, len, c, tip, w = 2.6) => (g, t, going) => {
  const s = sin(t * 2.2) * (going ? 3 : 6);
  cord(g, c, w, `M${x} ${y} Q${x - 9} ${y + len * 0.3} ${x - 6 + s} ${y + len * 0.86}`);
  joined(g, tip, [round(x - 6 + s, y + len, w * 1.25, w * 2.6, -s * 0.03)], INK, 0.9);
};
const hairTail = (x, y, len, c) => (g, t, going) => {
  const s = sin(t * 1.8) * 3;
  const b = going ? 9 : 0;
  joined(g, c, [blob([[x + 3, y - 2], [x - 7 - b * 0.4, y - 1], [x - 12 - b, y + len * 0.42], [x - 11 + s - b * 1.5, y + len], [x - 5 + s - b, y + len * 0.86], [x - 3 - b * 0.4, y + len * 0.4]])], INK, 1);
  curve(g, light(c, 0.22), 1, `M${x - 3} ${y + 2} Q${x - 9 - b} ${y + len * 0.4} ${x - 8 + s - b * 1.2} ${y + len * 0.85}`);
};
const longTail = (x, y, len, w, c, tip, rings) => (g, t, going) => {
  const s = sin(t * 1.9) * 4;
  const d = `M${x} ${y} C${x - len * 0.4} ${y + 6} ${x - len * 0.62} ${y + len * 0.32} ${x - len * 0.8} ${y + len * 0.1 + s} Q${x - len * 0.92} ${y - len * 0.1 + s} ${x - len} ${y - len * 0.24 + s}`;
  cord(g, c, w, d);
  if (rings) { g.save(); g.setLineDash([2.4, 5]); g.lineCap = 'butt'; curve(g, rings, w, d); g.restore(); }
  if (tip) oval(g, tip, x - len, y - len * 0.24 + s, w * 0.62, w * 0.8);
};
const bushTail = (x, y, len, w, c, tip) => (g, t, going) => {
  const a = (going ? 0.05 : 0.5) + sin(t * 2) * 0.08;
  at(g, x, y, a, () => {
    const p = blob([[2, -w * 0.28], [-len * 0.4, -w * 0.62], [-len * 0.86, -w * 0.4], [-len, 0], [-len * 0.8, w * 0.42], [-len * 0.36, w * 0.5], [2, w * 0.3]]);
    joined(g, c, [p]);
    if (tip) clipped(g, p, () => { g.fillStyle = tip; g.fill(round(-len, 0, len * 0.3, w)); });
  });
};
const wagTail = (x, y, len, w, c, rate = 9) => (g, t) => {
  const a = sin(t * rate) * 0.26;
  at(g, x, y, a, () => cord(g, c, w, `M2 2 Q${-len * 0.7} ${-len * 0.1} ${-len * 0.55} ${-len}`));
};
const stubTail = (x, y, r, c, a = 0) => (g, t) => at(g, x, y, a + sin(t * 5) * 0.08, () => joined(g, c, [round(-r * 0.4, 0, r, r * 0.72)]));

/* ---------------------------------- Marks --------------------------------- */

const spots = (c, list) => (g) => { g.fillStyle = c; list.forEach(([x, y, r, q = 0.8, a = 0]) => g.fill(round(x, y, r, r * q, a))); };
const scatter = (n, x0, x1, y0, y1, seed) => {
  let a = seed;
  const r = () => ((a = (a * 16807) % 2147483647) / 2147483647);
  return Array.from({ length: n }, (_, i) => [x0 + ((i + r() * 0.9) / n) * (x1 - x0), y0 + r() * (y1 - y0)]);
};
const stripes = (c, x0, x1, n, y0, y1, w = 3) => (g) => {
  g.fillStyle = c;
  for (let i = 0; i < n; i++) {
    const x = x0 + ((x1 - x0) * i) / (n - 1);
    const len = (y1 - y0) * (i % 2 ? 0.62 : 0.92);
    g.fill(new Path2D(`M${x - w * 0.6} ${y0} Q${x - w * 1.7} ${y0 + len * 0.5} ${x - w * 0.2} ${y0 + len} Q${x + w * 0.3} ${y0 + len * 0.5} ${x + w * 0.8} ${y0} Z`));
  }
};
const legRings = (c, n = 3) => (g, a, k, f, far) => {
  g.lineCap = 'butt';
  for (let i = 0; i < n; i++) {
    const u = 0.15 + (i / n) * 0.8;
    const [x, y] = [k[0] + (f[0] - k[0]) * u, k[1] + (f[1] - k[1]) * u];
    line(g, far ? dark(c, 0.1) : c, 2, [[x - 3.6, y - 0.6], [x + 3.4, y + 0.8]]);
  }
  g.lineCap = 'round';
};
const horns = (c, w, ...ds) => (g) => ds.forEach((d) => cord(g, c, w, d));

/* --------------------------------- Mammals -------------------------------- */

const cowLike = (o) => ({
  c: '#f6ecdc', leg: 40, legs: [-33, 27], r: [9.6, 5.2, 4.4], rump: 20, chest: 20, belly: 3, hoof: '#3a2a28',
  neck: [4, -4, 25, -0.62, 14, 11],
  ...o,
  tail: tuftTail(...(o.tailAt || [-52, -72, 42]), o.tailC || o.c || '#f6ecdc', o.tip || '#4a3428'),
  head: { r: 11.6, len: 19, muzzle: 7, drop: 9, ear: { type: 'leaf', s: 13, x: -7, y: -5, a: 0.1 }, earIn: '#eab0a4', nose2: '#eeb8a8', nostril: '#8d4a44', eyeX: 6, eyeY: -2, lashes: true, behind: horns('#d9cbb0', 3.6, 'M4 -9 Q8 -18 16 -20'), top: horns('#efe4cc', 4, 'M-1 -10 Q-1 -20 8 -25'), ...o.head },
});
const catLike = (o) => ({
  c: '#e8963c', leg: 27, legs: [-31, 25], r: [8.4, 5, 4.4], rump: 13.4, chest: 14.6, belly: 1, paw: true, runAt: 150,
  neck: [6, -5, 13, -0.7, 11.4, 10], headAt: [5, -3],
  ...o,
  head: { r: 12.6, len: 11, muzzle: 6.4, drop: 5, ear: { type: 'ball', s: 4.4, x: -6, y: -11 }, earIn: '#5a3a30', nose2: '#fff3e2', noseW: 1.5, nose: '#d8707a', iris: '#f3d35a', eye: 2, eyeX: 5, eyeY: -2.6, ...o.head },
});
const dogLike = (o) => ({
  c: '#cf9350', leg: 20, legs: [-19, 15], r: [6, 3.6, 3.2], rump: 9.4, chest: 11, paw: true, runAt: 110,
  neck: [3, -4, 12, -0.95, 8.4, 7.4], headAt: [2, -3],
  ...o,
  head: { r: 9.4, len: 13, muzzle: 4.8, drop: 4, ear: { type: 'flop', s: 12, x: -5, y: -5, a: 0.24 }, nose: '#2a1a1e', eyeX: 4.4, eyeY: -2.4, eye: 1.8, nose2: '#f6e8d2', ...o.head },
});
const horseLike = (o) => ({
  c: '#a65f34', leg: 58, legs: [-33, 27], r: [9.6, 4.6, 3.9], rump: 19.4, chest: 19, belly: 1, runAt: 165,
  neck: [4, -4, 38, -0.98, 15, 9.4], hoof: '#2a1f22', headAt: [2, 1],
  ...o,
  head: { r: 10, len: 24, muzzle: 6.2, drop: 13, ear: { type: 'up', s: 11, x: -4, y: -8, a: -0.1 }, nostril: '#3a2024', eyeX: 5, eyeY: -1, eye: 2, lashes: true, ...o.head },
});
const maneOf = (c, w = 9, up = false) => (g, { nx, ny, jx, jy, t, going }) => {
  const s = sin(t * 2) * 1.6 - (going ? 5 : 0);
  const [dx, dy] = [jx - nx, jy - ny];
  const d = hypot(dx, dy);
  const [px, py] = [dy / d, -dx / d]; // away from the throat
  const P = (u, k) => [nx + dx * u + px * k, ny + dy * u + py * k];
  const pts = up
    ? [P(-0.05, 12), P(0.3, 15 + w), P(0.7, 11 + w), P(1.16, 8 + w), P(1.24, 2), P(0.9, 5), P(0.4, 9)]
    : [P(0, 13), P(0.35, 15), P(0.8, 12), P(1.22, 11), P(1.28, 1), P(1.02, -3 + s * 0.4), P(0.72, -2 + s), P(0.42, 1 + s), P(0.12, 4 + s)];
  const p = blob(pts);
  joined(g, c, [p], INK, 1);
  clipped(g, p, () => { for (let i = 0; i < 6; i++) { const [a, b] = P(0.1 + i * 0.2, 16); const [e, f] = P(0.04 + i * 0.2, -4); line(g, light(c, 0.2), 1, [[a, b], [e, f]]); } });
};

const SPECIES = {
  cow: { w: 58, art: quad(cowLike({ marks: spots('#8a4f2c', [[-30, -74, 17, 0.8, 0.3], [6, -52, 12, 0.7], [34, -84, 11, 1]]), over: (g) => oval(g, '#eeb0a4', -17, -38, 8, 5), head: { marks: (g) => { g.fillStyle = '#8a4f2c'; g.fill(round(3, -9, 9, 8)); } }, last: (g, { jx, jy }) => { curve(g, '#c8363a', 3, `M${jx - 13} ${jy - 2} Q${jx - 8} ${jy + 13} ${jx + 2} ${jy + 14}`); oval(g, '#8d6414', jx - 5, jy + 17, 4.4, 5); oval(g, '#f0c65a', jx - 5, jy + 16.6, 3.4, 4); } })) },
  ox: { w: 62, art: quad(cowLike({ c: '#3f343a', tip: '#17121a', chest: 23, rump: 19, hoof: '#1c1519', hump: () => round(23, -85, 13, 11), under: '#5b4a4c', head: { r: 12.4, nose2: '#8c7c7c', nostril: '#1a1014', earIn: '#7a5a58', behind: horns('#c9b999', 4.4, 'M4 -9 Q15 -14 18 -25'), top: horns('#e6d9bd', 5, 'M-1 -10 Q9 -18 9 -31'), front: (g) => { g.strokeStyle = '#d9a93c'; g.lineWidth = 1.8; g.beginPath(); g.arc(26, 15, 3.6, -0.6, PI + 0.5); g.stroke(); } } })) },
  calf: { w: 34, art: quad(cowLike({ c: '#c4813f', leg: 28, legs: [-17, 14], r: [6.4, 3.6, 3.2], rump: 11.4, chest: 11.6, belly: 1, neck: [2, -3, 14, -0.8, 8.6, 7.4], under: '#edd0a4', tip: '#6e4422', tailAt: [-27, -46, 26], head: { r: 9, len: 13, muzzle: 5.4, drop: 6, ear: { type: 'leaf', s: 11, x: -5, y: -4, a: 0.1 }, eye: 2, eyeX: 4.4, behind: null, top: null, marks: (g) => { g.fillStyle = '#fbeed8'; g.fill(round(5, -8, 3, 4)); } } })) },
  buffalo: { w: 64, art: quad(cowLike({ c: '#4c4b56', tip: '#26242c', rump: 21, chest: 22, belly: 5, leg: 36, r: [10, 6, 5.2], neck: [4, -2, 24, -0.36, 15, 11.6], hoof: '#1c1a20', head: { nose2: '#6d6b77', nostril: '#17151b', earIn: '#7f6b70', behind: horns('#6b6460', 5, 'M2 -9 Q-14 -18 -24 -9'), top: horns('#8a817a', 6, 'M-1 -9 Q-16 -26 -31 -13') } })) },
  goat: { w: 34, art: quad({ c: '#6a4a40', leg: 27, legs: [-18, 13], r: [6, 3.2, 2.8], rump: 11, chest: 11, belly: 2, hoof: '#1d1514', neck: [2, -4, 17, -1.02, 8.4, 6.6], tail: stubTail(-28, -46, 5, '#4a3530', 0.8), marks: spots('#efe6da', [[-5, -42, 11, 0.9]]), head: { r: 8, len: 13, muzzle: 4.2, drop: 6, ear: { type: 'flop', s: 13, x: -5, y: -3, a: 0.5 }, earC: '#4a3530', nostril: '#2a1a18', nose2: '#efe6da', noseW: 1.2, eyeX: 3.6, eyeY: -2, eye: 1.7, iris: '#e8c65a', behind: horns('#a8977c', 3, 'M1 -6 Q-2 -17 -10 -19'), top: horns('#cdbd9f', 3.4, 'M-2 -7 Q-7 -18 -16 -18'), front: (g) => joined(g, '#efe6da', [blob([[9, 10], [14, 10], [13, 20], [10, 16]])], INK, 0.9) } }) },
  sheep: { w: 38, art: quad({ c: '#f3ede0', legC: '#4b3f42', leg: 22, legs: [-17, 14], r: [5.4, 3.2, 2.8], rump: 14, chest: 14, belly: 2, hoof: '#221a1c', neck: [3, -5, 13, -0.72, 10, 9], tail: stubTail(-31, -34, 6, '#f3ede0'), headC: '#4b3f42',
    over: (g) => { const p = [[-30, -34], [-26, -45], [-15, -50], [-3, -51], [9, -50], [19, -46], [25, -37], [22, -26], [11, -20], [-3, -19], [-17, -20], [-27, -25]].map(([x, y]) => round(x, y, 8.4)); joined(g, '#f7f2e6', [...p, round(-3, -35, 27, 16)]); g.lineCap = 'round'; [[-20, -38], [-8, -42], [5, -40], [16, -36], [-14, -28], [0, -29], [12, -28]].forEach(([x, y]) => curve(g, '#cfc4b0', 1.5, `M${x - 4} ${y} Q${x - 3} ${y - 5} ${x + 1} ${y - 4} Q${x + 4} ${y - 2} ${x + 1} ${y}`)); },
    head: { r: 8.4, len: 11, muzzle: 4.8, drop: 6, ear: { type: 'leaf', s: 10, x: -5, y: -2, a: -0.3 }, earC: '#4b3f42', nostril: '#1c1416', eyeX: 3.4, eye: 1.8, top: (g) => joined(g, '#f7f2e6', [round(-3, -8, 6, 5), round(3, -8.6, 4.6, 4.4)]) } }) },
  dog: { w: 32, art: quad(dogLike({ under: '#f3dfc0', socks: '#f6e8d2', tail: wagTail(-26, -34, 15, 4.6, '#cf9350'), last: (g, { jx, jy }) => curve(g, '#d8373f', 3.2, `M${jx - 9} ${jy - 1} Q${jx - 5} ${jy + 8} ${jx + 3} ${jy + 8}`), head: { earC: '#8d5a2c', front: (g, t) => path(g, '#e86a7a', `M8 8 L14 8 Q15 ${13 + sin(t * 9)} 11.4 ${14 + sin(t * 9)} Q8 13 8 8 Z`) } })) },
  puppy: { w: 20, art: quad(dogLike({ c: '#f4e6cd', leg: 10, legs: [-10, 8], r: [4.4, 3, 2.8], rump: 7.4, chest: 7.6, neck: [2, -3, 7, -0.95, 6.4, 6], headAt: [2, -4], marks: spots('#a8703a', [[-9, -20, 6]]), tail: wagTail(-15, -20, 9, 3.6, '#f4e6cd', 13), head: { r: 9.2, len: 8.6, muzzle: 4.4, drop: 4, ear: { type: 'flop', s: 11, x: -6, y: -4, a: 0.2 }, earC: '#a8703a', eye: 2.1, eyeX: 4, marks: (g) => { g.fillStyle = '#a8703a'; g.fill(round(3, -5, 6, 6.6)); } } })) },
  kitten: { w: 18, art: quad(dogLike({ c: '#f0a040', leg: 9.6, legs: [-9, 7], r: [4, 2.8, 2.6], rump: 6.8, chest: 6.8, neck: [2, -3, 6, -0.9, 6, 5.6], headAt: [2, -5], tail: longTail(-14, -17, 17, 4, '#f0a040', '#fff3e2'), marks: stripes('#c26f1c', -12, 7, 6, -26, -13, 1.6), head: { r: 9.6, len: 5, muzzle: 4, drop: 3.6, ear: { type: 'up', s: 9, x: -5, y: -6, a: -0.2 }, earIn: '#f6b8a8', nose: '#e0707c', nose2: '#fff3e2', noseW: 1.3, iris: '#9fd46a', eye: 2.1, eyeX: 3.6, eyeY: -1.6, front: (g) => line(g, 'rgba(255,255,255,0.9)', 0.8, [[4, 5], [-6, 3]], [[4, 6], [-6, 7]], [[9, 4], [17, 2]], [[9, 5], [17, 6]]) } })) },
  'black-cat': { w: 24, art: quad(dogLike({ c: '#2c2836', leg: 15, legs: [-14, 11], r: [4.8, 2.8, 2.6], rump: 7.8, chest: 7.8, neck: [2, -3, 9, -0.95, 6.6, 6], headAt: [2, -4], tail: (g, t) => cord(g, '#2c2836', 4.4, `M-19 -25 C-30 -30 ${-25 + sin(t * 2) * 3} -44 ${-33 + sin(t * 2) * 4} -52`), head: { r: 9, len: 5.6, muzzle: 3.8, drop: 3.4, ear: { type: 'up', s: 10, x: -5, y: -6, a: -0.2 }, earIn: '#6a4a5c', nose: '#8a5a68', nose2: null, iris: '#ffe14a', eye: 2.3, eyeX: 3.6, eyeY: -1.4, front: (g) => line(g, 'rgba(255,255,255,0.6)', 0.7, [[4, 5], [-6, 3]], [[4, 6], [-6, 7]], [[9, 4], [17, 2]], [[9, 5], [17, 6]]) } })) },
  horse: { w: 60, art: quad(horseLike({ mane: maneOf('#3a2220'), tail: hairTail(-50, -90, 56, '#3a2220'), socks: '#f6ecdc', head: { marks: (g) => { g.fillStyle = '#fbf3e4'; g.fill(limb(8, -7, 3, 25, 9, 2.6)); }, top: (g) => joined(g, '#3a2220', [blob([[-7, -8], [-1, -13], [6, -10], [2, -7], [-2, -2], [-5, -3]])], INK, 0.9) } })) },
  donkey: { w: 48, art: quad(horseLike({ c: '#9a9098', leg: 40, legs: [-26, 21], r: [8, 4, 3.5], rump: 15.6, chest: 15.4, belly: 3, under: '#e2dbd8', neck: [3, -4, 25, -0.92, 11.6, 8.4], mane: maneOf('#4e4448', 0, true), tail: tuftTail(-41, -62, 30, '#9a9098', '#3c3236', 2.4), head: { r: 9.6, len: 18, muzzle: 6, drop: 10, ear: { type: 'long', s: 27, x: -4, y: -7, a: -0.3 }, earIn: '#e6bdb2', nose2: '#efe8e2', marks: null }, over: (g) => { const s = new Path2D('M-14 -72 Q-2 -76 10 -72 L12 -52 Q-2 -48 -15 -52 Z'); joined(g, '#c5453c', [s]); g.strokeStyle = '#f2c14e'; g.lineWidth = 2; g.stroke(new Path2D('M-12 -55 Q-2 -51.4 10 -55 M-12 -69 Q-2 -72.4 9 -69')); } })) },
  camel: { w: 66, art: quad({ c: '#cf9f62', leg: 66, legs: [-32, 26], r: [9, 5, 4.6], rump: 18, chest: 18, belly: 2, hoof: '#8a6436', hump: () => blob([[-28, -92], [-16, -116], [-3, -126], [10, -115], [21, -92], [-3, -84]]), neck: [8, 0, 46, -0.92, 12, 7.6], headAt: [3, 1], tail: tuftTail(-48, -92, 38, '#cf9f62', '#7a5630'), runAt: 170, over: (g) => { const s = new Path2D('M-20 -106 Q-2 -96 15 -106 L20 -80 Q-2 -72 -25 -80 Z'); joined(g, '#b8323f', [s]); curve(g, '#f2c14e', 2.4, 'M-23 -84 Q-2 -76 18 -84 M-19 -101 Q-2 -92 15 -101'); for (let x = -22; x < 20; x += 6) line(g, '#f2c14e', 1.6, [[x, -78], [x, -72]]); }, head: { r: 9, len: 17, muzzle: 6.6, drop: 5, ear: { type: 'leaf', s: 8, x: -6, y: -5, a: 0.5 }, nostril: '#4a2c1c', lashes: true, eye: 1.9, eyeX: 4, eyeY: -2.4, top: (g) => joined(g, '#a87842', [round(-4, -8, 6, 3.6)], INK, 0.9) } }) },
  rabbit: { w: 20, art: quad({ c: '#f5f1ec', leg: 9, legs: [-8, 8], r: [6.6, 3, 2.6], rump: 9.4, chest: 7, paw: true, hop: true, runAt: 400, stride: 2.4, neck: [2, -3, 7, -0.9, 6.6, 6], headAt: [2, -3], tail: stubTail(-19, -15, 4.6, '#ffffff'), head: { r: 8, len: 6, muzzle: 4.4, drop: 3, ear: { type: 'long', s: 22, x: -3, y: -6, a: -0.24 }, earIn: '#f3b3b0', nose: '#e88a94', eye: 2, eyeX: 3, eyeY: -1.6 } }) },
  mouse: { w: 14, art: quad({ c: '#8f8a94', leg: 4, legs: [-7, 6], r: [3, 1.8, 1.6], rump: 6, chest: 4.8, paw: '#eab0a4', neck: [2, -1, 4, -0.4, 4.4, 4], headAt: [2, 0], tail: (g, t) => cord(g, '#dba09a', 1.6, `M-13 -7 C-22 -2 ${-25 + sin(t * 3) * 3} -14 -33 -8`), head: { r: 4.8, len: 6, muzzle: 2, drop: 2, ear: { type: 'ball', s: 4, x: -2.6, y: -5 }, earIn: '#eab0a4', nose: '#d8707a', eye: 1.1, eyeX: 2, eyeY: -1 } }) },
  elephant: { w: 78, art: quad({ c: '#8f94a3', leg: 58, legs: [-36, 26], r: [14, 11, 11], bend: 0.2, rump: 32, chest: 32, belly: 8, stride: 0.7, gap: 14, nails: '#ece6da', runAt: 200, neck: [10, -14, 20, -0.4, 24, 22], headAt: [6, -2], nod: 0.03, tail: tuftTail(-68, -98, 44, '#8f94a3', '#4a4c57', 3.4),
    head: { r: 23, len: 12, muzzle: 12, drop: 12, mouth: false, eye: 2.4, eyeX: 11, eyeY: -4, lashes: true,
      behind: (g, t) => { const s = sin(t * 1.4) * 5; cord(g, '#f6efdc', 5, 'M14 17 Q26 26 36 18'); const tr = [limb(18, 6, 11.4, 29, 26, 9.4), limb(29, 26, 9.4, 31 + s * 0.4, 52, 7.4), limb(31 + s * 0.4, 52, 7.4, 30 + s, 76, 5.6), limb(30 + s, 76, 5.6, 40 + s * 1.5, 88, 4.6)]; joined(g, '#8f94a3', tr); g.lineCap = 'butt'; for (let i = 0; i < 9; i++) curve(g, 'rgba(50,46,62,0.3)', 1.1, `M${25 + i * 0.7 + s * i * 0.05} ${26 + i * 6} q6 3 ${14 - i * 0.8} 0`); g.lineCap = 'round'; },
      top: (g, t) => { cord(g, '#fbf5e6', 5.6, 'M9 18 Q20 32 34 26'); at(g, -9, -8, sin(t * 1.6) * 0.1, () => { const e = blob([[2, -14], [-14, -20], [-27, -8], [-25, 14], [-12, 27], [-3, 14], [3, 2]]); joined(g, '#9ba0af', [e]); g.save(); g.translate(-3, 1); g.scale(0.76, 0.78); g.fillStyle = '#c79fa2'; g.globalAlpha = 0.6; g.fill(e); g.restore(); }); } } }) },
  tiger: { w: 54, art: quad(catLike({ marks: stripes('#2b1a1c', -40, 30, 11, -58, -30, 3), marksOver: stripes('#2b1a1c', -40, 30, 11, -58, -30, 2.6), under: '#fff0da', legMarks: legRings('#2b1a1c'), tail: longTail(-43, -40, 44, 6, '#e8963c', '#2b1a1c', '#2b1a1c'), head: { marks: (g) => { [[-3, -13], [2, -14], [7, -12]].forEach(([x, y]) => line(g, '#2b1a1c', 2.2, [[x, y], [x + 1, y + 6]])); line(g, '#2b1a1c', 2.2, [[-13, -1], [-5, 1]], [[-12, 5], [-4, 5]]); }, front: (g) => line(g, 'rgba(255,255,255,0.8)', 0.8, [[9, 8], [-1, 11]], [[10, 9], [1, 15]]) } })) },
  lion: { w: 54, art: quad(catLike({ c: '#dba455', leg: 29, under: '#f3dcae', tail: tuftTail(-43, -46, 34, '#dba455', '#6e3b1c', 4), mane: (g, { jx, jy, t }) => { const w = sin(t * 1.5); joined(g, '#8a4a22', Array.from({ length: 13 }, (_, i) => { const a = (i / 13) * TAU; return round(jx - 1 + cos(a) * 17 + (a > PI ? w : 0), jy + 2 + sin(a) * 19, 8.6); }).concat(round(jx, jy + 2, 18, 20))); joined(g, '#a85e2c', [round(jx + 3, jy, 15.4, 16.4)], '#6e3b1c', 0.8); }, head: { iris: '#e8b63c' } })) },
  leopard: { w: 52, art: quad(catLike({ c: '#e9b65c', under: '#fff2d8', rump: 12, chest: 13, tail: longTail(-42, -38, 42, 5.4, '#e9b65c', '#3a241c'), marks: (g) => scatter(30, -44, 34, -56, -26, 77).forEach(([x, y]) => { g.strokeStyle = '#3a241c'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 2.6, 0.4, 5.4); g.stroke(); oval(g, '#b9782c', x, y, 1.4); }), marksOver: (g) => scatter(9, -40, -22, -44, -24, 5).concat(scatter(8, 17, 32, -46, -24, 9)).forEach(([x, y]) => oval(g, '#3a241c', x, y, 1.9)), legMarks: (g, a, k, f) => [0.2, 0.55].forEach((u) => oval(g, '#3a241c', k[0] + (f[0] - k[0]) * u, k[1] + (f[1] - k[1]) * u, 1.3)), head: { r: 11.4, marks: (g) => [[-5, -8], [0, -10], [5, -9], [-8, -2], [-7, 4], [-2, -5]].forEach(([x, y]) => oval(g, '#3a241c', x, y, 1.3)) } })) },
  deer: { w: 44, art: quad({ c: '#c97f42', leg: 48, legs: [-22, 18], r: [7.6, 3.2, 2.7], rump: 13.6, chest: 13.4, under: '#f8ead2', hoof: '#2a1c1c', runAt: 130, neck: [3, -4, 28, -1.08, 9.6, 6.4], headAt: [2, 0], tail: stubTail(-36, -66, 6, '#fff3e0', 0.7), marks: spots('#fff0d6', scatter(17, -32, 22, -72, -56, 31).map(([x, y]) => [x, y, 2, 0.9])), marksOver: spots('#fff0d6', [[-24, -62, 2], [-18, -56, 2], [-27, -54, 1.8], [18, -60, 2]]), head: { r: 7.8, len: 14, muzzle: 4, drop: 6.4, ear: { type: 'leaf', s: 13, x: -5, y: -4, a: 0.36 }, earIn: '#f3cdb8', nose: '#2a1a1e', nose2: '#f8ead2', noseW: 1.2, eye: 2.1, eyeX: 3.4, eyeY: -1.4, lashes: true, behind: horns('#8b623c', 2.4, 'M1 -6 Q6 -20 2 -36 M4 -19 Q11 -23 13 -31'), top: horns('#a87c4e', 2.8, 'M-2 -7 Q-8 -21 -5 -40 M-6 -20 Q-15 -24 -17 -33 M-6 -30 Q0 -35 2 -42') } }) },
  fox: { w: 36, art: quad(dogLike({ c: '#b98a58', leg: 21, rump: 8.6, chest: 9.4, under: '#efe0c8', socks: '#3a2a2c', tail: bushTail(-25, -31, 29, 11, '#a87848', '#3a2a2c'), head: { r: 8.6, len: 14.6, muzzle: 3.6, ear: { type: 'up', s: 12, x: -4, y: -6, a: -0.16 }, earIn: '#4a3230', iris: '#f0b83c', eye: 1.5, nose2: '#fdf2e0' } })) },
  wolf: { w: 42, art: quad(dogLike({ c: '#6f7480', leg: 26, legs: [-23, 18], r: [7, 4, 3.6], rump: 11, chest: 13.4, under: '#c9ccd4', tail: bushTail(-32, -37, 28, 11, '#6f7480', '#3c3f4a'), neck: [4, -4, 14, -0.72, 11.6, 9.6], mane: (g, { nx, ny, jx, jy }) => joined(g, '#5a5e6a', [blob([[nx - 14, ny - 9], [nx - 3, ny - 17], [jx - 8, jy - 13], [jx - 2, jy - 6], [nx, ny - 5]])], INK, 1), head: { r: 10.4, len: 16, muzzle: 4.8, ear: { type: 'up', s: 12, x: -5, y: -7, a: -0.2 }, earIn: '#3c3f4a', iris: '#ffd84a', eye: 1.7, nose2: '#d9dbe1', front: (g) => poly(g, '#fff', [[11, 9.4], [13.4, 9], [12.6, 12.6]]) } })) },
  bear: { w: 52, art: quad({ c: '#3c3034', leg: 26, legs: [-27, 22], r: [11, 7.4, 6.6], rump: 20, chest: 19, belly: 3, paw: true, neck: [4, -3, 14, -0.52, 15, 13], headAt: [5, -1], tail: stubTail(-47, -44, 5, '#3c3034'), marks: null, last: (g, { jx, jy }) => curve(g, '#f3e6c8', 4.4, `M${jx - 14} ${jy + 11} Q${jx - 9} ${jy + 21} ${jx - 1} ${jy + 13}`), head: { r: 14, len: 16, muzzle: 6.8, drop: 6, ear: { type: 'ball', s: 5.6, x: -7, y: -12 }, earIn: '#6a5250', nose: '#120c0e', nose2: '#a88a70', noseW: 1.4, eye: 1.9, eyeX: 6, eyeY: -3 } }) },
  giraffe: { w: 58, art: quad({ c: '#efc067', leg: 78, legs: [-24, 22], r: [9.4, 4.8, 4], rump: 17, chest: 19, hoof: '#6a4a30', runAt: 200, stride: 0.8, neck: [4, -6, 84, -1.22, 14, 7], headAt: [3, 0], nod: 0.03, tail: tuftTail(-39, -100, 44, '#efc067', '#5a3420'), marks: (g, { nx, ny, jx, jy }) => { g.fillStyle = '#b06a2c'; scatter(20, -40, 40, -120, -80, 12).forEach(([x, y], i) => g.fill(blob([[x - 5, y - 4], [x + 3, y - 6 + (i % 3)], [x + 6, y + 2], [x, y + 6], [x - 6, y + 3]]))); for (let i = 0; i < 9; i++) { const u = i / 9; const [x, y] = [nx + (jx - nx) * u + (i % 2 ? 4 : -3.6), ny + (jy - ny) * u]; const s = 1.05 - u * 0.5; g.fill(blob([[x - 5 * s, y - 4 * s], [x + 3 * s, y - 6 * s], [x + 5 * s, y + 3 * s], [x - 3 * s, y + 5 * s]])); } }, mane: (g, { nx, ny, jx, jy }) => { const [dx, dy] = [jx - nx, jy - ny]; const d = hypot(dx, dy); g.lineCap = 'butt'; line(g, '#7a4424', 4, [[nx + (dy / d) * 13, ny - (dx / d) * 13], [jx + (dy / d) * 8, jy - (dx / d) * 8]]); g.lineCap = 'round'; }, head: { r: 8.4, len: 20, muzzle: 5.2, drop: 7, ear: { type: 'leaf', s: 13, x: -6, y: -3, a: 0.3 }, earIn: '#f6d9b8', nostril: '#5a3420', nose2: '#fbe6b8', noseW: 1.3, eye: 2.1, eyeX: 4, lashes: true, behind: (g) => { cord(g, '#c98f44', 3, 'M2 -7 L4 -17'); oval(g, '#4a2c20', 4, -18, 3); }, top: (g) => { cord(g, '#efc067', 3.4, 'M-3 -7 L-3 -18'); oval(g, '#4a2c20', -3, -19, 3.4); } } }) },
  zebra: { w: 54, art: quad(horseLike({ c: '#f8f5ee', leg: 46, legs: [-29, 23], r: [8.6, 4.4, 3.7], rump: 17, chest: 16.6, neck: [3, -4, 29, -0.94, 13, 8.6], marks: (g, { nx, ny, jx, jy }) => { stripes('#2a2430', -46, 34, 13, -84, -44, 2.8)(g); const [dx, dy] = [jx - nx, jy - ny]; const d = hypot(dx, dy); g.lineCap = 'butt'; for (let i = 1; i < 6; i++) { const [x, y] = [nx + (dx * i) / 5.4, ny + (dy * i) / 5.4]; line(g, '#2a2430', 3.4, [[x + (dy / d) * 15, y - (dx / d) * 15], [x - (dy / d) * 9, y + (dx / d) * 5]]); } g.lineCap = 'round'; }, marksOver: stripes('#2a2430', -46, 34, 13, -84, -44, 2.6), legMarks: legRings('#2a2430', 4), mane: maneOf('#2a2430', 1, true), tail: tuftTail(-46, -72, 36, '#f8f5ee', '#2a2430'), head: { r: 9.4, len: 20, drop: 11, nose2: '#3a323c', noseW: 1.1, earIn: '#d9ccc8', marks: (g) => [[2, -10], [8, -7], [13, -3]].forEach(([x, y]) => line(g, '#2a2430', 1.8, [[x, y], [x - 4, y + 14]])) } })) },
  rhino: { w: 72, art: quad({ c: '#8b8a92', leg: 32, legs: [-36, 28], r: [12, 9, 8.4], bend: 0.24, rump: 25, chest: 26, belly: 5, stride: 0.8, nails: '#c9c4be', neck: [8, -4, 22, 0.02, 20, 16], headAt: [6, 0], tail: tuftTail(-61, -58, 26, '#8b8a92', '#4c4a52'), marks: (g) => { curve(g, 'rgba(50,44,58,0.45)', 2, 'M-26 -86 Q-18 -60 -27 -30'); curve(g, 'rgba(50,44,58,0.45)', 2, 'M16 -86 Q8 -60 17 -30'); }, head: { r: 15, len: 23, muzzle: 9, drop: 9, ear: { type: 'up', s: 10, x: -7, y: -12, a: -0.4 }, earIn: '#b89a98', nostril: '#3a343c', eye: 2, eyeX: 8, eyeY: -2, top: (g) => { joined(g, '#d9d0be', [new Path2D('M21 1 Q30 -8 33 -26 Q40 -8 33 6 Z'), new Path2D('M12 -7 Q16 -11 16 -18 Q21 -10 20 -3 Z')]); } } }) },
  squirrel: { w: 16, art: quad({ c: '#a8623a', leg: 6, legs: [-6, 6], r: [4.8, 2.2, 2], rump: 6.4, chest: 5.2, paw: true, hop: true, runAt: 400, stride: 2.4, under: '#f6e2c6', neck: [1, -2, 5, -0.9, 5, 4.6], headAt: [2, -1], tail: (g, t) => { const s = sin(t * 2.4) * 1.6; const p = blob([[-9, -9], [-20, -10], [-25 + s, -24], [-21 + s, -38], [-11 + s, -37], [-13 + s, -29], [-14, -20], [-8, -14]]); joined(g, '#8d4c2a', [p]); curve(g, '#d99a66', 2.2, `M-14 -13 Q-22 -20 ${-17 + s} -33`); }, head: { r: 6.2, len: 5.6, muzzle: 2.8, drop: 2.2, ear: { type: 'up', s: 6, x: -2.4, y: -4.6, a: -0.2 }, nose: '#3a2020', nose2: '#f6e2c6', eye: 1.6, eyeX: 2.4, eyeY: -1 } }) },
  mongoose: { w: 26, art: quad({ c: '#9a7a5a', leg: 8, legs: [-13, 10], r: [4.4, 2.6, 2.2], rump: 6.4, chest: 5.6, paw: true, neck: [2, -1, 9, -0.6, 5.2, 4.6], headAt: [2, 0], tail: (g, t) => cord(g, '#8a6a4c', 5, `M-19 -14 Q-32 -14 ${-42} ${-8 + sin(t * 2) * 2}`), head: { r: 5.6, len: 9, muzzle: 2.4, drop: 2, ear: { type: 'ball', s: 2.6, x: -3.4, y: -4 }, nose: '#2a1a1a', eye: 1.3, eyeX: 2.4, eyeY: -1.2, iris: '#e08a3c' } }) },
};

// The cat sits when it has nowhere to go
const walkingCat = quad(dogLike({ c: '#8b8f9a', leg: 15, legs: [-14, 11], r: [4.8, 2.8, 2.6], rump: 7.8, chest: 7.8, under: '#eef0f4', socks: '#eef0f4', neck: [2, -3, 9, -0.95, 6.6, 6], headAt: [2, -4], marks: stripes('#5c6170', -20, 12, 7, -33, -20, 1.8), tail: (g, t) => cord(g, '#6b7080', 4.4, `M-19 -25 C-30 -30 ${-25 + sin(t * 2) * 3} -44 ${-33 + sin(t * 2) * 4} -52`), head: { r: 9, len: 5.6, muzzle: 3.8, drop: 3.4, ear: { type: 'up', s: 10, x: -5, y: -6, a: -0.2 }, earIn: '#eab0a4', nose: '#e88a94', nose2: '#eef0f4', noseW: 1.3, iris: '#d6ec7a', eye: 2.1, eyeX: 3.6, eyeY: -1.4 } }));

/* ---------------------------------- Birds --------------------------------- */

/** Two legs, a body, a wing. In the air the wings beat and the legs fold away. */
function fowl(S) {
  const k = S.k ?? 1;
  return (g, t = 0, m = {}) => {
    const speed = m.speed || 0;
    const flying = m.air;
    const going = speed > 3 && !flying;
    const u = (m.dist || 0) / (S.leg * 2.6 * k);
    g.save();
    g.scale(k, k);
    if (flying) {
      const beat = sin(t * (S.beat ?? 11));
      g.translate(0, -14 - beat * 2.4);
      g.rotate(-0.04);
      const wing = (far) => {
        const h = beat * (far ? 0.9 : 1);
        const L = S.span ?? 30;
        const c = far ? dark(S.wing, 0.24) : S.wing;
        const p = blob([[S.bx * 0.45, -2], [S.bx * 0.1, -4 - h * L * 0.5], [-S.bx * 0.6, -3 - h * L], [-S.bx * 1.1, -1 - h * L * 0.92], [-S.bx * 0.85, 2 - h * L * 0.4], [-S.bx * 0.4, 3]]);
        joined(g, c, [p], INK, 1);
        if (!far) clipped(g, p, () => { g.fillStyle = S.tipC || dark(S.wing, 0.3); g.fill(round(-S.bx * 0.95, -2 - h * L, S.bx * 0.5, L * 0.36)); });
      };
      wing(true);
      S.tail?.(g, t, true);
      const nk = S.neck;
      const [hx, hy] = [S.bx * 0.72 + nk[0] * 0.8 + nk[2] * 0.7, -2 - nk[2] * 0.16];
      if (S.leg > 12) line(g, S.legC, 1.5, [[-S.bx * 0.7, 2], [-S.bx * 0.9 - S.leg, 4]], [[-S.bx * 0.7, 3], [-S.bx * 0.84 - S.leg, 6]]);
      joined(g, S.c, [round(0, 0, S.bx, S.by * 0.86), limb(S.bx * 0.5, -1, S.by * 0.55, hx, hy, S.hr * 0.8), round(hx, hy, S.hr)]);
      if (S.breast) clipped(g, round(0, 0, S.bx, S.by * 0.86), () => { g.fillStyle = S.breast; g.fill(round(S.bx * 0.2, S.by * 0.7, S.bx, S.by * 0.6)); });
      g.save();
      g.translate(hx, hy);
      face(g, t);
      g.restore();
      wing(false);
      g.restore();
      return;
    }
    const feet = [0, 0.5].map((o) => (going ? step(u + o, S.leg * 1.5, S.leg * 0.4, 0.55) : [0, 0, 0]));
    const bob = going ? -abs(sin(u * TAU)) * 1.4 : 0;
    const legAt = (x, f, c) => {
      const [fx, fy] = [x + f[0] + 1, f[1]];
      const kx = (x + fx) / 2 - 2.6 - f[2] * 2;
      line(g, INK, S.legW + 1.6, [[x, -S.leg - 4], [kx, (fy - S.leg) / 2], [fx, fy - 1]]);
      line(g, c, S.legW, [[x, -S.leg - 4], [kx, (fy - S.leg) / 2], [fx, fy - 1]]);
      if (S.web) poly(g, c, [[fx - 1.6, fy - 2.6], [fx + 6, fy], [fx - 2.4, fy]]);
      else line(g, c, S.legW, [[fx - 3, fy], [fx, fy - 1], [fx + 5, fy]], [[fx, fy - 1], [fx + 4, fy - 1.8]]);
    };
    legAt(S.bx * 0.06 + 3, feet[1], dark(S.legC, 0.24));
    g.translate(0, -S.leg - S.by * 0.78 + bob);
    S.tail?.(g, t, false);
    const idle = !going && S.peck !== false;
    const v = (t * 0.26 + (S.seed ?? 0)) % 1;
    const peck = idle && v > 0.74 ? abs(sin((v - 0.74) * 24)) : 0;
    const nk = S.neck; // [from x, from y, length, angle]
    const ang = nk[3] + peck * (S.peckBy ?? 1.5) + (going ? sin(u * TAU * 2) * 0.05 : sin(t * 1.1) * 0.03);
    const [sx, sy] = [S.bx * 0.56 + nk[0], -S.by * 0.3 + nk[1]];
    const [hx, hy] = [sx + cos(ang) * nk[2], sy + sin(ang) * nk[2]];
    const body = round(0, 0, S.bx, S.by, S.tilt ?? -0.12);
    const neck = S.bendy
      ? (() => { const q = [sx + nk[2] * 0.34, (sy + hy) / 2 + 3]; return [limb(sx - 3, sy, S.by * 0.5, q[0], q[1], S.hr * 0.72), limb(q[0], q[1], S.hr * 0.72, hx, hy, S.hr * 0.72)]; })()
      : [limb(sx - S.bx * 0.24, sy + S.by * 0.12, S.by * 0.66, hx, hy, S.hr * 0.86)];
    joined(g, lg(g, 0, -S.by, 0, S.by, light(S.c, 0.12), S.c, dark(S.c, 0.12)), [body, ...neck, round(hx, hy, S.hr)]);
    if (S.neckC) { g.fillStyle = S.neckC; neck.forEach((n) => g.fill(n)); g.fill(round(hx, hy, S.hr)); }
    if (S.breast) clipped(g, body, () => { g.fillStyle = S.breast; g.fill(round(S.bx * 0.4, S.by * 0.55, S.bx * 0.84, S.by * 0.7)); });
    // Folded wing
    const w = S.wingAt || [-S.bx * 0.18, -S.by * 0.06, S.bx * 0.66, S.by * 0.56];
    const wing = blob([[w[0] + w[2], w[1] - w[3] * 0.1], [w[0] + w[2] * 0.2, w[1] - w[3]], [w[0] - w[2] * 0.7, w[1] - w[3] * 0.5], [w[0] - w[2] * 1.3, w[1] + w[3] * 0.24], [w[0] - w[2] * 0.4, w[1] + w[3] * 0.84], [w[0] + w[2] * 0.6, w[1] + w[3] * 0.66]]);
    joined(g, S.wing, [wing], INK, 0.9);
    clipped(g, wing, () => {
      g.fillStyle = S.tipC || dark(S.wing, 0.3);
      g.fill(round(w[0] - w[2] * 1.1, w[1] + w[3] * 0.4, w[2] * 0.6, w[3] * 0.6));
      [0.1, 0.5].forEach((q) => curve(g, dark(S.wing, 0.34), 1, `M${w[0] + w[2] * 0.6} ${w[1] + w[3] * (q - 0.1)} Q${w[0] - w[2] * 0.4} ${w[1] + w[3] * (q + 0.36)} ${w[0] - w[2] * 1.2} ${w[1] + w[3] * (q)}`));
    });
    S.extra?.(g, t);
    at(g, hx, hy, peck * 0.7, () => face(g, t));
    g.restore();
    g.save();
    g.scale(k, k);
    g.translate(0, bob * 0);
    legAt(-S.bx * 0.06, feet[0], S.legC);
    g.restore();
  };
  function face(g, t) {
    S.crest?.(g, t);
    const b = S.beak;
    const [x0, L, h] = [S.hr * 0.72, b.len, b.h];
    const d = b.hook ? `M${x0} ${-h * 0.8} Q${x0 + L} ${-h * 0.9} ${x0 + L * 0.94} ${h * 0.9} Q${x0 + L * 0.6} ${h * 0.4} ${x0} ${h * 0.7} Z` : b.flat ? `M${x0 - 1} ${-h * 0.6} Q${x0 + L * 0.4} ${-h * 0.5} ${x0 + L} ${h * 0.1} Q${x0 + L} ${h * 0.7} ${x0 + L * 0.4} ${h * 0.6} L${x0 - 1} ${h * 0.6} Z` : `M${x0} ${-h * 0.6} L${x0 + L} ${h * 0.1} L${x0} ${h * 0.6} Z`;
    joined(g, b.c, [new Path2D(d)], INK, 0.8);
    S.face?.(g, t);
    eye(g, S.hr * 0.2, -S.hr * 0.18, S.eye ?? max(1.1, S.hr * 0.2), t, S.seed ?? 0.4, S.iris);
  }
}
const fanTail = (x, y, len, w, c, a = -0.5) => (g, t, fly) => at(g, x, y, fly ? 0.1 : a * -1, () => joined(g, c, [blob([[4, -w * 0.4], [-len * 0.7, -w * 0.62], [-len, -w * 0.1], [-len * 0.8, w * 0.5], [4, w * 0.42]])]));
const comb = (s, back = 0) => (g) => joined(g, '#e1343d', [new Path2D(`M${-4 * s - back} ${-4 * s} Q${-5 * s - back} ${-10 * s} ${-1.6 * s} ${-8 * s} Q${-0.6 * s} ${-12.4 * s} ${2 * s} ${-8.6 * s} Q${5 * s} ${-11 * s} ${4.6 * s} ${-4 * s} Z`)], INK, 0.8);
const cockTail = (cols) => (g, t) => cols.forEach((c, i) => {
  const s = sin(t * 1.6 + i) * 1.4;
  const [ex, ey] = [[-40, -4], [-41, -16], [-35, -27], [-26, -33]][i];
  joined(g, c, [new Path2D(`M-8 -6 Q${ex * 0.6} ${ey - 17} ${ex + s} ${ey + s} Q${ex * 0.72 + 3} ${ey - 3} -11 4 Z`)], INK, 1);
});

const BIRDS = {
  hen: { w: 18, art: fowl({ c: '#c96c36', bx: 16, by: 11.6, hr: 6, leg: 9, legW: 1.9, legC: '#e8a03c', neck: [0, -2, 13, -1.05], wing: '#8f3f20', tail: fanTail(-13, -6, 15, 14, '#7a2f1c', -0.6), beak: { len: 6, h: 3.4, c: '#f0b13c' }, crest: comb(0.7), face: (g) => oval(g, '#e1343d', 4, 6, 1.9, 3), seed: 0.2 }) },
  rooster: { w: 24, art: fowl({ c: '#d9822e', neckC: '#f0b23c', bx: 17, by: 12.6, hr: 6.4, leg: 13, legW: 2.2, legC: '#e8b03c', neck: [1, -3, 19, -1.12], wing: '#a3331f', tipC: '#1f5a4c', tail: cockTail(['#17463e', '#1f6a58', '#174a5a', '#2a8a70']), beak: { len: 7, h: 4, c: '#f0c13c' }, crest: comb(1.1), face: (g) => { oval(g, '#e1343d', 4, 7.4, 2.6, 4.4); oval(g, '#d9303a', 1, 1, 3, 2.6); }, seed: 0.5 }) },
  chicks: { w: 24, art: (g, t, m = {}) => [[-17, 0.94, 0], [2, 1.06, 0.4], [19, 0.9, 0.75]].forEach(([x, s, o]) => at(g, x, 0, 0, () => { g.scale(s, s); fowl({ c: '#ffd95c', bx: 7.6, by: 6.8, hr: 5.4, leg: 4.4, legW: 1.4, legC: '#f0942c', neck: [-1, -2, 6.4, -1], wing: '#f3b93c', tipC: '#e8a52c', beak: { len: 4, h: 3, c: '#f0942c' }, eye: 1.4, seed: o })(g, t + o * 3, m); })) },
  duck: { w: 24, art: fowl({ c: '#fbf8f0', bx: 18, by: 10.6, hr: 6.6, leg: 6.4, legW: 2.4, legC: '#f2942c', web: true, neck: [0, -2, 15, -1.12], wing: '#efe6d6', tipC: '#cfc4b2', tail: fanTail(-15, -4, 11, 9, '#f0e8da', -0.5), beak: { len: 9.4, h: 4, c: '#f5a02c', flat: true }, peckBy: 1.1, seed: 0.6 }) },
  goose: { w: 30, art: fowl({ c: '#f4f1ea', bx: 23, by: 14, hr: 7, leg: 11, legW: 2.8, legC: '#ee8a2c', web: true, bendy: true, neck: [3, -4, 32, -1.36], wing: '#e2dace', tipC: '#a89c8e', tail: fanTail(-20, -5, 14, 11, '#e8e0d2', -0.4), beak: { len: 11, h: 5, c: '#f08a2c', flat: true }, face: (g) => oval(g, '#f08a2c', 5, -6, 3.4, 3), peckBy: 0.7, seed: 0.3 }) },
  pigeon: { w: 16, air: true, art: fowl({ c: '#8f9bb0', neckC: '#5f8f8c', bx: 13, by: 8.6, hr: 5.4, leg: 6, legW: 1.8, legC: '#d9525c', neck: [0, -2, 9.6, -1.05], wing: '#b3bccb', tipC: '#4a5264', tail: fanTail(-11, -1, 14, 7, '#5c667a', -0.24), beak: { len: 4.6, h: 2.6, c: '#5a4a50' }, iris: '#f08a3c', eye: 1.3, span: 27, seed: 0.1 }) },
  parrot: { w: 14, air: true, art: fowl({ c: '#3fae4a', bx: 11, by: 8.4, hr: 6.4, leg: 5, legW: 1.8, legC: '#8a7a70', tilt: -0.5, neck: [-2, -3, 8.4, -1.1], wing: '#2a8a3e', tipC: '#1f5f8a', breast: '#7fd06a', tail: fanTail(-8, 4, 25, 6, '#2f8fbf', -(-0.36)), beak: { len: 5.4, h: 6, c: '#e0383c', hook: true }, face: (g) => curve(g, '#e0506a', 1.8, 'M-5 3 Q0 7 4.4 4.6'), iris: '#f6e27a', eye: 1.4, peck: false, span: 25, beat: 13 }) },
  crow: { w: 18, air: true, art: fowl({ c: '#3a3a48', neckC: '#6d6d7c', bx: 15, by: 8.8, hr: 6.4, leg: 7.4, legW: 2, legC: '#1e1c24', neck: [0, -2, 9, -0.9], wing: '#242430', tipC: '#14141c', tail: fanTail(-13, 0, 17, 8, '#1e1e28', -0.16), beak: { len: 11, h: 4.6, c: '#1a1820' }, eye: 1.4, span: 34, beat: 9, seed: 0.7 }) },
  sparrow: { w: 10, air: true, art: fowl({ c: '#c9a074', bx: 8.4, by: 6.4, hr: 4.8, leg: 4, legW: 1.3, legC: '#c08468', neck: [-1, -2, 6, -1], wing: '#7a4a2c', tipC: '#4a2c1e', breast: '#efe0c8', tail: fanTail(-7, 0, 10, 4.6, '#5f3a24', -0.1), beak: { len: 3.8, h: 3, c: '#4a3a38' }, face: (g) => path(g, '#7a3a20', 'M-4.6 -1 Q-3 -5.6 2.6 -4.4 L1 -2.6 Z'), eye: 1.2, span: 17, beat: 17, seed: 0.35 }) },
  kingfisher: { w: 13, air: true, art: fowl({ c: '#2489c9', bx: 9.4, by: 7.6, hr: 6.6, leg: 3.6, legW: 1.7, legC: '#e0503c', tilt: -0.5, neck: [-2, -3, 6.6, -1], wing: '#1a6aa8', tipC: '#124a7a', breast: '#f08a3c', tail: fanTail(-7, 4, 9, 5, '#1a5f96', 0.4), beak: { len: 16, h: 4, c: '#2a2430' }, face: (g) => { oval(g, '#fff', -4, 2.6, 2.4, 1.8); oval(g, '#f08a3c', 1, 2.4, 2.8, 2); }, peck: false, eye: 1.4, span: 22, beat: 15 }) },
  heron: { w: 22, air: true, art: fowl({ c: '#fbfbf6', bx: 17, by: 9, hr: 4.8, leg: 27, legW: 2, legC: '#4a4448', bendy: true, tilt: -0.28, neck: [1, -4, 34, -1.3], wing: '#eef0ee', tipC: '#cfd6d8', tail: fanTail(-14, 2, 12, 7, '#e6eaea', 0.1), beak: { len: 17, h: 3.4, c: '#f0b83c' }, crest: (g) => curve(g, '#e6eaea', 1.8, 'M-3 -3 Q-12 -2 -15 5'), peckBy: 1.3, eye: 1.2, span: 38, beat: 6, seed: 0.15 }) },
  eagle: { w: 22, air: true, art: fowl({ c: '#7a4a2a', neckC: '#d9b98a', bx: 17, by: 11, hr: 7.6, leg: 7, legW: 3, legC: '#f0b03c', tilt: -0.55, neck: [-2, -4, 11, -1.1], wing: '#5c3520', tipC: '#331c14', tail: fanTail(-13, 7, 18, 9, '#4a2a1a', 0.5), beak: { len: 8, h: 6.4, c: '#f2b83c', hook: true }, face: (g) => curve(g, '#4a2a1a', 1.8, 'M-1 -4.6 L5 -2.6'), iris: '#ffd84a', eye: 1.6, peck: false, span: 50, beat: 5 }) },
};

/* ------------------------------ One of a kind ------------------------------ */

const paint = {
  owl: { w: 14, air: true, art: (g, t, m = {}) => {
    if (m.air) return fowl({ c: '#9a7048', bx: 14, by: 10, hr: 9, leg: 5, legW: 2, legC: '#d9a03c', neck: [-2, 0, 6, -0.4], wing: '#7a5434', tipC: '#4a301e', breast: '#ecd6b0', tail: fanTail(-11, 1, 12, 9, '#6a4628'), beak: { len: 4, h: 4, c: '#e8a83c', hook: true }, iris: '#ffd84a', eye: 2.2, span: 34, beat: 6 })(g, t, m);
    line(g, '#e8a83c', 2.4, [[-6, -1], [-3, -3], [0, -1]], [[3, -1], [6, -3], [9, -1]]);
    const b = blob([[-14, -14], [-14, -34], [-9, -44], [1, -46], [11, -44], [16, -34], [16, -14], [9, -3], [-7, -3]]);
    joined(g, lg(g, -15, 0, 17, 0, '#7a5434', '#a87a4e', '#8a6040'), [new Path2D('M-12 -40 L-15 -53 L-3 -46 Z'), new Path2D('M14 -40 L17 -53 L5 -46 Z'), b]);
    clipped(g, b, () => {
      g.fillStyle = '#ecd6b0'; g.fill(round(1, -12, 11, 16));
      g.strokeStyle = '#9a7048'; g.lineWidth = 1.4;
      for (let j = 0; j < 4; j++) for (let i = -2; i < 3; i++) { g.beginPath(); g.arc(1 + i * 5 + (j % 2) * 2.4, -22 + j * 5.4, 2, 0, PI); g.stroke(); }
      g.fillStyle = '#6a4628'; g.fill(round(-15, -16, 6, 15, 0.12)); g.fill(round(17, -16, 6, 15, -0.12));
    });
    const look = sin(t * 0.6) > 0.5 ? 1.6 : 0;
    [-5.6, 7.6].forEach((x) => { joined(g, '#f3e4c4', [round(x, -34, 7.6)], '#7a5434', 0.8); if ((t * 0.27) % 1 > 0.96) curve(g, INK, 1.8, `M${x - 5} -34 Q${x} -31 ${x + 5} -34`); else { oval(g, '#ffc93c', x, -34, 5.2); oval(g, '#1d1218', x + look, -34, 3); oval(g, '#fff', x + look + 1, -35.4, 1); } });
    joined(g, '#e8a83c', [new Path2D('M-1.6 -31 L3.6 -31 L1 -25 Z')], INK, 0.8);
  } },
  peacock: { w: 40, art: (g, t, m = {}) => {
    const going = (m.speed || 0) > 3;
    const fan = going ? 0.24 : 1;
    if (going) {
      joined(g, '#1f8a62', [blob([[-8, -30], [-40, -24], [-74, -10], [-78, -3], [-50, -6], [-14, -18]])]);
      for (let i = 0; i < 6; i++) { oval(g, '#d9a53c', -30 - i * 8, -16 + i * 1.8, 3.4, 2.6); oval(g, '#1c4f9c', -30 - i * 8, -16 + i * 1.8, 1.8); }
    } else {
      const sway = sin(t * 1.4) * 0.02;
      for (let ring2 = 0; ring2 < 3; ring2++) {
        const R = [76, 60, 43][ring2];
        const n = [15, 13, 10][ring2];
        for (let i = 0; i < n; i++) {
          const a = PI * (1.06 + 0.88 * (i / (n - 1))) + sway * (ring2 + 1);
          const [x, y] = [-4 + cos(a) * R, -26 + sin(a) * R];
          line(g, '#2a7a52', 2.4, [[-4, -26], [x, y]]);
          at(g, x, y, a + PI / 2, () => { joined(g, ring2 % 2 ? '#2a9a68' : '#1f8a62', [round(0, 0, 8.6, 11)], '#12503a', 0.9); oval(g, '#d9a53c', 0, 0, 5, 6.4); oval(g, '#2a7ac9', 0, 0.8, 3.6, 4.4); oval(g, '#16245c', 0, 1.6, 2.2, 2.6); });
        }
      }
    }
    void fan;
    fowl({ c: '#1c5fc0', bx: 15, by: 10.6, hr: 5.4, leg: 15, legW: 2, legC: '#8a7a68', bendy: true, neck: [1, -3, 27, -1.3], wing: '#8a6a44', tipC: '#5a4028', beak: { len: 6, h: 3, c: '#4a4450' }, crest: (h) => [-0.5, -0.2, 0.1].forEach((a) => { const [x, y] = [sin(a) * 12, -cos(a) * 12 - 2]; line(h, '#1c5fc0', 1.2, [[0, -4], [x, y]]); oval(h, '#2ab0a0', x, y, 1.8); }), face: (h) => { line(h, '#fff', 1.6, [[-2, -3], [4, -2.6]]); line(h, '#fff', 1.4, [[-1, 1.6], [4, 1.4]]); }, peck: false })(g, t, { ...m, air: false });
  } },
  bat: { w: 24, air: true, art: (g, t, m = {}) => {
    const beat = sin(t * 12);
    g.translate(0, -26 - beat * 3);
    [-1, 1].forEach((s) => { const h = beat * 11; joined(g, '#3a2c44', [new Path2D(`M0 -4 Q${s * 12} ${-16 - h} ${s * 20} ${-12 - h} Q${s * 32} ${-14 - h} ${s * 40} ${2 - h * 1.2} Q${s * 32} ${-2 - h * 0.6} ${s * 28} ${5 - h * 0.5} Q${s * 21} ${-1 - h * 0.3} ${s * 15} ${7 - h * 0.2} Q${s * 9} ${1} 0 7 Z`)]); line(g, '#5a4668', 1.2, [[s * 3, -3], [s * 20, -11 - h], [s * 28, 4 - h * 0.5]], [[s * 20, -11 - h], [s * 15, 6 - h * 0.2]]); });
    joined(g, '#56405e', [round(0, 1, 6.6, 9), new Path2D('M-6 -8 L-8 -19 L-1 -12 Z'), new Path2D('M6 -8 L8 -19 L1 -12 Z'), round(0, -8, 7, 6.4)]);
    [-2.8, 2.8].forEach((x) => { oval(g, '#ffd84a', x, -8.6, 2.1); oval(g, '#1d1218', x, -8.6, 1); });
    poly(g, '#fff', [[-2.4, -4.6], [-0.8, -4.6], [-1.6, -2]]); poly(g, '#fff', [[2.4, -4.6], [0.8, -4.6], [1.6, -2]]);
  } },
  butterfly: { w: 14, air: true, art: (g, t) => {
    const f = 0.35 + abs(sin(t * 9)) * 0.65;
    g.translate(sin(t * 2.1) * 2, -18 + sin(t * 3.1) * 3);
    g.rotate(0.35);
    [[-1, 0.72], [1, 1]].forEach(([s, k]) => { g.save(); g.scale(s * f * k, 1); joined(g, '#f08a2c', [blob([[0, -2], [6, -17], [19, -20], [21, -9], [10, 0]]), blob([[0, 0], [11, 1], [16, 9], [9, 16], [2, 9]])], '#3a1c18', 1.6); oval(g, '#ffd45c', 14, -13, 3.4); oval(g, '#ffd45c', 9, 8, 2.6); oval(g, '#fff', 18, -8, 1.4); g.restore(); });
    joined(g, '#3a1c18', [limb(0, -7, 2, 0, 10, 1.4)], '#3a1c18', 0.4);
    curve(g, '#3a1c18', 1, 'M0 -8 Q-1 -15 -5 -17 M0 -8 Q2 -15 6 -17');
  } },
  monkey: { w: 26, art: (g, t, m = {}) => {
    const face = (h) => { joined(h, '#8a5a38', [round(-9, 0, 5), round(10, 0, 5), round(0, -1, 11, 10.4)]); oval(h, '#eebd94', -9, 0, 2.8); oval(h, '#eebd94', 10, 0, 2.8); h.fillStyle = '#f3c9a0'; h.fill(round(-3, -3, 4.6, 4.8)); h.fill(round(4.6, -3, 4.6, 4.8)); h.fill(round(1, 4, 7.4, 5)); eye(h, -2.4, -2.4, 1.7, t, 0.1); eye(h, 4.6, -2.4, 1.7, t, 0.1); line(h, '#7a4a30', 1.2, [[0, 2], [0.4, 2]], [[2.4, 2], [2.8, 2]]); curve(h, '#7a3a30', 1.3, 'M-2.6 5 Q1 8.4 5 5'); };
    if ((m.speed || 0) > 3) {
      quad({ c: '#8a5a38', leg: 20, legs: [-14, 13], r: [5.4, 3.6, 3.2], rump: 8.4, chest: 9, paw: '#eebd94', neck: [2, -3, 8, -0.9, 7, 6], tail: (h, tt) => cord(h, '#8a5a38', 4, `M-20 -28 C-34 -26 -36 -48 ${-27 + sin(tt * 3) * 3} -56 Q-22 -60 -20 -54`), head: { r: 0.1, len: 0.1, muzzle: 0.1, eye: 0.01, mouth: false, top: (h) => { h.translate(3, -4); face(h); } } })(g, t, m);
      return;
    }
    cord(g, '#8a5a38', 4, `M-12 -6 C-32 -4 -32 -28 ${-24 + sin(t * 1.8) * 3} -36 Q-19 -41 -17 -34`);
    joined(g, '#8a5a38', [limb(-7, -8, 7.6, 6, -4, 4.4), limb(8, -8, 7, 15, -3, 4), blob([[-13, -8], [-11, -26], [-3, -34], [7, -33], [13, -22], [13, -7], [0, -3]])]);
    g.fillStyle = '#eec59c'; g.fill(round(2, -17, 7.4, 11));
    joined(g, '#eebd94', [round(9, -2.6, 5, 2.8), round(19, -2.6, 4.6, 2.6)], INK, 0.9);
    const eat = sin(t * 2.4) * 2;
    joined(g, '#7a4c2e', [limb(-8, -27, 4.4, -13, -14, 3.4), limb(-13, -14, 3.4, -4, -9, 3)]);
    at(g, 1, -43, sin(t * 1.2) * 0.07, () => face(g));
    joined(g, '#8a5a38', [limb(8, -28, 4.6, 17, -20 + eat * 0.4, 3.6), limb(17, -20 + eat * 0.4, 3.6, 12, -31 + eat, 3.2)]);
    joined(g, '#ffd84a', [new Path2D(`M8 ${-33 + eat} Q16 ${-34 + eat} 20 ${-43 + eat} L23 ${-42 + eat} Q22 ${-30 + eat} 10 ${-28 + eat} Z`)], INK, 0.9);
    joined(g, '#eebd94', [round(12, -31 + eat, 3.4)], INK, 0.8);
  } },
  crocodile: { w: 86, art: (g, t, m = {}) => {
    const u = (m.dist || 0) / 34;
    const going = (m.speed || 0) > 3;
    const w = sin((going ? u * TAU : t * 1.4)) * (going ? 4 : 1.4);
    const legAt = (x, o, c) => { const f = going ? step(u + o, 20, 5, 0.6) : [0, 0, 0]; joined(g, c, [limb(x, -14, 6.6, x + 3 + f[0] * 0.5, -7 + f[1] * 0.5, 4.6), limb(x + 3 + f[0] * 0.5, -7 + f[1] * 0.5, 4.6, x + f[0], -3 + f[1], 3.4)]); joined(g, c, [blob([[x + f[0] - 3, f[1] - 0.6], [x + f[0], f[1] - 5], [x + f[0] + 10, f[1] - 2.6], [x + f[0] + 11, f[1] - 0.4]])], INK, 0.9); };
    legAt(-25, 0.5, '#3f5a35'); legAt(33, 0, '#3f5a35');
    const open = max(0, sin(t * 0.8)) * 0.3 + 0.04;
    const body = blob([[-94, -8 + w], [-66, -15 - w * 0.4], [-36, -25], [0, -29], [34, -27], [52, -23], [53, -11], [32, -7], [-20, -6], [-50, -6 - w * 0.3], [-72, -5 + w * 0.4]]);
    // Upper and lower jaw
    at(g, 48, -13, open * 0.6, () => { joined(g, '#c9cf96', [blob([[-2, -3], [44, -1], [48, 3], [40, 5.4], [0, 6]])]); for (let i = 0; i < 7; i++) poly(g, '#fff', [[10 + i * 5, -0.6], [13 + i * 5, -0.6], [11.5 + i * 5, -4.4]]); });
    joined(g, lg(g, 0, -32, 0, -4, '#7fa05c', '#5a7d46', '#466338'), [body]);
    clipped(g, body, () => { g.fillStyle = '#d3d8a0'; g.fill(round(-6, -3, 74, 7)); for (let i = 0; i < 15; i++) oval(g, 'rgba(38,58,32,0.4)', -78 + i * 9, -15 - sin((i / 14) * PI) * 7 + (i % 2) * 4, 3, 1.8); });
    at(g, 48, -16, -open, () => {
      for (let i = 0; i < 8; i++) poly(g, '#fff', [[8 + i * 4.8, 2.4], [11 + i * 4.8, 2.4], [9.5 + i * 4.8, 7]]);
      joined(g, '#5f8449', [blob([[-10, -7], [-2, -14], [8, -13], [16, -8], [38, -7], [47, -7.6], [49, -1], [42, 3], [0, 4]])]);
      oval(g, '#2a3a22', 44, -5, 1.8, 1.2);
      eye(g, 3, -10, 2.2, t, 0.5, '#f3d84a');
    });
    for (let i = 0; i < 17; i++) { const x = -86 + i * 7.6; const y = -11 - sin(min(1, (i + 1) / 11) * PI * 0.5) * 17 - (i < 6 ? w * 0.4 * (1 - i / 6) : 0); joined(g, '#46633a', [new Path2D(`M${x - 3.4} ${y + 2} L${x} ${y - 5} L${x + 4} ${y + 2} Z`)], INK, 0.8); }
    legAt(-31, 0, '#5a7d46'); legAt(27, 0.5, '#5a7d46');
  } },
  lizard: { w: 52, art: (g, t, m = {}) => {
    const u = (m.dist || 0) / 26;
    const going = (m.speed || 0) > 3;
    const w = sin(going ? u * TAU : t * 1.4) * (going ? 4 : 1.2);
    const legAt = (x, o, c) => { const f = going ? step(u + o, 15, 4, 0.6) : [0, 0, 0]; joined(g, c, [limb(x, -11, 4, x + 6 + f[0] * 0.5, -9 + f[1] * 0.4, 3), limb(x + 6 + f[0] * 0.5, -9 + f[1] * 0.4, 3, x + 4 + f[0], -1.6 + f[1], 2)]); line(g, INK, 1.2, [[x + 4 + f[0], -1 + f[1]], [x + 10 + f[0], f[1]]], [[x + 4 + f[0], -1 + f[1]], [x + 9 + f[0], -2 + f[1]]]); };
    legAt(-10, 0.5, '#6a5a30'); legAt(17, 0, '#6a5a30');
    const b = blob([[-64, -2 + w], [-42, -6 - w * 0.5], [-20, -15], [4, -18], [22, -17], [34, -20], [46, -17], [52, -13], [44, -9], [30, -9], [14, -5], [-14, -4], [-40, -2.4 - w * 0.4]]);
    if (sin(t * 3) > 0.2) curve(g, '#d8405c', 1.4, 'M51 -13 L61 -12 L65 -15 M61 -12 L65 -10');
    joined(g, lg(g, 0, -20, 0, -3, '#b39a52', '#8a7438'), [b]);
    clipped(g, b, () => scatter(34, -50, 44, -18, -6, 3).forEach(([x, y]) => oval(g, 'rgba(60,44,16,0.5)', x, y, 1.6, 1.1)));
    eye(g, 42, -15.4, 1.5, t, 0.2);
    legAt(-15, 0, '#8a7438'); legAt(13, 0.5, '#8a7438');
  } },
  snake: { w: 34, art: (g, t, m = {}) => {
    const s = (m.speed || 0) > 3 ? (m.dist || 0) * 0.12 : t * 1.4;
    const body = (h) => { h.beginPath(); for (let i = 0; i <= 40; i++) { const x = -58 + i * 1.75; h.lineTo(x, -5 + sin(i * 0.38 - s) * 3.4 * (1 - i / 60)); } h.quadraticCurveTo(26, -6, 23, -24); h.quadraticCurveTo(21, -34, 24, -42); };
    const put = (c, w) => { g.strokeStyle = c; g.lineWidth = w; body(g); g.stroke(); };
    put(INK, 11.6); put('#8a6a34', 9); g.save(); g.lineCap = 'butt'; g.setLineDash([3.4, 7]); put('#4a3418', 9); g.restore();
    at(g, 25, -44, sin(t * 1.7) * 0.07, () => {
      const hood = blob([[-3, 12], [-13, -2], [-9, -15], [2, -19], [12, -14], [14, -1], [5, 12]]);
      joined(g, '#9a783c', [hood]);
      clipped(g, hood, () => { g.fillStyle = '#ecd9a4'; g.fill(round(4, 0, 6, 15)); for (let i = 0; i < 6; i++) line(g, '#b08a48', 1.2, [[-1, -8 + i * 4], [9, -8 + i * 4]]); });
      joined(g, '#8a6a34', [blob([[-5, -14], [-2, -21], [8, -22], [19, -17], [19, -13], [8, -11]])]);
      if (sin(t * 5) > -0.2) curve(g, '#d8304c', 1.4, 'M19 -14.6 L28 -13 L32 -16 M28 -13 L32 -10');
      eye(g, 8, -17.4, 1.8, t, 0.4, '#ff8a3c');
    });
  } },
  frog: { w: 18, art: (g, t, m = {}) => {
    const going = (m.speed || 0) > 3;
    const u = ((m.dist || 0) / 54) % 1;
    const up = going ? sin(PI * u) : 0;
    g.translate(0, -up * 26);
    g.rotate(going ? -0.4 + u * 0.7 : 0);
    const puff = going ? 0 : max(0, sin(t * 4)) * 2.4;
    const hind = (c, d) => joined(g, c, up > 0.25 ? [limb(-9, -8, 5.6, -20 + d, -2, 3), limb(-20 + d, -2, 3, -31 + d, 4, 2)] : [limb(-9, -9, 6.6, -2 + d, -6, 3.4), limb(-2 + d, -4, 3, -13 + d, -2, 2.4), round(-6 + d, -1.6, 7, 1.8)]);
    hind('#357a34', 4);
    joined(g, '#357a34', [limb(9, -9, 3, 13, -2, 2), round(15, -1.4, 4, 1.4)]);
    joined(g, lg(g, 0, -26, 0, -2, '#7fcf4a', '#4a9c3c'), [blob([[-15, -6], [-12, -15], [0, -22], [12, -21], [18, -15], [16, -8], [6, -3], [-8, -2]]), round(6, -22, 4.6), round(13, -21, 4)]);
    joined(g, '#f0f3c4', [blob([[2, -7], [8, -12 - puff * 0.2], [17, -11], [15 + puff, -5], [6, -2 + puff * 0.4]])], '#8aa04a', 0.6);
    [[-8, -13], [-2, -17], [-10, -8]].forEach(([x, y]) => oval(g, '#2f6e2c', x, y, 2, 1.5));
    curve(g, '#2a5226', 1.3, 'M18 -13 Q12 -10.6 5 -13');
    eye(g, 7, -23, 2.1, t, 0.3, '#ffd84a'); eye(g, 13.6, -22, 1.7, t, 0.3, '#ffd84a');
    hind('#4a9c3c', 0);
    joined(g, '#4a9c3c', [limb(5, -8, 3.2, 7, -2, 2.2), round(9, -1.4, 4.4, 1.5)]);
  } },
  turtle: { w: 26, art: (g, t, m = {}) => {
    const u = (m.dist || 0) / 16;
    const going = (m.speed || 0) > 3;
    const legAt = (x, o, c) => { const f = going ? step(u + o, 8, 2.4, 0.6) : [0, 0, 0]; joined(g, c, [limb(x, -9, 5, x + f[0], -3 + f[1], 4)]); };
    legAt(-12, 0.5, '#5a7a3c'); legAt(15, 0, '#5a7a3c');
    const out = going ? 2 : sin(t * 0.9) * 2;
    joined(g, '#7fa04e', [limb(14, -12, 5.4, 27 + out, -19, 6.4), new Path2D('M-22 -9 L-31 -5 L-22 -5 Z')]);
    curve(g, '#3a5226', 1.2, `M${32 + out} -16.6 Q${29 + out} -14.6 ${26 + out} -15.6`);
    eye(g, 29 + out, -21, 1.6, t, 0.7);
    const shell = new Path2D('M-25 -8 Q-24 -33 0 -34 Q24 -33 25 -8 Q0 -3 -25 -8 Z');
    joined(g, lg(g, 0, -34, 0, -6, '#a8743c', '#6e4522'), [shell]);
    clipped(g, shell, () => { g.strokeStyle = '#4a2c16'; g.lineWidth = 1.6; g.stroke(new Path2D('M-9 -32 L-13 -20 L-6 -9 L8 -9 L14 -20 L9 -32 M-13 -20 L-26 -16 M14 -20 L26 -16 M-6 -9 L-8 -3 M8 -9 L10 -3')); g.fillStyle = 'rgba(255,230,170,0.22)'; g.fill(round(1, -25, 9, 5)); });
    joined(g, '#d9b56c', [new Path2D('M-26 -9 Q0 -3 26 -9 L25 -5 Q0 0 -25 -5 Z')], INK, 0.9);
    legAt(-16, 0, '#7fa04e'); legAt(11, 0.5, '#7fa04e');
  } },
  crab: { w: 24, art: (g, t, m = {}) => {
    const u = (m.speed || 0) > 3 ? (m.dist || 0) * 0.35 : t * 1.2;
    [-1, 1].forEach((s) => [0, 1, 2].forEach((i) => { const l = sin(u + i * 2 + s) * 1.8; cord(g, '#d9542c', 2.4, `M${s * 9} ${-9 + i * 2} L${s * (19 + i * 2)} ${-12 + i * 3 + l} L${s * (23 + i)} ${-1 + min(0, l)}`); }));
    [-1, 1].forEach((s) => { const o = abs(sin(t * 2 + s)) * 0.3; cord(g, '#e8683a', 3.4, `M${s * 12} -14 L${s * 22} -20`); at(g, s * 23, -23, s * 0.3, () => { g.scale(s, 1); joined(g, '#f07a44', [new Path2D(`M-5 5 Q-9 -8 2 -13 L1 -4 Q${4 + o * 6} ${-6 - o * 4} ${8 + o * 5} -11 Q11 0 4 6 Z`)]); }); });
    line(g, INK, 2, [[-5, -17], [-6, -24]], [[5, -17], [6, -24]]);
    joined(g, lg(g, 0, -20, 0, -3, '#ff9a5c', '#d9542c'), [round(0, -11, 16, 9)]);
    oval(g, 'rgba(255,255,255,0.3)', -4, -16, 7, 2); eye(g, -6, -25, 2.4, t, 0.2); eye(g, 6, -25, 2.4, t, 0.2);
    curve(g, '#8a2c14', 1.4, 'M-5 -7 Q0 -4 5 -7');
  } },
  dolphin: { w: 40, art: (g, t, m = {}) => {
    const u = (m.speed || 0) > 3 ? (m.dist || 0) / 190 : t * 0.24;
    const p = u % 1;
    const y = sin(PI * p) * 44 - 6;
    at(g, 0, -y, -0.5 + p * 1.05, () => {
      const b = blob([[-42, -2], [-24, -11], [0, -17], [22, -14], [32, -7], [47, -5], [48, -1], [32, 1], [14, 6], [-14, 5], [-32, 2]]);
      joined(g, lg(g, 0, -18, 0, 7, '#6f8aa8', '#8aa4bf', '#dfe8ee'), [new Path2D('M-5 -15 Q-10 -25 -18 -27 Q-15 -18 -16 -12 Z'), blob([[-38, -1], [-50, -13], [-59, -14], [-52, -3], [-58, 9], [-49, 8]]), b]);
      curve(g, '#3f5670', 1.2, 'M47 -2 Q37 1 29 -3');
      joined(g, '#5f7a98', [new Path2D('M10 3 Q6 15 -4 18 Q-1 8 -1 4 Z')], INK, 0.9);
      eye(g, 25, -6.4, 1.8, t, 0.6);
    });
    // Water around it
    g.fillStyle = 'rgba(214,240,250,0.85)';
    [-1, 1].forEach((s) => { for (let i = 0; i < 4; i++) g.fill(round(s * (14 + i * 9), -4 - abs(sin(t * 6 + i)) * 7, 2.4 - i * 0.3)); });
    g.fill(round(0, 0, 48, 4.4));
    g.fillStyle = 'rgba(90,160,196,0.55)';
    g.fill(round(0, 1.4, 36, 2.6));
  } },
  goldfish: { w: 28, art: (g, t) => {
    const bowl = new Path2D('M-17 -52 Q-34 -40 -30 -20 Q-26 -2 -14 0 L14 0 Q26 -2 30 -20 Q34 -40 17 -52 Z');
    g.fillStyle = 'rgba(206,236,248,0.5)'; g.fill(bowl);
    clipped(g, bowl, () => {
      rect(g, 'rgba(92,176,218,0.55)', -40, -42, 80, 44); rect(g, 'rgba(255,255,255,0.6)', -40, -43, 80, 1.6);
      for (let i = 0; i < 15; i++) oval(g, ['#e8b06c', '#d9777c', '#8fb8d9'][i % 3], -24 + i * 3.4, -2 - (i % 2) * 2, 3, 2.4);
      curve(g, '#3f9c5a', 2.4, `M-18 -4 Q${-22 + sin(t) * 3} -16 -17 -30 M-14 -4 Q${-9 + sin(t + 1) * 3} -12 -13 -22`);
      [[0, -26, 1, '#ff8a2c', 0], [3, -14, 0.72, '#ffc44a', 2.4]].forEach(([x, y, s, c, o]) => { const v = t * 0.9 + o; const d = cos(v) > 0 ? 1 : -1; g.save(); g.translate(x + sin(v) * 13, y + sin(v * 2.3) * 3); g.scale(s * d, s); joined(g, c, [blob([[-7, 0], [-18, -8 + sin(t * 9) * 2], [-15, 0], [-18, 8 - sin(t * 9) * 2]]), blob([[-9, 0], [0, -7], [9, -3], [11, 0], [8, 4], [0, 6]])], '#8a3a14', 0.9); eye(g, 6, -1.4, 1.5, t, 0.5); g.restore(); });
      for (let i = 0; i < 4; i++) { const v = (t * 0.4 + i * 0.27) % 1; oval(g, 'rgba(255,255,255,0.7)', 16 - i * 3, -4 - v * 36, 1.2 + i * 0.3); }
    });
    curve(g, 'rgba(60,90,120,0.7)', 1.6, 'M-17 -52 Q-34 -40 -30 -20 Q-26 -2 -14 0 L14 0 Q26 -2 30 -20 Q34 -40 17 -52');
    curve(g, 'rgba(255,255,255,0.8)', 2.6, 'M-22 -36 Q-27 -26 -22 -14');
    g.strokeStyle = 'rgba(60,90,120,0.8)'; g.lineWidth = 1.8; g.beginPath(); g.ellipse(0, -52, 17, 3.4, 0, 0, TAU); g.stroke();
  } },
};

/** sitting: how the old cat looks when it is not going anywhere. */
export function makeAnimals(sitting = {}) {
  const all = { ...SPECIES, ...BIRDS, ...paint, cat: { w: 20, art: (g, t, m = {}) => ((m.speed || 0) > 3 ? walkingCat(g, t, m) : sitting.cat(g, t)) } };
  return Object.fromEntries(Object.entries(all).map(([id, a]) => [id, { h: 0, w: a.w, stage: !a.air, animal: true, air: Boolean(a.air), draw: a.art }]));
}

/** What each animal says: [sound, seconds between two calls] */
export const CRIES = {
  cow: ['moo', 11], ox: ['moo', 13], calf: ['moo', 12], buffalo: ['moo', 14], goat: ['bleat', 8], sheep: ['bleat', 9], camel: ['moo', 17],
  dog: ['bark', 8], puppy: ['yap', 7], wolf: ['howl', 13], fox: ['howl', 15], cat: ['meow', 9], kitten: ['mew', 8], 'black-cat': ['meow', 11],
  horse: ['neigh', 12], donkey: ['bray', 13], zebra: ['neigh', 15], elephant: ['trumpet', 13], tiger: ['roar', 11], lion: ['roar', 11], leopard: ['roar', 13], bear: ['roar', 13],
  monkey: ['chatter', 9], hen: ['cluck', 7], rooster: ['rooster', 14], chicks: ['peep', 5], duck: ['quack', 7], goose: ['quack', 9], pigeon: ['coo', 8], parrot: ['squawk', 9],
  crow: ['caw', 7], owl: ['owl', 11], peacock: ['squawk', 13], sparrow: ['peep', 6], kingfisher: ['peep', 9], eagle: ['squawk', 12], heron: ['squawk', 16], snake: ['hiss', 9], frog: ['croak', 6], mouse: ['peep', 11], bat: ['peep', 9], squirrel: ['peep', 11], mongoose: ['peep', 12],
};
