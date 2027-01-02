// Fifth set of outdoor scenes: town, festivals, old monuments and lands of fantasy.
// Same parts as scenesOutdoor.js: far, near, lights, mid, live.

import { paintBackdrop, paintGround, paintRipples, rng } from './sceneArt.js';
import {
  W, H, lg, glow, rect, poly, line, oval, path, shadow, text, board, leaves, treeline, trunk, tuft, potted,
  panelDoor, facade, facadeLamps, shopFront, streetLamp, streetLampLight, bunting, fairyLights, smoke, sailBoat,
} from './sceneKit.js';
import { drawProBench } from './furniture.js';
import { drawItem } from './items.js';
import { drawMicro } from './vehicles.js';
import { grass, dirtRoad, sunGlitter, signpost, tent, gulls, butterflies, fireflies, skyline, skylineLamps, nearPavement } from './scenesOutdoor.js';
import {
  inside, ring, arch, shine, steel, ground, bricks, bloomTree, pine, rock, hills, puff, nouka, pot, basket,
  barrel, dome, arcade, column, crowd, lightPole, speaker, truss, balloons, garlands, stool, cup, crystal,
  rose,
} from './sceneProps.js';

const TAU = Math.PI * 2;
const { sin, cos, PI, floor, abs, max } = Math;
const bench = (g, x, y, w = 130) => drawProBench(g, x, y, w, { hasBackrest: false, woodMain: '#8a5a34', woodLight: '#b77f4c' });
/** An animal of the place. */
function beast(ctx, k, id, x, y, s, flip = 1, late = 0) {
  if (!k.wild) return;
  ctx.save();
  ctx.translate(x, y);
  oval(ctx, 'rgba(24,14,40,0.24)', 0, 1, 34 * s, 5 * s);
  ctx.scale(s * flip, s);
  drawItem(ctx, id, k.t + late);
  ctx.restore();
}
/** Far bank of the street: houses and sky line. */
const town = (g, seed) => {
  skyline(g, 360, seed, '#b9cbdc', 90, 200, true);
  skyline(g, 366, seed + 5, '#98adc4', 50, 130, true);
  rect(g, lg(g, 0, 364, 0, 420, '#8fb58a', '#6f9a70'), 0, 364, W, 80);
};
const townLamps = (g, seed) => { skylineLamps(g, 360, seed, 90, 200); skylineLamps(g, 366, seed + 5, 50, 130); };
/** Road with a pavement in front. */
function road(g, y = 400) {
  rect(g, lg(g, 0, y, 0, 462, '#5b6170', '#40444f'), 0, y, W, 470 - y);
  paintGround(g, y, 'concrete', 'day', 470);
  rect(g, 'rgba(48,52,66,0.72)', 0, y, W, 470 - y);
  for (let x = 20; x < W; x += 92) rect(g, '#f2e6c0', x, y + 26, 46, 4, 1);
  nearPavement(g);
}
const paved = (g, y, cols = ['#dcd3c8', '#b9ada0']) => { rect(g, lg(g, 0, y, 0, H, ...cols), 0, y, W, H - y); paintGround(g, y, 'concrete', 'day'); };
const lawn = (g, y) => grass(g, y, H, ['#a8d870', '#68b254', '#358040']);

export const OUTDOOR5 = {
  'krishnochura-poth': {
    sun: [480, 84],
    far(g) { paintBackdrop(g, 314, 'day'); treeline(g, 326, 60, 'far', 33); grass(g, 322, H); treeline(g, 348, 24, 'deep', 34); },
    near(g, k) {
      lawn(g, 356); const cols = ['#e8322a', '#ff5a2c', '#c81f24', '#ff8a3c'];
      bloomTree(g, 120, 404, 1.16, cols, 5, 420, 4.4); bloomTree(g, 330, 388, 0.84, cols, 9, 320, 4.4); bloomTree(g, 640, 388, 0.86, cols, 13, 320, 4.4); bloomTree(g, 850, 406, 1.2, cols, 17, 420, 4.4);
      const d = 'M446 372 L514 372 Q560 440 800 540 L160 540 Q400 440 446 372 Z'; path(g, lg(g, 0, 372, 0, H, '#8a8f9c', '#5d626f'), d); inside(g, d, () => { paintGround(g, 372, 'concrete', 'day'); rect(g, 'rgba(70,74,90,0.55)', 0, 372, W, 170); for (let i = 0; i < 6; i++) { const u = i / 6; rect(g, '#f4ecd4', 480 - 2 - u * 5, 380 + u * u * 170, 4 + u * 9, 8 + u * 26); } });
      const r = rng(4); for (let i = 0; i < 420; i++) { const y = 384 + r() * 154; oval(g, cols[i % 4], r() * W, y, 1.6 + (y - 380) * 0.014, 1 + (y - 380) * 0.006, r() * 3); }
      if (k.furn) { drawProBench(g, 236, 446, 120, { woodMain: '#8a5a34', woodLight: '#b77f4c', ironFrame: true }); drawProBench(g, 742, 448, 120, { woodMain: '#8a5a34', woodLight: '#b77f4c', ironFrame: true }); } signpost(g, 590, 424, k.sign); [400, 560].forEach((x) => streetLamp(g, x, 396, 130));
    },
    lights(g, k) { if (k.night) [400, 560].forEach((x) => streetLampLight(g, x, 396, 130)); },
    live(ctx, k) { for (let i = 0; i < 26; i++) { const u = (k.t * 0.08 + i * 0.113) % 1; ctx.save(); ctx.translate((i * 71 + sin(k.t * 0.9 + i) * 26 + u * 50) % W, 180 + u * 330); ctx.rotate(k.t * 1.4 + i); oval(ctx, k.shade(['#e8322a', '#ff6a3c', '#ff8a3c'][i % 3]), 0, 0, 4.2, 2.2); ctx.restore(); } gulls(ctx, k, 4, 110); butterflies(ctx, k); fireflies(ctx, k); },
  },

  'padma-setu': {
    sun: [700, 90],
    far(g) { paintBackdrop(g, 300, 'day', false); treeline(g, 308, 22, 'far', 43); rect(g, lg(g, 0, 302, 0, H, '#b8dfe6', '#5ba6c0', '#2a7296'), 0, 304, W, 240); },
    mid(ctx, k) { sunGlitter(ctx, k, 308, 110); paintRipples(ctx, 312, 130, k.tod, k.t); sailBoat(ctx, 900 - ((k.t * 9) % 1000), 356, 0.5, k.t); },
    near(g, k) {
      // The bridge comes from the left shore and runs to the far side
      for (let i = 0; i < 7; i++) { const u = i / 6; const x = 150 + u * 760; const s = 1 - u * 0.62; const y = 268 + u * 14; rect(g, lg(g, x - 16 * s, 0, x + 16 * s, 0, '#8d949e', '#e2e6ea', '#9aa2ac'), x - 15 * s, y, 30 * s, 118 * s + 18 - u * 18); rect(g, '#c9ced4', x - 30 * s, y, 60 * s, 12 * s, 2); oval(g, 'rgba(10,50,70,0.35)', x, y + 118 * s + 18 - u * 18, 34 * s, 5 * s); }
      poly(g, lg(g, 0, 196, 0, 276, '#8fa6b8', '#56697c'), [[-10, 214], [960, 262], [960, 286], [-10, 276]]); for (let i = 0; i < 30; i++) { const a = i / 30; const b = (i + 1) / 30; const p = (u) => [u * 960, 216 + u * 47]; const q = (u) => [u * 960, 272 + u * 13]; line(g, '#dfe7ee', 3 - a * 1.6, [p(a), q(b)], [q(a), p(b)]); } poly(g, '#e6eaee', [[-10, 204], [960, 258], [960, 264], [-10, 216]]); poly(g, '#4a5664', [[-10, 272], [960, 284], [960, 289], [-10, 282]]); for (let i = 0; i < 14; i++) { const u = i / 14; line(g, '#8d98a4', 2.4 - u * 1.4, [[20 + u * 930, 206 + u * 54], [20 + u * 930, 206 + u * 54 - 42 * (1 - u * 0.65)]]); }
      path(g, lg(g, 0, 400, 0, H, '#e6d2a4', '#b9985e'), 'M0 410 Q220 398 470 424 T960 430 V540 H0 Z'); paintGround(g, 436, 'sand', 'day'); for (let i = 0; i < 26; i++) tuft(g, (i * 37) % 420, 412 + (i % 3) * 5, 0.5, 'green', i);
      if (k.extra) { nouka(g, 760, 434, 0.7); basket(g, 520, 456, 1, ['#c9dce6', '#9fb8c8']); } if (k.furn) bench(g, 240, 454); signpost(g, 400, 444, k.sign || 'পদ্মা সেতু');
    },
    lights(g, k) { if (k.night) for (let i = 0; i < 14; i++) { const u = i / 14; glow(g, 20 + u * 930, 206 + u * 54 - 42 * (1 - u * 0.65), 22 - u * 12, '255,226,150', 0.9); } },
    live(ctx, k) { for (let i = 0; i < 3; i++) { const u = ((k.t * 0.05 + i * 0.34) % 1); const s = 1 - u * 0.66; rect(ctx, k.shade(['#d8433c', '#f2c14e', '#2f7fb8'][i]), u * 960, 190 + u * 56 + (1 - s) * 7, 34 * s, 14 * s, 3); } gulls(ctx, k, 8, 120); k.tree('palm', 40, 412, 1.1); },
  },

  flyover: {
    sun: [760, 84],
    far(g) { town(g, 6); },
    near(g, k) {
      road(g, 396); facade(g, -20, 402, 170, 290, { col: '#c98a72', cols: 3, seed: 4, ground: 110 }); facade(g, 800, 402, 180, 310, { col: '#7f9fb4', cols: 3, seed: 8, ground: 110 });
      // Pillars with paintings and the raised road
      [[250, '#e0453c'], [480, '#2f8fa8'], [710, '#f2a63c']].forEach(([x, c]) => { rect(g, lg(g, x - 26, 0, x + 26, 0, '#8d939d', '#dde1e5', '#9aa1ab'), x - 26, 236, 52, 168); poly(g, '#c3c9d0', [[x - 26, 240], [x + 26, 240], [x + 74, 206], [x - 74, 206]]); rect(g, c, x - 26, 320, 52, 66); for (let i = 0; i < 5; i++) { oval(g, '#fff0c8', x, 352, 20 - i * 4, 20 - i * 4); oval(g, c, x, 352, 18 - i * 4, 18 - i * 4); } leaves(g, [[x - 18, 316, 9], [x + 2, 314, 10], [x + 18, 318, 8]], 'green', x, 50); });
      path(g, lg(g, 0, 140, 0, 212, '#d3d8dd', '#8f97a2'), 'M-10 176 Q480 138 970 176 V212 Q480 174 -10 212 Z'); path(g, '#f2f4f6', 'M-10 164 Q480 126 970 164 V178 Q480 140 -10 178 Z'); path(g, 'rgba(30,20,50,0.25)', 'M-10 210 Q480 172 970 210 V218 Q480 180 -10 218 Z'); for (let i = 0; i < 49; i++) { const x = i * 20; rect(g, '#8d949e', x, 164 - sin((x / W) * PI) * 19 - 16, 2, 17); }
      if (k.extra) { [[366, 'সামনে বাঁক'], [596, 'ফার্মগেট ↑']].forEach(([x, s]) => { rect(g, '#1f7a4a', x - 50, 230, 100, 34, 4); rect(g, '#ffffff', x - 47, 233, 94, 28, 3); rect(g, '#1f7a4a', x - 45, 235, 90, 24, 2); text(g, s, x, 248, 13, '#ffffff', 84); line(g, '#8d949e', 2, [[x - 30, 196], [x - 30, 230]], [[x + 30, 196], [x + 30, 230]]); }); } if (k.sign) board(g, k.sign, 480, 292, 180, 34, '#22304a', '#ffe08a', '#c9ced4', 16); streetLamp(g, 160, 452, 180); if (k.furn) bench(g, 890, 482);
    },
    lights(g, k) { if (k.night) { facadeLamps(g, -20, 402, 170, 290, { cols: 3, seed: 4, ground: 110 }); facadeLamps(g, 800, 402, 180, 310, { cols: 3, seed: 8, ground: 110 }); streetLampLight(g, 160, 452, 180); townLamps(g, 6); } },
    live(ctx, k) { for (let i = 0; i < 5; i++) { const d = i % 2 ? 1 : -1; const x = ((((k.t * (70 + i * 12) * d + i * 260) % 1100) + 1100) % 1100) - 70; const y = 162 - sin((x / W) * PI) * 19; rect(ctx, k.shade(['#d8433c', '#f2c14e', '#3f8fd0', '#ffffff', '#3d9a6c'][i]), x, y - 20, 56, 16, 5); rect(ctx, k.shade('#3a5468'), x + 9, y - 28, 36, 11, 4); if (k.night) glow(ctx, x + (d > 0 ? 58 : -2), y - 12, 16, '255,240,190', 0.9); } drawMicro(ctx, ((k.t * 110) % 1500) - 260, 440, k.t, true, k.tod, 1, 0.7); },
  },

  'new-market': {
    sun: [800, 80],
    far(g) { town(g, 16); },
    near(g, k) {
      paved(g, 404, ['#d9cec2', '#ab9e92']); rect(g, '#efe2cc', 0, 120, W, 290); rect(g, lg(g, 0, 120, 0, 410, 'rgba(255,255,255,0.2)', 'rgba(60,20,40,0.2)'), 0, 120, W, 290); rect(g, '#b8503c', 0, 112, W, 18); arch(g, '#b8503c', 480, 250, 210, 190); arch(g, '#efe2cc', 480, 250, 186, 176); text(g, k.sign || 'নিউ মার্কেট', 480, 150, 27, '#a83328', 160);
      [[6, 'শাড়ি ঘর', '#a8283c', 'cloth'], [164, 'বইয়ের মেলা', '#1f5f7a', 'books'], [640, 'মিষ্টি মুখ', '#b8651c', 'sweets'], [800, 'ফোন প্লাস', '#22304a', 'phone']].forEach(([x, label, sign, goods], i) => shopFront(g, x, 408, 150, 172, { label, sign, goods, awning: [['#d6433f', '#fff4e2'], ['#2f8fa8', '#fff4e2'], ['#f2a63c', '#fff4e2'], ['#3d8f62', '#fff4e2']][i] })); arch(g, '#5d3a34', 480, 408, 150, 236); for (let i = 0; i < 8; i++) { const c = ['#d9264a', '#2f9f6a', '#f2c14e', '#8a3fc0', '#1f6fa8', '#f08a2c', '#e0708f', '#3fb0a8'][i]; path(g, c, `M${412 + i * 17} ${232 + (i % 2) * 10} h15 v${100 + (i % 3) * 16} q-8 6 -15 0 Z`); } rect(g, '#a87440', 410, 228, 140, 5, 2);
      if (k.extra) { [[220, '#2f8fa8'], [700, '#c8434f']].forEach(([x, c], j) => { shadow(g, x, 462, 90, 9); rect(g, lg(g, 0, 418, 0, 460, '#c98a4e', '#8d552c'), x - 80, 428, 160, 32, 3); rect(g, c, x - 84, 420, 168, 10, 2); for (let i = 0; i < 9; i++) { if (j) { oval(g, ['#8a4a2c', '#22242e', '#d9a441'][i % 3], x - 70 + i * 17, 415, 8, 4.4); oval(g, 'rgba(255,255,255,0.3)', x - 73 + i * 17, 413, 3, 1.3); } else { oval(g, ['#f2c14e', '#e0453c', '#3d9a6c', '#8a56a8'][i % 4], x - 70 + i * 17, 416, 7, 5); ring(g, '#fff4d0', 1.4, x - 70 + i * 17, 410, 4); } } }); } potted(g, 380, 420, 1.1, '#ff6a8a'); potted(g, 580, 420, 1.1, '#ffc53c');
    },
    lights(g, k) { if (k.night) [80, 240, 480, 716, 876].forEach((x) => glow(g, x, 330, 110, '255,206,130', 0.5)); },
    live(ctx, k) { fairyLights(ctx, 0, 480, 190, 14, k.t, k.tod !== 'day'); fairyLights(ctx, 480, 960, 190, 14, k.t + 1, k.tod !== 'day'); if (k.extra) balloons(ctx, 610, 470, k.t, ['#e0453c', '#f2c14e', '#3f8fd0', '#4fae7a', '#d65fa5'], 1); },
  },

  'boi-mela': {
    sun: [780, 84],
    far(g) { paintBackdrop(g, 320, 'day', false); treeline(g, 334, 90, 'far', 57); town(g, 26); treeline(g, 372, 40, 'deep', 58); },
    near(g, k) {
      paved(g, 392, ['#d6a078', '#a87450']); for (let j = 0; j < 7; j++) for (let i = 0; i < 24; i++) rect(g, (i + j) % 2 ? 'rgba(90,30,10,0.14)' : 'rgba(255,230,200,0.14)', i * 44 - (j % 2) * 22, 398 + j * 21, 42, 19);
      [[16, 'প্রথমা', '#c8283c', '#fff3d6'], [196, 'অনন্যা', '#1f6f8f', '#fff3d6'], [618, 'আগামী', '#3d8f62', '#fff3d6'], [796, 'সময়', '#8a3f9a', '#fff3d6']].forEach(([x, name, c, f], j) => { shadow(g, x + 76, 420, 88, 9); rect(g, '#f4e8d0', x, 250, 152, 168); rect(g, lg(g, 0, 250, 0, 418, 'rgba(60,30,20,0.3)', 'rgba(60,30,20,0.06)'), x, 250, 152, 168); const r = rng(40 + j); for (let q = 0; q < 3; q++) { for (let px = x + 8; px < x + 136;) { const w = 6 + r() * 7; const h = 20 + r() * 11; rect(g, ['#c8434f', '#2f7fb8', '#e9a93a', '#3d9a6c', '#8a56a8', '#f8f2e4', '#2d3446'][floor(r() * 7)], px, 300 + q * 34 - h, w, h, 1); rect(g, 'rgba(255,255,255,0.5)', px + 1.4, 300 + q * 34 - h * 0.74, w - 2.8, 2); px += w + 1.4; } rect(g, '#a8713c', x + 4, 300 + q * 34, 144, 4); } rect(g, lg(g, 0, 378, 0, 420, c, '#3a1a24'), x - 4, 380, 160, 40, 2); rect(g, '#f4dfb4', x - 8, 374, 168, 8, 2); for (let i = 0; i < 9; i++) { const bx = x + 2 + i * 17; rect(g, ['#f2c14e', '#e0453c', '#3f8fd0', '#4fae7a'][(i + j) % 4], bx, 366 - (i % 3) * 3, 14, 8 + (i % 3) * 3, 1); } path(g, c, `M${x - 12} 252 L${x + 8} 212 H${x + 144} L${x + 164} 252 Z`); board(g, name, x + 76, 234, 128, 30, c, f, '#f2c14e', 18); });
      rect(g, '#c8283c', 384, 190, 12, 220, 2); rect(g, '#c8283c', 566, 190, 12, 220, 2); path(g, '#c8283c', 'M366 212 Q480 130 596 212 L588 176 Q480 92 374 176 Z'); text(g, k.sign || 'অমর একুশে বইমেলা', 480, 147, 19, '#fff6e0', 138); garlands(g, 398, 564, 204, 6, 40); if (k.extra) { [[440, 454], [520, 458]].forEach(([x, y], j) => { for (let i = 0; i < 6; i++) rect(g, ['#c8434f', '#2f7fb8', '#e9a93a', '#3d9a6c', '#8a56a8', '#f4ecd8'][(i + j * 2) % 6], x - 24 + (i % 2) * 3, y - 8 - i * 7, 46, 7, 1); }); }
    },
    lights(g, k) { if (k.night) [92, 272, 694, 872].forEach((x) => glow(g, x, 320, 110, '255,220,150', 0.6)); },
    live(ctx, k) { bunting(ctx, -10, 390, 150, 22, k.t); bunting(ctx, 572, 970, 150, 22, k.t + 1); gulls(ctx, k, 3, 90); },
  },

  'boishakhi-mela': {
    sun: [480, 84],
    far(g) { paintBackdrop(g, 322, 'day', false); treeline(g, 340, 110, 'far', 67); },
    near(g, k) {
      lawn(g, 356); ground(g, 408, ['#dcb078', '#b0804a'], 'dirt');
      tent(g, 20, 412, 140, 104, '#e0453c', '#ffe08a', 'মুড়ি মুড়কি', ['#f4e6c8', '#e8a03c', '#c4652f']); tent(g, 800, 412, 140, 104, '#2f9f6a', '#fff4e2', 'মাটির পুতুল', ['#c8683c', '#e0936a', '#f2c14e']);
      // Alpona on the ground and the stage wall with the sun
      [[480, 492, 150]].forEach(([x, y, q]) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU + j * 0.16; oval(g, ['#ffffff', '#e0453c', '#ffd04a', '#ffffff'][j], x + cos(a) * q * (1 - j * 0.23), y + sin(a) * q * 0.27 * (1 - j * 0.23), 9 - j, 4 - j * 0.5, a); } oval(g, '#e0453c', x, y, 22, 7); oval(g, '#ffd04a', x, y, 12, 4); });
      rect(g, '#8a4a2c', 270, 236, 420, 186, 4); rect(g, lg(g, 0, 240, 0, 410, '#ffd86a', '#f08a2c'), 278, 244, 404, 166); for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; poly(g, i % 2 ? '#e0453c' : '#fff4d0', [[480 + cos(a) * 58, 330 + sin(a) * 58], [480 + cos(a + 0.13) * 84, 330 + sin(a + 0.13) * 84], [480 + cos(a + 0.26) * 58, 330 + sin(a + 0.26) * 58]]); } oval(g, '#e0453c', 480, 330, 60); oval(g, '#ffe08a', 480, 330, 52); [[460, 320], [500, 320]].forEach(([x, y]) => { oval(g, '#ffffff', x, y, 11, 8); oval(g, '#22161a', x, y, 5); }); path(g, '#c8283c', 'M454 348 Q480 372 506 348 Q480 358 454 348 Z'); oval(g, '#c8283c', 480, 298, 5); board(g, k.sign || 'শুভ নববর্ষ', 480, 218, 240, 42, '#c8283c', '#ffe8a8', '#f2c14e', 25); [[330, '#3d9a6c'], [630, '#2f7fb8']].forEach(([x, c]) => { path(g, c, `M${x - 30} 360 Q${x - 20} 322 ${x + 8} 322 Q${x + 34} 322 ${x + 30} 360 Z`); oval(g, '#fff4d0', x + 18, 318, 13, 11); path(g, '#e0453c', `M${x + 30} 316 l14 4 l-13 4 Z`); oval(g, '#22161a', x + 21, 316, 2.4); for (let i = 0; i < 4; i++) path(g, '#ffe08a', `M${x - 24 + i * 14} 350 q5 -16 10 0 Z`); });
      // Big owl and elephant masks on poles
      if (k.extra) { [[214, '#e8a33c', '#a83c2c'], [746, '#8a56a8', '#f2c14e']].forEach(([x, c, d]) => { rect(g, '#a87440', x - 3, 250, 6, 180); path(g, c, `M${x - 40} 262 L${x - 34} 196 L${x - 14} 214 H${x + 14} L${x + 34} 196 L${x + 40} 262 Q${x} 312 ${x - 40} 262 Z`); [-17, 17].forEach((q) => { oval(g, '#ffffff', x + q, 242, 15); oval(g, d, x + q, 242, 10); oval(g, '#1c1418', x + q, 242, 5); }); poly(g, d, [[x - 7, 254], [x + 7, 254], [x, 272]]); for (let i = -2; i < 3; i++) oval(g, '#fff4d0', x + i * 11, 278 - abs(i) * 4, 3.4); }); [[120, 456], [150, 462]].forEach(([x, y], i) => pot(g, x, y, 1, ['#e0453c', '#2f7fb8'][i], '#8a2418')); }
    },
    lights(g, k) { if (k.night) { glow(g, 480, 330, 240, '255,206,120', 0.5); [90, 870].forEach((x) => glow(g, x, 370, 90, '255,210,130', 0.6)); } },
    live(ctx, k) { bunting(ctx, -10, 480, 168, 24, k.t); bunting(ctx, 480, 970, 168, 24, k.t + 1); if (k.extra) { for (let i = 0; i < 6; i++) { const x = 700 + i * 13; line(ctx, k.shade('#a87440'), 2, [[x, 470], [x, 424 - (i % 2) * 9]]); const a = k.t * 6 + i; for (let p = 0; p < 4; p++) oval(ctx, k.shade(['#e0453c', '#f2c14e', '#3f8fd0', '#4fae7a'][p]), x + cos(a + p * 1.57) * 6, 420 - (i % 2) * 9 + sin(a + p * 1.57) * 6, 4.6, 3, a + p * 1.57); } } },
  },

  concert: {
    sun: [800, 70],
    far(g) { town(g, 36); treeline(g, 372, 40, 'deep', 68); },
    near(g, k) {
      paved(g, 420, ['#6d6a80', '#413e52']); rect(g, '#14121f', 110, 90, 740, 320); rect(g, lg(g, 110, 90, 850, 400, '#3a1f6a', '#8a2f8f', '#e0507a'), 190, 118, 580, 250); for (let j = 0; j < 9; j++) for (let i = 0; i < 20; i++) oval(g, `rgba(255,255,255,${0.05 + ((i * 7 + j * 3) % 5) * 0.03})`, 204 + i * 29, 132 + j * 27, 9); text(g, k.sign || 'সুরের রাত', 480, 176, 50, 'rgba(20,8,40,0.4)', 500); text(g, k.sign || 'সুরের রাত', 480, 172, 50, '#ffffff', 500);
      truss(g, 96, 66, 768, 26, '#c3cad6'); truss(g, 92, 66, 26, 350, '#c3cad6'); truss(g, 842, 66, 26, 350, '#c3cad6'); for (let i = 0; i < 9; i++) { rect(g, '#23232e', 150 + i * 80, 92, 22, 20, 4); oval(g, '#fff2c0', 161 + i * 80, 113, 9, 4); }
      rect(g, lg(g, 0, 376, 0, 424, '#3a3a4a', '#1b1b26'), 84, 378, 792, 46, 3); rect(g, '#5b5b70', 80, 372, 800, 9, 2); for (let i = 0; i < 20; i++) rect(g, '#f2c14e', 100 + i * 40, 398, 16, 4, 2);
      [[140, 372], [184, 372], [776, 372], [820, 372]].forEach(([x, y]) => speaker(g, x, y, 1)); if (k.extra) { const [x, y] = [480, 372]; [[-54, 20], [54, 20], [-24, 14], [24, 14]].forEach(([d, q], i) => { oval(g, i < 2 ? '#c8283c' : '#e0453c', x + d, y - 22 - (i > 1 ? 26 : 0), q, q * 0.9); oval(g, '#f4ecdc', x + d, y - 26 - (i > 1 ? 26 : 0), q * 0.84, q * 0.5); }); oval(g, '#c8283c', x, y - 26, 30); oval(g, '#f8f2e4', x, y - 26, 24); text(g, 'সুর', x, y - 25, 14, '#c8283c', 40); [[-78, -74], [78, -78]].forEach(([d, h]) => { line(g, '#aab4be', 2.4, [[x + d, y], [x + d, y + h]]); oval(g, '#f2c14e', x + d, y + h, 22, 4); }); [300, 640].forEach((mx) => { line(g, '#aab4be', 3, [[mx, y], [mx, y - 78]]); oval(g, '#22242e', mx, y - 82, 5, 8); }); }
    },
    lights(g, k) { glow(g, 480, 260, 380, '220,120,255', k.night ? 0.4 : 0.14); },
    live(ctx, k) {
      for (let i = 0; i < 8; i++) { const x = 181 + i * 84; const a = sin(k.t * 0.9 + i * 0.8) * 130; poly(ctx, lg(ctx, 0, 110, 0, 420, `rgba(${['255,90,150', '90,200,255', '255,220,110', '150,255,170'][i % 4]},${k.tod === 'day' ? 0.2 : 0.42})`, 'rgba(255,255,255,0)'), [[x - 6, 112], [x + 6, 112], [x + a + 62, 420], [x + a - 62, 420]]); } for (let i = 0; i < 24; i++) { const h = 8 + 34 * abs(sin(k.t * (3 + (i % 5) * 0.7) + i)); rect(ctx, ['#ffe27a', '#ff8ac0', '#8fe0ff'][i % 3], 240 + i * 20, 340 - h, 13, h, 2); }
      const b = abs(sin(k.t * 3.4)) * 5; k.sprite('concert-crowd', W, 130, (g) => crowd(g, 74, 34, 1.5, 9, -10, 970, 0.45), 0, 452 - b); k.sprite('concert-crowd2', W, 130, (g) => crowd(g, 80, 24, 2, 15, -10, 970, 0.3), 0, 478 - abs(sin(k.t * 3.4 + 1)) * 5);
    },
  },

  'football-math': {
    sun: [760, 80],
    far(g) { town(g, 46); rect(g, '#8d99a8', 0, 300, W, 64); for (let j = 0; j < 4; j++) { rect(g, j % 2 ? '#b9c3ce' : '#a3afbc', 0, 300 + j * 15, W, 15); } crowd(g, 322, 60, 0.5, 3); crowd(g, 340, 56, 0.56, 7); crowd(g, 358, 52, 0.62, 11); },
    near(g, k) {
      rect(g, '#1f4a7a', 0, 356, W, 26); ['খেলাই শক্তি', 'সবুজ সংঘ', 'ফেয়ার প্লে', 'আবাহন', 'জয় হোক'].forEach((s, i) => { rect(g, ['#c8283c', '#1f7a4a', '#22304a', '#e08a1c', '#2f6fa8'][i], i * 192 + 2, 358, 188, 22); text(g, s, i * 192 + 96, 370, 14, '#ffffff', 170); });
      lawn(g, 382); for (let i = 0; i < 12; i++) if (i % 2) poly(g, 'rgba(255,255,255,0.09)', [[480 + (i - 6) * 110, 382], [480 + (i - 5) * 110, 382], [480 + (i - 5) * 200, H], [480 + (i - 6) * 200, H]]); line(g, '#ffffff', 4, [[0, 396], [W, 396]], [[250, 396], [150, 470]], [[150, 470], [810, 470]], [[810, 470], [710, 396]]); ring(g, '#ffffff', 4, 480, 470, 66, 0.1, PI - 0.1); oval(g, '#ffffff', 480, 440, 5, 3);
      // Goal
      line(g, 'rgba(255,255,255,0.45)', 1, ...Array.from({ length: 19 }, (_, i) => [[332 + i * 16.4, 282], [346 + i * 14.9, 386]]), ...Array.from({ length: 8 }, (_, i) => [[334 + i * 1.6, 284 + i * 14], [626 - i * 1.6, 284 + i * 14]])); rect(g, '#ffffff', 326, 276, 7, 122, 2); rect(g, '#ffffff', 627, 276, 7, 122, 2); rect(g, '#ffffff', 326, 274, 308, 7, 2); rect(g, '#c9d2dc', 331, 280, 2, 116); rect(g, '#c9d2dc', 627, 280, 2, 116); [[90, 400], [870, 400]].forEach(([x, y]) => lightPole(g, x, y, 230));
      if (k.extra) { rect(g, '#22304a', 388, 190, 184, 58, 5); rect(g, '#4a5160', 410, 248, 6, 28); rect(g, '#4a5160', 544, 248, 6, 28); text(g, k.sign || 'সবুজ ২ - ১ লাল', 480, 220, 21, '#ffe08a', 166); line(g, '#e8d8a0', 3, [[40, 474], [40, 420]], [[920, 474], [920, 420]]); poly(g, '#e0453c', [[41, 420], [64, 428], [41, 436]]); poly(g, '#e0453c', [[921, 420], [944, 428], [921, 436]]); } if (k.furn) bench(g, 180, 436);
    },
    lights(g, k) { if (k.night) { [90, 870].forEach((x) => glow(g, x, 160, 190, '240,248,255', 0.9)); glow(g, 480, 440, 420, '230,255,220', 0.35); } },
    live(ctx, k) { const u = (k.t * 0.8) % 1; const y = 452 - 46 * 4 * u * (1 - u); oval(ctx, 'rgba(10,40,20,0.3)', 690, 456, 10, 3); if (k.extra) { ctx.save(); ctx.translate(690, y); ctx.rotate(k.t * 4); oval(ctx, '#ffffff', 0, 0, 10); for (let i = 0; i < 5; i++) oval(ctx, '#22242e', cos(i * 1.257) * 6.4, sin(i * 1.257) * 6.4, 2.6); oval(ctx, '#22242e', 0, 0, 2.8); ctx.restore(); } gulls(ctx, k, 4, 100); },
  },

  'shishu-park': {
    sun: [200, 84],
    far(g) { paintBackdrop(g, 318, 'day'); treeline(g, 332, 70, 'far', 77); town(g, 56); treeline(g, 374, 44, 'deep', 78); },
    near(g, k) {
      lawn(g, 370); dirtRoad(g, 450, 514, 12, ['#eed9b8', '#d0b084']);
      // Supports of the big wheel, carousel, slide
      line(g, '#4a5a7a', 9, [[250, 230], [180, 410]], [[250, 230], [320, 410]]); shadow(g, 250, 412, 96, 9); rect(g, '#e0453c', 170, 404, 160, 12, 3);
      shadow(g, 560, 424, 124, 12); rect(g, lg(g, 440, 0, 680, 0, '#a8283c', '#f08a9c', '#a8283c'), 442, 406, 236, 16, 5); rect(g, lg(g, 548, 0, 572, 0, '#c98a2c', '#ffe08a', '#b8761c'), 546, 270, 28, 138); for (let i = 0; i < 10; i++) path(g, i % 2 ? '#fff4e2' : ['#e0453c', '#3f8fd0'][(i / 2) % 2], `M560 196 L${432 + i * 25.6} 266 Q${445 + i * 25.6} 282 ${457.6 + i * 25.6} 266 Z`); rect(g, '#f2c14e', 430, 262, 260, 6, 2); oval(g, '#f2c14e', 560, 194, 7);
      if (k.extra) { line(g, '#3f8fd0', 6, [[800, 420], [800, 300]], [[834, 420], [834, 300]]); for (let i = 0; i < 6; i++) line(g, '#8fc4f0', 4, [[800, 318 + i * 18], [834, 318 + i * 18]]); path(g, lg(g, 830, 0, 950, 0, '#ffd04a', '#f08a2c'), 'M796 296 H842 Q880 380 948 420 L944 432 Q860 400 826 306 H796 Z'); rect(g, '#e0453c', 790, 262, 54, 8, 3); poly(g, '#f2c14e', [[784, 264], [817, 232], [850, 264]]); rect(g, '#fff4e2', 40, 332, 84, 86, 4); path(g, '#e0453c', 'M30 334 L46 304 H118 L134 334 Z'); text(g, 'টিকিট', 82, 320, 15, '#ffffff', 70); rect(g, '#3a2630', 54, 346, 56, 32, 3); } signpost(g, 400, 436, k.sign); if (k.furn) bench(g, 740, 452);
    },
    lights(g, k) { if (k.night) { glow(g, 560, 330, 170, '255,214,140', 0.6); glow(g, 250, 230, 190, '255,200,220', 0.4); } },
    live(ctx, k) {
      const a0 = k.t * 0.22; const C = ['#e0453c', '#f2c14e', '#3f8fd0', '#4fae7a', '#d65fa5', '#f08a3c', '#8a6ad0', '#3fb0a8']; for (let i = 0; i < 8; i++) { const a = a0 + i * 0.785; line(ctx, k.shade('#8fa4c4'), 3, [[250, 230], [250 + cos(a) * 126, 230 + sin(a) * 126]]); } ring(ctx, k.shade('#5a6f98'), 5, 250, 230, 126); ring(ctx, k.shade('#8fa4c4'), 2.4, 250, 230, 112); oval(ctx, k.shade('#e0453c'), 250, 230, 13); oval(ctx, k.shade('#ffe08a'), 250, 230, 6); for (let i = 0; i < 8; i++) { const a = a0 + i * 0.785; const [x, y] = [250 + cos(a) * 126, 230 + sin(a) * 126]; line(ctx, k.shade('#4a5a7a'), 2, [[x, y], [x, y + 12]]); path(ctx, k.shade(C[i]), `M${x - 16} ${y + 24} h32 q-2 18 -16 18 q-14 0 -16 -18 Z`); path(ctx, k.shade(C[(i + 3) % 8]), `M${x - 18} ${y + 14} Q${x} ${y} ${x + 18} ${y + 14} Z`); line(ctx, k.shade('#4a5a7a'), 1.6, [[x - 14, y + 14], [x - 14, y + 25]], [[x + 14, y + 14], [x + 14, y + 25]]); if (k.tod !== 'day') glow(ctx, x, y, 15, '255,230,150', 0.5 + 0.4 * sin(k.t * 4 + i)); }
      for (let i = 0; i < 6; i++) { const a = k.t * 0.7 + i * 1.047; if (sin(a) < -0.15) continue; const x = 560 + cos(a) * 96; const y = 372 + sin(k.t * 2.4 + i) * 9; line(ctx, k.shade('#f2c14e'), 3, [[x, 270], [x, 406]]); ctx.save(); ctx.translate(x, y); ctx.scale(0.9, 0.9); path(ctx, k.shade(['#ffffff', '#ffc4d8', '#c4dcff'][i % 3]), 'M-20 4 Q-20 -10 -4 -9 L8 -9 Q10 -24 20 -26 L28 -16 L24 -12 L18 -14 Q16 2 10 8 L12 22 H8 L4 9 H-10 L-14 22 H-18 Z'); path(ctx, k.shade('#e0453c'), 'M-7 -10 h13 v9 h-13 Z'); ctx.restore(); }
      if (k.extra) balloons(ctx, 690, 470, k.t, ['#e0453c', '#f2c14e', '#3f8fd0', '#4fae7a'], 0.9); k.tree('small', 930, 402, 1); gulls(ctx, k, 3, 90);
    },
  },

  'shooting-spot': {
    sun: [760, 84],
    far(g) { paintBackdrop(g, 316, 'day'); treeline(g, 330, 70, 'far', 87); lawn(g, 326); },
    near(g, k) {
      lawn(g, 356); dirtRoad(g, 452, 512);
      // A make-believe house: front painted, props behind
      shadow(g, 300, 416, 190, 12); rect(g, '#e8b48a', 130, 210, 340, 204); rect(g, lg(g, 130, 0, 470, 0, 'rgba(60,20,40,0.2)', 'rgba(255,255,255,0.14)'), 130, 210, 340, 204); path(g, '#b8503c', 'M110 214 L170 150 H430 L490 214 Z'); panelDoor(g, 270, 290, 62, 124, '#2c7f78'); [[166, 276], [374, 276]].forEach(([x, y]) => { rect(g, '#fff4e0', x - 5, y - 5, 72, 72); rect(g, '#7fb6d4', x, y, 62, 62); shine(g, x, y, 62, 62); rect(g, '#fff4e0', x + 29, y, 4, 62); rect(g, '#b8503c', x - 8, y + 66, 78, 9); for (let i = 0; i < 6; i++) rose(g, x + 4 + i * 11, y + 64, 1, '#ff6a8a', '#c8385a'); }); line(g, '#a87440', 7, [[486, 220], [548, 414]], [[486, 320], [522, 334]]); rect(g, '#a87440', 484, 212, 8, 204);
      if (k.extra) { rect(g, '#d8dde4', 560, 402, 260, 5, 2); for (let i = 0; i < 9; i++) rect(g, '#8d949e', 566 + i * 30, 406, 16, 6, 1); rect(g, '#2d3446', 640, 376, 90, 18, 4); [652, 716].forEach((x) => oval(g, '#14161e', x, 396, 8)); line(g, '#3a404c', 5, [[686, 376], [686, 330]]); rect(g, '#22242e', 654, 290, 62, 40, 5); rect(g, '#3a404c', 632, 298, 24, 24, 3); oval(g, '#5fb3e0', 634, 310, 5, 9); oval(g, '#22242e', 668, 282, 12); oval(g, '#22242e', 698, 282, 12); ring(g, '#6b7280', 2, 668, 282, 7); ring(g, '#6b7280', 2, 698, 282, 7); rect(g, '#e0453c', 704, 296, 5, 5, 2); }
      [[60, 424], [890, 424]].forEach(([x, y], i) => { line(g, '#3a404c', 4, [[x, y], [x, y - 210]], [[x, y - 60], [x - 24, y]], [[x, y - 60], [x + 24, y]]); rect(g, '#22242e', x - 28 + (i ? -14 : 14), y - 250, 56, 44, 4); rect(g, '#fffbe0', x - 22 + (i ? -14 : 14), y - 244, 44, 32, 2); }); if (k.furn) { line(g, '#8a5a30', 5, [[790, 460], [836, 400]], [[836, 460], [790, 400]]); path(g, '#22304a', 'M784 398 h58 v10 h-58 Z'); rect(g, '#22304a', 838, 344, 7, 62, 2); rect(g, '#22304a', 786, 348, 56, 24, 3); text(g, 'পরিচালক', 814, 361, 12, '#ffffff', 50); } signpost(g, 590, 440, k.sign);
    },
    lights(g, k) { [[74, 196], [876, 196]].forEach(([x, y]) => glow(g, x, y, k.night ? 190 : 80, '255,246,210', k.night ? 0.8 : 0.5)); if (k.night) glow(g, 300, 340, 260, '255,240,200', 0.4); },
    live(ctx, k) { if (k.extra) { oval(ctx, sin(k.t * 5) > 0 ? '#ff3a3a' : '#7a1f24', 707, 298, 3.4); ctx.save(); ctx.translate(668, 282); ctx.rotate(k.t * 2); line(ctx, '#aab4be', 2, [[-6, 0], [6, 0]], [[0, -6], [0, 6]]); ctx.restore(); ctx.save(); ctx.translate(698, 282); ctx.rotate(k.t * 2); line(ctx, '#aab4be', 2, [[-6, 0], [6, 0]], [[0, -6], [0, 6]]); ctx.restore(); } k.tree('palm', 936, 410, 1.1, -1); gulls(ctx, k, 4, 110); fireflies(ctx, k); },
  },

  'macher-bazar': {
    sun: [780, 84],
    far(g) { paintBackdrop(g, 316, 'day'); treeline(g, 330, 54, 'far', 97); town(g, 66); },
    near(g, k) {
      paved(g, 400, ['#a8a49c', '#77736e']); rect(g, '#5d4a44', 30, 196, 900, 210); rect(g, lg(g, 0, 196, 0, 406, 'rgba(20,10,20,0.45)', 'rgba(60,40,40,0.1)'), 30, 196, 900, 210); [30, 250, 470, 690, 918].forEach((x) => rect(g, lg(g, x, 0, x + 12, 0, '#6d7682', '#c3cad2', '#7d8692'), x, 180, 12, 228)); path(g, lg(g, 0, 130, 0, 204, '#4f8fa8', '#2a5a72'), 'M0 200 L50 134 H910 L960 200 Z'); for (let i = 0; i < 46; i++) line(g, 'rgba(255,255,255,0.16)', 3, [[54 + i * 19, 136], [4 + i * 21, 198]]); board(g, k.sign || 'মাছের বাজার', 480, 226, 220, 38, '#1f5f7a', '#fff6e0', '#f2c14e', 20); [140, 360, 590, 820].forEach((x) => { line(g, '#2a2026', 2, [[x, 200], [x, 244]]); path(g, '#3a404c', `M${x - 17} 254 Q${x} 230 ${x + 17} 254 Z`); oval(g, '#fff2c0', x, 256, 7, 5); });
      const fish = (x, y, s, c, d) => { path(g, lg(g, 0, y - 9 * s, 0, y + 9 * s, d, c, '#ffffff'), `M${x - 24 * s} ${y} Q${x - 6 * s} ${y - 13 * s} ${x + 22 * s} ${y - 1 * s} Q${x - 6 * s} ${y + 12 * s} ${x - 24 * s} ${y} L${x - 35 * s} ${y - 9 * s} L${x - 32 * s} ${y} L${x - 35 * s} ${y + 9 * s} Z`); oval(g, '#1c1418', x + 14 * s, y - 2 * s, 1.8 * s); ring(g, 'rgba(60,70,90,0.5)', 1 * s, x + 7 * s, y, 5 * s, -1, 1); };
      [[50, 190], [262, 196], [482, 196], [702, 200]].forEach(([x, w], j) => { shadow(g, x + w / 2, 440, w * 0.55, 8); rect(g, lg(g, 0, 384, 0, 438, ['#3f8fa8', '#c8683c', '#4f9a6a', '#8a6a9a'][j], '#2a2430'), x, 392, w, 46, 3); poly(g, '#e6eef2', [[x + 8, 356], [x + w - 8, 356], [x + w + 4, 396], [x - 4, 396]]); const r = rng(20 + j); for (let i = 0; i < 46; i++) poly(g, i % 2 ? 'rgba(190,222,236,0.9)' : '#ffffff', [[x + 8 + r() * (w - 20), 360 + r() * 32], [x + 14 + r() * (w - 20), 362 + r() * 30], [x + 10 + r() * (w - 20), 366 + r() * 28]].map(([a, b], q, l) => [l[0][0] + (q ? (q - 1) * 7 + 3 : 0), l[0][1] + (q === 1 ? 5 : 0)])); for (let i = 0; i < 7; i++) fish(x + 34 + (i % 4) * (w - 60) / 3.4, 364 + floor(i / 4) * 17, 0.84, ['#b9c9d6', '#e0907a', '#c9b87a', '#8fa8b8'][j], ['#4f6a80', '#a8483c', '#7a6a34', '#3a4a5c'][j]); });
      if (k.extra) { line(g, '#6b7280', 3, [[250, 290], [250, 300]], [[222, 300], [278, 300]]); [[222, 300], [278, 300]].forEach(([x, y]) => { line(g, '#8d949e', 1.2, [[x, y], [x - 13, y + 26]], [[x, y], [x + 13, y + 26]]); path(g, '#c3cad2', `M${x - 16} ${y + 26} h32 q-4 9 -16 9 q-12 0 -16 -9 Z`); }); basket(g, 120, 480, 1.2, ['#b9c9d6', '#8fa8b8', '#e6eef2']); basket(g, 860, 480, 1.1, ['#ff9a7a', '#f0705a']); [[300, 484], [330, 488]].forEach(([x, y]) => { rect(g, steel(g, x - 15, 30), x - 15, y - 26, 30, 26, 4); oval(g, '#7cc0d8', x, y - 26, 13, 4); }); } for (let i = 0; i < 5; i++) { oval(g, 'rgba(190,220,236,0.45)', 130 + i * 190, 500 + (i % 2) * 14, 56, 6); }
    },
    lights(g, k) { [140, 360, 590, 820].forEach((x) => glow(g, x, 260, k.night ? 130 : 60, '255,226,150', k.night ? 0.7 : 0.4)); },
    live(ctx, k) { beast(ctx, k, 'cat', 620, 500, 0.72); beast(ctx, k, 'crow', 420, 134, 0.55); for (let i = 0; i < 5; i++) { const a = k.t * 5 + i; oval(ctx, '#2a2026', 360 + sin(a) * 60 + i * 50, 346 + cos(a * 1.3) * 12, 1.4); } const u = (k.t * 0.5) % 1; if (k.extra && u < 0.3) { const v = u / 0.3; oval(ctx, '#bfe0ee', 300 + v * 14, 458 - sin(v * PI) * 18, 2.4, 3); } },
  },

  'gorur-hat': {
    sun: [700, 84],
    far(g) { paintBackdrop(g, 312, 'day'); treeline(g, 324, 56, 'far', 107); grass(g, 320, H); },
    near(g, k) {
      ground(g, 360, ['#d3a670', '#a67742'], 'dirt'); path(g, '#8fb85c', 'M0 356 Q480 342 960 356 V372 Q480 360 0 372 Z');
      // Coloured canopies over rows of posts
      [[30, 260, '#e0453c', '#fff4e2'], [350, 260, '#f2a63c', '#fff4e2'], [670, 260, '#2f8fa8', '#fff4e2']].forEach(([x, w, a, b]) => { [x + 6, x + w / 2, x + w - 6].forEach((p) => rect(g, lg(g, p - 4, 0, p + 4, 0, '#6d4a24', '#c09254'), p - 4, 226, 8, 176)); for (let i = 0; i < 10; i++) path(g, i % 2 ? a : b, `M${x + 20 + (i * (w - 40)) / 10} 196 L${x + 20 + ((i + 1) * (w - 40)) / 10} 196 L${x - 12 + ((i + 1) * (w + 24)) / 10} 236 Q${x - 12 + ((i + 0.5) * (w + 24)) / 10} 250 ${x - 12 + (i * (w + 24)) / 10} 236 Z`); rect(g, '#a87440', x - 4, 352, w + 8, 6, 2); }); crowd(g, 374, 20, 0.66, 31, 20, 940);
      board(g, k.sign || 'গরুর হাট', 480, 158, 210, 42, '#1f6f4a', '#fff6e0', '#f2c14e', 22); rect(g, '#8a5f30', 384, 176, 7, 40); rect(g, '#8a5f30', 569, 176, 7, 40);
      if (k.extra) { const r = rng(7); [[300, 410], [640, 412]].forEach(([x, y]) => { for (let i = 0; i < 60; i++) line(g, ['#c9b04c', '#8fb04c', '#e6cf7a'][i % 3], 1.8, [[x - 36 + r() * 72, y], [x - 30 + r() * 60, y - 16 - r() * 9]]); }); rect(g, '#22242e', 890, 388, 46, 32, 3); for (let i = 0; i < 40; i++) line(g, ['#c9b04c', '#a98f34'][i % 2], 1.6, [[r() * W, 430 + r() * 100], [r() * 8 + 440, 440]].map(([a, b], q, l) => (q ? [l[0][0] + 9, l[0][1] + 2] : [a, b]))); } if (k.furn) bench(g, 480, 484, 120);
    },
    live(ctx, k) { beast(ctx, k, 'ox', 130, 424, 0.94, 1); beast(ctx, k, 'cow', 256, 420, 0.86, -1, 2); beast(ctx, k, 'ox', 440, 426, 0.96, 1, 3); beast(ctx, k, 'goat', 560, 430, 0.9, -1, 1); beast(ctx, k, 'buffalo', 760, 424, 0.92, -1, 4); beast(ctx, k, 'goat', 880, 436, 0.84, 1, 5); bunting(ctx, 0, 384, 150, 14, k.t); bunting(ctx, 576, 960, 150, 14, k.t); },
  },

  'school-gate': {
    sun: [780, 84],
    far(g) { paintBackdrop(g, 320, 'day', false); treeline(g, 336, 80, 'far', 117); rect(g, '#f2dfb4', 230, 176, 500, 200); rect(g, lg(g, 0, 176, 0, 376, 'rgba(255,255,255,0.2)', 'rgba(80,30,20,0.18)'), 230, 176, 500, 200); rect(g, '#a8382c', 220, 166, 520, 14); for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) { rect(g, '#a8382c', 246 + i * 54, 196 + j * 84, 36, 50, 2); rect(g, '#3f6a84', 250 + i * 54, 200 + j * 84, 28, 42); shine(g, 250 + i * 54, 200 + j * 84, 28, 42, 0.24); } treeline(g, 372, 30, 'deep', 118); },
    near(g, k) {
      paved(g, 404, ['#d3c8ba', '#a5988a']); bricks(g, 0, 296, 300, 112, '#c8683c', 3); bricks(g, 660, 296, 300, 112, '#c8683c', 4); [[0, 300], [660, 300]].forEach(([x, w]) => rect(g, '#f4e6cc', x, 288, w, 11, 2)); [[300, 1], [622, 1]].forEach(([x]) => { rect(g, lg(g, x, 0, x + 38, 0, '#d9c8a8', '#fffaf0', '#cdb994'), x, 232, 38, 176); rect(g, '#a8382c', x - 5, 224, 48, 12, 2); oval(g, '#f2c14e', x + 19, 216, 11); }); path(g, '#a8382c', 'M300 228 Q480 120 660 228 V196 Q480 86 300 196 Z'); board(g, k.sign || 'আদর্শ উচ্চ বিদ্যালয়', 480, 152, 250, 40, '#a8382c', '#fff6e0', '#f2c14e', 21);
      // Open iron gates
      [[338, 1], [622, -1]].forEach(([x, d]) => { for (let i = 0; i < 8; i++) { const px = x + d * i * 7; rect(g, '#1f4a6a', px - 1.5, 262 - i * 1.4, 3, 146 + i * 2.6); poly(g, '#f2c14e', [[px - 3, 262 - i * 1.4], [px, 252 - i * 1.4], [px + 3, 262 - i * 1.4]]); } line(g, '#1f4a6a', 4, [[x, 284], [x + d * 50, 278]], [[x, 346], [x + d * 50, 352]], [[x, 398], [x + d * 50, 408]]); }); path(g, '#e6dccd', 'M392 404 H568 L640 540 H320 Z'); for (let i = 0; i < 6; i++) rect(g, 'rgba(80,60,50,0.14)', 380 - i * 10, 420 + i * 20, 200 + i * 20, 2);
      if (k.extra) { shadow(g, 800, 448, 72, 9); rect(g, '#e0453c', 738, 396, 124, 42, 5); rect(g, '#fff4e2', 744, 402, 112, 16, 2); text(g, 'আইসক্রিম', 800, 411, 13, '#c8283c', 100); oval(g, '#23252e', 768, 440, 13); oval(g, '#aab4be', 768, 440, 6); oval(g, '#23252e', 832, 440, 13); oval(g, '#aab4be', 832, 440, 6); rect(g, '#8a5f34', 797, 330, 5, 66); for (let i = 0; i < 6; i++) path(g, i % 2 ? '#fff4e2' : '#3f8fd0', `M800 308 L${744 + i * 19} 338 Q${753 + i * 19} 346 ${763 + i * 19} 338 Z`); poster2(g, 60, 320); poster2(g, 160, 322, '#3f8fd0', 'ভর্তি চলছে'); } if (k.furn) bench(g, 160, 456); potted(g, 290, 418, 1.1, '#ff6a8a'); potted(g, 674, 418, 1.1, '#ffc53c');
    },
    live(ctx, k) { k.tree('small', 60, 300, 0.9); k.tree('small', 904, 302, 0.9); bunting(ctx, 340, 620, 236, 12, k.t); beast(ctx, k, 'dog', 236, 486, 0.6); gulls(ctx, k, 4, 90); },
  },

  'cafe-bahir': {
    sun: [800, 80],
    far(g) { town(g, 76); },
    near(g, k) {
      paved(g, 404, ['#cfc4b8', '#9f9286']); bricks(g, 120, 96, 640, 312, '#a85a42', 7, 26, 11); rect(g, '#f4e6cc', 110, 86, 660, 14, 2); facade(g, -60, 406, 176, 330, { col: '#d9b48a', cols: 2, seed: 14 }); facade(g, 766, 406, 210, 300, { col: '#8fae9a', cols: 3, seed: 18 });
      rect(g, '#24483e', 150, 226, 580, 182, 3); [[164, 170], [344, 90], [446, 130], [586, 130]].forEach(([x, w], i) => { if (i === 1) { rect(g, '#3f6a5c', x, 240, w, 168, 2); rect(g, '#ffe2a8', x + 10, 252, w - 20, 100, 2); shine(g, x + 10, 252, w - 20, 100); oval(g, '#f2c14e', x + w - 14, 340, 4); } else { rect(g, lg(g, 0, 240, 0, 390, '#ffd99a', '#c98a4c'), x, 240, w, 146, 2); for (let q = 0; q < 2; q++) { rect(g, 'rgba(90,50,30,0.6)', x + 8, 290 + q * 36, w - 16, 4); for (let c = 0; c < (w - 20) / 17; c++) if (c % 3) cup(g, x + 18 + c * 17, 290 + q * 36, 0.9, ['#fffaf0', '#e0453c', '#3f8f9a'][c % 3]); } shine(g, x, 240, w, 146, 0.18); } }); for (let i = 0; i < 22; i++) path(g, i % 2 ? '#fff4e2' : '#2f6a58', `M${158 + i * 25.6} 206 h25.6 l2 30 q-13 12 -27 0 Z`); board(g, k.sign || 'কফি ও আড্ডা', 440, 180, 250, 42, '#24483e', '#ffe2a8', '#c98a4c', 22); [180, 310, 570, 700].forEach((x) => { rect(g, '#f4e6cc', x - 24, 114, 48, 50, 2); rect(g, '#4c6d86', x - 20, 118, 40, 42); shine(g, x - 20, 118, 40, 42, 0.24); });
      if (k.furn) [[240, '#e0453c'], [620, '#f2a63c']].forEach(([x, c]) => { rect(g, '#8a5f34', x - 2.5, 330, 5, 118); for (let i = 0; i < 6; i++) path(g, i % 2 ? '#fff4e2' : c, `M${x} 290 L${x - 78 + i * 26} 336 Q${x - 65 + i * 26} 346 ${x - 52 + i * 26} 336 Z`); [-58, 58].forEach((d) => stool(g, x + d, 456, 1.1, '#2f6a58')); shadow(g, x, 458, 40, 6); rect(g, '#3a404c', x - 3, 412, 6, 44); oval(g, '#8a5a34', x, 410, 42, 8); oval(g, '#b98a58', x, 408, 42, 8); cup(g, x - 17, 407); cup(g, x + 17, 408, 1, '#e0453c'); }); if (k.extra) { potted(g, 140, 420, 1.2, '#ff8ab0'); potted(g, 742, 420, 1.2, '#ffc53c'); rect(g, '#8a5f34', 404, 424, 64, 54, 3); rect(g, '#2a3a36', 409, 429, 54, 42, 2); text(g, 'আজ', 436, 441, 12, '#ffe2a8', 50); text(g, 'লাতে ১২০৳', 436, 458, 10, '#ffffff', 50); }
    },
    lights(g, k) { if (k.night) { glow(g, 440, 320, 330, '255,206,130', 0.5); facadeLamps(g, -60, 406, 176, 330, { cols: 2, seed: 14 }); facadeLamps(g, 766, 406, 210, 300, { cols: 3, seed: 18 }); } },
    live(ctx, k) { fairyLights(ctx, 120, 760, 210, 8, k.t, k.tod !== 'day'); if (k.furn) [[223, 394], [257, 395], [603, 394], [637, 395]].forEach(([x, y], i) => smoke(ctx, x, y, k.t * 0.8 + i, 2)); beast(ctx, k, 'pigeon', 340, 500, 0.7); beast(ctx, k, 'pigeon', 520, 506, 0.7, -1, 1); },
  },

  'fuchka-corner': {
    sun: [760, 80],
    far(g) { town(g, 86); treeline(g, 374, 50, 'deep', 128); },
    near(g, k) {
      road(g, 392); [[310, 1], [690, 1]].forEach(([x], j) => { const c = ['#e0453c', '#2f8fa8'][j]; shadow(g, x, 452, 128, 11); rect(g, lg(g, 0, 372, 0, 436, c, '#3a1a24'), x - 110, 376, 220, 58, 6); rect(g, '#ffe08a', x - 104, 392, 208, 24, 3); text(g, j ? 'চটপটি ঘর' : k.sign || 'মামা ফুচকা', x, 405, 18, '#a81f2c', 190); rect(g, '#f4e6cc', x - 118, 368, 236, 10, 3); [-70, 70].forEach((d) => { oval(g, '#23252e', x + d, 438, 19); ring(g, '#aab4be', 2.4, x + d, 438, 13); oval(g, '#aab4be', x + d, 438, 4); }); [-104, 100].forEach((d) => rect(g, '#a87440', x + d, 252, 6, 118)); for (let i = 0; i < 10; i++) path(g, i % 2 ? '#fff4e2' : c, `M${x - 104 + i * 21} 222 h21 l${(i - 4) * 1.6} 32 q-13 12 -26 0 Z`); rect(g, '#f2c14e', x - 106, 216, 212, 8, 3);
        rect(g, 'rgba(206,234,244,0.55)', x - 98, 300, 110, 68, 3); for (let i = 0; i < 34; i++) { const px = x - 88 + (i % 8) * 13 + (floor(i / 8) % 2) * 6; const py = 360 - floor(i / 8) * 11; oval(g, '#d9a04c', px, py, 7, 6.4); oval(g, '#f4cf8a', px - 1.6, py - 2, 3.4, 2.6); } [[30, '#c98a3c'], [62, '#6d8f3a'], [90, '#a8482c']].forEach(([d, q]) => { rect(g, steel(g, x + d - 13, 26), x + d - 13, 344, 26, 24, 4); oval(g, q, x + d, 344, 12, 4); }); });
      if (k.furn) [[150, 470], [470, 470], [530, 476], [850, 470]].forEach(([x, y], i) => stool(g, x, y, 1.1, ['#3f8fd0', '#e0453c', '#f2a63c', '#4fae7a'][i])); if (k.extra) { [[500, 440]].forEach(([x, y]) => { rect(g, '#3a404c', x - 3, y - 40, 6, 42); oval(g, '#c3cad2', x, y - 42, 44, 7); for (let i = 0; i < 6; i++) { oval(g, '#d9a04c', x - 20 + i * 8, y - 47, 5, 4.4); oval(g, '#8a5a2c', x - 20 + i * 8, y - 49, 2.6, 1.4); } cup(g, x + 30, y - 44, 0.8, '#8fb04c'); }); } streetLamp(g, 60, 452, 200); streetLamp(g, 900, 452, 200);
    },
    lights(g, k) { if (k.night) { [310, 690].forEach((x) => glow(g, x, 310, 150, '255,216,140', 0.8)); [60, 900].forEach((x) => streetLampLight(g, x, 452, 200)); townLamps(g, 86); } },
    live(ctx, k) { fairyLights(ctx, 206, 414, 262, 7, k.t, true); fairyLights(ctx, 586, 794, 262, 7, k.t + 1, true); [340, 372, 720, 752].forEach((x, i) => smoke(ctx, x, 336, k.t * 0.8 + i, 3)); beast(ctx, k, 'dog', 590, 500, 0.6, -1); },
  },

  'lalbagh-kella': {
    sun: [740, 88],
    far(g) { paintBackdrop(g, 318, 'day', false); treeline(g, 334, 80, 'far', 137); town(g, 96); treeline(g, 374, 50, 'deep', 138); },
    near(g, k) {
      lawn(g, 372); const wall = lg(g, 0, 190, 0, 380, '#d98a68', '#a84f38'); [[200, 250], [510, 250]].forEach(([x, w]) => { rect(g, wall, x, 248, w, 134); for (let i = 0; i < 4; i++) { arch(g, '#f4d8b4', x + 32 + i * 62, 382, 46, 104); arch(g, '#5d2c28', x + 32 + i * 62, 382, 36, 94); } rect(g, '#f4d8b4', x, 242, w, 9); for (let i = 0; i < 17; i++) path(g, '#c8704e', `M${x + i * 15} 242 v-10 q5 -8 10 0 v10 Z`); });
      rect(g, lg(g, 400, 0, 560, 0, '#b05a40', '#e6a07c', '#b05a40'), 396, 196, 168, 186); arch(g, '#f4d8b4', 480, 382, 104, 168); arch(g, '#4a2224', 480, 382, 86, 154); rect(g, '#f4d8b4', 388, 188, 184, 11, 2); dome(g, 480, 188, 128, 92, ['#8a5a3c', '#e0b48c', '#8a5a3c']); [[200, 268], [760, 268]].forEach(([x, y]) => { rect(g, lg(g, x - 20, 0, x + 20, 0, '#a04c38', '#e6a07c', '#a04c38'), x - 20, y - 62, 40, 178); rect(g, '#f4d8b4', x - 25, y - 66, 50, 8, 2); dome(g, x, y - 66, 46, 42, ['#8a5a3c', '#e0b48c', '#8a5a3c']); });
      // Water channel and lawns
      poly(g, '#efe0c4', [[436, 384], [524, 384], [640, 540], [320, 540]]); poly(g, lg(g, 0, 384, 0, 540, '#a8dbe2', '#4f9fb8'), [[448, 388], [512, 388], [606, 540], [354, 540]]); [[70, 420, 250], [640, 420, 250]].forEach(([x, y, w]) => { leaves(g, Array.from({ length: 11 }, (_, i) => [x + 12 + i * (w / 11), y - 9, 12]), 'deep', x, 46); const r = rng(x); for (let i = 0; i < 44; i++) rose(g, x + r() * w, y - r() * 20, 0.66, ['#e8344f', '#ffc53c', '#ff8fb0'][i % 3], ['#a31631', '#d98a1c', '#d9507c'][i % 3]); }); if (k.furn) { bench(g, 180, 474); bench(g, 790, 474); } signpost(g, 300, 448, k.sign);
    },
    lights(g, k) { if (k.night) { glow(g, 480, 330, 200, '255,190,110', 0.6); [200, 760].forEach((x) => glow(g, x, 320, 110, '255,190,110', 0.4)); } },
    live(ctx, k) { for (let i = 0; i < 4; i++) { const y = 402 + i * 32; const s = 0.6 + i * 0.22; for (let q = 0; q < 8; q++) { const u = (k.t * 0.9 + q / 8) % 1; oval(ctx, `rgba(236,250,255,${0.8 - u * 0.5})`, 480 + (q % 2 ? 1 : -1) * u * 13 * s, y - 62 * s * u * (1.5 - u * 1.5), 1.7 * s, 2.5 * s); } } k.tree('palm', 60, 398, 1.1); k.tree('palm', 904, 398, 1.1, -1); gulls(ctx, k, 5, 100); butterflies(ctx, k); },
  },

  'ahsan-monjil': {
    sun: [200, 88],
    far(g) { paintBackdrop(g, 318, 'day', false); treeline(g, 334, 76, 'far', 147); treeline(g, 366, 40, 'deep', 148); },
    near(g, k) {
      lawn(g, 384); arcade(g, 110, 380, 270, 92, 5, '#e88a9a'); arcade(g, 580, 380, 270, 92, 5, '#e88a9a'); arcade(g, 110, 288, 270, 84, 5, '#f0a0ae'); arcade(g, 580, 288, 270, 84, 5, '#f0a0ae'); [[380, 200]].forEach(([x, w]) => { rect(g, lg(g, x, 0, x + w, 0, '#d9788a', '#f8b4c0', '#d9788a'), x, 160, w, 222); arch(g, '#fff0e0', 480, 282, 110, 96); arch(g, '#6d3a4a', 480, 282, 94, 86); rect(g, '#fff0e0', x - 6, 152, w + 12, 11, 2); rect(g, '#fff0e0', x - 2, 284, w + 4, 8); [x + 14, x + w - 14].forEach((c) => column(g, c, 284, 122, 15, ['#e6c8c0', '#fffaf4', '#e0beb8'])); }); dome(g, 480, 154, 160, 118, ['#b84a5c', '#ffb4c0', '#a83c50']); [[126, 198], [834, 198]].forEach(([x, y]) => { rect(g, '#f0a0ae', x - 18, y - 40, 36, 46); dome(g, x, y - 38, 40, 38, ['#b84a5c', '#ffb4c0', '#a83c50']); });
      // Grand stairs
      for (let i = 0; i < 9; i++) { const w = 150 + i * 30; rect(g, i % 2 ? '#f8ead8' : '#e2cdb8', 480 - w / 2, 288 + i * 13, w, 13); rect(g, 'rgba(90,40,50,0.2)', 480 - w / 2, 299 + i * 13, w, 2); } [[-1], [1]].forEach(([d]) => poly(g, '#e88a9a', [[480 + d * 78, 276], [480 + d * 92, 276], [480 + d * 212, 404], [480 + d * 196, 404]])); path(g, lg(g, 0, 404, 0, H, '#f0e0c8', '#cdb494'), 'M330 404 H630 L800 540 H160 Z'); [[60, 428], [760, 428]].forEach(([x, y]) => { leaves(g, Array.from({ length: 7 }, (_, i) => [x + i * 22, y, 13]), 'deep', x, 46); const r = rng(x + 1); for (let i = 0; i < 26; i++) rose(g, x + r() * 134, y - r() * 14, 0.7, ['#ffffff', '#ff8fb0'][i % 2], ['#d8c8c0', '#d9507c'][i % 2]); }); [250, 710].forEach((x) => streetLamp(g, x, 440, 130)); signpost(g, 860, 456, k.sign); if (k.furn) bench(g, 130, 480);
    },
    lights(g, k) { if (k.night) { glow(g, 480, 260, 330, '255,200,150', 0.5); [250, 710].forEach((x) => streetLampLight(g, x, 440, 130)); } },
    live(ctx, k) { const f = sin(k.t * 2.6) * 3; line(ctx, k.shade('#8d949e'), 2.4, [[480, 30], [480, 4]]); path(ctx, k.shade('#1f7a4a'), `M481 4 Q494 ${6 + f} 510 4 V22 Q494 ${24 + f} 481 22 Z`); oval(ctx, k.shade('#e0303c'), 494, 13 + f * 0.3, 5); k.tree('palm', 50, 400, 1.2); k.tree('palm', 912, 400, 1.2, -1); gulls(ctx, k, 5, 90); beast(ctx, k, 'pigeon', 380, 500, 0.66); beast(ctx, k, 'pigeon', 600, 506, 0.66, -1); },
  },

  'songshod-bhaban': {
    sun: [180, 88],
    far(g) { paintBackdrop(g, 314, 'day', false); treeline(g, 330, 40, 'far', 157); },
    near(g, k) {
      const c = lg(g, 0, 130, 0, 340, '#c9ccd2', '#8f949e'); const block = (x, w, y) => { rect(g, c, x, y, w, 336 - y); rect(g, lg(g, x, 0, x + w, 0, 'rgba(30,30,60,0.22)', 'rgba(255,255,255,0.2)'), x, y, w, 336 - y); for (let j = y + 24; j < 330; j += 26) rect(g, '#f4f2ec', x, j, w, 2.6); }; block(90, 130, 216); block(740, 130, 216); block(210, 120, 176); block(630, 120, 176); block(330, 300, 128); [[155, 270, 30], [805, 270, 30]].forEach(([x, y, r]) => { oval(g, '#4a4f5c', x, y, r); oval(g, '#2d313c', x + 3, y + 2, r - 4); }); [[270, 244], [690, 244]].forEach(([x, y]) => { poly(g, '#4a4f5c', [[x, y - 38], [x + 36, y + 34], [x - 36, y + 34]]); poly(g, '#2d313c', [[x + 2, y - 26], [x + 28, y + 30], [x - 24, y + 30]]); }); oval(g, '#4a4f5c', 480, 214, 54); oval(g, '#2d313c', 483, 217, 48); [[380, 268], [580, 268]].forEach(([x, y]) => { rect(g, '#4a4f5c', x - 21, y - 74, 42, 116); rect(g, '#2d313c', x - 17, y - 70, 38, 112); }); rect(g, '#2d313c', 446, 286, 68, 50);
      // Lake with the building upside down, red brick walk
      rect(g, lg(g, 0, 334, 0, 420, '#a9cfe0', '#4f8fb0'), 0, 336, W, 88); [[90, 130, 46], [740, 130, 46], [210, 120, 60], [630, 120, 60], [330, 300, 76]].forEach(([x, w, h]) => rect(g, lg(g, 0, 336, 0, 336 + h, 'rgba(190,196,206,0.75)', 'rgba(190,196,206,0.1)'), x, 337, w, h)); bricks(g, 0, 420, W, 120, '#b8583e', 9, 40, 15); paintGround(g, 420, 'concrete', 'day'); rect(g, 'rgba(176,80,54,0.5)', 0, 420, W, 120); rect(g, '#e6cbb0', 0, 416, W, 7); if (k.extra) { [[30, 440], [930, 440], [220, 434], [740, 434]].forEach(([x, y], i) => potted(g, x, y, 1.1, ['#ff6a8a', '#ffc53c'][i % 2])); } [120, 400, 560, 840].forEach((x) => streetLamp(g, x, 424, 120)); if (k.furn) bench(g, 330, 470); signpost(g, 650, 456, k.sign);
    },
    lights(g, k) { if (k.night) { [120, 400, 560, 840].forEach((x) => streetLampLight(g, x, 424, 120)); glow(g, 480, 240, 260, '255,226,170', 0.45); } },
    live(ctx, k) { paintRipples(ctx, 340, 74, k.tod, k.t); line(ctx, k.shade('#8d949e'), 3, [[480, 128], [480, 60]]); const f = (x) => sin(k.t * 3 + x * 0.14) * 2.4; ctx.fillStyle = k.shade('#1f7a4a'); ctx.beginPath(); ctx.moveTo(481, 62); for (let x = 0; x <= 48; x += 8) ctx.lineTo(481 + x, 62 + f(x)); for (let x = 48; x >= 0; x -= 8) ctx.lineTo(481 + x, 92 + f(x)); ctx.fill(); oval(ctx, k.shade('#e0303c'), 502, 77 + f(21), 8.6); k.tree('small', 30, 352, 0.7); k.tree('small', 930, 352, 0.7); gulls(ctx, k, 6, 90); },
  },

  'purono-bihar': {
    sun: [760, 96],
    far(g) { paintBackdrop(g, 320, 'day'); treeline(g, 334, 44, 'far', 167); lawn(g, 330); },
    near(g, k) {
      lawn(g, 366); // Stepped brick temple of Paharpur
      shadow(g, 480, 404, 330, 14); [[170, 620, 340, 60], [230, 500, 290, 54], [300, 360, 240, 54], [380, 200, 190, 54]].forEach(([x, w, y, h], i) => { bricks(g, x, y, w, h, ['#b5573f', '#bd6246', '#c46d4e', '#cc7856'][i], i + 2, 18, 8); rect(g, '#e6b090', x - 4, y - 5, w + 8, 7, 1); for (let q = 0; q < w / 46 - 1; q++) { rect(g, '#7a3426', x + 20 + q * 46, y + 14, 24, 26, 2); oval(g, '#e6b090', x + 32 + q * 46, y + 23, 5); path(g, '#e6b090', `M${x + 24 + q * 46} ${y + 38} q8 -14 16 0 Z`); } }); path(g, '#b5573f', 'M420 192 Q430 120 480 104 Q530 120 540 192 Z'); for (let i = 0; i < 5; i++) line(g, 'rgba(90,20,10,0.3)', 2, [[430 + i * 3, 178 - i * 15], [530 - i * 3, 178 - i * 15]]); leaves(g, [[438, 130, 11], [520, 150, 10], [306, 236, 10], [640, 288, 12], [200, 336, 12]], 'green', 3, 50); for (let i = 0; i < 12; i++) { const w = 66 + i * 5; rect(g, i % 2 ? '#dba080' : '#c4785a', 480 - w / 2, 190 + i * 17.6, w, 17.6); rect(g, 'rgba(80,20,10,0.24)', 480 - w / 2, 205 + i * 17.6, w, 2.4); }
      bricks(g, 0, 408, 250, 28, '#b5573f', 21, 20, 9); bricks(g, 710, 408, 250, 28, '#b5573f', 22, 20, 9); for (let i = 0; i < 20; i++) tuft(g, (i < 10 ? i * 26 : 710 + (i - 10) * 26), 408, 0.5, 'green', i); path(g, lg(g, 0, 400, 0, H, '#dcaa86', '#b07654'), 'M430 402 H530 L660 540 H300 Z'); if (k.extra) { [[290, 462, 1], [690, 464, 1]].forEach(([x, y]) => { bricks(g, x - 26, y - 30, 52, 32, '#a84f38', x, 16, 8); path(g, '#c9a48a', `M${x - 15} ${y - 30} q-2 -28 15 -46 q17 18 15 46 Z`); oval(g, '#8a6a58', x, y - 50, 6); }); } signpost(g, 780, 476, k.sign); if (k.furn) bench(g, 140, 476);
    },
    live(ctx, k) { k.tree('palm', 70, 400, 1.2); k.tree('palm', 890, 404, 1.2, -1); beast(ctx, k, 'goat', 240, 490, 0.6); gulls(ctx, k, 7, 110); butterflies(ctx, k); fireflies(ctx, k); },
  },

  'fire-station': {
    sun: [780, 80],
    far(g) { town(g, 106); },
    near(g, k) {
      road(g, 408); rect(g, lg(g, 0, 140, 0, 408, '#f0e4d0', '#cdb89c'), 90, 150, 620, 260); rect(g, '#c8283c', 80, 140, 640, 16, 2); board(g, k.sign || 'ফায়ার সার্ভিস ও সিভিল ডিফেন্স', 400, 184, 400, 40, '#c8283c', '#ffffff', '#f2c14e', 21); [[112, 184], [308, 184], [504, 184]].forEach(([x, w], i) => { rect(g, '#8f2026', x - 5, 222, w + 10, 188, 3); rect(g, '#2a2028', x, 228, w, 182); rect(g, lg(g, 0, 228, 0, 410, 'rgba(0,0,0,0.5)', 'rgba(120,90,80,0.25)'), x, 228, w, 182); if (i === 1) { for (let j = 0; j < 12; j++) { rect(g, j % 2 ? '#d8dde2' : '#c3c9d0', x, 228 + j * 15.2, w, 15.2); } } else { for (let j = 0; j < 3; j++) rect(g, '#d8dde2', x, 228 + j * 11, w, 10); } });
      rect(g, lg(g, 740, 0, 840, 0, '#c8283c', '#f07a78', '#b81f30'), 744, 70, 92, 340); for (let i = 0; i < 4; i++) { rect(g, '#fff0e0', 772, 120 + i * 66, 36, 40, 2); rect(g, '#3f6a84', 776, 124 + i * 66, 28, 32); } rect(g, '#fff0e0', 736, 62, 108, 12, 2); line(g, '#8d949e', 3, [[790, 62], [790, 20]]);
      // Fire engine coming out
      if (k.extra) { shadow(g, 250, 446, 180, 12); rect(g, lg(g, 0, 320, 0, 428, '#f04438', '#a8181f'), 96, 334, 220, 92, 8); path(g, lg(g, 0, 310, 0, 428, '#f04438', '#a8181f'), 'M312 320 H376 Q396 322 402 362 L410 384 V426 H312 Z'); path(g, '#9fd0e6', 'M322 330 H370 Q384 332 390 364 H322 Z'); shine(g, 322, 330, 62, 34); rect(g, '#f4f4f0', 96, 380, 314, 9); rect(g, '#f2c14e', 96, 392, 314, 4); for (let i = 0; i < 4; i++) { rect(g, steel(g, 106 + i * 50, 42), 106 + i * 50, 342, 42, 32, 2); } line(g, '#e6eaee', 4, [[90, 322], [330, 308]], [[90, 332], [330, 318]]); for (let i = 0; i < 13; i++) line(g, '#c3cad2', 2.6, [[98 + i * 18, 322 - i * 1], [98 + i * 18, 332 - i * 1]]); [150, 250, 366].forEach((x) => { oval(g, '#1b1c24', x, 430, 22); oval(g, '#aab4be', x, 430, 12); oval(g, '#e04438', x, 430, 5); }); oval(g, '#fff6c8', 404, 404, 6, 8); text(g, '১৬১৬৩', 206, 412, 18, '#ffffff', 120); } [[640, 440], [676, 444]].forEach(([x, y]) => { rect(g, lg(g, x - 9, 0, x + 9, 0, '#8f1820', '#f05a50', '#8f1820'), x - 9, y - 42, 18, 42, 6); rect(g, '#2a2a34', x - 4, y - 50, 8, 9, 2); });
    },
    lights(g, k) { if (k.night) { [204, 596].forEach((x) => glow(g, x, 320, 130, '255,220,160', 0.5)); glow(g, 406, 402, 90, '255,246,200', 0.7); townLamps(g, 106); } },
    live(ctx, k) { if (k.extra) { const a = sin(k.t * 8); rect(ctx, '#22242e', 330, 308, 44, 9, 3); oval(ctx, a > 0 ? '#ff4a3c' : '#7a1f24', 341, 308, 8, 7); oval(ctx, a > 0 ? '#1f3a7a' : '#4a8aff', 363, 308, 8, 7); glow(ctx, a > 0 ? 341 : 363, 306, 64, a > 0 ? '255,70,60' : '80,140,255', 0.6); } const f = sin(k.t * 2.6) * 3; path(ctx, k.shade('#c8283c'), `M791 20 Q806 ${24 + f} 824 20 V40 Q806 ${44 + f} 791 40 Z`); gulls(ctx, k, 3, 90); },
  },

  'nouka-baich': {
    sun: [700, 88],
    far(g) { paintBackdrop(g, 296, 'day'); treeline(g, 306, 50, 'far', 177); crowd(g, 318, 74, 0.46, 51); crowd(g, 328, 66, 0.52, 55, -10, 970, 0.3); rect(g, lg(g, 0, 328, 0, H, '#a8dbe2', '#4a9fb8', '#256f8f'), 0, 332, W, 210); },
    mid(ctx, k) {
      sunGlitter(ctx, k, 336, 90); paintRipples(ctx, 338, 120, k.tod, k.t);
      const team = (x, y, s, c, shirt, late) => { ctx.save(); ctx.translate(x, y + sin(k.t * 3 + late) * 1.4); ctx.scale(s, s); oval(ctx, 'rgba(10,40,60,0.3)', 0, 7, 250, 8); const row = sin(k.t * 4 + late); for (let i = 0; i < 13; i++) { const px = -168 + i * 27; line(ctx, k.shade('#d8b06a'), 3.4, [[px + 5, -24], [px - 8 + row * 15, 12]]); oval(ctx, k.shade('#8a5a30'), px - 9 + row * 15.6, 13, 4, 7); path(ctx, k.shade(shirt), `M${px - 9 + row * 3} -8 Q${px - 8 + row * 4} -34 ${px + 2 + row * 4} -35 Q${px + 11 + row * 3} -34 ${px + 9} -8 Z`); oval(ctx, k.shade('#b97a4c'), px + 3 + row * 5, -41, 6.4, 7); oval(ctx, k.shade('#241a1c'), px + 2 + row * 5, -44, 6.6, 5); rect(ctx, k.shade('#f2c14e'), px - 4 + row * 5, -44, 13, 2.6); } path(ctx, lg(ctx, 0, -18, 0, 10, k.shade(c), k.shade('#2a1a1c')), 'M-262 -56 Q-216 -10 -150 -9 H160 Q226 -12 268 -64 Q244 4 180 9 H-176 Q-236 2 -262 -56 Z'); path(ctx, k.shade('#ffe08a'), 'M-258 -48 Q-212 -7 -150 -6 H160 Q226 -9 264 -56 L260 -48 Q222 -2 160 0 H-150 Q-210 -1 -258 -48 Z'); for (let i = 0; i < 18; i++) oval(ctx, k.shade(i % 2 ? '#ffffff' : '#f2c14e'), -150 + i * 18, 4, 2.6); ctx.restore(); };
      team(((k.t * 34) % 1500) - 270, 384, 0.66, '#1f6f8f', '#3d9a6c', 0); team(((k.t * 38 + 420) % 1560) - 290, 434, 0.86, '#a8283c', '#f2a63c', 1.4);
    },
    near(g, k) { path(g, lg(g, 0, 460, 0, H, '#8fb85c', '#4a7c3c'), 'M0 466 Q240 452 480 464 T960 458 V540 H0 Z'); inside(g, 'M0 466 Q240 452 480 464 T960 458 V540 H0 Z', () => paintGround(g, 456, 'grass', 'day')); for (let i = 0; i < 40; i++) tuft(g, i * 25, 466 + (i % 3) * 3, 0.6, 'green', i); if (k.extra) { [[80, '#e0453c'], [880, '#2f9f6a']].forEach(([x, c]) => { rect(g, '#a87440', x - 3, 330, 6, 142); for (let i = 0; i < 4; i++) path(g, i % 2 ? '#fff4e2' : c, `M${x + 3} ${334 + i * 11} h46 l-7 5.5 l7 5.5 h-46 Z`); }); } board(g, k.sign || 'নৌকা বাইচ', 480, 480, 170, 32, '#fff3d6', '#a8283c', '#a8713c', 18); },
    live(ctx, k) { bunting(ctx, 82, 480, 340, -12, k.t); bunting(ctx, 480, 880, 340, -12, k.t + 1); k.tree('palm', 936, 470, 1.3, -1); gulls(ctx, k, 6, 110); },
  },

  'chhad-bagan': {
    sun: [760, 84],
    far(g) { town(g, 116); skyline(g, 400, 121, '#7f97b0', 20, 70, true); },
    near(g, k) {
      rect(g, lg(g, 0, 396, 0, H, '#d9a78a', '#a8745a'), 0, 396, W, 144); paintGround(g, 396, 'tile', 'day'); rect(g, '#f0e4d0', 0, 336, W, 62); rect(g, '#d6c4aa', 0, 388, W, 10); rect(g, '#fffaf0', 0, 328, W, 11); for (let i = 0; i < 27; i++) rect(g, '#d6c4aa', 12 + i * 36, 348, 18, 32, 9);
      // Pergola with vines
      [[250, 420], [450, 420]].forEach(([x, y]) => rect(g, lg(g, x - 6, 0, x + 6, 0, '#7a4f28', '#c08a50'), x - 6, 196, 12, y - 196)); [[236, 188], [236, 204]].forEach(([x, y]) => rect(g, '#a87440', x, y, 230, 8, 2)); for (let i = 0; i < 9; i++) rect(g, '#8a5a30', 240 + i * 26, 180, 8, 32, 2); leaves(g, [[250, 190, 24], [292, 184, 24], [336, 188, 25], [380, 184, 24], [424, 188, 25], [452, 196, 20], [244, 232, 15], [456, 238, 15]], 'green', 61, 56); const r = rng(19); for (let i = 0; i < 70; i++) { const x = 240 + r() * 220; rose(g, x, 176 + r() * 48, 0.8, ['#ff5fa8', '#ff8fc8', '#e0387a'][i % 3], '#b82a6a'); }
      const planter = (x, y, w, c, fl, j) => { leaves(g, Array.from({ length: floor(w / 20) }, (_, i) => [x + 10 + i * 20, y - 40 - (i % 2) * 8, 16]), 'green', j, 56); for (let i = 0; i < w / 5; i++) rose(g, x + 6 + r() * (w - 12), y - 30 - r() * 34, 0.84, fl[i % fl.length], '#9a2440'); rect(g, lg(g, 0, y - 30, 0, y, c, '#4a2a1c'), x, y - 30, w, 30, 3); rect(g, 'rgba(255,255,255,0.25)', x, y - 30, w, 3); shadow(g, x + w / 2, y + 1, w * 0.54, 5); }; planter(20, 424, 190, '#c8683c', ['#e8344f', '#ff6a5c'], 3); planter(500, 420, 150, '#2f7f8a', ['#ffd04a', '#fff4d0'], 5); planter(700, 426, 230, '#a8563c', ['#c48af0', '#ffffff'], 7);
      if (k.extra) { rect(g, '#22242e', 790, 232, 96, 104, 10); oval(g, '#3a3d4a', 838, 232, 48, 9); rect(g, 'rgba(255,255,255,0.14)', 800, 240, 9, 90, 3); text(g, 'পানি', 840, 288, 16, '#8d949e', 60); [[540, 462, '#e8742c'], [590, 468, '#e0303c']].forEach(([x, y, c], i) => { potted(g, x, y, 1.2); for (let q = 0; q < 6; q++) oval(g, c, x - 14 + q * 6, y - 42 - (q % 3) * 9, i ? 4 : 5.4, 5); }); rect(g, '#3d8f62', 246, 438, 26, 22, 3); path(g, '#3d8f62', 'M270 444 l20 -12 l3 4 l-20 16 Z'); } if (k.furn) { line(g, '#8d949e', 4, [[300, 214], [306, 400]], [[400, 214], [394, 400]]); rect(g, '#a87440', 300, 396, 100, 10, 3); rect(g, '#a87440', 300, 350, 100, 30, 4); } if (k.sign) board(g, k.sign, 350, 156, 180, 32, '#fff3d6', '#2f6a3a', '#a87440', 16);
    },
    lights(g, k) { if (k.night) { townLamps(g, 116); glow(g, 350, 300, 180, '255,214,140', 0.5); } },
    live(ctx, k) { fairyLights(ctx, 250, 450, 216, 9, k.t, k.tod !== 'day'); butterflies(ctx, k, 350); beast(ctx, k, 'pigeon', 620, 330, 0.5); beast(ctx, k, 'pigeon', 660, 330, 0.5, -1, 1); gulls(ctx, k, 5, 110); },
  },

  'megher-desh': {
    sun: [720, 96],
    far(g, k) { const c = k.tod === 'sunset' ? ['#ffe4d0', '#e8a8b0'] : ['#ffffff', '#cfe0f4']; const r = rng(7); for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) puff(g, i * 126 + r() * 50 - 30, 310 + j * 26, 0.9 + r() * 0.4, c[0], c[1]); g.lineWidth = 9; ['#ff6a6a', '#ffb04a', '#ffe66a', '#7ad88a', '#6ab8f0', '#a88af0'].forEach((q, i) => { g.globalAlpha = 0.55; ring(g, q, 9, 300, 380, 230 - i * 9, PI, TAU); g.globalAlpha = 1; }); },
    near(g, k) {
      const castle = '#e8e0fa'; const tower = (x, y, w, h, c) => { rect(g, lg(g, x - w / 2, 0, x + w / 2, 0, '#b8acd8', '#ffffff', '#c8bce4'), x - w / 2, y - h, w, h); poly(g, lg(g, x - w, 0, x + w, 0, c, '#ffe0f4'), [[x - w * 0.68, y - h], [x, y - h - w * 1.5], [x + w * 0.68, y - h]]); rect(g, '#f2c14e', x - w * 0.6, y - h - 2, w * 1.2, 7, 2); arch(g, '#7a6ab0', x, y - h + 46, w * 0.34, 32); line(g, '#f2c14e', 2, [[x, y - h - w * 1.5], [x, y - h - w * 1.5 - 20]]); poly(g, '#ff8ac0', [[x + 1, y - h - w * 1.5 - 20], [x + 20, y - h - w * 1.5 - 14], [x + 1, y - h - w * 1.5 - 8]]); }; tower(560, 380, 46, 190, '#a88af0'); tower(800, 380, 46, 190, '#a88af0'); rect(g, lg(g, 0, 250, 0, 390, '#ffffff', castle), 580, 262, 200, 130); for (let i = 0; i < 9; i++) rect(g, '#ffffff', 582 + i * 23, 250, 14, 14, 2); tower(680, 290, 62, 130, '#ff8ac0'); arch(g, '#f2c14e', 680, 392, 74, 98); arch(g, '#8a6ab8', 680, 392, 62, 90);
      const r = rng(12); for (let j = 0; j < 6; j++) for (let i = 0; i < 10; i++) puff(g, i * 112 + (j % 2) * 56 + r() * 20 - 30, 404 + j * 25, 1 + j * 0.08, j > 2 ? '#f0f6ff' : '#ffffff', j % 2 ? '#a9c0e6' : '#bccfee'); rect(g, lg(g, 0, 440, 0, H, 'rgba(255,255,255,0)', 'rgba(150,178,226,0.45)'), 0, 440, W, 100); if (k.extra) { for (let i = 0; i < 7; i++) { const y = 480 - i * 17; puff(g, 480 + i * 27, y, 0.5, '#fffaf0', '#f0dcc8'); } [[120, 420], [220, 440]].forEach(([x, y], i) => { rect(g, '#f2c14e', x - 2, y - 70, 5, 70, 2); const s = 15; for (let p = 0; p < 5; p++) poly(g, i ? '#ff8ac0' : '#ffe27a', [[x, y - 76], [x + cos(p * 1.257 - 1.9) * s * 0.5, y - 76 + sin(p * 1.257 - 1.9) * s * 0.5], [x + cos(p * 1.257 - 1.57) * s * 1.3, y - 76 + sin(p * 1.257 - 1.57) * s * 1.3], [x + cos(p * 1.257 - 1.25) * s * 0.5, y - 76 + sin(p * 1.257 - 1.25) * s * 0.5]]); }); } if (k.sign) board(g, k.sign, 330, 440, 180, 36, '#fffaf0', '#7a5ab0', '#f2c14e', 17);
    },
    lights(g, k) { if (k.night) { glow(g, 680, 350, 120, '255,220,160', 0.8); [[560, 220], [800, 220], [680, 190]].forEach(([x, y]) => glow(g, x, y, 34, '255,226,150', 0.9)); } },
    live(ctx, k) { for (let i = 0; i < 22; i++) { const a = max(0, sin(k.t * 1.8 + i * 2.3)); glow(ctx, (i * 173 + 40) % W, 120 + ((i * 67) % 360), 10, '255,246,190', a * 0.9); } for (let i = 0; i < 4; i++) puff(ctx, ((i * 300 + k.t * 12) % 1260) - 150, 470 + (i % 2) * 34, 1.2, 'rgba(255,255,255,0.45)', 'rgba(210,226,246,0.3)'); gulls(ctx, k, 5, 110, 20, '#ffffff'); },
  },

  'mishtir-desh': {
    sun: [760, 86],
    far(g) { hills(g, 320, 110, ['#ffc4e0', '#ff9fcb', '#ffb888'], 61, 220); [[130, 250], [420, 270], [700, 240]].forEach(([x, y]) => { for (let i = 0; i < 24; i++) oval(g, ['#ffffff', '#ffe27a', '#8ae0d0', '#ff6a9a'][i % 4], x + ((i * 37) % 120) - 60, y + ((i * 23) % 60), 2.4, 4.6, i); }); },
    near(g, k) {
      path(g, lg(g, 0, 372, 0, H, '#c8f0c0', '#7fd0a8'), 'M0 388 Q240 366 480 380 T960 374 V540 H0 Z'); path(g, lg(g, 0, 380, 0, H, '#a8683c', '#6d3c20'), 'M420 380 Q440 430 300 470 Q160 500 120 540 H620 Q560 480 580 440 Q590 410 530 380 Z'); path(g, 'rgba(255,220,180,0.3)', 'M440 386 Q470 430 350 474 Q240 504 220 540 H260 Q300 500 400 474 Q500 440 470 386 Z');
      // Gingerbread house
      shadow(g, 720, 424, 130, 12); rect(g, lg(g, 0, 290, 0, 420, '#d9904c', '#a8622c'), 620, 296, 200, 126, 4); path(g, '#8a4a24', 'M590 306 L720 196 L850 306 Z'); path(g, '#ffffff', 'M590 306 L720 196 L850 306 q-9 18 -20 2 q-10 20 -22 0 q-10 16 -22 -4 q-12 18 -22 -4 q-10 18 -22 -2 q-10 18 -24 0 q-10 16 -22 0 q-10 20 -24 2 q-10 16 -24 2 q-10 16 -22 0 q-12 18 -26 2 Z'); path(g, '#8a4a24', 'M634 282 L720 210 L806 282 Z'); for (let i = 0; i < 12; i++) oval(g, ['#ff5a8a', '#ffe27a', '#5ac8e0', '#8ad85a'][i % 4], 650 + (i % 6) * 28, 276 - (i > 5 ? 26 : 0), 6); rect(g, '#6d3418', 696, 344, 48, 78, 22); oval(g, '#ffe27a', 734, 386, 4); [[650, 336], [772, 336]].forEach(([x, y]) => { rect(g, '#ffffff', x - 3, y - 3, 34, 38, 5); rect(g, '#ffe8a0', x, y, 28, 32, 4); line(g, '#ffffff', 3, [[x + 14, y], [x + 14, y + 32]], [[x, y + 16], [x + 28, y + 16]]); });
      const lolly = (x, y, s, a, b) => { rect(g, '#ffffff', x - 3 * s, y - 120 * s, 6 * s, 122 * s, 2); oval(g, a, x, y - 142 * s, 36 * s); g.lineCap = 'round'; for (let i = 0; i < 3; i++) ring(g, b, 7 * s, x, y - 142 * s, (28 - i * 10) * s, i * 1.4, i * 1.4 + 4.4); oval(g, 'rgba(255,255,255,0.45)', x - 13 * s, y - 158 * s, 8 * s, 5 * s, -0.6); }; lolly(90, 430, 1.2, '#ff5a8a', '#ffffff'); lolly(200, 410, 0.86, '#5ac8e0', '#fff4a8'); lolly(900, 426, 1.1, '#a86af0', '#ffd0f0'); const cane = (x, y, s, d) => { g.strokeStyle = '#ffffff'; g.lineWidth = 15 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 90 * s); g.quadraticCurveTo(x, y - 128 * s, x + d * 30 * s, y - 128 * s); g.quadraticCurveTo(x + d * 54 * s, y - 126 * s, x + d * 54 * s, y - 98 * s); g.stroke(); for (let i = 0; i < 6; i++) line(g, '#e8304a', 6 * s, [[x - 6 * s, y - 4 - i * 17 * s], [x + 6 * s, y - 14 - i * 17 * s]]); line(g, '#e8304a', 6 * s, [[x + d * 20 * s, y - 133 * s], [x + d * 27 * s, y - 121 * s]], [[x + d * 48 * s, y - 112 * s], [x + d * 60 * s, y - 106 * s]]); }; cane(330, 424, 0.9, 1); cane(560, 420, 0.8, -1);
      if (k.extra) { [[270, 448, '#ff8ab0'], [860, 456, '#8ad8c0'], [640, 470, '#ffd27a']].forEach(([x, y, c]) => { shadow(g, x, y, 26, 5); path(g, '#d9a05c', `M${x - 22} ${y - 22} h44 l-7 22 h-30 Z`); for (let i = 0; i < 5; i++) line(g, 'rgba(120,60,20,0.3)', 1.6, [[x - 16 + i * 8, y - 21], [x - 13 + i * 6.4, y - 1]]); oval(g, c, x, y - 28, 25, 13); oval(g, c, x, y - 40, 17, 11); oval(g, '#ffffff', x - 6, y - 44, 5, 3); oval(g, '#e8304a', x, y - 52, 5); }); } signpost(g, 470, 430, k.sign);
    },
    lights(g, k) { if (k.night) glow(g, 720, 360, 130, '255,216,140', 0.8); },
    live(ctx, k) { for (let i = 0; i < 18; i++) { const u = (k.t * 0.07 + i * 0.137) % 1; oval(ctx, ['#ff8ab0', '#ffe27a', '#8ae0f0', '#ffffff'][i % 4], (i * 97 + sin(k.t + i) * 20) % W, u * 520, 2.4, 4.6, k.t + i); } const p = 0.5 + 0.5 * sin(k.t * 2); smoke(ctx, 780, 226, k.t, 4, '255,214,236'); glow(ctx, 90, 260, 50, '255,255,255', p * 0.3); butterflies(ctx, k, 360); },
  },

  'dinosaur-jug': {
    sun: [700, 110],
    far(g) { hills(g, 320, 120, ['#9ab8a8', '#7aa088', '#5f8a6a'], 71, 230); path(g, lg(g, 0, 150, 0, 330, '#7a6068', '#5a4a50'), 'M560 330 L680 160 L700 168 L724 158 L860 330 Z'); oval(g, '#ff8a3c', 702, 164, 20, 5); rect(g, lg(g, 0, 326, 0, H, '#a8cf7a', '#4f8a48'), 0, 326, W, 220); },
    mid(ctx, k) {
      for (let i = 0; i < 5; i++) { const u = (k.t * 0.1 + i / 5) % 1; oval(ctx, `rgba(120,100,110,${0.5 * (1 - u)})`, 702 + u * 60 + sin(i) * 12, 156 - u * 90, 14 + u * 34, 10 + u * 24); }
      // A long neck grazes behind the trees
      const a = sin(k.t * 0.6) * 9; const c = k.shade('#6a9a8a'); const d = k.shade('#4f7a70'); ctx.save(); ctx.translate(260, 372); ctx.lineCap = 'round'; [[-58, 7], [44, 7]].forEach(([x, w]) => { rect(ctx, d, x + 18, -60, 22, 64, w); rect(ctx, c, x, -60, 24, 68, w); }); path(ctx, c, `M-210 -40 Q-130 -70 -80 -110 Q0 -150 70 -104 Q110 -160 ${150 + a} -236 L${176 + a} -230 Q150 -130 96 -58 Q40 -28 -60 -34 Q-130 -40 -210 -40 Z`); path(ctx, c, `M${146 + a} -234 Q${150 + a} -258 ${176 + a} -254 Q${206 + a} -250 ${210 + a} -236 Q${196 + a} -222 ${168 + a} -224 Z`); oval(ctx, '#ffffff', 172 + a, -244, 4); oval(ctx, '#1c1418', 173 + a, -244, 2); for (let i = 0; i < 9; i++) oval(ctx, 'rgba(40,70,64,0.3)', -60 + i * 16, -104 + (i % 3) * 14, 7, 5); ctx.restore();
      // Flying ones
      if (k.wild) for (let i = 0; i < 3; i++) { const x = ((k.t * (28 + i * 6) + i * 340) % 1160) - 100; const y = 90 + i * 34 + sin(k.t + i) * 8; const f = sin(k.t * 5 + i) * 12; path(ctx, k.shade('#8a5a54'), `M${x} ${y} Q${x - 18} ${y - 14 - f} ${x - 46} ${y - 4 - f} Q${x - 22} ${y + 2} ${x - 6} ${y + 8} L${x + 6} ${y + 8} Q${x + 22} ${y + 2} ${x + 46} ${y - 4 - f} Q${x + 18} ${y - 14 - f} ${x} ${y} Z`); poly(ctx, k.shade('#8a5a54'), [[x + 2, y - 2], [x + 26, y + 3], [x + 2, y + 6]]); }
    },
    near(g, k) {
      const d = 'M0 394 Q240 370 480 388 T960 380 V540 H0 Z'; path(g, '#6fa850', d); inside(g, d, () => grass(g, 372, H, ['#96c860', '#5f9c48', '#33703a'])); dirtRoad(g, 462, 514, 12, ['#c99a6c', '#a0703f']); const fern = (x, y, s) => { for (let i = 0; i < 9; i++) { const a = PI * (1.06 + i * 0.11); const l = 62 * s; const [tx, ty] = [x + cos(a) * l, y + sin(a) * l * 0.9 + 12 * s]; g.strokeStyle = ['#3f8a44', '#5fae54', '#2f6f3c'][i % 3]; g.lineWidth = 2.6 * s; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + cos(a) * l * 0.6, y + sin(a) * l, tx, ty); g.stroke(); for (let q = 2; q < 9; q++) { const u = q / 9; const px = x + (tx - x) * u; const py = y + (ty - y) * u - sin(u * PI) * l * 0.2; oval(g, ['#5fae54', '#7cc864'][q % 2], px - 3 * s, py, 7 * s * (1.1 - u * 0.6), 2.2 * s, a + 1); oval(g, '#4a9a4c', px + 3 * s, py, 7 * s * (1.1 - u * 0.6), 2.2 * s, a - 1); } } }; [[70, 430, 1.4], [170, 416, 1], [840, 430, 1.4], [920, 418, 1.1], [420, 410, 0.9]].forEach(([x, y, s]) => fern(x, y, s)); if (k.extra) { shadow(g, 640, 446, 70, 9); path(g, '#a87c4c', 'M570 446 Q580 420 640 418 Q700 420 710 446 Q640 458 570 446 Z'); for (let i = 0; i < 20; i++) line(g, ['#8a5f30', '#d0a468'][i % 2], 2.4, [[574 + i * 6.6, 444 - (i % 3) * 5], [586 + i * 6.4, 434 - (i % 4) * 3]]); [[614, 424, '#f4ecd4'], [642, 420, '#e6f0e0'], [668, 425, '#f8e6d0']].forEach(([x, y, c], i) => { oval(g, c, x, y, 13, 17, (i - 1) * 0.2); for (let q = 0; q < 5; q++) oval(g, 'rgba(110,150,110,0.6)', x - 6 + (q * 5) % 13, y - 9 + q * 4.4, 2, 1.6); }); rock(g, 760, 432, 80, 46, 7); [[300, 480], [356, 492], [412, 482]].forEach(([x, y]) => { oval(g, 'rgba(80,44,20,0.35)', x, y, 13, 6); [-8, 0, 8].forEach((q) => oval(g, 'rgba(80,44,20,0.35)', x + q + 10, y - 5 + abs(q) * 0.2, 4, 2.4)); }); } signpost(g, 510, 440, k.sign);
    },
    live(ctx, k) { k.tree('palm', 30, 420, 1.5); k.tree('palm', 560, 390, 1); k.tree('palm', 940, 410, 1.4, -1); butterflies(ctx, k); fireflies(ctx, k); },
  },

  'mongol-groho': {
    space: true,
    far(g) { rect(g, lg(g, 0, 90, 0, 360, 'rgba(160,70,50,0)', 'rgba(224,120,80,0.75)'), 0, 90, W, 280); glow(g, 190, 100, 70, '255,240,220', 0.6); oval(g, '#fff6e6', 190, 100, 17); oval(g, '#c8a088', 700, 70, 20); oval(g, 'rgba(90,50,40,0.4)', 706, 74, 17); oval(g, '#b89080', 820, 120, 10); hills(g, 330, 100, ['#b8644a', '#a04f3a', '#8a3f30'], 81, 260); },
    near(g, k) {
      rect(g, lg(g, 0, 366, 0, H, '#d9805a', '#a84c34', '#7a3226'), 0, 372, W, 168); paintGround(g, 380, 'sand', 'day'); rect(g, 'rgba(190,84,54,0.62)', 0, 372, W, 168); const r = rng(5); [[200, 470, 70], [620, 500, 90], [840, 440, 50], [420, 420, 36]].forEach(([x, y, q]) => { oval(g, '#e8a07a', x, y - 3, q, q * 0.2); oval(g, '#7a3226', x, y, q * 0.9, q * 0.16); oval(g, '#a04f3a', x + 4, y + 2, q * 0.8, q * 0.12); }); for (let i = 0; i < 70; i++) { const y = 384 + r() * 150; oval(g, i % 2 ? '#8a3f30' : '#e09a74', r() * W, y, 2 + (y - 380) * 0.03, 1.2 + (y - 380) * 0.016); } [[40, 430, 130, 110], [920, 420, 110, 84]].forEach(([x, y, w, h], i) => rock(g, x, y, w, h, 90 + i, ['#d9805a', '#a04f3a', '#5f261e']));
      // Base dome, tunnel and rover
      shadow(g, 690, 420, 150, 12); path(g, lg(g, 560, 220, 820, 420, '#f4f8fc', '#a8b4c4'), 'M560 418 Q560 270 690 264 Q820 270 820 418 Z'); inside(g, 'M560 418 Q560 270 690 264 Q820 270 820 418 Z', () => { for (let i = 0; i < 6; i++) line(g, '#8d9ab0', 2, [[690, 262], [556 + i * 54, 420]]); for (let j = 1; j < 4; j++) { g.strokeStyle = '#8d9ab0'; g.lineWidth = 2; g.beginPath(); g.ellipse(690, 420, 130 - j * 2, 156 - j * 40, 0, PI, TAU); g.stroke(); } }); [[620, 352], [690, 336], [760, 352]].forEach(([x, y]) => { oval(g, '#5d6a80', x, y, 18); oval(g, '#8fe0ff', x, y, 14); oval(g, 'rgba(255,255,255,0.6)', x - 5, y - 5, 4); }); rect(g, '#5d6a80', 662, 372, 56, 48, 8); rect(g, '#dfe6f0', 667, 377, 46, 43, 6); rect(g, '#ff8a3c', 687, 390, 6, 18, 2); rect(g, lg(g, 0, 384, 0, 418, '#e6ecf4', '#8d9ab0'), 816, 384, 90, 34, 8); for (let i = 0; i < 5; i++) rect(g, '#8d9ab0', 826 + i * 16, 384, 3, 34);
      if (k.extra) { shadow(g, 330, 440, 84, 8); rect(g, '#e6ecf4', 270, 380, 120, 30, 6); rect(g, '#ff8a3c', 270, 398, 120, 5); line(g, '#8d9ab0', 5, [[278, 410], [262, 428]], [[330, 410], [330, 428]], [[382, 410], [398, 428]]); [262, 330, 398].forEach((x) => { oval(g, '#2a2c38', x, 428, 14); oval(g, '#8d9ab0', x, 428, 7); }); poly(g, '#2f4f9a', [[256, 372], [350, 372], [366, 352], [272, 352]]); for (let i = 1; i < 5; i++) line(g, '#8fb0f0', 1.2, [[256 + i * 19, 372], [272 + i * 19, 352]]); line(g, '#8d9ab0', 4, [[380, 380], [380, 332]]); rect(g, '#e6ecf4', 366, 318, 30, 16, 4); oval(g, '#2a3a5a', 388, 326, 4.4); line(g, '#c3cad2', 3, [[500, 424], [500, 318]]); } rect(g, '#1f7a4a', 502, 320, 42, 26); oval(g, '#e0303c', 520, 333, 8); if (k.sign) board(g, k.sign, 690, 244, 180, 32, '#22304a', '#8fe0ff', '#dfe6f0', 15);
    },
    lights(g, k) { [[620, 352], [690, 336], [760, 352]].forEach(([x, y]) => glow(g, x, y, k.night ? 44 : 26, '150,226,255', 0.6)); },
    live(ctx, k) { for (let i = 0; i < 24; i++) { const x = ((i * 91 + k.t * (40 + (i % 5) * 12)) % 1080) - 60; oval(ctx, 'rgba(255,190,150,0.35)', x, 380 + ((i * 47) % 150), 15, 1.4); } const on = sin(k.t * 4) > 0; oval(ctx, on ? '#ff5a4a' : '#7a2a28', 690, 260, 5); if (on) glow(ctx, 690, 260, 34, '255,90,70', 0.7); if (k.extra) { const a = sin(k.t * 0.8) * 8; oval(ctx, '#e6ecf4', 846 + a * 0.2, 366, 18, 7, -0.5 + a * 0.02); line(ctx, '#8d9ab0', 3, [[846, 384], [846, 366]]); } for (let d = 0; d < 2; d++) { const u = (k.t * 0.06 + d * 0.5) % 1; ctx.strokeStyle = `rgba(255,196,160,${0.3 * sin(u * PI)})`; ctx.lineWidth = 7; ctx.beginPath(); for (let i = 0; i < 9; i++) ctx.lineTo(u * 900 + sin(i * 1.2 + k.t * 5) * (4 + i * 2.6), 400 - i * 15); ctx.stroke(); } },
  },

  'borof-prasad': {
    sun: [480, 100],
    far(g) { hills(g, 320, 190, ['#c8e0f4', '#a8cbea', '#8ab4de'], 91, 250); [[130, 190], [430, 170], [760, 186]].forEach(([x, y]) => poly(g, 'rgba(255,255,255,0.7)', [[x - 60, y + 70], [x - 14, y + 6], [x + 20, y + 24], [x + 70, y + 84], [x + 20, y + 60], [x - 16, y + 74]])); for (let i = 0; i < 14; i++) pine(g, i * 74 + 6, 352 + (i % 3) * 6, 74 + (i % 4) * 12, ['#3f6a84', '#5a8aa4', '#8ab4c8'], true); },
    near(g, k) {
      rect(g, lg(g, 0, 356, 0, H, '#f4fbff', '#b9d8f0', '#8ab8e0'), 0, 372, W, 168); path(g, lg(g, 0, 356, 0, 400, '#ffffff', '#dcecfa'), 'M0 380 Q240 352 480 366 T960 358 V410 H0 Z'); const ice = (x, w, h, d = 1) => { rect(g, lg(g, x - w / 2, 0, x + w / 2, 0, '#7fb8e8', '#e8f8ff', '#8ac4f0'), x - w / 2, 384 - h, w, h); poly(g, lg(g, x - w, 0, x + w, 0, '#5a9ad8', '#e0f6ff', '#6aaae0'), [[x - w * 0.62, 384 - h], [x, 384 - h - w * 1.9 * d], [x + w * 0.62, 384 - h]]); line(g, 'rgba(255,255,255,0.8)', 1.6, [[x, 384 - h - w * 1.9 * d], [x + w * 0.1, 384 - h]]); arch(g, '#4a84c0', x, 384 - h + 52, w * 0.36, 38); for (let i = 1; i < h / 30; i++) line(g, 'rgba(255,255,255,0.4)', 1.4, [[x - w / 2, 384 - h + i * 30], [x + w / 2, 384 - h + i * 30 - 8]]); }; ice(300, 50, 150); ice(660, 50, 150); ice(380, 62, 200); ice(580, 62, 200); rect(g, lg(g, 0, 220, 0, 384, '#dff2ff', '#8ac0ec'), 320, 250, 320, 134); ice(480, 92, 220, 0.9); arch(g, '#ffffff', 480, 384, 96, 128); arch(g, '#3f78b8', 480, 384, 78, 114); for (let i = 0; i < 5; i++) ring(g, 'rgba(200,236,255,0.6)', 2, 480, 312, 8 + i * 7, PI, TAU); for (let i = 0; i < 7; i++) { const w = 130 + i * 24; rect(g, i % 2 ? '#e8f6ff' : '#c4e0f6', 480 - w / 2, 384 + i * 9, w, 9); }
      [[110, 440, 110], [170, 430, 70], [840, 436, 100], [900, 448, 130], [60, 460, 70]].forEach(([x, y, h], i) => { crystal(g, x, y, h, '#8ac8f4', '#dff6ff', (i % 2 ? 1 : -1) * h * 0.1); crystal(g, x + h * 0.3, y, h * 0.56, '#6ab0e8', '#c4ecff', h * 0.12); }); if (k.extra) { shadow(g, 280, 470, 36, 6); oval(g, '#ffffff', 280, 448, 30, 25); oval(g, '#ffffff', 280, 408, 22, 20); oval(g, '#ffffff', 280, 376, 16, 15); oval(g, 'rgba(120,170,220,0.25)', 288, 452, 20, 18); [[274, 373], [286, 373]].forEach(([x, y]) => oval(g, '#1c2430', x, y, 2.2)); poly(g, '#f08a2c', [[280, 378], [300, 381], [280, 383]]); rect(g, '#d8304a', 264, 388, 33, 7, 3); rect(g, '#d8304a', 290, 390, 7, 24, 2); line(g, '#6d4a34', 3, [[260, 408], [232, 392]], [[300, 408], [328, 390]]); } if (k.sign) board(g, k.sign, 700, 456, 170, 36, '#e8f6ff', '#2a5a9a', '#6aaae0', 17);
    },
    lights(g, k) { glow(g, 480, 340, k.night ? 200 : 110, '150,220,255', 0.6); if (k.night) [300, 380, 580, 660].forEach((x) => glow(g, x, 250, 46, '170,226,255', 0.7)); },
    live(ctx, k) { for (let i = 0; i < 70; i++) { const u = (k.t * (0.06 + (i % 5) * 0.012) + i * 0.0731) % 1; oval(ctx, 'rgba(255,255,255,0.85)', (i * 137 + sin(k.t * 0.8 + i) * 22) % W, u * 540, 1.2 + (i % 4) * 0.7); } for (let i = 0; i < 9; i++) glow(ctx, 60 + ((i * 211) % 860), 250 + ((i * 83) % 190), 12, '255,255,255', max(0, sin(k.t * 2 + i * 1.9))); if (k.night) for (let j = 0; j < 3; j++) { ctx.strokeStyle = `rgba(${['120,255,190', '120,210,255', '200,150,255'][j]},0.16)`; ctx.lineWidth = 34; ctx.beginPath(); for (let x = -20; x <= 980; x += 40) ctx.lineTo(x, 84 + j * 30 + sin(x * 0.008 + k.t * 0.4 + j) * 26); ctx.stroke(); } },
  },

  'jolodossu-jahaj': {
    sun: [740, 96],
    far(g) { rect(g, lg(g, 0, 250, 0, H, '#8fd0e0', '#2f8ab0', '#1a5578'), 0, 256, W, 290); hills(g, 262, 26, ['#7fa8b0'], 101, 380); rect(g, lg(g, 0, 250, 0, H, '#8fd0e0', '#2f8ab0', '#1a5578'), 0, 268, W, 280); },
    mid(ctx, k) { sunGlitter(ctx, k, 270, 90); paintRipples(ctx, 272, 120, k.tod, k.t); sailBoat(ctx, 940 - ((k.t * 8) % 1060), 292, 0.5, k.t, '#3a3a48'); },
    near(g, k) {
      // Deck boards, rail, mast and sail
      rect(g, lg(g, 0, 388, 0, H, '#b9824c', '#7a4c28'), 0, 388, W, 152); paintGround(g, 388, 'wood', 'day'); rect(g, 'rgba(110,62,30,0.3)', 0, 388, W, 152); rect(g, lg(g, 0, 318, 0, 332, '#a8683c', '#6d3f20'), 0, 322, W, 13, 2); for (let i = 0; i < 25; i++) path(g, lg(g, i * 40, 0, i * 40 + 18, 0, '#6d3f20', '#b9824c'), `M${i * 40 + 4} 334 h12 q5 13 -2 26 q7 13 2 32 h-12 q-5 -18 2 -32 q-7 -13 -2 -26 Z`); rect(g, lg(g, 0, 384, 0, 402, '#a8683c', '#5d351a'), 0, 386, W, 13);
      rect(g, lg(g, 466, 0, 494, 0, '#5d351a', '#b9824c', '#5d351a'), 466, 0, 28, 424); [[80, 300], [180, 360]].forEach(([y, w]) => rect(g, '#6d3f20', 480 - w / 2, y - 44, w, 9, 4)); path(g, lg(g, 320, 0, 640, 0, '#d9cdb4', '#fffaf0', '#cfc0a4'), 'M318 46 H642 Q662 150 690 268 Q480 308 270 268 Q298 150 318 46 Z'); for (let i = 0; i < 5; i++) line(g, 'rgba(110,80,50,0.22)', 2, [[336 + i * 72, 48], [306 + i * 87, 276]]); oval(g, '#22202c', 480, 150, 40, 38); rect(g, '#22202c', 460, 178, 40, 24, 5); [[466, 150], [495, 150]].forEach(([x, y]) => oval(g, '#fffaf0', x, y, 10, 11)); poly(g, '#fffaf0', [[480, 164], [475, 174], [486, 174]]); [468, 478, 488].forEach((x) => rect(g, '#fffaf0', x, 188, 4, 13, 1)); line(g, '#22202c', 10, [[420, 216], [540, 246]], [[540, 216], [420, 246]]); g.lineCap = 'butt'; [[-1], [1]].forEach(([d]) => { for (let i = 0; i < 4; i++) line(g, '#8a6a48', 2, [[480 + d * 12, 12], [480 + d * (200 + i * 56), 326]]); for (let j = 1; j < 9; j++) line(g, '#8a6a48', 1.5, [[480 + d * (12 + j * 21), 12 + j * 35], [480 + d * (12 + j * 39.5), 12 + j * 35]]); });
      if (k.extra) { [[130, 430], [840, 432]].forEach(([x, y], i) => { const d = i ? -1 : 1; shadow(g, x, y, 62, 8); rect(g, '#8a5630', x - 40, y - 26, 80, 22, 3); g.save(); g.translate(x, y - 34); g.scale(d, 1); g.rotate(-0.12); rect(g, lg(g, 0, -14, 0, 14, '#5d6270', '#23252e'), -44, -14, 96, 28, 8); rect(g, '#23252e', 46, -17, 12, 34, 3); oval(g, '#23252e', -46, 0, 8); g.restore(); [-26, 26].forEach((q) => { oval(g, '#5d351a', x + q, y - 6, 12); oval(g, '#b9824c', x + q, y - 6, 5); }); }); barrel(g, 270, 436, 1.1); barrel(g, 312, 444, 1); shadow(g, 660, 446, 54, 8); rect(g, '#8a5630', 614, 408, 92, 38, 4); path(g, '#a8683c', 'M612 410 Q612 376 660 374 Q708 376 708 410 Z'); [620, 696].forEach((x) => rect(g, '#f2c14e', x, 378, 7, 68, 2)); rect(g, '#f2c14e', 650, 402, 20, 18, 3); for (let i = 0; i < 9; i++) oval(g, '#ffd84a', 626 + i * 8.6, 408 - (i % 3) * 4, 5, 3); }
      if (k.furn) { shadow(g, 760, 410, 30, 5); rect(g, '#6d3f20', 756, 340, 8, 72); ring(g, '#8a5630', 7, 760, 330, 32); for (let i = 0; i < 8; i++) line(g, '#a8683c', 4.4, [[760, 330], [760 + cos(i * 0.785) * 44, 330 + sin(i * 0.785) * 44]]); oval(g, '#f2c14e', 760, 330, 8); } if (k.sign) board(g, k.sign, 480, 360, 190, 34, '#e6d2a4', '#3a2418', '#6d3f20', 17);
    },
    lights(g, k) { if (k.night) [200, 600].forEach((x) => glow(g, x, 330, 90, '255,196,110', 0.7)); },
    live(ctx, k) { const f = (x) => sin(k.t * 3.4 + x * 0.1) * 3; ctx.fillStyle = '#1c1a26'; ctx.beginPath(); ctx.moveTo(494, 4); for (let x = 0; x <= 60; x += 10) ctx.lineTo(494 + x, 4 + f(x)); for (let x = 60; x >= 0; x -= 10) ctx.lineTo(494 + x, 34 + f(x)); ctx.fill(); oval(ctx, '#ffffff', 520, 17 + f(26), 6); line(ctx, '#ffffff', 2, [[510, 26 + f(20)], [530, 28 + f(34)]], [[530, 24 + f(34)], [510, 29 + f(20)]]); beast(ctx, k, 'parrot', 300, 394, 0.72); gulls(ctx, k, 8, 110); [200, 600].forEach((x, i) => { const a = sin(k.t * 1.3 + i) * 3; line(ctx, '#3a2a20', 1.6, [[x, 304], [x + a, 320]]); rect(ctx, '#3a2a20', x + a - 7, 320, 14, 18, 2); rect(ctx, '#ffd27a', x + a - 5, 322, 10, 14, 1); }); },
  },

  'bhobissot-shohor': {
    sun: [720, 90],
    far(g) { const r = rng(9); for (let i = 0; i < 22; i++) { const x = i * 46 - 14; const h = 120 + r() * 170; const w = 28 + r() * 26; path(g, lg(g, x, 0, x + w, 0, '#8aa8d8', '#c8dcf8'), `M${x} 380 V${380 - h} Q${x + w / 2} ${380 - h - 34} ${x + w} ${380 - h} V380 Z`); for (let j = 0; j < h / 15 - 1; j++) rect(g, j % 3 ? 'rgba(255,255,255,0.45)' : 'rgba(90,220,255,0.7)', x + 5, 384 - h + j * 15, w - 10, 4, 2); } },
    near(g, k) {
      const tower = (x, w, h, c, d) => { path(g, lg(g, x, 0, x + w, 0, c, '#f0f8ff', d), `M${x} 404 L${x + w * 0.12} ${404 - h} Q${x + w / 2} ${404 - h - w * 0.5} ${x + w * 0.88} ${404 - h} L${x + w} 404 Z`); for (let j = 0; j < h / 22 - 1; j++) rect(g, j % 4 === 1 ? '#7af0ff' : '#3f5a8a', x + w * 0.16, 404 - h + 12 + j * 22, w * 0.68, 9, 4); rect(g, '#ffffff', x + w * 0.48, 404 - h - w * 0.5 - 20, 3, 32); oval(g, '#ff5a8a', x + w * 0.495, 404 - h - w * 0.5 - 22, 4); }; tower(30, 120, 300, '#6a88c8', '#4a68a8'); tower(170, 84, 220, '#8a78d0', '#5f50a8'); tower(720, 96, 250, '#5fa8b8', '#3f7f98'); tower(826, 124, 320, '#6a88c8', '#4a68a8'); oval(g, '#6a7ac0', 480, 250, 100, 22); oval(g, '#e6f0ff', 480, 244, 100, 20); path(g, 'rgba(150,230,255,0.75)', 'M410 242 Q420 176 480 172 Q540 176 550 242 Z'); shine(g, 420, 180, 110, 60, 0.35); path(g, lg(g, 460, 0, 500, 0, '#8a9ad0', '#f0f8ff', '#8a9ad0'), 'M462 262 H498 L514 404 H446 Z');
      rect(g, lg(g, 0, 400, 0, H, '#c8d4ec', '#8494bc'), 0, 400, W, 140); paintGround(g, 400, 'gloss', 'day'); rect(g, 'rgba(170,190,226,0.5)', 0, 400, W, 140); for (let i = -6; i < 7; i++) line(g, i % 2 ? 'rgba(90,230,255,0.5)' : 'rgba(255,255,255,0.4)', 2.4, [[480 + i * 60, 400], [480 + i * 150, 540]]); rect(g, '#5ae6ff', 0, 400, W, 4); [[300, 430], [640, 430]].forEach(([x, y], i) => { shadow(g, x, y, 42, 6); rect(g, lg(g, x - 36, 0, x + 36, 0, '#a8b8dc', '#ffffff', '#a8b8dc'), x - 36, y - 24, 72, 24, 8); leaves(g, [[x - 18, y - 38, 15], [x + 4, y - 46, 18], [x + 22, y - 36, 14]], 'green', i + 4, 56); oval(g, '#ff8ad0', x - 8, y - 48, 4); oval(g, '#8af0ff', x + 16, y - 42, 4); }); if (k.extra) { rect(g, 'rgba(40,60,130,0.7)', 560, 292, 110, 66, 8); text(g, k.sign || 'শহর ২১০০', 615, 318, 17, '#8af0ff', 96); text(g, 'তাপমাত্রা ২৫°', 615, 340, 11, '#ffffff', 96); rect(g, '#8494bc', 612, 358, 5, 46); }
    },
    lights(g, k) { if (k.night) { [90, 212, 768, 888].forEach((x) => glow(g, x, 260, 120, '120,220,255', 0.45)); glow(g, 480, 220, 120, '150,230,255', 0.6); } },
    live(ctx, k) { const car = (x, y, s, c, d) => { ctx.save(); ctx.translate(x, y); ctx.scale(s * d, s); glow(ctx, 0, 14, 34, '110,230,255', 0.6); path(ctx, c, 'M-44 6 Q-38 -7 -20 -8 Q0 -22 20 -9 Q42 -6 46 5 Q40 13 0 13 Q-40 13 -44 6 Z'); path(ctx, 'rgba(190,240,255,0.9)', 'M-15 -8 Q0 -19 15 -8 Z'); oval(ctx, '#fff6c0', 43, 4, 4, 3); oval(ctx, '#ff5a6a', -42, 5, 3); ctx.restore(); }; for (let i = 0; i < 6; i++) { const d = i % 2 ? 1 : -1; const x = ((((k.t * (60 + i * 16) * d + i * 190) % 1120) + 1120) % 1120) - 80; car(x, 110 + i * 32 + sin(k.t * 1.6 + i) * 4, 0.6 + (i % 3) * 0.16, k.shade(['#ff5a8a', '#ffd04a', '#5ad0a0', '#8a78f0', '#ff8a4a', '#4ab8f0'][i]), d); } const y = 396 + sin(k.t * 2) * 3; ctx.save(); ctx.translate(400, y); oval(ctx, 'rgba(40,50,90,0.3)', 0, 466 - y, 20, 4); glow(ctx, 0, 38, 24, '110,230,255', 0.8); rect(ctx, '#f0f8ff', -17, -4, 34, 34, 12); rect(ctx, '#f0f8ff', -19, -38, 38, 30, 13); rect(ctx, '#22304a', -14, -32, 28, 17, 8); const bl = sin(k.t * 1.3) > 0.96 ? 0.6 : 4; oval(ctx, '#5ae6ff', -6, -24, 3, bl); oval(ctx, '#5ae6ff', 6, -24, 3, bl); line(ctx, '#a8b8dc', 4, [[-17, 6], [-28, 16 + sin(k.t * 3) * 4]], [[17, 6], [28, 2 - sin(k.t * 3) * 6]]); ctx.restore(); },
  },

  'jongol-mondir': {
    sun: [480, 90],
    far(g) { paintBackdrop(g, 326, 'day', false); treeline(g, 346, 170, 'far', 187); rect(g, 'rgba(210,236,180,0.28)', 0, 120, W, 230); treeline(g, 366, 60, 'deep', 188); },
    near(g, k) {
      grass(g, 372, H, ['#86b856', '#4f8e44', '#2a6034']); const st = ['#8a8f80', '#b9bca8', '#74786c']; const stone = (x, y, w, h, s) => { rect(g, lg(g, x, 0, x + w, 0, ...st), x, y, w, h, 2); const r = rng(s); for (let j = 0; j < h / 20; j++) for (let i = 0; i < w / 34; i++) { rect(g, r() > 0.5 ? 'rgba(255,255,230,0.1)' : 'rgba(30,40,30,0.13)', x + i * 34 - (j % 2) * 14 + 2, y + j * 20 + 1, 31, 18, 2); } for (let i = 0; i < w / 14; i++) oval(g, 'rgba(90,140,70,0.45)', x + r() * w, y + r() * h, 9, 5); };
      stone(270, 300, 420, 92, 1); stone(310, 236, 340, 66, 2); stone(360, 178, 240, 60, 3); path(g, lg(g, 400, 0, 560, 0, ...st), 'M390 180 L420 110 H440 L450 82 H510 L520 110 H540 L570 180 Z'); rect(g, '#22281f', 440, 262, 80, 130, 3); path(g, st[1], 'M428 264 H532 L520 246 H440 Z'); [[394, 352], [566, 352]].forEach(([x, y]) => { oval(g, '#9ea290', x, y - 46, 25, 29); rect(g, '#8a8f80', x - 27, y - 24, 54, 64, 4); [[-9, -50], [9, -50]].forEach(([a, b]) => { oval(g, '#2a3024', x + a, y + b, 6, 4); oval(g, '#e8d27a', x + a, y + b, 2); }); path(g, '#2a3024', `M${x - 11} ${y - 32} q11 9 22 0 q-11 4 -22 0 Z`); rect(g, '#b9bca8', x - 30, y - 74, 60, 8, 3); }); for (let i = 0; i < 7; i++) { const w = 104 + i * 18; rect(g, i % 2 ? '#a8ac9a' : '#8f9384', 480 - w / 2, 390 + i * 10, w, 10, 1); rect(g, 'rgba(30,40,30,0.25)', 480 - w / 2, 398 + i * 10, w, 2); }
      leaves(g, [[300, 236, 17], [340, 232, 13], [640, 300, 18], [600, 178, 15], [420, 112, 12], [280, 300, 16], [672, 306, 13]], 'green', 8, 56); g.strokeStyle = '#4f7a3a'; g.lineWidth = 3; [[300, 240, 330], [330, 238, 300], [640, 304, 380], [604, 182, 262], [424, 116, 170]].forEach(([x, y, b], j) => { g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 9, y + (b - y) * 0.3, x - 9, y + (b - y) * 0.6, x + 3, b); g.stroke(); for (let q = y + 8; q < b; q += 11) oval(g, '#6fae4c', x + (q % 2 ? 5 : -5), q, 5, 3, j); });
      [[130, 430, 34], [850, 430, 36]].forEach(([x, y, w], i) => { trunk(g, x, y, 380, w, i ? -30 : 30, ['#3f3426', '#6d5a40', '#8f7a58']); [-2, -1, 1, 2].forEach((d) => path(g, '#5a4a34', `M${x + d * w * 0.4} ${y - 60} Q${x + d * w * 1.1} ${y - 10} ${x + d * w * 1.8} ${y + 8} L${x + d * w * 1.1} ${y + 8} Q${x + d * w * 0.7} ${y - 10} ${x + d * w * 0.2} ${y - 30} Z`)); }); leaves(g, [[30, 60, 80], [150, 30, 84], [280, 10, 70], [680, 10, 70], [810, 30, 84], [930, 60, 80]], 'deep', 51, 60); if (k.extra) { rock(g, 260, 456, 76, 40, 15, ['#a8ac9a', '#74786c', '#4a4e44']); rock(g, 716, 460, 90, 46, 16, ['#a8ac9a', '#74786c', '#4a4e44']); } signpost(g, 640, 476, k.sign);
    },
    lights(g, k) { [[352, 330], [608, 330]].forEach(([x, y]) => glow(g, x, y, k.night ? 110 : 50, '255,170,80', 0.6)); glow(g, 480, 340, 60, '255,210,110', 0.35); },
    live(ctx, k) { [352, 608].forEach((x, i) => { const f = sin(k.t * 10 + i * 2) * 3; rect(ctx, '#5a4630', x - 3, 340, 6, 54); path(ctx, '#ff8a2c', `M${x - 8} 342 Q${x - 8 + f} 322 ${x + f} 308 Q${x + 9 + f} 324 ${x + 8} 342 Z`); path(ctx, '#ffe27a', `M${x - 4} 342 Q${x - 4 + f} 330 ${x + f * 0.7} 322 Q${x + 5} 332 ${x + 4} 342 Z`); }); for (let i = 0; i < 5; i++) { const a = sin(k.t * 0.9 + i) * 8; line(ctx, k.shade('#4f7a3a'), 3, [[200 + i * 140, 0], [200 + i * 140 + a * 0.5, 60], [200 + i * 140 + a, 104 + (i % 2) * 34]]); } beast(ctx, k, 'monkey', 690, 300, 0.6, -1); beast(ctx, k, 'snake', 320, 486, 0.7); beast(ctx, k, 'parrot', 540, 244, 0.5); butterflies(ctx, k); fireflies(ctx, k, 24); },
  },

  'cowboy-shohor': {
    sun: [700, 104],
    far(g) { rect(g, lg(g, 0, 250, 0, 400, '#f0c48a', '#d99a5c'), 0, 320, W, 100); [[120, 180, 90], [700, 220, 110], [460, 130, 70]].forEach(([x, w, h]) => { path(g, lg(g, 0, 330 - h, 0, 330, '#d98a5c', '#b8643c'), `M${x - w / 2 - 30} 332 L${x - w / 2} ${330 - h} H${x + w / 2} L${x + w / 2 + 34} 332 Z`); for (let j = 1; j < 4; j++) rect(g, 'rgba(120,40,20,0.2)', x - w / 2 - j * 6, 330 - h + j * h * 0.22, w + j * 13, 5); }); },
    near(g, k) {
      ground(g, 388, ['#e8bc84', '#c08a50'], 'sand'); const shop = (x, w, h, c, label, kind) => { shadow(g, x + w / 2, 408, w * 0.55, 9); rect(g, lg(g, x, 0, x + w, 0, '#5d3a20', c), x, 400 - h, w, h); for (let j = 0; j < h / 13; j++) rect(g, 'rgba(50,20,6,0.22)', x, 400 - h + j * 13, w, 1.8); rect(g, '#7a4c28', x - 7, 400 - h - 7, w + 14, 10, 2); board(g, label, x + w / 2, 400 - h + 30, w - 22, 36, '#f0dcb0', '#5d2c14', '#7a4c28', 18); [x + 18, x + w - 52].forEach((a) => { rect(g, '#f0dcb0', a - 4, 400 - h + 64, 42, 42); rect(g, '#3a2a30', a, 400 - h + 68, 34, 34); line(g, '#f0dcb0', 3, [[a + 17, 400 - h + 68], [a + 17, 400 - h + 102]]); }); rect(g, lg(g, 0, 284, 0, 300, '#a8683c', '#6d3f20'), x - 12, 288, w + 24, 13, 2); [x - 6, x + w / 2 - 44, x + w / 2 + 36, x + w - 4].forEach((a) => rect(g, '#8a5630', a, 300, 8, 104)); rect(g, '#2a1a18', x + w / 2 - 30, 318, 60, 84); if (kind) { [0, 1].forEach((i) => { rect(g, '#b9824c', x + w / 2 - 29 + i * 30, 336, 28, 40, 2); for (let j = 0; j < 5; j++) rect(g, 'rgba(60,24,8,0.35)', x + w / 2 - 25 + i * 30, 341 + j * 7, 20, 3); }); } else panelDoor(g, x + w / 2 - 26, 322, 52, 80, '#6d3f20'); rect(g, '#a8683c', x - 12, 400, w + 24, 10, 2); }; shop(20, 210, 210, '#b9824c', k.sign || 'সেলুন', true); shop(262, 170, 180, '#a87048', 'ব্যাংক', false); shop(700, 230, 220, '#b07a48', 'শেরিফ', false);
      // Water tower, cactus, cart
      line(g, '#7a4c28', 7, [[520, 404], [536, 250]], [[620, 404], [604, 250]], [[526, 350], [614, 300]], [[614, 350], [526, 300]]); rect(g, lg(g, 516, 0, 624, 0, '#6d3f20', '#c98a54', '#6d3f20'), 518, 168, 104, 86, 4); [186, 212, 238].forEach((y) => rect(g, '#4a4a55', 516, y, 108, 4)); path(g, '#7a4c28', 'M508 170 L570 128 L632 170 Z'); const cactus = (x, y, s) => { shadow(g, x, y, 26 * s, 5); g.lineCap = 'round'; g.lineJoin = 'round'; [['#2f6a3c', 22], ['#4f9a54', 15]].forEach(([c, w]) => line(g, c, w * s, [[x, y - 6 * s], [x, y - 96 * s]], [[x, y - 40 * s], [x - 30 * s, y - 42 * s], [x - 30 * s, y - 72 * s]], [[x, y - 54 * s], [x + 28 * s, y - 56 * s], [x + 28 * s, y - 84 * s]])); oval(g, '#ff6a9a', x, y - 106 * s, 5 * s); }; cactus(470, 440, 0.9); cactus(930, 470, 1.2); if (k.extra) { barrel(g, 250, 424, 1); barrel(g, 690, 426, 1.05); rect(g, '#8a5630', 560, 440, 100, 6, 2); [566, 646].forEach((x) => rect(g, '#8a5630', x, 424, 7, 42)); oval(g, '#e0c084', 380, 430, 30, 20); ring(g, '#b9944c', 2, 380, 430, 18); ring(g, '#b9944c', 2, 380, 430, 10); }
    },
    lights(g, k) { if (k.night) [125, 347, 815].forEach((x) => glow(g, x, 350, 90, '255,200,110', 0.7)); },
    live(ctx, k) { const u = (k.t * 0.09) % 1; const x = u * 1120 - 70; const y = 484 - abs(sin(k.t * 2.4)) * 16; oval(ctx, 'rgba(70,40,20,0.25)', x, 502, 18, 4); ctx.save(); ctx.translate(x, y); ctx.rotate(k.t * 4); for (let i = 0; i < 9; i++) ring(ctx, k.shade(['#a87c48', '#c9a468', '#8a6234'][i % 3]), 1.8, cos(i) * 4, sin(i * 1.7) * 4, 12 + (i % 3) * 2, i, i + 4.4); ctx.restore(); for (let i = 0; i < 12; i++) oval(ctx, 'rgba(255,230,180,0.3)', ((i * 113 + k.t * (46 + (i % 4) * 10)) % 1080) - 60, 420 + ((i * 37) % 110), 20, 1.6); beast(ctx, k, 'horse', 612, 438, 0.86); gulls(ctx, k, 4, 110); },
  },
};

/** A notice on the school wall. */
function poster2(g, x, y, c = '#e0453c', s = 'বই উৎসব') {
  rect(g, 'rgba(30,10,20,0.24)', x + 2, y + 3, 78, 56, 2);
  rect(g, '#fffaf0', x, y, 78, 56, 2);
  rect(g, c, x + 4, y + 4, 70, 22, 1);
  text(g, s, x + 39, y + 16, 12, '#ffffff', 64);
  for (let i = 0; i < 3; i++) rect(g, '#b9b0a8', x + 8, y + 33 + i * 7, 62 - i * 12, 2.6, 1);
}
