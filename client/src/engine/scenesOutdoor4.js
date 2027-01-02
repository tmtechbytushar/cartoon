// Fourth set of outdoor scenes: fields, orchards, village trades, rivers, sea and hills.
// Same parts as scenesOutdoor.js: far, near, lights, mid, live.

import { paintBackdrop, paintGround, paintRipples, paintPalmStem, paintPalmCrown, paintBananaTree, rng } from './sceneArt.js';
import {
  W, H, lg, glow, rect, poly, line, oval, path, shadow, text, board, leaves, treeline, trunk, bamboo, tuft,
  potted, panelDoor, mudHouse, haystack, clothesline, streetLamp, streetLampLight, bunting, bird, smoke,
  sailBoat,
} from './sceneKit.js';
import { drawProBench } from './furniture.js';
import { drawItem } from './items.js';
import { grass, dirtRoad, water, sunGlitter, fence, signpost, flowers, gulls, butterflies, fireflies, heron } from './scenesOutdoor.js';

import {
  inside, ring, ground, furrows, crops, sunflower, rose, rock, hills, puff, nouka, stiltHut, pot, sack,
  basket, barrel, campfire, steel,
} from './sceneProps.js';

const TAU = Math.PI * 2;
const { sin, cos, PI, floor, abs } = Math;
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
const palmAt = (g, x, y, s) => {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.lineCap = 'round';
  paintPalmStem(g, -12);
  g.translate(12, -170);
  paintPalmCrown(g, false);
  paintPalmCrown(g, true);
  g.restore();
};
const bananaAt = (g, x, y, s) => paintBananaTree(g, x, y, s);
/** Bamboo posts with a straw roof and no walls. */
function shed(g, x, y, w, h, roof = ['#d8b25c', '#8f6628']) {
  shadow(g, x + w / 2, y + 2, w * 0.56, 8);
  [0, 0.34, 0.68, 1].forEach((u) => rect(g, lg(g, x + w * u - 4, 0, x + w * u + 4, 0, '#6d4a24', '#c09254'), x + w * u - 4, y - h, 8, h));
  path(g, lg(g, 0, y - h - 62, 0, y - h + 12, ...roof), `M${x - 30} ${y - h + 10} L${x + 22} ${y - h - 58} H${x + w - 22} L${x + w + 30} ${y - h + 10} Q${x + w / 2} ${y - h - 2} ${x - 30} ${y - h + 10} Z`);
  const n = floor(w / 9);
  for (let i = 0; i <= n; i++) line(g, i % 2 ? 'rgba(80,46,10,0.34)' : 'rgba(255,240,190,0.3)', 1.5, [[x + 22 + ((w - 44) * i) / n, y - h - 56], [x - 28 + ((w + 56) * i) / n, y - h + 7]]);
  rect(g, '#7a5426', x + 18, y - h - 62, w - 36, 7, 3);
}

export const OUTDOOR4 = {
  'bot-tola': {
    sun: [800, 86],
    far(g) {
      paintBackdrop(g, 316, 'day');
      treeline(g, 326, 48, 'far', 21);
      grass(g, 322, H);
      mudHouse(g, 690, 352, 0.5, { roof: 'thatch' });
      mudHouse(g, 60, 346, 0.42);
      treeline(g, 350, 20, 'deep', 12, 250, 660);
    },
    near(g, k) {
      grass(g, 366, H, ['#9fce66', '#68ad50', '#37803e']);
      oval(g, 'rgba(20,50,30,0.26)', 440, 432, 360, 40);
      // The old banyan with its hanging roots
      trunk(g, 430, 424, 230, 62, 0, ['#4a382c', '#84684e', '#ad9070']);
      [[330, 20, 196], [376, 12, 210], [492, 14, 214], [540, 22, 190], [600, 9, 176], [286, 8, 170]].forEach(([x, w, h], i) => trunk(g, x, 420 + (i % 2) * 8, h, w / 2, (430 - x) * 0.14, ['#4f3d30', '#8a6e54', '#a98b6c']));
      g.lineCap = 'round';
      line(g, '#6b523e', 26, [[420, 236], [250, 150]], [[446, 236], [640, 144]], [[430, 220], [430, 110]]);
      leaves(g, [[130, 150, 62], [210, 104, 72], [310, 66, 82], [420, 46, 88], [530, 62, 84], [640, 96, 76], [730, 144, 64], [260, 158, 54], [600, 158, 54], [380, 126, 62], [490, 128, 62]], 'deep', 31, 60);
      for (let i = 0; i < 34; i++) { const x = 150 + i * 17.4; const top = 176 - 40 * sin(((x - 120) / 640) * PI); line(g, 'rgba(112,84,60,0.75)', 1 + (i % 3) * 0.6, [[x, top + 20], [x + 3, top + 62 + ((i * 37) % 70)]]); }
      // Round brick seat
      oval(g, '#8a4a38', 430, 432, 206, 24);
      rect(g, lg(g, 224, 0, 636, 0, '#8a4a38', '#cf7c5c', '#8a4a38'), 224, 412, 412, 20);
      for (let i = 0; i < 21; i++) rect(g, 'rgba(60,16,14,0.22)', 228 + i * 20, 412, 1.6, 20);
      oval(g, '#e0cbae', 430, 412, 206, 20);
      oval(g, 'rgba(70,50,40,0.28)', 430, 411, 92, 10);
      dirtRoad(g, 462, 516);
      if (k.extra) { pot(g, 250, 416, 0.8); basket(g, 610, 414, 0.8, ['#f7b52c', '#e8742c', '#a9c43c']); }
      if (k.furn) bench(g, 806, 440);
      signpost(g, 734, 430, k.sign);
    },
    live(ctx, k) {
      k.tree('palm', 914, 410, 1.1, -1);
      for (let i = 0; i < 6; i++) { const x = 190 + i * 92; const a = sin(k.t * 1.1 + i) * 5; line(ctx, k.shade('#7a5d44'), 2, [[x, 190], [x + a * 0.5, 232], [x + a, 262 + (i % 3) * 14]]); }
      bird(ctx, 700, 486, 0.9, k.t); bird(ctx, 748, 494, 0.7, k.t + 1, 'white', -1);
      butterflies(ctx, k, 384); fireflies(ctx, k);
    },
  },

  'pat-khet': {
    sun: [690, 84],
    far(g) { paintBackdrop(g, 300, 'day'); treeline(g, 312, 46, 'far', 41); grass(g, 308, H); mudHouse(g, 80, 330, 0.4); crops(326, 372, 6, 0.3, 0.7, 15, (x, y, s, n) => { line(g, ['#4f8f3a', '#68a848', '#3f7a34'][n % 3], 2.2 * s, [[x, y], [x + 2, y - 76 * s]]); for (let i = 0; i < 4; i++) oval(g, ['#78b850', '#5aa044', '#93cc60'][(n + i) % 3], x + (i % 2 ? 5 : -5) * s, y - (40 + i * 12) * s, 7 * s, 2.6 * s, i % 2 ? -0.5 : 0.5); }); },
    near(g, k) {
      ground(g, 404, ['#b58a58', '#8f6a40'], 'dirt');
      crops(392, 404, 2, 1.05, 1.2, 15, (x, y, s, n) => { if (x > 360 && x < 640) return; line(g, ['#5b9440', '#7ab050', '#477f38'][n % 3], 2.6 * s, [[x, y], [x + 3, y - 104 * s]]); for (let i = 0; i < 6; i++) oval(g, ['#86c25a', '#63a84a', '#a2d66e'][(n + i) % 3], x + (i % 2 ? 7 : -7) * s, y - (44 + i * 12) * s, 9 * s, 3 * s, i % 2 ? -0.5 : 0.5); }, 9);
      grass(g, 470, H, ['#90c25a', '#5f9f48', '#3a7a3a']);
      if (k.extra) {
        // Bundles of cut stalks standing to dry, golden fibre on a bamboo rail
        [[690, 1], [744, 0.9]].forEach(([x, s]) => { shadow(g, x, 446, 30 * s, 6); for (let i = -7; i < 8; i++) line(g, ['#d9c48c', '#b99f62', '#efe0b0'][abs(i) % 3], 3.2, [[x + i * 4.4 * s, 446], [x - i * 1.6 * s, 446 - 150 * s]]); rect(g, '#8a6a34', x - 13 * s, 446 - 84 * s, 26 * s, 6, 2); });
        line(g, '#8a6434', 6, [[196, 446], [196, 322]], [[352, 446], [352, 322]], [[184, 326], [364, 326]]);
        for (let i = 0; i < 24; i++) { const x = 202 + i * 6.2; path(g, ['#e9cf8a', '#d6b565', '#f5e2ab'][i % 3], `M${x} 323 q4 -4 7 0 l2 ${74 + (i % 4) * 7} q-5 6 -10 0 Z`); }
      }
      if (k.furn) bench(g, 530, 450);
      signpost(g, 440, 440, k.sign);
      flowers(g, 500, 534, 16, 9);
    },
    live(ctx, k) { k.tree('palm', 916, 404, 1.16, -1); k.tree('banana', 40, 430, 0.9); gulls(ctx, k, 4, 120); butterflies(ctx, k, 360); fireflies(ctx, k); },
  },

  'akh-khet': {
    sun: [300, 84],
    far(g) { paintBackdrop(g, 306, 'day'); treeline(g, 316, 50, 'far', 47); grass(g, 312, H); mudHouse(g, 640, 336, 0.44, { roof: 'thatch' }); treeline(g, 338, 22, 'deep', 8, -20, 620); },
    near(g, k) {
      grass(g, 388, H, ['#a6cf6a', '#6fae50', '#3c8040']);
      const r = rng(14);
      const cane = (x, y, h) => { const c = ['#8a5a7a', '#a8b85a', '#8fa84a', '#b07a8a'][floor(r() * 4)]; line(g, c, 5, [[x, y], [x + 4, y - h]]); for (let j = 1; j < h / 15; j++) rect(g, 'rgba(255,255,220,0.5)', x - 2 + (j * 60) / h, y - j * 15, 6, 1.8); for (let i = 0; i < 6; i++) { const d = i % 2 ? 1 : -1; const u = 22 + i * 6; path(g, ['#6fae44', '#8fc858', '#4f8f38'][i % 3], `M${x + 3} ${y - h + i * 7} Q${x + d * u * 0.7} ${y - h - 26 + i * 6} ${x + d * u * 1.5} ${y - h + 12 + i * 8} Q${x + d * u * 0.6} ${y - h - 12 + i * 7} ${x + 3} ${y - h + 6 + i * 7} Z`); } };
      for (let i = 0; i < 46; i++) { const x = (i * 21) % W; if (x > 380 && x < 650) continue; cane(x, 410 + (i % 3) * 8, 128 + r() * 50); }
      dirtRoad(g, 452, 514);
      if (k.extra) {
        // Juice press and pan
        shadow(g, 556, 436, 66, 9); rect(g, lg(g, 0, 396, 0, 436, '#9a6a3c', '#5d3b1e'), 510, 398, 92, 38, 3); [532, 556, 580].forEach((x) => { rect(g, steel(g, x - 10, 20), x - 10, 352, 20, 48, 4); oval(g, '#dfe6ea', x, 352, 10, 3.4); }); rect(g, '#4a5160', 504, 344, 104, 9, 3); line(g, '#8a5a30', 7, [[556, 344], [640, 322]]);
        basket(g, 470, 440, 0.9, ['#a8b85a', '#8fa84a']); barrel(g, 650, 442, 0.8);
      }
      signpost(g, 430, 436, k.sign);
      if (k.furn) bench(g, 800, 446);
    },
    live(ctx, k) { k.tree('palm', 300, 396, 1, 1); beast(ctx, k, 'parrot', 556, 330, 0.7); gulls(ctx, k, 4, 110); butterflies(ctx, k); fireflies(ctx, k); },
  },

  'sobji-khet': {
    sun: [760, 82],
    far(g) { paintBackdrop(g, 300, 'day'); treeline(g, 312, 44, 'far', 52); grass(g, 306, H); mudHouse(g, 90, 340, 0.52); treeline(g, 334, 20, 'deep', 18, 300, 980); },
    near(g, k) {
      ground(g, 352, ['#a9794a', '#7d5430'], 'dirt');
      furrows(g, 352, 'rgba(66,34,14,0.25)', 'rgba(255,214,160,0.14)', 20);
      // Cabbages, chillies, pumpkins
      for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) { const s = 0.5 + j * 0.18; const x = 30 + i * (34 + j * 5) - j * 14; const y = 368 + j * 22; if (x > 340) continue; for (let p = 0; p < 7; p++) oval(g, p % 2 ? '#6fb05c' : '#94cf78', x + cos(p * 0.9) * 13 * s, y - 7 * s + sin(p * 0.9) * 6 * s, 9 * s, 7 * s, p); oval(g, '#c8ecaa', x, y - 10 * s, 11 * s, 9.5 * s); line(g, 'rgba(90,150,80,0.6)', 1, [[x, y - 2 * s], [x, y - 18 * s]], [[x, y - 6 * s], [x - 7 * s, y - 14 * s]], [[x, y - 6 * s], [x + 7 * s, y - 14 * s]]); }
      for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) { const s = 0.55 + j * 0.17; const x = 660 + i * (34 + j * 4) - j * 10; const y = 370 + j * 22; leaves(g, [[x, y - 15 * s, 13 * s]], 'green', i + j * 9, 46); for (let c = 0; c < 5; c++) oval(g, c % 2 ? '#e02f2c' : '#ff5a3c', x + (c - 2) * 5 * s, y - (8 + (c % 3) * 7) * s, 1.8 * s, 4.6 * s); }
      // Bean trellis
      if (k.extra) { line(g, '#a57a40', 5, [[392, 420], [392, 300]], [[500, 420], [500, 300]], [[608, 420], [608, 300]], [[380, 304], [620, 304]]); leaves(g, [[400, 300, 20], [434, 294, 24], [470, 300, 22], [506, 292, 25], [544, 300, 22], [580, 294, 24], [608, 304, 19]], 'green', 22, 50); for (let i = 0; i < 22; i++) { const x = 396 + i * 9.8; path(g, i % 3 ? '#8fd05a' : '#b06ac0', `M${x} 316 q5 ${14 + (i % 4) * 7} 1 ${26 + (i % 4) * 8} q-6 -10 -1 ${-(26 + (i % 4) * 8)} Z`); } [[430, 452, 1], [560, 460, 1.1]].forEach(([x, y, s]) => { shadow(g, x, y, 25 * s, 5); [-14, -7, 0, 7, 14].forEach((d) => oval(g, d % 2 ? '#e8862c' : '#f5a33c', x + d * s, y - 13 * s, 10 * s, 14 * s)); rect(g, '#5b7a30', x - 2, y - 34 * s, 5, 9, 2); }); }
      grass(g, 486, H, ['#8fc45a', '#5fa048', '#397a3a']);
      signpost(g, 690, 352, k.sign);
      if (k.furn) { basket(g, 500, 476, 1.1, ['#e02f2c', '#6fb05c', '#8a3f9a']); basket(g, 330, 474, 1, ['#94cf78', '#f5a33c']); }
    },
    live(ctx, k) {
      k.tree('banana', 926, 380, 1);
      // Scarecrow
      const a = sin(k.t * 1.4) * 0.04; ctx.save(); ctx.translate(330, 430); ctx.rotate(a); line(ctx, k.shade('#8a5f30'), 5, [[0, 0], [0, -96]], [[-38, -72], [38, -72]]); path(ctx, k.shade('#c8434f'), 'M-36 -80 L36 -80 L34 -62 L16 -60 L18 -20 L-18 -20 L-16 -60 L-34 -62 Z'); for (let i = 0; i < 4; i++) line(ctx, 'rgba(255,240,200,0.4)', 1.6, [[-16, -56 + i * 9], [16, -56 + i * 9]]); oval(ctx, k.shade('#e6cfa0'), 0, -100, 15, 16); oval(ctx, '#2a1c18', -5, -102, 2); oval(ctx, '#2a1c18', 6, -102, 2); line(ctx, '#2a1c18', 1.6, [[-5, -93], [0, -91], [6, -93]]); path(ctx, k.shade('#c99a48'), 'M-30 -108 Q0 -116 30 -108 L10 -116 L4 -136 L-6 -136 L-11 -116 Z'); ctx.restore();
      beast(ctx, k, 'crow', 372, 358, 0.6, -1); butterflies(ctx, k, 350); fireflies(ctx, k);
    },
  },

  'surjomukhi-bagan': {
    sun: [600, 80],
    far(g) { paintBackdrop(g, 300, 'day'); treeline(g, 312, 42, 'far', 63); grass(g, 306, H); crops(322, 366, 7, 0.16, 0.5, 46, (x, y, s, n) => sunflower(g, x, y, s, n), 6); },
    near(g, k) {
      grass(g, 392, H, ['#9ccc5c', '#62a648', '#357a3a']);
      crops(386, 412, 3, 0.66, 1.05, 48, (x, y, s, n) => { if (x > 330 && x < 640) return; oval(g, '#3f7a34', x, y - 8 * s, 24 * s, 12 * s); sunflower(g, x, y, s, n); }, 12);
      path(g, lg(g, 0, 400, 0, H, '#d9b27c', '#b98a54'), 'M430 396 L548 396 Q600 460 760 540 L180 540 Q380 460 430 396 Z'); inside(g, 'M430 396 L548 396 Q600 460 760 540 L180 540 Q380 460 430 396 Z', () => paintGround(g, 396, 'dirt', 'day'));
      crops(526, 538, 1, 1.5, 1.5, 62, (x, y, s, n) => { if (x < 130 || x > 830) sunflower(g, x, y + 10, s, n); }, 4);
      if (k.extra) { rect(g, '#a8713c', 372, 330, 9, 92); rect(g, '#a8713c', 596, 330, 9, 92); g.lineCap = 'round'; ring(g, '#a8713c', 9, 488, 334, 112, PI, TAU); for (let i = 0; i <= 14; i++) { const a = PI + (i / 14) * PI; for (let p = 0; p < 6; p++) oval(g, '#ffcf2c', 488 + cos(a) * 112 + cos(p) * 5, 334 + sin(a) * 112 + sin(p) * 5, 4, 3, p); oval(g, '#6b3d18', 488 + cos(a) * 112, 334 + sin(a) * 112, 3.4); } }
      if (k.sign) board(g, k.sign, 488, 262, 190, 38, '#fff3cc', '#6b3d18', '#a8713c', 17);
      if (k.furn) bench(g, 706, 446);
    },
    live(ctx, k) { k.tree('small', 930, 396, 1.1); for (let i = 0; i < 7; i++) oval(ctx, '#3a2810', 250 + sin(k.t * (1.6 + i * 0.2) + i) * 90, 340 + cos(k.t * 2.1 + i * 2) * 24, 2.2, 1.6); gulls(ctx, k, 4, 110); butterflies(ctx, k, 350); fireflies(ctx, k); },
  },

  'golap-bagan': {
    sun: [760, 86],
    far(g) { paintBackdrop(g, 306, 'day', false); treeline(g, 322, 76, 'far', 71); treeline(g, 338, 40, 'deep', 72); grass(g, 334, H); },
    near(g, k) {
      grass(g, 346, H, ['#a8d870', '#68b254', '#358040']);
      const r = rng(6); const pair = [['#e8344f', '#a31631'], ['#ff8fb0', '#d9507c'], ['#fff1ea', '#e0b8b8'], ['#ffc53c', '#d98a1c']];
      // Hedges in beds
      [[40, 384, 260], [650, 384, 270], [-20, 430, 290], [690, 430, 300]].forEach(([x, y, w], j) => { const n = floor(w / 26); shadow(g, x + w / 2, y + 4, w * 0.55, 8); leaves(g, Array.from({ length: n }, (_, i) => [x + 13 + i * 26, y - 20 - (i % 2) * 7, 21]), 'deep', 80 + j, 50); for (let i = 0; i < n * 5; i++) { const [c, d] = pair[j % 4]; rose(g, x + 6 + r() * (w - 12), y - 6 - r() * 38, 0.9 + r() * 0.4, c, d); } rect(g, '#efe6d8', x - 4, y, w + 8, 7, 3); });
      // Path and fountain basin
      path(g, lg(g, 0, 380, 0, H, '#efe2cc', '#cdb592'), 'M392 372 L568 372 Q640 460 800 540 L160 540 Q320 460 392 372 Z'); for (let i = 0; i < 90; i++) { const u = r(); oval(g, i % 2 ? 'rgba(120,90,60,0.25)' : 'rgba(255,255,255,0.4)', 480 + (r() - 0.5) * (180 + u * 430), 380 + u * 156, 2 + u * 5, 1 + u * 2.2); }
      shadow(g, 480, 426, 120, 12); rect(g, lg(g, 370, 0, 590, 0, '#a79f98', '#fbf6ee', '#a79f98'), 372, 392, 216, 34, 12); oval(g, '#e9e2d8', 480, 393, 108, 16); oval(g, '#7cc4dc', 480, 394, 97, 12); rect(g, lg(g, 470, 0, 490, 0, '#a79f98', '#fbf6ee', '#a79f98'), 471, 322, 18, 74); oval(g, '#e9e2d8', 480, 324, 44, 9); oval(g, '#8fd0e4', 480, 322, 37, 6);
      if (k.extra) { line(g, '#ffffff', 5, [[250, 400], [250, 262]], [[326, 400], [326, 262]], [[634, 400], [634, 262]], [[710, 400], [710, 262]]); [288, 672].forEach((x, j) => { ring(g, '#ffffff', 5, x, 264, 38, PI, TAU); for (let i = 0; i < 34; i++) { const a = PI + r() * PI; const [c, d] = pair[j]; if (i < 20) { oval(g, '#4f9a48', x + cos(a) * 40, 264 + sin(a) * 40, 6, 4, a); rose(g, x + cos(a) * (36 + r() * 8), 264 + sin(a) * (36 + r() * 8), 0.9, c, d); } else rose(g, x + (i % 2 ? 38 : -38) + r() * 6 - 3, 270 + r() * 120, 0.8, c, d); } }); }
      if (k.furn) { drawProBench(g, 214, 470, 130, { woodMain: '#f4efe4', woodLight: '#ffffff', ironFrame: true }); }
      signpost(g, 800, 470, k.sign);
    },
    live(ctx, k) {
      for (let i = 0; i < 30; i++) { const u = (k.t * 0.8 + i / 30) % 1; const d = i % 2 ? 1 : -1; const v = 14 + (i % 5) * 6; oval(ctx, `rgba(232,248,255,${0.8 * (1 - u * 0.6)})`, 480 + d * v * u * 1.4, 300 - 40 * u * (1.4 - u * 2.6) + u * 30, 1.8, 2.6); }
      paintRipples(ctx, 390, 9, k.tod, k.t); k.tree('small', 60, 372, 1); k.tree('small', 912, 372, 1.1); butterflies(ctx, k, 370); fireflies(ctx, k);
    },
  },

  'kola-bagan': {
    sun: [700, 82],
    far(g) { paintBackdrop(g, 310, 'day'); treeline(g, 320, 50, 'far', 77); grass(g, 316, H); for (let i = 0; i < 14; i++) bananaAt(g, 30 + i * 70, 346 + (i % 3) * 6, 0.46 + (i % 2) * 0.08); },
    near(g, k) {
      grass(g, 364, H, ['#a0d066', '#62ac50', '#337a3c']);
      for (let i = 0; i < 9; i++) oval(g, 'rgba(20,56,28,0.2)', 50 + i * 112, 404 + (i % 2) * 14, 76, 11);
      const bunch = (x, y, s, ripe) => { line(g, '#6d8a34', 4 * s, [[x, y - 30 * s], [x + 3, y + 46 * s]]); for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { const px = x + (i - 2) * 6.6 * s; path(g, ripe ? ['#f9cf2c', '#e8b01c', '#ffe066'][(i + j) % 3] : ['#8fc048', '#74a83a', '#a8d45c'][(i + j) % 3], `M${px} ${y - 26 * s + j * 13 * s} q${(i - 2) * 3 * s} ${-9 * s} ${(i - 2) * 1.4 * s + 2} ${-13 * s} q${5 * s} ${4 * s} ${2 * s} ${14 * s} Z`); } path(g, '#8a2f5a', `M${x - 5 * s} ${y + 46 * s} q${6 * s} ${-8 * s} ${13 * s} 0 q${0} ${14 * s} ${-6 * s} ${22 * s} q${-8 * s} ${-9 * s} ${-7 * s} ${-22 * s} Z`); };
      [[120, 408, 1.06], [262, 402, 0.96], [680, 402, 1], [824, 410, 1.1]].forEach(([x, y, s], i) => { bananaAt(g, x, y, s); bananaAt(g, x + 40, y + 6, s * 0.6); bunch(x + 26, y - 78 * s, 0.9, i % 2 === 0); });
      dirtRoad(g, 458, 516);
      if (k.extra) { shadow(g, 480, 440, 86, 9); rect(g, lg(g, 0, 408, 0, 440, '#b98448', '#7a5026'), 402, 416, 156, 24, 3); [418, 452, 486, 520].forEach((x, i) => bunch(x + 8, 392, 0.62, i !== 2)); line(g, '#8a5f30', 4, [[400, 372], [400, 436]], [[560, 372], [560, 436]], [[396, 372], [564, 372]]); }
      if (k.furn) bench(g, 620, 448, 104);
      signpost(g, 370, 436, k.sign);
    },
    live(ctx, k) { k.tree('banana', 30, 424, 1.15); k.tree('banana', 928, 420, 1.1); beast(ctx, k, 'monkey', 330, 440, 0.7); butterflies(ctx, k); fireflies(ctx, k); },
  },

  'narikel-bagan': {
    sun: [520, 92],
    far(g) { rect(g, lg(g, 0, 282, 0, 400, '#8fe0e6', '#2fa6c4', '#1f7fa8'), 0, 282, W, 120); hills(g, 284, 26, ['#8fc0c8', '#6fa8a4'], 4, 300); rect(g, lg(g, 0, 284, 0, 400, '#8fe0e6', '#2fa6c4', '#1f7fa8'), 0, 292, W, 110); },
    mid(ctx, k) { sunGlitter(ctx, k, 292, 70); paintRipples(ctx, 300, 80, k.tod, k.t); sailBoat(ctx, 120 + ((k.t * 9) % 820), 322, 0.5, k.t); },
    near(g, k) {
      path(g, lg(g, 0, 370, 0, H, '#f9e6b8', '#dcb97c'), 'M0 384 Q220 360 470 376 T960 366 V540 H0 Z'); paintGround(g, 392, 'sand', 'day');
      const r = rng(4);
      [[60, 404, 1.05], [180, 388, 0.86], [300, 398, 0.96], [660, 394, 0.94], [780, 404, 1.06], [890, 390, 0.9]].forEach(([x, y, s]) => { shadow(g, x, y, 42 * s, 7); palmAt(g, x, y, s); for (let c = 0; c < 6; c++) oval(g, c % 2 ? '#7f9a3a' : '#a06a38', x + 12 * s + (c - 2.5) * 6 * s, y - 164 * s + (c % 2) * 7, 6 * s, 7 * s); });
      for (let i = 0; i < 26; i++) tuft(g, r() * W, 396 + r() * 26, 0.4, 'green', i);
      if (k.extra) { [[440, 436], [462, 440], [450, 424]].forEach(([x, y]) => { oval(g, '#6f8a30', x, y - 9, 12, 11); oval(g, 'rgba(255,255,255,0.25)', x - 4, y - 14, 4, 3); }); oval(g, '#8a5a30', 500, 436, 12, 8); oval(g, '#fffdf4', 500, 433, 9, 5); path(g, '#d9503f', 'M392 346 Q486 410 588 346 Q486 384 392 346 Z'); path(g, '#f2c14e', 'M392 346 Q486 398 588 346 Q486 378 392 346 Z'); line(g, '#a88a5c', 2.4, [[316, 320], [392, 346]], [[588, 346], [650, 318]]); }
      if (k.furn) bench(g, 760, 462);
      signpost(g, 240, 446, k.sign);
    },
    live(ctx, k) { k.tree('palm', 940, 470, 1.5, -1); beast(ctx, k, 'crab', 600, 490, 0.7); gulls(ctx, k, 7, 110); },
  },

  'bash-jhar': {
    sun: [480, 90],
    far(g) { paintBackdrop(g, 330, 'day', false); treeline(g, 344, 130, 'far', 91); for (let i = 0; i < 9; i++) bamboo(g, 40 + i * 112, 356, 230, 9, 60 + i); rect(g, 'rgba(206,236,180,0.3)', 0, 120, W, 240); grass(g, 348, H, ['#8fc25c', '#5a9c48', '#2f6c38']); },
    near(g, k) {
      grass(g, 374, H, ['#8cbe58', '#549446', '#2a6434']);
      [[70, 404, 330, 15], [210, 392, 300, 11], [760, 394, 300, 12], [896, 406, 340, 15]].forEach(([x, y, h, n], i) => { shadow(g, x, y + 2, 84, 11); bamboo(g, x, y, h, n, 20 + i * 7); });
      path(g, lg(g, 0, 380, 0, H, '#cfa974', '#a67c48'), 'M424 378 L530 378 Q520 440 690 540 L270 540 Q440 440 424 378 Z'); inside(g, 'M424 378 L530 378 Q520 440 690 540 L270 540 Q440 440 424 378 Z', () => { paintGround(g, 378, 'dirt', 'day'); const r = rng(5); for (let i = 0; i < 120; i++) { const u = r(); oval(g, ['#c9b058', '#9a8a3c', '#dccb7a'][i % 3], 480 + (r() - 0.5) * (110 + u * 400), 380 + u * 158, 3 + u * 6, 1 + u * 1.6, r() * 3); } });
      if (k.extra) { shadow(g, 300, 442, 80, 8); for (let j = 0; j < 4; j++) for (let i = 0; i < 6 - j; i++) { const y = 436 - j * 10; rect(g, ['#a8b45c', '#8f9e48', '#c4cc78'][(i + j) % 3], 222 + j * 8, y - 8 + (i % 2), 150 - j * 14, 9, 4); } [0, 1, 2, 3].forEach((i) => oval(g, '#e6dca0', 372 - i * 6, 432 - i * 10, 4, 5)); }
      for (let i = 0; i < 18; i++) tuft(g, (i * 57) % W, 418 + (i % 4) * 12, 0.6, 'deep', i);
      signpost(g, 640, 430, k.sign);
      if (k.furn) bench(g, 746, 456);
    },
    live(ctx, k) {
      for (let i = 0; i < 14; i++) { const u = (k.t * 0.07 + i * 0.137) % 1; ctx.save(); ctx.translate((i * 97 + sin(k.t + i) * 30 + u * 60) % W, 120 + u * 320); ctx.rotate(k.t * 1.2 + i); path(ctx, k.shade(['#d9c860', '#a8b84c'][i % 2]), 'M-7 0 Q0 -3 7 0 Q0 3 -7 0 Z'); ctx.restore(); }
      butterflies(ctx, k); fireflies(ctx, k, 26);
    },
  },

  'khejur-tola': {
    sun: [720, 110],
    far(g) { paintBackdrop(g, 310, 'day'); treeline(g, 320, 50, 'far', 31); rect(g, 'rgba(255,250,236,0.34)', 0, 250, W, 90); grass(g, 316, H, ['#c2d48a', '#8fb35c', '#5a8a42']); mudHouse(g, 620, 346, 0.5, { roof: 'thatch' }); },
    near(g, k) {
      grass(g, 372, H, ['#b6cc78', '#7fa854', '#4a7c3c']); dirtRoad(g, 456, 514, 10, ['#e6c898', '#cfa472']);
      const datePalm = (x, y, s) => { shadow(g, x, y, 34 * s, 6); trunk(g, x, y, 196 * s, 13 * s, 6, ['#4b3322', '#80603f', '#a4845c']); for (let j = 0; j < 20; j++) path(g, j % 2 ? 'rgba(50,30,16,0.5)' : 'rgba(210,176,130,0.5)', `M${x - 12 * s} ${y - j * 9.6 * s} l${12 * s} ${-7 * s} l${12 * s} ${7 * s} l${-12 * s} ${-2 * s} Z`); for (let i = 0; i < 22; i++) { const a = PI * (0.9 + (i / 21) * 1.2); const l = (76 + (i % 3) * 10) * s; const [cx, cy] = [x + 6, y - 196 * s]; const [tx, ty] = [cx + cos(a) * l, cy + sin(a) * l * 0.7 + 18 * s]; g.strokeStyle = ['#5a8a3c', '#7aa84c', '#426f30'][i % 3]; g.lineWidth = 2.2 * s; g.beginPath(); g.moveTo(cx, cy); g.quadraticCurveTo(cx + cos(a) * l * 0.5, cy + sin(a) * l * 0.9, tx, ty); g.stroke(); for (let q = 2; q < 9; q++) { const u = q / 9; const px = cx + (tx - cx) * u; const py = cy + (ty - cy) * u - sin(u * PI) * l * 0.16; line(g, ['#6d9c48', '#8dbb5c'][q % 2], 1.5 * s, [[px, py], [px + 7 * s, py + 9 * s]], [[px, py], [px - 7 * s, py + 9 * s]]); } } };
      [[150, 420, 1.06], [360, 404, 0.94], [800, 414, 1.04]].forEach(([x, y, s]) => { datePalm(x, y, s); path(g, '#e9d3a4', `M${x - 10 * s} ${y - 168 * s} h${20 * s} l${-4 * s} ${20 * s} h${-12 * s} Z`); pot(g, x + 2, y - 118 * s, 0.9 * s, '#c87848', '#8a4424'); line(g, '#d9b87c', 1.8, [[x - 10 * s, y - 146 * s], [x + 2, y - 156 * s], [x + 12 * s, y - 146 * s]]); });
      if (k.extra) { line(g, '#a87c48', 5, [[402, 420], [380, 250]], [[430, 420], [404, 250]]); for (let i = 1; i < 8; i++) line(g, '#c99a5c', 4, [[402 - i * 2.7, 420 - i * 21], [430 - i * 3.2, 420 - i * 21]]); [[536, 440, 1.1], [574, 446, 1], [554, 452, 0.9]].forEach(([x, y, s]) => pot(g, x, y, s, '#c87848', '#8a4424')); shadow(g, 648, 444, 46, 7); rect(g, '#8a5a3c', 606, 418, 84, 26, 6); rect(g, '#2a1814', 628, 426, 40, 18, 5); path(g, lg(g, 0, 396, 0, 420, '#5a5e6a', '#2d3038'), 'M600 400 h96 q-6 22 -26 22 h-44 q-20 0 -26 -22 Z'); oval(g, '#b9662c', 648, 401, 44, 6); }
      signpost(g, 250, 436, k.sign); if (k.furn) bench(g, 896, 452, 110);
    },
    live(ctx, k) {
      [150, 360, 800].forEach((x, i) => { const u = (k.t * 0.8 + i * 0.3) % 1; oval(ctx, '#e8b96c', x + 2, 296 - (i === 1 ? 14 : 2) + u * u * 14, 1.6, 2.4); });
      if (k.extra) { for (let i = 0; i < 3; i++) { const f = sin(k.t * 9 + i * 2) * 3; path(ctx, i % 2 ? '#ffb23c' : '#ff7a2c', `M${636 + i * 9} 443 q${f} -12 ${3 + f} -17 q5 8 5 17 Z`); } smoke(ctx, 648, 392, k.t, 5); }
      bird(ctx, 470, 490, 0.9, k.t); fireflies(ctx, k);
    },
  },

  'dhan-marai': {
    sun: [650, 84],
    far(g) { paintBackdrop(g, 306, 'day'); treeline(g, 316, 46, 'far', 15); rect(g, lg(g, 0, 312, 0, 380, '#e8cf6c', '#d2a83c'), 0, 316, W, 66); const r = rng(8); for (let i = 0; i < 700; i++) { const u = r(); const x = r() * W; line(g, ['#f4de84', '#c99a30', '#e0bc50'][i % 3], 1 + u, [[x, 326 + u * 54], [x + 2, 318 + u * 48]]); } },
    near(g, k) {
      ground(g, 368, ['#d6ae78', '#b0824c'], 'dirt');
      oval(g, 'rgba(240,206,120,0.6)', 480, 462, 380, 54);
      const r = rng(12); for (let i = 0; i < 900; i++) { const a = r() * TAU; const d = Math.sqrt(r()); oval(g, ['#f2cf68', '#d9a838', '#fbe7a0', '#b98428'][i % 4], 480 + cos(a) * d * 372, 462 + sin(a) * d * 50, 3, 1.1, r() * 3); }
      mudHouse(g, 20, 400, 0.86); haystack(g, 800, 408, 1.2); haystack(g, 912, 398, 0.9);
      if (k.extra) {
        // Threshing machine
        shadow(g, 480, 426, 104, 11); rect(g, lg(g, 0, 330, 0, 420, '#e04a34', '#8f2418'), 400, 338, 160, 78, 6); rect(g, '#f2c14e', 400, 352, 160, 8); poly(g, '#c8382a', [[420, 338], [540, 338], [564, 300], [396, 300]]); rect(g, '#f2c14e', 392, 295, 176, 7, 2); [426, 534].forEach((x) => { oval(g, '#23252e', x, 414, 21); oval(g, '#8d99a5', x, 414, 11); oval(g, '#e04a34', x, 414, 5); }); oval(g, '#3a3d4a', 480, 384, 22); ring(g, '#aab4be', 3, 480, 384, 17); poly(g, '#8f2418', [[560, 356], [620, 388], [620, 404], [560, 384]]);
        [[650, 440, 1], [694, 446, 1.05], [672, 430, 0.9]].forEach(([x, y, s], i) => sack(g, x, y, s, '#dcc490', i ? '' : 'ধান'));
      }
      for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - j; i++) { const x = 300 + i * 24 + j * 12; const y = 440 - j * 16; path(g, ['#e6c254', '#d0a336', '#f4dc84'][(i + j) % 3], `M${x - 20} ${y} q20 -26 40 0 q-20 8 -40 0 Z`); rect(g, '#8a6420', x - 3, y - 15, 6, 15, 2); }
      signpost(g, 740, 440, k.sign);
    },
    live(ctx, k) {
      k.tree('palm', 300, 392, 1); if (k.extra) for (let i = 0; i < 46; i++) { const u = (k.t * 0.9 + i * 0.0217 * 3) % 1; oval(ctx, ['#f6d868', '#e0ac34', '#fff0b0'][i % 3], 620 + u * (50 + (i % 7) * 12), 396 - 50 * u * (1 - u) * (1 + (i % 3) * 0.4) + u * 54, 2.6, 1.1, u * 9 + i); }
      bird(ctx, 246, 486, 1, k.t); bird(ctx, 282, 496, 0.8, k.t + 1, 'white', -1); bird(ctx, 700, 500, 0.9, k.t + 2); gulls(ctx, k, 4, 120); fireflies(ctx, k);
    },
  },

  'goyal-ghor': {
    sun: [780, 84],
    far(g) { paintBackdrop(g, 310, 'day'); treeline(g, 322, 60, 'far', 25); grass(g, 318, H); treeline(g, 346, 24, 'deep', 27); },
    near(g, k) {
      grass(g, 372, H, ['#a4d06a', '#68ac50', '#38803c']); ground(g, 430, ['#c69a64', '#9a7040'], 'dirt');
      rect(g, '#3a281c', 150, 250, 560, 160); rect(g, lg(g, 0, 250, 0, 410, 'rgba(30,14,10,0.5)', 'rgba(120,80,40,0.3)'), 150, 250, 560, 160);
      for (let i = 0; i < 29; i++) rect(g, i % 2 ? '#94683a' : '#a87a48', 150 + i * 19.4, 262, 17, 60);
      oval(g, '#c9a04c', 430, 410, 272, 12);
      shed(g, 140, 418, 580, 150, ['#c9ced4', '#7f8791']);
      // Feeding troughs
      [[196, 150], [378, 150], [556, 130]].forEach(([x, w]) => { rect(g, lg(g, 0, 384, 0, 416, '#b0623c', '#6d3820'), x, 388, w, 28, 5); oval(g, '#5d2f1a', x + w / 2, 389, w / 2 - 3, 6); const r = rng(x); for (let i = 0; i < 50; i++) line(g, ['#8fc04c', '#d9bc5c', '#6da03a'][i % 3], 1.8, [[x + 8 + r() * (w - 16), 390], [x + 8 + r() * (w - 16), 374 + r() * 10]]); });
      haystack(g, 826, 420, 1.16);
      if (k.extra) { rect(g, steel(g, 748, 30), 738, 400, 30, 36, 5); oval(g, '#dfe6ea', 753, 400, 15, 4); oval(g, '#fffdf6', 753, 401, 11, 2.6); pot(g, 100, 440, 1.2, '#c9ced4', '#7f8791'); line(g, '#8a5f30', 5, [[62, 440], [88, 330]]); line(g, '#8d99a5', 3, [[80, 340], [84, 312]], [[88, 340], [92, 312]], [[96, 342], [102, 314]]); }
      if (k.sign) board(g, k.sign, 430, 236, 210, 36, '#f4e2b8', '#4a2a14', '#8a5c34', 17);
    },
    live(ctx, k) { beast(ctx, k, 'cow', 262, 418, 0.92, 1); beast(ctx, k, 'ox', 440, 420, 0.92, -1, 2); beast(ctx, k, 'calf', 610, 424, 0.86, 1, 4); k.tree('palm', 930, 406, 1.1, -1); k.tree('banana', 46, 420, 1); bird(ctx, 680, 486, 0.9, k.t); fireflies(ctx, k); },
  },

  'hash-khamar': {
    sun: [700, 84],
    far(g) { paintBackdrop(g, 306, 'day'); treeline(g, 318, 50, 'far', 35); grass(g, 314, H); mudHouse(g, 700, 340, 0.5); },
    near(g, k) {
      grass(g, 356, H, ['#a8d46e', '#6bb054', '#3a8240']);
      // Pond at the right, long hen house at the left
      oval(g, '#8a6a40', 748, 448, 236, 52); oval(g, lg(g, 0, 400, 0, 496, '#9fdbe2', '#3d94b0'), 748, 447, 226, 45);
      shadow(g, 250, 410, 250, 12); [60, 160, 260, 360, 440].forEach((x) => rect(g, '#7a5228', x - 4, 376, 8, 34)); rect(g, lg(g, 0, 270, 0, 380, '#d9a566', '#9a683a'), 46, 282, 406, 98, 2); for (let i = 0; i < 21; i++) rect(g, 'rgba(70,36,12,0.24)', 46 + i * 20, 282, 2, 98);
      for (let i = 0; i < 5; i++) { const x = 62 + i * 78; rect(g, '#3a2418', x, 302, 60, 52, 3); for (let j = 0; j < 8; j++) rect(g, 'rgba(226,210,180,0.7)', x + 4 + j * 7.4, 302, 1.6, 52); rect(g, 'rgba(226,210,180,0.7)', x, 326, 60, 1.6); }
      path(g, lg(g, 0, 232, 0, 290, '#d8553c', '#8f2c20'), 'M24 288 L70 236 H428 L474 288 Z'); for (let i = 0; i < 24; i++) line(g, 'rgba(60,10,10,0.25)', 2, [[72 + i * 15.4, 238], [28 + i * 19.2, 286]]);
      line(g, '#a87c48', 6, [[392, 380], [470, 424]], [[372, 380], [444, 428]]); for (let i = 0; i < 6; i++) line(g, '#c99a5c', 4, [[374 + i * 12, 384 + i * 7.6], [396 + i * 12, 382 + i * 7.6]]);
      if (k.extra) { rect(g, '#c9a04c', 196, 426, 74, 12, 5); for (let i = 0; i < 9; i++) oval(g, i % 3 ? '#fff6e6' : '#eac8a0', 206 + i * 7, 423 - (i % 2) * 3, 5, 6); sack(g, 120, 438, 0.9, '#dcc490', 'ভুসি'); fence(g, 540, 960, 392, 26); }
      signpost(g, 510, 424, k.sign); flowers(g, 506, 534, 18, 5);
    },
    live(ctx, k) {
      paintRipples(ctx, 420, 50, k.tod, k.t);
      [[690, 438, 1, 0], [748, 452, 0.9, 2], [812, 440, 1, 4], [860, 458, 0.8, 1]].forEach(([x, y, s, d], i) => bird(ctx, x + sin(k.t * 0.3 + d) * 26, y, s, k.t + d, 'duck', i % 2 ? -1 : 1));
      [[330, 470, 'hen', 1], [380, 486, 'white', -1], [150, 480, 'hen', -1], [90, 496, 'white', 1], [450, 500, 'hen', 1]].forEach(([x, y, c, d], i) => bird(ctx, x, y, 0.95, k.t + i * 1.3, c, d)); beast(ctx, k, 'rooster', 240, 500, 0.9); k.tree('small', 930, 380, 1); fireflies(ctx, k);
    },
  },

  'macher-gher': {
    sun: [640, 86],
    far(g) { paintBackdrop(g, 292, 'day'); treeline(g, 304, 40, 'far', 45); water(g, 300, H); [326, 354].forEach((y, i) => { rect(g, '#7d9a4a', 0, y, W, 5 + i * 3); rect(g, '#8a6a40', 0, y + 5 + i * 3, W, 3); }); treeline(g, 328, 12, 'deep', 41, 560, 980); },
    mid(ctx, k) { sunGlitter(ctx, k, 330, 70); paintRipples(ctx, 334, 76, k.tod, k.t); for (let i = 0; i < 5; i++) { const u = (k.t * 0.35 + i * 0.37) % 1; if (u < 0.22) { const x = 200 + ((i * 211) % 620); const v = u / 0.22; ctx.save(); ctx.translate(x + v * 34, 388 - sin(v * PI) * 32); ctx.rotate(-0.9 + v * 1.9); path(ctx, k.shade('#c9dce6'), 'M-12 0 Q0 -7 11 0 Q0 7 -12 0 L-18 -5 L-18 5 Z'); ctx.restore(); } } },
    near(g, k) {
      path(g, lg(g, 0, 420, 0, H, '#9a7a4c', '#6d5230'), 'M0 428 Q240 414 480 424 T960 418 V540 H0 Z'); paintGround(g, 440, 'dirt', 'day'); path(g, '#7fae4c', 'M0 424 Q240 410 480 420 T960 414 V430 Q700 438 480 436 T0 444 Z'); for (let i = 0; i < 40; i++) tuft(g, i * 25, 432 + (i % 3) * 3, 0.5, 'green', i);
      // Guard hut over the water
      [[70, 0], [110, 0], [170, 0], [210, 0]].forEach(([x]) => rect(g, '#6d4a28', x, 340, 7, 84)); rect(g, '#a07444', 56, 338, 176, 8, 2); rect(g, lg(g, 0, 272, 0, 338, '#d0a060', '#94683a'), 72, 272, 142, 66); for (let i = 0; i < 12; i++) rect(g, 'rgba(70,36,12,0.24)', 72 + i * 12, 272, 2, 66); rect(g, '#33201a', 122, 286, 40, 30); path(g, lg(g, 0, 218, 0, 276, '#d8b25c', '#8f6628'), 'M44 276 L98 220 H190 L244 276 Q144 264 44 276 Z'); for (let i = 0; i < 18; i++) line(g, 'rgba(80,46,10,0.35)', 1.5, [[100 + i * 5.2, 222], [50 + i * 11, 272]]); line(g, '#8a6434', 6, [[232, 342], [320, 430]], [[222, 346], [306, 434]]);
      if (k.extra) { line(g, '#8a6434', 5, [[760, 430], [690, 250]], [[760, 430], [860, 262]], [[690, 250], [860, 262]]); for (let i = 0; i <= 12; i++) { line(g, 'rgba(240,244,248,0.6)', 1, [[690 + i * 14, 250 + i], [760 + (i - 6) * 1.2, 424]]); line(g, 'rgba(240,244,248,0.5)', 1, [[690 + i * 5.6, 250 + i * 14], [860 - i * 8, 262 + i * 13]]); } basket(g, 560, 462, 1.2, ['#c9dce6', '#9fb8c8', '#e6eef2']); basket(g, 628, 470, 1, ['#c9dce6', '#e6a08a']); barrel(g, 480, 460, 0.9, '#2f7fb0', '#1c4f74'); }
      signpost(g, 390, 450, k.sign);
    },
    live(ctx, k) { heron(ctx, 660, 426, 0.9); heron(ctx, 300, 356, 0.5); k.tree('palm', 920, 420, 1.1, -1); gulls(ctx, k, 5, 110); fireflies(ctx, k); },
  },

  'kumor-para': {
    sun: [760, 84],
    far(g) { paintBackdrop(g, 306, 'day'); treeline(g, 318, 52, 'far', 55); grass(g, 314, H); },
    near(g, k) {
      ground(g, 372, ['#cf9d68', '#a4703e'], 'dirt'); mudHouse(g, 30, 406, 1); shed(g, 560, 412, 260, 132);
      rect(g, 'rgba(60,30,16,0.35)', 566, 286, 248, 122);
      for (let j = 0; j < 3; j++) { rect(g, '#8a5f34', 570, 320 + j * 36, 240, 6); for (let i = 0; i < 8; i++) pot(g, 590 + i * 29, 320 + j * 36, 0.66 + (i % 3) * 0.1, ['#c8683c', '#b5552f', '#d98454'][(i + j) % 3], '#7d3a20'); }
      // Kiln
      shadow(g, 900, 414, 70, 10); path(g, lg(g, 836, 0, 966, 0, '#7a3c26', '#c87850', '#7a3c26'), 'M838 412 Q836 318 900 308 Q964 318 962 412 Z'); path(g, '#1c0f10', 'M878 412 v-26 q22 -24 44 0 v26 Z');
      for (let j = 0; j < 3; j++) for (let i = 0; i < 7 - j; i++) pot(g, 330 + i * 30 + j * 15, 440 - j * 25, 0.94, ['#c8683c', '#a84c2a', '#e0936a', '#4a3a3a'][(i * 2 + j) % 4], '#7d3a20');
      if (k.extra) { shadow(g, 640, 458, 52, 8); oval(g, '#7a5a40', 640, 452, 46, 10); oval(g, '#a88464', 640, 448, 44, 9); oval(g, '#8a7468', 200, 448, 46, 16); oval(g, '#a8948a', 194, 442, 34, 11); rect(g, '#c99a5c', 260, 436, 70, 8, 2); [272, 292, 312].forEach((x, i) => { oval(g, ['#e0453c', '#f2c14e', '#2f8fc0'][i], x, 430, 7, 6); oval(g, '#ffffff', x, 429, 3); }); }
      signpost(g, 520, 430, k.sign);
    },
    live(ctx, k) {
      if (k.extra) { const w = sin(k.t * 3) * 1.4; path(ctx, lg(ctx, 622, 0, 658, 0, k.shade('#8a5038'), k.shade('#d98a60'), k.shade('#8a5038')), `M${628 - w} 446 C${612 - w} 434 ${614 + w} 418 ${630 + w} 412 L${627 - w} 402 h26 L${650 + w} 412 C${666 - w} 418 ${668 + w} 434 ${652 + w} 446 Z`); for (let i = 0; i < 4; i++) { const a = k.t * 9 + i * 1.57; oval(ctx, 'rgba(255,230,200,0.55)', 640 + cos(a) * 36, 449 + sin(a) * 6.6, 6, 1.4); } }
      const f = sin(k.t * 8); glow(ctx, 900, 400, 46, '255,140,60', 0.5 + f * 0.06); oval(ctx, '#ffa13c', 900, 406, 15, 6 + f); smoke(ctx, 900, 306, k.t, 6, '200,190,186');
      k.tree('banana', 480, 404, 0.9); bird(ctx, 420, 494, 0.9, k.t); fireflies(ctx, k);
    },
  },

  'kamar-shala': {
    sun: [720, 84],
    far(g) { paintBackdrop(g, 310, 'day'); treeline(g, 322, 56, 'far', 65); grass(g, 318, H); mudHouse(g, 720, 356, 0.62); },
    near(g, k) {
      ground(g, 376, ['#b98c5c', '#8a6038'], 'dirt');
      rect(g, lg(g, 0, 210, 0, 410, '#4a3024', '#6d4630'), 90, 214, 540, 196); for (let i = 0; i < 27; i++) rect(g, i % 2 ? 'rgba(255,220,170,0.06)' : 'rgba(0,0,0,0.14)', 90 + i * 20, 214, 20, 196);
      shed(g, 80, 416, 560, 206, ['#b98a4c', '#6d4824']);
      // Tools on the wall
      [150, 186, 222, 258, 294, 330].forEach((x, i) => { line(g, '#8a5f34', 5, [[x, 236], [x, 292]]); if (i % 3 === 0) rect(g, '#9aa4b0', x - 14, 232, 28, 13, 2); else if (i % 3 === 1) path(g, '#c5ccd4', `M${x - 4} 236 Q${x - 30} 246 ${x - 22} 272 Q${x - 18} 252 ${x + 3} 248 Z`); else path(g, '#aab4be', `M${x - 9} 234 h18 l-2 28 h-14 Z`); });
      // Forge
      bricks2(g); if (k.extra) { shadow(g, 470, 428, 48, 8); rect(g, '#6d4424', 440, 398, 60, 32, 5); rect(g, '#8a5a30', 436, 394, 68, 8, 3); path(g, lg(g, 0, 366, 0, 396, '#8d99a5', '#3a404c'), 'M420 368 h104 l-14 12 h-22 l8 16 h-52 l8 -16 h-12 q-16 -2 -20 -12 Z'); rect(g, 'rgba(255,255,255,0.4)', 424, 368, 94, 2.4); rect(g, '#ff8a3c', 462, 361, 46, 6, 2); [[560, 432], [596, 440]].forEach(([x, y]) => { for (let i = 0; i < 4; i++) path(g, '#b6c0ca', `M${x + i * 6} ${y} q-14 -26 4 -42 q-4 22 2 42 Z`); rect(g, '#8a5f34', x - 4, y - 4, 30, 6, 2); }); barrel(g, 130, 436, 0.9); }
      signpost(g, 690, 440, k.sign);
    },
    lights(g, k) { glow(g, 270, 360, k.night ? 220 : 120, '255,140,60', k.night ? 0.7 : 0.35); },
    live(ctx, k) {
      const f = sin(k.t * 11); for (let i = 0; i < 7; i++) path(ctx, i % 2 ? '#ffb43c' : '#ff6a24', `M${236 + i * 9} 352 q${f * 2} -14 ${4 + f} -${18 + ((i * 7) % 12) + f * 3} q6 12 5 ${18 + ((i * 7) % 12) + f * 3} Z`); oval(ctx, '#fff0a0', 268, 350, 24, 4);
      if (k.extra) { const u = (k.t * 1.1) % 1; if (u < 0.5) for (let i = 0; i < 16; i++) { const v = ((i * 53) % 100) / 50 - 1; const q = u * 2; oval(ctx, `rgba(255,${210 - i * 6},110,${1 - q})`, 484 + v * 60 * q, 362 - 34 * q + 62 * q * q, 1.8, 1.8); } }
      smoke(ctx, 268, 150, k.t, 5, '190,184,184'); k.tree('small', 900, 396, 1.1); bird(ctx, 760, 490, 0.9, k.t, 'hen', -1); fireflies(ctx, k);
    },
  },

  'tat-polli': {
    sun: [780, 84],
    far(g) { paintBackdrop(g, 306, 'day'); treeline(g, 318, 54, 'far', 75); grass(g, 314, H); mudHouse(g, 640, 350, 0.56); },
    near(g, k) {
      grass(g, 360, H, ['#a8d46e', '#6bb054', '#3a8240']); ground(g, 408, ['#d6ab74', '#a97a46'], 'dirt');
      rect(g, '#5d4030', 70, 246, 480, 160); shed(g, 60, 416, 500, 172, ['#cfd4da', '#858d98']);
      // Two looms with half-made sarees
      [[120, '#c8283c', '#f2c14e'], [330, '#1f6fa8', '#ffe08a']].forEach(([x, c, d]) => { rect(g, '#9a6a3c', x, 276, 8, 134); rect(g, '#9a6a3c', x + 172, 276, 8, 134); rect(g, '#b9834c', x - 6, 276, 192, 9, 2); for (let i = 0; i < 40; i++) line(g, i % 2 ? '#fff6e0' : c, 1.2, [[x + 12 + i * 4, 288], [x + 12 + i * 4, 356]]); rect(g, '#7a4f28', x + 4, 322, 172, 9, 2); rect(g, c, x + 10, 356, 160, 46); for (let i = 0; i < 10; i++) { oval(g, d, x + 18 + i * 16, 372, 4, 5); rect(g, d, x + 10 + i * 16, 392, 9, 4); } rect(g, '#b9834c', x - 4, 400, 188, 9, 3); });
      if (k.extra) { clothesline(g, 620, 424, 300, [[0.04, 64, 78, '#d9264a', '#f2c14e'], [0.28, 62, 82, '#2f9f6a', '#ffe08a'], [0.53, 62, 76, '#8a3fc0', '#f2c14e'], [0.77, 60, 80, '#f08a2c', '#fff0c0']]); [[586, 440, '#e0453c'], [612, 446, '#2f8fc0'], [598, 452, '#f2c14e']].forEach(([x, y, c]) => { oval(g, c, x, y - 9, 13, 10); for (let i = -2; i < 3; i++) line(g, 'rgba(255,255,255,0.35)', 1, [[x + i * 4, y - 17], [x + i * 5, y - 1]]); }); }
      if (k.furn) { shadow(g, 760, 462, 40, 6); ring(g, '#8a5a30', 5, 770, 424, 30); for (let i = 0; i < 8; i++) line(g, '#a87440', 2.4, [[770, 424], [770 + cos(i * 0.785) * 28, 424 + sin(i * 0.785) * 28]]); rect(g, '#8a5a30', 700, 452, 110, 8, 3); rect(g, '#8a5a30', 766, 424, 8, 30); oval(g, '#fff6e0', 712, 444, 10, 8); }
      signpost(g, 596, 420, k.sign);
    },
    live(ctx, k) { if (k.extra) [[120, 0], [330, 1.3]].forEach(([x, d]) => { const u = 0.5 + 0.5 * sin(k.t * 2.4 + d); rect(ctx, k.shade('#7a4f28'), x + 20 + u * 120, 346, 30, 7, 4); rect(ctx, k.shade('#f2c14e'), x + 28 + u * 120, 348, 14, 3, 1); }); k.tree('palm', 936, 400, 1.1, -1); k.tree('banana', 30, 420, 1); bird(ctx, 680, 500, 0.9, k.t); fireflies(ctx, k); },
  },

  'kheya-ghat': {
    sun: [560, 86],
    far(g) { paintBackdrop(g, 290, 'day'); treeline(g, 300, 40, 'far', 85); water(g, 296, H); rect(g, '#d9bc84', 0, 294, W, 5); },
    mid(ctx, k) { sunGlitter(ctx, k, 300, 110); paintRipples(ctx, 306, 130, k.tod, k.t); sailBoat(ctx, 940 - ((k.t * 11) % 1060), 332, 0.62, k.t, '#e8a33c'); sailBoat(ctx, ((k.t * 8 + 300) % 1100) - 60, 316, 0.42, k.t + 2); },
    near(g, k) {
      path(g, lg(g, 0, 420, 0, H, '#cfa670', '#94683a'), 'M0 410 Q160 398 330 430 Q520 462 720 446 Q880 434 960 440 V540 H0 Z'); inside(g, 'M0 410 Q160 398 330 430 Q520 462 720 446 Q880 434 960 440 V540 H0 Z', () => paintGround(g, 410, 'mud', 'day'));
      // Bamboo landing
      for (let i = 0; i < 9; i++) { rect(g, '#6d4a24', 430 + i * 34, 372, 6, 72); } for (let j = 0; j < 4; j++) rect(g, lg(g, 0, 370 + j * 5, 0, 376 + j * 5, '#d8b06a', '#94682e'), 420, 368 + j * 5.4, 300, 5, 2); line(g, '#a87c48', 4, [[424, 332], [716, 332]], [[430, 370], [430, 330]], [[574, 370], [574, 330]], [[710, 370], [710, 330]]);
      if (k.extra) { shed(g, 40, 424, 190, 110); rect(g, '#9a6a3c', 60, 388, 150, 8, 2); rect(g, '#7a4f28', 72, 396, 7, 26); rect(g, '#7a4f28', 190, 396, 7, 26); pot(g, 96, 388, 0.7); rect(g, '#e0453c', 130, 374, 20, 14, 2); sack(g, 272, 438, 1); basket(g, 322, 452, 1, ['#f7b52c', '#a9c43c', '#e8742c']); }
      board(g, k.sign || 'খেয়াঘাট', 860, 366, 150, 42, '#1f6f8f', '#fff6e0', '#e6d3a4', 19); rect(g, '#7a5228', 855, 388, 9, 66);
    },
    live(ctx, k) { const b = sin(k.t * 1.2) * 2; nouka(ctx, 570, 420 + b, 0.82, k.shade('#6d4326'), true, k.shade('#d9a441')); nouka(ctx, 846, 346 + sin(k.t + 2) * 1.6, 0.44, k.shade('#4a3a34'), false, k.shade('#c8553c')); k.tree('palm', 24, 404, 1.2); gulls(ctx, k, 6, 110); fireflies(ctx, k); },
  },

  'bede-bohor': {
    sun: [700, 90],
    far(g) { paintBackdrop(g, 294, 'day'); treeline(g, 304, 46, 'far', 95); water(g, 300, H); },
    mid(ctx, k) { sunGlitter(ctx, k, 306, 90); paintRipples(ctx, 310, 110, k.tod, k.t); [[120, 342, 0.62, '#2f5f7a'], [300, 352, 0.7, '#7a3a2a'], [500, 344, 0.64, '#3f6a3a'], [690, 354, 0.72, '#6d4326'], [880, 344, 0.62, '#5a3a6a']].forEach(([x, y, s, c], i) => nouka(ctx, x, y + 26 + sin(k.t * 1.1 + i) * 1.8, s, k.shade(c), true, k.shade(['#f2c14e', '#7fd0c0', '#f08a5c'][i % 3]))); },
    near(g, k) {
      path(g, lg(g, 0, 410, 0, H, '#dcbc86', '#a98050'), 'M0 416 Q240 396 480 408 T960 402 V540 H0 Z'); paintGround(g, 424, 'sand', 'day');
      // Patchwork tents
      [[150, 1, ['#c8434f', '#f2c14e', '#2f8fa8']], [800, 1.06, ['#3d8f62', '#f08a3c', '#8a56a8']]].forEach(([x, s, c]) => { shadow(g, x, 450, 110 * s, 10); path(g, c[0], `M${x - 104 * s} 450 Q${x - 90 * s} ${450 - 104 * s} ${x} ${450 - 110 * s} Q${x + 90 * s} ${450 - 104 * s} ${x + 104 * s} 450 Z`); inside(g, `M${x - 104 * s} 450 Q${x - 90 * s} ${450 - 104 * s} ${x} ${450 - 110 * s} Q${x + 90 * s} ${450 - 104 * s} ${x + 104 * s} 450 Z`, () => { for (let j = 0; j < 5; j++) for (let i = 0; i < 8; i++) if ((i * 3 + j * 5) % 4 < 2) rect(g, c[1 + ((i + j) % 2)], x - 104 * s + i * 27 * s, 450 - 112 * s + j * 24 * s, 24 * s, 21 * s, 2); rect(g, lg(g, x - 100 * s, 0, x + 100 * s, 0, 'rgba(40,10,40,0.34)', 'rgba(255,240,200,0.14)', 'rgba(40,10,40,0.2)'), x - 110 * s, 330, 220 * s, 124); }); path(g, '#2a1a1c', `M${x - 26 * s} 450 Q${x - 24 * s} ${450 - 62 * s} ${x} ${450 - 66 * s} Q${x + 24 * s} ${450 - 62 * s} ${x + 26 * s} 450 Z`); });
      if (k.extra) { [[420, 458], [470, 464], [520, 458]].forEach(([x, y], i) => { shadow(g, x, y, 24, 5); rect(g, lg(g, x - 20, 0, x + 20, 0, '#7a5228', '#d8a85c', '#8a5c2c'), x - 20, y - 20, 40, 20, 5); oval(g, i === 1 ? '#2a1a14' : '#c9984c', x, y - 20, 20, 6); for (let j = 1; j < 3; j++) line(g, 'rgba(70,36,8,0.4)', 1.2, [[x - 20, y - j * 7], [x + 20, y - j * 7]]); }); line(g, '#8a5f30', 4, [[280, 452], [300, 380]], [[330, 452], [300, 380]]); pot(g, 303, 424, 0.8, '#4a4a55', '#22222a'); }
      signpost(g, 640, 444, k.sign);
    },
    live(ctx, k) { if (k.extra && k.wild) { const a = sin(k.t * 1.6) * 5; ctx.lineCap = 'round'; ctx.strokeStyle = k.shade('#3a5a34'); ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(470, 444); ctx.quadraticCurveTo(466 - a, 424, 472 + a, 404); ctx.stroke(); path(ctx, k.shade('#4a7040'), `M${464 + a} 412 Q${456 + a} 396 ${466 + a} 386 Q${473 + a} 378 ${481 + a} 386 Q${490 + a} 396 ${481 + a} 412 Z`); oval(ctx, '#f2d24e', 469 + a, 392, 1.7); oval(ctx, '#f2d24e', 477 + a, 392, 1.7); line(ctx, '#e0304a', 1.2, [[473 + a, 398], [473 + a, 404 + sin(k.t * 9) * 2]]); } campfire(ctx, 303, 456, k.t, 0.5); k.tree('palm', 930, 410, 1.1, -1); gulls(ctx, k, 5, 110); },
  },

  'jele-polli': {
    sun: [500, 92],
    far(g) { rect(g, lg(g, 0, 286, 0, 420, '#a8dbe4', '#4a9fbe', '#2a7498'), 0, 286, W, 140); },
    mid(ctx, k) { sunGlitter(ctx, k, 290, 90); paintRipples(ctx, 294, 110, k.tod, k.t); sailBoat(ctx, 200 + ((k.t * 10) % 820), 318, 0.5, k.t, '#3f8fb0'); },
    near(g, k) {
      path(g, lg(g, 0, 380, 0, H, '#f0d9a8', '#c9a26a'), 'M0 380 Q260 400 520 384 T960 392 V540 H0 Z'); paintGround(g, 402, 'sand', 'day');
      mudHouse(g, 20, 416, 0.8, { roof: 'thatch', wall: '#c9a070' }); mudHouse(g, 700, 412, 0.78, { roof: 'thatch', wall: '#bf9468', door: '#8a3f2c' });
      // Painted moon boat on the sand
      shadow(g, 470, 436, 150, 12); path(g, lg(g, 0, 330, 0, 440, '#2f7fa8', '#16466a'), 'M300 318 Q350 424 470 434 Q590 424 648 308 Q600 384 470 386 Q350 384 300 318 Z'); path(g, '#f2c14e', 'M300 318 Q350 384 470 386 Q600 384 648 308 L644 320 Q598 396 470 398 Q352 396 304 330 Z'); [390, 470, 550].forEach((x) => { oval(g, '#ffffff', x, 410, 9, 7); oval(g, '#d8433c', x, 410, 5, 4); }); line(g, '#6d4424', 5, [[470, 386], [470, 250]]); poly(g, '#d8433c', [[472, 252], [520, 268], [472, 284]]);
      if (k.extra) { line(g, '#8a6434', 5, [[286, 430], [286, 330]], [[640, 440], [640, 342]]); line(g, '#a88a5c', 2, [[180, 336], [286, 332]], [[640, 344], [720, 340]]); for (let i = 0; i < 12; i++) path(g, ['#b9c9d2', '#8fa4b0', '#d9c9a8'][i % 3], `M${184 + i * 8.6} 336 q4 12 0 26 l-4 7 h8 l-4 -7 q-5 -14 0 -26 Z`); path(g, 'rgba(60,140,150,0.5)', 'M560 462 Q620 430 690 462 Q640 480 560 462 Z'); for (let i = 0; i < 9; i++) line(g, 'rgba(240,250,250,0.5)', 1, [[570 + i * 13, 460], [590 + i * 9, 446 + (i % 2) * 22]]); basket(g, 380, 466, 1.1, ['#c9dce6', '#9fb8c8', '#f0a890']); basket(g, 440, 472, 0.9, ['#c9dce6', '#e6eef2']); }
      signpost(g, 250, 456, k.sign);
    },
    live(ctx, k) { k.tree('palm', 300, 396, 1.1); k.tree('palm', 930, 404, 1.2, -1); beast(ctx, k, 'cat', 500, 474, 0.7); beast(ctx, k, 'dog', 870, 486, 0.7, -1); gulls(ctx, k, 9, 110); },
  },

  'marine-drive': {
    sun: [330, 96],
    far(g) { rect(g, lg(g, 0, 270, 0, 400, '#9fe2ea', '#35a6c8', '#1f78a4'), 0, 270, W, 140); hills(g, 300, 120, ['#7fb39a', '#5f9c78', '#478a60'], 7, 250); inside(g, 'M0 270 H560 Q600 320 690 400 H0 Z', () => { rect(g, lg(g, 0, 270, 0, 400, '#9fe2ea', '#35a6c8', '#1f78a4'), 0, 0, W, 410); }); },
    mid(ctx, k) { inside(ctx, 'M0 272 H560 Q600 320 690 400 H0 Z', () => { sunGlitter(ctx, k, 274, 90); paintRipples(ctx, 278, 110, k.tod, k.t); for (let j = 0; j < 3; j++) { const y = 352 + j * 14 + sin(k.t * 0.8 + j) * 3; ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2.4; ctx.beginPath(); for (let x = 0; x <= 690; x += 20) ctx.lineTo(x, y + sin(x * 0.03 + k.t + j) * 3); ctx.stroke(); } }); sailBoat(ctx, 60 + ((k.t * 9) % 420), 300, 0.4, k.t); },
    near(g, k) {
      path(g, lg(g, 0, 376, 0, 440, '#f6e2b0', '#dcbb80'), 'M0 384 Q320 372 640 394 L960 382 V446 H0 Z');
      rect(g, lg(g, 0, 414, 0, H, '#5c6270', '#3c404c'), 0, 414, W, H - 414); paintGround(g, 414, 'concrete', 'day'); rect(g, 'rgba(50,54,68,0.72)', 0, 420, W, 120); rect(g, '#f4f0e2', 0, 424, W, 4); for (let x = 10; x < W; x += 110) rect(g, '#f6d24e', x, 476, 62, 6, 1);
      for (let x = 0; x < W; x += 34) { rect(g, x % 68 ? '#f6f2ea' : '#d8433c', x, 398, 34, 16, 1); } rect(g, '#c9c2b6', 0, 395, W, 5);
      [[700, 392, 1.02], [770, 386, 0.84], [850, 394, 1.08], [930, 388, 0.9]].forEach(([x, y, s]) => palmAt(g, x, y, s));
      if (k.extra) { rect(g, '#5b6376', 176, 300, 7, 100); rect(g, '#1f7a4a', 104, 268, 152, 46, 5); text(g, 'মেরিন ড্রাইভ', 180, 284, 15, '#ffffff', 140); text(g, 'টেকনাফ ৮০ কিমি', 180, 302, 12, '#e6ffe9', 140); [[470, '#e0453c'], [540, '#f2c14e']].forEach(([x, c]) => { rect(g, '#8a6434', x - 2, 320, 4, 78); path(g, c, `M${x - 42} 330 Q${x} 286 ${x + 42} 330 Z`); path(g, 'rgba(255,255,255,0.5)', `M${x - 14} 330 Q${x} 288 ${x + 14} 330 Z`); }); }
      signpost(g, 330, 412, k.sign); [60, 400, 640].forEach((x) => streetLamp(g, x, 400, 150));
    },
    lights(g, k) { if (k.night) [60, 400, 640].forEach((x) => streetLampLight(g, x, 400, 150)); },
    live(ctx, k) { gulls(ctx, k, 9, 110); k.tree('palm', 20, 404, 1.2); },
  },

  'saint-martin': {
    sun: [700, 92],
    far(g) { rect(g, lg(g, 0, 262, 0, 420, '#b8f0ee', '#4fd0d2', '#1f9fc0', '#1878a4'), 0, 262, W, 170); [[120, 300, 90], [420, 318, 130], [760, 306, 110]].forEach(([x, y, w]) => oval(g, 'rgba(20,110,130,0.3)', x, y, w, 7)); treeline(g, 268, 16, 'far', 3, 620, 980); },
    mid(ctx, k) { sunGlitter(ctx, k, 268, 100); paintRipples(ctx, 272, 120, k.tod, k.t); sailBoat(ctx, 940 - ((k.t * 10) % 1040), 296, 0.5, k.t, '#ffffff'); for (let i = 0; i < 2; i++) { const u = (k.t * 0.16 + i * 0.5) % 1; if (u < 0.2 && k.wild) { const v = u / 0.2; ctx.save(); ctx.translate(180 + i * 360 + v * 90, 322 - sin(v * PI) * 46); ctx.rotate(-0.7 + v * 1.4); ctx.scale(0.5, 0.5); drawItem(ctx, 'dolphin', k.t); ctx.restore(); } } },
    near(g, k) {
      path(g, lg(g, 0, 366, 0, H, '#fff2d0', '#ecd09a'), 'M0 396 Q200 366 460 386 T960 372 V540 H0 Z'); paintGround(g, 404, 'sand', 'day'); path(g, 'rgba(120,220,220,0.5)', 'M0 388 Q200 358 460 378 T960 364 V374 Q700 396 460 390 T0 402 Z');
      [[90, 424, 90, 30], [170, 412, 60, 20], [620, 414, 110, 34], [710, 424, 70, 22], [880, 418, 100, 34]].forEach(([x, y, w, h], i) => { rock(g, x, y, w, h, 30 + i, ['#8a7f78', '#5d5450', '#38302f']); for (let j = 0; j < 7; j++) oval(g, ['#ff8a7a', '#ffc46a', '#b48ae0', '#7ad0b8'][(i + j) % 4], x - w * 0.34 + j * w * 0.11, y - 5 - (j % 3) * 5, 5, 4); });
      const r = rng(8); for (let i = 0; i < 60; i++) { const x = r() * W; const y = 430 + r() * 100; if (i % 3) oval(g, ['#ffffff', '#ffd9cc', '#f4c8d8'][i % 3], x, y, 3, 2, r() * 3); else { for (let p = 0; p < 5; p++) line(g, '#ff8a5c', 2.6, [[x, y], [x + cos(p * 1.257) * 6, y + sin(p * 1.257) * 4]]); } }
      if (k.extra) { stiltHut(g, 300, 416, 0.72, '#c99a5c'); rect(g, '#8a6434', 776, 330, 5, 100); path(g, '#2f9fc0', 'M722 340 Q778 288 834 340 Z'); [-36, 0, 36].forEach((d, i) => path(g, i % 2 ? '#ffffff' : '#f2c14e', `M${778 + d - 9} 340 Q778 292 ${778 + d + 9} 340 Z`)); rect(g, '#c8434f', 730, 424, 84, 7, 3); line(g, '#8a5a30', 4, [[740, 430], [734, 446]], [[806, 430], [812, 446]]); }
      signpost(g, 470, 430, k.sign);
    },
    live(ctx, k) { k.tree('palm', 404, 404, 1.16); k.tree('palm', 940, 420, 1.3, -1); k.tree('palm', 24, 410, 1.2); beast(ctx, k, 'turtle', 560, 486, 0.8); beast(ctx, k, 'crab', 220, 500, 0.7); gulls(ctx, k, 8, 100); },
  },

  batighor: {
    sun: [260, 92],
    far(g) { rect(g, lg(g, 0, 286, 0, 440, '#a6d8e6', '#4596ba', '#225f88'), 0, 286, W, 160); hills(g, 292, 20, ['#8fb8c4'], 9, 340); rect(g, lg(g, 0, 286, 0, 440, '#a6d8e6', '#4596ba', '#225f88'), 0, 298, W, 150); },
    mid(ctx, k) { sunGlitter(ctx, k, 300, 90); paintRipples(ctx, 302, 120, k.tod, k.t); sailBoat(ctx, 60 + ((k.t * 10) % 560), 326, 0.52, k.t, '#f4efe4'); },
    near(g, k) {
      path(g, lg(g, 0, 300, 0, H, '#8f8a80', '#5c5750'), 'M520 470 Q560 372 640 350 Q760 326 960 336 V540 H480 Z'); path(g, lg(g, 0, 330, 0, 420, '#8fc05c', '#4f8a40'), 'M610 366 Q700 330 960 336 V392 Q820 378 740 392 Q660 404 610 366 Z'); [[560, 470, 90, 54], [640, 480, 80, 46], [500, 486, 70, 34]].forEach(([x, y, w, h], i) => rock(g, x, y, w, h, 12 + i));
      path(g, lg(g, 0, 430, 0, H, '#eed9a6', '#c8a468'), 'M0 436 Q240 418 480 454 Q700 480 960 440 V540 H0 Z'); paintGround(g, 452, 'sand', 'day');
      // The tower
      shadow(g, 780, 356, 76, 10); const T = 'M736 354 L752 96 H808 L824 354 Z'; path(g, '#fbf7ee', T); inside(g, T, () => { [318, 242, 166, 96].forEach((y, i) => rect(g, '#d8352f', 720, y - (i === 3 ? 0 : 0), 120, 38)); rect(g, lg(g, 736, 0, 824, 0, 'rgba(40,20,60,0.32)', 'rgba(255,255,255,0.1)', 'rgba(40,20,60,0.14)'), 720, 90, 120, 270); }); [[780, 300], [780, 220], [780, 146]].forEach(([x, y]) => { rect(g, '#2c4a63', x - 7, y, 14, 20, 7); });
      rect(g, '#3a404c', 738, 88, 84, 9, 2); for (let i = 0; i < 9; i++) rect(g, '#3a404c', 740 + i * 10, 72, 2, 18); rect(g, '#3a404c', 738, 70, 84, 3); rect(g, '#bfe4f0', 756, 46, 48, 42, 2); [768, 780, 792].forEach((x) => rect(g, '#3a404c', x - 1, 46, 2, 42)); path(g, '#d8352f', 'M748 48 Q780 8 812 48 Z'); rect(g, '#3a404c', 778, 10, 4, 18); panelDoor(g, 764, 316, 32, 38, '#8a4a2c');
      if (k.extra) { rect(g, '#fbf7ee', 862, 298, 84, 52, 2); path(g, '#d8352f', 'M852 300 L876 268 H932 L956 300 Z'); rect(g, '#2c4a63', 878, 312, 18, 18); rect(g, '#8a4a2c', 912, 312, 20, 38); fence(g, 640, 736, 366, 20); }
      signpost(g, 300, 452, k.sign); if (k.furn) bench(g, 180, 462);
    },
    lights(g, k) { if (k.night) { glow(g, 780, 66, 120, '255,236,170', 0.9); [[780, 310], [780, 230], [780, 156]].forEach(([x, y]) => glow(g, x, y, 18, '255,210,120', 0.9)); } },
    live(ctx, k) { const a = k.t * 0.7; const w = cos(a); if (k.tod !== 'day') [1, -1].forEach((d) => { const l = w * d; poly(ctx, lg(ctx, 780, 0, 780 + l * 620, 0, 'rgba(255,240,180,0.55)', 'rgba(255,240,180,0)'), [[780, 64], [780 + l * 660, 20], [780 + l * 660, 120]]); }); oval(ctx, '#fff6c8', 780, 66, 9, 10); for (let i = 0; i < 9; i++) { const u = (k.t * 0.5 + i * 0.11) % 1; oval(ctx, `rgba(255,255,255,${0.7 * (1 - u)})`, 500 + i * 18 + sin(i) * 9, 470 - u * 30, 4 + u * 5, 3 + u * 3); } gulls(ctx, k, 9, 130); },
  },

  jaflong: {
    sun: [480, 88],
    far(g) { hills(g, 320, 170, ['#8fb8c0', '#6fa494', '#4f8f70', '#3d7d58'], 11, 240); [[300, 250, 120], [640, 236, 130]].forEach(([x, y, h]) => { poly(g, 'rgba(255,255,255,0.75)', [[x, y], [x + 8, y], [x + 13, y + h * 0.5], [x - 3, y + h * 0.5]]); }); line(g, '#5a5248', 3, [[560, 292], [760, 292]]); g.strokeStyle = '#5a5248'; g.lineWidth = 2; g.beginPath(); g.moveTo(560, 252); g.quadraticCurveTo(660, 312, 760, 252); g.stroke(); [560, 760].forEach((x) => rect(g, '#6d645a', x - 3, 244, 7, 60)); for (let i = 1; i < 12; i++) line(g, '#5a5248', 1, [[560 + i * 16.6, 252 + 120 * (i / 12) * (1 - i / 12)], [560 + i * 16.6, 292]]); rect(g, lg(g, 0, 326, 0, 430, '#c8f0ea', '#5fc4c0', '#2f93a0'), 0, 330, W, 110); },
    mid(ctx, k) { sunGlitter(ctx, k, 334, 80); paintRipples(ctx, 336, 90, k.tod, k.t); nouka(ctx, 220 + sin(k.t * 0.2) * 40, 376, 0.42, k.shade('#4a3a34'), false, k.shade('#e8a33c')); nouka(ctx, 690 + sin(k.t * 0.17 + 2) * 50, 360, 0.34, k.shade('#6d4326'), false); },
    near(g, k) {
      const r = rng(17); path(g, lg(g, 0, 400, 0, H, '#d9d2c2', '#a89f8e'), 'M0 414 Q240 396 480 410 T960 400 V540 H0 Z');
      for (let i = 0; i < 460; i++) { const u = r() ** 0.8; const x = r() * W; const y = 408 + u * 130; const q = 3 + u * 11; const c = ['#b9b2a8', '#8f8a84', '#d6cec0', '#a08c7c', '#77787c'][i % 5]; oval(g, 'rgba(40,30,40,0.25)', x + 1, y + q * 0.4, q * 1.1, q * 0.5); oval(g, c, x, y, q, q * 0.62); oval(g, 'rgba(255,255,255,0.3)', x - q * 0.25, y - q * 0.22, q * 0.4, q * 0.18); }
      [[70, 436, 120, 66], [890, 438, 130, 74], [780, 424, 70, 34]].forEach(([x, y, w, h], i) => rock(g, x, y, w, h, 50 + i)); if (k.extra) { basket(g, 300, 458, 1.1, ['#b9b2a8', '#8f8a84']); basket(g, 358, 466, 0.9, ['#d6cec0', '#8f8a84']); line(g, '#8a5f30', 5, [[420, 462], [450, 392]]); path(g, '#9aa4b0', 'M440 396 L462 384 L470 404 L450 412 Z'); }
      signpost(g, 610, 440, k.sign); if (k.furn) bench(g, 700, 462);
    },
    live(ctx, k) { for (let i = 0; i < 7; i++) puff(ctx, ((i * 190 + k.t * 5) % 1200) - 120, 170 + (i % 3) * 26, 0.5, 'rgba(255,255,255,0.3)', 'rgba(230,240,246,0.16)'); gulls(ctx, k, 6, 120); butterflies(ctx, k); fireflies(ctx, k); },
  },

  ratargul: {
    sun: [480, 100],
    far(g) { paintBackdrop(g, 300, 'day', false); treeline(g, 330, 180, 'far', 13); rect(g, 'rgba(200,236,180,0.3)', 0, 100, W, 230); rect(g, lg(g, 0, 318, 0, H, '#a9cf9a', '#5f9a72', '#2f6a54'), 0, 322, W, 220); for (let i = 0; i < 12; i++) { const x = 30 + i * 84; trunk(g, x, 344 + (i % 3) * 6, 190, 6, (i % 2 ? 1 : -1) * 16, ['#4f5a44', '#7a8464', '#98a080']); oval(g, 'rgba(20,60,44,0.35)', x, 346 + (i % 3) * 6, 26, 4); } leaves(g, Array.from({ length: 13 }, (_, i) => [i * 80, 120 + (i % 3) * 18, 62]), 'far', 7, 40); },
    mid(ctx, k) { paintRipples(ctx, 330, 190, k.tod, k.t); nouka(ctx, 620 + sin(k.t * 0.2) * 60, 372, 0.44, k.shade('#4a3424'), false, k.shade('#c99a48')); },
    near(g, k) {
      [[70, 440, 24, 30], [250, 418, 17, -26], [380, 404, 12, 18], [640, 404, 13, -20], [760, 420, 18, 28], [900, 442, 25, -34]].forEach(([x, y, w, l]) => { oval(g, 'rgba(16,50,38,0.4)', x, y, w * 3, 9); trunk(g, x, y, 330, w, l, ['#3a4232', '#68725a', '#8a9474']); for (let j = -2; j < 3; j++) path(g, '#4f5a44', `M${x + j * w * 0.5} ${y - 40} Q${x + j * w * 1.4} ${y - 10} ${x + j * w * 1.9} ${y + 3} L${x + j * w * 1.3} ${y + 3} Q${x + j * w * 0.9} ${y - 12} ${x + j * w * 0.3} ${y - 26} Z`); });
      leaves(g, [[20, 60, 74], [130, 34, 78], [250, 24, 74], [380, 14, 70], [510, 10, 68], [640, 14, 72], [760, 30, 76], [880, 40, 80], [960, 80, 70]], 'deep', 41, 60);
      for (let i = 0; i < 22; i++) { const x = (i * 131) % W; const y = 420 + ((i * 47) % 110); oval(g, 'rgba(16,60,40,0.35)', x + 2, y + 3, 17, 5); path(g, ['#5aa85a', '#3f8a4a', '#7cc468'][i % 3], `M${x} ${y} L${x + 16} ${y - 3} C${x + 22} ${y + 7} ${x - 20} ${y + 9} ${x - 17} ${y - 1} C${x - 14} ${y - 9} ${x + 4} ${y - 9} ${x + 12} ${y - 5} Z`); if (i % 5 === 0) for (let p = 0; p < 6; p++) oval(g, p % 2 ? '#ffd0e6' : '#ff8fc0', x + cos(p * 1.05) * 6, y - 7 + sin(p * 1.05) * 3, 5, 2.4, p * 1.05); }
      path(g, lg(g, 0, 444, 0, H, '#9a7a4c', '#64492a'), 'M120 480 Q300 452 500 462 T860 470 Q940 490 960 540 H60 Q70 500 120 480 Z'); inside(g, 'M120 480 Q300 452 500 462 T860 470 Q940 490 960 540 H60 Q70 500 120 480 Z', () => grass(g, 450, H, ['#8fba5c', '#5a9048', '#33683a'])); signpost(g, 500, 474, k.sign);
    },
    live(ctx, k) { for (let i = 0; i < 9; i++) { const x = 180 + i * 84; const a = sin(k.t * 0.9 + i) * 6; line(ctx, k.shade('#5f8a48'), 2.4, [[x, 60], [x + a * 0.5, 100], [x + a, 138 + (i % 3) * 20]]); } beast(ctx, k, 'kingfisher', 380, 250, 0.7); butterflies(ctx, k, 400); fireflies(ctx, k, 24); },
  },

  sajek: {
    sun: [620, 96],
    far(g) { hills(g, 300, 130, ['#a8c8d8', '#86b4bc', '#68a094', '#4f8f74'], 21, 200); },
    mid(ctx, k) { for (let i = 0; i < 12; i++) puff(ctx, ((i * 117 + k.t * (4 + (i % 3) * 2)) % 1240) - 140, 316 + (i % 4) * 20, 1.1 + (i % 3) * 0.3, k.night ? 'rgba(190,206,240,0.5)' : k.tod === 'sunset' ? 'rgba(255,226,206,0.8)' : 'rgba(255,255,255,0.86)', k.night ? 'rgba(120,140,190,0.4)' : 'rgba(206,222,238,0.6)'); },
    near(g, k) {
      path(g, lg(g, 0, 380, 0, H, '#8cc25c', '#4f8f44', '#2f6a38'), 'M0 412 Q160 380 360 396 T720 400 Q860 392 960 372 V540 H0 Z'); inside(g, 'M0 412 Q160 380 360 396 T720 400 Q860 392 960 372 V540 H0 Z', () => paintGround(g, 380, 'grass', 'day'));
      dirtRoad(g, 458, 516, 12, ['#d89a68', '#b4703c']);
      [[130, 428, 0.92, '#c0584a'], [820, 420, 0.94, '#c99a5c']].forEach(([x, y, s, c]) => stiltHut(g, x, y, s, c)); if (k.extra) { rect(g, '#a8713c', 380, 424, 210, 7, 2); for (let i = 0; i < 8; i++) rect(g, '#8a5a30', 384 + i * 28.6, 384, 5, 44); rect(g, '#a8713c', 380, 382, 210, 6, 2); rect(g, '#a8713c', 380, 402, 210, 4, 2); [[360, 446], [640, 444], [330, 440]].forEach(([x, y], i) => potted(g, x, y, 0.9, ['#ff6a8a', '#ffc53c', '#c48af0'][i])); }
      signpost(g, 690, 440, k.sign || 'সাজেক ভ্যালি'); flowers(g, 430, 452, 26, 3); if (k.furn) bench(g, 480, 452);
    },
    live(ctx, k) { k.tree('small', 40, 414, 1); k.tree('small', 926, 392, 0.9); if (k.extra) bunting(ctx, 240, 720, 300, 20, k.t); gulls(ctx, k, 6, 130); fireflies(ctx, k); },
  },

  'jhulonto-setu': {
    sun: [500, 88],
    far(g) { hills(g, 320, 150, ['#9cc0c8', '#74a898', '#559274', '#3f805c'], 31, 230); rect(g, lg(g, 0, 330, 0, H, '#a8e0e0', '#47a4ac', '#21707f'), 0, 340, W, 200); },
    mid(ctx, k) { sunGlitter(ctx, k, 344, 90); paintRipples(ctx, 346, 150, k.tod, k.t); nouka(ctx, 200 + ((k.t * 7) % 640), 378, 0.36, k.shade('#6d4326')); },
    near(g, k) {
      path(g, lg(g, 0, 330, 0, H, '#7fb856', '#3f7f40'), 'M0 380 Q90 372 150 404 Q176 470 130 540 H0 Z'); path(g, lg(g, 0, 330, 0, H, '#7fb856', '#3f7f40'), 'M960 376 Q880 370 812 402 Q784 470 836 540 H960 Z'); rock(g, 150, 470, 90, 76, 5); rock(g, 818, 474, 90, 80, 6);
      // Towers, cables and deck
      [[120, 424], [800, 424]].forEach(([x, y]) => [0, 40].forEach((d) => { rect(g, lg(g, x + d - 7, 0, x + d + 7, 0, '#8f2f2a', '#e05a48', '#8f2f2a'), x + d - 7, y - 232 + d * 0.1, 14, 236); oval(g, '#f2c14e', x + d, y - 234, 8, 6); })); [[120, 424], [800, 424]].forEach(([x, y]) => { rect(g, '#e05a48', x - 8, y - 200, 56, 10, 2); rect(g, '#e05a48', x - 8, y - 110, 56, 8, 2); });
      [[192, 4], [202, 3]].forEach(([top, w], j) => { g.strokeStyle = j ? '#6a4a48' : '#4a3438'; g.lineWidth = w; g.beginPath(); g.moveTo(-10, top + 130); g.lineTo(140, top); g.quadraticCurveTo(480, 560 - j * 14, 820, top); g.lineTo(970, top + 130); g.stroke(); }); for (let i = 1; i < 34; i++) { const x = 140 + i * 20; const u = i / 34; const y = 192 + 2 * u * (1 - u) * 368; line(g, '#5a4044', 1.6, [[x, y], [x, 432 + sin(u * PI) * 12]]); }
      path(g, lg(g, 0, 420, 0, 470, '#c99a5c', '#8a5c30'), 'M0 426 Q480 450 960 426 V470 Q480 496 0 470 Z'); for (let i = 0; i < 60; i++) { const x = i * 16.2; const y = 426 + sin((x / W) * PI) * 12; rect(g, i % 2 ? 'rgba(70,36,14,0.28)' : 'rgba(255,230,180,0.18)', x, y, 8, 44); } path(g, '#5d3a1e', 'M0 470 Q480 496 960 470 V480 Q480 506 0 480 Z');
      if (k.sign) board(g, k.sign, 140, 236, 130, 34, '#f4e2b8', '#4a2a14', '#8a5c34', 15); if (k.extra) for (let i = 0; i < 16; i++) tuft(g, i < 8 ? i * 16 : 840 + (i - 8) * 16, 420, 0.7, 'green', i);
    },
    live(ctx, k) { const s = sin(k.t * 1.1) * 1.5; ctx.strokeStyle = k.shade('#4a3438'); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 392); ctx.quadraticCurveTo(480, 420 + s * 2, 960, 392); ctx.stroke(); k.tree('small', 50, 388, 1); k.tree('small', 916, 384, 1); gulls(ctx, k, 7, 110); fireflies(ctx, k); },
  },

  'pahari-gram': {
    sun: [720, 88],
    far(g) { hills(g, 320, 150, ['#a4c6cc', '#7cae9c', '#5c9a78', '#468a5e'], 41, 210); const r = rng(3); for (let j = 0; j < 7; j++) { g.strokeStyle = 'rgba(230,240,150,0.4)'; g.lineWidth = 3; g.beginPath(); g.moveTo(480, 300 + j * 11); g.quadraticCurveTo(700, 270 + j * 13 + r() * 4, 960, 306 + j * 11); g.stroke(); } },
    near(g, k) {
      path(g, lg(g, 0, 372, 0, H, '#9ccb62', '#5f9f4a', '#38783a'), 'M0 384 Q240 362 480 380 T960 370 V540 H0 Z'); inside(g, 'M0 384 Q240 362 480 380 T960 370 V540 H0 Z', () => paintGround(g, 372, 'grass', 'day'));
      stiltHut(g, 160, 420, 1.06); stiltHut(g, 430, 402, 0.8, '#a87440'); stiltHut(g, 790, 422, 1.08, '#b07a44'); dirtRoad(g, 456, 516, 12, ['#d59a66', '#ae6c3a']);
      if (k.extra) { clothesline(g, 530, 430, 130, [[0.06, 34, 48, '#8a1f3a', '#f2c14e'], [0.37, 34, 54, '#1f4a7a', '#e8e2d2'], [0.68, 32, 46, '#1c1c26', '#e0453c']]); [[326, 440, 1], [300, 446, 0.8]].forEach(([x, y, s]) => { path(g, lg(g, x - 20 * s, 0, x + 20 * s, 0, '#8a5c2c', '#d8a85c'), `M${x - 20 * s} ${y - 40 * s} h${40 * s} L${x + 13 * s} ${y} h${-26 * s} Z`); for (let i = 0; i < 4; i++) line(g, 'rgba(70,36,8,0.4)', 1.2, [[x - 18 * s, y - 34 * s + i * 9 * s], [x + 18 * s, y - 34 * s + i * 9 * s]]); leaves(g, [[x, y - 44 * s, 14 * s]], 'green', x, 40); }); [[610, 448], [636, 452]].forEach(([x, y]) => { oval(g, '#f0922c', x, y - 9, 12, 10); oval(g, 'rgba(120,50,0,0.3)', x, y - 9, 4, 10); }); }
      signpost(g, 590, 436, k.sign);
    },
    live(ctx, k) { k.tree('banana', 310, 404, 0.9); k.tree('banana', 660, 408, 0.9); k.tree('small', 936, 398, 1.1); beast(ctx, k, 'goat', 520, 488, 0.7); bird(ctx, 250, 498, 0.9, k.t); for (let i = 0; i < 5; i++) puff(ctx, ((i * 260 + k.t * 5) % 1260) - 140, 250 + (i % 2) * 30, 0.7, 'rgba(255,255,255,0.28)', 'rgba(220,232,240,0.16)'); fireflies(ctx, k); },
  },

  'shiter-sokal': {
    sun: [690, 150],
    far(g) { paintBackdrop(g, 310, 'day'); treeline(g, 322, 54, 'far', 51); rect(g, lg(g, 0, 200, 0, 360, 'rgba(255,250,240,0)', 'rgba(255,250,240,0.8)'), 0, 200, W, 170); mudHouse(g, 600, 356, 0.58, { roof: 'thatch' }); mudHouse(g, 150, 348, 0.46); rect(g, lg(g, 0, 250, 0, 372, 'rgba(255,250,240,0)', 'rgba(255,250,240,0.5)'), 0, 250, W, 130); },
    near(g, k) {
      grass(g, 370, H, ['#e6ecd0', '#a4c286', '#5f8c58']); const r = rng(21); for (let i = 0; i < 520; i++) oval(g, 'rgba(255,255,255,0.75)', r() * W, 378 + r() * 160, 1.2, 1.2); dirtRoad(g, 454, 512, 12, ['#dcc6a0', '#b9986c']);
      if (k.extra) { haystack(g, 860, 420, 1.1); fence(g, 20, 300, 420, 32); [[60, 404], [110, 398], [176, 402], [240, 398]].forEach(([x, y], i) => { leaves(g, [[x, y, 17]], 'green', i, 46); for (let p = 0; p < 6; p++) oval(g, ['#f4c8e8', '#b48ae0', '#ffffff'][p % 3], x + cos(p) * 10, y + sin(p) * 9, 4, 3.4); }); g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 0.9; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(310, 388, 4 + i * 5, 3 + i * 4, 0, 0, TAU); g.stroke(); } for (let i = 0; i < 8; i++) line(g, 'rgba(255,255,255,0.75)', 0.9, [[310, 388], [310 + cos(i * 0.785) * 32, 388 + sin(i * 0.785) * 25]]); shadow(g, 700, 446, 40, 7); rect(g, '#8a5a3c', 664, 424, 72, 22, 6); path(g, '#3a3d48', 'M668 424 Q700 404 732 424 Z'); oval(g, '#fff6e6', 700, 417, 20, 5); [[756, 440], [772, 444]].forEach(([x, y]) => oval(g, '#fff6e6', x, y, 13, 5)); }
      if (k.furn) bench(g, 480, 446); signpost(g, 390, 434, k.sign);
    },
    live(ctx, k) { k.tree('palm', 40, 398, 1.1); campfire(ctx, 590, 462, k.t, 0.8); for (let i = 0; i < 6; i++) { ctx.fillStyle = k.night ? 'rgba(150,166,210,0.13)' : 'rgba(255,252,244,0.24)'; ctx.beginPath(); ctx.ellipse(((i * 230 + k.t * 9) % 1400) - 220, 340 + (i % 3) * 34, 220, 22, 0, 0, TAU); ctx.fill(); } if (k.extra) smoke(ctx, 700, 404, k.t, 4); gulls(ctx, k, 3, 130); },
  },

  'borshar-math': {
    sun: [300, 96],
    far(g) { paintBackdrop(g, 296, 'day'); treeline(g, 308, 50, 'far', 61); water(g, 304, H, ['#b6ccc8', '#7fa6a4', '#54807e']); [[60, 340, 200], [420, 332, 160], [700, 350, 240]].forEach(([x, y, w]) => { path(g, '#6fae54', `M${x} ${y} Q${x + w / 2} ${y - 9} ${x + w} ${y} Q${x + w / 2} ${y + 7} ${x} ${y} Z`); }); mudHouse(g, 740, 348, 0.44); crops(366, 410, 5, 0.4, 0.8, 26, (x, y, s, n) => { for (let i = -2; i < 3; i++) line(g, ['#5f9f48', '#86c05c', '#44843c'][(n + i + 2) % 3], 1.8 * s, [[x + i * 2, y], [x + i * 6 * s, y - (22 + (n % 3) * 5) * s]]); }); },
    mid(ctx, k) { paintRipples(ctx, 310, 120, k.tod, k.t); for (let i = 0; i < 16; i++) { const u = (k.t * 0.8 + i * 0.13) % 1; ctx.strokeStyle = `rgba(255,255,255,${0.5 * (1 - u)})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse((i * 173 + 40) % W, 320 + ((i * 53) % 96), 3 + u * 13, 1 + u * 3.6, 0, 0, TAU); ctx.stroke(); } },
    near(g, k) {
      path(g, lg(g, 0, 418, 0, H, '#8fb85c', '#5a8c48', '#366a3a'), 'M0 430 Q240 412 480 424 T960 418 V540 H0 Z'); inside(g, 'M0 430 Q240 412 480 424 T960 418 V540 H0 Z', () => { paintGround(g, 420, 'grass', 'day'); }); dirtRoad(g, 466, 516, 10, ['#a8845a', '#7c5c38']); [[260, 492, 70], [610, 500, 90], [820, 488, 50]].forEach(([x, y, w]) => { oval(g, '#6d4f30', x, y, w, 9); oval(g, '#9fc0c4', x, y, w - 5, 7); oval(g, 'rgba(255,255,255,0.35)', x - w * 0.2, y - 2, w * 0.4, 2); });
      if (k.extra) { const r = rng(9); for (let i = 0; i < 16; i++) { const x = 560 + r() * 380; const y = 380 + r() * 26; for (let p = 0; p < 7; p++) path(g, p % 2 ? '#ffffff' : '#ffc4dc', `M${x} ${y} q${(p - 3) * 4} -12 ${(p - 3) * 6} -14 q${-(p - 3) * 1} 9 ${-(p - 3) * 6} 14 Z`); oval(g, '#3f8a4a', x, y + 2, 13, 3.4); } line(g, '#8a6434', 4, [[150, 446], [150, 350]], [[150, 372], [196, 372]]); path(g, '#3f7f9c', 'M108 372 Q150 320 194 372 Q182 364 172 372 Q162 364 150 372 Q140 364 130 372 Q120 364 108 372 Z'); }
      if (k.furn) nouka(g, 360, 440, 0.6, '#4a3424', false); signpost(g, 480, 446, k.sign);
    },
    live(ctx, k) { bird(ctx, 620, 384 + sin(k.t) * 1.4, 0.8, k.t, 'duck'); bird(ctx, 666, 392 + sin(k.t + 1) * 1.4, 0.7, k.t + 1, 'duck'); k.tree('banana', 40, 440, 1.1); k.tree('palm', 920, 424, 1.1, -1); beast(ctx, k, 'frog', 720, 500, 0.7); heron(ctx, 260, 352, 0.6); fireflies(ctx, k); },
  },

  agneogiri: {
    sun: [180, 110],
    spooky: true,
    far(g) {
      rect(g, lg(g, 0, 120, 0, 380, 'rgba(120,30,20,0)', 'rgba(255,110,50,0.5)'), 0, 120, W, 270); hills(g, 340, 90, ['#6a4a58', '#4f3644'], 51, 260);
      path(g, lg(g, 0, 90, 0, 390, '#5a3c44', '#2a1c26'), 'M190 392 Q380 250 442 104 L470 118 L500 108 L530 118 L556 102 Q620 250 820 392 Z'); path(g, 'rgba(255,190,150,0.13)', 'M500 108 L530 118 L556 102 Q620 250 820 392 L640 392 Q540 260 500 108 Z'); const r = rng(6); for (let i = 0; i < 40; i++) { const u = r(); line(g, 'rgba(20,8,16,0.35)', 2, [[500 + (r() - 0.5) * (80 + u * 420), 140 + u * 230], [500 + (r() - 0.5) * (80 + u * 420), 160 + u * 230]]); }
      [['#ff5a1c', 15], ['#ffb02c', 8], ['#fff0a0', 3]].forEach(([c, w]) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; [[[486, 116], [470, 180], [500, 236], [440, 310], [452, 392]], [[518, 118], [540, 190], [526, 250], [600, 330], [620, 392]]].forEach((p) => { g.beginPath(); p.forEach(([x, y]) => g.lineTo(x, y)); g.stroke(); }); });
    },
    near(g, k) {
      ground(g, 388, ['#4f3a40', '#2c2028'], 'dirt'); rect(g, 'rgba(40,20,30,0.55)', 0, 388, W, 152); path(g, lg(g, 0, 388, 0, 452, '#ff7a24', '#ffb02c', '#ff5a1c'), 'M420 388 H640 Q700 412 860 418 L960 424 V444 Q760 440 620 430 Q430 424 250 440 L0 452 V430 Q260 420 420 388 Z');
      for (let i = 0; i < 18; i++) { const x = (i * 57 + 20) % W; const y = 424 + ((i * 7) % 16); path(g, '#3a2830', `M${x - 15} ${y} q15 -9 30 0 q-15 8 -30 0 Z`); } const r = rng(15); g.lineCap = 'round'; for (let i = 0; i < 16; i++) { const x = r() * W; const y = 468 + r() * 60; line(g, '#ff8a2c', 2.4, [[x, y], [x + 22, y + 7], [x + 44, y + 1], [x + 66, y + 9]]); }
      [[80, 424, 120, 90], [880, 420, 130, 100], [770, 410, 60, 40], [200, 414, 70, 46]].forEach(([x, y, w, h], i) => rock(g, x, y, w, h, 70 + i, ['#7a5a5c', '#4a343c', '#281a22'])); if (k.extra) [[320, 460, 84, 46], [620, 464, 70, 34]].forEach(([x, y, w, h], i) => rock(g, x, y, w, h, 80 + i, ['#6d5054', '#42303a', '#221820'])); signpost(g, 480, 470, k.sign);
    },
    lights(g, k) { glow(g, 500, 420, 420, '255,120,40', k.night ? 0.5 : 0.25); },
    live(ctx, k) {
      glow(ctx, 500, 108, 130 + sin(k.t * 3) * 8, '255,140,50', 0.75); for (let i = 0; i < 34; i++) { const u = (k.t * 0.42 + i * 0.0294 * 5) % 1; const v = (((i * 61) % 100) / 50 - 1) * 180; oval(ctx, u < 0.5 ? '#ffe27a' : '#ff6a24', 500 + v * u, 106 - 190 * u * (1 - u * 0.9) * (0.6 + (i % 4) * 0.14) + 150 * u * u, 3.2 * (1 - u * 0.6), 3.2 * (1 - u * 0.6)); }
      for (let i = 0; i < 9; i++) { const u = (k.t * 0.09 + i / 9) % 1; oval(ctx, `rgba(70,50,62,${0.5 * (1 - u)})`, 500 + sin(i * 2 + u * 3) * 40 + u * 120, 96 - u * 110, 26 + u * 64, 20 + u * 44); } for (let i = 0; i < 12; i++) { const u = (k.t * 0.3 + i * 0.17) % 1; oval(ctx, `rgba(255,170,70,${1 - u})`, (i * 83 + sin(k.t + i) * 14) % W, 430 - u * 90, 1.9, 1.9); } for (let i = 0; i < 6; i++) { const u = (k.t * 0.6 + i * 0.31) % 1; ring(ctx, `rgba(255,236,150,${1 - u})`, 2, 300 + i * 80, 430 + (i % 2) * 5, 2 + u * 7); }
    },
  },
};

/** The smith's hearth. */
function bricks2(g) {
  shadow(g, 268, 420, 66, 9);
  rect(g, lg(g, 0, 350, 0, 418, '#9a4f38', '#5d2c20'), 210, 352, 116, 66, 3);
  for (let j = 0; j < 7; j++) for (let i = 0; i < 6; i++) rect(g, (i + j) % 2 ? 'rgba(255,200,160,0.16)' : 'rgba(40,8,8,0.18)', 210 + i * 20 - (j % 2) * 6 + 6, 352 + j * 9.4, 18, 8);
  path(g, lg(g, 0, 150, 0, 330, '#4a3a38', '#6d5450'), 'M252 210 h34 V296 L318 326 H220 L252 296 Z');
  rect(g, '#1c1014', 224, 344, 88, 10, 2);
  poly(g, '#7a4a2c', [[326, 366], [392, 344], [392, 400], [326, 386]]);
  [340, 356, 372].forEach((x) => line(g, 'rgba(30,10,8,0.4)', 2.4, [[x, 360], [x, 392]]));
  rect(g, '#a87440', 390, 340, 8, 64, 2);
}
