// Third set of indoor scenes. Same parts as scenesIndoor.js.

import { paintBackdrop, paintBed, paintGround, paintRug, rng } from './sceneArt.js';
import {
  W, H, lg, glow, rect, poly, line, oval, path, shadow, text, board, leaves, potted, frame, landscape, shelf, clockFace,
  hangingLamp, lampLight, counter, treeline,
} from './sceneKit.js';
import { drawProChair } from './furniture.js';
import { drawMicro } from './vehicles.js';
import { ac, ceilingFan, drape, lightSwitch, monitor, room, sunPatch, vase, wallpaper, windowAt } from './scenesIndoor.js';

const TAU = Math.PI * 2;
const { sin, cos, PI } = Math;
const inside = (g, d, draw) => {
  g.save();
  g.clip(new Path2D(d));
  draw();
  g.restore();
};
const box = (x, y, w, h) => `M${x} ${y} h${w} v${h} h${-w} Z`;
const ring = (g, c, w, x, y, r, a = 0, b = TAU) => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.beginPath();
  g.arc(x, y, r, a, b);
  g.stroke();
};
const arch = (g, c, x, y, w, h) => path(g, c, `M${x - w / 2} ${y} V${y - h + w / 2} Q${x - w / 2} ${y - h + w * 0.12} ${x} ${y - h} Q${x + w / 2} ${y - h + w * 0.12} ${x + w / 2} ${y - h + w / 2} V${y} Z`);
const shine = (g, x, y, w, h, a = 0.3) => poly(g, `rgba(255,255,255,${a})`, [[x + w * 0.1, y + h], [x + w * 0.45, y], [x + w * 0.62, y], [x + w * 0.27, y + h]]);
const tiles = (g, x, y, w, h, s, c) => {
  g.fillStyle = c;
  for (let i = s; i < w; i += s) g.fillRect(x + i, y, 1.4, h);
  for (let j = s; j < h; j += s) g.fillRect(x, y + j, w, 1.4);
};
const steel = (g, x, w) => lg(g, x, 0, x + w, 0, '#8d99a5', '#eef2f5', '#93a0ac');
/** Colour of things outside the window after dark. */
const outside = (k) => (hex) => {
  if (!k.night) return hex;
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${[(n >> 16) * 0.4, ((n >> 8) & 255) * 0.46, (n & 255) * 0.7].map(Math.round)})`;
};
/** Long flat ceiling lamps. */
const tubes = (g, xs, y = 16, w = 120) => xs.forEach((x) => { rect(g, '#c5ccd4', x - w / 2 - 4, y - 6, w + 8, 14, 3); rect(g, '#ffffff', x - w / 2, y - 2, w, 8, 3); });
const tubeLight = (g, k, xs, y = 40) => k.night && xs.forEach((x) => glow(g, x, y, 210, '240,246,255', 0.35));

export const INDOOR3 = {
  'masjid-vitor': {
    near(g, k) {
      room(g, k, 398, ['#f7f3e6', '#e3dcc4'], null, 'cool', 'tile');
      // Carpet with prayer rows
      rect(g, lg(g, 0, 398, 0, H, '#1f7a55', '#0f4f38'), 0, 398, W, 142);
      for (let j = 0; j < 3; j++) for (let i = 0; i < 12; i++) { const y = 406 + j * 46; const s = 1 + j * 0.16; const x = 480 + (i - 5.5) * 84 * s; path(g, 'rgba(240,206,110,0.5)', `M${x - 30 * s} ${y + 38} V${y + 14} Q${x} ${y - 8} ${x + 30 * s} ${y + 14} V${y + 38} h${-5 * s} V${y + 18} Q${x} ${y} ${x - 25 * s} ${y + 18} V${y + 38} Z`); }
      rect(g, lg(g, 0, 300, 0, 398, '#2f8f78', '#1c6a58'), 0, 306, W, 92); for (let i = 0; i < 40; i++) poly(g, i % 2 ? '#f0ce6e' : '#8fd4c0', [[i * 24 + 12, 312], [i * 24 + 21, 322], [i * 24 + 12, 332], [i * 24 + 3, 322]]);
      rect(g, '#f0ce6e', 0, 302, W, 5);
      // Mihrab
      arch(g, '#c9a03c', 480, 398, 196, 330); arch(g, '#f8f2de', 480, 398, 178, 318); arch(g, '#1c6a58', 480, 398, 150, 296); arch(g, lg(g, 0, 110, 0, 398, '#14503f', '#2f9a80'), 480, 398, 128, 276);
      for (let i = 0; i < 8; i++) ring(g, 'rgba(240,206,110,0.5)', 1.6, 480, 232, 12 + i * 6, PI, TAU);
      for (let i = 0; i < 16; i++) { const a = PI + (i / 15) * PI; oval(g, '#f0ce6e', 480 + cos(a) * 81, 176 + sin(a) * 72, 3.4); }
      g.save(); g.fillStyle = '#c9a03c'; g.beginPath(); g.arc(480, 58, 13, 0, TAU); g.arc(486, 55, 11, 0, TAU, true); g.fill('evenodd'); g.restore();
      [90, 250, 710, 870].forEach((x) => { arch(g, '#c9a03c', x, 270, 84, 170); windowAt(g, k, x - 34, 132, 68, 132, { frame: '#f8f2de' }); });
      // Minbar and book stand
      if (k.furn) { [0, 1, 2, 3].forEach((i) => { rect(g, lg(g, 0, 300, 0, 400, '#a8683c', '#6d3f20'), 620 + i * 30, 396 - (i + 1) * 26, 30, (i + 1) * 26, 1); rect(g, '#d9a566', 618 + i * 30, 392 - (i + 1) * 26, 34, 5, 1); }); rect(g, '#6d3f20', 740, 288, 8, 112); line(g, '#a8683c', 5, [[322, 404], [360, 372]], [[360, 404], [322, 372]]); path(g, '#fffaf0', 'M318 372 Q330 362 341 370 Q352 362 364 372 L362 366 Q352 356 341 364 Q330 356 320 366 Z'); }
      if (k.extra) { shelf(g, 160, 400, 84, 90, 2, 6); if (k.sign) board(g, k.sign, 480, 24, 260, 34, '#14503f', '#f8f2de', '#c9a03c', 17); }
    },
    lights(g, k) { if (k.night) { glow(g, 480, 120, 260, '255,226,160', 0.6); [200, 760].forEach((x) => lampLight(g, x, 90, 190, 0.35)); } },
    live(ctx, k) {
      [200, 760].forEach((x) => ceilingFan(ctx, x, 40, k.t + x, ['#8d97a3', '#e6eaee']));
      const s = sin(k.t * 0.8) * 1.4; line(ctx, '#a8812c', 2, [[480, 0], [480 + s, 66]]); for (let i = 0; i < 7; i++) { const x = 480 + s + (i - 3) * 15; path(ctx, '#e8b93c', `M${x - 5} 84 h10 l-3 10 h-4 Z`); oval(ctx, '#fff3c0', x, 80, 4, 6); } line(ctx, '#e8b93c', 3, [[434 + s, 94], [526 + s, 94]]);
    },
  },

  rajdorbar: {
    near(g, k) {
      room(g, k, 398, ['#8f2f4a', '#6a1f3c'], null, 'tile', 'marble');
      wallpaper(g, 398, 'rgba(255,214,120,0.13)');
      // Columns, drapes, throne on steps
      [70, 250, 710, 890].forEach((x) => { rect(g, lg(g, x - 24, 0, x + 24, 0, '#b98a4c', '#fff0cc', '#a87a3c'), x - 22, 40, 44, 360); for (let i = -1; i < 2; i++) rect(g, 'rgba(120,70,20,0.22)', x + i * 12 - 1, 62, 3, 312); rect(g, '#e8b93c', x - 30, 40, 60, 18, 3); rect(g, '#e8b93c', x - 32, 380, 64, 20, 3); oval(g, '#c8283c', x, 49, 5); });
      rect(g, lg(g, 0, 0, 0, 44, '#e8b93c', '#a8741c'), 0, 0, W, 42); for (let i = 0; i < 24; i++) path(g, i % 2 ? '#c8283c' : '#e8b93c', `M${i * 40} 42 h40 q-20 32 -40 0 Z`);
      [160, 800].forEach((x, i) => { arch(g, '#e8b93c', x, 300, 116, 210); arch(g, '#3a1830', x, 300, 102, 202); windowAt(g, k, x - 38, 124, 76, 160, { frame: '#e8b93c' }); drape(g, x - 58, 96, 40, 200, '#c8283c', 1); drape(g, x + 18, 96, 40, 200, '#c8283c', -1); void i; });
      drape(g, 300, 46, 90, 330, '#6a2f9a', 1); drape(g, 570, 46, 90, 330, '#6a2f9a', -1);
      [[356, 250], [376, 310], [396, 370]].forEach(([y, w], i) => { rect(g, lg(g, 0, y, 0, y + 22, '#d93c50', '#8f1830'), 480 - w / 2, y, w, 24, 2); rect(g, '#f2c14e', 480 - w / 2, y, w, 4); void i; });
      poly(g, lg(g, 0, 420, 0, 540, '#c8283c', '#8f1830'), [[400, 420], [560, 420], [640, 540], [320, 540]]); line(g, '#f2c14e', 4, [[408, 420], [334, 540]], [[552, 420], [626, 540]]);
      path(g, lg(g, 410, 0, 550, 0, '#b98a1f', '#ffe490', '#a87414'), 'M414 356 V186 Q414 130 446 140 Q462 92 480 84 Q498 92 514 140 Q546 130 546 186 V356 Z'); path(g, lg(g, 0, 150, 0, 330, '#d9304a', '#8f1430'), 'M430 330 V194 Q432 160 456 164 Q470 130 480 126 Q490 130 504 164 Q528 160 530 194 V330 Z');
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4 - (j % 2); i++) oval(g, '#f2c14e', 450 + i * 20 + (j % 2) * 10, 196 + j * 26, 2.6);
      rect(g, '#d9304a', 424, 312, 112, 24, 8); [404, 534].forEach((x) => { rect(g, '#e8b93c', x, 276, 22, 82, 5); oval(g, '#ffe490', x + 11, 274, 13, 10); }); oval(g, '#2f9f6a', 480, 108, 7); oval(g, '#e8f8ff', 481.6, 106, 2);
      if (k.extra) { [330, 630].forEach((x) => { rect(g, '#a8741c', x - 3, 290, 6, 110); rect(g, '#a8741c', x - 16, 396, 32, 7, 3); path(g, '#e8b93c', `M${x - 17} 276 h34 q-4 18 -17 18 q-13 0 -17 -18 Z`); }); [116, 846].forEach((x) => { shadow(g, x, 418, 24, 5); path(g, lg(g, x - 20, 0, x + 20, 0, '#1f4f8f', '#8fc8f0', '#1f4f8f'), `M${x - 9} 344 h18 q24 40 2 74 h-22 q-22 -34 2 -74 Z`); leaves(g, [[x, 330, 18]], 'green', x, 40); }); }
      if (k.sign) board(g, k.sign, 480, 62, 210, 34, '#4a1230', '#ffe490', '#e8b93c', 18);
    },
    lights(g, k) { glow(g, 480, 220, 260, '255,220,140', k.night ? 0.5 : 0.18); },
    live(ctx, k) { if (k.extra) [330, 630].forEach((x) => { const f = sin(k.t * 10 + x) * 3; glow(ctx, x, 258, 52, '255,170,70', 0.6); path(ctx, '#ff8a2c', `M${x - 13} 277 Q${x - 13 + f} 252 ${x + f} 236 Q${x + 14 + f} 254 ${x + 13} 277 Z`); path(ctx, '#ffe27a', `M${x - 7} 277 Q${x - 6 + f} 262 ${x + f * 0.7} 252 Q${x + 7} 264 ${x + 7} 277 Z`); }); },
  },

  'operation-theatre': {
    near(g, k) {
      room(g, k, 398, ['#d9efea', '#aed6cf'], null, 'cool', 'marble');
      inside(g, box(0, 0, W, 398), () => tiles(g, 0, 0, W, 398, 40, 'rgba(255,255,255,0.5)'));
      rect(g, '#7fbab2', 0, 384, W, 14);
      // Swing doors
      rect(g, '#8fa3ad', 752, 128, 172, 272, 3); [760, 840].forEach((x) => { rect(g, lg(g, 0, 136, 0, 398, '#f4f8fa', '#c5d3da'), x, 136, 76, 262, 2); oval(g, '#8fa3ad', x + 38, 190, 21); oval(g, '#bfe0ec', x + 38, 190, 17); rect(g, '#8fa3ad', x + (x < 800 ? 62 : 6), 262, 8, 40, 3); });
      board(g, k.sign || 'অপারেশন থিয়েটার', 838, 102, 180, 34, '#c8283c', '#ffffff', '#f4f8fa', 16);
      // Light boxes with X-rays, clock
      rect(g, '#5f6f7a', 60, 110, 186, 116, 4); [68, 156].forEach((x, i) => { rect(g, '#16283a', x, 118, 82, 100, 2); if (i) { oval(g, '#c5e6f5', x + 41, 156, 21, 25); oval(g, '#16283a', x + 33, 154, 6); oval(g, '#16283a', x + 49, 154, 6); rect(g, '#c5e6f5', x + 30, 180, 22, 14, 3); } else { rect(g, '#c5e6f5', x + 38, 124, 6, 86, 2); for (let j = 0; j < 6; j++) { ring(g, '#c5e6f5', 3, x + 26, 146 + j * 11, 15, -PI * 0.5, PI * 0.1); ring(g, '#c5e6f5', 3, x + 56, 146 + j * 11, 15, PI * 0.9, PI * 1.5); } } });
      clockFace(g, 300, 126, 20, '#5f6f7a');
      if (k.extra) {
        // Steel cabinet and gas cylinders
        rect(g, steel(g, 40, 150), 40, 262, 170, 136, 3); [0, 1].forEach((i) => { rect(g, '#cfe8f2', 48 + i * 80, 270, 74, 88, 2); for (let j = 0; j < 3; j++) { rect(g, '#8d99a5', 48 + i * 80, 296 + j * 28, 74, 2); for (let n = 0; n < 5; n++) rect(g, ['#e05a5a', '#ffffff', '#3f8fd0', '#f2c14e'][(n + j + i) % 4], 52 + i * 80 + n * 14, 282 + j * 28, 10, 14, 2); } });
        [[240, '#2f6f9c'], [266, '#3a3f4a']].forEach(([x, c]) => { rect(g, lg(g, x - 10, 0, x + 10, 0, c, '#dfe8ee', c), x - 10, 296, 20, 102, 8); rect(g, '#c9a23c', x - 4, 284, 8, 14, 2); });
      }
      // Table
      if (k.furn) { shadow(g, 500, 424, 150, 10); rect(g, steel(g, 478, 44), 482, 344, 38, 74, 2); rect(g, '#6d7a86', 446, 412, 110, 12, 5); rect(g, '#2f8f86', 356, 326, 292, 22, 9); rect(g, lg(g, 0, 330, 0, 382, '#5fc0b4', '#2f8a80'), 400, 324, 226, 48, 4); rect(g, '#f4f8fa', 364, 312, 52, 18, 8); }
    },
    lights(g, k) { glow(g, 500, 330, 190, '250,255,250', 0.7); tubeLight(g, k, [200, 760]); },
    live(ctx, k) {
      // Operating lamp
      line(ctx, '#8d99a5', 8, [[560, 0], [560, 60], [500, 100]]); path(ctx, '#e6edf0', 'M424 146 Q430 100 500 98 Q570 100 576 146 Z'); rect(ctx, '#b3c0c8', 420, 142, 160, 9, 4); [444, 482, 520, 556].forEach((x) => oval(ctx, '#fffbe0', x, 150, 14, 5)); poly(ctx, 'rgba(255,255,235,0.14)', [[430, 152], [570, 152], [640, 326], [360, 326]]);
      if (!k.extra) return;
      // Heart monitor
      rect(ctx, '#5f6f7a', 685, 280, 6, 130); rect(ctx, '#5f6f7a', 662, 408, 52, 7, 3); rect(ctx, '#33424d', 640, 212, 96, 70, 6); rect(ctx, '#0b1a1c', 646, 218, 84, 48, 3);
      ctx.strokeStyle = '#4fe88a'; ctx.lineWidth = 1.8; ctx.beginPath(); for (let i = 0; i <= 80; i++) { const u = (i / 40 - k.t * 1.1) % 1; const v = u < 0 ? u + 1 : u; const y = v > 0.4 && v < 0.46 ? -15 : v >= 0.46 && v < 0.52 ? 8 : v > 0.66 && v < 0.76 ? -3 : 0; ctx.lineTo(648 + i, 242 + y); } ctx.stroke(); text(ctx, '৭২', 716, 274, 9, '#4fe88a');
      line(ctx, '#aab6be', 4, [[330, 412], [330, 220]]); path(ctx, 'rgba(225,244,250,0.9)', 'M318 224 h24 v34 q-12 10 -24 0 Z'); ctx.strokeStyle = 'rgba(190,220,230,0.9)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(330, 262); ctx.bezierCurveTo(332, 320, 380, 290, 390, 330); ctx.stroke(); oval(ctx, '#bfe4f0', 330, 264 + ((k.t * 30) % 24), 1.8, 2.6);
    },
  },

  pharmacy: {
    near(g, k) {
      room(g, k, 398, ['#f2faf5', '#d2e8dc'], null, 'tile', 'marble');
      const r = rng(12); const cols = ['#e2574c', '#3f8fd0', '#ffffff', '#4fae7a', '#f2b63c', '#8f6ac0', '#f4a8c0'];
      [[20, 290], [330, 300], [650, 290]].forEach(([x, w]) => { rect(g, '#ffffff', x, 92, w, 306, 3); rect(g, 'rgba(30,90,60,0.16)', x + w - 6, 92, 6, 306); for (let j = 0; j < 6; j++) { const y = 102 + j * 48; rect(g, lg(g, 0, y, 0, y + 42, '#cfe4da', '#e9f5ef'), x + 8, y, w - 16, 42); for (let px = x + 12; px < x + w - 24; ) { const bw = 12 + r() * 14; const bh = 16 + r() * 20; const c = cols[Math.floor(r() * 7)]; rect(g, c, px, y + 42 - bh, bw, bh, 1); rect(g, c === '#ffffff' ? '#3f8fd0' : 'rgba(255,255,255,0.8)', px, y + 42 - bh * 0.62, bw, bh * 0.24); px += bw + 1.6; } rect(g, '#9fc4b2', x + 4, y + 42, w - 8, 5, 1); } });
      rect(g, '#1f8a55', 0, 0, W, 78); rect(g, '#f2fff8', 0, 76, W, 5); text(g, k.sign || 'সেবা ফার্মেসি', 500, 41, 34, '#ffffff', 460); rect(g, '#ffffff', 300, 16, 46, 46, 6); rect(g, '#e02f3d', 317, 22, 12, 34); rect(g, '#e02f3d', 306, 33, 34, 12);
      if (k.extra) { board(g, '২৪ ঘণ্টা খোলা', 840, 40, 150, 34, '#ffffff', '#1f8a55', '#f2c23c', 17); potted(g, 936, 412, 1.1); }
    },
    lights(g, k) { tubeLight(g, k, [160, 480, 800], 100); },
    live(ctx, k) {
      if (!k.furn) return;
      // Glass counter
      shadow(ctx, 480, 430, 330, 9); rect(ctx, 'rgba(214,240,232,0.92)', 170, 344, 620, 60); const c = ['#e2574c', '#3f8fd0', '#f2b63c', '#4fae7a', '#ffffff']; for (let i = 0; i < 30; i++) { rect(ctx, c[i % 5], 182 + i * 20.2, 380 - (i % 3) * 5, 15, 22 + (i % 3) * 5, 1); } rect(ctx, 'rgba(255,255,255,0.3)', 170, 344, 620, 60); [230, 500, 700].forEach((x) => shine(ctx, x, 346, 90, 56, 0.4)); rect(ctx, '#1f8a55', 164, 402, 632, 28, 2); rect(ctx, '#ffffff', 160, 336, 640, 9, 3);
      monitor(ctx, 640, 338, 60, 40, (x, y, w, h) => rect(ctx, '#2f8fc0', x, y, w, h)); rect(ctx, '#e8edf0', 250, 322, 34, 14, 2); rect(ctx, '#e02f3d', 264, 324, 6, 10);
    },
  },

  gym: {
    near(g, k) {
      room(g, k, 398, ['#4a5368', '#343b4e'], null, 'dark', 'concrete');
      rect(g, '#f2a72c', 0, 296, W, 8); for (let i = 0; i < 9; i++) poly(g, 'rgba(242,167,44,0.13)', [[i * 130, 296], [i * 130 + 50, 296], [i * 130 + 150, 0], [i * 130 + 100, 0]]);
      // Mirror wall
      rect(g, '#1f2432', 40, 92, 560, 210, 3); rect(g, lg(g, 40, 92, 600, 300, '#8fa6bd', '#dbe8f0', '#94abc0'), 46, 98, 548, 198); [186, 322, 458].forEach((x) => rect(g, 'rgba(30,40,60,0.35)', x, 98, 2, 198)); [80, 300, 470].forEach((x) => shine(g, x, 98, 130, 198, 0.3));
      text(g, k.sign || 'ঘাম ঝরাও, শরীর গড়ো', 780, 124, 25, '#f2a72c', 300); text(g, 'হাল ছেড়ো না বন্ধু', 780, 158, 18, '#ffffff', 280);
      // Dumbbell rack
      const bell = (x, y, s, c) => { rect(g, '#aeb8c4', x - 14 * s, y - 2.4 * s, 28 * s, 5 * s, 2); [-1, 1].forEach((d) => { rect(g, c, x + d * 13 * s - 5 * s, y - 9 * s, 10 * s, 18 * s, 2); rect(g, 'rgba(255,255,255,0.2)', x + d * 13 * s - 5 * s, y - 9 * s, 10 * s, 5 * s, 2); }); };
      rect(g, '#1a1e2a', 640, 300, 10, 104); rect(g, '#1a1e2a', 900, 300, 10, 104); [316, 350, 384].forEach((y, j) => { rect(g, '#5c677a', 636, y, 278, 8, 2); for (let i = 0; i < 6; i++) bell(666 + i * 45, y - 10, 0.92, ['#2a2f3f', '#c8283c', '#2f6fc0'][j]); });
      if (k.extra) { [[640, '#c8283c', 26], [700, '#2f6fc0', 21], [752, '#f2a72c', 17]].forEach(([x, c, r]) => { oval(g, '#1a1e2a', x + 40, 246, r + 3); oval(g, c, x + 40, 246, r); oval(g, '#1a1e2a', x + 40, 246, r * 0.3); }); rect(g, '#5c677a', 640, 212, 280, 4); }
      if (k.furn) {
        // Bench press and treadmill
        shadow(g, 180, 424, 130, 9); [110, 250].forEach((x) => { rect(g, '#8894a5', x, 300, 9, 122, 2); rect(g, '#8894a5', x - 12, 416, 34, 8, 3); }); rect(g, '#aeb8c4', 50, 308, 260, 7, 3); [[62, 40], [78, 32], [284, 32], [300, 40]].forEach(([x, r]) => { rect(g, '#1a1e2a', x - 6, 311 - r, 12, r * 2, 4); rect(g, '#c8283c', x - 2, 311 - r + 4, 4, r * 2 - 8, 2); }); rect(g, '#c8283c', 134, 376, 96, 17, 7); rect(g, '#5c677a', 150, 392, 10, 30); rect(g, '#5c677a', 206, 392, 10, 30);
        shadow(g, 470, 424, 110, 8); poly(g, '#1a1e2a', [[380, 420], [570, 420], [570, 402], [380, 408]]); poly(g, '#3f4658', [[392, 408], [556, 402], [556, 398], [392, 404]]); line(g, '#aeb8c4', 8, [[550, 404], [566, 290]]); rect(g, '#1a1e2a', 540, 272, 48, 26, 5); rect(g, '#4fe88a', 547, 278, 34, 12, 2); line(g, '#aeb8c4', 6, [[560, 330], [510, 322]]);
      }
    },
    lights(g, k) { [160, 480, 800].forEach((x) => glow(g, x, 40, 220, '255,240,214', k.night ? 0.4 : 0.22)); },
    live(ctx, k) { if (!k.extra) return; const a = sin(k.t * 1.3) * 0.05; ctx.save(); ctx.translate(618, 0); ctx.rotate(a); line(ctx, '#aeb8c4', 3, [[0, 0], [0, 168]]); rect(ctx, lg(ctx, -22, 0, 22, 0, '#8f1c2c', '#e8485a', '#7a1424'), -21, 168, 42, 124, 12); rect(ctx, '#1a1e2a', -21, 184, 42, 9); rect(ctx, '#1a1e2a', -21, 262, 42, 9); ctx.restore(); },
  },

  salon: {
    near(g, k) {
      room(g, k, 398, ['#fbe9d6', '#efc9a8'], null, 'tile', 'tile');
      rect(g, lg(g, 0, 292, 0, 398, '#3f8f96', '#2c6a72'), 0, 300, W, 98); rect(g, '#f4e6cc', 0, 294, W, 7);
      board(g, k.sign || 'স্টাইল হেয়ার সেলুন', 480, 42, 300, 46, '#c8283c', '#ffffff', '#f2c14e', 23);
      [170, 480, 790].forEach((x, i) => {
        rect(g, '#7a4a2a', x - 82, 92, 164, 178, 6); rect(g, lg(g, x - 74, 100, x + 74, 262, '#a9cfdc', '#eaf6fa', '#a5c8d6'), x - 74, 100, 148, 162, 3); shine(g, x - 60, 100, 110, 162, 0.4); for (let j = 0; j < 7; j++) oval(g, '#fff6d0', x - 72 + j * 24, 92, 5);
        rect(g, '#f7f2ea', x - 92, 284, 184, 10, 2); rect(g, '#8a5230', x - 86, 294, 172, 30, 2);
        ['#3f8fd0', '#e2574c', '#f2c14e', '#ffffff', '#4fae7a'].forEach((c, j) => { rect(g, c, x - 78 + j * 17, 258 + (j % 2) * 5, 10, 27 - (j % 2) * 5, 3); rect(g, '#2a2430', x - 76 + j * 17, 252 + (j % 2) * 5, 6, 7, 1); }); rect(g, '#2a2430', x + 30, 272, 40, 6, 2); for (let j = 0; j < 9; j++) rect(g, '#2a2430', x + 32 + j * 4, 276, 2, 7); void i;
      });
      if (k.extra) { [[325, 'ফেড কাট'], [635, 'স্পাইক']].forEach(([x, s], i) => frame(g, x - 40, 112, 80, 106, '#c9a03c', (a, b, w, h) => { rect(g, i ? '#8fc0d8' : '#f2c98a', a, b, w, h); path(g, '#c98a5c', `M${a + 20} ${b + 34} h28 v22 q-14 22 -28 0 Z`); path(g, '#2a1a14', i ? `M${a + 16} ${b + 40} l0 -20 l8 6 l3 -16 l8 12 l8 -13 l2 14 l8 -4 l-3 22 q-16 -12 -34 -1 Z` : `M${a + 16} ${b + 42} q-4 -32 20 -32 q22 0 17 32 q-4 -14 -18 -14 q-14 0 -19 14 Z`); rect(g, '#3f4f7a', a + 8, b + 72, 52, 30, 8); text(g, s, a + w / 2, b + h - 7, 10, '#ffffff', w); })); }
    },
    lights(g, k) { [170, 480, 790].forEach((x) => glow(g, x, 92, 110, '255,236,190', k.night ? 0.6 : 0.24)); },
    live(ctx, k) {
      // Turning barber pole
      rect(ctx, '#e8edf0', 38, 110, 26, 110, 4); inside(ctx, box(41, 118, 20, 94), () => { for (let i = -3; i < 9; i++) { const y = 118 + i * 24 + ((k.t * 20) % 24) ; poly(ctx, i % 2 ? '#c8283c' : '#2f6fc0', [[41, y], [61, y - 14], [61, y - 4], [41, y + 10]]); } }); oval(ctx, '#c9ced6', 51, 108, 13, 7); oval(ctx, '#c9ced6', 51, 222, 13, 7);
      if (k.furn) [300, 640].forEach((x) => { shadow(ctx, x, 428, 44, 7); rect(ctx, steel(ctx, x - 6, 12), x - 6, 376, 12, 46); oval(ctx, '#8d99a5', x, 424, 32, 6); rect(ctx, '#8f1c2c', x - 34, 352, 68, 24, 8); rect(ctx, lg(ctx, x - 40, 0, x, 0, '#7a1424', '#c8344a'), x - 40, 276, 22, 92, 9); rect(ctx, '#7a1424', x - 38, 256, 18, 22, 6); rect(ctx, steel(ctx, x - 24, 50), x - 22, 330, 52, 8, 4); });
      ceilingFan(ctx, 480, 6, k.t, ['#8d97a3', '#e6eaee']);
    },
  },

  garments: {
    near(g, k) {
      room(g, k, 398, ['#e6ebef', '#c3ced6'], null, 'cool', 'concrete');
      for (let i = 0; i < 6; i++) windowAt(g, k, 30 + i * 160, 74, 100, 74, { frame: '#8fa0ad' });
      // Rows of machines getting bigger to the front
      rect(g, '#93a2ae', 0, 206, W, 5);
      rect(g, lg(g, 0, 210, 0, 400, '#a9b7c0', '#c2ced5'), 0, 211, W, 189);
      for (let i = -8; i <= 8; i++) line(g, 'rgba(60,80,96,0.14)', 1.4, [[480 + i * 62, 211], [480 + i * 104, 400]]);
      const cols = ['#e2574c', '#3f8fd0', '#f2b63c', '#4fae7a', '#8f6ac0', '#f48fb0'];
      const row = (y, s, n, seed) => { for (let i = 0; i < n; i++) { const x = (W / n) * (i + 0.5); shadow(g, x, y, 64 * s, 6 * s); rect(g, '#7f8d99', x - 52 * s, y - 50 * s, 5 * s, 50 * s); rect(g, '#7f8d99', x + 47 * s, y - 50 * s, 5 * s, 50 * s); rect(g, '#f4efe4', x - 60 * s, y - 56 * s, 120 * s, 8 * s, 2); path(g, lg(g, 0, y - 92 * s, 0, y - 56 * s, '#ffffff', '#b9c6d0'), `M${x - 34 * s} ${y - 56 * s} V${y - 86 * s} Q${x - 34 * s} ${y - 94 * s} ${x - 24 * s} ${y - 94 * s} H${x + 28 * s} Q${x + 36 * s} ${y - 94 * s} ${x + 36 * s} ${y - 84 * s} V${y - 56 * s} H${x + 18 * s} V${y - 76 * s} H${x - 22 * s} V${y - 56 * s} Z`); oval(g, '#33414d', x + 40 * s, y - 76 * s, 7 * s); const c = cols[(i + seed) % 6]; path(g, c, `M${x - 56 * s} ${y - 56 * s} Q${x - 30 * s} ${y - 66 * s} ${x + 6 * s} ${y - 57 * s} L${x} ${y - 30 * s} Q${x - 30 * s} ${y - 22 * s} ${x - 58 * s} ${y - 32 * s} Z`); [0, 1].forEach((j) => { rect(g, cols[(i + j + 2) % 6], x + (2 + j * 11) * s, y - 104 * s, 8 * s, 11 * s, 2); }); } };
      row(258, 0.5, 9, 1); row(316, 0.72, 7, 3); row(392, 1, 5, 0);
      board(g, k.sign || 'নিরাপত্তা সবার আগে', 480, 40, 270, 36, '#1f8a55', '#ffffff', '#f4f8fa', 19);
      if (k.extra) { [[70, 0], [130, 2]].forEach(([x, n]) => { shadow(g, x, 430, 36, 6); for (let j = 0; j < 5; j++) { rect(g, cols[(j + n) % 6], x - 28, 416 - j * 13, 56, 13, 3); rect(g, 'rgba(255,255,255,0.22)', x - 28, 416 - j * 13, 56, 4, 2); } }); rect(g, '#c8283c', 926, 300, 18, 46, 6); }
    },
    lights(g, k) { tubeLight(g, k, [120, 300, 660, 840], 170); },
    live(ctx, k) { [120, 300, 660, 840].forEach((x) => { line(ctx, '#8d99a5', 1.6, [[x - 40, 0], [x - 40, 158]], [[x + 40, 0], [x + 40, 158]]); rect(ctx, '#ffffff', x - 56, 158, 112, 7, 3); }); [260, 740].forEach((x) => ceilingFan(ctx, x, 30, k.t + x, ['#7f8d99', '#b9c6d0'])); if (k.furn) for (let i = 0; i < 5; i++) { const x = 192 * (i + 0.5); line(ctx, '#33414d', 1.8, [[x - 28, 336 + Math.abs(sin(k.t * 20 + i)) * 5], [x - 28, 326]]); } },
  },

  'cinema-hall': {
    near(g, k) {
      room(g, k, 398, ['#3a1c34', '#26122a'], null, 'dark', 'gloss');
      rect(g, '#120a18', 170, 46, 620, 268, 4); rect(g, '#f4f6fa', 180, 56, 600, 248, 2);
      drape(g, 0, 20, 176, 380, '#a81f34', 1); drape(g, 784, 20, 176, 380, '#a81f34', -1); rect(g, lg(g, 0, 0, 0, 40, '#c8283c', '#7a1428'), 0, 0, W, 34); for (let i = 0; i < 16; i++) path(g, i % 2 ? '#c8283c' : '#a81f34', `M${i * 60} 32 h60 q-30 34 -60 0 Z`); rect(g, '#f2c14e', 0, 30, W, 4);
      rect(g, lg(g, 0, 320, 0, 398, '#5a2a3a', '#2f1420'), 120, 326, 720, 72); rect(g, '#8a4a4a', 112, 320, 736, 10, 2);
      if (k.sign) board(g, k.sign, 480, 362, 300, 40, '#f2c14e', '#4a1228', '#c8283c', 21);
    },
    lights(g, k) { glow(g, 480, 200, 420, '190,214,255', 0.35); for (let i = 0; i < 12; i++) glow(g, 140 + i * 62, 402, 16, '255,206,110', 0.6); void k; },
    live(ctx, k) {
      // A little film
      const x = 180, y = 56, w = 600, h = 248;
      inside(ctx, box(x, y, w, h), () => {
        const n = Math.floor(k.t / 6) % 2;
        rect(ctx, lg(ctx, 0, y, 0, y + h, ...(n ? ['#1a2a5a', '#5a6ab0'] : ['#f58a5c', '#ffe0a0'])), x, y, w, h); oval(ctx, n ? '#f4f0d0' : '#fff0b8', x + (n ? 470 : 300), y + (n ? 60 : 130), n ? 24 : 46);
        ctx.fillStyle = n ? '#0f1838' : '#7a3a4a'; ctx.beginPath(); ctx.moveTo(x, y + h); for (let i = 0; i <= 30; i++) ctx.lineTo(x + i * 20, y + 176 - Math.abs(sin((i + k.t * 0.5) * 0.5)) * 44); ctx.lineTo(x + w, y + h); ctx.fill();
        rect(ctx, n ? '#0a1028' : '#4a2030', x, y + 204, w, 44);
        const hx = x + ((k.t * 70) % 720) - 60; const c = '#1c0e1c'; const s = sin(k.t * 9) * 11; oval(ctx, c, hx, y + 122, 11); rect(ctx, c, hx - 10, y + 132, 20, 40, 7); line(ctx, c, 7, [[hx, y + 168], [hx + s, y + 206]], [[hx, y + 168], [hx - s, y + 206]], [[hx, y + 142], [hx - s, y + 164]], [[hx, y + 142], [hx + s, y + 164]]);
      });
      glow(ctx, 480, 180, 330, '255,240,220', 0.1 + 0.03 * sin(k.t * 13));
      if (!k.furn) return;
      // Seat backs in front
      for (let i = 0; i < 12; i++) { const sx = 42 + i * 80; path(ctx, lg(ctx, 0, 482, 0, 540, '#c8344a', '#6a1428'), `M${sx - 34} 545 V500 Q${sx - 32} 482 ${sx} 480 Q${sx + 32} 482 ${sx + 34} 500 V545 Z`); path(ctx, 'rgba(255,255,255,0.14)', `M${sx - 26} 500 Q${sx - 22} 488 ${sx} 487 Q${sx + 22} 488 ${sx + 26} 500 Z`); }
    },
  },

  'science-lab': {
    near(g, k) {
      room(g, k, 398, ['#e8f0f7', '#c5d8e6'], null, 'cool', 'tile');
      windowAt(g, k, 60, 84, 170, 140, { frame: '#ffffff' }); sunPatch(g, k, 90, 408, 160);
      // Periodic chart and board
      rect(g, '#7a4a2a', 270, 70, 320, 156, 3); rect(g, '#1f5a4a', 278, 78, 304, 140); text(g, k.sign || 'E = mc²', 360, 112, 28, '#f4f8f0', 150); ['H₂O', 'CO₂', 'NaCl'].forEach((s, i) => text(g, s, 330 + i * 84, 194, 18, '#ffe9a0')); g.strokeStyle = '#f4f8f0'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(510 + cos((i * TAU) / 6) * 28, 130 + sin((i * TAU) / 6) * 28); g.closePath(); g.stroke();
      rect(g, '#ffffff', 624, 72, 210, 132, 3); for (let j = 0; j < 6; j++) for (let i = 0; i < 12; i++) if (j > 2 || i < 2 || i > 8 - j) rect(g, ['#ff9a8a', '#ffd98a', '#9ad8b0', '#9ac8f0', '#d0b0f0'][(i + j) % 5], 632 + i * 16.3, 82 + j * 19, 14.6, 17, 1);
      if (k.extra) { // skeleton
        const x = 896; line(g, '#8d99a5', 4, [[x, 130], [x, 410]]); rect(g, '#5c677a', x - 24, 406, 48, 8, 3); oval(g, '#fbf7ea', x, 156, 17, 20); oval(g, '#2a2a36', x - 6, 154, 4.4); oval(g, '#2a2a36', x + 7, 154, 4.4); rect(g, '#fbf7ea', x - 9, 170, 18, 10, 3); for (let i = 0; i < 6; i++) { g.strokeStyle = '#fbf7ea'; g.lineWidth = 3.4; g.beginPath(); g.ellipse(x, 204 + i * 10, 21 - i * 1.2, 5, 0, 0, TAU); g.stroke(); } g.lineCap = 'round'; line(g, '#fbf7ea', 5, [[x, 180], [x, 282]], [[x - 21, 200], [x - 34, 244], [x - 30, 292]], [[x + 21, 200], [x + 34, 244], [x + 30, 292]], [[x - 10, 288], [x - 13, 342], [x - 12, 396]], [[x + 10, 288], [x + 13, 342], [x + 12, 396]]); path(g, '#fbf7ea', `M${x - 19} 274 Q${x} 288 ${x + 19} 274 L${x + 10} 296 H${x - 10} Z`);
      }
      shelf(g, 30, 398, 130, 150, 3, 8, ['#e6edf2', '#a9bac8']);
    },
    lights(g, k) { tubeLight(g, k, [240, 700]); },
    live(ctx, k) {
      if (!k.furn) return;
      counter(ctx, 210, 424, 590, 74, '#5f86a0', '#f4f8fa', 98);
      const flask = (x, s, c, i) => { path(ctx, 'rgba(235,248,252,0.85)', `M${x - 5 * s} ${344 - 48 * s} h${10 * s} v${18 * s} L${x + 20 * s} 344 H${x - 20 * s} L${x - 5 * s} ${344 - 30 * s} Z`); path(ctx, c, `M${x - 11 * s} ${344 - 17 * s} H${x + 11 * s} L${x + 18.4 * s} 342 H${x - 18.4 * s} Z`); for (let j = 0; j < 4; j++) { const u = (k.t * 0.6 + j * 0.27 + i * 0.2) % 1; oval(ctx, 'rgba(255,255,255,0.7)', x + sin(j * 3 + k.t) * 6 * s, 341 - u * 15 * s, 2 * s); oval(ctx, `rgba(255,255,255,${0.5 * (1 - u)})`, x + sin(j * 2 + k.t * 2) * 5, 344 - 50 * s - u * 34, 3 + u * 6); } };
      flask(300, 1, '#4fd08a', 0); flask(356, 0.76, '#ff6a8a', 1); flask(680, 1.1, '#5ab0ff', 2);
      [420, 436, 452, 468].forEach((x, i) => { rect(ctx, 'rgba(235,248,252,0.9)', x, 302, 9, 38, [2, 2, 5, 5]); rect(ctx, ['#f2c23c', '#8f6ae0', '#ff8a3c', '#4fc0d0'][i], x + 1.4, 320, 6.2, 18, [0, 0, 4, 4]); }); rect(ctx, '#a8683c', 412, 322, 74, 6, 1); rect(ctx, '#a8683c', 412, 340, 74, 5, 1);
      // Microscope
      rect(ctx, '#2a3040', 556, 336, 52, 9, 3); ctx.strokeStyle = '#2a3040'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(570, 310, 26, -PI * 0.45, PI * 0.45); ctx.stroke(); ctx.save(); ctx.translate(566, 292); ctx.rotate(-0.4); rect(ctx, '#e6edf2', -7, -34, 14, 52, 3); rect(ctx, '#2a3040', -6, -44, 12, 12, 2); ctx.restore(); rect(ctx, '#2a3040', 546, 318, 34, 5, 1);
    },
  },

  'computer-lab': {
    near(g, k) {
      room(g, k, 398, ['#e4ecf8', '#bfcfe8'], null, 'cool', 'tile');
      rect(g, '#2f4f8f', 0, 0, W, 10);
      [50, 740].forEach((x) => windowAt(g, k, x, 70, 170, 118, { frame: '#ffffff', city: true })); ac(g, 270, 26);
      rect(g, '#33405c', 306, 66, 348, 128, 4); rect(g, '#ffffff', 314, 74, 332, 112); text(g, k.sign || 'কম্পিউটার ল্যাব', 480, 106, 26, '#2f4f8f', 300); [['#3f8fd0', 60], ['#4fae7a', 86], ['#f2b63c', 44], ['#e2574c', 72]].forEach(([c, h], i) => rect(g, c, 380 + i * 52, 180 - h * 0.6, 34, h * 0.6, 1));
      const row = (y, s, n) => { rect(g, 'rgba(20,30,60,0.2)', 0, y - 4, W, 10); for (let i = 0; i < n; i++) { const x = (W / n) * (i + 0.5); g.save(); g.translate(x, y - 52 * s); g.scale(s, s); monitor(g, -36, 4, 72, 50, (a, b, w, h) => { rect(g, lg(g, 0, b, 0, b + h, ['#1f6fb8', '#1c2440', '#2f8f6c'][i % 3], ['#7fc0f0', '#3a4a7a', '#8fd8b0'][i % 3]), a, b, w, h); for (let j = 0; j < 5; j++) rect(g, 'rgba(255,255,255,0.6)', a + 6, b + 6 + j * 7, 18 + ((j * 17 + i * 9) % 32), 2.6, 1); }); rect(g, '#dfe5ee', -26, 5, 52, 6, 2); rect(g, '#2a3040', 48, -34, 24, 40, 2); oval(g, '#4fe88a', 60, -24, 2); g.restore(); } rect(g, lg(g, 0, y - 48 * s, 0, y, '#d9b58a', '#a87a4c'), 0, y - 44 * s, W, 9 * s, 1); for (let i = 0; i <= n; i++) rect(g, '#7a5230', (W / n) * i - 4, y - 36 * s, 8, 36 * s); };
      rect(g, '#8fa0be', 0, 282, W, 5); rect(g, lg(g, 0, 286, 0, 398, '#a9b7d0', '#c3cee0'), 0, 286, W, 112);
      row(284, 0.74, 7); row(394, 1.06, 5);
    },
    lights(g, k) { tubeLight(g, k, [240, 720], 60); },
    live(ctx, k) { if (k.furn) [130, 330, 630, 830].forEach((x) => drawProChair(ctx, x, 428, { facing: 'front', modern: true, woodCol: '#4a5468', cushionCol: '#2f6fc0' })); if (!k.extra) return; for (let i = 0; i < 5; i++) if (sin(k.t * 7 + i * 2) > 0) rect(ctx, '#ffffff', 192 * (i + 0.5) - 26 + ((k.t * 9 + i * 11) % 40), 303, 3, 6); },
  },

  'bus-vitor': {
    far(g) { paintBackdrop(g, 250, 'day', false); rect(g, '#8fbf6a', 0, 246, W, 80); },
    sun: [700, 90],
    mid(ctx, k) {
      const v = k.cfg?.vehicleMotion === 'stopped' ? 0 : 1;
      // Town going past the windows
      const c = outside(k);
      for (let i = 0; i < 12; i++) { const x = W + 120 - ((k.t * 90 * v + i * 118) % 1420); const h = 60 + ((i * 47) % 80); rect(ctx, c(['#d9a07a', '#a9c0d0', '#e2c48a', '#b8a0c4'][i % 4]), x, 262 - h, 86, h); for (let r = 0; r < h / 24 - 1; r++) for (let j = 0; j < 4; j++) rect(ctx, k.night ? '#ffe09a' : c('#4a5a70'), x + 9 + j * 19, 270 - h + r * 24, 11, 13); }
      for (let i = 0; i < 9; i++) { const x = W + 80 - ((k.t * 230 * v + i * 170) % 1530); rect(ctx, c('#5a3c28'), x - 4, 226, 8, 44); oval(ctx, c('#3f8a45'), x, 210, 32, 34); oval(ctx, c('#5fae58'), x + 6, 202, 20, 20); }
      rect(ctx, c('#6a6d76'), 0, 262, W, 60);
    },
    near(g, k) {
      // Side wall with window holes
      const wall = new Path2D(); wall.rect(0, 0, W, H); [[30, 200], [252, 200], [474, 200], [696, 120]].forEach(([x, w]) => wall.roundRect(x, 108, w, 158, 14));
      g.fillStyle = lg(g, 0, 0, 0, 400, '#f4ecd8', '#d9c9a8'); g.fill(wall, 'evenodd');
      [[30, 200], [252, 200], [474, 200], [696, 120]].forEach(([x, w]) => { g.strokeStyle = '#3a4250'; g.lineWidth = 7; g.beginPath(); g.roundRect(x, 108, w, 158, 14); g.stroke(); rect(g, '#3a4250', x + w / 2 - 3, 108, 6, 158); [166, 200].forEach((y) => rect(g, '#aab4c0', x + 4, y, w - 8, 3)); shine(g, x, 110, w, 154, 0.16); });
      rect(g, lg(g, 0, 0, 0, 62, '#c8dce4', '#94aeba'), 0, 0, W, 60); rect(g, '#c8283c', 0, 60, W, 6); rect(g, '#1f7a4c', 0, 282, W, 10); rect(g, '#c8283c', 0, 292, W, 6);
      // Door
      rect(g, '#3a4250', 836, 96, 108, 306, 6); [842, 894].forEach((x) => { rect(g, 'rgba(170,205,225,0.9)', x, 104, 46, 180, 4); rect(g, '#c8283c', x, 288, 46, 108, 2); shine(g, x, 104, 46, 180); });
      rect(g, lg(g, 0, 398, 0, H, '#7a818c', '#4a505b'), 0, 398, W, 142); for (let i = 0; i < 30; i++) rect(g, 'rgba(20,24,34,0.2)', 0, 402 + i * 5, W, 1.6);
      [0, W].forEach(() => 0);
      board(g, k.sign || 'মহিলা, শিশু ও প্রতিবন্ধী আসন', 300, 32, 270, 32, '#ffffff', '#c8283c', '#c8283c', 15); text(g, 'হাত বাইরে দেবেন না', 620, 34, 17, '#1c3a4a', 200);
      if (k.furn) for (let i = 0; i < 6; i++) { const x = 70 + i * 124; const c = i % 2 ? '#2f6fa8' : '#a8283c'; shadow(g, x + 20, 414, 50, 6); rect(g, '#5a616d', x + 6, 390, 6, 24); rect(g, '#5a616d', x + 40, 390, 6, 24); path(g, lg(g, x - 22, 0, x + 12, 0, c, '#e8a0a8'), `M${x - 22} 272 q16 -8 28 2 l8 100 h-26 Z`); path(g, c, `M${x - 16} 278 q10 -4 18 2 l7 92 h-19 Z`); rect(g, c, x - 12, 366, 66, 24, 9); rect(g, 'rgba(255,255,255,0.2)', x - 10, 367, 60, 6, 3); rect(g, '#f4f0e6', x - 21, 268, 27, 22, 5); }
    },
    lights(g, k) { if (k.night) [180, 480, 780].forEach((x) => { rect(g, '#fffbe0', x - 40, 50, 80, 6, 3); glow(g, x, 70, 190, '255,240,200', 0.5); }); },
    live(ctx, k) { const s = sin(k.t * 2.2) * 0.1; line(ctx, '#aab4c0', 6, [[0, 76], [830, 76]]); for (let i = 0; i < 9; i++) { ctx.save(); ctx.translate(60 + i * 90, 78); ctx.rotate(s + sin(k.t * 3 + i) * 0.03); rect(ctx, '#3a4250', -2.4, 0, 5, 30); ring(ctx, '#f2c23c', 4.4, 0, 38, 9); ctx.restore(); } [240, 610].forEach((x) => rect(ctx, steel(ctx, x - 4, 8), x - 4, 66, 8, 350, 3)); },
  },

  'biman-vitor': {
    sun: [700, 120],
    far(g) { rect(g, lg(g, 0, 0, 0, 320, '#3f9be0', '#cfe8f7'), 0, 90, W, 260); },
    mid(ctx, k) { if (k.night) rect(ctx, '#101a3a', 0, 90, W, 260); for (let i = 0; i < 10; i++) { const x = W + 160 - ((k.t * 34 + i * 140) % 1340); const y = 236 + ((i * 37) % 44); [[0, 0, 60, 20], [-40, 6, 40, 14], [44, 7, 44, 13], [8, -12, 34, 16]].forEach(([a, b, w, h]) => oval(ctx, outside(k)('#ffffff'), x + a, y + b, w, h)); } poly(ctx, outside(k)('#dfe5ec'), [[430, 290], [610, 214], [650, 214], [560, 290]]); poly(ctx, outside(k)('#1f7a4c'), [[610, 214], [622, 190], [642, 190], [650, 214]]); },
    near(g, k) {
      const wall = new Path2D(); wall.rect(0, 0, W, H); const xs = Array.from({ length: 8 }, (_, i) => 70 + i * 117); xs.forEach((x) => wall.roundRect(x - 27, 174, 54, 78, 26)); g.fillStyle = lg(g, 0, 90, 0, 400, '#fbfcfe', '#cfd8e2'); g.fill(wall, 'evenodd');
      xs.forEach((x) => { g.strokeStyle = '#b5c0cc'; g.lineWidth = 6; g.beginPath(); g.roundRect(x - 30, 171, 60, 84, 29); g.stroke(); rect(g, 'rgba(240,244,248,0.95)', x - 25, 176, 50, 20, [22, 22, 0, 0]); });
      // Overhead lockers
      rect(g, lg(g, 0, 0, 0, 128, '#ffffff', '#c3cdd8'), 0, 0, W, 122); for (let i = 0; i < 6; i++) { path(g, lg(g, 0, 44, 0, 122, '#f8fafc', '#d5dde6'), `M${i * 164 + 4} 46 h156 v56 q0 20 -20 20 h-116 q-20 0 -20 -20 Z`); rect(g, '#8494a5', i * 164 + 68, 98, 30, 6, 3); rect(g, 'rgba(60,80,110,0.2)', i * 164 + 160, 44, 3, 80); } rect(g, '#0f7a4a', 0, 34, W, 7); rect(g, '#c8283c', 0, 41, W, 3);
      rect(g, lg(g, 0, 398, 0, H, '#35507a', '#1f3354'), 0, 398, W, 142); for (let i = 0; i < 60; i++) oval(g, 'rgba(255,255,255,0.1)', (i * 67) % W, 408 + ((i * 29) % 128), 2.4, 1.2); rect(g, '#93a3b5', 0, 388, W, 11);
      board(g, k.sign || 'সিট বেল্ট বাঁধুন • ধূমপান নিষেধ', 480, 142, 290, 26, '#1c2a44', '#ffd35a', '#93a3b5', 14);
      if (k.furn) xs.slice(0, 7).forEach((x, i) => { const c = i % 3 === 1 ? '#0f7a4a' : '#2a4f8a'; shadow(g, x + 28, 416, 54, 6); rect(g, '#7f8d9c', x + 8, 392, 8, 24); rect(g, '#7f8d9c', x + 46, 392, 8, 24); path(g, lg(g, x - 16, 0, x + 26, 0, c, '#8fb0dc'), `M${x - 14} 262 q18 -12 34 2 l6 112 h-34 Z`); path(g, c, `M${x - 6} 270 q12 -6 22 2 l5 100 h-24 Z`); rect(g, '#f4f7fa', x - 13, 256, 34, 28, 6); rect(g, c, x - 4, 368, 68, 24, 9); rect(g, '#dfe5ec', x + 6, 338, 58, 9, 4); });
    },
    lights(g, k) { [160, 480, 800].forEach((x) => glow(g, x, 126, 200, '235,244,255', k.night ? 0.4 : 0.16)); },
  },

  'hotel-lobby': {
    near(g, k) {
      room(g, k, 398, ['#f0dcc0', '#d2b088'], 'wood', 'tile', 'marble', 110);
      rect(g, lg(g, 0, 0, 0, 40, '#7a4a2a', '#a8703c'), 0, 0, W, 34); rect(g, '#f2c14e', 0, 34, W, 4);
      // Reception wall
      rect(g, lg(g, 0, 60, 0, 300, '#4a2c3a', '#2f1a28'), 300, 62, 360, 250, 4); for (let i = 0; i < 18; i++) rect(g, 'rgba(242,193,78,0.16)', 306 + i * 20, 66, 3, 242); text(g, k.sign || 'হোটেল সোনার বাংলা', 480, 112, 28, '#f2c14e', 320); text(g, '★ ★ ★ ★ ★', 480, 146, 17, '#f2c14e'); ['ঢাকা', 'লন্ডন', 'টোকিও'].forEach((s, i) => { clockFace(g, 390 + i * 90, 198, 19, '#f2c14e'); text(g, s, 390 + i * 90, 230, 12, '#ffffff'); });
      // Lift
      rect(g, '#b98a3c', 716, 118, 190, 282, 3); [722, 812].forEach((x) => { rect(g, steel(g, x, 88), x, 128, 87, 270); }); rect(g, '#5a616d', 809, 128, 3, 270); rect(g, '#1c1420', 776, 98, 70, 20, 3); text(g, '▲ ৫', 811, 109, 13, '#ff8a5c'); rect(g, '#e8edf0', 918, 260, 18, 34, 4); oval(g, '#ff8a5c', 927, 270, 4); oval(g, '#8d99a5', 927, 284, 4);
      windowAt(g, k, 40, 84, 200, 210, { frame: '#f2c14e', city: true, curtain: '#8f2f4a' });
      if (k.extra) { potted(g, 690, 412, 1.6); potted(g, 276, 412, 1.6); }
      paintRug(g, 480, 470, 330, 42, '#8f2f4a', '#f2c14e');
    },
    lights(g, k) { [390, 480, 570].forEach((x) => glow(g, x, 90, 100, '255,220,150', k.night ? 0.5 : 0.2)); if (k.night) lampLight(g, 200, 100, 260, 0.35); },
    live(ctx, k) {
      line(ctx, '#a8812c', 2, [[200, 0], [200, 34]]); for (let r = 0; r < 3; r++) for (let i = -4 + r; i <= 4 - r; i++) { const x = 200 + i * 14 + sin(k.t + i) * 0.8; line(ctx, 'rgba(255,240,200,0.7)', 1, [[x, 36 + r * 14], [x, 48 + r * 14]]); oval(ctx, sin(k.t * 3 + i * 2 + r) > 0.7 ? '#ffffff' : '#ffe9b0', x, 52 + r * 14, 3.4, 5); }
      if (!k.furn) return; counter(ctx, 340, 420, 280, 92, '#6a3a24', '#f4e8d4', 94); monitor(ctx, 376, 326, 54, 36, (x, y, w, h) => rect(ctx, '#3f8fd0', x, y, w, h)); path(ctx, '#e8b93c', 'M546 322 Q546 304 560 304 Q574 304 574 322 Z'); rect(ctx, '#a8741c', 542, 320, 36, 4, 2); vase(ctx, 500, 322, 0.9, '#3f8fa8', ['#ff6a8a', '#ffffff']);
      [[110, '#c8504a']].forEach(([x, c]) => { shadow(ctx, x, 428, 84, 8); rect(ctx, c, x - 76, 340, 152, 60, 14); rect(ctx, '#e87a6c', x - 62, 372, 124, 26, 8); rect(ctx, c, x - 84, 362, 26, 58, 10); rect(ctx, c, x + 58, 362, 26, 58, 10); rect(ctx, '#5e3820', x - 74, 418, 8, 9); rect(ctx, '#5e3820', x + 66, 418, 8, 9); });
    },
  },

  'shopping-mall': {
    near(g, k) {
      room(g, k, 398, ['#f6f3ee', '#ded6ca'], null, 'tile', 'marble');
      const shop = (x, y, w, h, c, name, kind) => { rect(g, c, x, y, w, 30, 2); text(g, name, x + w / 2, y + 16, 16, '#ffffff', w - 14); rect(g, '#2f3442', x, y + 30, w, h - 30); rect(g, lg(g, 0, y + 30, 0, y + h, '#fff3d6', '#f0d8b0'), x + 5, y + 34, w - 10, h - 38); for (let i = 0; i < Math.floor(w / 44); i++) { const px = x + 26 + i * 42; const t = ['#e2574c', '#3f8fd0', '#4fae7a', '#8f6ac0', '#f2b63c'][(i + kind) % 5]; if (kind % 3 === 0) { oval(g, '#e8c4a0', px, y + 52, 6, 7); path(g, t, `M${px - 12} ${y + 60} h24 l4 ${h - 90} h-32 Z`); } else if (kind % 3 === 1) { rect(g, t, px - 13, y + h - 46, 26, 30, 3); ring(g, t, 3, px, y + h - 46, 8, PI, TAU); rect(g, 'rgba(255,255,255,0.4)', px - 13, y + h - 38, 26, 4); } else { rect(g, '#2a3040', px - 16, y + h - 58, 32, 22, 2); rect(g, t, px - 13, y + h - 55, 26, 16, 1); rect(g, '#8d99a5', px - 13, y + h - 26, 26, 4); } } shine(g, x + 5, y + 34, w * 0.6, h - 38, 0.3); };
      shop(20, 70, 200, 120, '#c8283c', 'ফ্যাশন হাউস', 0); shop(240, 70, 180, 120, '#2f6fc0', 'মোবাইল জোন', 2); shop(620, 70, 320, 120, '#8f4fa0', 'ব্যাগ ও জুতা', 1);
      rect(g, lg(g, 0, 194, 0, 216, '#ffffff', '#b5b0a8'), 0, 196, W, 22); g.globalAlpha = 0.6; rect(g, '#bfe0ea', 0, 156, W, 40); g.globalAlpha = 1; rect(g, '#8d99a5', 0, 152, W, 5, 2); for (let i = 0; i < 13; i++) rect(g, '#8d99a5', i * 80, 154, 3, 42);
      shop(20, 236, 230, 162, '#1f8a55', 'আড়ং ঘর', 0); shop(720, 236, 220, 162, '#e07a1c', 'খেলনা রাজ্য', 1);
      board(g, k.sign || 'মেগা শপিং মল', 480, 34, 260, 42, '#26304a', '#ffd35a', '#f2c14e', 22);
      // Escalator
      poly(g, '#5a616d', [[340, 398], [420, 398], [640, 204], [560, 204]]); poly(g, 'rgba(190,225,238,0.7)', [[332, 382], [560, 180], [560, 206], [340, 400]]); line(g, '#1c1f28', 8, [[328, 384], [558, 180], [590, 178]], [[424, 390], [644, 196], [672, 194]]);
      if (k.extra) { potted(g, 282, 412, 1.3); potted(g, 690, 412, 1.3); }
    },
    lights(g, k) { [120, 330, 780].forEach((x) => glow(g, x, 130, 120, '255,240,200', k.night ? 0.5 : 0.2)); [130, 830].forEach((x) => glow(g, x, 310, 130, '255,240,200', k.night ? 0.6 : 0.2)); },
    live(ctx, k) { for (let i = 0; i < 13; i++) { const u = (i / 13 + k.t * 0.05) % 1; const x = 344 + u * 220; const y = 396 - u * 194; rect(ctx, '#aeb8c4', x, y - 6, 74, 5, 1); rect(ctx, '#7d8794', x, y - 1, 74, 9); } if (k.furn) { shadow(ctx, 540, 428, 70, 7); rect(ctx, '#c98a4e', 480, 396, 120, 11, 5); rect(ctx, '#8d99a5', 492, 406, 8, 22); rect(ctx, '#8d99a5', 580, 406, 8, 22); } },
  },

  'saree-dokan': {
    near(g, k) {
      room(g, k, 398, ['#fbe6c8', '#efc798'], null, 'walnut', 'wood');
      const cols = ['#c8283c', '#1f7a6a', '#8f2f7a', '#e88a2c', '#2f4f9a', '#d94a7a', '#4a8a3a', '#7a2f2a', '#f2c23c', '#3f9ab8'];
      [[20, 280], [330, 300], [660, 280]].forEach(([x, w], n) => { rect(g, '#8a5230', x, 84, w, 314, 3); for (let j = 0; j < 6; j++) { const y = 92 + j * 50; rect(g, '#4a2818', x + 7, y, w - 14, 44); for (let c = 0; c < 4; c++) for (let i = 0; i < 4; i++) { const cw = (w - 22) / 4; const col = cols[(i + j * 3 + c * 2 + n) % 10]; rect(g, col, x + 11 + c * cw, y + 33 - i * 10, cw - 5, 10, 4); rect(g, 'rgba(255,216,110,0.85)', x + 11 + c * cw + cw * 0.36, y + 33 - i * 10, 8, 10); } rect(g, '#b5743f', x + 3, y + 44, w - 6, 6, 1); } });
      board(g, k.sign || 'রূপসী শাড়ি বিতান', 480, 42, 320, 50, '#8f1f4a', '#ffe9b0', '#f2c14e', 26);
      if (k.extra) [[314, '#d94a7a', '#1f7a6a'], [645, '#e88a2c', '#8f2f7a']].forEach(([x, a, b]) => { shadow(g, x, 420, 30, 6); rect(g, '#5e3820', x - 3, 380, 6, 38); rect(g, '#5e3820', x - 16, 414, 32, 6, 3); oval(g, '#c99a74', x, 190, 13, 16); path(g, '#2a1a18', `M${x - 14} 192 Q${x - 15} 171 ${x} 171 Q${x + 15} 171 ${x + 14} 192 Q${x + 8} 180 ${x} 179 Q${x - 8} 180 ${x - 14} 192 Z`); rect(g, '#c99a74', x - 5, 203, 10, 16); [-1, 1].forEach((d) => rect(g, '#c99a74', x + d * 25 - 4, 236, 8, 66, 4)); [-1, 1].forEach((d) => rect(g, b, x + d * 24 - 6, 218, 12, 30, 5)); path(g, b, `M${x - 21} 218 h42 l-5 60 h-32 Z`); path(g, a, `M${x - 17} 276 h34 l13 118 h-60 Z`); path(g, a, `M${x + 21} 218 L${x + 8} 218 L${x - 18} 268 L${x - 17} 282 L${x + 17} 282 Z`); line(g, '#f2c14e', 3, [[x + 8, 219], [x - 18, 270]]); rect(g, '#f2c14e', x - 30, 384, 60, 8); });
    },
    lights(g, k) { [160, 480, 800].forEach((x) => lampLight(g, x, 80, 210, k.night ? 0.42 : 0.18)); },
    live(ctx, k) { if (!k.furn) return; shadow(ctx, 480, 436, 330, 9); rect(ctx, lg(ctx, 0, 386, 0, 434, '#ffffff', '#d9cdb8'), 170, 386, 620, 48, 4); [['#c8283c', 210], ['#1f7a6a', 350], ['#e88a2c', 500], ['#2f4f9a', 640]].forEach(([c, x], i) => { path(ctx, c, `M${x} 380 q50 -20 110 0 l10 30 q-60 14 -130 0 Z`); line(ctx, '#ffd86e', 4, [[x + 4, 384], [x - 6, 408]], [[x + 106, 384], [x + 116, 408]]); for (let j = 0; j < 5; j++) oval(ctx, '#ffd86e', x + 20 + j * 18, 392 + (j % 2) * 7, 2); void i; }); },
  },

  'gohona-dokan': {
    near(g, k) {
      room(g, k, 398, ['#3a1f3c', '#5a2f4a'], null, 'tile', 'marble');
      wallpaper(g, 398, 'rgba(255,214,130,0.1)');
      board(g, k.sign || 'আপন জুয়েলার্স', 480, 44, 330, 52, '#2a1230', '#ffd86e', '#e8b93c', 28);
      [[40, 260], [340, 280], [660, 260]].forEach(([x, w], n) => { rect(g, '#e8b93c', x, 96, w, 214, 6); rect(g, lg(g, 0, 102, 0, 304, '#8f1f3c', '#5a1028'), x + 6, 102, w - 12, 202, 4); for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { const cx = x + (w * (i + 0.5)) / 4; const cy = 136 + j * 96; if ((i + j + n) % 2) { path(g, '#fff4ea', `M${cx - 21} ${cy + 46} Q${cx - 20} ${cy + 8} ${cx - 7} ${cy + 4} L${cx - 6} ${cy - 16} H${cx + 6} L${cx + 7} ${cy + 4} Q${cx + 20} ${cy + 8} ${cx + 21} ${cy + 46} Z`); for (let q = 0; q <= 10; q++) { const a = (q / 10) * PI; oval(g, '#ffd35a', cx + cos(a) * 12, cy + 8 + sin(a) * 19, 2.6); } oval(g, '#e02f4a', cx, cy + 30, 3.6); } else { [0, 1, 2].forEach((q) => { ring(g, '#ffd35a', 4, cx, cy + q * 13, 14 - q); ring(g, '#fff0b0', 1.2, cx, cy + q * 13, 15 - q); }); } } shine(g, x + 6, 102, w * 0.5, 202, 0.12); });
      rect(g, '#e8b93c', 0, 326, W, 4);
      if (k.extra) { potted(g, 24, 414, 1.2); potted(g, 936, 414, 1.2); }
    },
    lights(g, k) { [170, 480, 790].forEach((x) => glow(g, x, 170, 170, '255,220,140', 0.4)); void k; },
    live(ctx, k) {
      if (k.furn) { shadow(ctx, 480, 432, 320, 9); rect(ctx, 'rgba(230,245,250,0.9)', 180, 348, 600, 44, 2); rect(ctx, '#a81f3c', 184, 376, 592, 16); for (let i = 0; i < 24; i++) { const x = 202 + i * 24; if (i % 3) { ring(ctx, '#ffd35a', 2.6, x, 372, 5.4); oval(ctx, ['#e02f4a', '#ffffff', '#3f8fe0'][i % 3], x, 366, 2.8); } else oval(ctx, '#ffd35a', x, 373, 8, 3.4); } rect(ctx, lg(ctx, 0, 392, 0, 430, '#8a5230', '#4a2414'), 174, 392, 612, 38, 3); rect(ctx, '#e8b93c', 170, 342, 620, 7, 3); shine(ctx, 260, 350, 90, 40, 0.5); shine(ctx, 590, 350, 90, 40, 0.5); }
      for (let i = 0; i < 12; i++) { const a = Math.max(0, sin(k.t * 2.2 + i * 1.9)); if (a < 0.6) continue; const x = 90 + ((i * 163) % 800); const y = 130 + ((i * 71) % 150); line(ctx, `rgba(255,250,220,${a})`, 1.6, [[x - 7 * a, y], [x + 7 * a, y]], [[x, y - 7 * a], [x, y + 7 * a]]); }
    },
  },

  bathroom: {
    near(g, k) {
      room(g, k, 398, ['#d9f0f4', '#b0dbe4'], null, 'cool', 'tile');
      inside(g, box(0, 0, W, 398), () => tiles(g, 0, 0, W, 398, 38, 'rgba(255,255,255,0.7)')); rect(g, '#3f9ab0', 0, 214, W, 15); for (let i = 0; i < 48; i++) oval(g, i % 2 ? '#ffffff' : '#ffd86e', i * 20 + 10, 221, 4);
      windowAt(g, k, 60, 66, 110, 84, { frame: '#ffffff' });
      // Basin, mirror
      rect(g, '#ffffff', 408, 78, 144, 128, 8); rect(g, lg(g, 414, 84, 546, 200, '#a9d2de', '#eef9fb', '#a5ccd8'), 416, 86, 128, 112, 4); shine(g, 420, 86, 110, 112, 0.5); rect(g, '#fffbe0', 430, 62, 100, 10, 5);
      path(g, lg(g, 0, 296, 0, 340, '#ffffff', '#c5d5dc'), 'M412 296 H548 Q544 338 510 342 H450 Q416 338 412 296 Z'); rect(g, '#e6eff2', 464, 340, 32, 58, 4); rect(g, steel(g, 474, 12), 474, 268, 12, 28, 3); rect(g, '#c5cfd6', 474, 266, 30, 8, 4);
      // Toilet and tank
      rect(g, '#ffffff', 610, 246, 78, 62, 6); rect(g, '#d2dde2', 606, 242, 86, 8, 3); rect(g, '#aab8c0', 642, 236, 14, 6, 2); path(g, lg(g, 0, 306, 0, 400, '#ffffff', '#c9d7dd'), 'M604 322 H706 Q704 356 680 366 L684 402 H632 L630 362 Q606 350 604 322 Z'); rect(g, '#eaf1f4', 600, 312, 110, 12, 6); rect(g, '#ffffff', 722, 270, 26, 20, 9); rect(g, '#f4f8fa', 727, 280, 16, 24);
      if (k.extra) { rect(g, '#aab8c0', 240, 250, 128, 5, 2); path(g, '#f48fb0', 'M250 254 H306 V336 H250 Z'); rect(g, '#ffffff', 250, 318, 56, 6); path(g, '#ffd86e', 'M314 254 H356 V318 H314 Z'); [['#e2574c', 526], ['#3f8fd0', 536]].forEach(([c, x]) => rect(g, c, x, 270, 4, 24, 2)); rect(g, '#dff2f6', 520, 282, 26, 16, 3); potted(g, 584, 412, 0.7); }
      if (k.sign) board(g, k.sign, 300, 110, 170, 34, '#3f9ab0', '#ffffff', '#ffffff', 17);
      // Shower and bath
      if (k.furn) { rect(g, steel(g, 902, 8), 902, 100, 8, 214); path(g, '#c5cfd6', 'M850 116 Q850 98 868 98 H906 V106 H872 Q860 106 860 118 Z'); oval(g, '#aab8c0', 854, 120, 22, 6); shadow(g, 836, 430, 120, 8); path(g, lg(g, 0, 330, 0, 428, '#ffffff', '#c3d3da'), 'M738 334 H934 Q932 410 900 426 H772 Q740 410 738 334 Z'); rect(g, '#ffffff', 730, 326, 212, 13, 6); }
      else { rect(g, '#5fb0d8', 820, 360, 60, 54, 6); ring(g, '#3f8ab0', 3, 850, 362, 28, PI, TAU); }
    },
    lights(g, k) { if (k.night) glow(g, 480, 66, 260, '250,255,240', 0.5); },
    live(ctx, k) { if (!k.furn) return; for (let i = 0; i < 16; i++) { const y = 126 + ((k.t * 300 + i * 53) % 196); line(ctx, 'rgba(160,215,235,0.8)', 1.6, [[838 + (i % 8) * 4.6, y], [838 + (i % 8) * 4.8, y + 13]]); } for (let i = 0; i < 16; i++) { const r = 8 + (i % 4) * 3; oval(ctx, 'rgba(255,255,255,0.95)', 752 + i * 11.6, 327 - (i % 3) * 5, r); ring(ctx, 'rgba(130,190,215,0.5)', 1, 752 + i * 11.6, 327 - (i % 3) * 5, r); } for (let i = 0; i < 5; i++) { const u = (k.t * 0.16 + i / 5) % 1; ring(ctx, `rgba(120,190,220,${0.7 * (1 - u)})`, 1.4, 770 + i * 34 + sin(k.t + i) * 8, 310 - u * 130, 4 + (i % 3) * 2); } },
  },

  'kids-room': {
    near(g, k) {
      room(g, k, 398, ['#bfe6fa', '#fbe6f0'], 'white', 'wood', 'wood', 70);
      [[120, 80], [350, 60], [620, 92], [850, 66]].forEach(([x, y]) => [[0, 0, 30, 14], [-22, 5, 18, 10], [22, 5, 20, 10], [4, -9, 18, 12]].forEach(([a, b, w, h]) => oval(g, 'rgba(255,255,255,0.9)', x + a, y + b, w, h)));
      ['#ff7a7a', '#ffb85a', '#ffe66a', '#7ad48a', '#6ab8f0', '#b08af0'].forEach((c, i) => ring(g, c, 9, 480, 236, 118 - i * 9, PI, TAU));
      windowAt(g, k, 690, 96, 150, 142, { frame: '#ffffff', curtain: '#ffb0c8' }); sunPatch(g, k, 690, 408, 140);
      paintBed(g, 30, 420, 230, { quilt: ['#ff9ac0', '#5fb8f0'] });
      // Toy shelf
      rect(g, '#ffffff', 296, 292, 176, 108, 4); [0, 1].forEach((j) => [0, 1, 2].forEach((i) => { const x = 302 + i * 56; const y = 298 + j * 50; rect(g, ['#ffd86e', '#8fd8f0', '#ffb0c8', '#a5e0a0', '#d0b8f8', '#ffc49a'][i + j * 3], x, y, 52, 44, 3); if ((i + j) % 3 === 0) { oval(g, '#e2574c', x + 26, y + 29, 14); path(g, '#ffffff', `M${x + 12} ${y + 29} q14 -8 28 0 q-14 8 -28 0 Z`); } else if ((i + j) % 3 === 1) { rect(g, '#3f8fd0', x + 8, y + 23, 36, 14, 4); rect(g, '#3f8fd0', x + 16, y + 14, 20, 12, 4); [16, 36].forEach((d) => oval(g, '#2a2a36', x + d, y + 38, 5)); } else [['#e2574c', 8], ['#4fae7a', 21], ['#f2b63c', 34]].forEach(([c, d], n) => rect(g, c, x + d - 1, y + 28 - n * 0, 12, 14, 1)); }));
      if (k.extra) { // Teddy, blocks, alphabet
        shadow(g, 540, 424, 34, 6); oval(g, '#b5743f', 540, 396, 25, 27); oval(g, '#e0b080', 540, 400, 15, 18); oval(g, '#b5743f', 540, 356, 21); [522, 558].forEach((x) => { oval(g, '#b5743f', x, 340, 8.4); oval(g, '#e0b080', x, 340, 4.6); }); oval(g, '#e0b080', 540, 362, 10, 8); oval(g, '#2a1a14', 540, 358, 3.6, 2.6); [532, 548].forEach((x) => oval(g, '#2a1a14', x, 351, 2.4)); [[518, 392, 0.5], [562, 392, -0.5], [526, 420, 0.2], [554, 420, -0.2]].forEach(([x, y, a]) => oval(g, '#a5652f', x, y, 9, 13, a)); path(g, '#e2574c', 'M530 374 l10 5 l10 -5 v11 l-10 -5 l-10 5 Z');
        [['অ', 612, 424, '#e2574c'], ['আ', 640, 424, '#3f8fd0'], ['ক', 626, 397, '#4fae7a']].forEach(([s, x, y, c]) => { rect(g, c, x - 13, y - 26, 26, 26, 3); rect(g, 'rgba(255,255,255,0.85)', x - 9, y - 22, 18, 18, 2); text(g, s, x, y - 12, 14, c); });
      }
      paintRug(g, 520, 476, 210, 34, '#ffd86e', '#ff8ab0');
      text(g, k.sign || 'আমার রাজ্য', 480, 260, 24, '#d94a8a', 240);
    },
    lights(g, k) { if (k.night) lampLight(g, 260, 180, 260, 0.45); },
    live(ctx, k) { line(ctx, '#c9a0d0', 1.6, [[150, 0], [150, 74]]); for (let i = 0; i < 5; i++) { const a = k.t * 0.5 + (i * TAU) / 5; const x = 150 + cos(a) * 46; const y = 112 + sin(a) * 8 + (i % 2) * 14; line(ctx, '#c9a0d0', 1.2, [[150, 74], [x, y - 10]]); ctx.fillStyle = ['#ffd23c', '#ff8ab0', '#6ab8f0', '#7ad48a', '#b08af0'][i]; ctx.beginPath(); for (let j = 0; j < 10; j++) { const r = j % 2 ? 4.4 : 10; ctx.lineTo(x + cos(j * 0.628 - PI / 2) * r, y + sin(j * 0.628 - PI / 2) * r); } ctx.fill(); } if (k.furn) { const r = sin(k.t * 1.6) * 0.07; ctx.save(); ctx.translate(880, 424); shadow(ctx, 0, 2, 46, 6); ctx.rotate(r); ctx.strokeStyle = '#c8503c'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(0, -84, 86, PI * 0.27, PI * 0.73); ctx.stroke(); rect(ctx, '#a5652f', -26, -40, 7, 34); rect(ctx, '#a5652f', 18, -40, 7, 34); path(ctx, '#e0a05c', 'M-34 -38 Q-34 -64 -8 -62 L14 -62 L24 -96 Q40 -104 50 -84 L38 -80 L34 -46 Q30 -34 18 -36 Z'); path(ctx, '#7a3a1c', 'M14 -62 L22 -98 L30 -98 L22 -58 Z M-34 -52 q-12 8 -8 28 q8 -8 10 -18 Z'); oval(ctx, '#2a1a14', 36, -88, 2.2); rect(ctx, '#e2574c', -14, -66, 24, 9, 4); ctx.restore(); } },
  },

  'khabar-ghor': {
    near(g, k) {
      room(g, k, 398, ['#fbeed2', '#ecd0a0'], 'wood', 'wood', 'wood', 96);
      windowAt(g, k, 60, 80, 170, 170, { frame: '#ffffff', curtain: '#e88a5c' }); sunPatch(g, k, 80, 408, 160);
      frame(g, 390, 70, 180, 110, '#8a5230', (x, y, w, h) => landscape(g, x, y, w, h)); [[300, 104], [334, 150], [624, 104], [660, 150]].forEach(([x, y], i) => { oval(g, ['#3f8fb0', '#e2574c'][i % 2], x, y, 21); oval(g, '#fff8ea', x, y, 15); oval(g, ['#3f8fb0', '#e2574c'][i % 2], x, y, 6); });
      // China cabinet and fridge
      rect(g, lg(g, 0, 90, 0, 398, '#a8683c', '#6d3f20'), 712, 92, 150, 306, 4); [0, 1].forEach((i) => { rect(g, '#f6e6c8', 720 + i * 70, 102, 64, 170, 2); for (let j = 0; j < 3; j++) { rect(g, '#8a5230', 720 + i * 70, 154 + j * 56, 64, 4); [0, 1].forEach((n) => { oval(g, ['#3f8fb0', '#e2574c', '#4fae7a'][(j + n) % 3], 737 + i * 70 + n * 30, 138 + j * 56, 13); oval(g, '#ffffff', 737 + i * 70 + n * 30, 138 + j * 56, 9); }); } shine(g, 720 + i * 70, 102, 64, 170, 0.35); rect(g, 'rgba(40,14,6,0.3)', 722 + i * 70, 286, 60, 100, 2); oval(g, '#f2c14e', i ? 798 : 776, 334, 3); });
      rect(g, lg(g, 872, 0, 952, 0, '#dfe8ee', '#ffffff', '#b9c8d2'), 874, 150, 78, 250, 6); rect(g, '#a9b8c2', 874, 232, 78, 3); rect(g, '#8494a0', 882, 180, 5, 40, 2); rect(g, '#8494a0', 882, 246, 5, 50, 2);
      if (k.extra) potted(g, 270, 412, 1.4); if (k.sign) board(g, k.sign, 480, 214, 200, 32, '#8a5230', '#fff3d6', '#f2c14e', 17); lightSwitch(g, 690, 250);
    },
    lights(g, k) { if (k.night) lampLight(g, 480, 160, 330, 0.5); },
    live(ctx, k) {
      hangingLamp(ctx, 480, 20, '#e88a2c');
      if (!k.furn) return;
      [336, 624].forEach((x) => drawProChair(ctx, x, 416, { facing: x < 480 ? 'right' : 'left', woodCol: '#6d3f20', cushionCol: '#c8503c' }));
      shadow(ctx, 480, 428, 130, 9); rect(ctx, '#6d3f20', 392, 372, 10, 56); rect(ctx, '#6d3f20', 558, 372, 10, 56); path(ctx, lg(ctx, 0, 356, 0, 396, '#fff6e6', '#e6cba4'), 'M366 358 H594 L600 392 Q588 398 576 390 Q560 398 544 390 Q528 398 512 390 Q496 398 480 390 Q464 398 448 390 Q432 398 416 390 Q400 398 384 390 Q372 398 360 392 Z'); rect(ctx, '#c8503c', 364, 380, 232, 3);
      // Rice, curry, fish
      const bowl = (x, r, c, top) => { path(ctx, c, `M${x - r} 346 H${x + r} Q${x + r * 0.7} 361 ${x} 361 Q${x - r * 0.7} 361 ${x - r} 346 Z`); oval(ctx, top, x, 346, r, r * 0.26); };
      bowl(480, 30, '#e8edf0', '#ffffff'); path(ctx, '#ffffff', 'M454 345 Q480 316 506 345 Z'); bowl(424, 20, '#3f8fb0', '#d9702c'); bowl(538, 21, '#c8503c', '#e8b83c'); [[384, 353], [576, 353]].forEach(([x, y]) => { oval(ctx, '#ffffff', x, y, 15, 4); oval(ctx, '#c5d3da', x, y, 9, 2.2); }); smoke3(ctx, 480, 326, k.t); smoke3(ctx, 424, 340, k.t + 1);
      ceilingFan(ctx, 250, 8, k.t, ['#6b4a34', '#9a7050']);
    },
  },

  'podcast-studio': {
    near(g, k) {
      room(g, k, 398, ['#2a2440', '#3a2f58'], null, 'dark', 'wood');
      const r = rng(6); for (let j = 0; j < 5; j++) for (let i = 0; i < 12; i++) { const c = ['#3f3566', '#4a3f78', '#352c58'][Math.floor(r() * 3)]; const x = i * 80; const y = 40 + j * 70; rect(g, c, x + 2, y + 2, 76, 66, 2); for (let n = 0; n < 4; n++) rect(g, (i + j) % 2 ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.06)', (i + j) % 2 ? x + 8 + n * 18 : x + 5, (i + j) % 2 ? y + 4 : y + 8 + n * 16, (i + j) % 2 ? 9 : 70, (i + j) % 2 ? 62 : 7, 1); }
      rect(g, 'rgba(12,8,30,0.6)', 270, 76, 420, 130, 14); text(g, k.sign || 'আড্ডা পডকাস্ট', 480, 142, 42, '#ffe27a', 380); g.strokeStyle = '#ff5a8a'; g.lineWidth = 4; g.beginPath(); g.roundRect(278, 84, 404, 114, 12); g.stroke();
      shelf(g, 40, 398, 130, 190, 3, 5, ['#6a5a9a', '#3a2f58']); if (k.extra) { potted(g, 820, 412, 1.5); rect(g, '#14101f', 868, 236, 60, 164, 5); [276, 346].forEach((y, i) => { oval(g, '#3a3450', 898, y, i ? 23 : 17); oval(g, '#0c0a14', 898, y, i ? 15 : 10); }); }
      paintRug(g, 480, 470, 320, 40, '#5a3f8a', '#ff5a8a');
    },
    lights(g) { glow(g, 480, 140, 300, '255,110,170', 0.4); glow(g, 60, 60, 260, '80,130,255', 0.35); glow(g, 900, 60, 260, '255,120,80', 0.3); },
    live(ctx, k) {
      const on = sin(k.t * 3) > -0.4; rect(ctx, '#14101f', 742, 90, 104, 40, 5); rect(ctx, on ? '#ff3c4c' : '#5a1a24', 748, 96, 92, 28, 3); text(ctx, 'অন এয়ার', 794, 111, 15, '#ffffff', 86); if (on) glow(ctx, 794, 110, 64, '255,60,80', 0.4);
      if (!k.furn) return; [300, 660].forEach((x, i) => drawProChair(ctx, x, 420, { facing: i ? 'left' : 'right', modern: true, woodCol: '#4a4468', cushionCol: '#ff5a8a' }));
      shadow(ctx, 480, 432, 130, 9); rect(ctx, '#5a3a28', 384, 374, 192, 13, 5); rect(ctx, '#2a2036', 470, 386, 20, 42); rect(ctx, '#2a2036', 436, 426, 88, 7, 3);
      [[420, 1], [540, -1]].forEach(([x, d]) => { line(ctx, '#aab0c0', 4, [[x, 374], [x + d * 4, 334], [x - d * 20, 306]]); rect(ctx, '#1c1828', x - d * 26 - 9, 282, 18, 34, 8); rect(ctx, '#8d94a8', x - d * 26 - 9, 286, 18, 13, 5); });
      rect(ctx, '#d9dee8', 448, 350, 64, 24, 3); for (let i = 0; i < 9; i++) { const h = 3 + Math.abs(sin(k.t * 8 + i * 1.7)) * 13; rect(ctx, i > 6 ? '#ff5a5a' : '#3fae7a', 453 + i * 6.2, 370 - h, 4, h); }
    },
  },

  jadughor: {
    near(g, k) {
      room(g, k, 398, ['#e8dcc4', '#c9b48c'], null, 'tile', 'marble');
      rect(g, '#7a4a2a', 0, 384, W, 14); [0, 316, 644, 960].forEach((x) => { rect(g, lg(g, x - 22, 0, x + 22, 0, '#c9b896', '#fbf4e4', '#b8a582'), x - 20, 36, 40, 362); rect(g, '#d9c8a4', x - 28, 36, 56, 14, 2); rect(g, '#d9c8a4', x - 28, 380, 56, 18, 2); }); rect(g, '#b8a582', 0, 0, W, 36); rect(g, '#f2e6cc', 0, 34, W, 5);
      frame(g, 52, 92, 200, 130, '#b98a2c', (x, y, w, h) => landscape(g, x, y, w, h));
      frame(g, 724, 84, 150, 176, '#b98a2c', (x, y, w, h) => { rect(g, lg(g, 0, y, 0, y + h, '#5a3a2a', '#2a1a14'), x, y, w, h); oval(g, '#d9a070', x + w / 2, y + 62, 23, 28); path(g, '#c8283c', `M${x + w / 2 - 34} ${y + 46} Q${x + w / 2} ${y - 6} ${x + w / 2 + 34} ${y + 46} Q${x + w / 2} ${y + 28} ${x + w / 2 - 34} ${y + 46} Z`); path(g, '#7a4a1c', `M${x + w / 2 - 18} ${y + 74} q18 -8 36 0 q-18 12 -36 0 Z`); path(g, '#8f2f4a', `M${x + 14} ${y + h} Q${x + 22} ${y + 100} ${x + w / 2} ${y + 92} Q${x + w - 22} ${y + 100} ${x + w - 14} ${y + h} Z`); for (let i = 0; i < 9; i++) oval(g, '#f2c14e', x + w / 2 - 24 + i * 6, y + 104 + sin((i / 8) * PI) * 15, 3); });
      board(g, k.sign || 'জাতীয় জাদুঘর', 480, 66, 240, 42, '#5a2f1c', '#ffe9b0', '#b98a2c', 23);
      // Dinosaur skeleton on a plinth
      rect(g, lg(g, 0, 372, 0, 408, '#a87a4c', '#6d4a2a'), 346, 374, 268, 34, 2); const B = '#fbf4de'; const L = (w, ...p) => { g.lineCap = 'round'; g.lineJoin = 'round'; line(g, '#9a8a64', w + 2, ...p); line(g, B, w, ...p); };
      L(6, [[356, 236], [400, 268], [450, 262], [500, 244], [538, 206], [556, 160]]); for (let i = 0; i < 9; i++) { const x = 424 + i * 11; L(3.4, [[x, 262 - i * 1.6], [x - 7, 288 - i], [x + 3, 306 - i * 2]]); } L(7, [[428, 266], [446, 318], [424, 344], [436, 372]], [[452, 264], [478, 316], [462, 344], [480, 372]]); L(4, [[512, 238], [530, 262], [522, 280]]); path(g, '#9a8a64', 'M544 170 Q540 134 566 130 L612 146 L610 158 L578 162 L604 168 L600 176 L560 176 Z'); path(g, B, 'M547 168 Q543 137 567 133 L608 148 L606 155 L570 160 L598 170 L597 173 L562 173 Z'); oval(g, '#4a3a2a', 568, 145, 5); for (let i = 0; i < 6; i++) poly(g, '#ffffff', [[580 + i * 5, 157], [584 + i * 5, 156], [582 + i * 5, 163]]);
      if (k.extra) [[150, 0], [810, 1]].forEach(([x, n]) => { shadow(g, x, 418, 54, 7); rect(g, '#6d4a2a', x - 42, 346, 84, 70, 2); rect(g, 'rgba(205,234,242,0.55)', x - 40, 270, 80, 76); if (n) { path(g, lg(g, x - 20, 0, x + 20, 0, '#b8622c', '#f0a868', '#a5521f'), `M${x - 8} 292 h16 q22 24 4 52 h-24 q-18 -28 4 -52 Z`); rect(g, '#5a2f1c', x - 14, 314, 28, 4); } else { rect(g, '#b98a2c', x - 4, 296, 8, 46); poly(g, '#d9dee6', [[x - 5, 300], [x, 276], [x + 5, 300]]); rect(g, '#b98a2c', x - 16, 300, 32, 6, 2); } g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 2; g.strokeRect(x - 40, 270, 80, 76); shine(g, x - 40, 270, 80, 76, 0.4); });
    },
    lights(g, k) { [152, 480, 800].forEach((x) => glow(g, x, 170, 170, '255,232,180', k.night ? 0.5 : 0.24)); },
    live(ctx, k) { if (!k.furn) return; [250, 370, 590, 710].forEach((x) => { shadow(ctx, x, 438, 15, 4); oval(ctx, '#a8812c', x, 436, 13, 4); rect(ctx, '#d9a83c', x - 2.6, 382, 5, 54); oval(ctx, '#ffd86e', x, 380, 5.4); }); ctx.strokeStyle = '#a81f34'; ctx.lineWidth = 5; ctx.beginPath(); [[250, 370], [590, 710]].forEach(([a, b]) => { ctx.moveTo(a, 388); ctx.quadraticCurveTo((a + b) / 2, 414, b, 388); }); ctx.stroke(); },
  },

  guha: {
    near(g, k) {
      const r = rng(31);
      rect(g, lg(g, 0, 0, 0, H, '#3a3448', '#5a4c58', '#4a3e48'), 0, 0, W, H);
      for (let i = 0; i < 90; i++) { const x = r() * W; const y = r() * 400; const w = 40 + r() * 90; poly(g, ['rgba(255,230,210,0.05)', 'rgba(10,6,24,0.2)', 'rgba(130,110,130,0.13)'][i % 3], [[x, y], [x + w * 0.7, y - 14], [x + w, y + 24], [x + w * 0.5, y + 46], [x - 12, y + 26]]); }
      // Mouth of the cave with the outside light
      const m = 'M356 330 Q340 210 396 150 Q440 96 500 104 Q574 100 604 170 Q640 236 612 330 Z'; path(g, '#241c30', 'M340 336 Q322 200 384 136 Q440 80 506 90 Q592 88 620 164 Q658 236 628 336 Z');
      const sky = { day: ['#7fc4f0', '#e6f6fa'], sunset: ['#e8704c', '#ffe0a0'], night: ['#101a40', '#40588f'] }[k.tod]; inside(g, m, () => { rect(g, lg(g, 0, 90, 0, 330, ...sky), 330, 80, 320, 260); if (k.night) { oval(g, '#fbf4d4', 530, 150, 16); for (let i = 0; i < 20; i++) oval(g, '#ffffff', 360 + r() * 240, 110 + r() * 120, 1); } treeline(g, 312, 40, k.night ? 'deep' : 'green', 5, 330, 650); rect(g, k.night ? '#1c3a30' : '#7fb85a', 330, 306, 320, 30); });
      path(g, lg(g, 0, 330, 0, H, '#7a6864', '#4a3e44', '#2f2632'), 'M0 380 Q200 350 340 336 L630 334 Q780 352 960 384 V540 H0 Z');
      inside(g, 'M0 380 Q200 350 340 336 L630 334 Q780 352 960 384 V540 H0 Z', () => { paintGround(g, 380, 'dirt', 'day'); path(g, k.night ? 'rgba(130,160,230,0.16)' : 'rgba(255,240,200,0.24)', 'M360 336 H616 L720 540 H260 Z'); });
      // Stalactites and stalagmites
      for (let i = 0; i < 26; i++) { const x = i * 38 + r() * 20; const h = 30 + r() * (x > 330 && x < 640 ? 46 : 130); const w = 13 + r() * 13; poly(g, lg(g, x - w, 0, x + w, 0, '#2a2236', '#7f6f7c', '#33293e'), [[x - w, -4], [x + w, -4], [x + 2, h]]); } [[60, 408, 90, 22], [110, 414, 54, 15], [860, 410, 104, 25], [918, 418, 66, 18], [800, 402, 40, 12], [220, 398, 46, 13]].forEach(([x, y, h, w]) => { shadow(g, x, y, w * 1.5, 5, 0.4); poly(g, lg(g, x - w, 0, x + w, 0, '#3a3044', '#94828a', '#3a3044'), [[x - w, y], [x + 1, y - h], [x + w, y]]); });
      if (k.extra) { [[150, 400, '#6ae0ff'], [178, 408, '#6ae0ff'], [770, 396, '#c88aff'], [748, 404, '#c88aff'], [680, 384, '#8affb8']].forEach(([x, y, c]) => { [[-9, 24, -0.3], [0, 38, 0], [9, 26, 0.3]].forEach(([d, h, a]) => { g.save(); g.translate(x + d, y); g.rotate(a); poly(g, c, [[-5, 0], [-5, -h], [0, -h - 9], [5, -h], [5, 0]]); poly(g, 'rgba(255,255,255,0.5)', [[-5, 0], [-5, -h], [0, -h - 9], [-1, 0]]); g.restore(); }); }); [[24, 250], [70, 236], [118, 262]].forEach(([x, y], i) => { line(g, 'rgba(230,140,80,0.7)', 3, [[x, y], [x + 4, y + 20], [x - 4, y + 36]], [[x + 4, y + 20], [x + 12, y + 36]], [[x - 9, y + 10], [x + 14, y + (i % 2 ? 6 : 12)]]); oval(g, 'rgba(230,140,80,0.7)', x, y - 5, 4.6); }); }
      if (k.sign) text(g, k.sign, 770, 250, 24, 'rgba(240,190,130,0.8)', 200);
    },
    lights(g, k) { if (k.extra) [[164, 380, '106,224,255'], [760, 376, '200,138,255'], [680, 364, '138,255,184']].forEach(([x, y, c]) => glow(g, x, y, 90, c, 0.5)); if (!k.night) glow(g, 484, 240, 240, '255,246,214', 0.3); },
    live(ctx, k) { if (k.furn) { shadow(ctx, 480, 424, 46, 7); for (let i = 0; i < 9; i++) oval(ctx, '#6d6068', 446 + i * 8.6, 422 + (i % 2) * 4, 8, 6); line(ctx, '#7a4a28', 8, [[456, 420], [502, 404]], [[504, 420], [458, 404]]); const f = sin(k.t * 11) * 4; glow(ctx, 480, 392, 150, '255,150,60', 0.45 + sin(k.t * 7) * 0.05); path(ctx, '#ff7a2c', `M456 414 Q452 386 ${472 + f} 366 Q${478} 378 ${486 - f} 358 Q508 384 504 414 Z`); path(ctx, '#ffd35a', `M466 414 Q464 396 ${479 + f} 380 Q496 398 494 414 Z`); } if (k.wild) for (let i = 0; i < 4; i++) { const x = 200 + ((k.t * (40 + i * 9) + i * 190) % 640); const y = 110 + sin(k.t * 2 + i * 2) * 24 + i * 8; const w = Math.abs(sin(k.t * 13 + i)) * 9; path(ctx, '#120c1c', `M${x} ${y} Q${x - 9} ${y - w} ${x - 18} ${y - 4} Q${x - 10} ${y + 1} ${x} ${y + 6} Q${x + 10} ${y + 1} ${x + 18} ${y - 4} Q${x + 9} ${y - w} ${x} ${y} Z`); } },
  },

  mohakashjan: {
    near(g, k) {
      rect(g, lg(g, 0, 0, 0, 398, '#c9d5e2', '#8d9db2'), 0, 0, W, 398);
      for (let i = 0; i < 9; i++) { rect(g, 'rgba(40,60,90,0.2)', i * 120, 0, 3, 398); rect(g, 'rgba(255,255,255,0.4)', i * 120 + 3, 0, 1.6, 398); } [[0, 0, W, 34], [0, 292, W, 12]].forEach(([x, y, w, h]) => rect(g, lg(g, 0, y, 0, y + h, '#5a6b85', '#3a4860'), x, y, w, h)); for (let i = 0; i < 18; i++) rect(g, i % 3 ? '#4fe0ff' : '#ffb43c', 14 + i * 54, 14, 34, 6, 3);
      // Big window rim (space is painted live)
      g.save(); g.beginPath(); g.roundRect(222, 58, 516, 222, 96); g.fillStyle = '#3a4860'; g.fill(); g.restore(); g.strokeStyle = '#e6eef6'; g.lineWidth = 5; g.beginPath(); g.roundRect(226, 62, 508, 214, 92); g.stroke();
      // Side panels and doors
      const panel = (x) => { rect(g, '#2c3850', x, 78, 156, 190, 10); rect(g, '#141c2e', x + 10, 88, 136, 84, 5); for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) rect(g, ['#4fe0ff', '#ff6a7a', '#ffd23c', '#6af0a0'][(i * 3 + j) % 4], x + 14 + i * 22, 184 + j * 20, 15, 11, 3); }; panel(36); panel(768);
      rect(g, lg(g, 0, 398, 0, H, '#6d7d96', '#3a465c'), 0, 398, W, 142); for (let j = 0; j < 4; j++) rect(g, 'rgba(20,30,50,0.3)', 0, 398 + j * j * 13 + 6, W, 2); for (let i = -6; i <= 6; i++) line(g, 'rgba(20,30,50,0.26)', 2, [[480 + i * 74, 398], [480 + i * 130, 540]]); rect(g, '#4fe0ff', 0, 394, W, 4);
      rect(g, lg(g, 0, 304, 0, 398, '#9fb0c6', '#6d7d96'), 0, 304, W, 90); for (let i = 0; i < 8; i++) { rect(g, '#5a6b85', 14 + i * 120, 316, 92, 64, 6); rect(g, '#7f90a8', 18 + i * 120, 320, 84, 56, 5); }
      board(g, k.sign || 'মহাকাশযান বঙ্গ-১', 480, 340, 230, 36, '#141c2e', '#4fe0ff', '#e6eef6', 19);
    },
    lights(g) { glow(g, 114, 130, 150, '80,224,255', 0.25); glow(g, 846, 130, 150, '80,224,255', 0.25); },
    live(ctx, k) {
      ctx.save(); ctx.beginPath(); ctx.roundRect(234, 70, 492, 198, 84); ctx.clip(); rect(ctx, lg(ctx, 0, 70, 0, 268, '#050818', '#141a40'), 230, 66, 500, 206); glow(ctx, 330, 210, 170, '150,70,220', 0.4); glow(ctx, 640, 110, 150, '40,120,230', 0.4);
      for (let i = 0; i < 70; i++) { const u = (i * 0.137 + k.t * (0.05 + (i % 5) * 0.012)) % 1; const a = i * 2.399; const r = u * u * 330; const l = 2 + u * 12; const x = 480 + cos(a) * r; const y = 165 + sin(a) * r * 0.7; line(ctx, `rgba(255,255,255,${0.25 + u * 0.7})`, 0.7 + u * 1.4, [[x, y], [x + cos(a) * l, y + sin(a) * l * 0.7]]); }
      const px = 610 - ((k.t * 2) % 60); oval(ctx, lg(ctx, px - 40, 80, px + 40, 170, '#ffc48a', '#d0603c', '#5a1c3a'), px, 134, 40); ctx.save(); ctx.translate(px, 134); ctx.rotate(-0.3); ctx.strokeStyle = 'rgba(255,224,170,0.8)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(0, 0, 64, 13, 0, 0.1, PI - 0.1); ctx.stroke(); ctx.restore(); shine(ctx, 280, 70, 300, 200, 0.07); ctx.restore();
      [36, 768].forEach((x, n) => { ctx.strokeStyle = '#4fe0ff'; ctx.lineWidth = 1.6; ctx.beginPath(); if (n) { const a = k.t * 2; ctx.arc(x + 78, 130, 34, 0, TAU); ctx.moveTo(x + 97, 130); ctx.arc(x + 78, 130, 19, 0, TAU); ctx.moveTo(x + 78, 130); ctx.lineTo(x + 78 + cos(a) * 34, 130 + sin(a) * 34); } else for (let i = 0; i <= 60; i++) ctx.lineTo(x + 18 + i * 2, 130 + sin(i * 0.3 + k.t * 5) * 18 * sin(i * 0.05)); ctx.stroke(); });
      if (!k.furn) return; shadow(ctx, 480, 432, 180, 9); path(ctx, lg(ctx, 0, 364, 0, 432, '#dfe8f2', '#7f90a8'), 'M330 374 H630 L654 432 H306 Z'); path(ctx, '#2c3850', 'M344 366 H616 L632 388 H328 Z'); for (let i = 0; i < 15; i++) oval(ctx, sin(k.t * 4 + i * 1.9) > 0 ? ['#4fe0ff', '#ff6a7a', '#ffd23c', '#6af0a0'][i % 4] : '#4a5a74', 352 + i * 18.4, 378, 5, 3.4);
    },
  },

  gudam: {
    near(g, k) {
      room(g, k, 398, ['#b9c0c6', '#8d959e'], null, 'cool', 'concrete');
      for (let i = 0; i < 48; i++) rect(g, i % 2 ? 'rgba(30,40,50,0.1)' : 'rgba(255,255,255,0.1)', i * 20, 0, 10, 398); [0, 240, 480, 720, 950].forEach((x) => rect(g, '#5f6b77', x - 5, 0, 12, 398)); line(g, '#5f6b77', 9, [[0, 30], [W, 30]]); for (let i = 0; i < 16; i++) line(g, '#5f6b77', 3, [[i * 60, 30], [i * 60 + 30, 2], [i * 60 + 60, 30]]);
      windowAt(g, k, 392, 58, 176, 60, { frame: '#5f6b77', cols: 3 });
      const col = ['#c99a5c', '#b8864a', '#d9ae72']; const boxAt = (x, y, w, h, i) => { rect(g, lg(g, 0, y - h, 0, y, col[i % 3], '#94683a'), x, y - h, w, h, 1); rect(g, 'rgba(255,240,210,0.7)', x + w * 0.42, y - h, w * 0.16, h); rect(g, 'rgba(50,24,6,0.3)', x, y - 2, w, 2); rect(g, 'rgba(50,24,6,0.3)', x + w - 2, y - h, 2, h); if (i % 2) { line(g, '#8a3a24', 2, [[x + 8, y - 8], [x + 8, y - 20], [x + 4, y - 15]], [[x + 8, y - 20], [x + 12, y - 15]]); } };
      [[24, 290], [646, 290]].forEach(([x, w], n) => { [0, 1, 2].forEach((j) => { const y = 206 + j * 92; for (let i = 0; i < 5; i++) boxAt(x + 14 + i * 54, y, 50, 34 + ((i * 17 + j * 11 + n * 7) % 34), i + j + n); rect(g, '#e07a1c', x, y, w, 9, 1); }); [x, x + w - 8].forEach((px) => { rect(g, '#2f5fa0', px, 118, 9, 284); for (let q = 0; q < 14; q++) oval(g, '#1c3a6a', px + 4.5, 130 + q * 20, 2); }); });
      // Roller door
      rect(g, '#5f6b77', 352, 142, 256, 258, 2); for (let i = 0; i < 26; i++) rect(g, lg(g, 0, 150 + i * 9.6, 0, 160 + i * 9.6, '#e6ebef', '#a5b0ba'), 360, 150 + i * 9.6, 240, 9); rect(g, '#f2c23c', 360, 386, 240, 12); inside(g, box(360, 386, 240, 12), () => { for (let i = 0; i < 12; i++) poly(g, '#22242c', [[356 + i * 24, 398], [366 + i * 24, 398], [378 + i * 24, 386], [368 + i * 24, 386]]); }); board(g, k.sign || 'গুদাম নং ৭', 480, 196, 170, 38, '#c8283c', '#ffffff', '#f2c23c', 20);
      if (k.extra) { [[90, 432], [148, 432], [118, 390]].forEach(([x, y], i) => boxAt(x - 28, y, 58, 42, i)); shadow(g, 850, 432, 36, 6); rect(g, lg(g, 822, 0, 878, 0, '#1f4f8f', '#5a9ad8', '#1c447a'), 824, 356, 52, 74, 5); [374, 404].forEach((y) => rect(g, '#1c3a6a', 822, y, 56, 5, 2)); }
    },
    lights(g, k) { [240, 720].forEach((x) => glow(g, x, 80, 230, '255,236,190', k.night ? 0.5 : 0.16)); },
    live(ctx, k) {
      [240, 720].forEach((x) => { const s = sin(k.t * 0.9 + x) * 2; line(ctx, '#33383f', 2, [[x, 30], [x + s, 66]]); path(ctx, '#2f6f55', `M${x - 24 + s} 84 Q${x - 18 + s} 66 ${x + s} 66 Q${x + 18 + s} 66 ${x + 24 + s} 84 Z`); oval(ctx, '#fff3c0', x + s, 85, 10, 5); });
      if (!k.furn) return; // Forklift
      const x = 690; shadow(ctx, x, 436, 90, 9); rect(ctx, '#f2b61c', x - 36, 378, 92, 42, 7); rect(ctx, '#f2b61c', x + 24, 356, 36, 30, 6); ctx.strokeStyle = '#2a2d36'; ctx.lineWidth = 6; ctx.strokeRect(x - 26, 312, 56, 66); rect(ctx, '#2a2d36', x - 10, 356, 30, 22, 4); rect(ctx, '#2a2d36', x - 52, 300, 8, 126); rect(ctx, '#5f6b77', x - 104, 422, 60, 5); [[x - 24, 17], [x + 38, 15]].forEach(([a, r]) => { oval(ctx, '#1c1e26', a, 420, r); oval(ctx, '#aeb8c4', a, 420, r * 0.45); }); rect(ctx, '#b8864a', x - 102, 376, 46, 46, 1); rect(ctx, 'rgba(255,240,210,0.7)', x - 84, 376, 9, 46);
    },
  },

  garage: {
    near(g, k) {
      room(g, k, 398, ['#d2d8de', '#a5afba'], null, 'cool', 'concrete');
      rect(g, '#2f5fa0', 0, 286, W, 112); rect(g, '#f2c23c', 0, 280, W, 7);
      board(g, k.sign || 'ভাই ভাই মোটর গ্যারেজ', 480, 40, 340, 46, '#c8283c', '#ffffff', '#f2c23c', 23);
      // Tool board
      rect(g, '#8a5a34', 50, 90, 250, 168, 3); rect(g, '#b98a50', 57, 97, 236, 154); for (let i = 0; i < 6; i++) { const x = 78 + i * 24; const h = 40 + i * 7; rect(g, steel(g, x - 4, 8), x - 4, 112, 8, h, 3); ring(g, '#aeb8c4', 5, x, 110, 7, 0.5, PI * 2 - 0.5 + 0.5); ring(g, '#8d99a5', 4, x, 114 + h, 5); } [['#c8283c', 236], ['#f2c23c', 256], ['#2f8f55', 276]].forEach(([c, x]) => { rect(g, c, x - 5, 112, 10, 34, 4); rect(g, '#aeb8c4', x - 2, 146, 4, 40); }); path(g, '#5a616d', 'M84 222 h60 v9 h-60 Z M144 214 h18 v25 h-18 Z'); path(g, '#c8283c', 'M196 212 h66 l-8 14 h-50 Z');
      // Tyres stacked and shelf
      [[700, 0], [756, 1]].forEach(([x, n]) => { shadow(g, x, 404, 34, 6); for (let j = 0; j < 4 + n; j++) { rect(g, lg(g, x - 28, 0, x + 28, 0, '#14151b', '#4a4d58', '#14151b'), x - 28, 380 - j * 24, 56, 23, 10); rect(g, 'rgba(255,255,255,0.1)', x - 24, 386 - j * 24, 48, 3, 1); } });
      rect(g, '#5a616d', 820, 110, 120, 290, 2); [168, 226, 284, 342].forEach((y, j) => { rect(g, '#2a2f3a', 826, y - 52, 108, 52); for (let i = 0; i < 4; i++) { const c = ['#c8283c', '#f2c23c', '#2f8f55', '#3f8fd0'][(i + j) % 4]; rect(g, c, 831 + i * 26, y - 36 + (i % 2) * 6, 20, 36 - (i % 2) * 6, 3); rect(g, 'rgba(255,255,255,0.6)', 831 + i * 26, y - 20, 20, 8); } rect(g, '#8d99a5', 822, y, 116, 5); }); rect(g, '#5a616d', 340, 96, 280, 184, 3); for (let i = 0; i < 18; i++) rect(g, lg(g, 0, 102 + i * 10, 0, 112 + i * 10, '#f0f3f6', '#b0bac4'), 347, 102 + i * 10, 266, 9);
      if (k.extra) { [[380, 470, 40], [640, 500, 30]].forEach(([x, y, r]) => { oval(g, 'rgba(20,20,34,0.3)', x, y, r, 7); oval(g, 'rgba(120,110,200,0.2)', x + 5, y - 1, r * 0.6, 4); }); }
    },
    lights(g, k) { tubeLight(g, k, [240, 700], 60); },
    live(ctx, k) {
      if (k.furn) { // Van on the lift
        [340, 560].forEach((x) => { rect(ctx, '#f2b61c', x - 9, 250, 18, 160, 2); rect(ctx, '#5a616d', x - 24, 404, 48, 10, 3); }); drawMicro(ctx, 450, 366, k.t, false, k.tod, 1, 0.82); rect(ctx, '#5a616d', 330, 366, 240, 9, 2); }
      const s = sin(k.t * 1.2) * 3; line(ctx, '#22242c', 2, [[660, 0], [660 + s, 90]]); path(ctx, '#f2b61c', `M${652 + s} 90 h16 l5 16 h-26 Z`); oval(ctx, '#fff3c0', 660 + s, 110, 9); glow(ctx, 660 + s, 112, 70, '255,236,180', 0.4);
    },
  },
};

function smoke3(ctx, x, y, t) { for (let i = 0; i < 3; i++) { const u = (t * 0.3 + i / 3) % 1; oval(ctx, `rgba(255,255,255,${0.35 * (1 - u)})`, x + sin(u * 6 + i) * 5, y - u * 34, 3 + u * 6); } }
