import { T, Builder, V, rng, lerp, clamp, ss, LIT, SHINY, GLOW, sky, points, sprite, COL, canvasTex, Waves, pulseTube, glow } from './lib.js';

export const BX = 104 * 7, CORE = 364, ROAD_Z = 15; // city B tower, core site, main road
const WALLS = ['#e8d6bb', '#d99a74', '#c48a72', '#efe3cf', '#b9c4bd', '#e0b565', '#8fa9ad', '#d8c3b0', '#b9806c', '#a8b48f'];
const LITW = ['#ffd98a', '#ffc766', '#fff0c4', '#ffb552', '#bfe4ff'];

function building(b, g, r, x, z, w, d, floors, wall) {
  const fh = 3.1, h = floors * fh + 0.8; b.box(x, 0, z, w, h, d, wall, 0, 0.62);
  const trim = new T.Color(wall).multiplyScalar(0.78).getStyle(), pale = new T.Color(wall).lerp(new T.Color('#fff'), 0.35).getStyle();
  b.box(x, h, z, w + 0.35, 0.28, d + 0.35, pale); // cornice + parapet
  for (const s of [-1, 1]) { b.box(x + (s * w) / 2, h + 0.28, z, 0.2, 0.75, d + 0.2, trim); b.box(x, h + 0.28, z + (s * d) / 2, w, 0.75, 0.2, trim); }
  b.box(x, h + 0.28, z, w - 0.2, 0.04, d - 0.2, '#8d8478');
  const nx = Math.max(2, Math.floor(w / 2.3)), nz = Math.max(2, Math.floor(d / 2.3));
  const win = (px, py, pz, ry, big) => { const lit = r() < 0.46, W = big ? 1.5 : 1.15; const c = lit ? LITW[(r() * LITW.length) | 0] : r() < 0.5 ? '#2c4250' : '#3b5563';
    const nX = Math.sin(ry), nZ = Math.cos(ry); (lit ? g : b).add('plane', px + nX * 0.05, py, pz + nZ * 0.05, W, 1.5, 1, c, 0, ry); b.add('box', px + nX * 0.08, py - 0.82, pz + nZ * 0.08, W + 0.3, 0.12, 0.22, pale, 0, ry); };
  const balc = r() < 0.6 ? (r() * nx) | 0 : -1;
  for (let f = 0; f < floors; f++) {
    const y = f * fh + 1.9;
    for (let i = 0; i < nx; i++) { const px = x - w / 2 + ((i + 0.5) * w) / nx;
      if (f > 0) { win(px, y, z + d / 2, 0, i === balc); if (i === balc || i === balc + 1) { b.box(px, y - 1.35, z + d / 2 + 0.5, w / nx, 0.14, 1.1, pale); b.box(px, y - 1.2, z + d / 2 + 1.02, w / nx, 0.75, 0.06, trim); } else if (r() < 0.12) b.box(px + 0.2, y - 1.5, z + d / 2 + 0.28, 0.75, 0.5, 0.45, '#d9dcd8'); }
      win(px, y, z - d / 2, Math.PI); }
    for (let i = 0; i < nz; i++) { const pz = z - d / 2 + ((i + 0.5) * d) / nz; win(x + w / 2, y, pz, Math.PI / 2); win(x - w / 2, y, pz, -Math.PI / 2); }
  }
  // ground floor shop
  g.add('plane', x, 1.35, z + d / 2 + 0.06, w * 0.72, 2.1, 1, r() < 0.7 ? '#ffd58a' : '#bfe4ff'); b.add('box', x, 2.75, z + d / 2 + 0.7, w * 0.8, 0.12, 1.5, ['#c9503c', '#2f7f79', '#e0a234', '#3d5f86'][(r() * 4) | 0], 0.28);
  for (let i = 0; i < 3; i++) b.box(x + (i - 1) * w * 0.24, 0.02, z + d / 2 + 0.1, 0.1, 2.4, 0.1, trim);
  // roof: stair head, water tanks, dish
  const rx = (r() - 0.5) * w * 0.4, rz = (r() - 0.5) * d * 0.3; b.box(x + rx, h + 0.3, z + rz, 2.4, 2.3, 2.8, pale); b.box(x + rx, h + 2.6, z + rz, 2.8, 0.15, 3.2, trim);
  const tx = x - Math.sign(rx || 1) * w * 0.28, tc = r() < 0.5 ? '#26333b' : '#3a78a8'; for (let i = 0; i < (r() < 0.5 ? 2 : 1); i++) { b.box(tx, h + 0.3, z + i * 1.9 - 0.8, 1.5, 0.5, 1.5, '#8d8478'); b.add('cyl', tx, h + 1.55, z + i * 1.9 - 0.8, 0.7, 1.5, 0.7, tc); b.add('cone', tx, h + 2.45, z + i * 1.9 - 0.8, 0.7, 0.3, 0.7, tc); }
}
function tree(b, r, x, z, s = 1, palm = false) {
  if (palm) { const h = 5.5 * s + r() * 2, lx = (r() - 0.5) * 2; b.rod(V(x, 0, z), V(x + lx * 0.4, h * 0.55, z), 0.17 * s, '#8a6a4c'); b.rod(V(x + lx * 0.4, h * 0.55, z), V(x + lx, h, z), 0.13 * s, '#94744f');
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 + r(); const c = Math.cos(a), k = Math.sin(a); const g = i % 2 ? '#4f8a55' : '#3f7a50'; for (let j = 0; j < 3; j++) b.add('box', x + lx + c * (0.5 + j * 0.85) * s, h + 0.25 - j * j * 0.28, z + k * (0.5 + j * 0.85) * s, 0.95 * s, 0.05, (0.5 - j * 0.1) * s, g, 0, -a, -0.1 - j * 0.35); } return; }
  const h = (1.5 + r()) * s; b.add('cyl6', x, h / 2, z, 0.16 * s, h, 0.16 * s, '#6e5140'); const g = ['#3f7a4e', '#5b8f4d', '#33694f', '#74994c'][(r() * 4) | 0];
  for (let i = 0; i < 4; i++) { const k = (1.5 - i * 0.18) * s * (0.8 + r() * 0.3); b.add('ico', x + (r() - 0.5) * 1.3 * s, h + 0.7 * s + i * 0.55 * s, z + (r() - 0.5) * 1.3 * s, k, k * 0.85, k, g, r(), r() * 6, 0, 0.7); }
}
function lamp(b, g, pts, x, z, dir = 1) { b.rod(V(x, 0, z), V(x, 5.2, z), 0.07, '#39464d'); b.rod(V(x, 5.2, z), V(x, 5.5, z + dir * 1.3), 0.05, '#39464d'); g.box(x, 5.38, z + dir * 1.3, 0.3, 0.1, 0.6, '#ffe6ad'); pts.push([x, 5.3, z + dir * 1.3, '#ff9f3f']); }

export const TOWER_H = 26;
// Lattice mast with three antenna sectors, radio units, dishes and an equipment yard.
export function towerGeo() {
  const b = new Builder(), H = TOWER_H, st = '#c4ccd0', rd = '#c8452f'; const half = (y) => lerp(2.1, 0.62, Math.pow(y / H, 0.8));
  const C = [[1, 1], [-1, 1], [-1, -1], [1, -1]], N = 11, p = (i, y) => { const s = half(y); const c = C[(i + 4) % 4]; return V(c[0] * s, y, c[1] * s); };
  for (let k = 0; k < N; k++) { const y0 = (k * H) / N, y1 = ((k + 1) * H) / N, c = k % 2 ? st : rd; for (let i = 0; i < 4; i++) { b.rod(p(i, y0), p(i, y1), 0.11, c); b.rod(p(i, y1), p(i + 1, y1), 0.06, c); b.rod(p(i, y0), p(i + 1, y1), 0.045, c); b.rod(p(i + 1, y0), p(i, y1), 0.045, c); } }
  for (let i = 0; i < 4; i++) b.box(C[i][0] * 2.1, 0, C[i][1] * 2.1, 0.9, 0.5, 0.9, '#9a958c');
  for (let y = 0.6; y < H; y += 0.55) b.box(0, y, half(y) + 0.12, 0.5, 0.04, 0.04, '#e8edf0'); // ladder
  for (const s of [-1, 1]) b.rod(V(s * 0.26, 0.4, half(0.4) + 0.12), V(s * 0.26, H, half(H) + 0.12), 0.03, '#e8edf0');
  for (let i = 0; i < 5; i++) b.rod(V(-0.4 + i * 0.13, 0.3, -half(0.3) + 0.1), V(-0.3 + i * 0.1, H - 1, -half(H) + 0.02), 0.04, '#20282d'); // cables
  // head frame
  const hy = H - 3.2; for (const y of [hy, hy + 2.9]) for (let k = 0; k < 24; k++) { const a = (k / 24) * 6.2832, a2 = ((k + 1) / 24) * 6.2832; b.rod(V(Math.cos(a) * 2.3, y, Math.sin(a) * 2.3), V(Math.cos(a2) * 2.3, y, Math.sin(a2) * 2.3), 0.06, st); }
  for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.2832; b.rod(V(0, hy, 0), V(Math.cos(a) * 2.3, hy, Math.sin(a) * 2.3), 0.05, st); b.rod(V(0, hy + 2.9, 0), V(Math.cos(a) * 2.3, hy + 2.9, Math.sin(a) * 2.3), 0.05, st); }
  b.add('cyl', 0, hy - 0.05, 0, 1.5, 0.08, 1.5, '#8c979c');
  for (let s = 0; s < 3; s++) { const a = Math.PI + (s * 2 * Math.PI) / 3, rot = (r2, t2, y) => V(Math.cos(a) * r2 - Math.sin(a) * t2, y, Math.sin(a) * r2 + Math.cos(a) * t2), ry = Math.PI / 2 - a;
    for (const j of [-1, 0, 1]) { const tt = j * 1.15, A = rot(2.42, tt, hy - 0.6), B2 = rot(2.42, tt, hy + 3.6); b.rod(A, B2, 0.06, '#8c979c');
      if (j === 0) { const c = rot(2.72, tt, hy + 1.6); b.rbox(c.x, c.y, c.z, 0.95, 1.75, 0.3, 0.06, '#f4f6f4', 0, ry, 0); const f = rot(2.88, tt, hy + 1.6); for (let u = 0; u < 4; u++) for (let w = 0; w < 6; w++) { const q = rot(2.875, tt + (u - 1.5) * 0.2, hy + 1.6 + (w - 2.5) * 0.25); b.add('box', q.x, q.y, q.z, 0.11, 0.15, 0.03, '#cdd8d8', 0, ry); } }
      else { const c = rot(2.72, tt, hy + 1.5); b.rbox(c.x, c.y, c.z, 0.5, 3.5, 0.24, 0.07, '#f4f6f4', 0, ry, 0); }
      const u = rot(2.05, tt, hy + 0.75); b.rbox(u.x, u.y, u.z, 0.46, 0.85, 0.34, 0.03, '#aab4b6', 0, ry, 0); for (let k = -3; k <= 3; k++) { const w = rot(1.85, tt + k * 0.06, hy + 0.75); b.add('box', w.x, w.y, w.z, 0.02, 0.75, 0.08, '#7e898c', 0, ry); }
      b.rod(rot(2.05, tt, hy + 0.3), rot(2.6, tt, hy + 0.0), 0.03, '#20282d'); b.rod(rot(2.05, tt, hy + 0.3), rot(0.5, 0, hy - 0.4), 0.03, '#20282d'); } }
  for (const [y, a] of [[15.5, 0.6], [18, 2.5]]) { const s = half(y) + 0.5; b.add('dish', Math.cos(a) * s, y, Math.sin(a) * s, 0.95, 0.95, 0.95, '#eef0ec', 0, Math.PI / 2 - a, 0); b.add('cyl', Math.cos(a) * (s + 0.55), y, Math.sin(a) * (s + 0.55), 0.95, 0.35, 0.95, '#eef0ec', Math.PI / 2, Math.PI / 2 - a); b.rod(V(Math.cos(a) * half(y), y, Math.sin(a) * half(y)), V(Math.cos(a) * s, y, Math.sin(a) * s), 0.08, '#8c979c'); }
  b.rod(V(0, H, 0), V(0, H + 2.6, 0), 0.05, st);
  // yard
  b.box(0, 0, 0, 12, 0.12, 10, '#a9a497'); for (let i = 0; i <= 12; i++) for (const s of [-1, 1]) b.box(-6 + i, 0.1, s * 5, 0.06, 1.5, 0.06, '#7d888c'); for (let i = 0; i <= 10; i++) for (const s of [-1, 1]) b.box(s * 6, 0.1, -5 + i, 0.06, 1.5, 0.06, '#7d888c');
  for (const s of [-1, 1]) for (const y of [0.6, 1.1, 1.55]) { b.box(0, y, s * 5, 12, 0.04, 0.04, '#7d888c'); b.box(s * 6, y, 0, 0.04, 0.04, 10, '#7d888c'); }
  for (const [x, w] of [[3.6, 1.4], [5.0, 1.0]]) { b.box(x, 0.12, 2.6, w + 0.2, 0.25, 1.3, '#8b867b'); b.rbox(x, 1.47, 2.6, w, 2.2, 1.1, 0.05, '#e9ebe6'); b.box(x, 0.6, 3.17, w * 0.86, 1.8, 0.04, '#d5dad6'); for (let i = 0; i < 7; i++) b.box(x, 1.55 + i * 0.1, 3.19, w * 0.6, 0.04, 0.03, '#8d9896'); b.box(x + w * 0.33, 1.1, 3.2, 0.06, 0.3, 0.05, '#4a5558'); }
  b.rbox(-3.8, 0.95, 2.8, 2.4, 1.5, 1.2, 0.06, '#5d7f6a'); b.add('cyl', -3.1, 1.95, 2.8, 0.12, 0.8, 0.12, '#3a4a42');
  b.tube([V(3.6, 0.3, 2), V(2.6, 0.25, 0.6), V(0.8, 0.3, -1.2), V(-0.2, 0.5, -1.9)], 0.1, '#20282d', 16, 6);
  return b.geometry();
}
export function person(shirt, { hair = '#2a1c18', skin = '#b97f59', long = false, legs = '#34465c', scarf, look = false } = {}) {
  const b = new Builder(), g = new T.Group();
  for (const s of [-1, 1]) { b.rod(V(s * 0.11, 0.08, 0), V(s * 0.1, 0.87, 0), 0.082, legs, 'cyl'); b.rbox(s * 0.11, 0.05, 0.05, 0.13, 0.1, 0.28, 0.04, '#2b2523'); }
  b.add('sph', 0, 1.26, 0, 0.235, 0.2, 0.145, shirt); b.add('cyl', 0, 1.06, 0, 0.19, 0.42, 0.125, shirt); b.add('sph', 0, 0.86, 0, 0.19, 0.08, 0.125, legs); if (long) b.geo(new T.CylinderGeometry(0.19, 0.29, 0.62, 18), new T.Matrix4().makeScale(1, 1, 0.68).setPosition(0, 0.74, 0), shirt); b.add('cyl', 0, 1.45, 0, 0.06, 0.14, 0.06, skin);
  b.add('sph', 0, 1.62, 0, 0.135, 0.165, 0.145, skin); b.add('sph', 0, 1.67, -0.025, 0.15, 0.15, 0.15, hair); if (long) b.rbox(0, 1.47, -0.1, 0.25, 0.42, 0.1, 0.05, hair);
  for (const s of [-1, 1]) { b.add('sph', s * 0.05, 1.63, 0.13, 0.024, 0.026, 0.014, '#f7f1e8'); b.add('sph', s * 0.05, 1.629, 0.14, 0.013, 0.016, 0.008, '#1b1411'); b.add('box', s * 0.052, 1.672, 0.132, 0.045, 0.01, 0.014, hair, 0, s * 0.3, s * -0.12); b.add('sph', s * 0.135, 1.61, 0, 0.02, 0.035, 0.03, skin); } b.add('sph', 0, 1.597, 0.147, 0.016, 0.022, 0.018, skin); b.tube([V(-0.04, 1.56, 0.128), V(0, 1.546, 0.139), V(0.04, 1.56, 0.128)], 0.007, '#8d3f35', 8, 5); b.add('cyl', 0, 1.42, 0, 0.085, 0.05, 0.08, shirt);
  b.rod(V(-0.25, 1.36, 0), V(-0.29, 1.08, 0.02), 0.058, shirt, 'cyl'); b.rod(V(-0.29, 1.08, 0.02), V(-0.27, 0.82, 0.08), 0.045, skin, 'cyl'); b.add('sph', -0.27, 0.79, 0.09, 0.055, 0.065, 0.055, skin);
  const el = look ? V(0.33, 1.08, 0.06) : V(0.36, 1.14, 0.12), ha = look ? V(0.15, 1.2, 0.33) : V(0.2, 1.52, 0.09); b.rod(V(0.25, 1.36, 0), el, 0.058, shirt, 'cyl'); b.rod(el, ha, 0.045, skin, 'cyl'); b.add('sph', el.x, el.y, el.z, 0.054, 0.054, 0.054, shirt); b.add('sph', ha.x - 0.01, ha.y + 0.03, ha.z - 0.01, 0.055, 0.06, 0.055, skin); b.add('sph', 0.25, 1.36, 0, 0.075, 0.075, 0.075, shirt); b.add('sph', -0.25, 1.36, 0, 0.075, 0.075, 0.075, shirt);
  if (scarf) { b.geo(new T.TorusGeometry(0.125, 0.045, 8, 24).rotateX(1.35), new T.Matrix4().makeTranslation(0, 1.42, 0.01), scarf); b.tube([V(-0.1, 1.42, 0.1), V(-0.14, 1.25, 0.165), V(-0.13, 0.95, 0.15), V(-0.15, 0.72, 0.2)], 0.04, scarf, 14, 8); b.tube([V(0.08, 1.42, 0.11), V(0.07, 1.25, 0.165), V(0.09, 1.0, 0.145)], 0.038, scarf, 12, 8); }
  look ? b.rbox(0.13, 1.31, 0.345, 0.09, 0.18, 0.022, 0.01, '#12181d', -0.35) : b.rbox(0.165, 1.6, 0.06, 0.022, 0.18, 0.085, 0.01, '#12181d', -0.25);
  g.add(b.mesh()); const s = sprite(COL.amber, 0.5, 0.0); look ? s.position.set(0.13, 1.31, 0.34) : s.position.set(0.2, 1.62, 0.06); g.add(s); g.phone = s; return g;
}
export function bus() {
  const b = new Builder(), g = new Builder(); b.rbox(0, 1.75, 0, 8, 2.5, 2.4, 0.22, '#2f8f86'); b.rbox(0, 1.05, 0, 8.05, 0.5, 2.44, 0.1, '#f4e6c6'); b.rbox(0, 3.02, 0, 7.4, 0.18, 2.0, 0.08, '#eadfc8');
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) (i % 2 ? g : g).add('plane', -3 + i * 1.12, 2.12, s * 1.215, 0.95, 0.95, 1, '#ffdc98', 0, s > 0 ? 0 : Math.PI);
  b.add('plane', 4.02, 2.05, 0, 2.0, 1.2, 1, '#34505c', 0, Math.PI / 2); for (const s of [-1, 1]) { g.box(4.0, 0.75, s * 0.85, 0.08, 0.22, 0.38, '#fff3cf'); g.box(-4.0, 0.85, s * 0.9, 0.08, 0.25, 0.3, '#ff4b38'); for (const x of [-2.4, 2.5]) { b.add('cyl', x, 0.5, s * 1.08, 0.5, 0.3, 0.5, '#1c2124', Math.PI / 2); b.add('cyl', x, 0.5, s * 1.2, 0.24, 0.1, 0.24, '#b9c0c2', Math.PI / 2); } b.box(4.15, 1.9, s * 1.35, 0.1, 0.5, 0.2, '#1c2124'); }
  for (let i = 0; i < 4; i++) b.rbox(-2.4 + i * 1.5, 3.3, 0, 1.0, 0.4, 1.1, 0.06, ['#b5573f', '#d8a441', '#4f7a8c', '#8a6a4c'][i]);
  const o = new T.Group(); o.add(b.mesh(), g.mesh(GLOW, false)); return o;
}
function carGeo() { const b = new Builder(); b.rbox(0, 0.62, 0, 3.6, 0.62, 1.6, 0.16, '#ffffff'); b.rbox(-0.15, 1.12, 0, 1.9, 0.6, 1.4, 0.18, '#3a525e'); for (const s of [-1, 1]) for (const x of [-1.1, 1.1]) b.add('cyl', x, 0.32, s * 0.75, 0.32, 0.2, 0.32, '#1c2124', Math.PI / 2); return b.geometry(); }

export const hexC = (i, j) => [104 * i + 52 * j, 90 * j];
export function makeWorld() {
  const S = new T.Scene(), r = rng(11), sun = V(-0.6, 0.68, 0.55); S.fog = new T.Fog('#d9a183', 150, 620);
  const skyM = sky('#274b6d', '#8fa3ae', '#f3b184', sun); S.add(skyM);
  const L = new T.DirectionalLight('#ffc48a', 3.3); L.castShadow = true; L.shadow.mapSize.set(4096, 4096); L.shadow.bias = -0.0006; L.shadow.normalBias = 0.12; L.shadow.radius = 1.6; S.add(L, L.target); S.add(new T.HemisphereLight('#a9c7e6', '#6b5a4a', 1.75));
  const chunks = new Map(), ch = (x) => { const k = Math.floor((x + 1000) / 80); if (!chunks.has(k)) chunks.set(k, [new Builder(), new Builder()]); return chunks.get(k); }; const pts = [];
  const towers = []; const inCityA = (x, z) => x > -150 && x < 245 && Math.abs(z) < 125, inCityB = (x, z) => x > BX - 95 && x < BX + 20 && Math.abs(z) < 125;
  // hex sites (only near the cities and along the route)
  for (let j = -2; j <= 2; j++) for (let i = -3; i <= 9; i++) { const [x, z] = hexC(i, j); if (x < -170 || x > BX + 5) continue; if (Math.abs(x - CORE) < 60 && j === 0) continue; if ((inCityA(x, z) || inCityB(x, z) || Math.abs(z) < 100)) towers.push([x, z, i, j]); }
  const nearTower = (x, z, d) => towers.some((t) => Math.abs(t[0] - x) < d && Math.abs(t[1] - z) < d);
  // terrain
  const gb = new Builder(); for (let x = -480; x < BX + 48; x += 80) gb.add('plane', x + 40, 0, 0, 80, 760, 1, '#6f8f58', -Math.PI / 2); S.add(gb.mesh());
  const field = ['#7f9f56', '#8dab59', '#a7a955', '#6d9358', '#b79f56', '#5f8a55'];
  for (let x = -460; x < BX + 20; x += 23) for (let z = -330; z < 330; z += 19) { if (inCityA(x, z) || inCityB(x, z) || Math.abs(z - ROAD_Z) < 14 || (Math.abs(x - CORE) < 52 && Math.abs(z) < 44)) continue; const riv = 268 + Math.sin(z * 0.02) * 26; if (Math.abs(x - riv) < 26) continue; const [b, g] = ch(x);
    b.box(x, 0, z, 21.5, 0.1 + r() * 0.1, 17.5, field[(r() * 6) | 0]); if (Math.abs(z) < 170) { if (r() < 0.32) tree(b, r, x + 11, z + (r() - 0.5) * 14, 1.1 + r() * 0.5, r() < 0.4); if (r() < 0.3 && Math.abs(z) < 130) for (let k = 0; k < 11; k++) b.box(x, 0.12, z - 7.5 + k * 1.5, 20, 0.3, 0.35, '#5f8a4a');
      if (r() < 0.09 && !nearTower(x, z, 14)) { const w = 5 + r() * 3, c = ['#d99a74', '#c9785a', '#d8c3b0'][(r() * 3) | 0]; b.box(x, 0, z, w, 2.8, 4.4, c, 0, 0.7); for (const s of [-1, 1]) b.add('box', x, 3.5, z + s * 1.35, w + 1, 0.14, 3.2, '#8d4a3a', s * 0.52); for (const s of [-1, 1]) g.add('plane', x + s * w * 0.27, 1.5, z + 2.24, 0.9, 1.0, 1, '#ffcf7a'); for (let k = 0; k < 3; k++) tree(b, r, x - 6 + k * 5, z - 5, 1.1, k === 1); } } }
  { const b = new Builder(), sh = []; for (let z = -380; z <= 380; z += 10) { const c = 268 + Math.sin(z * 0.02) * 26, c2 = 268 + Math.sin((z + 10) * 0.02) * 26; sh.push([c, z, c2, z + 10]); } const P = [], N = []; for (const [a, z, a2, z2] of sh) for (const [k, zz, w] of [[a, z, -16], [a2, z2, -16], [a, z, 16], [a, z, 16], [a2, z2, -16], [a2, z2, 16]]) { P.push(k + w, 0.16, zz); N.push(0, 1, 0); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); S.add(new T.Mesh(g, new T.MeshLambertMaterial({ color: '#4d8794', emissive: '#a5644a', emissiveIntensity: 0.28 }))); }
  // roads
  const road = (b, x, z, w, d) => b.box(x, 0, z, w, 0.17, d, '#4a4f55');
  for (let x = -480; x < BX; x += 20) { const [b] = ch(x); road(b, x + 10, ROAD_Z, 20, 8); for (const s of [-1, 1]) b.box(x + 10, 0.17, ROAD_Z + s * 3.7, 20, 0.03, 0.14, '#e8dcc0'); for (let k = 0; k < 4; k++) b.box(x + 2.5 + k * 5, 0.17, ROAD_Z, 2.4, 0.03, 0.16, '#f3e6c4'); if (Math.abs(x + 10 - 268) < 40) for (const s of [-1, 1]) b.box(x + 10, 0.17, ROAD_Z + s * 4.3, 20, 1, 0.25, '#d7cfbe'); }
  const cityBlocks = (x0, x1, cx, wide) => { for (let bx = x0; bx <= x1; bx += 26) for (let bz = -120; bz <= 120; bz += 30) {
    const [b, g] = ch(bx); road(b, bx + 13, bz, 6, 30); if (bz + 15 !== ROAD_Z) road(b, bx, bz + 15, 26, 6); for (let k = 0; k < 4; k++) b.box(bx + 13, 0.17, bz - 9 + k * 5, 0.14, 0.03, 2.2, '#e9ddbf');
    if (bz === 0 || bz === 30) for (let k = 0; k < 5; k++) b.box(bx + 13 - 2 + k, 0.18, bz === 0 ? ROAD_Z - 5.4 : ROAD_Z + 5.4, 0.55, 0.02, 1.8, '#f3e6c4');
    b.box(bx, 0, bz, 20, 0.32, bz === 0 || bz === 30 ? 21 : 24, '#b8ad9c'); if (Math.abs(bz) < 60 && !(bx === -26 && bz === 0)) { lamp(b, g, pts, bx - 7, bz + 9.6); lamp(b, g, pts, bx + 7, bz - 9.6, -1); }
    const tower = nearTower(bx, bz, 8), park = (bx === -26 && bz === 0), strip = bz === 30 && ((bx >= -26 && bx <= 130) || bx > BX - 90);
    if (strip) { b.box(bx, 0.1, bz, 19.4, 0.3, 20.4, '#7d9c5e'); b.box(bx, 0.4, bz, 20, 0.04, 2.2, '#cdbb9c'); for (const [a, c, s] of [[-7, -6.5, 0.8], [1, 6.5, 1.1], [7, -6, 0.7], [-6, 5.5, 0.95]]) tree(b, r, bx + a, bz + c, s, r() < 0.2); for (let k = 0; k < 10; k++) b.add('ico', bx - 9 + k * 2, 0.45, bz - 2.0, 0.2, 0.2, 0.2, ['#e8705a', '#ffd36b', '#f2ece0'][k % 3]); continue; } if (tower || park) { b.box(bx, 0.1, bz, 19, 0.3, 20, '#7d9c5e'); if (tower) for (const [a, c] of [[-8, -8], [8, -8], [-8, 8]]) tree(b, r, bx + a, bz + c, 0.8 + r() * 0.4); continue; }
    const D = Math.hypot(bx - cx, bz * 0.9), den = clamp(1 - D / wide); let first = true;
    for (const [ox, oz, w, d] of r() < 0.55 ? [[-5, -5.6, 8.6, 9.4], [5, -5.6, 8.4, 9.4], [-5, 5.6, 8.6, 9.4], [5, 5.6, 8.4, 9.4]] : [[-5, 0, 8.4, 19], [5, -5.4, 8.4, 9], [5, 5.6, 8.4, 9.4]]) { if (r() < 0.1 + (1 - den) * 0.3) { for (let k = 0; k < 3; k++) tree(b, r, bx + ox + (r() - 0.5) * 5, bz + oz + (r() - 0.5) * 5, 1, r() < 0.25); continue; }
      let fl = 2 + Math.floor(r() * 3 + den * r() * 6); if (Math.hypot(bx - cx, bz) < 34) fl = Math.min(fl, 4); if ((bx === -52 && Math.abs(bz) < 40) || (bx === -26 && bz === 30)) fl = 2; if (bz === 60 && ((bx > -40 && bx < 130) || bx > BX - 60)) fl = Math.min(fl, 3); building(b, g, r, bx + ox, bz + oz, w - r() * 0.8, Math.min(d, 20) - r() * 0.8, fl, WALLS[(r() * WALLS.length) | 0]); }
    for (let k = 0; k < 2; k++) tree(b, r, bx + (r() - 0.5) * 18, bz + (r() < 0.5 ? -1 : 1) * 10.6, 0.55); } };
  cityBlocks(-130, 234, 10, 150); cityBlocks(BX - 78, BX, BX - 10, 110);
  // park with a bench beside tower A
  { const [b, g] = ch(-26); for (const [x, z, s] of [[-33.5, -7, 1.3], [-20, -7, 1.2], [-33.5, 0, 1.0], [-19, 7.5, 0.7]]) tree(b, r, x, z, s); b.box(-27, 0.4, 4.8, 17, 0.05, 2.4, '#cdbb9c'); for (const s of [-1, 1]) b.box(-24 + s * 0.8, 0.4, 2.8, 0.12, 0.45, 0.5, '#4a5558'); for (let i = 0; i < 3; i++) b.box(-24, 0.85, 2.6 + i * 0.17, 2.2, 0.06, 0.13, '#a86f42'); for (let i = 0; i < 2; i++) b.box(-24, 1.05 + i * 0.2, 2.5, 2.2, 0.13, 0.05, '#a86f42'); lamp(b, g, pts, -19.5, 3.0); for (let i = 0; i < 26; i++) b.add('ico', -34 + r() * 16, 0.45, 7 + r() * 1.6, 0.16, 0.16, 0.16, ['#e8705a', '#ffd36b', '#f2ece0'][i % 3]); }
  // coast by city B
  { const b = new Builder(), sx = BX + 26; b.box(sx, 0, 0, 24, 0.34, 400, '#c9bca6'); for (let z = -190; z < 190; z += 12) { b.box(sx + 11.6, 0.34, z, 0.25, 1, 0.25, '#e9e2d4'); b.box(sx + 11.6, 1.2, z + 6, 0.12, 0.12, 12, '#e9e2d4'); b.box(sx + 11.6, 0.8, z + 6, 0.06, 0.06, 12, '#e9e2d4'); if (Math.abs(z) > 5) tree(b, r, sx + 6 + r() * 2, z + 4, 1.15, true); if ((z / 12) % 2 < 1) lamp(b, ch(sx)[1], pts, sx + 9.8, z + 6, -1); }
    for (let z = -192; z < 192; z += 4) for (let i = 0; i < 4; i++) if ((z / 4 + i) % 2) b.box(sx - 6.4 + i * 4, 0.34, z, 3.9, 0.02, 3.9, '#b9a88e');
    for (const [z, c2] of [[-30, '#c9503c'], [-6, '#2f7f79'], [26, '#e0a234'], [52, '#c9503c']]) { b.box(sx - 4.5, 0.34, z, 3.2, 1.1, 2.2, '#a86f42'); b.box(sx - 4.5, 1.44, z, 3.5, 0.1, 2.5, '#e9e2d4'); for (const s of [-1, 1]) for (const q2 of [-1, 1]) b.box(sx - 4.5 + s * 1.6, 0.34, z + q2 * 1.1, 0.08, 2.5, 0.08, '#6e5140'); for (let i = 0; i < 6; i++) b.box(sx - 6.4 + i * 0.76, 2.84, z, 0.76, 0.14, 3.4, i % 2 ? '#fdf6ea' : c2); ch(sx)[1].box(sx - 4.5, 2.5, z, 0.3, 0.2, 0.3, '#ffd98a'); for (let i = 0; i < 3; i++) b.add('cyl', sx - 5.4 + i * 0.8, 1.65, z, 0.14, 0.3, 0.14, ['#e0b04a', '#8a9396', '#c96a32'][i]); }
    for (let i = 0; i < 9; i++) { const ux = sx + 17 + r() * 7, uz = -70 + i * 17; b.rod(V(ux, 0, uz), V(ux, 2.6, uz), 0.05, '#e9e2d4'); b.add('cone', ux, 2.7, uz, 1.7, 0.7, 1.7, ['#d8553c', '#2f8f86', '#e0a234'][i % 3]); b.add('box', ux + 1.4, 0.35, uz, 0.8, 0.12, 2, '#fdf6ea', 0.12); }
    b.add('box', sx + 26, -0.4, 0, 30, 0.5, 400, '#e6cf9f', 0, 0, -0.03); b.box(sx + 3, 0.34, 0.2, 2.2, 0.45, 0.5, '#a86f42'); b.box(sx + 3, 0.98, -0.02, 2.2, 0.35, 0.06, '#a86f42');
    for (const [x, z, k] of [[sx + 30, 14, 0.4], [sx + 33, -22, -0.2], [sx + 28, 48, 0.8]]) { b.add('sph', x, 0.6, z, 1.1, 0.7, 4.2, '#a5583a', 0, k); b.box(x, 0.8, z, 1.5, 0.12, 5.5, '#e0b565', k); b.rod(V(x, 0.8, z), V(x, 5, z), 0.07, '#6e5140'); } S.add(b.mesh());
    const sea = new T.Mesh(new T.PlaneGeometry(900, 1400, 1, 1).rotateX(-Math.PI / 2), new T.ShaderMaterial({ fog: false, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: 'varying vec3 w;uniform float t;void main(){vec3 v=normalize(cameraPosition-w);float a=sin(w.x*.9+t*1.3+sin(w.z*.35)*1.6)*sin(w.z*.6-t*.7)+.6*sin(w.x*.33-w.z*.21+t);float f=pow(1.-max(v.y,0.),3.);vec3 c=mix(vec3(.05,.2,.27),vec3(.93,.6,.42),f*.8);c+=vec3(1.,.75,.5)*smoothstep(.95,1.5,a)*.22;float s=w.x-float(' + (sx + 36) + ')+sin(w.z*.16+t*.5)*1.6;c=mix(vec3(.95,.9,.82),c,smoothstep(0.,2.6,s));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' })); sea.position.set(sx + 36 + 448, 0.05, 0); S.add(sea); S.sea = sea; }
  // core network building
  { const [b, g] = ch(CORE); b.box(CORE, 0, 0, 96, 0.2, 22 + 0, '#a9a497'); b.box(CORE, 0, -20, 96, 0.2, 40, '#a9a497'); b.rbox(CORE, 7, -16, 52, 14, 26, 0.6, '#d9dedb'); b.rbox(CORE - 15, 9, -13, 16, 18, 26, 0.6, '#3f5a66'); b.box(CORE, 14, -16, 52.6, 0.6, 26.6, '#8d9896');
    for (let i = 0; i < 22; i++) b.box(CORE - 5 + i * 1.42, 1, -2.95, 0.35, 11.6, 0.35, '#b5bfbd'); for (let i = 0; i < 4; i++) g.box(CORE - 21.6 + i * 4.4, 2, 0.02, 0.35, 14, 0.12, '#7fe9da'); g.box(CORE + 9, 11.8, -2.7, 32, 0.3, 0.12, '#7fe9da'); g.box(CORE + 9, 0.6, -2.85, 5, 3.4, 0.12, '#ffe1a0');
    for (let i = 0; i < 6; i++) for (let k = 0; k < 2; k++) { const x = CORE - 1 + i * 4.6, z = -11 - k * 9; b.rbox(x, 15.6, z, 3.6, 2, 5, 0.12, '#c3cbc9'); for (const s of [-1, 1]) { b.add('cyl', x, 16.65, z + s * 1.2, 1.1, 0.2, 1.1, '#5d696b'); b.add('cyl', x, 16.8, z + s * 1.2, 0.3, 0.2, 0.3, '#c3cbc9'); } }
    for (let i = 0; i < 9; i++) if (Math.abs(i * 11 - 44) > 5) tree(b, r, CORE - 44 + i * 11, 7, 0.9); for (let i = 0; i < 25; i++) b.box(CORE - 48 + i * 4, 0.1, 9.6, 0.1, 1.8, 0.1, '#5d696b'); b.box(CORE, 1.7, 9.6, 96, 0.08, 0.06, '#5d696b'); b.box(CORE, 1.0, 9.6, 96, 0.06, 0.06, '#5d696b'); }
  for (const [b, g] of chunks.values()) { if (b.p.length) S.add(b.mesh()); if (g.p.length) S.add(g.mesh(GLOW, false)); }
  S.add(points(pts, 5));
  const tg = towerGeo(), beacons = []; for (const [x, z] of towers) { const m = new T.Mesh(tg, LIT); m.position.set(x, 0.2, z); m.castShadow = m.receiveShadow = true; S.add(m); const s = sprite('#ff4a34', 3.4); s.position.set(x, TOWER_H + 2.9, z); S.add(s); beacons.push(s); }
  // traffic
  const cg = carGeo(), cars = new T.InstancedMesh(cg, LIT, 70), cd = []; const cc = ['#d95b43', '#e9e2d4', '#e0a234', '#3d6f8f', '#2f8f86', '#8a9396', '#2f3b46']; const hl = [];
  for (let i = 0; i < 70; i++) { const main = i < 30; const dir = r() < 0.5 ? 1 : -1; cd.push(main ? { x: -150 + r() * 880, z: ROAD_Z + dir * -1.9 * -1, dir, sp: 9 + r() * 4, ax: 0, lo: -160, hi: BX + 10 } : { x: -130 + 13 + 26 * ((r() * 14) | 0), z: r() * 250 - 125, dir, sp: 6 + r() * 3, ax: 1, lo: -125, hi: 125 }); cars.setColorAt(i, new T.Color(cc[(r() * cc.length) | 0])); hl.push([0, 0, 0, '#fff0c8'], [0, 0, 0, '#ff3c28']); }
  cars.frustumCulled = false; S.add(cars); const HL = points(hl, 1.7); HL.frustumCulled = false; S.add(HL); const M = new T.Matrix4(), Q = new T.Quaternion(), Y = V(0, 1, 0), one = V(1, 1, 1);
  const pA = person('#d8553c'); pA.position.set(-30, 0.42, 5); S.add(pA); const pB = person('#e8b13d', { long: true, scarf: '#2f8f86', legs: '#5a3b4d' }); pB.position.set(BX + 31, 0.34, 2); S.add(pB); const pR = person('#e8b13d', { long: true, scarf: '#2f8f86', legs: '#5a3b4d', look: true }); pR.position.copy(pB.position); pR.rotation.y = -0.35; S.add(pR); S.pR = pR; const p3 = person('#5a7fa0', { hair: '#3a2a22' }), p4 = person('#f2ece0', { long: true, scarf: '#c9503c' }); p3.position.set(BX + 21, 0.34, -14); p4.position.set(BX + 22.2, 0.34, -14.6); p4.rotation.y = -0.9; p3.rotation.y = 0.8; S.add(p3, p4); const theBus = bus(); theBus.visible = false; S.add(theBus);
  S.towers = towers; S.light = L; S.pA = pA; S.pB = pB; S.bus = theBus;
  S.shadowAt = (x, z, s) => { L.target.position.set(x, 0, z); L.position.set(x, 0, z).addScaledVector(sun, 260); const c = L.shadow.camera; c.left = c.bottom = -s; c.right = c.top = s; c.near = 10; c.far = 620; c.updateProjectionMatrix(); L.target.updateMatrixWorld(); L.shadow.needsUpdate = true; };
  S.tick = (t, cam) => { skyM.position.copy(cam.position); S.sea.material.uniforms.t.value = t; beacons.forEach((b, i) => (b.material.opacity = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * 2.4 + i), 3))); const p = HL.geometry.attributes.position;
    cd.forEach((c, i) => { const L2 = c.hi - c.lo; let u = (c.ax ? c.z : c.x) + c.dir * c.sp * t; u = ((((u - c.lo) % L2) + L2) % L2) + c.lo; const x = c.ax ? c.x + c.dir * -1.4 : u, z = c.ax ? u : c.z; Q.setFromAxisAngle(Y, c.ax ? (c.dir > 0 ? -Math.PI / 2 : Math.PI / 2) : c.dir > 0 ? 0 : Math.PI); const hide = S.bus.visible && !c.ax && Math.abs(x - S.bus.position.x) < 11 && Math.sign(c.z - ROAD_Z) === Math.sign(S.bus.position.z - ROAD_Z); M.compose(V(x, hide ? -9 : 0.17, z), Q, one); cars.setMatrixAt(i, M); const y = hide ? -9 : 0.85, dx = c.ax ? 0 : c.dir, dz = c.ax ? c.dir : 0; p.setXYZ(i * 2, x + dx * 1.95, y, z + dz * 1.95); p.setXYZ(i * 2 + 1, x - dx * 1.95, y, z - dz * 1.95); }); cars.instanceMatrix.needsUpdate = true; p.needsUpdate = true; };
  return S;
}
