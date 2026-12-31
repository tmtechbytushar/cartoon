// Third set of outdoor scenes. Same parts as scenesOutdoor.js.

import { paintBackdrop, paintGround, paintRipples, rng } from './sceneArt.js';
import {
  W, H, lg, glow, rect, poly, line, oval, path, shadow, text, board, leaves, treeline, tuft, potted, mudHouse, mudHouseLamps,
  facade, facadeLamps, streetLamp, streetLampLight, bunting, fairyLights, bird, smoke, sailBoat,
} from './sceneKit.js';
import { drawProBench } from './furniture.js';
import {
  grass, dirtRoad, water, sunGlitter, fence, signpost, flowers, gulls, butterflies, fireflies, heron, skyline, skylineLamps, tent,
  nearPavement,
} from './scenesOutdoor.js';
import { windCrop } from './sceneLife.js';

const TAU = Math.PI * 2;
const { sin, cos, PI } = Math;

const inside = (g, d, draw) => {
  g.save();
  g.clip(new Path2D(d));
  draw();
  g.restore();
};
const ring = (g, c, w, x, y, r, a = 0, b = TAU) => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.beginPath();
  g.arc(x, y, r, a, b);
  g.stroke();
};
/** Ground from y down to the bottom. */
function ground(g, y, cols, kind) {
  rect(g, lg(g, 0, y, 0, H, ...cols), 0, y, W, H - y);
  if (kind) paintGround(g, y, kind, 'day');
}
function rock(g, x, y, w, h, seed, col = ['#a7a59f', '#77766f', '#4c4c4a']) {
  const r = rng(seed);
  const pts = [[-0.5, 0], [-0.47, -0.4 - r() * 0.2], [-0.25, -0.8 - r() * 0.16], [0.08, -1], [0.34, -0.74 - r() * 0.16], [0.49, -0.34], [0.5, 0]].map(([a, b]) => [x + a * w, y + b * h]);
  shadow(g, x, y, w * 0.56, h * 0.1);
  poly(g, lg(g, x - w / 2, y - h, x + w / 2, y, ...col), pts);
  poly(g, 'rgba(255,255,255,0.18)', [pts[1], pts[2], pts[3], [x - w * 0.06, y - h * 0.62], [x - w * 0.3, y - h * 0.4]]);
}
const tiles = (g, x, y, w, h, sx, sy, c) => {
  g.fillStyle = c;
  for (let i = sx; i < w; i += sx) g.fillRect(x + i, y, 1.5, h);
  for (let j = sy; j < h; j += sy) g.fillRect(x, y + j, w, 1.5);
};
/** Rounded arch opening. */
const arch = (g, c, x, y, w, h) => path(g, c, `M${x - w / 2} ${y} V${y - h + w / 2} Q${x - w / 2} ${y - h + w * 0.12} ${x} ${y - h} Q${x + w / 2} ${y - h + w * 0.12} ${x + w / 2} ${y - h + w / 2} V${y} Z`);
const glass = (g, x, y, w, h, c = ['#7fb6d4', '#cfe8f2']) => {
  rect(g, lg(g, 0, y, 0, y + h, ...c), x, y, w, h);
  poly(g, 'rgba(255,255,255,0.35)', [[x + w * 0.1, y + h], [x + w * 0.5, y], [x + w * 0.7, y], [x + w * 0.3, y + h]]);
};
const bench = (g, x, y, w = 130) => drawProBench(g, x, y, w, { hasBackrest: false, woodMain: '#8a5a34', woodLight: '#b77f4c' });

/** Fireworks-free sparkle used in the fairy scenes. */
function sparkles(ctx, k, n, y0, y1, c = '255,240,170') {
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, sin(k.t * 1.7 + i * 2.3));
    glow(ctx, (i * 173 + 40) % W, y0 + ((i * 67) % (y1 - y0)), 9, c, a * 0.9);
  }
}

export const OUTDOOR3 = {
  'shorshe-khet': {
    sun: [720, 84],
    far(g) {
      paintBackdrop(g, 306, 'day');
      treeline(g, 316, 46, 'far', 61);
      rect(g, '#9cb84a', 0, 312, W, 14);
      mudHouse(g, 120, 324, 0.36, { roof: 'thatch' });
      mudHouse(g, 700, 324, 0.32);
      treeline(g, 326, 24, 'deep', 64, 300, 660);
      rect(g, lg(g, 0, 318, 0, 410, '#e6d23c', '#f7d420', '#d9a916'), 0, 322, W, 90);
      const r = rng(5);
      for (let i = 0; i < 1500; i++) {
        const u = r() ** 0.7;
        oval(g, ['#fff27a', '#ffd91c', '#c99a14', '#8fb03c'][i % 4], r() * W, 324 + u * 84, 1 + u * 2.6, 0.8 + u * 1.8);
      }
    },
    near(g, k) {
      ground(g, 396, ['#c9a06a', '#a87a48'], 'dirt');
      path(g, '#7d9a3a', 'M0 386 Q240 398 480 392 T960 388 V410 Q700 418 480 408 T0 412 Z');
      const r = rng(8);
      for (let i = 0; i < 150; i++) {
        const x = r() * W;
        const h = 22 + r() * 34;
        line(g, '#6f9a38', 1.8, [[x, 408], [x + r() * 8 - 4, 408 - h]]);
        for (let j = 0; j < 6; j++) oval(g, j % 2 ? '#ffe23c' : '#f7c815', x + r() * 14 - 7, 406 - h + r() * 14, 3.4, 2.8);
      }
      flowers(g, 512, 536, 22, 4);
      if (k.furn) bench(g, 800, 428);
      signpost(g, 640, 424, k.sign);
      if (k.extra) {
        // Bee boxes
        [150, 204, 258].forEach((x, i) => {
          shadow(g, x, 424, 24, 5);
          rect(g, ['#4f9ac0', '#e8a03c', '#6fae5c'][i], x - 20, 392, 40, 30, 2);
          rect(g, '#f4ead2', x - 23, 387, 46, 7, 2);
          rect(g, '#2a1c14', x - 8, 414, 16, 4, 2);
        });
      }
    },
    live(ctx, k) {
      windCrop(ctx, k, [[400, 0.9, 21], [411, 1.05, 27]], [[118, 292], [590, 690]], ['#ffe23c', '#f7c815'], ['#6f9a38', '#86ad48']);
      k.tree('palm', 892, 402, 1.24, -1);
      k.tree('palm', 46, 400, 1.1);
      if (k.extra && !k.night)
        for (let i = 0; i < 9; i++) oval(ctx, '#4a3210', 204 + sin(k.t * (2 + i * 0.2) + i) * 74, 372 + cos(k.t * (2.6 + i * 0.1) + i * 2) * 26, 2.2, 1.6);
      gulls(ctx, k, 5, 120);
      butterflies(ctx, k, 380);
      fireflies(ctx, k);
    },
  },

  'aam-bagan': {
    sun: [600, 80],
    far(g) {
      paintBackdrop(g, 320, 'day', false);
      treeline(g, 330, 130, 'far', 71);
      grass(g, 330, H);
    },
    near(g, k) {
      grass(g, 344, H, ['#a3d368', '#66b053', '#37803e']);
      paintGround(g, 380, 'grass', 'day');
      for (let i = 0; i < 9; i++) oval(g, 'rgba(24,60,30,0.2)', 60 + i * 110, 404 + (i % 3) * 20, 84, 13);
      dirtRoad(g, 452, 512);
      if (k.extra) {
        // Baskets of mangoes and a ladder
        line(g, '#a87a48', 5, [[602, 416], [628, 214]], [[632, 416], [650, 214]]);
        for (let i = 0; i < 8; i++) line(g, '#c99a5c', 4, [[605 + i * 3, 396 - i * 24], [635 + i * 2.2, 396 - i * 24]]);
        [[410, 1], [474, 0.8]].forEach(([x, s]) => {
          shadow(g, x, 430, 36 * s, 6);
          for (let i = 0; i < 9; i++) oval(g, ['#f7b52c', '#a9c43c', '#f08a34'][i % 3], x + ((i % 5) - 2) * 11 * s, 398 - Math.floor(i / 5) * 9 * s + (1 - s) * 18, 8 * s, 6.6 * s, 0.4);
          path(g, lg(g, 0, 396, 0, 432, '#d9a860', '#94652e'), `M${x - 34 * s} ${430 - 32 * s} L${x + 34 * s} ${430 - 32 * s} L${x + 26 * s} 430 L${x - 26 * s} 430 Z`);
          for (let j = 1; j < 4; j++) line(g, 'rgba(90,50,14,0.4)', 1.4, [[x - 32 * s, 430 - j * 8 * s], [x + 32 * s, 430 - j * 8 * s]]);
        });
      }
      if (k.furn) bench(g, 836, 434);
      signpost(g, 720, 420, k.sign);
      flowers(g, 516, 536, 18, 7);
    },
    live(ctx, k) {
      const mango = (x, y, s) => {
        k.tree('big', x, y, s);
        [[-70, -160], [-46, -130], [-20, -170], [18, -140], [44, -168], [70, -138], [2, -118]].forEach(([a, b], i) => {
          const w = sin(k.t * 1.6 + i) * 2;
          line(ctx, k.shade('#4a6a2a'), 1.4, [[x + a * s, y + b * s], [x + a * s + w, y + (b + 14) * s]]);
          oval(ctx, k.shade(i % 3 ? '#f2b430' : '#a9c43c'), x + a * s + w, y + (b + 20) * s, 5 * s, 7 * s, 0.2);
        });
      };
      mango(300, 382, 0.8);
      mango(780, 384, 0.86);
      mango(96, 408, 1.24);
      mango(620, 404, 1.16);
      butterflies(ctx, k, 390);
      fireflies(ctx, k, 26);
    },
  },

  kashbon: {
    sun: [260, 92],
    far(g) {
      paintBackdrop(g, 292, 'day');
      treeline(g, 300, 30, 'far', 81);
      water(g, 300, 380, ['#b5e0ea', '#5fb0cc', '#3a8aac']);
      path(g, '#e2d3a4', 'M560 326 Q760 312 960 322 L960 342 Q760 346 560 326 Z');
    },
    mid(ctx, k) {
      sunGlitter(ctx, k, 304, 60);
      paintRipples(ctx, 304, 70, k.tod, k.t);
      sailBoat(ctx, 130 + ((k.t * 8) % 760), 336, 0.6, k.t, '#f4a63c');
    },
    near(g, k) {
      ground(g, 384, ['#e6d6a4', '#c9b074'], 'sand');
      path(g, '#9fb45c', 'M0 372 Q200 384 480 376 T960 372 V396 H0 Z');
      if (k.furn) bench(g, 480, 424);
      signpost(g, 690, 420, k.sign);
    },
    live(ctx, k) {
      // Tall grass with white plumes that bends in the wind
      const c = k.shade;
      const plume = (x, y, h, i) => {
        const b = (sin(k.t * 1.5 + x * 0.012) * 0.6 + sin(k.t * 2.7 + i) * 0.2) * h * 0.13 + h * 0.08;
        ctx.strokeStyle = c(i % 2 ? '#8fa04c' : '#6f8a3c');
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x, y - h * 0.6, x + b, y - h);
        ctx.stroke();
        ctx.fillStyle = c(i % 3 ? '#fbf8ee' : '#e6dfcc');
        ctx.beginPath();
        ctx.ellipse(x + b * 1.4, y - h - 10, 5.4, 21, 0.18 + b * 0.012, 0, TAU);
        ctx.fill();
      };
      for (let i = 0; i < 64; i++) plume(i * 15.2 + ((i * 7) % 9), 396, 56 + ((i * 37) % 50), i);
      for (let i = 0; i < 24; i++) plume((i < 12 ? 0 : 800) + (i % 12) * 14, 424, 96 + ((i * 29) % 54), i + 3);
      gulls(ctx, k, 8, 120);
      butterflies(ctx, k, 390);
      fireflies(ctx, k);
    },
  },

  'padma-char': {
    sun: [480, 150],
    far(g) {
      paintBackdrop(g, 280, 'day', false);
      treeline(g, 284, 12, 'far', 91);
      water(g, 282, 420, ['#c8e6ea', '#79bccb', '#3f8fae']);
    },
    mid(ctx, k) {
      sunGlitter(ctx, k, 284, 100);
      paintRipples(ctx, 284, 110, k.tod, k.t);
      sailBoat(ctx, 700 - ((k.t * 6) % 820), 312, 0.44, k.t, '#e8603f');
      sailBoat(ctx, 100 + ((k.t * 10) % 900), 340, 0.78, k.t + 2, '#3f8fc0');
    },
    near(g, k) {
      const bank = 'M0 384 Q240 362 430 384 T960 376 V540 H0 Z';
      path(g, 'rgba(255,255,255,0.5)', 'M0 378 Q240 356 430 378 T960 370 V390 H0 Z');
      path(g, lg(g, 0, 366, 0, H, '#f3e4b8', '#dcc387', '#c2a263'), bank);
      inside(g, bank, () => {
        paintGround(g, 384, 'sand', 'day');
        for (let i = 0; i < 9; i++) line(g, 'rgba(160,120,60,0.2)', 2, [[0, 408 + i * 15], [240, 402 + i * 15], [520, 410 + i * 15], [960, 402 + i * 15]]);
      });
      if (k.extra) {
        // Hut of straw, drying nets
        path(g, lg(g, 0, 300, 0, 414, '#dcb562', '#94702e'), 'M640 414 L700 306 L812 306 L874 414 Z');
        for (let i = 0; i < 20; i++) line(g, 'rgba(90,60,14,0.32)', 1.5, [[702 + i * 5.6, 308], [644 + i * 12, 413]]);
        path(g, '#3a2614', 'M738 414 V362 Q758 340 778 362 V414 Z');
        line(g, '#8a6434', 5, [[420, 414], [420, 322]], [[572, 414], [572, 322]]);
        g.globalAlpha = 0.6;
        for (let i = 0; i < 16; i++) line(g, '#2f7f7a', 1.2, [[420 + i * 9.6, 330 + sin((i / 15) * PI) * 12], [430 + i * 8.6, 400]]);
        for (let i = 0; i < 7; i++) line(g, '#2f7f7a', 1.2, [[424, 334 + i * 10], [496, 346 + i * 10], [568, 334 + i * 10]]);
        g.globalAlpha = 1;
      }
      for (let x = 10; x < W; x += 74) tuft(g, x, 394 + (x % 3) * 4, 0.6, 'dry', x);
      signpost(g, 330, 418, k.sign);
      if (k.furn) bench(g, 180, 430);
    },
    live(ctx, k) {
      if (k.wild && !k.night) [[80, 402, 0.8], [116, 408, 0.66], [600, 398, 0.6]].forEach((a) => heron(ctx, ...a));
      gulls(ctx, k, 8, 110);
    },
  },

  'bonya-gram': {
    sun: [180, 90],
    far(g) {
      paintBackdrop(g, 288, 'day', false);
      treeline(g, 296, 70, 'far', 101);
      water(g, 296, H, ['#c5c9a8', '#9a9a74', '#75724f']);
    },
    mid(ctx, k) {
      paintRipples(ctx, 300, 130, k.tod, k.t);
    },
    near(g, k) {
      // Houses standing in the water
      [[60, 372, 0.86, 'tin'], [610, 366, 0.8, 'thatch']].forEach(([x, y, s, roof], i) => {
        mudHouse(g, x, y + 44, s, { roof, wall: i ? '#c08d5e' : '#d2a06e' });
        rect(g, lg(g, 0, y - 6, 0, y + 60, 'rgba(154,154,116,0.72)', '#928f69'), x - 60, y - 6, 420 * s + 60, 64);
        for (let j = 0; j < 5; j++) rect(g, 'rgba(255,255,235,0.3)', x - 20 + j * 62, y - 4 + (j % 2) * 9, 44, 2, 1);
      });
      // Raised earth road where people stand
      const bank = 'M0 412 Q240 398 480 404 T960 400 V540 H0 Z';
      path(g, '#6d5530', 'M0 404 Q240 390 480 396 T960 392 V420 H0 Z');
      path(g, lg(g, 0, 398, 0, H, '#c9a878', '#a07a4c'), bank);
      inside(g, bank, () => {
        paintGround(g, 400, 'mud', 'day');
        [[210, 456, 70], [560, 480, 90], [820, 446, 60]].forEach(([x, y, r]) => {
          oval(g, 'rgba(110,120,100,0.7)', x, y, r, 8);
          oval(g, 'rgba(230,240,230,0.35)', x - 10, y - 2, r * 0.6, 3);
        });
      });
      for (let i = 0; i < 12; i++) {
        const x = 380 + (i % 6) * 34 + (i > 5 ? 16 : 0);
        path(g, lg(g, 0, 380, 0, 412, '#e8dcb8', '#b3a070'), `M${x} ${410 - (i > 5 ? 15 : 0)} q-3 -16 8 -16 h20 q10 0 7 16 Z`);
      }
      signpost(g, 860, 416, k.sign);
      if (k.furn) bench(g, 700, 430);
    },
    lights(g, k) {
      if (k.night) { mudHouseLamps(g, 60, 416, 0.86); mudHouseLamps(g, 610, 410, 0.8); }
    },
    live(ctx, k) {
      k.tree('banana', 372, 392, 0.9);
      k.tree('palm', 566, 390, 1.2);
      k.tree('big', 936, 404, 1.02, -1);
      const c = k.shade;
      // Banana raft and floating pots
      const x = 440 + sin(k.t * 0.3) * 30;
      const y = 372 + sin(k.t * 1.3) * 2;
      for (let i = 0; i < 4; i++) rect(ctx, c(i % 2 ? '#a9c06c' : '#8aa552'), x - 60, y - 8 + i * 5, 120, 6, 3);
      rect(ctx, c('#c2553c'), x - 20, y - 34, 40, 26, 3);
      rect(ctx, c('#e8b04c'), x - 14, y - 46, 28, 13, 3);
      gulls(ctx, k, 5, 120);
    },
  },

  'shapla-bil': {
    sun: [640, 88],
    far(g) {
      paintBackdrop(g, 286, 'day');
      treeline(g, 292, 40, 'far', 111);
      water(g, 292, 440, ['#bfe4de', '#58a8a4', '#236e74']);
    },
    mid(ctx, k) {
      sunGlitter(ctx, k, 296, 100);
      paintRipples(ctx, 300, 110, k.tod, k.t);
      const c = k.shade;
      for (let i = 0; i < 44; i++) {
        const u = (i % 11) / 10;
        const row = Math.floor(i / 11);
        const s = 0.5 + row * 0.24;
        const x = u * 1000 - 20 + ((i * 53) % 46);
        const y = 312 + row * 24 + ((i * 31) % 12) + sin(k.t * 1.1 + i) * 1.2;
        oval(ctx, c(i % 2 ? '#3f8f55' : '#57a862'), x, y, 26 * s, 7 * s);
        poly(ctx, c('#2f8088'), [[x, y], [x + 26 * s, y - 3 * s], [x + 26 * s, y + 2 * s]]);
        if (i % 3 === 0) {
          line(ctx, c('#7a4a5a'), 2 * s, [[x, y], [x + 2, y - 15 * s]]);
          [-10, -5, 0, 5, 10].forEach((d, j) => oval(ctx, c(j % 2 ? '#ffd9e6' : ['#f0608e', '#fdf6fa', '#e8407a'][(i / 3) % 3 | 0]), x + 2 + d * s, y - (22 - Math.abs(d) * 0.5) * s, 4 * s, 11 * s, d * 0.07));
          oval(ctx, c('#ffd23c'), x + 2, y - 17 * s, 4 * s, 3 * s);
        }
      }
      sailBoat(ctx, 700 + sin(k.t * 0.2) * 60, 368, 1, k.t, null);
    },
    near(g, k) {
      const bank = 'M0 402 Q240 414 480 406 T960 398 V540 H0 Z';
      path(g, '#5d5a30', 'M0 394 Q240 406 480 398 T960 390 V420 H0 Z');
      path(g, lg(g, 0, 398, 0, H, '#a5d56c', '#5fa84f', '#2f7a3c'), bank);
      inside(g, bank, () => {
        paintGround(g, 398, 'grass', 'day');
        path(g, '#d8b07c', 'M0 462 Q480 438 960 466 V506 Q480 484 0 504 Z');
      });
      if (k.furn) bench(g, 200, 428);
      signpost(g, 420, 424, k.sign);
      flowers(g, 514, 536, 20, 41);
    },
    live(ctx, k) {
      k.tree('palm', 74, 408, 1.3);
      k.tree('banana', 900, 404, 1);
      if (k.wild && !k.night) heron(ctx, 560, 404, 0.9);
      butterflies(ctx, k, 380);
      fireflies(ctx, k, 26);
    },
  },

  stadium: {
    sun: [760, 60],
    far(g) {
      // Stand full of people
      path(g, '#8a94a8', 'M0 150 Q480 70 960 150 V330 H0 Z');
      const r = rng(4);
      for (let row = 0; row < 15; row++)
        for (let i = 0; i < 84; i++) {
          const x = i * 11.6 + (row % 2) * 5.6;
          const y = 158 + row * 11 - sin((x / W) * PI) * 58 * (1 - row / 20);
          oval(g, ['#c8342f', '#0f7a4a', '#f2c23c', '#f4f1ea', '#2f6fc0', '#e8803c'][Math.floor(r() * 6)], x, y + 5, 4.6, 4.6);
          oval(g, ['#8a5a3a', '#b57a4e', '#6a4228'][Math.floor(r() * 3)], x, y, 2.9);
        }
      path(g, '#e9edf3', 'M-10 146 Q480 62 970 146 L970 120 Q480 34 -10 120 Z');
      path(g, 'rgba(20,30,60,0.25)', 'M0 150 Q480 66 960 150 V164 Q480 82 0 164 Z');
      [[110, 40], [850, 40]].forEach(([x, y]) => {
        line(g, '#7d8794', 6, [[x, 130], [x, y]]);
        rect(g, '#4a5360', x - 38, y - 26, 76, 34, 3);
        for (let i = 0; i < 12; i++) oval(g, '#fff6d0', x - 30 + (i % 6) * 12, y - 18 + Math.floor(i / 6) * 15, 4.6);
      });
      rect(g, '#1c2536', 386, 104, 188, 92, 4);
      rect(g, '#2e8b57', 0, 322, W, 20);
    },
    near(g, k) {
      rect(g, '#16203a', 392, 110, 176, 80, 2);
      text(g, k.sign || 'বাংলাদেশ', 480, 132, 22, '#ffd35a', 160);
      text(g, '২৪৫/৬', 480, 166, 26, '#ffffff', 160);
      const ads = ['#c8234a', '#1f6fb8', '#0f7a4a', '#f2a72c', '#5a3fa0', '#d9562c'];
      ads.forEach((c, i) => {
        rect(g, lg(g, 0, 326, 0, 362, c, c), i * 160 + 2, 326, 156, 34, 2);
        rect(g, 'rgba(255,255,255,0.16)', i * 160 + 2, 326, 156, 12);
        text(g, ['চার! ছক্কা!', 'খেলা হবে', 'সাবাশ বাংলা', 'মধুর চা', 'সোনার দেশ', 'জয় আমাদের'][i], i * 160 + 80, 344, 17, '#ffffff', 130);
      });
      grass(g, 362, H, ['#7fcf5c', '#4fae4a', '#2f8a3e']);
      for (let i = 0; i < 6; i++) poly(g, 'rgba(255,255,230,0.09)', [[i * 170 + 40, 362], [i * 170 + 120, 362], [i * 210 - 20, 540], [i * 210 - 130, 540]]);
      path(g, 'rgba(255,255,255,0.85)', 'M0 384 Q480 370 960 384 V387 Q480 373 0 387 Z');
      poly(g, lg(g, 0, 396, 0, 520, '#e2c793', '#cba76c'), [[330, 398], [630, 398], [720, 516], [240, 516]]);
      line(g, '#ffffff', 2.4, [[312, 420], [648, 420]], [[262, 494], [698, 494]]);
      if (k.extra) [472, 480, 488].forEach((x) => { rect(g, lg(g, x - 2, 0, x + 2, 0, '#c98a4e', '#ffe0a8'), x - 2, 368, 4, 46, 1); });
      if (k.furn) drawProBench(g, 850, 418, 140, { hasBackrest: true, woodMain: '#2f6fc0', woodLight: '#6fa8e8' });
    },
    lights(g, k) {
      if (k.night) [[110, 34], [850, 34]].forEach(([x, y]) => { glow(g, x, y, 170, '240,246,255', 0.8); glow(g, 480, 420, 420, '230,240,220', 0.22); });
    },
    live(ctx, k) {
      for (let i = 0; i < 6; i++) {
        const x = 70 + i * 160;
        const y = 206 + sin(k.t * 5 + i) * 6;
        line(ctx, '#8a5a34', 2, [[x, y + 24], [x, y - 14]]);
        poly(ctx, k.shade(i % 2 ? '#0f7a4a' : '#c8342f'), [[x, y - 14], [x + 24, y - 12 + sin(k.t * 6 + i) * 3], [x + 24, y + 2 + sin(k.t * 6 + i) * 3], [x, y]]);
      }
    },
  },

  'shahid-minar': {
    sun: [480, 120],
    far(g) {
      paintBackdrop(g, 320, 'day', false);
      treeline(g, 352, 110, 'far', 121);
      treeline(g, 360, 50, 'deep', 124);
      rect(g, '#7fae60', 0, 352, W, 60);
    },
    near(g, k) {
      // Red disc behind the pillars
      oval(g, lg(g, 0, 90, 0, 290, '#e8323c', '#b01e2c'), 480, 196, 100);
      const col = (pts, w) => {
        g.strokeStyle = '#c9ccd2'; g.lineWidth = w + 3; g.lineJoin = 'miter'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
        g.strokeStyle = '#ffffff'; g.lineWidth = w; g.stroke();
      };
      [[250, 206, 46], [710, 206, 46], [332, 176, 54], [628, 176, 54]].forEach(([x, y, w]) => {
        col([[x - w / 2, 380], [x - w / 2, y], [x + w / 2, y], [x + w / 2, 380]], 9);
        for (let i = 1; i < 4; i++) rect(g, '#e8eaee', x - w / 2 + (i * w) / 4 - 1.5, y, 3, 380 - y);
      });
      col([[430, 380], [430, 176], [448, 118], [512, 118], [530, 176], [530, 380]], 11);
      for (let i = 1; i < 6; i++) { const x = 430 + i * 16.6; line(g, '#eceef1', 3.4, [[x, 380], [x, 178], [448 + i * 10.6, 120]]); }
      // Wide steps with a painted floor
      [[374, 640], [386, 720], [398, 800]].forEach(([y, w]) => { rect(g, '#f4ebe2', 480 - w / 2, y, w, 5); rect(g, '#c9b8ac', 480 - w / 2, y + 5, w, 9); });
      ground(g, 410, ['#d9705c', '#b04a3c'], 'tile');
      g.globalAlpha = 0.8;
      [[480, 70], [220, 44], [740, 44]].forEach(([x, r]) => {
        for (let i = 0; i < 12; i++) oval(g, i % 2 ? '#fff3dc' : '#ffd35a', x + cos((i * TAU) / 12) * r * 1.5, 476 + sin((i * TAU) / 12) * r * 0.36, r * 0.34, r * 0.12, (i * TAU) / 12 * 0.4);
        oval(g, '#ffffff', x, 476, r * 0.6, r * 0.16);
      });
      g.globalAlpha = 1;
      if (k.extra) {
        // Flower wreaths
        [[360, 372], [480, 368], [600, 372]].forEach(([x, y], n) => {
          for (let i = 0; i < 18; i++) oval(g, ['#f7a72c', '#e23c4c', '#fff6e6'][(i + n) % 3], x + cos((i * TAU) / 18) * 24, y + sin((i * TAU) / 18) * 24, 5.4);
          oval(g, '#2f7a45', x, y, 17);
          text(g, 'অমর ২১', x, y + 1, 10, '#ffffff', 32);
        });
        for (let i = 0; i < 60; i++) oval(g, ['#f7a72c', '#e23c4c', '#fff6e6'][i % 3], 300 + ((i * 47) % 360), 396 + ((i * 13) % 12), 3.6, 2.6);
      }
      signpost(g, 880, 424, k.sign);
    },
    lights(g, k) {
      if (k.night) { glow(g, 480, 210, 300, '255,240,220', 0.5); }
    },
    live(ctx, k) {
      k.tree('big', 60, 408, 1.14);
      k.tree('big', 910, 406, 1.1, -1);
      gulls(ctx, k, 6, 90);
    },
  },

  'smriti-soudho': {
    sun: [230, 86],
    far(g) {
      paintBackdrop(g, 318, 'day', false);
      treeline(g, 330, 66, 'far', 131);
      grass(g, 326, H);
      treeline(g, 338, 26, 'deep', 134, -20, 360);
      treeline(g, 338, 26, 'deep', 138, 600, 980);
    },
    near(g, k) {
      // Seven folded walls
      for (let i = 6; i >= 0; i--) {
        const u = i / 6;
        const w = 40 + u * 170;
        const top = 74 + (u ** 0.62) * 190;
        poly(g, lg(g, 480 - w, 0, 480, 0, i % 2 ? '#b9b4ae' : '#cdc8c1', '#e9e5de'), [[480 - w, 366], [480 - 3, top], [480, top], [480, 366]]);
        poly(g, lg(g, 480, 0, 480 + w, 0, '#a5a09a', i % 2 ? '#8b8782' : '#97928c'), [[480 + w, 366], [480 + 3, top], [480, top], [480, 366]]);
      }
      poly(g, '#4a4a52', [[470, 366], [480, 250], [490, 366]]);
      ground(g, 362, ['#7fc25c', '#4b9a48'], 'grass');
      // Long pool that mirrors the monument
      poly(g, '#d9d2c6', [[404, 366], [556, 366], [640, 432], [320, 432]]);
      poly(g, lg(g, 0, 370, 0, 428, '#a5d3e4', '#4a92b0'), [[412, 370], [548, 370], [626, 427], [334, 427]]);
      poly(g, 'rgba(210,206,200,0.5)', [[452, 370], [508, 370], [484, 422], [476, 422]]);
      ground(g, 436, ['#dc8a6c', '#b05c46'], 'tile');
      rect(g, '#f0d6c4', 0, 432, W, 6);
      [[160, 1], [250, 0.8], [710, 0.8], [800, 1]].forEach(([x, s], n) => {
        for (let i = 0; i < 13; i++) oval(g, ['#e8405a', '#ffc93c', '#f48fb0', '#ffffff'][n], x - 40 * s + i * 6.6 * s, 412 - (i % 3) * 6, 5 * s);
        rect(g, '#3f8a45', x - 44 * s, 412, 88 * s, 8, 4);
      });
      if (k.furn) { drawProBench(g, 116, 446, 130, { hasBackrest: true }); }
      signpost(g, 870, 448, k.sign);
    },
    lights(g, k) {
      if (k.night) glow(g, 480, 260, 260, '255,236,200', 0.5);
    },
    live(ctx, k) {
      k.tree('round', 60, 408, 1.1);
      k.tree('round', 900, 408, 1.1, -1);
      gulls(ctx, k, 8, 110);
      butterflies(ctx, k, 400);
      fireflies(ctx, k);
    },
  },

  mandir: {
    sun: [180, 84],
    far(g) {
      paintBackdrop(g, 320, 'day');
      treeline(g, 340, 92, 'far', 141);
      grass(g, 336, H);
    },
    near(g, k) {
      const spire = (x, y, w, h) => {
        path(g, lg(g, x - w / 2, 0, x + w / 2, 0, '#c9553c', '#e88a5c', '#a83c30'), `M${x - w / 2} ${y} Q${x - w * 0.46} ${y - h * 0.62} ${x} ${y - h} Q${x + w * 0.46} ${y - h * 0.62} ${x + w / 2} ${y} Z`);
        for (let i = 1; i < 7; i++) line(g, 'rgba(255,230,180,0.5)', 2, [[x - w * 0.5 * (1 - (i / 8) ** 1.7), y - (h * i) / 8], [x + w * 0.5 * (1 - (i / 8) ** 1.7), y - (h * i) / 8]]);
        oval(g, '#f2c14e', x, y - h - 2, 10, 6);
        line(g, '#f2c14e', 3.4, [[x, y - h], [x, y - h - 30]]);
        ring(g, '#f2c14e', 3, x, y - h - 22, 7, 0.4, PI - 0.4);
      };
      shadow(g, 480, 400, 330, 12);
      spire(480, 236, 170, 178);
      spire(300, 270, 104, 104);
      spire(660, 270, 104, 104);
      rect(g, lg(g, 0, 234, 0, 384, '#f6dfb4', '#d9b27c'), 222, 262, 516, 122);
      rect(g, lg(g, 0, 226, 0, 384, '#fbe8c4', '#dfba86'), 376, 230, 208, 154);
      rect(g, '#b8442f', 214, 254, 532, 12, 2);
      rect(g, '#b8442f', 368, 222, 224, 13, 2);
      for (let i = 0; i < 28; i++) oval(g, '#f2c14e', 226 + i * 18.8, 260, 3.4);
      arch(g, '#8f3a28', 480, 384, 96, 132);
      arch(g, lg(g, 0, 260, 0, 384, '#4a1c24', '#8a4430'), 480, 384, 80, 120);
      [258, 330, 630, 702].forEach((x) => { arch(g, '#8f3a28', x, 372, 50, 92); arch(g, '#5a2430', x, 372, 40, 82); });
      // Lamp and flowers inside the door
      oval(g, '#ffd35a', 480, 366, 13, 5); path(g, '#ff9a3c', 'M474 362 Q480 340 486 362 Z');
      [[384, 560], [394, 620]].forEach(([y, w]) => { rect(g, '#f0d9b0', 480 - w / 2, y, w, 4); rect(g, '#b58a5c', 480 - w / 2, y + 4, w, 8); });
      ground(g, 406, ['#e6c79a', '#c49a68'], 'tile');
      if (k.extra) {
        [[196, 424], [764, 424]].forEach(([x, y]) => {
          shadow(g, x, y, 34, 6);
          rect(g, '#e88a5c', x - 26, y - 44, 52, 44, 3); rect(g, '#fbe8c4', x - 31, y - 49, 62, 8, 2);
          leaves(g, [[x, y - 70, 22]], 'green', x, 60);
        });
      }
      signpost(g, 880, 426, k.sign);
      if (k.furn) bench(g, 90, 430);
    },
    lights(g, k) {
      if (k.night) { glow(g, 480, 340, 110, '255,190,90', 0.8); [258, 330, 630, 702].forEach((x) => glow(g, x, 340, 46, '255,200,110', 0.6)); }
    },
    live(ctx, k) {
      k.tree('big', 60, 400, 1.1);
      k.tree('palm', 900, 404, 1.2, -1);
      if (k.extra) { bunting(ctx, 214, 746, 238, 24, k.t); fairyLights(ctx, 214, 746, 262, 14, k.t, k.night); }
      [[-5, 0], [5, 1]].forEach(([d, i]) => { const s = sin(k.t * 9 + i) * 1.4; path(ctx, '#ffd35a', `M${478 + d} 362 Q${476 + d + s} 350 ${480 + d + s} 344 Q${485 + d} 352 ${483 + d} 362 Z`); });
    },
  },

  'metro-station': {
    sun: [820, 70],
    far(g) {
      skyline(g, 330, 151, '#a9c0d6', 90, 210, true);
      skyline(g, 350, 154, '#86a2bd', 50, 130, true);
      rect(g, '#8aa57a', 0, 346, W, 70);
    },
    lights(g, k) {
      if (k.night) [140, 370, 600, 830].forEach((x) => glow(g, x, 76, 150, '235,244,255', 0.5));
    },
    mid(ctx, k) {
      // The train comes in, waits and leaves
      const c = k.shade;
      const u = (k.t + 6) % 22;
      const x = u < 5 ? -1500 + (1 - (1 - u / 5) ** 2) * 1500 : u < 15 ? 0 : (u - 15) ** 2 * 60;
      if (x > 1300) return;
      for (let i = 0; i < 3; i++) {
        const cx = x + 20 + i * 330 - 40;
        rect(ctx, lg(ctx, 0, 208, 0, 372, c('#f4f6f9'), c('#c3ccd6')), cx, 208, 324, 160, i === 2 ? [10, 60, 8, 8] : 8);
        rect(ctx, c('#0f7a4a'), cx, 322, 324, 14);
        rect(ctx, c('#d9263c'), cx, 337, 324, 5);
        for (let j = 0; j < 4; j++) {
          rect(ctx, k.night ? '#ffeab0' : c('#33475c'), cx + 14 + j * 78, 232, 40, 52, 6);
          poly(ctx, 'rgba(255,255,255,0.25)', [[cx + 18 + j * 78, 284], [cx + 34 + j * 78, 232], [cx + 44 + j * 78, 232], [cx + 28 + j * 78, 284]]);
          if (j < 3) { rect(ctx, c('#aeb8c4'), cx + 58 + j * 78, 224, 30, 122, 3); rect(ctx, k.night ? '#ffeab0' : c('#33475c'), cx + 63 + j * 78, 234, 20, 50, 3); }
        }
      }
    },
    near(g, k) {
      // Roof on steel columns
      rect(g, lg(g, 0, 0, 0, 62, '#dfe6ee', '#a5b3c2'), 0, 0, W, 56);
      for (let i = 0; i < 20; i++) rect(g, 'rgba(40,60,90,0.14)', i * 50, 0, 3, 56);
      rect(g, '#0f7a4a', 0, 54, W, 8);
      [100, 330, 630, 860].forEach((x) => { rect(g, lg(g, x - 11, 0, x + 11, 0, '#8494a5', '#f0f4f8', '#8f9fb0'), x - 11, 60, 22, 340); poly(g, '#a5b3c2', [[x - 60, 62], [x + 60, 62], [x + 11, 104], [x - 11, 104]]); });
      // Glass screen doors along the edge
      for (let i = 0; i < 8; i++) { rect(g, 'rgba(210,235,245,0.35)', i * 122, 290, 116, 92); rect(g, '#8494a5', i * 122 + 115, 284, 7, 100); }
      rect(g, '#a5b3c2', 0, 284, W, 7);
      ground(g, 382, ['#e4e7ec', '#b8bfca'], 'marble');
      rect(g, '#ffd23c', 0, 392, W, 13);
      for (let x = 6; x < W; x += 13) oval(g, '#c99a14', x, 398.5, 3);
      board(g, k.sign || 'মেট্রোরেল • উত্তরা', 480, 96, 270, 42, '#0f7a4a', '#ffffff', '#e9edf3', 20);
      if (k.extra) {
        rect(g, '#1a2333', 700, 82, 134, 40, 3); text(g, 'পরের ট্রেন ২ মিনিট', 767, 103, 13, '#ffb43c', 122);
        rect(g, '#2f6fc0', 30, 270, 52, 130, 4); glass(g, 36, 278, 40, 50); text(g, 'টিকিট', 56, 344, 13, '#ffffff', 44); rect(g, '#16305a', 40, 360, 32, 6);
      }
      if (k.furn) drawProBench(g, 480, 424, 160, { hasBackrest: true, woodMain: '#6d7f92', woodLight: '#a5b8ca' });
    },
  },

  'petrol-pump': {
    sun: [170, 80],
    far(g) {
      paintBackdrop(g, 330, 'day', false);
      skyline(g, 340, 161, '#a5bccf', 40, 120, true);
      treeline(g, 352, 44, 'deep', 164);
      rect(g, '#8fae72', 0, 346, W, 60);
    },
    near(g, k) {
      ground(g, 386, ['#b9bcc2', '#8c9098'], 'concrete');
      // Shop
      rect(g, lg(g, 0, 190, 0, 390, '#f5f2ea', '#d5d0c4'), 40, 214, 270, 178);
      rect(g, '#c8342f', 32, 196, 286, 34, 3); text(g, 'মিনি মার্ট', 175, 214, 20, '#ffffff', 220);
      glass(g, 56, 244, 130, 104); shelfDots(g, 60, 262, 122, 80); rect(g, '#8494a5', 206, 244, 84, 148); glass(g, 212, 250, 34, 138); glass(g, 250, 250, 34, 138);
      // Canopy
      [430, 830].forEach((x) => { rect(g, lg(g, x - 12, 0, x + 12, 0, '#b9bec8', '#ffffff', '#b0b6c0'), x - 12, 150, 24, 252); rect(g, '#f2c23c', x - 15, 372, 30, 30); });
      rect(g, lg(g, 0, 92, 0, 158, '#ffffff', '#d5dae2'), 350, 92, 590, 62, 4);
      rect(g, '#c8342f', 350, 112, 590, 24);
      text(g, k.sign || 'পদ্মা ফিলিং স্টেশন', 645, 125, 21, '#ffffff', 420);
      [470, 580, 690, 790].forEach((x) => rect(g, '#fffbe0', x - 22, 152, 44, 5, 2));
      // Pumps
      rect(g, '#d9dce2', 506, 396, 264, 14, 6); rect(g, '#f2c23c', 506, 396, 264, 4, 2);
      [560, 700].forEach((x, i) => {
        shadow(g, x, 412, 40, 6);
        rect(g, lg(g, x - 30, 0, x + 30, 0, i ? '#1f6fb8' : '#c8342f', i ? '#4a9ae0' : '#ec6a5c', i ? '#1a5a96' : '#a02824'), x - 30, 262, 60, 138, 7);
        rect(g, '#f4f6f8', x - 23, 274, 46, 58, 4);
        rect(g, '#16202e', x - 18, 280, 36, 14, 2); text(g, '১৩৫.০০', x, 288, 10, '#7ff0a0', 34);
        rect(g, '#16202e', x - 18, 298, 36, 14, 2); text(g, '১০.৫', x, 306, 10, '#7ff0a0', 34);
        text(g, i ? 'ডিজেল' : 'অকটেন', x, 322, 11, '#c8342f', 40);
        g.strokeStyle = '#1c1c24'; g.lineWidth = 5; g.beginPath(); g.moveTo(x + 30, 296); g.bezierCurveTo(x + 62, 296, x + 48, 392, x + 38, 366); g.stroke();
        rect(g, '#1c1c24', x + 29, 336, 14, 26, 3);
      });
      if (k.extra) { rect(g, '#f0f2f5', 336, 300, 10, 94); board(g, 'ধূমপান নিষেধ', 341, 292, 104, 28, '#fff', '#c8342f', '#c8342f', 13); [[332, 408], [900, 412]].forEach(([x, y]) => { rect(g, '#d93c2f', x - 9, y - 40, 18, 40, 6); rect(g, '#22242c', x - 4, y - 48, 8, 9, 2); }); }
      if (k.furn) bench(g, 120, 424);
    },
    lights(g, k) {
      if (k.night) { [470, 580, 690, 790].forEach((x) => glow(g, x, 170, 130, '255,250,220', 0.55)); glow(g, 120, 296, 110, '255,236,180', 0.7); }
    },
    live(ctx, k) {
      k.tree('palm', 14, 396, 1);
      gulls(ctx, k, 4, 70);
    },
  },

  nirman: {
    sun: [820, 70],
    far(g) {
      skyline(g, 340, 171, '#b0c4d6', 60, 170, true);
      skyline(g, 356, 174, '#8fa9c0', 30, 90, true);
      rect(g, '#b59a74', 0, 350, W, 60);
    },
    near(g, k) {
      // Unfinished building
      for (let f = 0; f < 4; f++) {
        const y = 392 - f * 78;
        rect(g, lg(g, 0, y - 84, 0, y - 72, '#cfc8bd', '#9d968a'), 70, y - 86, 470, 13);
        if (f < 3 || k.extra) for (let i = 0; i < 6; i++) if (f < 3) rect(g, lg(g, 78 + i * 88, 0, 94 + i * 88, 0, '#8f887c', '#c5beb2', '#8f887c'), 78 + i * 88, y - 74, 17, 76);
        if (f < 2) for (let i = 0; i < 5; i += 2 - f) { rect(g, '#b5573f', 96 + i * 88, y - 74 + f * 30, 70, 76 - f * 30); tiles(g, 96 + i * 88, y - 74 + f * 30, 70, 76 - f * 30, 14, 8, 'rgba(255,220,190,0.35)'); }
      }
      for (let i = 0; i < 24; i++) line(g, '#7a4a34', 2, [[82 + i * 19.4, 74], [82 + i * 19.4 + (i % 3) - 1, 48 - (i % 4) * 5]]);
      // Bamboo scaffolding
      for (let i = 0; i < 7; i++) line(g, '#c9a052', 4, [[62 + i * 82, 396], [62 + i * 82, 92]]);
      for (let i = 0; i < 5; i++) line(g, '#a87f38', 4, [[54, 370 - i * 62], [560, 366 - i * 62]]);
      ground(g, 390, ['#d3b184', '#ab8455'], 'dirt');
      rect(g, '#f2c23c', 600, 366, 330, 30, 2);
      inside(g, 'M600 366 h330 v30 h-330 Z', () => { for (let i = -1; i < 12; i++) poly(g, '#22242c', [[600 + i * 32, 396], [616 + i * 32, 396], [646 + i * 32, 366], [630 + i * 32, 366]]); });
      board(g, k.sign || 'সাবধান! নির্মাণ কাজ চলছে', 838, 338, 214, 38, '#c8342f', '#ffffff', '#f2c23c', 16);
      if (k.extra) {
        path(g, lg(g, 0, 360, 0, 420, '#e8cf94', '#b8935a'), 'M560 420 Q620 352 690 420 Z');
        for (let i = 0; i < 18; i++) { rect(g, i % 2 ? '#c05a40' : '#a84a34', 706 + (i % 6) * 21, 408 - Math.floor(i / 6) * 11, 20, 10, 1); }
        [[860, 420], [888, 420], [874, 404]].forEach(([x, y]) => { path(g, lg(g, 0, y - 18, 0, y, '#dfe3e6', '#a5adb3'), `M${x - 17} ${y} q-3 -17 6 -17 h22 q9 0 6 17 Z`); text(g, 'সিমেন্ট', x, y - 8, 7, '#2f5fa0', 26); });
      }
      if (k.furn) bench(g, 170, 430);
    },
    live(ctx, k) {
      // Tower crane
      const c = k.shade;
      const s = sin(k.t * 0.25);
      ctx.strokeStyle = c('#e8a72c');
      ctx.lineWidth = 3;
      ctx.beginPath();
      [[690, 372], [708, 372]].forEach(([x, y]) => { ctx.moveTo(x, y); ctx.lineTo(x, 62); });
      for (let y = 372; y > 70; y -= 20) { ctx.moveTo(690, y); ctx.lineTo(708, y - 20); }
      const L = 190 + s * 26;
      ctx.moveTo(699 - L, 66); ctx.lineTo(699 + 90, 66); ctx.moveTo(699, 34); ctx.lineTo(699 - L, 62); ctx.moveTo(699, 34); ctx.lineTo(789, 62); ctx.moveTo(699 - L, 76); ctx.lineTo(789, 76);
      ctx.stroke();
      rect(ctx, c('#6d747e'), 764, 66, 26, 26, 2);
      rect(ctx, c('#3f8fd0'), 688, 74, 24, 24, 3);
      const hx = 620 - s * 60;
      const hy = 170 + sin(k.t * 0.4) * 50;
      line(ctx, c('#33343c'), 1.6, [[hx, 74], [hx, hy]]);
      line(ctx, c('#33343c'), 1.4, [[hx, hy], [hx - 30, hy + 20]], [[hx, hy], [hx + 30, hy + 20]]);
      rect(ctx, c('#a84a34'), hx - 34, hy + 20, 68, 16, 1);
      gulls(ctx, k, 4, 40);
    },
    lights(g, k) { if (k.night) [160, 340, 500].forEach((x) => glow(g, x, 340, 60, '255,214,140', 0.6)); },
  },

  chiriakhana: {
    sun: [480, 74],
    far(g) {
      paintBackdrop(g, 320, 'day', false);
      treeline(g, 336, 110, 'far', 181);
      treeline(g, 350, 54, 'deep', 184);
      grass(g, 344, H);
    },
    near(g, k) {
      grass(g, 356, H);
      // Two big cages with rock and branch inside, one open pond
      const cage = (x, w, inner) => {
        rect(g, lg(g, 0, 196, 0, 392, '#6f8a6a', '#8fae78'), x, 196, w, 198);
        inner();
        for (let i = 0; i <= w / 15; i++) rect(g, lg(g, x + i * 15, 0, x + i * 15 + 4, 0, '#4a5560', '#a9b4be'), x + i * 15, 190, 3.6, 206);
        rect(g, '#5c4632', x - 8, 180, w + 16, 14, 3); rect(g, '#5c4632', x - 6, 388, w + 12, 12, 2);
        path(g, '#8f5a34', `M${x - 16} 184 L${x + w / 2} 146 L${x + w + 16} 184 Z`);
      };
      cage(40, 260, () => { rock(g, 230, 390, 110, 60, 5); line(g, '#7a5230', 12, [[60, 270], [200, 250]]); line(g, '#7a5230', 8, [[120, 262], [150, 222]]); leaves(g, [[60, 220, 26], [270, 230, 22]], 'green', 4, 40); });
      cage(660, 260, () => { rock(g, 720, 390, 90, 44, 9); line(g, '#7a5230', 11, [[760, 280], [910, 256]]); rect(g, '#5aa8c8', 780, 372, 120, 16, 8); leaves(g, [[690, 216, 24], [890, 222, 28]], 'green', 8, 40); });
      board(g, 'বাঘ', 170, 168, 84, 30, '#f2c23c', '#4a2a10', '#8f5a34', 17);
      board(g, 'বানর', 790, 168, 84, 30, '#f2c23c', '#4a2a10', '#8f5a34', 17);
      board(g, k.sign || 'জাতীয় চিড়িয়াখানা', 480, 214, 260, 46, '#2f7a45', '#fff6d6', '#8f5a34', 23);
      [362, 598].forEach((x) => rect(g, lg(g, x - 7, 0, x + 7, 0, '#6d4a2c', '#a87a4a', '#6d4a2c'), x - 7, 190, 14, 212));
      ground(g, 402, ['#e2c08c', '#c0935c'], 'dirt');
      for (let x = 320; x < 650; x += 24) tuft(g, x, 402, 0.7, 'green', x);
      if (k.extra) fence(g, 0, W, 412, 30);
      if (k.furn) bench(g, 480, 430);
    },
    live(ctx, k) {
      k.tree('big', 340, 398, 0.7);
      k.tree('banana', 624, 400, 0.86);
      if (k.wild) {
        // Parrots on the arch
        [420, 446, 540].forEach((x, i) => { const y = 188 + Math.abs(sin(k.t * 3 + i)) * -3; oval(ctx, k.shade(['#3fae4c', '#e8403c', '#3f8fe0'][i]), x, y, 6, 10, 0.2); oval(ctx, k.shade(['#5fca5c', '#ff6a5c', '#6fb0ff'][i]), x + 2, y - 10, 5); poly(ctx, k.shade('#f2a72c'), [[x + 6, y - 12], [x + 11, y - 8], [x + 5, y - 7]]); });
      }
      butterflies(ctx, k, 380);
      fireflies(ctx, k);
    },
  },

  circus: {
    sun: [140, 84],
    far(g) {
      paintBackdrop(g, 330, 'day', false);
      treeline(g, 342, 50, 'far', 191);
      grass(g, 336, H);
    },
    near(g, k) {
      // Big top
      shadow(g, 480, 398, 340, 14);
      const n = 14;
      const wall = (i) => 190 + (i * 580) / n;
      for (let i = 0; i < n; i++) rect(g, lg(g, 0, 262, 0, 396, i % 2 ? '#fff6e2' : '#e23c44', i % 2 ? '#e2cfae' : '#a81f30'), wall(i), 258, 580 / n + 0.6, 138);
      for (let i = 0; i < n; i++) path(g, i % 2 ? '#fff6e2' : '#e23c44', `M480 86 Q${(480 + 160 + (i * 640) / n) / 2} ${190} ${160 + (i * 640) / n} 264 L${160 + ((i + 1) * 640) / n} 264 Q${(480 + 160 + ((i + 1) * 640) / n) / 2} 190 480 86 Z`);
      for (let i = 0; i < n; i++) path(g, i % 2 ? '#f2c23c' : '#2f6fc0', `M${160 + (i * 640) / n} 262 h${640 / n} q${-320 / n} 34 ${-640 / n} 0 Z`);
      path(g, 'rgba(60,10,40,0.16)', 'M480 86 Q360 200 160 264 L330 264 Q430 190 480 86 Z');
      path(g, '#3a1424', 'M420 396 V310 Q480 262 540 310 V396 Z');
      path(g, '#c8234a', 'M420 396 V310 Q430 300 440 294 Q446 350 430 396 Z M540 396 V310 Q530 300 520 294 Q514 350 530 396 Z');
      board(g, k.sign || 'দি রয়েল সার্কাস', 480, 268, 240, 44, '#2f3f9a', '#ffe27a', '#f2c23c', 23);
      ground(g, 394, ['#dcb986', '#b98f5c'], 'dirt');
      if (k.extra) {
        tent(g, 20, 412, 110, 100, '#2f6fc0', '#fff6e2', 'টিকিট', ['#ffd23c', '#ff8a5c']);
        tent(g, 830, 412, 110, 100, '#3fae6b', '#fff6e2', 'খেলনা', ['#ff6a8a', '#ffd23c', '#7fc8ff']);
        [[680, '#e23c44'], [712, '#2f6fc0']].forEach(([x, c]) => { shadow(g, x, 418, 18, 4); oval(g, c, x, 402, 16); path(g, '#fff6e2', `M${x - 16} 402 Q${x} 394 ${x + 16} 402 Q${x} 410 ${x - 16} 402 Z`); });
      }
      if (k.furn) bench(g, 230, 428);
    },
    lights(g, k) { if (k.night) { glow(g, 480, 340, 150, '255,210,130', 0.7); } },
    live(ctx, k) {
      const f = sin(k.t * 5) * 4;
      line(ctx, k.shade('#8a5a34'), 3, [[480, 88], [480, 44]]);
      path(ctx, k.shade('#f2c23c'), `M480 44 Q500 ${40 + f} 524 ${50 - f} Q500 ${58 + f} 480 64 Z`);
      if (!k.extra) return;
      bunting(ctx, 60, 480, 120, 40, k.t);
      bunting(ctx, 480, 900, 120, 40, k.t);
      fairyLights(ctx, 160, 800, 262, 20, k.t, true);
      // Balloons
      [[740, '#ff5a6a'], [762, '#ffd23c'], [784, '#5fc0ff'], [752, '#8f6ae0'], [776, '#5fd08a']].forEach(([x, c], i) => {
        const bx = x + sin(k.t * 1.3 + i) * 4; const y = 300 - (i > 2 ? 24 : 0) + cos(k.t * 1.1 + i) * 3;
        line(ctx, 'rgba(60,40,60,0.5)', 1, [[bx, y + 14], [762, 400]]); oval(ctx, k.shade(c), bx, y, 12, 15); oval(ctx, 'rgba(255,255,255,0.45)', bx - 4, y - 5, 3, 5, 0.4);
      });
    },
  },

  'somudro-bondor': {
    sun: [240, 88],
    far(g) {
      paintBackdrop(g, 290, 'day', false);
      water(g, 288, 420, ['#bfe0ea', '#5fa8c4', '#2c7598']);
    },
    mid(ctx, k) {
      sunGlitter(ctx, k, 292, 90);
      paintRipples(ctx, 292, 100, k.tod, k.t);
    },
    near(g, k) {
      // Container ship
      path(g, lg(g, 0, 268, 0, 372, '#c8342f', '#8a2028'), 'M150 276 L770 276 L812 262 L770 372 L190 372 Z');
      rect(g, '#1f2c44', 158, 276, 610, 28); rect(g, '#f4f6f8', 156, 272, 614, 6);
      const cols = ['#e2673c', '#2f7fc0', '#3fa06a', '#f2b63c', '#8a4fa0', '#d9dde4', '#c8384a'];
      const r = rng(6);
      for (let c = 0; c < 9; c++) for (let j = 0; j < 2 + (c % 3); j++) { const col = cols[Math.floor(r() * 7)]; rect(g, col, 300 + c * 50, 248 - j * 25, 49, 24, 1); for (let i = 0; i < 6; i++) rect(g, 'rgba(20,20,40,0.16)', 304 + c * 50 + i * 7.6, 250 - j * 25, 2.4, 20); }
      rect(g, '#f4f6f8', 190, 176, 84, 98, 3); [190, 208, 226].forEach((y) => rect(g, '#33506c', 198, y, 68, 9, 2)); rect(g, '#f4f6f8', 178, 166, 108, 12, 2); rect(g, '#e2a02c', 212, 128, 30, 40, 3); rect(g, '#c8342f', 212, 138, 30, 10);
      text(g, 'বাংলার সমুদ্র', 480, 290, 18, '#ffffff', 220);
      ground(g, 372, ['#c3c6cb', '#8f939b'], 'concrete');
      rect(g, '#f2c23c', 0, 372, W, 6);
      for (let i = 0; i < 9; i++) { rect(g, '#2c2f38', 60 + i * 108, 376, 20, 14, 4); }
      // Stacked containers on the quay
      if (k.extra) [[20, 396, '#2f7fc0'], [20, 340, '#e2673c'], [776, 396, '#3fa06a'], [796, 340, '#f2b63c']].forEach(([x, y, c], n) => {
        rect(g, lg(g, 0, y - 54, 0, y, c, c), x, y - 54, 160, 55, 2); rect(g, 'rgba(0,0,0,0.18)', x, y - 6, 160, 7);
        for (let i = 0; i < 15; i++) rect(g, 'rgba(20,20,40,0.16)', x + 6 + i * 10.2, y - 50, 4, 44);
        text(g, ['চট্টগ্রাম', 'মোংলা', 'ঢাকা', 'পায়রা'][n], x + 80, y - 27, 17, '#ffffff', 120);
      });
      board(g, k.sign || 'সমুদ্র বন্দর', 860, 262, 160, 38, '#1f3f72', '#ffffff', '#f2c23c', 19);
      [800, 920].forEach((x) => rect(g, '#6d7682', x - 3, 280, 6, 8));
      if (k.furn) bench(g, 480, 430);
    },
    live(ctx, k) {
      // Gantry crane that carries a container
      const c = k.shade;
      const x = 560 + sin(k.t * 0.22) * 40;
      ctx.lineWidth = 7; ctx.strokeStyle = c('#e8a72c'); ctx.beginPath();
      [[x - 70, 384], [x + 70, 384]].forEach(([a, b]) => { ctx.moveTo(a, b); ctx.lineTo(a, 90); });
      ctx.moveTo(x - 190, 96); ctx.lineTo(x + 150, 96); ctx.moveTo(x - 70, 240); ctx.lineTo(x + 70, 240); ctx.stroke();
      line(ctx, c('#e8a72c'), 3, [[x, 50], [x - 186, 94]], [[x, 50], [x + 146, 94]], [[x, 50], [x - 70, 94]], [[x, 50], [x + 70, 94]]);
      const hx = x - 110 + sin(k.t * 0.5) * 50; const hy = 160 + sin(k.t * 0.37) * 26;
      line(ctx, c('#2c2f38'), 1.6, [[hx - 16, 98], [hx - 16, hy]], [[hx + 16, 98], [hx + 16, hy]]); rect(ctx, c('#2c2f38'), hx - 20, 92, 40, 10, 2); rect(ctx, c('#c8384a'), hx - 27, hy, 54, 25, 1);
      gulls(ctx, k, 10, 70, 24);
    },
    lights(g, k) { if (k.night) { [[230, 215], [600, 110]].forEach(([x, y]) => glow(g, x, y, 90, '255,224,150', 0.6)); } },
  },

  itvata: {
    sun: [760, 130],
    far(g) {
      paintBackdrop(g, 316, 'day', false);
      treeline(g, 322, 28, 'far', 201);
      rect(g, '#b5834c', 0, 318, W, 90);
    },
    near(g, k) {
      ground(g, 366, ['#cf9a64', '#a06a3c'], 'dirt');
      // Kiln and chimney
      path(g, lg(g, 0, 0, 0, 340, '#c9654a', '#8f3c2c'), 'M452 334 L470 34 L514 34 L532 334 Z');
      for (let i = 0; i < 24; i++) rect(g, 'rgba(60,16,10,0.22)', 470 - i * 0.72, 40 + i * 12, 44 + i * 1.44, 1.6);
      rect(g, '#f4e6d0', 466, 60, 52, 14); rect(g, '#f4e6d0', 463, 100, 58, 14); rect(g, '#5a2a20', 466, 28, 52, 9, 2);
      path(g, lg(g, 0, 300, 0, 392, '#c4694c', '#8a3f2c'), 'M170 392 L210 312 L790 312 L830 392 Z');
      inside(g, 'M170 392 L210 312 L790 312 L830 392 Z', () => tiles(g, 170, 312, 660, 80, 22, 10, 'rgba(255,220,190,0.2)'));
      for (let i = 0; i < 7; i++) arch(g, '#2a1014', 270 + i * 70, 392, 34, 44);
      // Rows of drying bricks
      const pile = (x, y, n, rows, c) => { shadow(g, x + n * 9, y, n * 10, 5); for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { rect(g, c[(i + j) % c.length], x + i * 18 + (j % 2) * 5, y - 9 - j * 10, 17, 9, 1); } };
      if (k.extra) { pile(20, 420, 8, 6, ['#c65a3c', '#b04a30', '#d06a48']); pile(770, 420, 9, 5, ['#b5a48c', '#a5947c', '#c4b49c']); pile(210, 408, 5, 3, ['#c65a3c', '#d06a48']); }
      signpost(g, 640, 424, k.sign);
      if (k.furn) bench(g, 470, 428);
    },
    lights(g, k) { for (let i = 0; i < 7; i++) glow(g, 270 + i * 70, 380, k.night ? 44 : 22, '255,130,50', 0.7); },
    live(ctx, k) {
      for (let i = 0; i < 12; i++) { const u = (k.t * 0.07 + i / 12) % 1; oval(ctx, k.night ? `rgba(80,84,110,${0.5 * (1 - u)})` : `rgba(96,90,92,${0.42 * (1 - u)})`, 492 + u * 210 + sin(u * 7 + i) * 8, 26 - u * 40, 14 + u * 46, 10 + u * 26); }
      k.tree('palm', 900, 392, 1.1, -1);
    },
  },

  morubhumi: {
    sun: [660, 78],
    far(g) {
      // Dunes
      [[268, 54, '#f2cf94', 1], [300, 46, '#eabd78', 3], [336, 40, '#e0a95e', 5]].forEach(([b, a, c, s]) => {
        g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 8) g.lineTo(x, b - a * (0.5 + 0.5 * sin(x * 0.0078 + s))); g.lineTo(W, H); g.fillStyle = lg(g, 0, b - a, 0, b + 90, c, '#d1934a'); g.fill();
      });
      [[190, 262, 96], [286, 268, 66], [120, 270, 50]].forEach(([x, y, w]) => { poly(g, '#e8bf80', [[x - w, y], [x, y - w * 1.06], [x + w * 0.3, y]]); poly(g, '#b98348', [[x + w * 0.3, y], [x, y - w * 1.06], [x + w, y]]); for (let i = 1; i < 8; i++) line(g, 'rgba(110,70,30,0.2)', 1, [[x - w * (1 - i / 9), y - (i * w * 1.06) / 9], [x + w * (1 - i / 9), y - (i * w * 1.06) / 9]]); });
    },
    near(g, k) {
      const d = 'M0 392 Q220 356 470 388 T960 372 V540 H0 Z';
      path(g, lg(g, 0, 364, 0, H, '#f6d79c', '#e0ab62', '#c98c44'), d);
      inside(g, d, () => { paintGround(g, 386, 'sand', 'day'); for (let i = 0; i < 9; i++) { g.strokeStyle = 'rgba(150,90,30,0.2)'; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= W; x += 20) g.lineTo(x, 412 + i * 15 + sin(x * 0.02 + i) * 4); g.stroke(); } });
      const cactus = (x, y, s) => { shadow(g, x, y, 34 * s, 5); g.lineCap = 'round'; g.lineJoin = 'round'; [['#2f6a3c', 0], ['#4f9a55', -5]].forEach(([c, t]) => { line(g, c, (26 + t) * s, [[x, y - 8], [x, y - 130 * s]]); line(g, c, (18 + t) * s, [[x, y - 52 * s], [x - 38 * s, y - 56 * s], [x - 38 * s, y - 96 * s]], [[x, y - 70 * s], [x + 36 * s, y - 74 * s], [x + 36 * s, y - 116 * s]]); }); line(g, 'rgba(255,255,220,0.4)', 1.6, [[x - 4 * s, y - 14], [x - 4 * s, y - 128 * s]], [[x + 5 * s, y - 14], [x + 5 * s, y - 128 * s]]); oval(g, '#ff7aa0', x, y - 144 * s, 7 * s, 5 * s); };
      cactus(860, 412, 1.2); cactus(120, 408, 0.8);
      if (k.extra) {
        rock(g, 940, 420, 60, 34, 5, ['#e0b078', '#b9804a', '#8a5a30']); rock(g, 400, 398, 40, 22, 8, ['#e0b078', '#b9804a', '#8a5a30']);
        // Skull and old tent
        poly(g, '#c8503c', [[560, 408], [640, 312], [664, 408]]); poly(g, '#e8d9b8', [[664, 408], [640, 312], [760, 408]]); poly(g, '#4a2420', [[588, 408], [640, 330], [642, 408]]); line(g, '#7a5230', 4, [[640, 312], [636, 298]]);
      }
      signpost(g, 270, 424, k.sign);
      if (k.furn) bench(g, 460, 434);
    },
    live(ctx, k) {
      for (let i = 0; i < 26; i++) { const x = (i * 79 + k.t * (60 + (i % 5) * 14)) % (W + 60) - 30; line(ctx, 'rgba(255,236,190,0.5)', 1.4, [[x, 380 + ((i * 41) % 130)], [x + 14, 379 + ((i * 41) % 130)]]); }
      gulls(ctx, k, 4, 100, 14, '#5a4030');
    },
  },

  'borofer-desh': {
    sun: [200, 86],
    far(g) {
      [[250, 170, '#b5cfe6', 90], [290, 130, '#94b6d6', 420], [280, 150, '#a5c2de', 760], [300, 100, '#8aaed0', 230], [304, 110, '#8fb2d2', 620]].forEach(([y, h, c, x]) => {
        poly(g, lg(g, 0, y - h, 0, y + 40, c, '#dcebf5'), [[x - h * 1.5, y + 40], [x - h * 0.3, y - h * 0.7], [x, y - h], [x + h * 0.4, y - h * 0.55], [x + h * 1.5, y + 40]]);
        poly(g, '#ffffff', [[x - h * 0.42, y - h * 0.6], [x, y - h], [x + h * 0.4, y - h * 0.55], [x + h * 0.2, y - h * 0.42], [x + h * 0.04, y - h * 0.6], [x - h * 0.14, y - h * 0.4], [x - h * 0.26, y - h * 0.56]]);
      });
      rect(g, lg(g, 0, 320, 0, 420, '#eef6fb', '#d0e3f0'), 0, 326, W, 100);
    },
    near(g, k) {
      const pine = (x, y, s) => { shadow(g, x, y, 40 * s, 6, 0.18); rect(g, '#6a4a34', x - 6 * s, y - 20 * s, 12 * s, 20 * s); for (let i = 0; i < 4; i++) { const w = (58 - i * 12) * s; const b = y - 16 * s - i * 36 * s; poly(g, i % 2 ? '#2f6f5c' : '#27604f', [[x - w, b], [x, b - 58 * s], [x + w, b]]); path(g, '#ffffff', `M${x - w * 0.62} ${b - 22 * s} L${x} ${b - 58 * s} L${x + w * 0.62} ${b - 22 * s} Q${x + w * 0.3} ${b - 12 * s} ${x + w * 0.16} ${b - 24 * s} Q${x} ${b - 8 * s} ${x - w * 0.2} ${b - 22 * s} Q${x - w * 0.4} ${b - 10 * s} ${x - w * 0.62} ${b - 22 * s} Z`); } };
      pine(360, 384, 0.7); pine(430, 388, 0.9); pine(560, 380, 0.6);
      // Log cabin
      shadow(g, 740, 404, 140, 9, 0.2);
      rect(g, '#8a5a38', 640, 280, 200, 122); for (let i = 0; i < 9; i++) rect(g, lg(g, 0, 280 + i * 13.6, 0, 293 + i * 13.6, '#b57e50', '#75482a'), 634, 280 + i * 13.6, 212, 12.4, 6);
      poly(g, '#5e3820', [[616, 286], [740, 190], [864, 286]]); path(g, '#ffffff', 'M606 288 L740 180 L874 288 Q862 300 846 288 Q826 300 806 284 L740 226 L676 284 Q656 302 640 288 Q622 300 606 288 Z');
      rect(g, '#4a2c1a', 716, 320, 48, 82, 3); oval(g, '#e8b93c', 754, 364, 2.6); [[656, 310], [784, 310]].forEach(([x, y]) => { rect(g, '#f4f0e6', x - 3, y - 3, 46, 42, 2); rect(g, '#ffd98a', x, y, 40, 36); rect(g, '#f4f0e6', x + 18, y, 3, 36); rect(g, '#f4f0e6', x, y + 16, 40, 3); path(g, '#ffffff', `M${x - 6} ${y + 42} q26 -10 52 0 Z`); });
      rect(g, '#7a4a34', 790, 178, 26, 50); path(g, '#fff', 'M786 180 q17 -12 34 0 Z');
      const d = 'M0 398 Q240 380 480 396 T960 390 V540 H0 Z';
      path(g, lg(g, 0, 386, 0, H, '#ffffff', '#dbe9f4', '#b9d0e4'), d);
      inside(g, d, () => { for (let i = 0; i < 12; i++) oval(g, 'rgba(120,160,200,0.13)', (i * 137) % W, 420 + ((i * 31) % 110), 80, 6); });
      pine(70, 412, 1.2);
      if (k.extra) {
        // Snowman
        shadow(g, 220, 420, 36, 6, 0.2); [[394, 28], [352, 20], [322, 15]].forEach(([y, r]) => oval(g, lg(g, 200, 0, 244, 0, '#ffffff', '#c5d9ea'), 220, y, r)); rect(g, '#2a2a36', 206, 288, 28, 22, 2); rect(g, '#2a2a36', 199, 308, 42, 5, 2); poly(g, '#f28a2c', [[222, 322], [242, 326], [222, 328]]); [214, 226].forEach((x) => oval(g, '#22222c', x, 318, 2)); [346, 358].forEach((y) => oval(g, '#22222c', 222, y, 2.2)); path(g, '#d9304a', 'M204 334 Q220 342 238 333 L238 341 Q220 350 204 342 Z'); line(g, '#6a4a34', 3, [[202, 350], [176, 332]], [[238, 350], [264, 330]]);
      }
      signpost(g, 540, 418, k.sign);
      if (k.furn) bench(g, 440, 432);
    },
    lights(g, k) { if (k.night) { glow(g, 676, 328, 60, '255,200,110', 0.8); glow(g, 804, 328, 60, '255,200,110', 0.8); } },
    live(ctx, k) {
      smoke(ctx, 803, 174, k.t, 6);
      for (let i = 0; i < 70; i++) { const s = 1 + (i % 4) * 0.7; oval(ctx, `rgba(255,255,255,${0.5 + (i % 3) * 0.16})`, (i * 97 + sin(k.t * 0.8 + i) * 22 + W) % W, (i * 61 + k.t * (24 + s * 14)) % H, s); }
    },
  },

  rajprasad: {
    sun: [160, 84],
    far(g) {
      paintBackdrop(g, 322, 'day');
      treeline(g, 338, 60, 'far', 211);
      grass(g, 336, H);
    },
    near(g, k) {
      const tower = (x, y, w, h, dome) => {
        rect(g, lg(g, x - w / 2, 0, x + w / 2, 0, '#e2b98a', '#fbe6c2', '#c99a68'), x - w / 2, y - h, w, h);
        rect(g, '#b56a3c', x - w / 2 - 6, y - h - 8, w + 12, 10, 2);
        path(g, lg(g, x - w / 2, 0, x + w / 2, 0, dome[0], dome[1], dome[2]), `M${x - w / 2} ${y - h - 8} C${x - w * 0.8} ${y - h - w * 0.7} ${x - w * 0.2} ${y - h - w * 0.95} ${x} ${y - h - w * 1.4} C${x + w * 0.2} ${y - h - w * 0.95} ${x + w * 0.8} ${y - h - w * 0.7} ${x + w / 2} ${y - h - 8} Z`);
        line(g, '#f2c14e', 3, [[x, y - h - w * 1.36], [x, y - h - w * 1.36 - 22]]); oval(g, '#ffe08a', x, y - h - w * 1.36 - 10, 4);
        for (let j = 0; j < Math.floor(h / 70); j++) { arch(g, '#b56a3c', x, y - h + 62 + j * 70, w * 0.42, 46); arch(g, '#4a2c48', x, y - h + 62 + j * 70, w * 0.32, 40); }
      };
      const G = ['#b98a1f', '#ffe08a', '#a87414'];
      const B = ['#1f6f8f', '#6fc8dc', '#16566f'];
      shadow(g, 480, 398, 400, 12);
      tower(300, 390, 62, 190, B); tower(660, 390, 62, 190, B); tower(480, 390, 128, 176, G);
      rect(g, lg(g, 0, 250, 0, 392, '#fbe6c2', '#d9ae78'), 130, 262, 700, 130);
      for (let i = 0; i < 35; i++) path(g, '#e8c494', `M${130 + i * 20} 262 v-12 q10 -14 20 0 v12 Z`);
      rect(g, '#b56a3c', 124, 260, 712, 7); rect(g, '#b56a3c', 124, 324, 712, 4);
      for (let i = 0; i < 12; i++) if (Math.abs(i - 5.5) > 1.4) { const x = 158 + i * 58.6; arch(g, '#b56a3c', x, 386, 38, 54); arch(g, '#5a3450', x, 386, 30, 48); arch(g, '#5a3450', x, 316, 20, 32); }
      arch(g, '#a8502c', 480, 392, 150, 176); arch(g, '#f2c14e', 480, 392, 132, 164); arch(g, lg(g, 0, 240, 0, 392, '#7a3a1c', '#4a2010'), 480, 392, 118, 154);
      line(g, '#2c1208', 2, [[480, 392], [480, 244]]); for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) oval(g, '#e8b93c', 434 + i * 18.4, 290 + j * 21, 2.8);
      tower(112, 398, 58, 210, G); tower(848, 398, 58, 210, G);
      ground(g, 392, ['#f0d4a4', '#cfa06a'], 'tile');
      poly(g, lg(g, 0, 392, 0, 540, '#c8283c', '#8f1830'), [[428, 392], [532, 392], [640, 540], [320, 540]]); line(g, '#f2c14e', 4, [[434, 392], [334, 540]], [[526, 392], [626, 540]]);
      if (k.extra) [[350, 1], [610, 1]].forEach(([x]) => { shadow(g, x, 424, 24, 5); rect(g, '#f6ecd8', x - 12, 366, 24, 56, 2); path(g, '#e8d2a8', `M${x - 24} 344 h48 q-4 24 -24 24 q-20 0 -24 -24 Z`); leaves(g, [[x, 334, 18]], 'green', x, 50); for (let i = 0; i < 6; i++) oval(g, '#ff6a8a', x - 12 + i * 5, 330 - (i % 3) * 6, 3.4); });
      if (k.sign) board(g, k.sign, 480, 226, 240, 38, '#7a1f3a', '#ffe27a', '#f2c14e', 20);
      if (k.furn) bench(g, 760, 434);
    },
    lights(g, k) { if (k.night) { glow(g, 480, 340, 130, '255,200,110', 0.6); for (let i = 0; i < 12; i++) if (Math.abs(i - 5.5) > 1.4) glow(g, 158 + i * 58.6, 364, 30, '255,206,120', 0.7); } },
    live(ctx, k) {
      [[300, 86], [660, 86]].forEach(([x, y], i) => { const f = sin(k.t * 4 + i) * 3; path(ctx, k.shade('#c8283c'), `M${x} ${y} Q${x + 18} ${y - 4 + f} ${x + 36} ${y + 8 - f} Q${x + 18} ${y + 12 + f} ${x} ${y + 18} Z`); });
      k.tree('palm', 6, 410, 1); k.tree('palm', 956, 410, 1, -1);
      gulls(ctx, k, 7, 70);
      if (k.night) fairyLights(ctx, 130, 830, 254, 6, k.t, true);
    },
  },

  'rupkothar-bon': {
    sun: [480, 100],
    far(g) {
      rect(g, lg(g, 0, 120, 0, 420, 'rgba(180,140,230,0)', 'rgba(170,130,220,0.7)'), 0, 120, W, 300);
      treeline(g, 330, 190, 'far', 221);
      treeline(g, 350, 90, 'deep', 224);
      grass(g, 346, H, ['#8fd0a0', '#4a9a7a', '#2c6a62']);
    },
    near(g, k) {
      grass(g, 370, H, ['#8fdc8a', '#46a86c', '#23705a']);
      paintGround(g, 380, 'grass', 'day');
      path(g, lg(g, 0, 400, 0, H, '#f2d6f0', '#c79ad0'), 'M420 384 Q520 400 460 430 Q360 470 480 540 L680 540 Q560 470 620 434 Q660 402 470 384 Z');
      const shroom = (x, y, s, c, house) => {
        shadow(g, x, y, 60 * s, 9);
        path(g, lg(g, x - 30 * s, 0, x + 30 * s, 0, '#e8d8c4', '#fffaf0', '#d5c0a8'), `M${x - 24 * s} ${y} Q${x - 16 * s} ${y - 60 * s} ${x - 22 * s} ${y - 96 * s} L${x + 22 * s} ${y - 96 * s} Q${x + 16 * s} ${y - 60 * s} ${x + 26 * s} ${y} Z`);
        const cap = `M${x - 84 * s} ${y - 84 * s} Q${x - 74 * s} ${y - 172 * s} ${x} ${y - 176 * s} Q${x + 74 * s} ${y - 172 * s} ${x + 84 * s} ${y - 84 * s} Q${x} ${y - 104 * s} ${x - 84 * s} ${y - 84 * s} Z`;
        path(g, lg(g, 0, y - 176 * s, 0, y - 84 * s, c[0], c[1]), cap);
        inside(g, cap, () => [[-46, -112, 13], [-14, -146, 16], [28, -120, 14], [54, -100, 9], [-66, -94, 8], [40, -156, 9]].forEach(([a, b, r]) => oval(g, '#fff6e8', x + a * s, y + b * s, r * s, r * s * 0.8)));
        path(g, 'rgba(255,255,255,0.25)', `M${x - 60 * s} ${y - 118 * s} Q${x - 40 * s} ${y - 164 * s} ${x} ${y - 168 * s} Q${x - 40 * s} ${y - 150 * s} ${x - 60 * s} ${y - 118 * s} Z`);
        if (house) { arch(g, '#8a5230', x, y, 26 * s, 48 * s); oval(g, '#ffd35a', x + 7 * s, y - 20 * s, 2 * s); oval(g, '#8a5230', x, y - 70 * s, 9 * s); oval(g, '#ffe9a0', x, y - 70 * s, 7 * s); }
      };
      shroom(250, 400, 1.24, ['#ff5a5a', '#c8243c'], true);
      shroom(730, 398, 1.02, ['#a86af0', '#6a34b8'], true);
      shroom(844, 412, 0.6, ['#ffb03c', '#e07a1c']); shroom(120, 414, 0.5, ['#5ab8ff', '#2f74d0']); shroom(400, 398, 0.32, ['#ff8ac0', '#d9488a']);
      if (k.extra) { for (let i = 0; i < 26; i++) { const x = (i * 73) % W; const y = 420 + ((i * 37) % 100); if (x < 400 || x > 660) { const c = ['#ff9ad0', '#ffe27a', '#9ae0ff', '#d0a0ff'][i % 4]; line(g, '#2f7a55', 1.8, [[x, y], [x, y - 14]]); for (let p = 0; p < 5; p++) oval(g, c, x + cos(p * 1.257) * 4, y - 16 + sin(p * 1.257) * 4, 3.4); oval(g, '#fff8d0', x, y - 16, 2.2); } } }
      signpost(g, 610, 412, k.sign);
      if (k.furn) bench(g, 500, 420, 100);
    },
    lights(g, k) { glow(g, 250, 313, k.night ? 60 : 24, '255,226,130', 0.7); glow(g, 730, 327, k.night ? 54 : 22, '255,226,130', 0.7); },
    live(ctx, k) {
      k.tree('big', 20, 404, 1.2); k.tree('big', 944, 402, 1.3, -1);
      sparkles(ctx, k, 26, 190, 420, '255,220,255');
      butterflies(ctx, k, 350);
      // Rainbow by day
      if (k.tod === 'day') ['#ff6a6a', '#ffb04a', '#ffe85a', '#6ad07a', '#5ab0ff', '#a07aff'].forEach((c, i) => { ctx.globalAlpha = 0.24; ring(ctx, c, 7, 480, 400, 330 - i * 7, PI * 1.08, PI * 1.92); ctx.globalAlpha = 1; });
    },
  },

  'nirjon-dwip': {
    sun: [260, 90],
    far(g) {
      water(g, 280, 440, ['#9fe0e6', '#3fb8cc', '#1f8fb0']);
      path(g, '#7fae8c', 'M700 282 Q780 240 860 282 Z'); path(g, '#7fae8c', 'M820 282 Q880 254 940 282 Z');
    },
    mid(ctx, k) { sunGlitter(ctx, k, 284, 110); paintRipples(ctx, 284, 120, k.tod, k.t); if (k.wild && !k.night) { const u = (k.t * 0.28) % 1; if (u < 0.5) { const a = u * 2 * PI; const x = 560 + u * 130; const y = 336 - sin(a) * 34; ctx.save(); ctx.translate(x, y); ctx.rotate(-0.8 + u * 3.4); path(ctx, '#4a7a9c', 'M-26 4 Q-6 -14 20 -4 L30 0 L20 4 Q-4 10 -26 4 Z M-26 4 L-38 -6 L-34 8 Z M-4 -8 L-12 -20 L4 -8 Z'); ctx.restore(); } } },
    near(g, k) {
      const d = 'M0 420 Q90 386 260 384 Q520 372 720 390 Q880 398 960 424 V540 H0 Z';
      path(g, 'rgba(255,255,255,0.6)', 'M0 412 Q90 378 260 376 Q520 364 720 382 Q880 390 960 416 V430 H0 Z');
      path(g, lg(g, 0, 376, 0, H, '#fbeabc', '#ecd08c', '#cfa75c'), d); inside(g, d, () => paintGround(g, 390, 'sand', 'day'));
      rock(g, 90, 414, 90, 50, 4); rock(g, 890, 424, 80, 44, 7);
      if (k.extra) {
        // Broken boat and treasure chest
        path(g, lg(g, 0, 350, 0, 412, '#a0683c', '#5e3820'), 'M600 352 Q680 400 800 398 L822 352 Q800 366 780 366 L772 352 L752 372 L738 360 Q660 372 600 352 Z'); for (let i = 0; i < 4; i++) line(g, 'rgba(40,16,8,0.35)', 1.6, [[626 + i * 8, 366 + i * 8], [806 - i * 4, 372 + i * 8]]);
        shadow(g, 420, 420, 40, 6); rect(g, '#8a5230', 386, 392, 68, 28, 2); path(g, '#a8683c', 'M386 392 Q388 366 420 366 Q452 366 454 392 Z'); [392, 444].forEach((x) => rect(g, '#e8b93c', x, 368, 5, 52)); rect(g, '#e8b93c', 386, 389, 68, 5); rect(g, '#ffe08a', 414, 388, 12, 14, 2); for (let i = 0; i < 9; i++) oval(g, '#ffd23c', 376 + ((i * 29) % 92), 422 + (i % 3) * 3, 4, 2.4);
        [[300, 426], [540, 430]].forEach(([x, y]) => { for (let i = 0; i < 5; i++) poly(g, '#f2824c', [[x, y], [x + cos(i * 1.257 - 1.2) * 11, y + sin(i * 1.257 - 1.2) * 7], [x + cos(i * 1.257 - 0.6) * 4, y + sin(i * 1.257 - 0.6) * 3]]); });
      }
      signpost(g, 860, 402, k.sign);
      if (k.furn) bench(g, 240, 434);
    },
    live(ctx, k) { k.tree('palm', 200, 402, 1.46); k.tree('palm', 300, 396, 1.1, -1); k.tree('palm', 540, 394, 1.3); k.tree('banana', 150, 410, 0.9); gulls(ctx, k, 8, 110); if (k.wild) for (let i = 0; i < 2; i++) { const x = 470 + sin(k.t * 0.8 + i * 3) * 50 + i * 200; const c = k.shade('#e8503c'); oval(ctx, c, x, 440 + i * 10, 9, 6); [-1, 1].forEach((s) => { line(ctx, c, 2, [[x + s * 7, 442 + i * 10], [x + s * 14, 447 + i * 10 + sin(k.t * 14) * 1.6]]); oval(ctx, c, x + s * 12, 434 + i * 10, 4, 3); }); } },
  },

  bishwobidyaloy: {
    sun: [760, 74],
    far(g) {
      paintBackdrop(g, 320, 'day', false);
      treeline(g, 340, 90, 'far', 231);
      grass(g, 336, H);
    },
    near(g, k) {
      // Red brick hall with arches and corner domes
      shadow(g, 480, 390, 380, 12);
      rect(g, lg(g, 0, 170, 0, 384, '#c8563c', '#9a3a2a'), 140, 176, 680, 210); inside(g, 'M140 176 h680 v210 h-680 Z', () => tiles(g, 140, 176, 680, 210, 18, 8, 'rgba(255,220,190,0.1)'));
      rect(g, '#f4e6cc', 132, 168, 696, 10, 2); rect(g, '#f4e6cc', 136, 276, 688, 7);
      for (let i = 0; i < 11; i++) { const x = 172 + i * 61.6; if (i === 5) continue; [[270, 74], [380, 84]].forEach(([y, h]) => { arch(g, '#f4e6cc', x, y, 44, h); arch(g, '#4a2c3a', x, y, 34, h - 8); }); }
      rect(g, lg(g, 0, 120, 0, 384, '#d2654a', '#a3402e'), 400, 132, 160, 254); rect(g, '#f4e6cc', 392, 126, 176, 9, 2); poly(g, '#f4e6cc', [[392, 128], [480, 76], [568, 128]]); poly(g, '#c8563c', [[420, 122], [480, 88], [540, 122]]);
      oval(g, '#f4e6cc', 480, 174, 26); oval(g, '#ffffff', 480, 174, 21); line(g, '#2a2430', 2.4, [[480, 174], [480, 160]], [[480, 174], [490, 178]]);
      arch(g, '#f4e6cc', 480, 386, 96, 134); arch(g, '#3a2030', 480, 386, 80, 122);
      [160, 800].forEach((x) => { rect(g, '#b84c36', x - 30, 130, 60, 256); path(g, lg(g, x - 30, 0, x + 30, 0, '#d9d2c4', '#ffffff', '#bcb4a4'), `M${x - 34} 132 Q${x - 34} 86 ${x} 78 Q${x + 34} 86 ${x + 34} 132 Z`); arch(g, '#f4e6cc', x, 220, 30, 56); arch(g, '#4a2c3a', x, 220, 22, 50); arch(g, '#f4e6cc', x, 350, 30, 64); arch(g, '#4a2c3a', x, 350, 22, 58); });
      board(g, k.sign || 'বিশ্ববিদ্যালয়', 480, 224, 156, 34, '#1f3f72', '#ffffff', '#f2c14e', 18);
      grass(g, 384, H); paintGround(g, 392, 'grass', 'day');
      poly(g, lg(g, 0, 386, 0, H, '#eadcc4', '#c5ae8c'), [[434, 386], [526, 386], [700, 540], [260, 540]]);
      if (k.extra) { for (let i = 0; i < 16; i++) if (i < 6 || i > 9) { oval(g, '#3f8a45', 20 + i * 61, 398, 32, 11); [0, 1, 2].forEach((j) => oval(g, ['#ff6a8a', '#ffd23c', '#ffffff'][(i + j) % 3], 6 + i * 61 + j * 14, 392 + (j % 2) * 4, 3.6)); } }
      if (k.furn) { drawProBench(g, 200, 430, 140); drawProBench(g, 770, 430, 140); }
    },
    lights(g, k) { if (k.night) for (let i = 0; i < 11; i++) if (i !== 5 && i % 3) glow(g, 172 + i * 61.6, i % 2 ? 236 : 340, 32, '255,214,130', 0.7); },
    live(ctx, k) { k.tree('big', 60, 404, 1.1); k.tree('round', 906, 402, 1.14, -1); gulls(ctx, k, 5, 60); butterflies(ctx, k, 400); fireflies(ctx, k); },
  },

  abasik: {
    sun: [140, 70],
    far(g) { skyline(g, 340, 241, '#adc4d8', 80, 190, true); treeline(g, 356, 50, 'deep', 244); },
    near(g, k) {
      facade(g, 0, 392, 210, 330, { col: '#e8c48a', cols: 3, seed: 3, ground: 60 });
      facade(g, 226, 392, 200, 250, { col: '#a9c9b8', cols: 3, seed: 5, ground: 60 });
      facade(g, 560, 392, 190, 300, { col: '#e2a58c', cols: 3, seed: 8, ground: 60 });
      facade(g, 766, 392, 210, 236, { col: '#b8bfe0', cols: 3, seed: 9, ground: 60 });
      treeline(g, 392, 60, 'green', 248, 420, 566);
      // Garden walls and gates
      [[0, 200], [226, 200], [560, 190], [766, 200]].forEach(([x, w], i) => {
        rect(g, lg(g, 0, 336, 0, 400, '#f4ecdc', '#cfc0a4'), x, 340, w, 60); rect(g, '#b56a4c', x - 3, 334, w + 6, 8, 2);
        rect(g, ['#1f6f6a', '#7a3a2c', '#2f4f8a', '#3f6f3a'][i], x + w / 2 - 34, 330, 68, 70, 3); for (let j = 0; j < 7; j++) rect(g, 'rgba(255,255,255,0.22)', x + w / 2 - 29 + j * 9, 336, 3, 58);
        leaves(g, [[x + 24, 338, 20], [x + w - 24, 338, 20]], 'green', i + 5, 40); for (let j = 0; j < 7; j++) oval(g, i % 2 ? '#ff8a3c' : '#f04a8a', x + 10 + ((j * 29) % 36) + (j % 2) * (w - 56), 326 + (j % 3) * 9, 4);
      });
      nearPavement(g);
      rect(g, lg(g, 0, 398, 0, 540, '#7d8088', '#5f626b'), 0, 412, W, 70); rect(g, '#d9d2c4', 0, 402, W, 11); for (let x = 20; x < W; x += 90) rect(g, '#f4f1ea', x, 445, 46, 4);
      rect(g, lg(g, 0, 482, 0, 540, '#dcd2c0', '#b5a88f'), 0, 484, W, 56); rect(g, '#f0e8d8', 0, 480, W, 6);
      streetLamp(g, 500, 402, 210);
      if (k.sign) board(g, k.sign, 498, 330, 130, 34, '#2f6f45', '#ffffff', '#f4ecdc', 17);
      if (k.extra) { potted(g, 440, 404, 1); potted(g, 548, 404, 1, '#ff6a8a'); }
    },
    lights(g, k) { if (!k.night) return; streetLampLight(g, 500, 402, 210); facadeLamps(g, 0, 392, 210, 330, { cols: 3, seed: 3, ground: 60 }); facadeLamps(g, 226, 392, 200, 250, { cols: 3, seed: 5, ground: 60 }); facadeLamps(g, 560, 392, 190, 300, { cols: 3, seed: 8, ground: 60 }); facadeLamps(g, 766, 392, 210, 236, { cols: 3, seed: 9, ground: 60 }); },
    live(ctx, k) { k.tree('round', 470, 404, 0.8); gulls(ctx, k, 4, 60); },
  },

  'cha-dokan': {
    sun: [180, 84],
    far(g) { paintBackdrop(g, 322, 'day'); treeline(g, 338, 70, 'far', 251); mudHouse(g, 740, 344, 0.4); grass(g, 340, H); },
    near(g, k) {
      ground(g, 384, ['#e0bb86', '#b98f5c'], 'dirt');
      for (let x = 0; x < W; x += 26) if (x < 240 || x > 740) tuft(g, x, 390, 0.7, 'green', x);
      // Bamboo tea stall with tin roof
      shadow(g, 470, 404, 230, 10);
      rect(g, lg(g, 0, 230, 0, 400, '#8a6238', '#b98a50'), 290, 236, 360, 164); for (let i = 0; i < 30; i++) rect(g, i % 2 ? 'rgba(60,30,6,0.2)' : 'rgba(255,230,170,0.14)', 290 + i * 12, 236, 5, 164);
      [282, 462, 646].forEach((x) => rect(g, lg(g, x, 0, x + 10, 0, '#6b4a22', '#c9a052', '#6b4a22'), x, 210, 10, 194));
      poly(g, lg(g, 0, 160, 0, 236, '#b9c3ca', '#7f8c96'), [[250, 232], [290, 164], [650, 164], [694, 232]]); for (let i = 0; i < 30; i++) line(g, 'rgba(40,50,60,0.25)', 1.6, [[294 + i * 12.2, 166], [254 + i * 15, 231]]);
      // Shelves with biscuits, bananas hanging
      [264, 304].forEach((y, r) => { rect(g, '#6b4424', 306, y + 28, 144, 6); for (let i = 0; i < 6; i++) { rect(g, 'rgba(235,246,250,0.85)', 310 + i * 23, y + 2, 19, 26, 4); for (let j = 0; j < 6; j++) oval(g, ['#e8a03c', '#c4652f', '#fff0c8', '#d94a5a', '#8a5230', '#f2c23c'][(i + r) % 6], 315 + i * 23 + (j % 3) * 5, y + 24 - Math.floor(j / 3) * 7, 3.2); rect(g, '#c8342f', 311 + i * 23, y - 2, 17, 6, 2); } });
      [500, 536, 610].forEach((x) => { line(g, '#4a3a20', 2, [[x, 232], [x, 250]]); for (let i = 0; i < 7; i++) path(g, i % 2 ? '#f7d03c' : '#e8b820', `M${x - 9 + i * 3} 250 q-6 16 1 28 q5 -12 3 -28 Z`); });
      for (let i = 0; i < 6; i++) { rect(g, ['#e2483c', '#2f8f6c', '#f2b63c'][i % 3], 566, 236 + i * 14, 20, 13, 2); }
      rect(g, lg(g, 0, 338, 0, 404, '#a8703c', '#6d4420'), 300, 344, 344, 60, 2); rect(g, '#d9a566', 292, 336, 360, 10, 3);
      // Kettle on a clay stove, glasses
      rect(g, '#8a4a30', 556, 316, 62, 22, 4); path(g, lg(g, 566, 0, 612, 0, '#6d747e', '#e6ebf0', '#7d8590'), 'M566 316 Q560 288 578 284 L600 284 Q616 288 610 316 Z'); path(g, '#8d96a1', 'M566 304 L546 290 L550 286 L570 296 Z'); ring(g, '#3a3f48', 4, 589, 284, 15, PI, TAU);
      for (let i = 0; i < 7; i++) { rect(g, 'rgba(255,255,255,0.7)', 474 + i * 11, 322, 8, 14, 1); rect(g, '#b8622c', 474 + i * 11, 327, 8, 9, 1); }
      board(g, k.sign || 'মায়ের দোয়া টি স্টল', 470, 196, 270, 38, '#c8342f', '#fff3d0', '#f2c14e', 21);
      if (k.furn) { bench(g, 200, 428, 150); bench(g, 750, 428, 150); }
      if (k.extra) { rect(g, '#2f7f9e', 664, 380, 26, 32, 4); rect(g, '#1f5f7a', 662, 376, 30, 6, 2); }
    },
    lights(g, k) { if (k.night) { lampGlow(g, 460, 250); glow(g, 588, 330, 50, '255,140,50', 0.7); } },
    live(ctx, k) { k.tree('big', 60, 396, 1.2); k.tree('banana', 880, 396, 1); smoke(ctx, 548, 284, k.t, 6); const f = sin(k.t * 12) * 2; path(ctx, '#ff9a3c', `M578 336 Q578 324 ${587 + f} 320 Q596 326 596 336 Z`); if (k.wild && !k.night) bird(ctx, 700, 430, 0.8, k.t, 'hen'); fireflies(ctx, k); },
  },

  'chander-desh': {
    space: true,
    sun: [-400, 110],
    far(g) {
      // Earth in the sky
      glow(g, 720, 130, 150, '120,190,255', 0.6);
      oval(g, lg(g, 650, 70, 790, 200, '#7fd0ff', '#2f7fd0', '#123a80'), 720, 130, 74);
      g.save(); g.beginPath(); g.arc(720, 130, 74, 0, TAU); g.clip();
      path(g, '#4fae5c', 'M670 90 Q700 70 730 88 Q742 110 716 120 Q700 150 684 126 Q660 118 670 90 Z M750 130 Q784 120 790 150 Q770 186 748 170 Q736 150 750 130 Z');
      [[700, 104, 40, 5], [750, 124, 36, 4], [710, 160, 48, 6]].forEach(([x, y, a, b]) => oval(g, 'rgba(255,255,255,0.7)', x, y, a, b, -0.2)); oval(g, 'rgba(4,10,40,0.45)', 780, 170, 80); g.restore();
      [[300, 60, '#8a8a9c', 2], [326, 46, '#77778a', 5]].forEach(([b, a, c, s]) => { g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 12) g.lineTo(x, b - a * (0.4 + 0.4 * sin(x * 0.011 + s) + 0.2 * sin(x * 0.041 + s))); g.lineTo(W, H); g.fillStyle = lg(g, 0, b - a, 0, b + 80, c, '#5c5c70'); g.fill(); });
    },
    near(g, k) {
      const d = 'M0 380 Q240 366 480 382 T960 374 V540 H0 Z';
      path(g, lg(g, 0, 370, 0, H, '#c9c9d4', '#9a9aab', '#74748a'), d);
      inside(g, d, () => { [[140, 420, 60], [420, 470, 90], [700, 418, 50], [860, 480, 80], [260, 510, 60], [600, 520, 70], [520, 402, 30], [330, 404, 26]].forEach(([x, y, r]) => { oval(g, 'rgba(255,255,255,0.4)', x, y + 2.6, r, r * 0.22); oval(g, '#7d7d92', x, y, r * 0.96, r * 0.2); oval(g, '#66667c', x + 3, y + 1.4, r * 0.76, r * 0.13); }); });
      rock(g, 60, 398, 70, 44, 3, ['#b9b9c6', '#85859a', '#5a5a70']); rock(g, 910, 402, 90, 54, 6, ['#b9b9c6', '#85859a', '#5a5a70']);
      // Lander
      shadow(g, 250, 402, 110, 10, 0.4);
      line(g, '#c9a23c', 6, [[196, 336], [150, 400]], [[304, 336], [350, 400]], [[230, 340], [214, 402]], [[270, 340], [286, 402]]); [150, 214, 286, 350].forEach((x) => oval(g, '#8a8f9c', x, 402, 15, 4));
      poly(g, lg(g, 180, 0, 320, 0, '#b98a1f', '#ffe08a', '#a87414'), [[186, 296], [314, 296], [326, 340], [174, 340]]); for (let i = 0; i < 8; i++) line(g, 'rgba(90,50,0,0.35)', 1.4, [[190 + i * 17, 296], [184 + i * 18, 340]]);
      path(g, lg(g, 190, 0, 310, 0, '#a9b2bf', '#ffffff', '#98a2b0'), 'M196 296 L204 230 Q250 196 296 230 L304 296 Z'); oval(g, '#33465e', 250, 252, 21); oval(g, '#8fd0ff', 250, 252, 16); rect(g, '#0f7a4a', 212, 276, 24, 14, 1); oval(g, '#e02f3d', 223, 283, 4.4); line(g, '#c9ced8', 3, [[290, 222], [312, 186]]); oval(g, '#e6eaf0', 314, 182, 14, 6, 0.7);
      if (k.extra) { line(g, '#e6eaf0', 4, [[600, 408], [600, 280]]); rect(g, '#0f7a4a', 602, 282, 72, 44, 1); oval(g, '#e02f3d', 634, 304, 13); for (let i = 0; i < 7; i++) oval(g, 'rgba(70,70,90,0.5)', 380 + i * 32, 424 + (i % 2) * 8, 8, 3.4); }
      if (k.sign) board(g, k.sign, 790, 380, 160, 36, '#26304a', '#ffffff', '#8fd0ff', 18);
      if (k.furn) rock(g, 480, 424, 90, 34, 12, ['#d3d3de', '#9898ac', '#6a6a80']);
    },
    live(ctx, k) { const u = (k.t * 0.12) % 1; if (u < 0.12) line(ctx, `rgba(255,255,255,${1 - u * 8})`, 2, [[300 + u * 1400, 60 + u * 400], [270 + u * 1400, 48 + u * 400]]); const b = 0.4 + 0.6 * Math.abs(sin(k.t * 2)); glow(ctx, 314, 182, 18, '255,80,80', b); },
  },
};
function shelfDots(g, x, y, w, h) {
  const r = rng(9);
  for (let j = 0; j < 4; j++) { rect(g, 'rgba(60,50,40,0.5)', x, y + (j * h) / 4 + 16, w, 2); for (let i = 0; i < w / 9; i++) rect(g, ['#e2483c', '#f2b63c', '#2f8f6c', '#2f7fc0'][Math.floor(r() * 4)], x + 2 + i * 9, y + (j * h) / 4 + 4, 7, 12, 1); }
}
function lampGlow(g, x, y) { oval(g, '#fff1b8', x, y, 6, 8); glow(g, x, y + 20, 170, '255,206,120', 0.6); }
