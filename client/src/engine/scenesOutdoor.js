// Outdoor scenes. Each one gives:
//   far(g,k)   cached picture behind anything that moves
//   mid(ctx,k) live things between the two pictures (water, boats, trains)
//   near(g,k)  cached picture of the place itself
//   lights(g,k) lamps, painted over `near` in the evening and at night
//   live(ctx,k) live things in front, still behind the characters

import { paintBackdrop, paintGround, paintRipples, rng } from './sceneArt.js';
import {
  W, H, lg, glow, rect, poly, line, oval, path, shadow, text, board, leaves, treeline, trunk, bigTree, bamboo, tuft, potted,
  mudHouse, mudHouseLamps, haystack, clothesline, facade, facadeLamps, shopFront, streetLamp, streetLampLight, rickshaw,
  bunting, fairyLights, bird, smoke, sailBoat, clockFace, clockHands,
} from './sceneKit.js';
import { drawProBench, drawProChair, drawProTable } from './furniture.js';
import { drawTrain, travel } from './vehicles.js';

const TAU = Math.PI * 2;

/* ------------------------------ Shared ground ----------------------------- */

export function grass(g, y, bottom = H, tone = ['#9fd36a', '#6bb653', '#3c8a45']) {
  rect(g, lg(g, 0, y, 0, bottom, ...tone), 0, y, W, bottom - y);
  paintGround(g, y, 'grass', 'day', bottom);
}
export function dirtRoad(g, top, bottom, bend = 12, col = ['#e2bd8b', '#c99a66']) {
  const d = `M0 ${top + bend} Q${W / 2} ${top - bend} ${W} ${top + bend * 1.2} L${W} ${bottom} Q${W / 2} ${bottom - bend * 1.6} 0 ${bottom} Z`;
  path(g, 'rgba(70,90,30,0.35)', `M0 ${top + bend - 5} Q${W / 2} ${top - bend - 5} ${W} ${top + bend * 1.2 - 5} L${W} ${bottom + 5} Q${W / 2} ${bottom - bend * 1.6 + 5} 0 ${bottom + 5} Z`);
  path(g, lg(g, 0, top, 0, bottom, ...col), d);
  g.save();
  g.clip(new Path2D(d));
  paintGround(g, top - bend - 2, 'dirt', 'day', bottom + 2);
  [0.36, 0.7].forEach((u) => {
    const y = top + (bottom - top) * u;
    g.strokeStyle = 'rgba(120,72,34,0.2)';
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(0, y + bend * (1 - u));
    g.quadraticCurveTo(W / 2, y - bend, W, y + bend * (1 - u));
    g.stroke();
  });
  g.restore();
  for (let x = 6; x < W; x += 31) {
    const u = (x / W) * 2 - 1;
    tuft(g, x, top + bend * u * u + 2, 0.42, 'green', x);
    tuft(g, x + 12, bottom - bend * 0.8 * (1 - u * u) + 9, 0.72, 'green', x + 3);
  }
}
export function water(g, y, bottom, cols = ['#a7dbe2', '#4fa6c0', '#2a7a9d']) {
  rect(g, lg(g, 0, y, 0, bottom, ...cols), 0, y, W, bottom - y);
  const r = rng(Math.round(y));
  for (let i = 0; i < 46; i++) {
    const v = r();
    oval(g, i % 2 ? 'rgba(255,255,255,0.12)' : 'rgba(12,64,100,0.1)', r() * W, y + v * v * (bottom - y), 24 + v * 90, 1 + v * 3.4);
  }
}
export function sunGlitter(ctx, k, y, h) {
  if (k.tod === 'night') {
    for (let i = 0; i < 16; i++) oval(ctx, `rgba(226,236,255,${0.12 + 0.2 * Math.abs(Math.sin(k.t * 2 + i))})`, k.sun[0] + Math.sin(i * 9) * (6 + i * 2.4), y + 3 + (i / 16) * h, 7 + i, 1);
    return;
  }
  for (let i = 0; i < 22; i++) oval(ctx, `rgba(255,${k.tod === 'sunset' ? '206,140' : '252,224'},${0.16 + 0.36 * Math.abs(Math.sin(k.t * 1.7 + i * 1.9))})`, k.sun[0] + Math.sin(i * 9.1) * (8 + i * 2.6), y + 3 + (i / 22) * h, 6 + i * 0.9, 1.1);
}
export function fence(g, x0, x1, y, h = 34) {
  for (let x = x0, i = 0; x < x1; x += 9, i++) {
    const a = h * (0.9 + 0.12 * Math.sin(i * 2.7));
    rect(g, lg(g, x, 0, x + 7, 0, '#9a7434', '#d6b064', '#b18a42'), x, y - a, 7, a, 1.5);
  }
  rect(g, '#80602a', x0 - 3, y - h * 0.72, x1 - x0 + 4, 3.6, 1);
  rect(g, '#80602a', x0 - 3, y - h * 0.3, x1 - x0 + 4, 3.6, 1);
}
export function signpost(g, x, y, str) {
  if (!str) return;
  g.font = '700 15px "Hind Siliguri", Inter, sans-serif';
  const w = Math.max(120, Math.min(250, g.measureText(str).width + 40));
  shadow(g, x, y + 2, 24, 4);
  rect(g, lg(g, x - 5, 0, x + 5, 0, '#6a4526', '#a87546'), x - 5, y - 112, 10, 114, 2);
  board(g, str, x, y - 98, w, 36, '#f4e2b8', '#4a2a14', '#8a5c34', 15);
}
export function flowers(g, y0, y1, n, seed) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = r() * W;
    const y = y0 + r() * (y1 - y0);
    const c = ['#fff4f0', '#ffd84f', '#ff93a8', '#c9a4f0'][i % 4];
    for (let p = 0; p < 5; p++) oval(g, c, x + Math.cos(p * 1.257) * 2.1, y + Math.sin(p * 1.257) * 1.7, 1.7, 1.4);
    oval(g, '#e89a2b', x, y, 1.1);
  }
}
export function crate(g, x, y, w, items) {
  rect(g, lg(g, 0, y - 20, 0, y, '#c08a50', '#8a5a2e'), x, y - 20, w, 20, 2);
  rect(g, 'rgba(50,24,10,0.35)', x, y - 11, w, 1.6);
  const r = rng(Math.round(x + w));
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < (w - row * 9) / 9 - 0.4; i++) {
      const c = items[Math.floor(r() * items.length)];
      const px = x + 6 + row * 4.5 + i * 9;
      oval(g, c, px, y - 22 - row * 6, 5.4, 5);
      oval(g, 'rgba(255,255,255,0.32)', px + 1.6, y - 24 - row * 6, 1.6, 1.2);
    }
}
export function tent(g, x, y, w, h, a, b, label, goods) {
  shadow(g, x + w / 2, y + 2, w * 0.6, 7);
  [x + 3, x + w - 7].forEach((px) => rect(g, '#8a6238', px, y - h, 5, h));
  rect(g, lg(g, 0, y - h, 0, y, '#5b3341', '#7e4a45'), x + 8, y - h + 4, w - 16, h - 6);
  for (let i = 0; i < 9; i++) oval(g, goods[i % goods.length], x + 18 + (i * (w - 36)) / 8, y - h * 0.62 + (i % 2) * 13, 7, 7);
  const n = 8;
  for (let i = 0; i < n; i++) {
    const p = (u) => x - 14 + (w + 28) * u;
    path(g, i % 2 ? a : b, `M${x + w / 2} ${y - h - 46} L${p(i / n)} ${y - h + 6} Q${p((i + 0.5) / n)} ${y - h + 18} ${p((i + 1) / n)} ${y - h + 6} Z`);
  }
  poly(g, 'rgba(50,14,40,0.16)', [[x + w / 2, y - h - 46], [x - 14, y - h + 8], [x + w * 0.3, y - h + 12]]);
  line(g, '#8a6238', 3, [[x + w / 2, y - h - 44], [x + w / 2, y - h - 60]]);
  poly(g, a, [[x + w / 2, y - h - 60], [x + w / 2 + 18, y - h - 54], [x + w / 2, y - h - 48]]);
  rect(g, lg(g, 0, y - 44, 0, y, '#c98a4e', '#8d552c'), x + 2, y - 42, w - 4, 42, 2);
  rect(g, '#e8b173', x - 2, y - 46, w + 4, 6, 2);
  if (label) board(g, label, x + w / 2, y - 21, w - 18, 26, '#fff3d6', '#8d2436', '#b84c3c', 13);
}
export function heron(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  line(ctx, '#3b3a44', 1.4, [[-1, -16], [-1, 0]], [[3, -16], [4, 0]]);
  path(ctx, '#fdfcf8', 'M-14 -18 Q-6 -29 5 -25 Q9 -34 6 -42 Q7 -48 12 -46 L11 -41 Q13 -30 9 -20 Q0 -12 -14 -18 Z');
  poly(ctx, '#f0a62e', [[11, -46], [22, -43], [11, -42]]);
  oval(ctx, '#222', 10, -45, 0.8);
  ctx.restore();
}
export function gulls(ctx, k, n, y, sp = 24, col = null) {
  if (k.tod === 'night') return;
  ctx.strokeStyle = col || (k.tod === 'sunset' ? '#5a3444' : '#4c6076');
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const x = ((i * 47 + (i > 3 ? 420 : 0) + k.t * sp) % (W + 160)) - 80;
    const by = y + Math.abs((i % 4) - 1.5) * 12 + Math.sin(k.t + i) * 4;
    const f = Math.sin(k.t * 7 + i * 1.7) * 4;
    ctx.moveTo(x - 9, by - f);
    ctx.quadraticCurveTo(x - 4, by - 4 - f * 0.4, x, by);
    ctx.quadraticCurveTo(x + 4, by - 4 - f * 0.4, x + 9, by - f);
  }
  ctx.stroke();
}
export function butterflies(ctx, k, y = 380) {
  if (k.tod === 'night' || !k.wild) return;
  [['#f59e42', 220], ['#f2c94c', 640], ['#7fb3f0', 820]].forEach(([c, bx], i) => {
    const x = bx + Math.sin(k.t * 0.7 + i * 2) * 60;
    const by = y + Math.sin(k.t * 1.6 + i) * 24;
    const f = 0.35 + 0.65 * Math.abs(Math.sin(k.t * 11 + i));
    oval(ctx, c, x - 4 * f, by, 4.4 * f, 5, 0.5);
    oval(ctx, c, x + 4 * f, by, 4.4 * f, 5, -0.5);
    line(ctx, '#3a2630', 1.4, [[x, by - 4], [x, by + 4]]);
  });
}
export function fireflies(ctx, k, n = 16) {
  if (k.tod !== 'night' || !k.wild) return;
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, Math.sin(k.t * 1.8 + i * 2.1));
    glow(ctx, (i * 131 + Math.sin(k.t * 0.6 + i) * 40 + W) % W, 270 + ((i * 47) % 150) + Math.cos(k.t * 0.8 + i) * 16, 11, '220,255,130', a * 0.8);
  }
}
/** Distant town outline. */
export function skyline(g, y, seed, col, hMin, hMax, windows) {
  const r = rng(seed);
  for (let x = -12; x < W; ) {
    const w = 34 + r() * 52;
    const h = hMin + r() * (hMax - hMin);
    rect(g, col, x, y - h, w, h);
    rect(g, 'rgba(255,255,255,0.12)', x + w - 5, y - h, 5, h);
    if (r() > 0.6) rect(g, col, x + w * 0.3, y - h - 12, 14, 12);
    else if (r() > 0.6) rect(g, col, x + w * 0.5, y - h - 20, 1.8, 20);
    if (windows)
      for (let wy = y - h + 9; wy < y - 8; wy += 13)
        for (let wx = x + 6; wx < x + w - 9; wx += 11) rect(g, r() > 0.5 ? 'rgba(255,255,255,0.25)' : 'rgba(40,60,90,0.16)', wx, wy, 5.5, 7);
    x += w + r() * 5;
  }
}
export function skylineLamps(g, y, seed, hMin, hMax) {
  const r = rng(seed + 9);
  for (let i = 0; i < 110; i++) rect(g, `rgba(255,216,130,${0.35 + r() * 0.5})`, r() * W, y - 8 - r() * hMin * 1.05, 3.4, 4.6);
}
export function wires(g, y) {
  g.strokeStyle = 'rgba(38,28,44,0.6)';
  g.lineWidth = 1.3;
  g.beginPath();
  for (let i = 0; i < 5; i++) {
    g.moveTo(-5, y + i * 7);
    g.quadraticCurveTo(230, y + 40 + i * 9, 470, y + 6 + i * 5);
    g.quadraticCurveTo(720, y + 46 + i * 8, W + 5, y - 6 + i * 7);
  }
  g.stroke();
}
export function pole(g, x, y, h) {
  rect(g, lg(g, x - 5, 0, x + 5, 0, '#8a8791', '#c8c3c4', '#9b969c'), x - 5, y - h, 10, h);
  rect(g, '#6d5a48', x - 30, y - h + 14, 60, 5);
  rect(g, '#6d5a48', x - 24, y - h + 30, 48, 5);
  [-26, -12, 12, 26].forEach((d) => rect(g, '#e9e4dc', x + d - 2, y - h + 7, 4, 7, 1));
  rect(g, '#6f7682', x + 6, y - h + 42, 20, 32, 4);
}
/** Launch: three-deck river ferry. */
function launch(g, name) {
  shadow(g, 300, 6, 330, 12, 0.28);
  path(g, lg(g, 0, -64, 0, 14, '#d8463f', '#8e2329', '#4a1c28'), 'M-20 -60 L604 -60 Q636 -62 664 -82 Q650 -20 604 12 L24 12 Q-12 -14 -20 -60 Z');
  rect(g, '#fff4e2', -14, -46, 640, 5);
  text(g, name, 300, -18, 22, '#fff4e2', 420);
  [[0, 590, 62, '#fbf7ee'], [22, 540, 58, '#f3ede0'], [70, 440, 52, '#fbf7ee']].reduce((base, [x, w, h, c], n) => {
    rect(g, lg(g, 0, base - h, 0, base, c, '#d8d2c6'), x, base - h, w, h);
    rect(g, '#2f7f9e', x - 8, base - h - 5, w + 16, 7, 2);
    rect(g, 'rgba(30,20,50,0.22)', x, base - h + 2, w, 6);
    for (let i = 0; i < w / 34 - 1; i++) {
      const wx = x + 12 + i * 34;
      if (n < 2 && i % 5 === 2) rect(g, '#8d5630', wx, base - h + 13, 22, h - 13, 2);
      else {
        rect(g, '#2c4a63', wx, base - h + 14, 23, 20, 3);
        poly(g, 'rgba(255,255,255,0.35)', [[wx + 3, base - h + 34], [wx + 14, base - h + 14], [wx + 19, base - h + 14], [wx + 8, base - h + 34]]);
      }
    }
    line(g, '#8aa0ac', 1.8, [[x - 4, base - 20], [x + w + 4, base - 20]], [[x - 4, base - 11], [x + w + 4, base - 11]]);
    for (let i = 0; i <= w / 26; i++) rect(g, '#8aa0ac', x + i * 26, base - 20, 1.6, 20);
    return base - h - 3;
  }, -60);
  rect(g, '#fbf7ee', 420, -284, 78, 42, 5);
  rect(g, '#2c4a63', 428, -276, 62, 20, 3);
  rect(g, lg(g, 200, 0, 242, 0, '#a32d31', '#e2584d'), 200, -300, 40, 62, 3);
  rect(g, '#2b2a35', 198, -304, 44, 12, 2);
  line(g, '#8a97a3', 3, [[460, -284], [460, -324]]);
  poly(g, '#1f7f4c', [[461, -324], [492, -324], [492, -304], [461, -304]]);
  oval(g, '#e23b3b', 475, -314, 6);
  [120, 250, 380, 510].forEach((x) => {
    oval(g, '#f0f0ea', x, -52 + 26, 0, 0);
    g.strokeStyle = '#f08a3c';
    g.lineWidth = 5;
    g.beginPath();
    g.arc(x - 40, -74, 9, 0, TAU);
    g.stroke();
  });
}

/* --------------------------------- Scenes --------------------------------- */

/** Pavement along the bottom of a street scene. */
export function nearPavement(g) {
  rect(g, 'rgba(20,18,34,0.28)', 0, 452, W, 5);
  for (let x = 0; x < W; x += 48) rect(g, x % 96 ? '#efe9e0' : '#3b3f4c', x, 456, 48, 7);
  rect(g, '#d8cfc6', 0, 462, W, H - 462);
  paintGround(g, 462, 'concrete', 'day');
  rect(g, '#f2ebe2', 0, 462, W, 3);
}

export const OUTDOOR = {
  village: {
    sun: [796, 84],
    far(g, k) {
      paintBackdrop(g, 336, 'day');
      treeline(g, 342, 46, 'far', 8);
      mudHouse(g, 600, 346, 0.36, { roof: 'thatch', wall: '#c99a6e' });
      treeline(g, 350, 38, 'deep', 14, 700, 980);
      treeline(g, 350, 34, 'deep', 15, -20, 90);
      grass(g, 344, H, ['#b5dc7c', '#7cbf58', '#458f47']);
      // Paddy strips in the distance
      [[352, '#cfe07a'], [358, '#a9cf62'], [365, '#d9dd7e']].forEach(([y, c], i) => path(g, c, `M${430 + i * 14} ${y} L${W} ${y - 3} L${W} ${y + 4} L${430 + i * 14} ${y + 5} Z`));
    },
    near(g, k) {
      // Pond with a brick ghat
      path(g, '#5d7d3a', 'M556 382 Q600 360 690 361 Q800 361 828 380 Q790 398 690 399 Q590 399 556 382 Z');
      path(g, lg(g, 0, 364, 0, 397, '#bfe6e4', '#4f9db4', '#2f7795'), 'M566 382 Q610 365 690 365 Q790 365 818 380 Q784 394 690 395 Q600 395 566 382 Z');
      [[0, 26], [5, 34], [10, 42]].forEach(([d, w]) => rect(g, '#c07d5b', 624 - w / 2, 362 + d, w, 5));
      [[650, 383], [662, 386], [742, 377], [772, 384]].forEach(([x, y]) => oval(g, '#5fa84e', x, y, 7, 2.4));
      oval(g, '#f48fb1', 742, 374, 3, 2.6);
      if (k.extra) {
        fence(g, 6, 92, 382, 40);
        fence(g, 422, 470, 380, 34);
      }
      mudHouse(g, 112, 386, 0.98);
      haystack(g, 500, 384, 0.78);
      if (k.extra) {
        [[134, 0], [157, 5]].forEach(([x, d]) => {
          path(g, lg(g, x - 12, 0, x + 12, 0, '#8a4322', '#d98252'), `M${x - 5} ${341 - d} L${x + 5} ${341 - d} Q${x + 5} ${345 - d} ${x + 11} ${350 - d} Q${x + 13} ${360 - d} ${x} ${362 - d} Q${x - 13} ${360 - d} ${x - 11} ${350 - d} Q${x - 5} ${345 - d} ${x - 5} ${341 - d} Z`);
          rect(g, '#e39a68', x - 7, 338 - d, 14, 4, 2);
        });
        leaves(g, [[438, 374, 15], [458, 378, 12]], 'green', 6, 40);
      }
      dirtRoad(g, 402, 494);
      flowers(g, 505, 535, 26, 3);
      if (k.furn) drawProBench(g, 725, 405, 138, { woodMain: '#8a5a34', woodLight: '#b77f4c' });
      signpost(g, 560, 406, k.sign);
    },
    lights(g, k) {
      if (k.night) {
        mudHouseLamps(g, 112, 386, 0.98);
        rect(g, 'rgba(255,205,110,0.8)', 652, 300, 9, 20);
        glow(g, 656, 312, 34, '255,196,104', 0.4);
      }
    },
    live(ctx, k) {
      k.tree('banana', 62, 392, 0.98);
      k.tree('palm', 30, 398, 1.36);
      k.tree('big', 872, 392, 1.02);
      k.tree('palm', 786, 378, 1.02, -1);
      if (k.wild) {
        smoke(ctx, 640, 258, k.t, 4);
        if (k.tod !== 'night') {
          bird(ctx, 470, 404, 0.95, k.t, 'hen');
          bird(ctx, 498, 408, 0.8, k.t + 0.8, 'white', -1);
          bird(ctx, 606 + Math.sin(k.t * 0.25) * 22, 385, 0.72, k.t, 'duck', Math.cos(k.t * 0.25) > 0 ? 1 : -1);
        }
        gulls(ctx, k, 6, 150);
      }
      butterflies(ctx, k);
      fireflies(ctx, k);
    },
  },

  river: {
    sun: [700, 92],
    far(g) {
      paintBackdrop(g, 306, 'day');
      treeline(g, 312, 40, 'far', 4);
      mudHouse(g, 150, 316, 0.27, { roof: 'thatch' });
      mudHouse(g, 236, 317, 0.24);
      treeline(g, 317, 22, 'deep', 9, 300, 560);
      rect(g, '#d9c08a', 0, 312, W, 6);
      water(g, 316, 430);
    },
    mid(ctx, k) {
      sunGlitter(ctx, k, 320, 84);
      paintRipples(ctx, 318, 100, k.tod, k.t);
      sailBoat(ctx, ((k.t * 9 + 180) % 1200) - 120, 340, 0.52, k.t, '#e08a3c');
      sailBoat(ctx, W + 120 - ((k.t * 13 + 420) % 1240), 368, 0.92, k.t + 2);
      gulls(ctx, k, 7, 170);
    },
    near(g, k) {
      path(g, '#8f6b43', 'M0 392 Q160 398 300 408 T640 404 T960 392 L960 430 L0 430 Z');
      path(g, lg(g, 0, 396, 0, 540, '#9fd06a', '#62ad50', '#38823f'), 'M0 398 Q160 404 300 414 T640 410 T960 398 L960 540 L0 540 Z');
      g.save();
      g.clip(new Path2D('M0 398 Q160 404 300 414 T640 410 T960 398 L960 540 L0 540 Z'));
      paintGround(g, 397, 'grass', 'day');
      path(g, '#dcb683', 'M0 456 Q480 428 960 462 L960 506 Q480 478 0 500 Z');
      g.restore();
      // Bank grass, kash flowers and reeds
      for (let x = 4; x < W; x += 26) tuft(g, x, 412 - Math.abs(x - 480) * 0.022, 0.6, 'green', x);
      [[30, 1], [62, 0.8], [896, 1], [930, 0.85], [862, 0.7]].forEach(([x, s]) => {
        for (let i = 0; i < 9; i++) {
          const a = (i - 4) * 7 * s;
          const h = (78 + (i % 3) * 16) * s;
          g.strokeStyle = '#7da24a';
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(x + a * 0.3, 424);
          g.quadraticCurveTo(x + a * 0.6, 424 - h * 0.6, x + a * 1.5, 424 - h);
          g.stroke();
          oval(g, '#fffaf0', x + a * 1.55, 424 - h - 9 * s, 3.6 * s, 13 * s, a * 0.02);
        }
      });
      // Bamboo landing
      [214, 262, 310].forEach((x) => rect(g, '#7a5a2c', x, 372, 6, 44));
      poly(g, lg(g, 0, 378, 0, 402, '#d8b273', '#a67c40'), [[196, 380], [336, 380], [352, 404], [178, 404]]);
      for (let i = 0; i < 6; i++) line(g, 'rgba(80,50,16,0.45)', 1.2, [[219 + i * 23, 380], [207 + i * 29, 404]]);
      if (k.furn) drawProBench(g, 675, 444, 146, { woodMain: '#8a5a34', woodLight: '#b77f4c' });
      signpost(g, 440, 432, k.sign);
      flowers(g, 508, 536, 22, 8);
    },
    live(ctx, k) {
      sailBoat(ctx, 402, 404, 0.86, k.t + 1, null);
      k.tree('big', 90, 424, 1.08);
      k.tree('palm', 836, 418, 1.24, -1);
      if (k.wild && !k.night) heron(ctx, 556, 412, 0.95);
      butterflies(ctx, k, 420);
      fireflies(ctx, k);
    },
  },

  town: {
    sun: [760, 70],
    houses: [
      [-14, 372, 176, 318, { col: '#d98f6a', seed: 2, cols: 3, shop: { label: 'বইয়ের দোকান', goods: 'books', sign: '#2b5f8a' } }],
      [162, 372, 196, 268, { col: '#7fb0a8', seed: 5, cols: 3, shop: { goods: 'mixed' } }],
      [358, 372, 166, 332, { col: '#e8c07c', seed: 8, cols: 3, shop: { label: 'ফার্মেসি', goods: 'phone', sign: '#1f7f5c', awning: ['#2fa06a', '#f4fff4'] } }],
      [524, 372, 204, 282, { col: '#c98397', seed: 11, cols: 4, shop: { label: 'শাড়ি বিতান', goods: 'cloth', sign: '#7a2f6e', awning: ['#a8488f', '#ffe9f6'] } }],
      [728, 372, 172, 340, { col: '#92a9cf', seed: 14, cols: 3, shop: { label: 'মিষ্টিমুখ', goods: 'sweets', sign: '#b5472c', awning: ['#e8923c', '#fff4dc'] } }],
      [900, 372, 90, 250, { col: '#cfa27a', seed: 17, cols: 1 }],
    ],
    far(g) {
      skyline(g, 372, 3, '#a9bfd2', 190, 350, false);
    },
    near(g, k) {
      this.houses.forEach(([x, y, w, h, o], i) => facade(g, x, y, w, h, i === 1 ? { ...o, shop: { ...o.shop, label: k.sign || 'সিটি মার্ট' } } : o));
      rect(g, '#d8cfc6', 0, 370, W, 34);
      paintGround(g, 370, 'concrete', 'day', 404);
      rect(g, '#f2ebe2', 0, 398, W, 4);
      for (let x = 0; x < W; x += 48) rect(g, x % 96 ? '#efe9e0' : '#3b3f4c', x, 402, 48, 8);
      rect(g, lg(g, 0, 410, 0, H, '#6d7180', '#4c4f5e'), 0, 410, W, 130);
      paintGround(g, 410, 'road', 'day');
      for (let x = -30; x < W; x += 110) poly(g, 'rgba(250,244,230,0.85)', [[x + 6, 432], [x + 58, 432], [x + 55, 436], [x, 436]]);
      if (k.extra) for (let i = 0; i < 7; i++) poly(g, 'rgba(250,246,238,0.82)', [[690 + i * 26, 414], [705 + i * 26, 414], [708 + i * 28, 454], [691 + i * 28, 454]]);
      nearPavement(g);
      pole(g, 356, 384, 292);
      wires(g, 96);
      streetLamp(g, 540, 396, 206);
      streetLamp(g, 60, 396, 206);
      if (k.furn) drawProBench(g, 375, 399, 132, { ironFrame: true, woodMain: '#8a5a34', woodLight: '#c08a52' });
      if (k.extra) {
        potted(g, 476, 396, 0.9, '#f07c98');
        potted(g, 288, 396, 0.9, '#f5b942');
        rickshaw(g, 168, 404, 0.94);
      }
    },
    lights(g, k) {
      if (k.night) this.houses.forEach(([x, y, w, h, o]) => facadeLamps(g, x, y, w, h, o));
      streetLampLight(g, 540, 396, 206);
      streetLampLight(g, 60, 396, 206);
    },
    live(ctx, k) {
      k.tree('round', 884, 398, 1.02);
      gulls(ctx, k, 5, 60);
    },
  },

  bazar: {
    sun: [820, 80],
    far(g) {
      skyline(g, 380, 21, '#b9cbd6', 120, 210, false);
      treeline(g, 330, 70, 'far', 6);
    },
    near(g, k) {
      facade(g, 300, 380, 150, 262, { col: '#dcb58c', seed: 4, cols: 2, ground: 170 });
      facade(g, 640, 380, 170, 238, { col: '#8fb3ab', seed: 9, cols: 3, ground: 150 });
      bigTree(g, 560, 380, 1.12, 'deep', 7);
      rect(g, lg(g, 0, 380, 0, H, '#e0bd8e', '#bd8f60'), 0, 380, W, 160);
      paintGround(g, 380, 'dirt', 'day');
      // Tea stall
      shadow(g, 148, 392, 160, 9);
      [8, 280].forEach((x) => rect(g, lg(g, x, 0, x + 9, 0, '#8a6334', '#cfa566'), x, 206, 9, 186));
      rect(g, lg(g, 0, 220, 0, 390, '#7b4a36', '#9b6546'), 20, 222, 258, 168);
      for (let i = 0; i < 3; i++) {
        const y = 262 + i * 32;
        if (i === 2) break;
        rect(g, '#4f3024', 30, y, 238, 4);
        for (let j = 0; j < 14; j++) {
          const x = 36 + j * 16.6;
          const c = ['#e35a4c', '#f3bb42', '#4aa3cf', '#77b45a', '#f4ead2'][(j * 3 + i) % 5];
          rect(g, j % 3 ? c : 'rgba(224,242,246,0.9)', x, y - 21, 12, 21, 2);
          if (j % 3 === 0) rect(g, c, x + 1.5, y - 13, 9, 12, 1);
        }
      }
      rect(g, lg(g, 0, 336, 0, 392, '#c98d52', '#865126'), 14, 340, 270, 52, 2);
      rect(g, '#e5b073', 8, 334, 282, 8, 3);
      [0, 1, 2, 3].forEach((i) => rect(g, 'rgba(60,26,8,0.22)', 26 + i * 65, 350, 54, 34, 2));
      // Kettle, stove, glasses, biscuits
      rect(g, '#4b4450', 40, 316, 56, 19, 3);
      path(g, lg(g, 44, 0, 92, 0, '#8d98a5', '#e9eef2', '#9aa5b1'), 'M48 314 Q42 286 68 284 Q94 286 88 314 Z');
      path(g, '#b9c2cb', 'M86 304 L106 288 L109 292 L90 312 Z');
      g.strokeStyle = '#4b4450';
      g.lineWidth = 3;
      g.beginPath();
      g.arc(68, 284, 14, Math.PI * 1.1, Math.PI * 1.9);
      g.stroke();
      for (let i = 0; i < 5; i++) {
        rect(g, 'rgba(236,246,248,0.85)', 128 + i * 15, 317, 10, 17, 1.5);
        rect(g, '#b5662e', 129.4 + i * 15, 322, 7.2, 11, 1);
      }
      [[222, '#e6b45e'], [250, '#c9844a']].forEach(([x, c]) => {
        rect(g, 'rgba(228,242,248,0.9)', x, 304, 22, 30, 3);
        rect(g, c, x + 2, 314, 18, 18, 2);
        rect(g, '#c23d3a', x - 1, 299, 24, 7, 2);
      });
      // Tin roof
      const roof = 'M-10 206 L16 158 L280 158 L310 206 Z';
      path(g, lg(g, 0, 158, 0, 206, '#a7b2ba', '#77838d'), roof);
      g.save();
      g.clip(new Path2D(roof));
      for (let i = 0; i < 34; i++) line(g, 'rgba(38,40,60,0.22)', 2.4, [[16 + i * 8, 158], [-10 + i * 9.7, 206]]);
      g.restore();
      rect(g, '#5f6b76', -12, 204, 324, 6, 2);
      rect(g, lg(g, 0, 210, 0, 240, 'rgba(36,14,30,0.5)', 'rgba(36,14,30,0)'), 8, 210, 282, 34);
      board(g, k.sign || 'মায়ের দোয়া চায়ের দোকান', 148, 188, 236, 38, '#a62c3a', '#fff0c4', '#f0c05a', 18);
      // Vegetable and fruit stalls
      [[338, '#d8453f', '#fff4e2'], [716, '#2f8f7c', '#fff4e2']].forEach(([x, a, b], n) => {
        shadow(g, x + 100, 392, 122, 9);
        [x, x + 196].forEach((p) => rect(g, '#93693a', p, 226, 6, 166));
        rect(g, lg(g, 0, 346, 0, 392, '#b67c47', '#7d4e28'), x + 2, 348, 198, 44, 2);
        const veg = n ? [['#f2a23a', '#f6bd55'], ['#d8453f', '#ec6a58'], ['#8fbf4a', '#a9d163']] : [['#6a9c3c', '#86b84e'], ['#e2574c', '#f0705f'], ['#7b4a8d', '#925ca6']];
        veg.forEach((c, i) => crate(g, x + 8 + i * 63, 348, 58, c));
        for (let i = 0; i < 9; i++) path(g, i % 2 ? b : a, `M${x + (202 * i) / 9} 204 L${x + (202 * (i + 1)) / 9} 204 L${x - 12 + (226 * (i + 1)) / 9} 236 Q${x - 12 + (226 * (i + 0.5)) / 9} 248 ${x - 12 + (226 * i) / 9} 236 Z`);
        rect(g, 'rgba(40,10,40,0.18)', x - 10, 226, 222, 9);
        if (n) for (let i = 0; i < 9; i++) oval(g, i % 2 ? '#f3cf4a' : '#e0b030', x + 34 + (i % 5) * 7, 258 + (i > 4 ? 13 : 0) + (i % 5 === 2 ? 3 : 0), 3.2, 11, ((i % 5) - 2) * -0.22);
        else for (let i = 0; i < 4; i++) oval(g, '#e9ddc4', x + 34 + i * 12, 262 + (i % 2) * 8, 6, 7);
      });
      if (k.extra) {
        crate(g, 292, 402, 50, ['#e9c46a', '#d9a441']);
        // Sacks of rice and pulses
        [[640, '#fbf3dd'], [676, '#e2a24a']].forEach(([x, c]) => {
          shadow(g, x, 400, 20, 4);
          path(g, lg(g, x - 17, 0, x + 17, 0, '#a98a5c', '#dcc195'), `M${x - 15} 370 Q${x - 21} 392 ${x - 15} 400 L${x + 15} 400 Q${x + 21} 392 ${x + 15} 370 Z`);
          oval(g, '#c4a677', x, 370, 17, 5.5);
          oval(g, c, x, 368, 13, 4.6);
        });
      }
    },
    lights(g, k) {
      [150, 440, 816].forEach((x) => {
        oval(g, '#fff0b4', x, 252, 5, 7);
        glow(g, x, 254, 120, '255,206,116', k.night ? 0.62 : 0.3);
      });
    },
    live(ctx, k) {
      bunting(ctx, 300, 960, 150, 26, k.t);
      if (k.wild) {
        smoke(ctx, 104, 288, k.t, 4);
        if (!k.night) bird(ctx, 868, 424, 0.95, k.t, 'hen', -1);
      }
      if (k.furn) {
        drawProTable(ctx, 476, 430, 68, { topCol: k.shade('#b77f4c'), edgeCol: k.shade('#8a5a34'), items: 'tea', t: k.t });
        drawProBench(ctx, 600, 430, 178, { hasBackrest: false, woodMain: k.shade('#8a5a34'), woodLight: k.shade('#b77f4c') });
      }
    },
  },

  forest: {
    sun: [560, 74],
    far(g) {
      paintBackdrop(g, 330, 'day');
      const r = rng(4);
      leaves(g, Array.from({ length: 22 }, (_, i) => [i * 46, 150 + r() * 90, 46 + r() * 22]), 'far', 6, 18);
      for (let i = 0; i < 17; i++) rect(g, i % 2 ? '#7fa98a' : '#91b698', i * 60 + r() * 26, 170, 9 + r() * 9, 200);
      treeline(g, 372, 78, 'far', 12);
      rect(g, 'rgba(236,252,214,0.42)', 0, 0, W, 380);
      leaves(g, Array.from({ length: 12 }, (_, i) => [i * 90 - 10, 60 + r() * 56, 56 + r() * 24]), 'green', 9, 20);
      [[120, 13], [262, 11], [402, 9], [604, 10], [724, 13], [872, 12]].forEach(([x, w]) => trunk(g, x, 380, 400, w, 6, ['#5d5140', '#86745a', '#a8957a']));
    },
    near(g, k) {
      grass(g, 368, H, ['#a5d468', '#5da94e', '#2f7440']);
      path(g, lg(g, 0, 366, 0, 540, '#e6cf9c', '#b98c5a'), 'M500 368 Q560 392 470 414 Q360 446 250 540 L760 540 Q700 462 640 424 Q600 396 540 368 Z');
      g.save();
      g.clip(new Path2D('M500 368 Q560 392 470 414 Q360 446 250 540 L760 540 Q700 462 640 424 Q600 396 540 368 Z'));
      paintGround(g, 366, 'dirt', 'day');
      g.restore();
      // Undergrowth
      leaves(g, [[210, 372, 24], [250, 380, 20], [330, 374, 18], [690, 374, 22], [736, 382, 24], [420, 370, 14]], 'deep', 5, 40);
      // Framing trees
      trunk(g, 66, 424, 440, 36, -10);
      trunk(g, 900, 420, 440, 32, 14);
      leaves(g, [[0, 40, 74], [70, 6, 70], [150, 28, 54], [214, 0, 46], [960, 40, 78], [880, 4, 70], [800, 26, 54], [736, 0, 44]], 'green', 21, 42);
      path(g, '#6a4a30', 'M52 424 Q20 420 2 436 L26 434 Q50 430 66 432 Q100 428 128 440 Q104 420 86 418 Z');
      path(g, '#6a4a30', 'M880 420 Q846 420 826 434 Q862 430 890 430 Q930 428 956 438 Q936 420 918 414 Z');
      // Mossy log and mushrooms
      if (k.extra) {
        shadow(g, 770, 420, 62, 6);
        rect(g, lg(g, 0, 394, 0, 420, '#8a6442', '#4f3522'), 712, 394, 116, 25, 11);
        oval(g, '#caa274', 716, 406, 9, 12.5);
        oval(g, '#a87c50', 716, 406, 5, 8);
        rect(g, '#6fae4c', 744, 391, 66, 8, 4);
        [[196, 424, 1], [212, 428, 0.7], [842, 430, 0.8]].forEach(([x, y, s]) => {
          rect(g, '#fbf1dc', x - 3 * s, y - 14 * s, 6 * s, 14 * s, 2);
          path(g, '#d9443f', `M${x - 12 * s} ${y - 12 * s} Q${x} ${y - 32 * s} ${x + 12 * s} ${y - 12 * s} Z`);
          oval(g, '#fff', x - 3 * s, y - 18 * s, 2 * s);
          oval(g, '#fff', x + 4 * s, y - 15 * s, 1.6 * s);
        });
      }
      for (let x = 10; x < W; x += 36) if (x < 300 || x > 700) tuft(g, x, 440 + (x % 5) * 17, 0.95, 'green', x);
      flowers(g, 400, 530, 30, 12);
      signpost(g, 325, 412, k.sign);
    },
    live(ctx, k) {
      if (k.tod !== 'night') {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        [[430, 46], [540, 70], [668, 40]].forEach(([x, w], i) => {
          const a = 0.2 + 0.08 * Math.sin(k.t * 0.6 + i);
          poly(ctx, lg(ctx, 0, 0, 0, 440, k.tod === 'sunset' ? `rgba(255,190,110,${a})` : `rgba(255,250,200,${a})`, 'rgba(255,250,200,0)'), [[x, 0], [x + w, 0], [x + w - 130, 440], [x - 170 - w * 0.4, 440]]);
        });
        ctx.restore();
      }
      if (k.wild) gulls(ctx, k, 4, 210, 18, '#4d6b56');
      butterflies(ctx, k, 370);
      fireflies(ctx, k, 26);
    },
  },

  playground: {
    sun: [130, 86],
    far(g) {
      paintBackdrop(g, 330, 'day');
      treeline(g, 338, 54, 'far', 5);
    },
    near(g, k) {
      // School behind the field
      rect(g, '#f0d9a6', 52, 196, 408, 152);
      rect(g, lg(g, 52, 0, 460, 0, 'rgba(60,20,60,0.2)', 'rgba(60,20,60,0)', 'rgba(255,255,255,0.18)'), 52, 196, 408, 152);
      [[204, 196], [204, 272]].forEach(([, y]) => {
        for (let i = 0; i < 9; i++) {
          rect(g, '#fff6e0', 62 + i * 44, y + 14, 34, 42, 1);
          rect(g, lg(g, 0, y + 17, 0, y + 54, '#7fb6cd', '#3f6d86'), 65 + i * 44, y + 17, 28, 36);
          line(g, '#fff6e0', 2, [[79 + i * 44, y + 17], [79 + i * 44, y + 53]]);
        }
        rect(g, '#c25a45', 46, y + 62, 420, 7);
        rect(g, 'rgba(50,20,50,0.2)', 52, y + 69, 408, 4);
      });
      rect(g, '#c25a45', 44, 186, 424, 12, 2);
      poly(g, '#d97a58', [[206, 188], [256, 150], [306, 188]]);
      clockFace(g, 256, 174, 9, '#fff1d0');
      line(g, '#8a8f9a', 4, [[494, 346], [494, 150]]);
      treeline(g, 350, 40, 'green', 17, 520, 980);
      grass(g, 342, H, ['#a8da6c', '#6fbe55', '#3c8f46']);
      for (let i = 0; i < 9; i++) if (i % 2) poly(g, 'rgba(255,255,220,0.1)', [[480 + (i - 4.5) * 96, 344], [480 + (i - 3.5) * 96, 344], [480 + (i - 3.5) * 190, 540], [480 + (i - 4.5) * 190, 540]]);
      // Markings and goal
      g.strokeStyle = 'rgba(255,255,255,0.88)';
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(-10, 384);
      g.lineTo(970, 384);
      g.moveTo(670, 474);
      g.ellipse(480, 474, 190, 40, 0, 0, TAU);
      g.moveTo(-10, 474);
      g.lineTo(970, 474);
      g.stroke();
      const goal = (x, s) => {
        g.save();
        g.translate(x, 392);
        g.scale(s, 1);
        g.strokeStyle = 'rgba(255,255,255,0.55)';
        g.lineWidth = 1;
        g.beginPath();
        for (let i = 0; i <= 13; i++) {
          g.moveTo(i * 13, -112);
          g.lineTo(i * 12 + 7, -6);
        }
        for (let i = 0; i < 9; i++) {
          g.moveTo(i * 0.7, -112 + i * 13);
          g.lineTo(169 - i * 0.7, -112 + i * 13);
        }
        g.stroke();
        line(g, 'rgba(40,50,60,0.3)', 7, [[3, 2], [3, -112], [172, -112], [172, 2]]);
        line(g, '#ffffff', 6.5, [[0, 0], [0, -114], [169, -114], [169, 0]]);
        line(g, '#cdd6dc', 2, [[1, -114], [1, 0]], [[170, -112], [170, 0]]);
        g.restore();
      };
      goal(552, 1);
      // Scoreboard
      [772, 902].forEach((x) => rect(g, '#6b7280', x, 240, 7, 130));
      rect(g, '#1f2a3c', 750, 200, 180, 72, 6);
      rect(g, '#31415c', 754, 204, 172, 20, 4);
      text(g, 'মাঠের স্কোর', 840, 215, 12, '#f4e2b8');
      text(g, k.sign || 'বাংলা ২ : ১ বিদেশ', 840, 248, 17, '#ffd34f', 160);
      if (k.furn) drawProBench(g, 777, 388, 146, { woodMain: '#2f6fa8', woodLight: '#5b9bd0', ironFrame: true });
      flowers(g, 500, 536, 18, 5);
    },
    lights(g, k) {
      if (!k.night) return;
      for (let i = 0; i < 9; i += 2) rect(g, 'rgba(255,214,130,0.8)', 65 + i * 44, 289, 28, 36);
      glow(g, 840, 236, 120, '255,220,140', 0.25);
    },
    live(ctx, k) {
      const w = Math.sin(k.t * 3) * 4;
      path(ctx, k.night ? '#14503a' : '#1f8a55', `M496 152 Q520 ${146 + w} 552 ${153 - w} L552 ${189 - w} Q520 ${183 + w} 496 188 Z`);
      oval(ctx, '#e23b3b', 521, 169, 9);
      k.tree('big', 26, 402, 0.95);
      gulls(ctx, k, 6, 96);
      butterflies(ctx, k, 420);
      // Resting football
      shadow(ctx, 480, 415, 9, 2.4);
      oval(ctx, '#fbfbf7', 480, 407, 8);
      [[480, 407], [474, 402], [486, 402], [476, 413], [485, 412]].forEach(([x, y]) => oval(ctx, '#2a2a35', x, y, 2));
    },
  },

  'paddy-field': {
    sun: [660, 90],
    far(g) {
      paintBackdrop(g, 316, 'day');
      treeline(g, 322, 44, 'far', 11);
      mudHouse(g, 690, 326, 0.3, { roof: 'thatch' });
      mudHouse(g, 784, 327, 0.26);
      treeline(g, 326, 28, 'deep', 13, 40, 420);
    },
    near(g, k) {
      rect(g, '#a5c653', 0, 322, W, 100);
      // Plots with rows converging to the horizon
      const plots = [[322, 336, ['#d9dd6a', '#c2cd55']], [338, 360, ['#a8cf58', '#8dbb48']], [363, 398, ['#e3cf5e', '#c9ad43']], [402, 424, ['#93c553', '#6fa540']]];
      plots.forEach(([a, b, c], n) => {
        rect(g, lg(g, 0, a, 0, b, ...c), 0, a, W, b - a);
        for (let x = -300; x < W + 300; x += 18 + n * 7) {
          const p = (y) => 480 + (x - 480) * (0.55 + ((y - 322) / 100) * 0.7);
          line(g, n % 2 ? 'rgba(48,96,28,0.25)' : 'rgba(150,110,30,0.28)', 1.4 + n * 0.6, [[p(a), a], [p(b), b]]);
        }
        const r = rng(n + 3);
        for (let i = 0; i < 340; i++) {
          const y = a + r() * (b - a);
          const x = r() * W;
          const s = 3 + n * 2.6;
          line(g, [c[0], c[1], '#f4e48a', '#5f9438'][i % 4], 0.9 + n * 0.25, [[x, y], [x + (r() - 0.4) * s, y - s]]);
        }
        rect(g, '#8a6a3c', 0, b, W, 3);
        rect(g, '#6f9a44', 0, b - 1, W, 2);
      });
      rect(g, lg(g, 0, 424, 0, H, '#7dbb52', '#3f8a42'), 0, 424, W, 116);
      dirtRoad(g, 424, 494, 6);
      if (k.extra) {
        // Scarecrow
        line(g, '#7a5630', 6, [[700, 420], [700, 300]], [[656, 338], [744, 334]]);
        path(g, lg(g, 676, 0, 726, 0, '#a8323c', '#e2584d'), 'M660 330 L740 326 L742 344 L720 346 L724 394 L678 396 L682 348 L660 348 Z');
        [340, 356, 372].forEach((y) => rect(g, 'rgba(255,226,170,0.5)', 681, y, 41, 3));
        oval(g, '#e6cf9a', 700, 308, 14, 15);
        path(g, '#c79a4a', 'M670 300 Q700 262 732 298 Q700 306 670 300 Z');
        line(g, '#4a2f1c', 2, [[695, 306], [695, 308]], [[706, 306], [706, 308]], [[694, 315], [701, 318], [708, 314]]);
        // Cut sheaves
        [[96, 0.9], [134, 1.05], [172, 0.85]].forEach(([x, s]) => {
          shadow(g, x, 430, 22 * s, 4);
          path(g, lg(g, x - 16, 0, x + 16, 0, '#a67a2a', '#e9c765'), `M${x - 17 * s} 430 Q${x - 5 * s} 404 ${x - 18 * s} ${430 - 52 * s} L${x + 18 * s} ${430 - 52 * s} Q${x + 5 * s} 404 ${x + 17 * s} 430 Z`);
          rect(g, '#8a5f22', x - 8 * s, 401, 16 * s, 5, 2);
          for (let i = 0; i < 9; i++) line(g, '#f4dc8a', 1.6, [[x + (i - 4) * 4 * s, 430 - 50 * s], [x + (i - 4) * 5.4 * s, 430 - 62 * s]]);
        });
      }
      signpost(g, 250, 428, k.sign);
      for (let x = 0; x < W; x += 15) tuft(g, x, 546, 1.3, x % 45 ? 'green' : 'dry', x);
    },
    live(ctx, k) {
      k.tree('palm', 884, 426, 1.4, -1);
      k.tree('palm', 938, 430, 1.12);
      k.tree('round', 28, 424, 1.1);
      if (k.wild && !k.night) {
        heron(ctx, 392, 396, 0.8);
        heron(ctx, 560, 360, 0.52);
      }
      gulls(ctx, k, 8, 140);
      butterflies(ctx, k, 392);
      fireflies(ctx, k);
    },
  },

  'railway-station': {
    sun: [800, 74],
    far(g) {
      paintBackdrop(g, 330, 'day');
      treeline(g, 348, 64, 'far', 7);
      facade(g, 640, 352, 150, 150, { col: '#c9a68a', cols: 3, ground: 60, floorH: 74, seed: 3, balcony: false });
      treeline(g, 356, 34, 'green', 19);
      rect(g, '#9a8d86', 0, 350, W, 36);
      paintGround(g, 350, 'concrete', 'day', 386);
      for (let x = -6; x < W; x += 24) rect(g, '#6b4a35', x, 366, 13, 14, 1);
      [366, 377].forEach((y) => {
        rect(g, '#5b606d', 0, y, W, 4);
        rect(g, '#dfe4ea', 0, y, W, 1.6);
      });
    },
    mid(ctx, k) {
      if (k.vehicle !== 'train') return;
      const { x, moving } = travel(k.cfg, { rest: 900, enter: -30, exit: W + 1360, speed: 330, gap: 500 }); // same as TRAIN_RUN
      drawTrain(ctx, x, 380, k.t, moving, k.tod, k.cfg.vehicleLook === 'ghost');
    },
    near(g, k) {
      rect(g, lg(g, 0, 384, 0, H, '#cfc6bf', '#a39a98'), 0, 386, W, 154);
      paintGround(g, 386, 'concrete', 'day');
      rect(g, '#f0e7dc', 0, 384, W, 5);
      rect(g, '#f4c33f', 0, 393, W, 7);
      for (let x = 0; x < W; x += 8) oval(g, 'rgba(140,96,10,0.35)', x + 4, 396.5, 1.5, 1.2);
      // Canopy
      [150, 480, 810].forEach((x) => {
        rect(g, lg(g, x - 7, 0, x + 7, 0, '#1f5a52', '#4d978a', '#256a60'), x - 7, 150, 14, 254);
        rect(g, '#1f5a52', x - 13, 388, 26, 18, 2);
        rect(g, '#f0c04a', x - 9, 340, 18, 5);
        [-1, 1].forEach((d) => {
          g.strokeStyle = '#2f7568';
          g.lineWidth = 5;
          g.beginPath();
          g.moveTo(x + d * 5, 196);
          g.quadraticCurveTo(x + d * 14, 152, x + d * 62, 146);
          g.stroke();
        });
      });
      rect(g, '#2f7568', 0, 138, W, 12);
      const roof = `M0 88 L${W} 88 L${W} 140 L0 140 Z`;
      path(g, lg(g, 0, 88, 0, 140, '#b84f3e', '#7f2e2c'), roof);
      for (let x = 0; x < W; x += 13) rect(g, 'rgba(40,10,20,0.22)', x, 88, 3, 52);
      for (let x = 0; x < W; x += 24) path(g, '#f3e3c0', `M${x} 138 L${x + 24} 138 L${x + 24} 146 Q${x + 12} 162 ${x} 146 Z`);
      for (let x = 0; x < W; x += 24) oval(g, '#2f7568', x + 12, 147, 2.6);
      rect(g, 'rgba(34,14,34,0.18)', 0, 150, W, 26);
      // Station name board
      [386, 574].forEach((x) => line(g, '#3b4254', 3, [[x, 150], [x, 184]]));
      board(g, k.sign || 'সোনারগাঁও রেল স্টেশন', 480, 206, 290, 48, '#f6cf4a', '#231c26', '#231c26', 21);
      [262, 262].slice(1).forEach((x) => {
        line(g, '#3b4254', 3, [[x, 150], [x, 176]]);
        clockFace(g, x, 200, 21, '#1f5a52');
      });
      if (k.furn) {
        drawProBench(g, 255, 430, 142, { ironFrame: true, woodMain: '#8a5a34', woodLight: '#c08a52' });
        drawProBench(g, 705, 430, 138, { ironFrame: true, woodMain: '#8a5a34', woodLight: '#c08a52' });
      }
      if (k.extra) {
        // Luggage and a tea counter
        [[40, 372, 62, 42, '#a5603a'], [52, 344, 44, 28, '#3f7a96'], [108, 384, 40, 30, '#c79a3e']].forEach(([x, y, w, h, c]) => {
          rect(g, lg(g, 0, y, 0, y + h, c, c), x, y, w, h, 4);
          rect(g, 'rgba(30,10,30,0.25)', x, y + h - 7, w, 7, 3);
          rect(g, 'rgba(255,236,190,0.5)', x + w * 0.2, y, 5, h);
          rect(g, 'rgba(255,236,190,0.5)', x + w * 0.7, y, 5, h);
          line(g, '#3a2630', 3, [[x + w * 0.4, y], [x + w * 0.42, y - 5], [x + w * 0.58, y - 5], [x + w * 0.6, y]]);
        });
        shopFront(g, 858, 410, 110, 190, { label: 'চা-নাস্তা', goods: 'sweets', sign: '#a62c3a' });
        potted(g, 560, 412, 0.9, '#f07c98');
        potted(g, 404, 412, 0.9, '#f5b942');
      }
    },
    lights(g, k) {
      [120, 330, 640, 860].forEach((x) => {
        rect(g, '#fff4c8', x - 16, 152, 32, 5, 2);
        glow(g, x, 158, 150, '255,226,150', k.night ? 0.6 : 0.3);
      });
    },
    live(ctx, k) {
      clockHands(ctx, 262, 200, 21, k.t);
    },
  },

  rooftop: {
    sun: [180, 96],
    far(g) {
      skyline(g, 400, 5, '#b7c8d8', 120, 230, false);
      skyline(g, 400, 12, '#93a9c0', 80, 170, true);
      treeline(g, 398, 26, 'far', 4);
      skyline(g, 404, 23, '#c0958a', 40, 92, true);
    },
    near(g, k) {
      // Stair house and water tank
      facade(g, 700, 396, 190, 208, { col: '#dba883', cols: 1, ground: 210, seed: 6 });
      rect(g, '#f3e3c8', 726, 246, 74, 150);
      rect(g, lg(g, 730, 0, 796, 0, '#2a6f7a', '#4c9aa4'), 732, 252, 62, 144, 2);
      rect(g, 'rgba(10,30,40,0.25)', 740, 262, 46, 54, 2);
      rect(g, 'rgba(10,30,40,0.25)', 740, 326, 46, 58, 2);
      oval(g, '#f0c65a', 785, 326, 3);
      line(g, '#7d8692', 4, [[846, 396], [846, 186]], [[870, 396], [870, 186]], ...Array.from({ length: 9 }, (_, i) => [[846, 206 + i * 21], [870, 206 + i * 21]]));
      [[742, 78]].forEach(([x, w]) => {
        [x + 6, x + w - 12].forEach((lx) => rect(g, '#5a606d', lx, 158, 6, 20));
        rect(g, lg(g, x, 0, x + w, 0, '#1f242e', '#4c5565', '#2a303c'), x, 86, w, 76, 8);
        [102, 118, 134, 148].forEach((y) => rect(g, 'rgba(255,255,255,0.1)', x, y, w, 3));
        path(g, '#333b48', `M${x + 4} 88 Q${x + w / 2} 66 ${x + w - 4} 88 Z`);
        text(g, 'গাজী', x + w / 2, 126, 14, '#f4c33f');
      });
      // Parapet with openings
      rect(g, lg(g, 0, 330, 0, 396, '#e9c8a6', '#c79a7a'), 0, 336, 702, 62);
      for (let x = 14; x < 690; x += 50) {
        rect(g, '#8f6a62', x, 348, 34, 36, [16, 16, 2, 2]);
        rect(g, lg(g, 0, 350, 0, 384, '#9db4c6', '#8aa58a'), x + 3, 351, 28, 33, [14, 14, 0, 0]);
        rect(g, '#e3c09d', x + 15.4, 350, 4, 34);
      }
      rect(g, '#f6dfc2', 0, 328, 706, 11, 2);
      rect(g, 'rgba(60,26,50,0.22)', 0, 339, 702, 4);
      rect(g, lg(g, 0, 396, 0, H, '#d9bfa6', '#b3907c'), 0, 396, W, 144);
      paintGround(g, 396, 'concrete', 'day');
      if (k.extra) {
        [['#ef6f8e', 40], ['#f5b942', 84], ['#ffffff', 128], ['#ef6f8e', 654], ['#b98af0', 612]].forEach(([c, x], i) => potted(g, x, 408 + (i % 2) * 5, 1.12, c));
        // Rooftop bed with vegetables
        rect(g, lg(g, 0, 380, 0, 412, '#a86a45', '#7a452c'), 170, 386, 150, 26, 2);
        rect(g, '#5a3a28', 175, 382, 140, 7, 3);
        for (let i = 0; i < 9; i++) leaves(g, [[184 + i * 15, 374 - (i % 2) * 5, 9]], 'green', i, 60);
        [[196, 372], [228, 368], [258, 374], [290, 370]].forEach(([x, y]) => oval(g, '#e2483f', x, y, 3.8));
      }
      if (k.furn) {
        drawProChair(g, 415, 434, { facing: 'right', woodCol: '#8a5a34', cushionCol: '#d8663f' });
        drawProChair(g, 545, 434, { facing: 'left', woodCol: '#8a5a34', cushionCol: '#d8663f' });
      }
      if (k.sign) board(g, k.sign, 480, 300, 250, 40, '#f4e2b8', '#4a2a14', '#8a5c34', 17);
    },
    lights(g, k) {
      if (k.night) {
        skylineLamps(g, 396, 5, 120, 200);
        glow(g, 763, 236, 120, '255,206,120', 0.6);
        oval(g, '#fff0b4', 763, 236, 5);
      }
    },
    live(ctx, k) {
      clothesline(ctx, 40, 392, 300, [[0.08, 34, 56, k.shade('#e2574c')], [0.28, 46, 66, k.shade('#f4ead6'), k.shade('#3f8fc4')], [0.52, 30, 48, k.shade('#4a9fcf')], [0.7, 48, 62, k.shade('#eab13c'), k.shade('#b5443f')]]);
      fairyLights(ctx, 330, 742, 210, 30, k.t, k.tod !== 'day');
      if (k.furn) drawProTable(ctx, 480, 434, 96, { topCol: k.shade('#b77f4c'), edgeCol: k.shade('#8a5a34'), items: 'tea', t: k.t });
      gulls(ctx, k, 7, 120);
      // Kites
      if (k.tod !== 'night')
        [[300, 120, '#e2483f', '#f7c948'], [560, 74, '#3f8fd6', '#ffffff']].forEach(([x, y, a, b], i) => {
          const kx = x + Math.sin(k.t * 0.6 + i * 2) * 22;
          const ky = y + Math.cos(k.t * 0.8 + i) * 11;
          ctx.strokeStyle = 'rgba(80,70,90,0.4)';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(kx, ky + 8);
          ctx.quadraticCurveTo(kx + 30, ky + 120, kx + 90 - i * 40, 330);
          ctx.stroke();
          poly(ctx, a, [[kx, ky - 20], [kx + 17, ky], [kx, ky + 20], [kx - 17, ky]]);
          poly(ctx, b, [[kx, ky - 20], [kx + 17, ky], [kx, ky]]);
          poly(ctx, a, [[kx, ky + 18], [kx + 6, ky + 30], [kx - 6, ky + 30]]);
        });
    },
  },

  'mosque-eidgah': {
    sun: [870, 80],
    far(g) {
      skyline(g, 372, 31, '#bccfda', 60, 130, false);
      treeline(g, 374, 60, 'far', 5);
    },
    near(g, k) {
      const gold = (x, y, h) => {
        line(g, '#d9a42e', 3, [[x, y], [x, y - h]]);
        oval(g, '#f4cc55', x, y - h * 0.35, 4);
        g.strokeStyle = '#f4cc55';
        g.lineWidth = 3.2;
        g.beginPath();
        g.arc(x, y - h - 7, 7, -0.9, 4.1);
        g.stroke();
      };
      const dome = (x, y, r) => {
        const d = `M${x - r} ${y} C${x - r * 1.22} ${y - r * 0.7} ${x - r * 0.5} ${y - r * 1.12} ${x} ${y - r * 1.5} C${x + r * 0.5} ${y - r * 1.12} ${x + r * 1.22} ${y - r * 0.7} ${x + r} ${y} Z`;
        path(g, lg(g, x - r, 0, x + r, 0, '#16685c', '#2ea18a', '#8bdcc0'), d);
        g.save();
        g.clip(new Path2D(d));
        g.strokeStyle = 'rgba(255,255,255,0.22)';
        g.lineWidth = 1.6;
        g.beginPath();
        [-0.75, -0.42, 0, 0.42, 0.75].forEach((u) => {
          g.moveTo(x + u * r, y);
          g.quadraticCurveTo(x + u * r * 1.2, y - r * 0.8, x, y - r * 1.5);
        });
        g.stroke();
        g.restore();
        rect(g, '#fff8ea', x - r - 5, y - 3, r * 2 + 10, 9, 2);
        rect(g, '#d9a42e', x - r - 3, y + 1, r * 2 + 6, 2.4);
        gold(x, y - r * 1.48, r * 0.34);
      };
      const minaret = (x, h) => {
        rect(g, lg(g, x - 15, 0, x + 15, 0, '#cfc3b4', '#fffaf0', '#f1e7d8'), x - 14, 374 - h, 28, h);
        [0.3, 0.62, 0.94].forEach((u) => {
          const y = 374 - h * u;
          rect(g, '#fff8ea', x - 20, y - 5, 40, 10, 2);
          rect(g, '#2a8f7c', x - 18, y - 9, 36, 4);
          rect(g, 'rgba(60,30,60,0.2)', x - 14, y + 5, 28, 4);
        });
        [0.46, 0.78].forEach((u) => rect(g, '#3a5a63', x - 4, 374 - h * u - 10, 8, 20, [4, 4, 0, 0]));
        dome(x, 374 - h, 15);
      };
      minaret(150, 262);
      minaret(810, 262);
      dome(300, 214, 42);
      dome(660, 214, 42);
      rect(g, lg(g, 0, 160, 0, 220, '#fffaf0', '#e9dece'), 392, 176, 176, 44);
      dome(480, 178, 80);
      rect(g, lg(g, 176, 0, 784, 0, '#dccfc0', '#fdf7ec', '#fffdf6', '#f4ead9'), 176, 214, 608, 160);
      rect(g, '#2a8f7c', 170, 208, 620, 9, 2);
      for (let x = 176; x < 784; x += 19) path(g, '#fffaf0', `M${x} 209 L${x} 200 Q${x + 9.5} 188 ${x + 19} 200 L${x + 19} 209 Z`);
      rect(g, '#e9d49a', 176, 224, 608, 3);
      const arch = (x, w, h, c) => {
        const d = (q) => `M${x - w / 2 - q} 374 L${x - w / 2 - q} ${374 - h * 0.62} Q${x - w / 2 - q} ${374 - h * 0.9} ${x} ${374 - h - q * 1.4} Q${x + w / 2 + q} ${374 - h * 0.9} ${x + w / 2 + q} ${374 - h * 0.62} L${x + w / 2 + q} 374 Z`;
        path(g, '#e2c574', d(8));
        path(g, '#2a8f7c', d(5));
        path(g, lg(g, 0, 374 - h, 0, 374, '#3b2c3c', c), d(0));
        path(g, 'rgba(255,208,120,0.25)', d(-8));
      };
      [218, 292, 366].forEach((x) => arch(x, 44, 104, '#8a5d44'));
      [594, 668, 742].forEach((x) => arch(x, 44, 104, '#8a5d44'));
      rect(g, lg(g, 416, 0, 544, 0, '#efe3d2', '#fffdf6'), 412, 204, 136, 170);
      rect(g, '#e2c574', 412, 204, 136, 4);
      arch(480, 78, 142, '#9b6a4a');
      if (k.sign) board(g, k.sign, 480, 222, 190, 28, '#1f7f6d', '#fff3c4', '#d9a42e', 14);
      // Steps, courtyard, lawn
      [0, 1, 2].forEach((i) => rect(g, i % 2 ? '#efe6d8' : '#dcd0c0', 384 - i * 16, 372 + i * 5, 192 + i * 32, 6));
      rect(g, lg(g, 0, 384, 0, 424, '#f4eadb', '#dfd0bd'), 0, 386, W, 38);
      paintGround(g, 386, 'marble', 'day', 424);
      grass(g, 422, H, ['#a9d96f', '#6bb853', '#3c8c45']);
      poly(g, lg(g, 0, 420, 0, 540, '#efe2ce', '#d3bfa6'), [[400, 422], [560, 422], [650, 540], [310, 540]]);
      for (let i = 0; i < 6; i++) line(g, 'rgba(110,80,60,0.2)', 1.2, [[400 - i * i * 2.6, 426 + i * i * 4.2], [560 + i * i * 2.6, 426 + i * i * 4.2]]);
      [[90, 420], [870, 420]].forEach(([x, y]) => {
        for (let i = 0; i < 6; i++) leaves(g, [[x - 60 + i * 24, y - 8, 14]], 'green', i + 2, 50);
      });
      flowers(g, 408, 418, 40, 6);
      flowers(g, 440, 530, 26, 16);
    },
    lights(g, k) {
      [218, 292, 366, 594, 668, 742].forEach((x) => glow(g, x, 330, 46, '255,206,120', k.night ? 0.75 : 0.3));
      glow(g, 480, 316, 88, '255,210,130', k.night ? 0.85 : 0.35);
      if (k.night) [150, 810].forEach((x) => [0.3, 0.62, 0.94].forEach((u) => glow(g, x, 374 - 262 * u, 34, '140,255,200', 0.55)));
    },
    live(ctx, k) {
      k.tree('palm', 22, 412, 1.02);
      k.tree('palm', 938, 412, 1.02, -1);
      gulls(ctx, k, 9, 110);
    },
  },

  'sea-beach': {
    sun: [650, 100],
    far(g) {
      water(g, 268, 400, ['#8fd3e0', '#2f9cc0', '#1f7fae']);
      path(g, '#7fa6a8', 'M-10 270 Q60 236 130 252 Q200 262 240 270 Z');
      path(g, '#5f9184', 'M-10 271 Q40 250 96 260 Q130 266 150 271 Z');
    },
    mid(ctx, k) {
      sunGlitter(ctx, k, 270, 80);
      paintRipples(ctx, 272, 70, k.tod, k.t);
      sailBoat(ctx, ((k.t * 8 + 300) % 1180) - 110, 296, 0.5, k.t, '#e08a3c');
      sailBoat(ctx, 850 - Math.sin(k.t * 0.1) * 40, 308, 0.66, k.t + 1);
      const foam = k.night ? '170,190,230' : k.tod === 'sunset' ? '255,226,205' : '255,255,255';
      for (let n = 0; n < 4; n++) {
        const u = (k.t * 0.09 + n / 4) % 1;
        const y = 300 + u * u * 74;
        const h = 3 + u * 9;
        ctx.fillStyle = `rgba(${foam},${Math.sin(u * Math.PI) * 0.75})`;
        ctx.beginPath();
        for (let x = 0; x <= W; x += 24) ctx.lineTo(x, y + Math.sin(x * 0.018 + n * 2.1 + k.t * 0.6) * (3 + u * 5));
        for (let x = W; x >= 0; x -= 24) ctx.lineTo(x, y + h * (0.6 + 0.4 * Math.sin(x * 0.05 + n)) + Math.sin(x * 0.018 + n * 2.1 + k.t * 0.6) * (3 + u * 5));
        ctx.fill();
      }
    },
    near(g, k) {
      const d = 'M0 366 Q200 352 420 366 T820 364 T960 356 L960 540 L0 540 Z';
      path(g, 'rgba(255,255,255,0.75)', 'M0 360 Q200 346 420 360 T820 358 T960 350 L960 380 L0 380 Z');
      path(g, '#c9a572', d);
      path(g, lg(g, 0, 372, 0, H, '#f4dda9', '#ecc98c', '#d5a566'), 'M0 380 Q200 368 420 380 T820 378 T960 370 L960 540 L0 540 Z');
      g.save();
      g.clip(new Path2D('M0 382 Q200 370 420 382 T820 380 T960 372 L960 540 L0 540 Z'));
      paintGround(g, 366, 'sand', 'day');
      g.restore();
      if (k.extra) {
        // Umbrella with two loungers
        const lounge = (x, c) => {
          shadow(g, x + 42, 424, 56, 6);
          line(g, '#8a5a34', 5, [[x, 422], [x + 8, 404]], [[x + 78, 422], [x + 72, 404]]);
          poly(g, lg(g, 0, 380, 0, 410, c, '#ffffff'), [[x + 2, 406], [x + 84, 406], [x + 84, 400], [x + 28, 398], [x - 14, 362], [x - 20, 367]]);
          for (let i = 0; i < 4; i++) line(g, 'rgba(255,255,255,0.7)', 3, [[x + 30 + i * 14, 399], [x + 30 + i * 14, 406]]);
        };
        lounge(706, '#e2574c');
        lounge(820, '#3f8fc4');
        rect(g, lg(g, 790, 0, 797, 0, '#b98d55', '#f0d19a'), 790, 252, 7, 172);
        for (let i = 0; i < 8; i++) {
          const p = (u) => 694 + 200 * u;
          path(g, i % 2 ? '#fff6e4' : '#e4503f', `M794 226 Q${p(i / 8) + (794 - p(i / 8)) * 0.2} 236 ${p(i / 8)} 284 Q${p((i + 0.5) / 8)} 274 ${p((i + 1) / 8)} 284 Q${p((i + 1) / 8) + (794 - p((i + 1) / 8)) * 0.2} 236 794 226 Z`);
        }
        // Boat pulled up on the sand
        shadow(g, 300, 414, 110, 8);
        path(g, lg(g, 0, 366, 0, 416, '#2f7fb0', '#1d4f77'), 'M178 364 Q220 416 300 416 Q388 416 436 356 Q380 382 300 382 Q230 382 178 364 Z');
        path(g, '#f0b445', 'M181 369 Q230 392 300 392 Q384 392 432 364 L427 372 Q382 398 300 399 Q232 399 186 376 Z');
        path(g, '#7a4a2a', 'M196 372 Q240 384 300 384 Q370 384 414 370 Q370 390 300 390 Q238 390 196 372 Z');
      }
      [[560, 398], [590, 512], [90, 446]].forEach(([x, y], i) => {
        for (let p = 0; p < 5; p++) {
          const a = p * 1.257 - 0.3 + i;
          line(g, i ? '#f08a5c' : '#e8694c', 5, [[x, y], [x + Math.cos(a) * 9, y + Math.sin(a) * 5]]);
        }
      });
      signpost(g, 500, 410, k.sign);
    },
    live(ctx, k) {
      k.tree('palm', 62, 420, 1.56);
      k.tree('palm', 134, 408, 1.2, -1);
      gulls(ctx, k, 8, 130, 30, '#f4f6f8');
    },
  },

  'haor-bridge': {
    sun: [240, 92],
    far(g) {
      paintBackdrop(g, 296, 'day');
      treeline(g, 300, 24, 'far', 16);
      water(g, 298, H, ['#c3e6e6', '#63b0c6', '#2b7da3', '#1f5f88']);
      [[90, 60], [420, 44], [760, 80]].forEach(([x, w], i) => {
        path(g, '#7a9a52', `M${x - w} 322 Q${x} ${312 - i * 2} ${x + w} 322 Q${x} 327 ${x - w} 322 Z`);
        treeline(g, 320, 26, 'green', i + 30, x - w * 0.6, x + w * 0.6);
      });
      mudHouse(g, 726, 322, 0.22);
    },
    mid(ctx, k) {
      sunGlitter(ctx, k, 302, 90);
      paintRipples(ctx, 302, 230, k.tod, k.t);
      sailBoat(ctx, ((k.t * 10 + 520) % 1200) - 120, 346, 0.72, k.t, '#e0a03c');
      sailBoat(ctx, W + 100 - ((k.t * 7 + 700) % 1180), 330, 0.5, k.t + 2);
    },
    near(g, k) {
      // Floating plants
      [[60, 366], [120, 378], [860, 362], [910, 380], [560, 360]].forEach(([x, y]) => {
        [0, 14, -13, 26].forEach((d, i) => oval(g, ['#4f9a4a', '#6fb556'][i % 2], x + d, y + (i % 3) * 3, 10, 3.2));
        [0, 16].forEach((d) => {
          path(g, '#f59ab8', `M${x + d - 7} ${y - 2} Q${x + d - 5} ${y - 12} ${x + d} ${y - 14} Q${x + d + 5} ${y - 12} ${x + d + 7} ${y - 2} Z`);
          path(g, '#fcd0de', `M${x + d - 3} ${y - 2} Q${x + d} ${y - 12} ${x + d + 3} ${y - 2} Z`);
        });
      });
      // Piers under the deck
      for (let x = 36; x < W; x += 148) {
        [0, 26].forEach((d) => rect(g, lg(g, x + d, 0, x + d + 14, 0, '#4f3322', '#9a6b43', '#6d4830'), x + d, 440, 14, 100));
        line(g, '#5d3f28', 5, [[x + 7, 470], [x + 33, 505]]);
        oval(g, 'rgba(255,255,255,0.3)', x + 20, 520, 34, 4);
      }
      // Deck of planks
      poly(g, lg(g, 0, 384, 0, 462, '#d9a86c', '#b47e48'), [[0, 388], [W, 388], [W, 462], [0, 462]]);
      const r = rng(6);
      for (let x = -260; x < W + 260; x += 25) {
        const a = 480 + (x - 480) * 0.8;
        const b = 480 + (x - 480) * 1.02;
        poly(g, r() > 0.5 ? 'rgba(255,226,170,0.16)' : 'rgba(74,36,10,0.12)', [[a, 388], [a + 20, 388], [b + 25.5, 462], [b, 462]]);
        line(g, 'rgba(60,28,8,0.5)', 1.8, [[a, 388], [b, 462]]);
        oval(g, 'rgba(50,24,10,0.6)', a + 8, 393, 1.2);
        oval(g, 'rgba(50,24,10,0.6)', b + 9, 455, 1.7);
      }
      rect(g, lg(g, 0, 460, 0, 480, '#a87442', '#5e3b20'), 0, 460, W, 17);
      rect(g, '#e6bd84', 0, 459, W, 3);
      // Back rail with rope
      for (let x = 22; x < W; x += 114) {
        rect(g, lg(g, x, 0, x + 12, 0, '#6d4830', '#b98552', '#8a5f3b'), x, 314, 12, 78, 2);
        rect(g, '#d29d64', x - 2, 311, 16, 6, 2);
        [330, 358].forEach((y) => {
          [['#8a6a3c', 5], ['#d9b87c', 2.4]].forEach(([c, w]) => {
            g.strokeStyle = c;
            g.lineWidth = w;
            g.beginPath();
            g.moveTo(x + 12, y);
            g.quadraticCurveTo(x + 63, y + 17, x + 114, y);
            g.stroke();
          });
        });
      }
      signpost(g, 130, 408, k.sign);
    },
    live(ctx, k) {
      gulls(ctx, k, 9, 130);
    },
  },

  'tea-garden': {
    sun: [700, 84],
    far(g) {
      paintBackdrop(g, 300, 'day');
      const hill = (d, c1, c2, seed, rows, s) => {
        path(g, lg(g, 0, 190, 0, 420, c1, c2), d);
        g.save();
        g.clip(new Path2D(d));
        const r = rng(seed);
        for (let i = 0; i < rows; i++) {
          const y0 = 212 + (i * 230) / rows;
          const k = s * (0.6 + (i / rows) * 0.9);
          for (let x = -20; x < W + 20; x += 13 * k) {
            const y = y0 + Math.sin(x * 0.006 + seed) * 26;
            oval(g, '#2a6e3a', x, y + 3 * k, 8.4 * k, 6 * k);
            oval(g, r() > 0.5 ? '#6fb84c' : '#5caa46', x, y, 8 * k, 5 * k);
            oval(g, '#a5d663', x + 2 * k, y - 1.8 * k, 4.4 * k, 1.9 * k);
          }
        }
        g.restore();
      };
      hill('M-10 300 Q180 196 420 262 T960 240 L960 420 L-10 420 Z', '#8cc66a', '#4f9a4a', 2, 15, 0.62);
      [[140, 252, 0.42], [330, 254, 0.46], [560, 280, 0.4], [820, 262, 0.5]].forEach(([x, y, s]) => bigTree(g, x, y, s, 'green', x));
      hill('M-10 358 Q240 288 520 336 T960 306 L960 430 L-10 430 Z', '#7fc05c', '#3f8a42', 5, 13, 1.02);
    },
    near(g, k) {
      // Bungalow
      mudHouse(g, 664, 384, 0.6, { wall: '#f1e4cc', door: '#2f7a55' });
      // Front row of clipped bushes
      for (let x = -20; x < W + 30; x += 58) {
        if (x > 640 && x < 860) continue;
        leaves(g, [[x, 402, 24], [x + 24, 406, 21]], 'green', x + 50, 46);
      }
      rect(g, lg(g, 0, 418, 0, H, '#d99a68', '#b06a42'), 0, 418, W, 122);
      paintGround(g, 418, 'dirt', 'day');
      for (let x = 4; x < W; x += 24) tuft(g, x, 423, 0.6, 'green', x);
      for (let x = 0; x < W; x += 58) leaves(g, [[x, 546, 24], [x + 26, 550, 22]], 'deep', x + 9, 46);
      signpost(g, 128, 430, k.sign || 'সিলেট চা বাগান');
      if (k.extra)
        [[560, 424], [600, 428]].forEach(([x, y]) => {
          shadow(g, x, y, 22, 5);
          path(g, lg(g, x - 18, 0, x + 18, 0, '#94662f', '#dbaf6a'), `M${x - 19} ${y - 30} L${x + 19} ${y - 30} L${x + 13} ${y} L${x - 13} ${y} Z`);
          for (let i = 1; i < 4; i++) line(g, 'rgba(80,46,14,0.4)', 1.4, [[x - 18 + i, y - 30 + i * 8], [x + 18 - i, y - 30 + i * 8]]);
          leaves(g, [[x - 8, y - 33, 10], [x + 8, y - 34, 10]], 'green', x, 50);
        });
    },
    lights(g, k) {
      if (k.night) mudHouseLamps(g, 664, 384, 0.6);
    },
    live(ctx, k) {
      k.tree('big', 26, 420, 1.2);
      k.tree('big', 922, 412, 1.08);
      butterflies(ctx, k, 384);
      fireflies(ctx, k);
      gulls(ctx, k, 5, 130);
    },
  },

  'launch-ghat': {
    sun: [110, 90],
    far(g) {
      skyline(g, 306, 41, '#adc3d2', 34, 96, false);
      treeline(g, 310, 26, 'far', 9);
      water(g, 306, 440, ['#b3dbe0', '#5a9fb8', '#2f6f92']);
    },
    mid(ctx, k) {
      sunGlitter(ctx, k, 310, 90);
      paintRipples(ctx, 310, 110, k.tod, k.t);
      sailBoat(ctx, ((k.t * 11 + 60) % 1160) - 100, 334, 0.5, k.t, '#e08a3c');
      k.sprite(`launch|${k.sign}`, 700, 370, (g) => {
        g.translate(24, 350);
        launch(g, k.sign || 'এম.ভি. সুন্দরবন এক্সপ্রেস');
      }, 256, 48 + Math.sin(k.t * 0.9) * 1.8, k.night && ((c) => {
        for (let i = 0; i < 16; i++) rect(c, 'rgba(255,214,130,0.75)', 292 + i * 34, 48 + 350 - 105, 23, 20, 3);
        for (let i = 0; i < 14; i++) rect(c, 'rgba(255,214,130,0.75)', 314 + i * 34, 48 + 350 - 167, 23, 20, 3);
      }));
    },
    near(g, k) {
      // Pontoon and jetty
      rect(g, lg(g, 0, 404, 0, 436, '#4d5563', '#2c3240'), 0, 404, W, 34);
      for (let x = 20; x < W; x += 92) {
        oval(g, '#1c1d26', x + 20, 424, 14, 12);
        oval(g, '#454a58', x + 20, 424, 7, 6);
      }
      rect(g, lg(g, 0, 404, 0, H, '#cbbfb4', '#a59588'), 0, 406, W, 134);
      paintGround(g, 406, 'concrete', 'day');
      rect(g, '#eadfd2', 0, 402, W, 6);
      for (let x = 0; x < W; x += 60) poly(g, '#f4c33f', [[x, 409], [x + 30, 409], [x + 22, 418], [x - 8, 418]]);
      // Bollards and rope
      [300, 640, 880].forEach((x) => {
        shadow(g, x, 424, 20, 5);
        rect(g, lg(g, x - 10, 0, x + 10, 0, '#2a2f3c', '#666f82'), x - 9, 394, 18, 30, 3);
        oval(g, '#7a8397', x, 394, 14, 5.4);
      });
      g.strokeStyle = '#d9b87c';
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(300, 402);
      g.quadraticCurveTo(290, 384, 300, 350);
      g.moveTo(640, 402);
      g.quadraticCurveTo(660, 392, 664, 352);
      g.stroke();
      // Kiosk and goods
      shopFront(g, 34, 412, 150, 206, { label: 'টিকিট কাউন্টার', goods: 'mixed', sign: '#1f6f8f', awning: ['#2f8fb0', '#f4fbff'] });
      if (k.extra) {
        [[208, 416, 46, 40, '#b9864e'], [226, 376, 36, 30, '#a5723c'], [258, 416, 34, 30, '#c79a5c']].forEach(([x, y, w, h, c]) => {
          rect(g, lg(g, 0, y - h, 0, y, c, '#7a4e28'), x, y - h, w, h, 2);
          line(g, 'rgba(60,30,10,0.45)', 2, [[x, y - h], [x + w, y]], [[x + w, y - h], [x, y]]);
        });
        [[730, '#e9dcc0'], [762, '#dccba6']].forEach(([x, c]) => {
          shadow(g, x, 424, 24, 5);
          path(g, lg(g, x - 20, 0, x + 20, 0, '#b39c6e', c), `M${x - 18} 424 Q${x - 24} 396 ${x - 8} 388 L${x - 10} 380 L${x + 10} 380 L${x + 8} 388 Q${x + 24} 396 ${x + 18} 424 Z`);
          line(g, '#8a6a3c', 2.4, [[x - 8, 388], [x + 8, 388]]);
        });
      }
      streetLamp(g, 910, 416, 220);
    },
    lights(g, k) {
      streetLampLight(g, 910, 416, 220);
      glow(g, 110, 290, 110, '255,206,120', k.night ? 0.7 : 0.3);
    },
    live(ctx, k) {
      gulls(ctx, k, 10, 90, 28);
    },
  },

  'eid-mela': {
    sun: [840, 76],
    far(g) {
      paintBackdrop(g, 350, 'day');
      treeline(g, 366, 66, 'far', 5);
      rect(g, lg(g, 0, 360, 0, 404, '#a9d870', '#74b856'), 0, 362, W, 60);
    },
    mid(ctx, k) {
      // Ferris wheel
      const [cx, cy, R] = [196, 214, 148];
      const c = (h) => k.shade(h);
      line(ctx, c('#8a3f5c'), 9, [[cx, cy], [cx - 74, 404]], [[cx, cy], [cx + 74, 404]]);
      line(ctx, c('#6d2f4a'), 5, [[cx - 50, 340], [cx + 50, 340]]);
      const a = k.t * 0.22;
      ctx.lineWidth = 5;
      ctx.strokeStyle = c('#d9476a');
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TAU);
      ctx.stroke();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = c('#f4c33f');
      ctx.beginPath();
      ctx.arc(cx, cy, R - 13, 0, TAU);
      ctx.stroke();
      const spokes = Array.from({ length: 12 }, (_, i) => [[cx, cy], [cx + Math.cos(a + (i * TAU) / 12) * R, cy + Math.sin(a + (i * TAU) / 12) * R]]);
      line(ctx, c('#f0e3d0'), 2.4, ...spokes);
      oval(ctx, c('#f4c33f'), cx, cy, 14);
      oval(ctx, c('#d9476a'), cx, cy, 8);
      spokes.forEach(([, [x, y]], i) => {
        const col = c(['#3f8fd6', '#e8643c', '#3fae6b', '#a45cc0'][i % 4]);
        line(ctx, c('#5a4a5a'), 2, [[x, y], [x - 13, y + 20]], [[x, y], [x + 13, y + 20]]);
        path(ctx, col, `M${x - 17} ${y + 20} L${x + 17} ${y + 20} L${x + 13} ${y + 38} L${x - 13} ${y + 38} Z`);
        path(ctx, c('#fff4dc'), `M${x - 19} ${y + 3} Q${x} ${y - 14} ${x + 19} ${y + 3} Z`);
        if (k.tod !== 'day') glow(ctx, x, y, 20, '255,220,130', 0.75);
      });
    },
    near(g, k) {
      rect(g, lg(g, 0, 396, 0, H, '#e2bd8b', '#bd8c5c'), 0, 398, W, 142);
      paintGround(g, 398, 'dirt', 'day');
      for (let x = 0; x < W; x += 26) tuft(g, x, 401, 0.5, 'green', x);
      tent(g, 20, 412, 128, 128, '#2f8fb0', '#fff4dc', 'খেলনা', ['#e2574c', '#f3bb42', '#77b45a', '#4aa3cf']);
      tent(g, 726, 412, 132, 132, '#d9476a', '#fff4dc', 'মিষ্টি', ['#f7e9cc', '#e8a03c', '#c4652f']);
      tent(g, 868, 414, 130, 122, '#3fae6b', '#fff4dc', 'চুড়ি-ফিতা', ['#c8385a', '#eab13c', '#8956a8', '#3f7fbf']);
      // Gate
      [290, 622].forEach((x) => {
        rect(g, lg(g, x, 0, x + 26, 0, '#a62c3a', '#e2584d', '#b8353f'), x, 232, 26, 180, 2);
        for (let y = 246; y < 400; y += 26) {
          for (let p = 0; p < 6; p++) oval(g, '#ffe7a8', x + 13 + Math.cos(p * 1.047) * 5, y + Math.sin(p * 1.047) * 5, 3);
          oval(g, '#f0913c', x + 13, y, 2.8);
        }
        rect(g, '#f4c33f', x - 5, 226, 36, 9, 2);
        rect(g, '#f4c33f', x - 5, 404, 36, 10, 2);
        path(g, '#f4c33f', `M${x + 1} 226 Q${x + 13} 196 ${x + 25} 226 Z`);
      });
      path(g, lg(g, 0, 190, 0, 262, '#e2584d', '#a62c3a'), 'M286 262 L286 238 Q467 160 652 238 L652 262 Q467 196 286 262 Z');
      g.strokeStyle = '#f4c33f';
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(286, 238);
      g.quadraticCurveTo(467, 160, 652, 238);
      g.moveTo(286, 262);
      g.quadraticCurveTo(467, 196, 652, 262);
      g.stroke();
      board(g, k.sign || 'শুভ বৈশাখী ও আনন্দ মেলা', 469, 262, 290, 44, '#fff3d6', '#a3243a', '#f0a83c', 20);
      if (k.extra) {
        // Clay toys and pots
        [[676, 418, 1], [702, 422, 0.8]].forEach(([x, y, s]) => {
          shadow(g, x, y, 16 * s, 4);
          path(g, lg(g, x - 14, 0, x + 14, 0, '#8a4322', '#e08a58'), `M${x - 6 * s} ${y - 34 * s} L${x + 6 * s} ${y - 34 * s} Q${x + 6 * s} ${y - 28 * s} ${x + 15 * s} ${y - 18 * s} Q${x + 14 * s} ${y} ${x} ${y} Q${x - 14 * s} ${y} ${x - 15 * s} ${y - 18 * s} Q${x - 6 * s} ${y - 28 * s} ${x - 6 * s} ${y - 34 * s} Z`);
          line(g, '#fff0cf', 1.8, [[x - 13 * s, y - 16 * s], [x - 6 * s, y - 21 * s], [x, y - 16 * s], [x + 6 * s, y - 21 * s], [x + 13 * s, y - 16 * s]]);
        });
      }
    },
    lights(g, k) {
      const a = k.night ? 0.95 : 0.3;
      [84, 792, 932].forEach((x) => glow(g, x, 330, 96, '255,206,120', a));
      glow(g, 469, 262, 210, '255,216,140', a * 0.6);
      if (k.night) glow(g, 469, 420, 380, '255,190,110', 0.3);
    },
    live(ctx, k) {
      bunting(ctx, -10, 300, 116, 22, k.t);
      bunting(ctx, 640, 970, 116, 22, k.t + 1);
      fairyLights(ctx, 290, 648, 196, -10, k.t, k.tod !== 'day');
      // Balloon bunch
      [[-16, -92, '#e2483f'], [12, -100, '#f5b83d'], [-2, -122, '#3f8fd6'], [24, -76, '#3fae6b'], [-26, -66, '#c05cb4']].forEach(([dx, dy, c], i) => {
        const s = Math.sin(k.t * 1.3 + i) * 3;
        line(ctx, 'rgba(70,50,60,0.5)', 0.9, [[256, 408], [256 + dx + s, 408 + dy + 14]]);
        oval(ctx, k.shade(c), 256 + dx + s, 408 + dy, 12, 14.5);
        oval(ctx, 'rgba(255,255,255,0.45)', 260 + dx + s, 403 + dy, 3, 4.4, -0.5);
      });
    },
  },

  'rickshaw-street': {
    sun: [480, 72],
    houses: [
      [-20, 384, 186, 344, { col: '#c98762', seed: 21, cols: 3, old: true, shop: { label: 'বাকরখানি', goods: 'sweets', sign: '#8d3a24', awning: ['#d8763c', '#fff2d8'] } }],
      [166, 384, 124, 268, { col: '#8fa98a', seed: 24, cols: 2, old: true, shop: { label: 'ঘড়ি ঘর', goods: 'phone', sign: '#2f5f6f', awning: ['#3f8f8a', '#eefaf4'] } }],
      [290, 384, 222, 356, { col: '#dba86c', seed: 27, cols: 4, old: true, shop: { goods: 'sweets', sign: '#a3243a', awning: ['#c8323f', '#ffe9b8'] } }],
      [512, 384, 120, 250, { col: '#b98796', seed: 31, cols: 2, old: true, shop: { label: 'আতর', goods: 'books', sign: '#5a3a7a', awning: ['#7f58a8', '#f4ecff'] } }],
      [632, 384, 196, 336, { col: '#d59a7a', seed: 34, cols: 3, old: true, shop: { label: 'কাপড়ের দোকান', goods: 'cloth', sign: '#1f6f5c', awning: ['#2fa07c', '#f2fff6'] } }],
      [828, 384, 150, 292, { col: '#9aaabf', seed: 37, cols: 2, old: true, shop: { label: 'চশমা', goods: 'phone', sign: '#3a4a78' } }],
    ],
    far(g) {
      skyline(g, 380, 51, '#c5cbd2', 200, 360, false);
    },
    near(g, k) {
      this.houses.forEach(([x, y, w, h, o], i) => facade(g, x, y, w, h, i === 2 ? { ...o, shop: { ...o.shop, label: k.sign || 'শাহী কাচ্চি বিরিয়ানি' } } : o));
      // Biryani pots at the shop front
      if (k.extra)
        [432, 470].forEach((x) => {
          shadow(g, x, 398, 22, 5);
          path(g, lg(g, x - 18, 0, x + 18, 0, '#8a4a22', '#eab070', '#a85f30'), `M${x - 15} 364 L${x + 15} 364 Q${x + 25} 386 ${x + 14} 398 L${x - 14} 398 Q${x - 25} 386 ${x - 15} 364 Z`);
          oval(g, '#d23b44', x, 362, 17, 6);
        });
      rect(g, '#cdbfb2', 0, 382, W, 28);
      paintGround(g, 382, 'concrete', 'day', 410);
      if (k.extra)
        [432, 470].forEach((x) => {
          path(g, lg(g, x - 18, 0, x + 18, 0, '#8a4a22', '#eab070', '#a85f30'), `M${x - 15} 364 L${x + 15} 364 Q${x + 25} 386 ${x + 14} 400 L${x - 14} 400 Q${x - 25} 386 ${x - 15} 364 Z`);
          oval(g, '#d23b44', x, 362, 17, 6);
        });
      rect(g, '#efe5d8', 0, 406, W, 7);
      rect(g, lg(g, 0, 413, 0, H, '#77727c', '#54505e'), 0, 413, W, 127);
      paintGround(g, 413, 'road', 'day');
      nearPavement(g);
      pole(g, 164, 398, 312);
      pole(g, 636, 398, 300);
      wires(g, 82);
      wires(g, 112);
      if (k.extra) {
        rickshaw(g, 96, 408, 1.02);
        rickshaw(g, 884, 408, 1.02);
      }
    },
    lights(g, k) {
      if (k.night) this.houses.forEach(([x, y, w, h, o]) => facadeLamps(g, x, y, w, h, o));
      glow(g, 400, 300, 170, '255,196,104', k.night ? 0.5 : 0.25);
    },
    live(ctx, k) {
      fairyLights(ctx, 0, 480, 216, 18, k.t, k.tod !== 'day');
      fairyLights(ctx, 480, 960, 216, 18, k.t + 1, k.tod !== 'day');
      if (k.extra) smoke(ctx, 450, 356, k.t, 5);
      gulls(ctx, k, 5, 44);
    },
  },

  sundarbans: {
    sun: [560, 92],
    far(g) {
      paintBackdrop(g, 300, 'day', false);
      treeline(g, 306, 74, 'far', 6);
      treeline(g, 314, 46, 'green', 16, -20, 330);
      treeline(g, 314, 46, 'green', 18, 660, 980);
      water(g, 308, 440, ['#bfe0cf', '#6fae9e', '#3f7f7c']);
    },
    mid(ctx, k) {
      sunGlitter(ctx, k, 312, 90);
      paintRipples(ctx, 312, 110, k.tod, k.t);
      sailBoat(ctx, 480 + Math.sin(k.t * 0.08) * 90, 352, 0.72, k.t, null);
    },
    near(g, k) {
      const bank = 'M0 392 Q140 404 330 414 Q560 424 720 410 Q860 400 960 390 L960 540 L0 540 Z';
      path(g, '#5d5140', 'M0 386 Q140 398 330 408 Q560 418 720 404 Q860 394 960 384 L960 420 L0 420 Z');
      path(g, lg(g, 0, 390, 0, H, '#b39a72', '#8a7050', '#665038'), bank);
      g.save();
      g.clip(new Path2D(bank));
      paintGround(g, 388, 'mud', 'day');
      [[180, 480, 90, 9], [620, 500, 120, 11], [420, 452, 60, 5]].forEach(([x, y, a, b]) => {
        oval(g, 'rgba(60,44,30,0.4)', x, y, a, b);
        oval(g, 'rgba(176,214,208,0.55)', x, y + 1, a - 5, b - 2);
      });
      g.restore();
      // Mangroves standing on stilt roots
      const mangrove = (x, y, s, seed, flip) => {
        g.save();
        g.translate(x, y);
        g.scale(s * flip, s);
        shadow(g, 0, 4, 96, 10);
        [['#4b3626', 10], ['#7d5f45', 6]].forEach(([c, w]) => {
          g.strokeStyle = c;
          g.lineWidth = w;
          g.beginPath();
          [[-84, 6], [-58, 12], [-30, 8], [26, 12], [56, 8], [86, 10]].forEach(([rx, ry], i) => {
            g.moveTo(i < 3 ? -4 : 4, -94 + Math.abs(i - 2.5) * 6);
            g.bezierCurveTo(rx * 0.5, -88, rx * 0.95, -52, rx, ry);
          });
          g.stroke();
        });
        trunk(g, 0, -66, 130, 13, 12);
        line(g, '#6b4d36', 8, [[6, -140], [-52, -190]], [[10, -150], [66, -196]]);
        leaves(g, [[-70, -198, 38], [-26, -222, 44], [28, -230, 46], [76, -204, 38], [4, -190, 40], [-104, -178, 24], [108, -184, 24]], 'deep', seed, 40);
        g.restore();
      };
      mangrove(118, 416, 1.18, 5, 1);
      mangrove(858, 410, 1.2, 8, -1);
      // Breathing roots
      const r = rng(7);
      for (let i = 0; i < 64; i++) {
        const x = r() * W;
        const y = 420 + r() * 112;
        if (x > 330 && x < 640 && y > 430) continue;
        const h = 8 + r() * 13;
        poly(g, i % 2 ? '#5a4634' : '#6f5842', [[x - 2.2, y], [x, y - h], [x + 2.2, y]]);
      }
      if (k.extra) {
        // Watch tower
        line(g, '#6b4d30', 6, [[628, 408], [648, 236]], [[722, 404], [702, 236]], [[634, 360], [716, 300]], [[716, 360], [634, 300]]);
        rect(g, '#94693c', 628, 230, 94, 9, 2);
        rect(g, '#7d5530', 634, 196, 82, 34);
        for (let i = 0; i < 6; i++) rect(g, '#b3834c', 636 + i * 14, 212, 10, 18);
        path(g, lg(g, 0, 156, 0, 200, '#c79a4c', '#8a642c'), 'M612 200 L675 150 L738 200 Z');
      }
      signpost(g, 300, 428, k.sign);
      // Royal prints
      if (k.extra) [[520, 470], [556, 484], [500, 500]].forEach(([x, y]) => {
        oval(g, 'rgba(50,34,22,0.55)', x, y, 7, 4);
        [-6, -2, 3, 7].forEach((d) => oval(g, 'rgba(50,34,22,0.55)', x + d, y - 6, 2, 1.6));
      });
    },
    live(ctx, k) {
      if (k.wild && !k.night) {
        heron(ctx, 420, 414, 0.9);
        // Spotted deer at the water
        ctx.save();
        ctx.translate(566, 416);
        ctx.scale(0.92, 0.92);
        const c = k.shade;
        shadow(ctx, 0, 0, 30, 4);
        line(ctx, c('#9a5f34'), 4, [[-17, -28], [-19, 0]], [[-10, -28], [-9, 0]], [[14, -28], [13, 0]], [[20, -28], [22, 0]]);
        path(ctx, c('#c47f48'), 'M-24 -46 Q-4 -53 20 -46 Q28 -58 31 -70 L41 -68 Q38 -46 26 -30 Q0 -20 -22 -28 Q-28 -36 -24 -46 Z');
        path(ctx, c('#c47f48'), 'M29 -74 Q38 -80 44 -74 L56 -68 Q56 -63 50 -63 L36 -64 Z');
        line(ctx, c('#6b4528'), 2.2, [[36, -76], [30, -92], [22, -100]], [[31, -90], [38, -98]], [[40, -76], [42, -94], [36, -104]], [[42, -92], [50, -100]]);
        [[-15, -42], [-6, -45], [4, -43], [12, -40], [-10, -35], [0, -35], [9, -33], [19, -42]].forEach(([x, y]) => oval(ctx, c('#fbeed6'), x, y, 1.6));
        oval(ctx, '#241812', 44, -72, 1.4);
        oval(ctx, c('#c47f48'), 30, -77, 6, 2.6, 0.5);
        ctx.restore();
      }
      gulls(ctx, k, 7, 120);
      fireflies(ctx, k, 24);
    },
  },

  'haunted-bari': {
    sun: [735, 104],
    spooky: true,
    far(g) {
      const r = rng(8);
      for (let i = 0; i < 26; i++) {
        const x = i * 40 + r() * 20;
        const h = 70 + r() * 90;
        line(g, '#3e4866', 3 + r() * 4, [[x, 400], [x + 4, 400 - h]], [[x + 3, 400 - h * 0.6], [x + 20, 400 - h * 0.9]], [[x + 3, 400 - h * 0.5], [x - 16, 400 - h * 0.78]]);
      }
      rect(g, lg(g, 0, 300, 0, 410, 'rgba(110,124,170,0)', 'rgba(110,124,170,0.55)'), 0, 300, W, 110);
    },
    near(g, k) {
      // Ruined zamindar house
      const x = 520;
      const wall = lg(g, x, 0, x + 380, 0, '#3a3550', '#5b5470', '#6d6680');
      rect(g, wall, x, 150, 380, 256);
      poly(g, '#4a4462', [[x + 130, 152], [x + 190, 96], [x + 250, 152]]);
      rect(g, '#7a7390', x - 8, 146, 396, 11, 2);
      rect(g, '#7a7390', x - 4, 262, 388, 9, 2);
      const r = rng(3);
      for (let i = 0; i < 12; i++) rect(g, i === 4 || i === 9 ? 'rgba(0,0,0,0)' : '#7a7390', x + 4 + i * 32, 122 + (i % 5 === 2 ? 12 : 0), 9, 26 - (i % 5 === 2 ? 12 : 0));
      // Columns
      [0, 92, 190, 282, 372].forEach((d) => {
        rect(g, lg(g, x + d - 8, 0, x + d + 12, 0, '#4a4462', '#8d86a2', '#5f5876'), x + d - 7, 272, 17, 134);
        rect(g, '#8d86a2', x + d - 11, 270, 25, 8);
        rect(g, '#7a7390', x + d - 12, 396, 27, 11);
      });
      // Openings
      [[36, 178], [122, 178], [214, 178], [302, 178]].forEach(([d, y]) => {
        rect(g, '#7a7390', x + d - 5, y - 6, 50, 76, [24, 24, 0, 0]);
        rect(g, '#14101f', x + d, y, 40, 68, [20, 20, 0, 0]);
        line(g, '#4a3a38', 4, [[x + d - 2, y + 30], [x + d + 42, y + 40]]);
      });
      rect(g, '#7a7390', x + 112, 290, 62, 116, [30, 30, 0, 0]);
      rect(g, '#0f0c18', x + 118, 298, 50, 108, [25, 25, 0, 0]);
      poly(g, '#4a3430', [[x + 118, 316], [x + 136, 322], [x + 136, 402], [x + 118, 406]]);
      [[24, 306], [214, 306], [306, 306]].forEach(([d, y]) => rect(g, '#14101f', x + d, y, 46, 64, [22, 22, 0, 0]));
      // Fallen plaster showing brick, cracks, creepers
      for (let i = 0; i < 9; i++) {
        const px = x + 10 + r() * 340;
        const py = 166 + r() * 200;
        path(g, '#54383c', `M${px} ${py} l${12 + r() * 14} ${-5 + r() * 6} l${5 + r() * 8} ${12 + r() * 8} l${-16 - r() * 10} ${9 + r() * 5} Z`);
        line(g, 'rgba(20,14,30,0.6)', 1, [[px + 2, py + 4], [px + 20, py + 3]], [[px + 1, py + 10], [px + 20, py + 9]]);
      }
      line(g, 'rgba(16,10,26,0.7)', 1.8, [[x + 96, 158], [x + 84, 186], [x + 98, 206], [x + 88, 236]], [[x + 290, 270], [x + 282, 292], [x + 296, 316]]);
      leaves(g, [[x + 366, 160, 22], [x + 384, 190, 20], [x + 372, 224, 16], [x + 390, 254, 15], [x + 6, 150, 15], [x - 4, 172, 12], [x + 190, 100, 10]], 'gloom', 14, 46);
      // Banyan
      trunk(g, 168, 416, 250, 46, 4, ['#1f1b2a', '#3d3648', '#575066']);
      [['#1f1b2a', 26, 0], ['#3d3648', 12, -3]].forEach(([c, w, d]) => {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.beginPath();
        g.moveTo(150, 226 + d);
        g.quadraticCurveTo(90, 160 + d, -20, 176 + d);
        g.moveTo(180, 222 + d);
        g.quadraticCurveTo(270, 140 + d, 400, 172 + d);
        g.moveTo(168, 200);
        g.lineTo(182, 90);
        g.stroke();
      });
      path(g, '#2a2536', 'M130 416 Q90 410 62 426 Q110 422 150 424 Q200 420 262 428 Q230 410 204 408 Z');
      leaves(g, [[-6, 128, 60], [70, 96, 70], [160, 58, 80], [256, 76, 72], [340, 112, 60], [410, 146, 40], [120, 140, 46], [220, 138, 48]], 'gloom', 33, 46);
      rect(g, lg(g, 0, 404, 0, H, '#6a6a78', '#3b3a4a'), 0, 404, W, 136);
      paintGround(g, 404, 'mud', 'day');
      path(g, 'rgba(180,176,190,0.25)', 'M632 406 L700 406 Q660 450 560 540 L300 540 Q560 460 632 406 Z');
      path(g, '#2a2536', 'M130 414 Q90 410 62 428 Q110 422 150 426 Q200 420 262 430 Q230 410 204 406 Z');
      for (let i = 0; i < W; i += 34) tuft(g, i, 412 + (i % 4) * 3, 0.8, 'gloom', i);
      // Crooked grave stones
      [[598, 412, -0.08], [742, 414, 0.1]].forEach(([gx, gy, a]) => {
        g.save();
        g.translate(gx, gy);
        g.rotate(a);
        rect(g, lg(g, -13, 0, 13, 0, '#57566a', '#8c8aa0'), -13, -38, 26, 40, [13, 13, 0, 0]);
        line(g, 'rgba(24,20,36,0.5)', 1.6, [[-6, -24], [6, -24]], [[-6, -18], [4, -18]]);
        g.restore();
      });
      if (k.furn) drawProBench(g, 325, 434, 142, { woodMain: '#5b5058', woodLight: '#756a72' });
      signpost(g, 470, 424, k.sign || 'সাবধান! পুরোনো বটতলা');
    },
    lights(g) {
      [[654, 178], [822, 178]].forEach(([x, y]) => {
        glow(g, x, y + 36, 70, '255,120,50', 0.6);
        rect(g, 'rgba(255,160,70,0.5)', x - 18, y + 2, 38, 64, [18, 18, 0, 0]);
      });
    },
    live(ctx, k) {
      // Hanging roots
      ctx.strokeStyle = k.night ? '#191524' : '#2c2738';
      [10, 44, 78, 238, 276, 312, 350, 392].forEach((x, i) => {
        const s = Math.sin(k.t * 1.2 + i) * 6;
        const l = 96 + (i % 3) * 40;
        ctx.lineWidth = 2 + (i % 3);
        ctx.beginPath();
        ctx.moveTo(x, 166);
        ctx.quadraticCurveTo(x + s * 0.3, 166 + l * 0.6, x + s, 166 + l);
        ctx.stroke();
      });
      // Eyes in the dark doorway
      const b = Math.sin(k.t * 0.9) > -0.8 ? 1 : 0.1;
      [654, 672].forEach((x) => oval(ctx, '#ffd84f', x, 338, 3.4, 4 * b));
      // Bats
      ctx.fillStyle = '#17131f';
      for (let i = 0; i < 6; i++) {
        const x = ((k.t * (34 + i * 5) + i * 190) % (W + 120)) - 60;
        const y = 92 + i * 22 + Math.sin(k.t * 2 + i * 2) * 18;
        const f = Math.sin(k.t * 13 + i) * 7;
        ctx.beginPath();
        ctx.moveTo(x, y + 4);
        ctx.quadraticCurveTo(x - 8, y - 5, x - 17, y - f);
        ctx.quadraticCurveTo(x - 10, y + 2, x - 6, y + 4);
        ctx.lineTo(x, y + 8);
        ctx.lineTo(x + 6, y + 4);
        ctx.quadraticCurveTo(x + 10, y + 2, x + 17, y - f);
        ctx.quadraticCurveTo(x + 8, y - 5, x, y + 4);
        ctx.fill();
      }
      for (let m = 0; m < 3; m++) {
        const mx = ((k.t * (15 + m * 6) + m * 320) % (W + 400)) - 200;
        ctx.save();
        ctx.translate(mx, 424 + m * 20);
        ctx.scale(1, 0.22);
        glow(ctx, 0, 0, 230, '176,186,214', 0.42);
        ctx.restore();
      }
      fireflies(ctx, { ...k, tod: 'night' }, 10);
    },
  },
};
