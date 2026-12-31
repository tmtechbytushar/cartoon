// More outdoor scenes for stories. Same parts as scenesOutdoor.js.

import { paintBackdrop, paintGround, paintRidge, paintRipples, rng } from './sceneArt.js';
import {
  W, H, lg, glow, rect, poly, line, oval, path, shadow, text, board, leaves, treeline, trunk, bamboo, tuft, potted,
  mudHouse, mudHouseLamps, haystack, clothesline, shopFront, streetLamp, streetLampLight, bird, smoke, sailBoat, bigTree,
  panelDoor, shutterWindow,
} from './sceneKit.js';
import { drawProBench } from './furniture.js';
import { drawBus } from './vehicles.js';
import {
  grass, dirtRoad, water, sunGlitter, fence, signpost, flowers, gulls, butterflies, fireflies, heron, skyline, skylineLamps,
  wires, pole, nearPavement,
} from './scenesOutdoor.js';

const clipTo = (g, d, draw) => {
  g.save();
  g.clip(new Path2D(d));
  draw();
  g.restore();
};

/** Bangladesh flag moving in the wind. */
function flag(ctx, k, x, y, w) {
  const h = w * 0.6;
  const n = 9;
  const dy = (u) => Math.sin(k.t * 4 - u * 5) * 4 * u;
  for (let i = 0; i < n; i++) {
    const a = i / n;
    const b = (i + 1) / n;
    const lit = Math.cos(k.t * 4 - a * 5) * 0.12;
    const pts = [[x + a * w, y + dy(a)], [x + b * w + 0.6, y + dy(b)], [x + b * w + 0.6, y + h + dy(b)], [x + a * w, y + h + dy(a)]];
    poly(ctx, k.shade('#0f7a4d'), pts);
    poly(ctx, lit > 0 ? `rgba(255,255,255,${lit})` : `rgba(0,0,0,${-lit})`, pts);
  }
  oval(ctx, k.shade('#e0283c'), x + w * 0.45, y + h / 2 + dy(0.45), w * 0.2);
}

function mist(ctx, k, y, a = 0.3, n = 3) {
  for (let m = 0; m < n; m++) {
    ctx.save();
    ctx.translate(((k.t * (12 + m * 6) + m * 390) % (W + 460)) - 230, y + m * 16);
    ctx.scale(1, 0.2);
    glow(ctx, 0, 0, 240, k.night ? '150,168,214' : '236,242,248', a);
    ctx.restore();
  }
}

function rock(g, x, y, w, h, seed, col = ['#a7a59f', '#77766f', '#4c4c4a']) {
  const r = rng(seed);
  const pts = [[-0.5, 0], [-0.47, -0.4 - r() * 0.2], [-0.25, -0.8 - r() * 0.16], [0.08, -1], [0.34, -0.74 - r() * 0.16], [0.49, -0.34], [0.5, 0]].map(([a, b]) => [x + a * w, y + b * h]);
  shadow(g, x, y, w * 0.56, h * 0.1);
  poly(g, lg(g, x - w / 2, y - h, x + w / 2, y, ...col), pts);
  poly(g, 'rgba(255,255,255,0.18)', [pts[1], pts[2], pts[3], [x - w * 0.06, y - h * 0.62], [x - w * 0.3, y - h * 0.4]]);
  poly(g, 'rgba(20,20,30,0.16)', [pts[3], pts[4], pts[5], pts[6], [x + w * 0.12, y - h * 0.3]]);
}

/** Earth grave with a low bamboo fence and a name stone. */
function grave(g, x, y, s, seed) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  shadow(g, 0, 2, 66, 8, 0.3);
  path(g, lg(g, 0, -24, 0, 2, '#9a8058', '#5f4b32'), 'M-56 2 Q-46 -24 0 -25 Q46 -24 56 2 Z');
  for (let i = 0; i < 8; i++) tuft(g, -44 + i * 13, -6 - Math.sin((i / 7) * Math.PI) * 13, 0.36, 'deep', seed + i);
  for (let i = 0; i < 12; i++) rect(g, lg(g, 0, -26, 0, 4, '#c9a662', '#86662f'), -64 + i * 11.4, -23 + (i % 3) * 2, 3.4, 28 - (i % 3) * 2, 1);
  rect(g, '#94723a', -66, -17, 132, 3, 1);
  rect(g, '#94723a', -66, -6, 132, 3, 1);
  rect(g, lg(g, 58, 0, 84, 0, '#dcd9d0', '#a19d94'), 60, -44, 25, 48, [11, 11, 0, 0]);
  line(g, 'rgba(50,50,60,0.55)', 1.6, [[66, -30], [79, -30]], [[66, -24], [79, -24]], [[66, -18], [75, -18]]);
  g.restore();
}

export const OUTDOOR2 = {
  uthan: {
    sun: [560, 78],
    far(g) {
      paintBackdrop(g, 330, 'day');
      treeline(g, 338, 74, 'far', 21);
      treeline(g, 348, 58, 'deep', 27);
      rect(g, lg(g, 0, 344, 0, H, '#9ccf66', '#5c9a48'), 0, 344, W, H - 344);
    },
    near(g, k) {
      bamboo(g, 452, 372, 210, 10, 4);
      if (k.extra) fence(g, 384, 610, 380, 46);
      mudHouse(g, 66, 392, 1.06, { open: true, wall: '#d2a06e' });
      mudHouse(g, 640, 388, 0.92, { roof: 'thatch', wall: '#c08d5e', door: '#7a4a2a' });
      // Swept clay yard
      const yard = 'M0 396 Q480 384 960 396 L960 540 L0 540 Z';
      path(g, lg(g, 0, 388, 0, H, '#e6c597', '#c69a68', '#a97b4d'), yard);
      clipTo(g, yard, () => {
        paintGround(g, 388, 'dirt', 'day');
        g.strokeStyle = 'rgba(255,240,210,0.16)';
        g.lineWidth = 2;
        for (let i = 0; i < 16; i++) {
          g.beginPath();
          g.arc(60 + i * 62, 560, 90 + (i % 3) * 16, Math.PI * 1.2, Math.PI * 1.8);
          g.stroke();
        }
      });
      for (let x = 0; x < W; x += 24) if (x < 60 || (x > 400 && x < 630) || x > 910) tuft(g, x, 396, 0.6, 'green', x);
      if (k.extra) {
        clothesline(g, 408, 398, 190, [[0.06, 40, 58, '#c9546a', '#f5d06a'], [0.32, 30, 40, '#f3efe4'], [0.52, 34, 52, '#2f7f9e', '#ffffff'], [0.76, 30, 44, '#e0a336']]);
        haystack(g, 604, 398, 0.62);
        // Clay stove with a cooking pot
        shadow(g, 452, 412, 42, 6);
        path(g, lg(g, 0, 386, 0, 412, '#b9764a', '#7d482a'), 'M416 412 Q418 386 436 384 L470 384 Q486 386 488 412 Z');
        oval(g, '#2a1410', 452, 403, 13, 9);
        path(g, lg(g, 432, 0, 472, 0, '#6d737c', '#c2c8cf', '#7c828b'), 'M434 368 L470 368 Q478 384 462 388 L442 388 Q426 384 434 368 Z');
        oval(g, '#4a4e57', 452, 368, 19, 4);
        // Pitchers
        [[372, 1], [394, 0.8]].forEach(([x, s]) => {
          shadow(g, x, 411, 17 * s, 4);
          path(g, lg(g, x - 16 * s, 0, x + 16 * s, 0, '#8a4322', '#dd8a5a', '#93492a'), `M${x - 6 * s} ${376 + (1 - s) * 30} L${x + 6 * s} ${376 + (1 - s) * 30} Q${x + 22 * s} ${394} ${x + 9 * s} 411 L${x - 9 * s} 411 Q${x - 22 * s} ${394} ${x - 6 * s} ${376 + (1 - s) * 30} Z`);
          rect(g, '#e8a57a', x - 9 * s, 372 + (1 - s) * 30, 18 * s, 5, 2);
        });
      }
      if (k.furn) drawProBench(g, 770, 420, 150, { hasBackrest: false, woodMain: '#8a5a34', woodLight: '#b77f4c' });
      signpost(g, 540, 410, k.sign);
    },
    lights(g, k) {
      if (!k.night) return;
      mudHouseLamps(g, 66, 392, 1.06);
      mudHouseLamps(g, 640, 388, 0.92);
    },
    live(ctx, k) {
      k.tree('banana', 24, 400, 1.06);
      k.tree('big', 926, 402, 1.08, -1);
      if (k.extra) {
        const f = Math.sin(k.t * 11) * 2;
        glow(ctx, 452, 402, 34, '255,150,60', 0.5);
        path(ctx, '#ff9a3c', `M443 410 Q442 398 ${451 + f} 392 Q462 400 461 410 Z`);
        path(ctx, '#ffe08a', `M448 410 Q448 402 ${452 + f} 398 Q457 404 456 410 Z`);
        smoke(ctx, 452, 362, k.t, 5);
      }
      if (k.wild && !k.night) {
        bird(ctx, 556, 424, 0.95, k.t, 'hen');
        bird(ctx, 590, 430, 0.8, k.t + 1, 'white', -1);
        bird(ctx, 524, 432, 0.6, k.t + 1.7, 'hen', -1);
      }
      butterflies(ctx, k, 350);
      fireflies(ctx, k);
    },
  },

  'village-road': {
    sun: [480, 118],
    far(g) {
      paintBackdrop(g, 318, 'day');
      treeline(g, 324, 34, 'far', 31);
      mudHouse(g, 196, 330, 0.3, { roof: 'thatch' });
      mudHouse(g, 690, 330, 0.28);
      treeline(g, 330, 22, 'deep', 34, -20, 420);
      treeline(g, 330, 22, 'deep', 38, 540, 980);
    },
    near(g, k) {
      grass(g, 326, H, ['#c5df7c', '#86c258', '#458f47']);
      // Paddy plots on both sides
      [[0, 332, 430], [530, 332, W]].forEach(([a, y, b], side) => {
        for (let i = 0; i < 5; i++) {
          const y0 = y + i * i * 3.4;
          const y1 = y + (i + 1) * (i + 1) * 3.4 - 2;
          const e0 = side ? 500 + (y0 - 326) * 1.5 : 460 - (y0 - 326) * 1.5;
          const e1 = side ? 500 + (y1 - 326) * 1.5 : 460 - (y1 - 326) * 1.5;
          poly(g, ['#d9e07a', '#a8d160', '#c9da6c', '#8cc454', '#b5d765'][(i + side) % 5], side ? [[e0, y0], [b, y0], [b, y1], [e1, y1]] : [[a, y0], [e0, y0], [e1, y1], [a, y1]]);
        }
      });
      // The road runs away to the horizon
      const way = 'M474 326 L486 326 Q520 372 640 420 L320 420 Q440 372 474 326 Z';
      path(g, lg(g, 0, 326, 0, 420, '#f0d3a4', '#d4a872'), way);
      clipTo(g, way, () => {
        path(g, 'rgba(130,190,80,0.6)', 'M479 326 L481 326 Q484 376 500 420 L462 420 Q476 376 479 326 Z');
      });
      dirtRoad(g, 404, 498);
      flowers(g, 506, 535, 24, 13);
      if (k.extra) {
        // Culvert wall and milestone
        [[250, 1], [712, -1]].forEach(([x]) => {
          rect(g, 'rgba(40,24,30,0.25)', x - 32, 402, 72, 7, 3);
          rect(g, lg(g, 0, 376, 0, 406, '#e9e2d4', '#b3a996'), x - 34, 378, 70, 27, 3);
          rect(g, '#f6f1e6', x - 37, 374, 76, 7, 2);
          rect(g, '#c8402f', x - 34, 388, 70, 6);
        });
      }
      if (k.furn) drawProBench(g, 842, 416, 118, { hasBackrest: false, woodMain: '#8a5a34', woodLight: '#b77f4c' });
      signpost(g, 610, 408, k.sign);
    },
    live(ctx, k) {
      [[430, 340, 0.3], [530, 340, 0.3], [392, 354, 0.48], [572, 354, 0.48], [330, 372, 0.74], [638, 372, 0.74]].forEach(([x, y, s], i) => k.tree('palm', x, y, s, i % 2 ? 1 : -1));
      k.tree('palm', 120, 404, 1.42, -1);
      k.tree('palm', 836, 402, 1.36, 1);
      k.tree('banana', 48, 408, 0.86);
      gulls(ctx, k, 7, 130);
      butterflies(ctx, k, 390);
      fireflies(ctx, k, 22);
    },
  },

  'pukur-ghat': {
    sun: [250, 84],
    far(g) {
      paintBackdrop(g, 292, 'day', false);
      treeline(g, 300, 104, 'far', 41);
      mudHouse(g, 90, 312, 0.42);
      mudHouse(g, 760, 312, 0.4, { roof: 'thatch' });
      treeline(g, 314, 40, 'green', 44, 240, 740);
      rect(g, lg(g, 0, 308, 0, 324, '#8cc25c', '#5c7d3a'), 0, 308, W, 18);
      water(g, 320, 440, ['#b9dfca', '#5fae9e', '#2f7f7f']);
    },
    mid(ctx, k) {
      sunGlitter(ctx, k, 324, 80);
      paintRipples(ctx, 324, 96, k.tod, k.t);
      const c = k.shade;
      // Water lilies
      [[90, 352], [146, 366], [210, 346], [760, 356], [826, 370], [890, 348], [690, 340]].forEach(([x, y], i) => {
        const b = y + Math.sin(k.t * 1.2 + i) * 1.2;
        oval(ctx, c('#3f8f55'), x, b, 17, 5);
        oval(ctx, c('#5fb06a'), x + 14, b + 6, 12, 4);
        if (i % 2 === 0) [-7, -3.5, 0, 3.5, 7].forEach((d, j) => oval(ctx, c(j % 2 ? '#ffd3e2' : '#f58fb4'), x + d, b - 7 + Math.abs(d) * 0.4, 2.6, 7, d * 0.09));
      });
      if (k.wild && !k.night) [0, 34, 64].forEach((d, i) => bird(ctx, 330 + ((k.t * 7) % 260) - d, 350 + i * 4, 0.8, k.t + i, 'duck'));
    },
    near(g, k) {
      const bank = 'M0 396 Q200 412 336 408 L624 408 Q780 412 960 394 L960 540 L0 540 Z';
      path(g, '#5d5a30', 'M0 388 Q200 404 336 402 L624 402 Q780 404 960 386 L960 420 L0 420 Z');
      path(g, lg(g, 0, 394, 0, H, '#a5d56c', '#66b053', '#37803e'), bank);
      clipTo(g, bank, () => {
        paintGround(g, 392, 'grass', 'day');
        path(g, '#dcb683', 'M0 470 Q480 436 960 472 L960 512 Q480 484 0 508 Z');
      });
      // Brick steps going down to the water
      [[356, 300], [366, 316], [377, 332], [389, 350]].forEach(([y, w], i) => {
        rect(g, lg(g, 0, y, 0, y + 13, '#d98a68', '#9c4f38'), 480 - w / 2, y, w, 14);
        rect(g, '#f0b596', 480 - w / 2, y, w, 3);
        for (let x = 480 - w / 2 + 8 + (i % 2) * 9; x < 480 + w / 2; x += 19) rect(g, 'rgba(90,30,20,0.25)', x, y + 3, 1.4, 11);
      });
      // Seats with rounded backs on both sides
      [[262, 1], [698, -1]].forEach(([x, d]) => {
        shadow(g, x, 424, 78, 8);
        path(g, lg(g, 0, 340, 0, 420, '#f1e6d2', '#c5b293'), `M${x - 60} 420 L${x - 60} 374 Q${x - 60 + (d > 0 ? 0 : 20)} 340 ${x} 338 Q${x + 60 - (d > 0 ? 20 : 0)} 340 ${x + 60} 374 L${x + 60} 420 Z`);
        rect(g, 'rgba(120,80,50,0.28)', x - 46, 366, 92, 24, 8);
        rect(g, '#fbf3e4', x - 66, 392, 132, 9, 3);
        rect(g, lg(g, 0, 400, 0, 424, '#d8886a', '#8f4833'), x - 62, 401, 124, 23, 2);
        rect(g, 'rgba(255,220,190,0.35)', x - 62, 411, 124, 1.6);
      });
      rect(g, lg(g, 0, 402, 0, 432, '#e2a07e', '#b3654a'), 306, 402, 348, 26, 2);
      for (let j = 0; j < 2; j++) for (let x = 310 + j * 14; x < 650; x += 29) rect(g, 'rgba(90,30,20,0.2)', x, 404 + j * 12, 1.6, 11);
      rect(g, 'rgba(90,30,20,0.25)', 306, 414, 348, 1.5);
      for (let x = 4; x < W; x += 28) if (x < 180 || x > 780) tuft(g, x, 408, 0.7, 'green', x);
      signpost(g, 852, 430, k.sign);
      flowers(g, 514, 536, 20, 21);
    },
    live(ctx, k) {
      k.tree('big', 74, 414, 1.24);
      k.tree('palm', 172, 398, 1.05, -1);
      k.tree('palm', 906, 408, 1.36, -1);
      butterflies(ctx, k, 400);
      fireflies(ctx, k, 24);
    },
  },

  pahar: {
    sun: [700, 86],
    far(g) {
      const r = rng(12);
      [
        [250, 120, 1, ['#a9c6e0', '#c9e0ee', '#8aaece'], 0, 0.6],
        [282, 116, 2.6, ['#84b3b0', '#aed6c4', '#5f97a0'], 240, 0.5],
        [318, 104, 4.4, ['#5f9f7e', '#93cc8a', '#3f8068'], 520, 0.42],
        [352, 84, 6.1, ['#4c9457', '#8ac66a', '#2f7048'], 760, 0.16],
      ].forEach(([base, amp, s, cols, woods, mist], i) => {
        paintRidge(g, {
          at: (x) => base - amp * (0.5 + 0.34 * Math.sin(x * (0.006 + i * 0.0012) + s) + 0.16 * Math.sin(x * 0.017 + s * 3)) - (i ? 1.2 : 5) * Math.sin(x * 0.11 + s),
          seed: s + 2, cols, woods, mist: [base - amp * 0.5, base + 24, '236,248,250', mist],
        });
        // Clouds resting in the valleys
        if (i < 3) for (let j = 0; j < 9; j++) oval(g, 'rgba(255,255,255,0.2)', r() * W, base + 4 + r() * 16, 60 + r() * 90, 6 + r() * 8);
      });
      // Jum fields on the slopes
      for (let i = 0; i < 7; i++) path(g, i % 2 ? 'rgba(214,224,120,0.7)' : 'rgba(120,184,86,0.8)', `M${60 + i * 8} ${322 + i * 8} Q${200} ${302 + i * 8} ${360 - i * 6} ${326 + i * 8} L${360 - i * 6} ${331 + i * 8} Q200 ${308 + i * 8} ${60 + i * 8} ${328 + i * 8} Z`);
      treeline(g, 372, 26, 'deep', 48, 380, 980);
    },
    mid(ctx, k) {
      mist(ctx, k, 296, 0.5);
    },
    near(g, k) {
      const top = 'M0 384 Q180 372 380 392 T700 392 Q850 384 960 372 L960 540 L0 540 Z';
      path(g, '#6d4f30', 'M0 378 Q180 366 380 386 T700 386 Q850 378 960 366 L960 420 L0 420 Z');
      path(g, lg(g, 0, 376, 0, H, '#a8d66a', '#64ad50', '#357c3d'), top);
      clipTo(g, top, () => {
        paintGround(g, 372, 'grass', 'day');
        path(g, '#d59a63', 'M960 420 Q700 418 520 448 Q300 482 0 476 L0 514 Q340 520 560 484 Q740 456 960 462 Z');
        path(g, 'rgba(255,226,180,0.3)', 'M960 420 Q700 418 520 448 Q300 482 0 476 L0 482 Q300 488 520 455 Q700 425 960 427 Z');
      });
      // House on bamboo stilts
      const x = 88;
      [0, 52, 104, 156, 204].forEach((d) => rect(g, lg(g, x + d, 0, x + d + 8, 0, '#6b4a22', '#b98e4c', '#7b5629'), x + d, 330, 8, 74));
      line(g, '#7b5629', 4, [[x + 4, 398], [x + 104, 338]], [[x + 108, 398], [x + 206, 338]]);
      rect(g, lg(g, 0, 324, 0, 338, '#d3a75c', '#8a6430'), x - 14, 324, 246, 13, 2);
      rect(g, lg(g, 0, 232, 0, 326, '#d8b371', '#a97f42'), x + 4, 232, 204, 93);
      for (let i = 0; i < 20; i++) rect(g, i % 2 ? 'rgba(90,56,16,0.22)' : 'rgba(255,236,180,0.2)', x + 6 + i * 10.2, 232, 4.4, 93);
      for (let i = 1; i < 4; i++) rect(g, 'rgba(90,56,16,0.3)', x + 4, 232 + i * 23, 204, 3);
      rect(g, '#3a2413', x + 84, 250, 40, 75, 2);
      rect(g, '#7b5629', x + 80, 246, 48, 6, 1);
      [[24, 258], [148, 258]].forEach(([d, y]) => {
        rect(g, '#7b5629', x + d - 3, y - 3, 42, 34, 2);
        rect(g, '#46301c', x + d, y, 36, 28);
        [9, 18, 27].forEach((b) => rect(g, '#b98e4c', x + d + b, y, 2.6, 28));
      });
      path(g, lg(g, 0, 150, 0, 246, '#d8b35e', '#a07a34', '#6d5020'), `M${x - 34} 246 L${x + 34} 156 L${x + 176} 156 L${x + 246} 246 Q${x + 106} 256 ${x - 34} 246 Z`);
      for (let i = 0; i < 26; i++) line(g, 'rgba(80,52,14,0.3)', 1.3, [[x + 38 + i * 5.4, 158], [x - 30 + i * 11, 246]]);
      if (k.extra) {
        // Ladder, porch rail
        line(g, '#8a6430', 5, [[x + 90, 330], [x + 76, 412]], [[x + 118, 330], [x + 112, 414]]);
        for (let i = 0; i < 5; i++) line(g, '#b98e4c', 4, [[x + 88 - i * 2.8, 344 + i * 15], [x + 117 - i, 344 + i * 15]]);
        for (let i = 0; i < 9; i++) if (i < 3 || i > 4) rect(g, '#b98e4c', x - 10 + i * 28, 304, 4, 22);
        rect(g, '#8a6430', x - 14, 302, 84, 4, 1);
        rect(g, '#8a6430', x + 126, 302, 106, 4, 1);
        rock(g, 640, 412, 84, 42, 4);
        rock(g, 700, 416, 46, 24, 9);
      }
      if (k.furn) drawProBench(g, 520, 420, 128, { hasBackrest: false, woodMain: '#7b5629', woodLight: '#b98e4c' });
      flowers(g, 396, 414, 16, 5);
      flowers(g, 516, 536, 18, 9);
      signpost(g, 780, 420, k.sign);
    },
    lights(g, k) {
      if (k.night) glow(g, 192, 290, 110, '255,196,104', 0.6);
    },
    live(ctx, k) {
      k.tree('banana', 36, 398, 1);
      k.tree('round', 892, 392, 1.1);
      gulls(ctx, k, 6, 120);
      butterflies(ctx, k, 400);
      fireflies(ctx, k);
    },
  },

  jhorna: {
    sun: [170, 74],
    far(g) {
      treeline(g, 250, 150, 'far', 52);
      rect(g, lg(g, 0, 240, 0, 400, '#8fc3a0', '#5f9f7e'), 0, 246, W, 160);
    },
    near(g, k) {
      const r = rng(14);
      // Cliff blocks
      const cliff = 'M210 400 L226 210 L262 120 L330 74 L420 52 L560 50 L650 78 L720 130 L752 220 L770 400 Z';
      path(g, lg(g, 210, 60, 770, 400, '#9a968a', '#75736c', '#474946'), cliff);
      clipTo(g, cliff, () => {
        for (let i = 0; i < 70; i++) {
          const x = 210 + r() * 540;
          const y = 50 + r() * 340;
          const w = 34 + r() * 60;
          const h = 20 + r() * 34;
          poly(g, ['rgba(255,255,245,0.12)', 'rgba(24,28,34,0.16)', 'rgba(120,116,96,0.3)'][i % 3], [[x, y], [x + w * 0.8, y - 5], [x + w, y + h * 0.6], [x + w * 0.5, y + h], [x - 6, y + h * 0.7]]);
        }
        for (let i = 0; i < 16; i++) line(g, 'rgba(20,24,30,0.3)', 1.6, [[230 + r() * 500, 60 + r() * 300], [230 + r() * 500, 60 + r() * 300]].map(([x, y], j, a) => (j ? [a[0][0] + 20 + r() * 20, a[0][1] + 26 + r() * 20] : [x, y])));
      });
      path(g, 'rgba(24,34,44,0.42)', 'M412 60 L566 60 L584 396 L396 396 Z');
      leaves(g, [[226, 190, 34], [250, 130, 38], [310, 80, 40], [380, 56, 34], [606, 58, 36], [676, 92, 40], [730, 150, 38], [752, 214, 32]], 'deep', 8, 46);
      leaves(g, [[288, 250, 17], [330, 180, 15], [652, 200, 18], [694, 290, 20], [262, 320, 22]], 'green', 18, 40);
      const bank = 'M0 392 Q200 380 330 404 Q490 422 640 404 Q780 382 960 390 L960 540 L0 540 Z';
      path(g, lg(g, 0, 356, 0, 424, '#c5ecec', '#5fb0bf', '#317f99'), 'M200 366 L770 366 L800 430 L170 430 Z');
      path(g, '#4d5a38', 'M0 386 Q200 374 330 398 Q490 416 640 398 Q780 376 960 384 L960 420 Q600 430 480 420 L0 420 Z');
      path(g, lg(g, 0, 386, 0, H, '#93c862', '#58a04b', '#2f7440'), bank);
      clipTo(g, bank, () => {
        paintGround(g, 382, 'grass', 'day');
        path(g, 'rgba(214,190,150,0.85)', 'M0 466 Q480 440 960 468 L960 504 Q480 482 0 506 Z');
      });
      [[212, 408, 86, 52, 3], [292, 416, 54, 28, 6], [742, 408, 94, 56, 5], [664, 416, 50, 26, 8], [148, 412, 46, 24, 11]].forEach((a) => rock(g, ...a));
      for (let x = 0; x < W; x += 30) if (x < 140 || x > 800) tuft(g, x, 400, 0.9, 'deep', x);
      if (k.furn) drawProBench(g, 846, 432, 124, { hasBackrest: false, woodMain: '#7b5629', woodLight: '#a87a48' });
      signpost(g, 90, 432, k.sign);
      flowers(g, 512, 536, 18, 31);
    },
    live(ctx, k) {
      // Falling water
      const c = k.shade;
      const d = 'M424 58 Q490 48 556 58 L568 392 Q490 410 412 392 Z';
      path(ctx, lg(ctx, 0, 50, 0, 400, c('#eefaff'), c('#b4deee'), c('#e4f6fb')), d);
      ctx.save();
      ctx.clip(new Path2D(d));
      for (let i = 0; i < 46; i++) {
        const u = (i * 0.618) % 1;
        const x = 416 + u * 148;
        const l = 40 + ((i * 37) % 60);
        const y = 30 + ((k.t * (250 + ((i * 53) % 130)) + i * 71) % 420);
        ctx.strokeStyle = i % 3 ? 'rgba(255,255,255,0.6)' : k.night ? 'rgba(40,70,120,0.4)' : 'rgba(90,160,190,0.42)';
        ctx.lineWidth = 2 + (i % 3) * 1.6;
        ctx.beginPath();
        ctx.moveTo(x, y - l);
        ctx.lineTo(x + (u - 0.5) * 5, y);
        ctx.stroke();
      }
      ctx.restore();
      for (let i = 0; i < 12; i++) {
        const u = (k.t * 0.5 + i / 12) % 1;
        oval(ctx, `rgba(255,255,255,${0.34 * (1 - u)})`, 490 + (i - 5.5) * (14 + u * 7), 396 - u * 20, 16 + u * 22, 7 + u * 11);
      }
      k.tree('big', 60, 404, 1.2);
      k.tree('banana', 160, 404, 0.8);
      k.tree('big', 916, 402, 1.24, -1);
      butterflies(ctx, k, 420);
      fireflies(ctx, k);
    },
  },

  'school-yard': {
    sun: [860, 70],
    far(g) {
      paintBackdrop(g, 330, 'day');
      treeline(g, 344, 86, 'far', 61);
      treeline(g, 352, 50, 'deep', 65);
      rect(g, lg(g, 0, 350, 0, 420, '#8cc25c', '#4f8f48'), 0, 350, W, 70);
    },
    near(g, k) {
      grass(g, 372, H, ['#aedb70', '#74bd55', '#3f8c46']);
      // Long school building with a veranda
      shadow(g, 470, 394, 380, 12, 0.3);
      rect(g, lg(g, 0, 190, 0, 384, '#f7dc92', '#e2b45c'), 120, 196, 700, 188);
      rect(g, '#a8442f', 120, 344, 700, 40);
      for (let i = 0; i < 5; i++) {
        const x = 146 + i * 138;
        if (i === 2) {
          rect(g, '#8d5630', x + 12, 232, 74, 152, 2);
          panelDoor(g, x + 16, 238, 66, 146, '#2f7f5c');
        } else {
          shutterWindow(g, x + 6, 246, 46, 62, '#2f7f5c');
          shutterWindow(g, x + 66, 246, 46, 62, '#2f7f5c');
        }
      }
      rect(g, 'rgba(60,20,40,0.22)', 120, 214, 700, 16);
      path(g, lg(g, 0, 138, 0, 216, '#c65a40', '#963726'), 'M88 216 L142 142 L798 142 L852 216 Z');
      for (let x = 100; x < 850; x += 15) line(g, 'rgba(70,14,10,0.25)', 1.6, [[142 + (x - 88) * 0.859, 143], [x, 215]]);
      rect(g, '#f6e8c8', 84, 212, 772, 8, 2);
      for (let i = 0; i < 6; i++) {
        const x = 112 + i * 142;
        rect(g, lg(g, x, 0, x + 13, 0, '#e8dcc2', '#ffffff', '#c9bb9d'), x, 220, 13, 166);
        rect(g, '#d8caa8', x - 3, 378, 19, 9);
      }
      rect(g, '#d8caa8', 100, 384, 740, 9, 1);
      rect(g, '#b8a884', 390, 392, 160, 7, 1);
      board(g, k.sign || 'সবুজবাগ সরকারি প্রাথমিক বিদ্যালয়', 470, 180, 350, 40, '#1f6a4c', '#fff6dc', '#f3dca0', 19);
      path(g, lg(g, 0, 396, 0, H, '#e8c692', '#cf9f69'), 'M404 398 L536 398 Q590 460 700 540 L240 540 Q350 460 404 398 Z');
      if (k.extra) {
        // Flag stand
        [[78, 8, 0], [56, 8, -8], [36, 8, -16]].forEach(([w, h, d]) => rect(g, d ? '#f2ead8' : '#d8caa8', 266 - w / 2, 404 + d, w, h, 1));
        rect(g, lg(g, 263, 0, 269, 0, '#9aa3ad', '#f0f3f5', '#9aa3ad'), 263, 84, 6, 308);
        oval(g, '#e8b93c', 266, 82, 5);
        for (let i = 0; i < 7; i++) {
          potted(g, 150 + i * 108 + (i > 2 ? 30 : 0) - (i === 1 ? 40 : 0), 404, 0.6, ['#f07c98', '#f5b942', '#e65a4c'][i % 3]);
        }
        // Tube well
        shadow(g, 742, 424, 40, 6);
        rect(g, '#c9bfae', 706, 416, 74, 9, 2);
        rect(g, lg(g, 736, 0, 748, 0, '#1f6a4c', '#4fae83', '#1f6a4c'), 736, 366, 12, 52);
        line(g, '#1f6a4c', 6, [[742, 368], [712, 356], [704, 382]], [[748, 380], [766, 380], [766, 390]]);
      }
      if (k.furn) drawProBench(g, 636, 432, 122, { hasBackrest: false, woodMain: '#8a5a34', woodLight: '#b77f4c' });
      flowers(g, 512, 536, 18, 41);
    },
    lights(g, k) {
      if (!k.night) return;
      [300, 640].forEach((x) => glow(g, x, 240, 110, '255,214,140', 0.42));
    },
    live(ctx, k) {
      if (k.extra) flag(ctx, k, 269, 92, 82);
      k.tree('big', 50, 404, 1.16);
      k.tree('big', 916, 400, 1.12, -1);
      gulls(ctx, k, 5, 90);
      butterflies(ctx, k, 410);
      fireflies(ctx, k, 10);
    },
  },

  highway: {
    sun: [780, 84],
    far(g) {
      paintBackdrop(g, 326, 'day');
      treeline(g, 334, 36, 'far', 71);
      grass(g, 332, 402, ['#c5df7c', '#86c258', '#5fa84c']);
      for (let i = 0; i < 4; i++) path(g, ['#d9dd7e', '#a9cf62', '#cfe07a', '#93c558'][i], `M0 ${344 + i * 8} L${W} ${340 + i * 8} L${W} ${346 + i * 9} L0 ${350 + i * 9} Z`);
      mudHouse(g, 420, 352, 0.36);
      treeline(g, 356, 26, 'deep', 74, 330, 420);
      treeline(g, 356, 30, 'deep', 77, 540, 680);
    },
    near(g, k) {
      // Embankment and road
      path(g, lg(g, 0, 372, 0, 400, '#8fc75c', '#5a9a48'), `M0 378 L${W} 374 L${W} 404 L0 404 Z`);
      for (let x = 0; x < W; x += 26) tuft(g, x, 384, 0.5, 'green', x);
      rect(g, lg(g, 0, 392, 0, 462, '#6f7382', '#4d505f'), 0, 392, W, 72);
      paintGround(g, 392, 'road', 'day', 464);
      rect(g, '#f4efe2', 0, 396, W, 3);
      rect(g, '#f4efe2', 0, 455, W, 3);
      for (let x = -20; x < W; x += 104) poly(g, '#ffd65c', [[x + 5, 424], [x + 58, 424], [x + 55, 429], [x, 429]]);
      // Hard shoulder in front
      rect(g, lg(g, 0, 463, 0, H, '#d8bb90', '#b28a5c'), 0, 463, W, H - 463);
      paintGround(g, 463, 'dirt', 'day');
      // Guard rail
      for (let x = 18; x < W; x += 92) rect(g, lg(g, x, 0, x + 8, 0, '#8d96a0', '#d3d9de', '#8d96a0'), x, 362, 8, 32);
      rect(g, lg(g, 0, 362, 0, 380, '#f2f5f7', '#a3adb6', '#dfe5e9'), 0, 362, W, 15, 2);
      [128, 472, 816].forEach((x) => pole(g, x, 366, 250));
      line(g, 'rgba(38,28,44,0.55)', 1.3, ...[0, 1, 2].map((i) => Array.from({ length: 49 }, (_, j) => {
        const x = j * 20;
        const u = ((x - 128 + 344) % 344) / 344;
        return [x, 128 + i * 7 + 4 * u * (1 - u) * 26];
      })));
      if (k.extra) {
        // Overhead direction board
        g.save();
        g.translate(-56, 0);
        [628, 768].forEach((x) => rect(g, lg(g, x, 0, x + 8, 0, '#8d96a0', '#d3d9de'), x, 196, 8, 180));
        rect(g, 'rgba(10,20,30,0.25)', 604, 172, 196, 90, 5);
        rect(g, '#fdfefe', 600, 166, 196, 90, 6);
        rect(g, '#12704a', 604, 170, 188, 82, 4);
        text(g, k.sign || 'ঢাকা', 698, 195, 25, '#ffffff', 176);
        text(g, k.sign ? 'সামনে চলুন ↑' : 'চট্টগ্রাম  ২৪৮ কি.মি. ↑', 698, 230, 15, '#fff2c2', 176);
        g.restore();
        // Kilometre stone
        shadow(g, 250, 384, 18, 4);
        rect(g, '#fbf7ec', 238, 348, 24, 36, [12, 12, 0, 0]);
        rect(g, '#f0b73c', 238, 348, 24, 14, [12, 12, 0, 0]);
        text(g, '১২', 250, 373, 11, '#30303c', 20);
      }
    },
    live(ctx, k) {
      k.tree('round', 40, 376, 0.96);
      k.tree('round', 346, 374, 0.8, -1);
      k.tree('palm', 926, 374, 1, -1);
      gulls(ctx, k, 6, 110);
    },
  },

  'bus-stand': {
    sun: [820, 64],
    far(g) {
      skyline(g, 372, 23, '#a9bfd2', 170, 300, false);
      treeline(g, 372, 60, 'far', 82);
    },
    near(g, k) {
      // Terminal building with ticket windows
      rect(g, lg(g, 0, 150, 0, 380, '#f3efe6', '#d5cec0'), 30, 150, 500, 230);
      rect(g, '#2b6cb0', 30, 330, 500, 50);
      ['ঢাকা', 'সিলেট', 'রাজশাহী'].forEach((s, i) => {
        const x = 58 + i * 154;
        rect(g, 'rgba(30,20,40,0.2)', x + 3, 222, 138, 104, 4);
        rect(g, '#ffffff', x, 216, 138, 106, 4);
        rect(g, lg(g, 0, 246, 0, 316, '#33465c', '#5d7890'), x + 7, 246, 124, 70);
        rect(g, ['#c8402f', '#1f7f5c', '#8a4fa0'][i], x, 216, 138, 25, 4);
        text(g, s, x + 69, 229, 15, '#ffffff', 124);
        oval(g, '#2a3444', x + 69, 286, 11, 13);
        path(g, '#2a3444', `M${x + 44} 316 Q${x + 48} 298 ${x + 69} 298 Q${x + 90} 298 ${x + 94} 316 Z`);
        line(g, '#cfd8df', 2.4, ...[0, 1, 2, 3, 4].map((j) => [[x + 22 + j * 24, 246], [x + 22 + j * 24, 316]]));
        rect(g, '#8d5a34', x - 5, 318, 148, 8, 2);
      });
      rect(g, lg(g, 0, 132, 0, 152, '#ffffff', '#c8d2da'), 6, 176, 552, 13, 2);
      rect(g, 'rgba(30,20,40,0.22)', 30, 189, 500, 9);
      board(g, k.sign || 'কেন্দ্রীয় বাস টার্মিনাল', 280, 142, 390, 48, '#a8283c', '#fff3d0', '#f3dca0', 25);
      [20, 538].forEach((x) => rect(g, lg(g, x, 0, x + 12, 0, '#a9b4bd', '#f3f6f8', '#a9b4bd'), x, 188, 12, 200));
      rect(g, '#d8cfc6', 0, 378, W, 28);
      paintGround(g, 378, 'concrete', 'day', 406);
      for (let x = 0; x < W; x += 48) rect(g, x % 96 ? '#efe9e0' : '#3b3f4c', x, 404, 48, 7);
      rect(g, lg(g, 0, 411, 0, H, '#73778a', '#4e5160'), 0, 411, W, H - 411);
      paintGround(g, 411, 'road', 'day');
      for (let i = 0; i < 6; i++) poly(g, 'rgba(250,244,230,0.75)', [[40 + i * 170, 414], [46 + i * 170, 414], [10 + i * 178, 470], [2 + i * 178, 470]]);
      if (k.furn) {
        drawProBench(g, 128, 400, 142, { ironFrame: true, woodMain: '#2f6f9e', woodLight: '#4a94c8' });
        drawProBench(g, 430, 400, 142, { ironFrame: true, woodMain: '#2f6f9e', woodLight: '#4a94c8' });
      }
      if (k.extra) {
        // Luggage waiting
        [[284, 32, 40, '#a8443c'], [320, 38, 28, '#3f7f9c'], [324, 28, 20, '#d9a23c']].forEach(([x, w, h, c], i) => {
          const y = i === 2 ? 370 : 398;
          rect(g, lg(g, 0, y - h, 0, y, c, '#3a2430'), x - w / 2, y - h, w, h, 4);
          rect(g, 'rgba(255,255,255,0.25)', x - w / 2 + 4, y - h + 4, w - 8, 3, 1);
          line(g, '#3a2430', 2.4, [[x - 6, y - h], [x - 6, y - h - 6], [x + 6, y - h - 6], [x + 6, y - h]]);
        });
      }
      streetLamp(g, 580, 398, 210);
    },
    lights(g, k) {
      streetLampLight(g, 580, 398, 210);
      if (k.night) [127, 281, 435].forEach((x) => glow(g, x, 270, 84, '255,226,160', 0.55));
    },
    live(ctx, k) {
      if (k.extra) drawBus(ctx, 778, 408, k.t, false, k.tod, -1, 0.84);
      gulls(ctx, k, 5, 60);
    },
  },

  bosti: {
    sun: [160, 74],
    shacks: [
      [10, 392, 176, 150, '#8d9aa6', '#2f7f9e', 7], [190, 388, 148, 176, '#b07a54', '#a8443c', -6], [342, 392, 168, 142, '#7f9c8a', '#8a5a34', 9],
      [596, 390, 164, 168, '#a58b6e', '#2f7f5c', -8], [764, 394, 190, 146, '#8a93a8', '#7a4a78', 6],
    ],
    far(g) {
      skyline(g, 380, 33, '#a3b7cc', 200, 340, true);
      rect(g, 'rgba(224,226,226,0.3)', 0, 180, W, 210);
      rect(g, '#a98a6c', 0, 376, W, 20);
    },
    near(g, k) {
      const r = rng(9);
      this.shacks.forEach(([x, y, w, h, c, d, tilt], n) => {
        shadow(g, x + w / 2, y + 2, w * 0.56, 8);
        // Patched tin walls
        for (let i = 0; i < w / 11; i++) rect(g, i % 2 ? c : lg(g, 0, y - h, 0, y, '#c9c4bb', c), x + i * 11, y - h, Math.min(11, w - i * 11), h);
        for (let i = 0; i < 5; i++) {
          const px = x + 6 + r() * (w - 56);
          const py = y - h + 14 + r() * (h - 60);
          rect(g, ['#b0623c', '#5f8fae', '#d8c08a', '#7d8a94'][(i + n) % 4], px, py, 28 + r() * 24, 20 + r() * 26, 1);
        }
        rect(g, lg(g, 0, y - h, 0, y, 'rgba(255,240,220,0.05)', 'rgba(40,16,30,0.35)'), x, y - h, w, h);
        // Door with a cloth curtain, small window
        const dx = x + (n % 2 ? 18 : w - 66);
        rect(g, '#4a3022', dx - 4, y - 104, 54, 104);
        rect(g, '#1f1620', dx, y - 100, 46, 100);
        for (let i = 0; i < 5; i++) rect(g, lg(g, dx + i * 6, 0, dx + i * 6 + 6, 0, d, '#f0e2d0', d), dx + i * 6, y - 100, 6, 88 + (i % 2) * 3);
        const wx = x + (n % 2 ? w - 56 : 20);
        rect(g, '#4a3022', wx - 3, y - 92, 42, 34);
        rect(g, '#2a2230', wx, y - 89, 36, 28);
        [9, 18, 27].forEach((b) => rect(g, '#8d6a48', wx + b, y - 89, 2.4, 28));
        // Tin roof held down with bricks
        poly(g, lg(g, 0, y - h - 26, 0, y - h + 8, '#c2c9ce', '#86705f'), [[x - 14, y - h + 8 + tilt], [x - 6, y - h - 18 + tilt], [x + w + 6, y - h - 18 - tilt], [x + w + 14, y - h + 8 - tilt]]);
        for (let i = 0; i < w / 10; i++) line(g, 'rgba(50,30,30,0.22)', 1.6, [[x - 4 + i * 10.4, y - h - 17 + tilt - (tilt * 2 * i * 10) / w], [x - 10 + i * 11.2, y - h + 7 + tilt - (tilt * 2 * i * 10) / w]]);
        [0.25, 0.7].forEach((u) => rect(g, '#b5553c', x + w * u, y - h - 21 + tilt * (1 - 2 * u), 17, 8, 1));
      });
      rect(g, lg(g, 0, 386, 0, H, '#c4a27c', '#94714f'), 0, 390, W, H - 390);
      paintGround(g, 390, 'dirt', 'day');
      // Open drain with planks
      rect(g, '#7d7468', 0, 400, W, 5);
      rect(g, lg(g, 0, 404, 0, 412, '#2e3a3c', '#4f6460'), 0, 404, W, 9);
      rect(g, '#a89c8a', 0, 412, W, 5);
      [70, 262, 452, 668, 860].forEach((x) => rect(g, lg(g, 0, 398, 0, 418, '#b98a58', '#7d5530'), x - 24, 398, 48, 20, 2));
      if (k.extra) {
        clothesline(g, 512, 398, 78, [[0.08, 26, 44, '#3f8f6c'], [0.52, 28, 38, '#d9614c', '#ffe9c4']]);
        pole(g, 552, 396, 260);
        wires(g, 150);
        // Drums and buckets
        [[526, '#2f6fae'], [574, '#c8502f']].forEach(([x, c]) => {
          shadow(g, x, 398, 24, 5);
          rect(g, lg(g, x - 19, 0, x + 19, 0, '#20304a', c, '#20304a'), x - 19, 344, 38, 53, 4);
          [356, 374].forEach((y) => rect(g, 'rgba(255,255,255,0.22)', x - 19, y, 38, 3));
          oval(g, '#17212f', x, 344, 19, 5);
        });
      }
      if (k.furn) drawProBench(g, 420, 434, 122, { hasBackrest: false, woodMain: '#7d5530', woodLight: '#a87a48' });
      signpost(g, 700, 432, k.sign);
    },
    lights(g, k) {
      if (!k.night) return;
      skylineLamps(g, 250, 33, 130, 200);
      this.shacks.forEach(([x, y, w, , , , ], n) => {
        const wx = x + (n % 2 ? w - 56 : 20);
        if (n === 3) return;
        rect(g, 'rgba(255,200,110,0.65)', wx, y - 89, 36, 28);
        glow(g, wx + 18, y - 75, 62, '255,190,100', 0.5);
      });
    },
    live(ctx, k) {
      if (k.wild && !k.night) {
        bird(ctx, 330, 436, 0.9, k.t, 'hen');
        bird(ctx, 360, 442, 0.6, k.t + 1.4, 'white', -1);
      }
      smoke(ctx, 250, 196, k.t, 4, '190,186,184');
      gulls(ctx, k, 5, 70, 20, '#4a4a56');
    },
  },

  park: {
    sun: [230, 80],
    far(g) {
      skyline(g, 330, 43, '#b4c9d8', 90, 190, true);
      treeline(g, 338, 58, 'far', 91);
      treeline(g, 342, 34, 'green', 95);
      water(g, 340, 392, ['#c3e8ee', '#6fbcd0', '#3f8fae']);
    },
    mid(ctx, k) {
      sunGlitter(ctx, k, 343, 40);
      paintRipples(ctx, 342, 46, k.tod, k.t);
      sailBoat(ctx, ((k.t * 8 + 500) % 1160) - 100, 366, 0.44, k.t, '#e8923c');
    },
    near(g, k) {
      const lawn = 'M0 380 Q240 396 480 388 T960 380 L960 540 L0 540 Z';
      path(g, lg(g, 0, 380, 0, H, '#b2e077', '#72bf57', '#3a8a45'), lawn);
      clipTo(g, lawn, () => {
        paintGround(g, 378, 'grass', 'day');
        path(g, lg(g, 0, 434, 0, 500, '#eadfcd', '#c8b69a'), 'M0 446 Q480 420 960 446 L960 496 Q480 476 0 498 Z');
        g.strokeStyle = 'rgba(120,90,60,0.22)';
        g.lineWidth = 1.4;
        g.beginPath();
        for (let x = 0; x < W; x += 44) {
          const y = 446 - 13 * (1 - ((x - 480) / 480) ** 2);
          g.moveTo(x, y);
          g.lineTo(x + (x - 480) * 0.06, y + 51);
        }
        g.moveTo(0, 470);
        g.quadraticCurveTo(480, 446, W, 471);
        g.stroke();
      });
      // Clipped hedges and flower beds
      for (let x = 10; x < W; x += 74) if (x < 330 || x > 600) leaves(g, [[x, 396, 17], [x + 22, 398, 16], [x + 44, 396, 17]], 'green', x + 3, 34);
      if (k.extra) {
        // Children's slide
        shadow(g, 790, 426, 80, 8);
        line(g, '#e0574c', 6, [[746, 424], [752, 312]], [[782, 424], [776, 312]]);
        for (let i = 0; i < 6; i++) line(g, '#f5c04c', 4, [[748 + i * 0.6, 412 - i * 17], [780 - i * 0.6, 412 - i * 17]]);
        path(g, lg(g, 760, 310, 880, 424, '#5bc0f0', '#2674b8'), 'M750 312 L786 312 Q818 372 870 412 L890 414 L886 426 L858 424 Q802 382 774 322 L750 322 Z');
        line(g, '#bfe8ff', 3, [[786, 312], [806, 344], [838, 384], [872, 411]]);
        line(g, '#e0574c', 4, [[748, 312], [748, 286], [784, 286], [790, 314]]);
        [[120, 516], [330, 522], [560, 518], [800, 520]].forEach(([x, y], n) => {
          oval(g, '#7a5636', x, y, 62, 9);
          for (let i = 0; i < 13; i++) {
            const fx = x - 52 + i * 8.6;
            tuft(g, fx, y + 4, 0.34, 'green', i + n);
            oval(g, [['#ff6f8c', '#ffd0da'], ['#ffc53d', '#ffe9a8'], ['#a879e0', '#dcc4f7'], ['#ff8552', '#ffd2b8']][n][i % 2], fx, y - 7 - (i % 3) * 3, 4.2, 3.8);
          }
        });
      }
      if (k.furn) {
        drawProBench(g, 208, 432, 142, { ironFrame: true, woodMain: '#2f7f5c', woodLight: '#4aa87f' });
        drawProBench(g, 644, 432, 130, { ironFrame: true, woodMain: '#2f7f5c', woodLight: '#4aa87f' });
      }
      streetLamp(g, 340, 426, 176);
      // Fountain basin
      shadow(g, 480, 422, 104, 10);
      path(g, lg(g, 0, 392, 0, 420, '#fbf6ea', '#b8ac98'), 'M388 396 L572 396 Q568 420 480 422 Q392 420 388 396 Z');
      oval(g, '#e8dfce', 480, 395, 96, 12);
      oval(g, '#5fb4cc', 480, 396, 87, 9);
      path(g, lg(g, 462, 0, 498, 0, '#b8ac98', '#fffaf0', '#b8ac98'), 'M474 398 L472 356 Q446 352 440 340 L520 340 Q514 352 488 356 L486 398 Z');
      signpost(g, 92, 432, k.sign);
    },
    lights(g, k) {
      if (k.night) skylineLamps(g, 330, 43, 80, 150);
      streetLampLight(g, 340, 426, 176);
    },
    live(ctx, k) {
      ctx.lineCap = 'round';
      for (let i = 0; i < 10; i++) {
        const a = (i - 4.5) / 4.5;
        ctx.strokeStyle = `rgba(228,248,255,${k.night ? 0.42 : 0.75})`;
        ctx.lineWidth = 2.6;
        ctx.setLineDash([9, 5]);
        ctx.lineDashOffset = -k.t * 60 - i * 3;
        ctx.beginPath();
        ctx.moveTo(480 + a * 3, 340);
        ctx.quadraticCurveTo(480 + a * 34, 282 + Math.abs(a) * 20, 480 + a * 72, 394);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.lineCap = 'butt';
      k.tree('big', 60, 412, 1.12);
      k.tree('round', 916, 408, 1.24, -1);
      gulls(ctx, k, 6, 100);
      butterflies(ctx, k, 410);
      fireflies(ctx, k, 12);
    },
  },

  koborsthan: {
    sun: [650, 100],
    far(g) {
      paintBackdrop(g, 320, 'day', false);
      treeline(g, 332, 96, 'far', 101);
      treeline(g, 344, 64, 'deep', 107);
      rect(g, lg(g, 0, 342, 0, 420, '#8cc25c', '#4f8f48'), 0, 342, W, 78);
    },
    mid(ctx, k) {
      mist(ctx, k, 344, k.night ? 0.42 : 0.2, 2);
    },
    near(g, k) {
      grass(g, 366, H, ['#8fb566', '#56904c', '#2f6a40']);
      // Boundary wall with an arched gate
      [[0, 372], [588, W]].forEach(([a, b]) => {
        rect(g, lg(g, 0, 316, 0, 380, '#d9d2c2', '#9d9484'), a, 318, b - a, 62);
        rect(g, '#ece6d8', a, 312, b - a, 9, 2);
        for (let x = a + 24; x < b; x += 58) path(g, 'rgba(70,64,60,0.35)', `M${x} 366 L${x} 340 Q${x + 11} 324 ${x + 22} 340 L${x + 22} 366 Z`);
        rect(g, 'rgba(60,90,50,0.35)', a, 370, b - a, 10);
      });
      path(g, lg(g, 0, 190, 0, 384, '#f3eee0', '#b8ae9a'), 'M372 386 L372 226 L588 226 L588 386 L544 386 L544 310 Q480 236 416 310 L416 386 Z');
      rect(g, '#fbf7ec', 362, 218, 236, 12, 2);
      [380, 580].forEach((x) => {
        rect(g, '#e4dccb', x - 13, 196, 26, 24);
        path(g, lg(g, x - 14, 0, x + 14, 0, '#1f6a4c', '#4fae83', '#1f6a4c'), `M${x - 14} 197 Q${x - 13} 172 ${x} 160 Q${x + 13} 172 ${x + 14} 197 Z`);
        line(g, '#d9b13c', 2, [[x, 162], [x, 150]]);
      });
      board(g, k.sign || 'কবরস্থান', 480, 254, 150, 32, '#1f6a4c', '#fff6dc', '#f3dca0', 18);
      line(g, '#3c4a48', 3, ...[0, 1, 2, 3].map((i) => [[420 + i * 9, 384], [420 + i * 9, 312 - i * 8]]), ...[0, 1, 2, 3].map((i) => [[540 - i * 9, 384], [540 - i * 9, 312 - i * 8]]));
      line(g, '#3c4a48', 4, [[418, 330], [450, 322]], [[418, 372], [450, 376]], [[542, 330], [510, 322]], [[542, 372], [510, 376]]);
      path(g, lg(g, 0, 384, 0, H, '#cdb48a', '#a3835a'), 'M450 384 L510 384 Q560 450 720 540 L240 540 Q400 450 450 384 Z');
      [[120, 412, 0.86], [292, 408, 0.72], [664, 408, 0.74], [838, 414, 0.88]].forEach(([x, y, s], i) => grave(g, x, y, s, i * 9 + 3));
      if (k.extra) [[214, 436, 0.62], [752, 438, 0.6]].forEach(([x, y, s], i) => grave(g, x, y, s, i * 7 + 60));
      for (let x = 8; x < W; x += 33) if (Math.abs(x - 480) > 90) tuft(g, x, 390 + (x % 3) * 4, 0.7, 'deep', x);
      if (k.extra) {
        for (let i = 0; i < 40; i++) oval(g, ['#c98a3c', '#a8622f', '#d9b34c'][i % 3], (i * 173) % W, 420 + ((i * 47) % 112), 4, 1.8, i);
      }
    },
    lights(g, k) {
      if (k.night) glow(g, 480, 272, 120, '255,214,140', 0.4);
    },
    live(ctx, k) {
      k.tree('big', 44, 400, 1.34);
      k.tree('big', 922, 398, 1.36, -1);
      k.tree('palm', 262, 378, 1.02, -1);
      mist(ctx, k, 414, k.night ? 0.46 : 0.14);
      fireflies(ctx, k, 20);
    },
  },

  'jomidar-bari': {
    sun: [130, 78],
    far(g) {
      paintBackdrop(g, 330, 'day');
      treeline(g, 350, 120, 'far', 111);
      treeline(g, 360, 74, 'deep', 116);
      rect(g, lg(g, 0, 358, 0, 420, '#8cc25c', '#4f8f48'), 0, 358, W, 62);
    },
    near(g, k) {
      const wall = lg(g, 0, 120, 0, 386, '#fbeed2', '#e6c996', '#cda672');
      const arch = (x, y, w, h, c = '#4a3040') => {
        rect(g, '#fff8e6', x - 5, y - 5, w + 10, h + 5, [w / 2 + 5, w / 2 + 5, 0, 0]);
        rect(g, c, x, y, w, h, [w / 2, w / 2, 0, 0]);
      };
      const column = (x, y, h, w = 17) => {
        rect(g, lg(g, x - w / 2, 0, x + w / 2, 0, '#cdb58c', '#fffaf0', '#c4a878'), x - w / 2, y - h, w, h);
        line(g, 'rgba(120,80,50,0.2)', 1.2, [[x - 3, y - h + 8], [x - 3, y - 8]], [[x + 3, y - h + 8], [x + 3, y - 8]]);
        rect(g, '#fffaf0', x - w / 2 - 5, y - h - 5, w + 10, 9, 2);
        rect(g, '#f0dfbc', x - w / 2 - 5, y - 9, w + 10, 9, 1);
      };
      shadow(g, 480, 388, 410, 12, 0.34);
      // Wings
      [100, 640].forEach((x) => {
        rect(g, wall, x, 178, 220, 208);
        rect(g, '#fff8e6', x - 6, 172, 232, 11, 2);
        for (let i = 0; i < 12; i++) rect(g, '#efdcb4', x + 2 + i * 19, 154, 8, 19, 2);
        rect(g, '#fff8e6', x - 3, 150, 226, 6, 1);
        rect(g, '#fff8e6', x - 4, 274, 228, 9, 1);
        [0, 1, 2].forEach((i) => {
          const wx = x + 22 + i * 66;
          arch(wx, 200, 42, 68, '#2f7f78');
          line(g, 'rgba(10,50,46,0.5)', 1.6, [[wx + 21, 204], [wx + 21, 268]], ...[0, 1, 2, 3, 4].map((j) => [[wx + 3, 224 + j * 9], [wx + 39, 224 + j * 9]]));
          arch(wx, 300, 42, 80);
        });
      });
      // Middle block, dome
      rect(g, wall, 312, 132, 336, 254);
      path(g, lg(g, 400, 0, 560, 0, '#a8583c', '#e8986c', '#9c4c34'), 'M404 100 Q408 30 480 14 Q552 30 556 100 Z');
      line(g, 'rgba(90,26,16,0.3)', 2, [[480, 16], [480, 100]], [[452, 26], [436, 100]], [[508, 26], [524, 100]]);
      rect(g, '#fff8e6', 394, 96, 172, 12, 2);
      line(g, '#d9b13c', 3, [[480, 16], [480, -4]]);
      oval(g, '#f3cf5c', 480, 8, 5);
      poly(g, '#f5e2ba', [[302, 134], [480, 84], [658, 134]]);
      poly(g, '#e3c48e', [[340, 129], [480, 92], [620, 129]]);
      oval(g, '#fff8e6', 480, 114, 14);
      oval(g, '#c8402f', 480, 114, 8);
      rect(g, '#fff8e6', 302, 132, 356, 13, 2);
      [340, 404, 556, 620].forEach((x) => arch(x - 20, 172, 40, 74, '#2f7f78'));
      arch(454, 166, 52, 80, '#4a3040');
      rect(g, '#f0dfbc', 306, 250, 348, 11, 1);
      for (let x = 316; x < 648; x += 13) rect(g, '#fffaf0', x, 230, 5, 21, 2);
      rect(g, '#fffaf0', 306, 226, 348, 6, 2);
      arch(440, 286, 80, 100, '#6b3a22');
      line(g, '#3f1f12', 3, [[480, 290], [480, 386]]);
      [[346, 300], [580, 300]].forEach(([x, y]) => arch(x, y, 40, 82));
      [322, 398, 562, 638].forEach((x) => column(x, 386, 120));
      [322, 398, 562, 638].forEach((x) => column(x, 226, 78, 13));
      if (k.sign) board(g, k.sign, 480, 270, 210, 30, '#7a2f2a', '#fff3d0', '#f3cf5c', 17);
      // Steps and garden
      [[380, 176], [388, 206], [396, 240]].forEach(([y, w]) => {
        rect(g, lg(g, 0, y, 0, y + 9, '#fffaf0', '#cdb58c'), 480 - w / 2, y, w, 10);
      });
      grass(g, 396, H, ['#a8d86c', '#69b453', '#38823f']);
      path(g, lg(g, 0, 404, 0, H, '#efd3a8', '#cfa06c'), 'M364 404 L596 404 Q640 460 820 540 L140 540 Q320 460 364 404 Z');
      [[388, 240], [396, 262]].forEach(([y, w]) => rect(g, lg(g, 0, y, 0, y + 10, '#fffaf0', '#c4a878'), 480 - w / 2, y, w, 10));
      if (k.extra) {
        [[118, 1], [226, 1], [734, 1], [842, 1]].forEach(([x], i) => potted(g, x, 416, 1.05, ['#f07c98', '#f5b942'][i % 2]));
        // Stone lions at the steps
        [[318, 1], [642, -1]].forEach(([x, d]) => {
          g.save();
          g.translate(x, 412);
          g.scale(d, 1);
          shadow(g, 0, 2, 30, 5);
          rect(g, lg(g, 0, -20, 0, 2, '#f2e6cc', '#b59c70'), -24, -20, 48, 22, 2);
          path(g, lg(g, 0, -70, 0, -20, '#fff8e6', '#c7ae82'), 'M-20 -20 Q-24 -42 -10 -48 Q-12 -70 6 -70 Q22 -70 22 -56 Q22 -46 14 -44 L16 -20 Z');
          oval(g, '#b59c70', -2, -56, 9, 11);
          oval(g, '#fff8e6', 9, -58, 10, 9);
          oval(g, '#5a4632', 12, -60, 1.6);
          line(g, '#8f774c', 1.4, [[12, -54], [19, -53]], [[4, -20], [5, -36]]);
          g.restore();
        });
      }
      if (k.furn) drawProBench(g, 762, 440, 132, { ironFrame: true, woodMain: '#f0e4cc', woodLight: '#fffaf0' });
      flowers(g, 506, 536, 26, 51);
    },
    lights(g, k) {
      if (!k.night) return;
      [142, 208, 274, 682, 748, 814].forEach((x) => glow(g, x, 342, 52, '255,196,104', 0.6));
      glow(g, 480, 330, 130, '255,206,120', 0.62);
      [340, 404, 556, 620].forEach((x) => glow(g, x, 212, 46, '255,196,104', 0.5));
    },
    live(ctx, k) {
      k.tree('palm', 62, 404, 1.42, -1);
      k.tree('palm', 900, 404, 1.42);
      gulls(ctx, k, 6, 70);
      butterflies(ctx, k, 420);
      fireflies(ctx, k);
    },
  },
};
