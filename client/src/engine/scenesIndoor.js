// Indoor scenes. Same parts as scenesOutdoor.js: near, lights, mid, live.

import { paintGround, paintWall, paintWindow, paintSofa, paintRoyalSofa, paintRug, paintBed, rng } from './sceneArt.js';
import {
  W, H, lg, glow, rect, poly, line, oval, path, shadow, text, board, leaves, potted, frame, landscape, shelf, clockFace,
  clockHands, floorLamp, hangingLamp, lampLight, counter, panelDoor, fairyLights,
} from './sceneKit.js';
import { drawProChair, drawProTable, drawProBench } from './furniture.js';

const TAU = Math.PI * 2;

/* ------------------------------- Shared parts ------------------------------ */

const FLOOR = {
  wood: ['#c98a55', '#8f5730'],
  walnut: ['#a5673d', '#653a20'],
  tile: ['#eee6dc', '#c9bcae'],
  cool: ['#e3eaec', '#b3c2c8'],
  dark: ['#3a3f5c', '#1e2136'],
};
export function room(g, k, y, wall, panel, floor, kind, panelH = 96) {
  rect(g, lg(g, 0, 0, 0, y, ...wall), 0, 0, W, y);
  paintWall(g, y, 'day', panel, panelH);
  rect(g, lg(g, 0, y, 0, H, ...FLOOR[floor]), 0, y, W, H - y);
  paintGround(g, y, kind, 'day');
}
/** The view through a window has its own evening colours, so undo the room tint by lighting it afterwards. */
export const windowAt = (g, k, x, y, w, h, o = {}) => paintWindow(g, x, y, w, h, k.tod, { floorY: 0, ...o });

export function sunPatch(g, k, x, y, w) {
  if (k.night) return;
  g.fillStyle = lg(g, 0, y, 0, y + 100, 'rgba(255,246,206,0.36)', 'rgba(255,246,206,0.02)');
  [0, 1].forEach((i) => {
    const a = x + (i * w) / 2 + 4;
    g.beginPath();
    g.moveTo(a, y);
    g.lineTo(a + w / 2 - 10, y);
    g.lineTo(a + w / 2 - 78, y + 100);
    g.lineTo(a - 78, y + 100);
    g.fill();
  });
}
export function wallpaper(g, y, col, step = 48) {
  g.fillStyle = col;
  for (let j = 0, py = 38; py < y; py += step * 0.62, j++)
    for (let x = (j % 2) * (step / 2) + 12; x < W; x += step) {
      for (let i = 0; i < 4; i++) {
        g.beginPath();
        g.ellipse(x + Math.cos((i * TAU) / 4) * 4, py + Math.sin((i * TAU) / 4) * 4, 3.6, 2, (i * TAU) / 4, 0, TAU);
        g.fill();
      }
    }
}
export function lightSwitch(g, x, y) {
  rect(g, 'rgba(40,20,40,0.2)', x + 1, y + 2, 15, 21, 2);
  rect(g, '#fbf8f1', x, y, 15, 21, 2);
  rect(g, '#dcd6ca', x + 4, y + 5, 3, 10, 1);
  rect(g, '#dcd6ca', x + 9, y + 5, 3, 10, 1);
}
export function ac(g, x, y) {
  rect(g, 'rgba(40,20,50,0.18)', x + 2, y + 6, 116, 36, 6);
  rect(g, lg(g, 0, y, 0, y + 36, '#ffffff', '#dfe4e8'), x, y, 116, 36, 6);
  rect(g, '#b9c2c9', x + 6, y + 26, 104, 5, 2);
  rect(g, '#54c58a', x + 100, y + 10, 5, 3, 1);
}
export function ceilingFan(ctx, x, y, t, col = ['#6b4a34', '#9a7050']) {
  rect(ctx, '#7f8793', x - 2, 0, 4, y);
  for (let i = 0; i < 3; i++) {
    const a = t * 13 + (i * TAU) / 3;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const w = 5 + Math.abs(s) * 4;
    poly(ctx, s > 0 ? col[1] : col[0], [[x + c * 14 - s * 4, y + s * 3], [x + c * 88 - s * w, y + s * 12 - 2.4], [x + c * 92 + s * w, y + s * 12 + 2.4], [x + c * 14 + s * 4, y + s * 3 + 3]]);
  }
  oval(ctx, 'rgba(90,70,60,0.1)', x, y, 92, 13);
  oval(ctx, '#5a606e', x, y - 2, 17, 9);
  oval(ctx, '#8b93a2', x, y - 4, 12, 5);
  oval(ctx, '#f6efdf', x, y + 6, 8, 4);
}
export function monitor(g, x, y, w, h, draw) {
  rect(g, '#20242f', x, y - h - 14, w, h, 4);
  g.save();
  g.beginPath();
  g.roundRect(x + 4, y - h - 10, w - 8, h - 9, 2);
  g.clip();
  draw(x + 4, y - h - 10, w - 8, h - 9);
  poly(g, 'rgba(255,255,255,0.12)', [[x, y - 14], [x + w * 0.4, y - h - 14], [x + w * 0.65, y - h - 14], [x + w * 0.25, y - 14]]);
  g.restore();
  rect(g, '#333846', x + w / 2 - 5, y - 15, 10, 12);
  rect(g, '#333846', x + w / 2 - 18, y - 4, 36, 4, 2);
}
export function vase(g, x, y, s, col, petals) {
  leaves(g, [[x, y - 34 * s, 12 * s]], 'green', Math.round(x), 60);
  [[-10, -42], [0, -50], [10, -43], [-4, -36], [7, -34]].forEach(([dx, dy], i) => {
    const c = petals[i % petals.length];
    for (let p = 0; p < 5; p++) oval(g, c, x + dx * s + Math.cos(p * 1.257) * 3.4 * s, y + dy * s + Math.sin(p * 1.257) * 3.4 * s, 3 * s);
    oval(g, '#ffe08a', x + dx * s, y + dy * s, 2 * s);
  });
  path(g, lg(g, x - 9 * s, 0, x + 9 * s, 0, 'rgba(0,0,0,0.15)', 'rgba(255,255,255,0.35)', 'rgba(0,0,0,0.05)'), `M${x} ${y} Z`);
  path(g, col, `M${x - 6 * s} ${y - 26 * s} L${x + 6 * s} ${y - 26 * s} Q${x + 13 * s} ${y - 12 * s} ${x + 6 * s} ${y} L${x - 6 * s} ${y} Q${x - 13 * s} ${y - 12 * s} ${x - 6 * s} ${y - 26 * s} Z`);
  oval(g, 'rgba(255,255,255,0.4)', x + 4 * s, y - 14 * s, 1.8 * s, 6 * s);
}
export function drape(g, x, y, w, h, c, side = 0) {
  const d = side ? `M${x} ${y} L${x + w} ${y} Q${x + (side > 0 ? w * 0.95 : w)} ${y + h * 0.5} ${x + (side > 0 ? w * 0.45 : w)} ${y + h * 0.66} L${x + (side > 0 ? w * 0.62 : w)} ${y + h} L${x + (side > 0 ? 0 : w * 0.38)} ${y + h} L${x + (side > 0 ? 0 : w * 0.55)} ${y + h * 0.66} Q${x + (side > 0 ? 0 : w * 0.05)} ${y + h * 0.5} ${x} ${y} Z` : `M${x} ${y} L${x + w} ${y} L${x + w} ${y + h} L${x} ${y + h} Z`;
  path(g, c, d);
  g.save();
  g.clip(new Path2D(d));
  const n = Math.max(3, Math.round(w / 15));
  for (let i = 0; i < n; i++) {
    const a = x + (w * i) / n;
    rect(g, lg(g, a, 0, a + w / n, 0, 'rgba(255,255,255,0.2)', 'rgba(255,255,255,0)', 'rgba(40,6,40,0.26)'), a, y, w / n, h);
  }
  if (side) rect(g, '#f0c050', x, y + h * 0.645, w, 9);
  g.restore();
}

/* --------------------------------- Scenes --------------------------------- */

export const INDOOR = {
  'living-room': {
    near(g, k) {
      room(g, k, 398, ['#f3d9b1', '#ecc795'], 'white', 'wood', 'wood', 88);
      wallpaper(g, 304, 'rgba(190,120,60,0.13)');
      windowAt(g, k, 628, 84, 188, 176, { curtain: '#c9546a' });
      sunPatch(g, k, 640, 408, 180);
      if (k.extra) shelf(g, 34, 402, 124, 262, 4, 3);
      clockFace(g, 208, 122, 27);
      if (k.sign) board(g, k.sign, 415, 140, 214, 76, '#f7ead0', '#7c2d12', '#8a5a34', 19);
      else {
        frame(g, 322, 92, 186, 104, '#8a5a34', (x, y, w, h) => landscape(g, x, y, w, h));
      }
      if (k.extra) {
        frame(g, 536, 100, 46, 58, '#c99a4c', (x, y, w, h) => {
          rect(g, '#cfe3e6', x, y, w, h);
          oval(g, '#8a5a3c', x + w * 0.36, y + h * 0.42, 6, 7);
          oval(g, '#a8704a', x + w * 0.68, y + h * 0.46, 5.4, 6.4);
          path(g, '#c9546a', `M${x + 2} ${y + h} Q${x + w * 0.36} ${y + h * 0.5} ${x + w * 0.62} ${y + h} Z`);
          path(g, '#3f7f9c', `M${x + w * 0.42} ${y + h} Q${x + w * 0.7} ${y + h * 0.56} ${x + w} ${y + h} Z`);
        });
        lightSwitch(g, 590, 236);
        floorLamp(g, 584, 402);
      }
      paintSofa(g, 230, 299);
      paintRug(g, 470, 472, 300, 46, '#a8324a', '#f3d9a4');
      if (k.extra) potted(g, 880, 414, 1.9);
      if (k.furn) drawProChair(g, 675, 442, { facing: 'left', woodCol: '#8a5a34', cushionCol: '#2f7f9e' });
    },
    lights(g, k) {
      lampLight(g, 584, 220, k.night ? 230 : 130, k.night ? 0.62 : 0.32);
      if (k.night) lampLight(g, 480, 40, 420, 0.28);
    },
    live(ctx, k) {
      ceilingFan(ctx, 470, 46, k.t);
      clockHands(ctx, 208, 122, 27, k.t);
      if (k.furn) drawProTable(ctx, 565, 442, 96, { topCol: '#b77f4c', edgeCol: '#7d5030', items: 'tea', t: k.t });
    },
  },

  classroom: {
    near(g, k) {
      room(g, k, 392, ['#fbeec9', '#f3dca6'], 'green', 'wood', 'wood', 100);
      // Chalkboard
      rect(g, 'rgba(50,20,50,0.25)', 92, 76, 424, 208, 4);
      rect(g, lg(g, 0, 68, 0, 276, '#a56f42', '#7a4c2a'), 88, 68, 424, 208, 4);
      rect(g, lg(g, 98, 78, 502, 266, '#235a48', '#2f6f58', '#1c4a3c'), 98, 78, 404, 188, 2);
      const r = rng(5);
      for (let i = 0; i < 9; i++) oval(g, 'rgba(255,255,255,0.035)', 110 + r() * 380, 90 + r() * 160, 40 + r() * 60, 12 + r() * 20, r());
      rect(g, '#8a5a34', 84, 274, 432, 9, 2);
      rect(g, '#f4d35e', 140, 266, 30, 9, 2);
      [186, 204].forEach((x) => rect(g, '#ffffff', x, 271, 14, 4, 2));
      text(g, k.sign || 'অ  আ  ই  ঈ  উ  ঊ', 300, 122, 33, 'rgba(255,255,255,0.93)', 372);
      text(g, 'ক  খ  গ  ঘ  ঙ', 210, 172, 25, 'rgba(255,240,180,0.9)', 200);
      text(g, '৫ + ৩ = ৮', 402, 172, 25, 'rgba(190,230,255,0.9)', 160);
      g.strokeStyle = 'rgba(255,255,255,0.7)';
      g.lineWidth = 2.2;
      g.beginPath();
      g.arc(150, 226, 17, 0, TAU);
      g.rect(196, 209, 34, 34);
      g.moveTo(276, 209);
      g.lineTo(296, 243);
      g.lineTo(256, 243);
      g.closePath();
      g.stroke();
      text(g, 'আজ: বৃহস্পতিবার', 416, 230, 16, 'rgba(255,255,255,0.75)', 150, 500);
      windowAt(g, k, 700, 84, 190, 164, { cols: 3 });
      sunPatch(g, k, 712, 402, 180);
      if (k.extra) {
        // Alphabet and map posters
        frame(g, 540, 78, 118, 96, '#d8763c', (x, y, w, h) => {
          rect(g, '#fffaf0', x, y, w, h);
          ['ক', 'খ', 'গ', 'ঘ', 'চ', 'ছ'].forEach((s, i) => {
            rect(g, ['#f7c9c0', '#fbe3a8', '#c4e6c8', '#bfdcf2', '#e3cdf0', '#fbd3a8'][i], x + 4 + (i % 3) * 34, y + 5 + Math.floor(i / 3) * 39, 30, 34, 4);
            text(g, s, x + 19 + (i % 3) * 34, y + 23 + Math.floor(i / 3) * 39, 18, '#5a3040');
          });
        });
        frame(g, 552, 188, 94, 88, '#8a5a34', (x, y, w, h) => {
          rect(g, '#bfe0ec', x, y, w, h);
          oval(g, '#8cc474', x + w * 0.35, y + h * 0.4, 20, 14, 0.4);
          oval(g, '#e6cf7a', x + w * 0.7, y + h * 0.56, 16, 20, -0.3);
          oval(g, '#e6a07a', x + w * 0.3, y + h * 0.78, 12, 9);
          line(g, 'rgba(60,100,130,0.4)', 0.8, [[x, y + h * 0.33], [x + w, y + h * 0.33]], [[x, y + h * 0.66], [x + w, y + h * 0.66]], [[x + w / 3, y], [x + w / 3, y + h]], [[x + (w * 2) / 3, y], [x + (w * 2) / 3, y + h]]);
        });
        // Teacher's desk with globe
        counter(g, 130, 412, 128, 66, '#a8683c', '#d9a066', 64);
        oval(g, '#7a4c2a', 212, 338, 13, 3);
        rect(g, '#7a4c2a', 210, 326, 4, 12);
        oval(g, lg(g, 198, 298, 226, 326, '#8fd0ee', '#2f7fb0'), 212, 311, 16);
        oval(g, '#6fb45a', 208, 306, 7, 5, 0.5);
        oval(g, '#6fb45a', 218, 317, 5, 6);
        [['#c2453f', 0], ['#2f6fb5', 1], ['#e0a336', 2]].forEach(([c, i]) => rect(g, c, 146 + i, 334 - i * 6, 38 - i * 3, 5.6, 1));
      }
      if (k.furn) {
        drawProChair(g, 108, 412, { facing: 'right', woodCol: '#8a5a34', cushionCol: '#2f8f6c' });
        [515, 685].forEach((dx) => {
          drawProBench(g, dx + 52, 436, 98, { hasArmrests: false, woodMain: '#9a6236', woodLight: '#c98d52' });
          drawProTable(g, dx - 22, 436, 62, { topCol: '#c98d52', edgeCol: '#9a6236', items: 'books' });
        });
      }
    },
    lights(g, k) {
      if (k.night) lampLight(g, 480, 30, 480, 0.4);
    },
    live(ctx, k) {
      ceilingFan(ctx, 600, 40, k.t, ['#8d97a3', '#cfd6dc']);
    },
  },

  hospital: {
    near(g, k) {
      room(g, k, 398, ['#eef7f5', '#d4e9e8'], 'teal', 'cool', 'tile', 92);
      windowAt(g, k, 654, 86, 184, 166, { curtain: '#6fb6c0', city: true });
      sunPatch(g, k, 664, 408, 176);
      if (k.sign || k.extra) board(g, k.sign || 'সিটি হাসপাতাল • কেবিন ৪', 300, 74, 250, 42, '#1f7f86', '#ffffff', '#e8f4f4', 17);
      if (k.extra) {
        // Curtain track behind the bed
        line(g, '#9fb2ba', 4, [[400, 112], [642, 112]]);
        drape(g, 402, 114, 70, 268, '#a8d8d6');
        // Notice, sink cabinet, eye chart
        frame(g, 196, 122, 70, 96, '#ffffff', (x, y, w, h) => {
          rect(g, '#ffffff', x, y, w, h);
          ['E', 'F P', 'T O Z', 'L P E D'].forEach((s, i) => text(g, s, x + w / 2, y + 14 + i * 20, 20 - i * 4.4, '#27323d'));
        });
        frame(g, 290, 122, 78, 96, '#7fc0c4', (x, y, w, h) => {
          rect(g, '#f8fffe', x, y, w, h);
          path(g, '#e2574c', `M${x + w / 2} ${y + 52} C${x + 4} ${y + 30} ${x + 16} ${y + 6} ${x + w / 2} ${y + 20} C${x + w - 16} ${y + 6} ${x + w - 4} ${y + 30} ${x + w / 2} ${y + 52} Z`);
          line(g, '#ffffff', 2.4, [[x + 15, y + 30], [x + 25, y + 30], [x + 30, y + 20], [x + 36, y + 40], [x + 41, y + 30], [x + 52, y + 30]]);
          text(g, 'সুস্থ থাকুন', x + w / 2, y + 68, 12, '#1f7f86');
        });
        counter(g, 60, 404, 168, 82, '#d3e6e8', '#ffffff', 56);
        [[80, '#5fb3c4'], [100, '#e8a24a'], [118, '#7fbf7a']].forEach(([x, c]) => {
          rect(g, c, x, 298, 13, 20, 3);
          rect(g, '#ffffff', x + 2, 304, 9, 8, 1);
          rect(g, '#f7fafa', x + 2, 293, 9, 6, 1);
        });
        vase(g, 178, 317, 0.92, '#ffffff', ['#ef7f97', '#fbc4cf']);
      }
      paintBed(g, 425, 408, 240, { hospital: true, quilt: ['#8fd0dc', '#4a9fb4'] });
      if (k.extra) {
        // Drip stand and monitor trolley
        shadow(g, 398, 410, 22, 5);
        line(g, '#8d9aa6', 4, [[398, 408], [398, 212]], [[382, 410], [414, 410]], [[384, 214], [412, 214]]);
        path(g, lg(g, 376, 0, 394, 0, 'rgba(220,240,248,0.95)', 'rgba(170,212,228,0.95)'), 'M376 218 L394 218 L392 252 Q385 260 378 252 Z');
        rect(g, 'rgba(255,236,170,0.9)', 378, 234, 14, 18, 3);
        g.strokeStyle = 'rgba(140,180,200,0.9)';
        g.lineWidth = 1.8;
        g.beginPath();
        g.moveTo(385, 258);
        g.bezierCurveTo(380, 300, 440, 290, 452, 326);
        g.stroke();
        shadow(g, 712, 410, 40, 6);
        rect(g, '#8d9aa6', 709, 318, 6, 90);
        [[682, 408], [742, 408]].forEach(([x, y]) => line(g, '#8d9aa6', 5, [[712, 396], [x, y]]));
        rect(g, '#e9eff1', 668, 252, 90, 66, 6);
        rect(g, '#12222b', 674, 258, 78, 48, 3);
      }
      if (k.extra) potted(g, 890, 414, 1.5);
    },
    lights(g, k) {
      if (k.night) lampLight(g, 520, 110, 300, 0.42);
    },
    live(ctx, k) {
      if (!k.extra) return;
      // Heart trace
      ctx.strokeStyle = '#63f0a8';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      const head = (k.t * 42) % 74;
      for (let i = 0; i < 74; i += 1.5) {
        if (Math.abs(i - head) < 5) {
          ctx.moveTo(676 + i + 2, 276);
          continue;
        }
        const p = (i % 25) / 25;
        const y = p > 0.4 && p < 0.47 ? -13 : p >= 0.47 && p < 0.54 ? 8 : p > 0.7 && p < 0.82 ? -3 : 0;
        i ? ctx.lineTo(676 + i, 278 + y) : ctx.moveTo(676, 278);
      }
      ctx.stroke();
      text(ctx, `${72 + Math.round(Math.sin(k.t * 0.7) * 2)}`, 738, 297, 11, '#ffd45c');
      text(ctx, '৯৮%', 690, 297, 10, '#7fd4ff');
    },
  },

  office: {
    near(g, k) {
      room(g, k, 398, ['#e9eef2', '#cfdae2'], null, 'cool', 'tile');
      windowAt(g, k, 60, 66, 420, 218, { cols: 4, city: true, frame: '#5c6675' });
      sunPatch(g, k, 90, 408, 380);
      // Whiteboard
      rect(g, 'rgba(40,30,60,0.2)', 624, 76, 250, 150, 4);
      rect(g, '#aab4bf', 620, 70, 250, 150, 4);
      rect(g, '#fdfefe', 627, 77, 236, 136, 2);
      text(g, k.sign || 'প্রজেক্ট রোডম্যাপ', 745, 98, 18, '#24507a', 216);
      line(g, '#c7d2dc', 1.6, [[640, 116], [850, 116]]);
      [['#4a9fd8', 640, 34], ['#f0a63c', 672, 52], ['#57b27c', 706, 70], ['#e2674c', 742, 88]].forEach(([c, x, h]) => rect(g, c, x, 206 - h, 22, h, 2));
      line(g, '#7a5ab0', 2.6, [[646, 164], [683, 148], [717, 138], [752, 124]]);
      [['#ffe27a', 792, 126], ['#ffb3b8', 824, 128], ['#b9e6a8', 794, 162], ['#aedcf7', 826, 166]].forEach(([c, x, y]) => {
        rect(g, c, x, y, 25, 25);
        line(g, 'rgba(50,40,60,0.4)', 1.2, [[x + 4, y + 8], [x + 20, y + 8]], [[x + 4, y + 14], [x + 16, y + 14]]);
      });
      ac(g, 500, 58);
      if (k.extra) {
        clockFace(g, 556, 146, 21, '#5c6675');
        // Filing cabinets with plants
        [[762, '#7d8ea0'], [810, '#6f8093']].forEach(([x, c]) => {
          rect(g, lg(g, x, 0, x + 46, 0, c, '#a9b7c4'), x, 292, 46, 108, 2);
          [0, 1, 2].forEach((i) => {
            rect(g, 'rgba(30,40,60,0.2)', x + 4, 298 + i * 34, 38, 29, 2);
            rect(g, '#e6ebef', x + 15, 304 + i * 34, 16, 4, 1);
          });
        });
        potted(g, 786, 292, 0.8);
        [['#c2453f', 0], ['#2f6fb5', 9], ['#e0a336', 18]].forEach(([c, d]) => rect(g, c, 818 + d, 262, 8, 30, 1));
        potted(g, 904, 414, 1.8);
      }
      // Workstations
      [175, 535].forEach((dx, n) => {
        rect(g, '#8fa6b8', dx + 4, 304, 187, 50, 3);
        rect(g, 'rgba(255,255,255,0.25)', dx + 4, 304, 187, 3);
        rect(g, 'rgba(30,40,70,0.24)', dx - 2, 404, 200, 9, 4);
        [dx + 4, dx + 184].forEach((x) => rect(g, '#5c6675', x, 352, 8, 58));
        rect(g, lg(g, 0, 356, 0, 408, '#eef1f3', '#bcc6ce'), dx + 134, 354, 50, 54, 2);
        [0, 1].forEach((i) => rect(g, '#7d8894', dx + 150, 364 + i * 25, 18, 3, 1));
        rect(g, lg(g, 0, 344, 0, 356, '#e0b585', '#ad7c4c'), dx, 344, 195, 11, 3);
        monitor(g, dx + 58, 345, 78, 54, (x, y, w, h) => {
          rect(g, lg(g, x, y, x + w, y + h, '#1c4a78', '#3f9cc9'), x, y, w, h);
          if (n) [14, 22, 17, 30, 26].forEach((b, i) => rect(g, i === 3 ? '#ffd45c' : '#bfe6f7', x + 8 + i * 12, y + h - 5 - b, 8, b));
          else [0, 1, 2, 3, 4].forEach((i) => rect(g, ['#ffd45c', '#bfe6f7', '#9be3b4'][i % 3], x + 6 + (i % 3) * 5, y + 6 + i * 7, 30 + ((i * 13) % 22), 3, 1));
        });
        rect(g, '#d6dde3', dx + 66, 341, 56, 4, 2);
        rect(g, '#e2574c', dx + 152, 330, 12, 14, 2);
        rect(g, '#ffffff', dx + 18, 338, 30, 3);
        rect(g, '#f3e6c4', dx + 20, 335, 28, 3);
        if (k.furn) drawProChair(g, dx - 28, 436, { facing: 'right', modern: true, cushionCol: '#2f6fa8' });
      });
    },
    lights(g, k) {
      if (k.night) [220, 480, 740].forEach((x) => lampLight(g, x, 20, 260, 0.34));
    },
    live(ctx, k) {
      if (k.extra) clockHands(ctx, 556, 146, 21, k.t);
    },
  },

  restaurant: {
    near(g, k) {
      room(g, k, 398, ['#c9705a', '#a9503f'], 'wood', 'tile', 'tile', 96);
      wallpaper(g, 300, 'rgba(255,220,180,0.1)', 56);
      // Menu board
      rect(g, 'rgba(40,10,30,0.3)', 92, 78, 250, 150, 4);
      rect(g, '#8a5a34', 88, 72, 250, 150, 4);
      rect(g, lg(g, 0, 80, 0, 214, '#2b2f38', '#1e2129'), 96, 80, 234, 134, 2);
      text(g, k.sign || 'ক্যাফে বাংলা', 213, 102, 22, '#ffd98a', 214);
      line(g, '#ffd98a', 1.4, [[130, 118], [296, 118]]);
      [['কাচ্চি বিরিয়ানি', '২২০'], ['মোরগ পোলাও', '১৮০'], ['ফালুদা', '৯০'], ['মালাই চা', '৪০']].forEach(([a, b], i) => {
        g.textBaseline = 'middle';
        g.font = '500 15px "Hind Siliguri", Inter, sans-serif';
        g.fillStyle = '#f7f0e2';
        g.textAlign = 'left';
        g.fillText(a, 116, 134 + i * 20);
        g.textAlign = 'right';
        g.fillStyle = '#9be3b4';
        g.fillText(`৳${b}`, 310, 134 + i * 20);
        g.textBaseline = 'alphabetic';
      });
      windowAt(g, k, 402, 84, 226, 172, { cols: 3, city: true, curtain: '#e8b45c', frame: '#8a5a34' });
      sunPatch(g, k, 412, 408, 214);
      if (k.extra) {
        // Pastry counter
        [0, 1].forEach((i) => {
          rect(g, '#6d4128', 704, 150 + i * 52, 204, 7, 2);
          for (let j = 0; j < 9; j++) {
            const x = 714 + j * 21;
            if ((j + i) % 4 === 3) potted(g, x + 8, 150 + i * 52, 0.55);
            else {
              rect(g, ['#5f8f5a', '#c98a3c', '#7a3f5c', '#d9c7a0'][(j + i) % 4], x, 122 + i * 52, 13, 28, 3);
              rect(g, '#f4ead2', x + 1, 132 + i * 52, 11, 9);
            }
          }
        });
        counter(g, 700, 406, 216, 58, '#8d4a34', '#e9d5b4', 72);
        rect(g, 'rgba(220,240,246,0.4)', 712, 288, 192, 54, [10, 10, 0, 0]);
        rect(g, '#fff4dc', 716, 318, 184, 3);
        [[730, '#ef7f97'], [762, '#f7c94a'], [794, '#8a4a2a'], [826, '#f4ead2'], [858, '#9bc46a']].forEach(([x, c], i) => {
          path(g, c, `M${x} 317 L${x} 305 L${x + 22} 305 L${x + 22} 317 Z`);
          rect(g, '#fffaf0', x, 303, 22, 4, 2);
          oval(g, '#d23b44', x + 11, 301, 3);
          oval(g, ['#e8b060', '#c97a3c'][i % 2], x + 11, 334, 12, 6);
        });
        poly(g, 'rgba(255,255,255,0.28)', [[724, 342], [752, 288], [772, 288], [744, 342]]);
      }
      if (k.furn)
        [285, 590].forEach((tx) => {
          drawProChair(g, tx - 66, 442, { facing: 'right', woodCol: '#7d4a2c', cushionCol: '#d8a03c' });
          drawProChair(g, tx + 66, 442, { facing: 'left', woodCol: '#7d4a2c', cushionCol: '#d8a03c' });
          drawProTable(g, tx, 442, 114, { topCol: '#b77f4c', edgeCol: '#6d3f26', clothCol: '#f3e6cf', pedestal: true, items: k.extra ? 'cafe' : 'none' });
        });
      if (k.extra) potted(g, 40, 414, 1.7);
      [285, 590, 806].forEach((x) => hangingLamp(g, x, 44));
    },
    lights(g, k) {
      [285, 590, 806].forEach((x) => {
        lampLight(g, x, 72, k.night ? 210 : 130, k.night ? 0.62 : 0.34);
        oval(g, '#fff4c8', x, 69, 13, 5);
      });
    },
    live() {},
  },

  'wedding-stage': {
    near(g, k) {
      rect(g, lg(g, 0, 0, 0, 398, '#f7dcd8', '#eeb4b8'), 0, 0, W, 398);
      for (let x = 0; x < W; x += 48) rect(g, lg(g, x, 0, x + 48, 0, 'rgba(255,255,255,0.34)', 'rgba(255,255,255,0)', 'rgba(140,40,80,0.15)'), x, 0, 48, 398);
      // Draped swags
      for (let i = 0; i < 6; i++) {
        const x = i * 160;
        path(g, lg(g, 0, 0, 0, 92, '#c8324f', '#8f1f3f'), `M${x - 4} 0 L${x + 164} 0 L${x + 164} 26 Q${x + 80} 124 ${x - 4} 26 Z`);
        [18, 38, 58].forEach((d) => {
          g.strokeStyle = 'rgba(255,190,190,0.28)';
          g.lineWidth = 3;
          g.beginPath();
          g.moveTo(x, d * 0.4);
          g.quadraticCurveTo(x + 80, d * 1.7, x + 160, d * 0.4);
          g.stroke();
        });
        g.strokeStyle = '#f0c050';
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(x - 2, 27);
        g.quadraticCurveTo(x + 80, 123, x + 162, 27);
        g.stroke();
      }
      drape(g, 0, 0, 104, 398, '#a8273f', 1);
      drape(g, W - 104, 0, 104, 398, '#a8273f', -1);
      // Floral arch
      const arch = [];
      for (let i = 0; i <= 44; i++) {
        const a = Math.PI + (i / 44) * Math.PI;
        arch.push([480 + Math.cos(a) * 236, 292 + Math.sin(a) * 206]);
      }
      g.save();
      g.beginPath();
      g.moveTo(244, 398);
      arch.forEach(([x, y]) => g.lineTo(x, y));
      g.lineTo(716, 398);
      g.closePath();
      g.fillStyle = lg(g, 0, 90, 0, 398, '#fff6ea', '#fbdcc8');
      g.fill();
      g.clip();
      for (let x = 244; x < 716; x += 26) rect(g, lg(g, x, 0, x + 26, 0, 'rgba(255,255,255,0.4)', 'rgba(200,110,110,0.16)'), x, 80, 26, 320);
      g.strokeStyle = 'rgba(214,150,60,0.35)';
      g.lineWidth = 2;
      [54, 84, 114].forEach((q) => {
        g.beginPath();
        for (let i = 0; i < 12; i++) {
          const a = (i * TAU) / 12;
          g.moveTo(480 + Math.cos(a) * q * 0.4, 236 + Math.sin(a) * q * 0.4);
          g.quadraticCurveTo(480 + Math.cos(a - 0.22) * q, 236 + Math.sin(a - 0.22) * q, 480 + Math.cos(a) * q * 1.12, 236 + Math.sin(a) * q * 1.12);
          g.quadraticCurveTo(480 + Math.cos(a + 0.22) * q, 236 + Math.sin(a + 0.22) * q, 480 + Math.cos(a) * q * 0.4, 236 + Math.sin(a) * q * 0.4);
        }
        g.stroke();
      });
      g.restore();
      const r = rng(6);
      const line2 = [...Array.from({ length: 9 }, (_, i) => [244, 398 - i * 12]), ...arch, ...Array.from({ length: 9 }, (_, i) => [716, 302 + i * 12])];
      leaves(g, line2.filter((_, i) => i % 2 === 0).map(([x, y]) => [x, y, 15]), 'green', 8, 30);
      line2.forEach(([x, y], i) => {
        const c = ['#e2415f', '#fff4ea', '#f6a5b4', '#f7c04a'][i % 4];
        const q = 7 + r() * 3.6;
        const px = x + (r() - 0.5) * 12;
        const py = y + (r() - 0.5) * 12;
        for (let p = 0; p < 6; p++) oval(g, c, px + Math.cos(p * 1.047) * q * 0.62, py + Math.sin(p * 1.047) * q * 0.62, q * 0.5);
        oval(g, 'rgba(120,20,50,0.28)', px, py, q * 0.42);
        oval(g, c, px, py, q * 0.28);
      });
      board(g, k.sign || 'শুভ বিবাহ', 480, 146, 220, 50, '#a8273f', '#ffe7a8', '#e8b84a', 24);
      rect(g, lg(g, 0, 396, 0, H, '#b52a44', '#7a1a33'), 0, 396, W, 144);
      paintGround(g, 396, 'carpet', 'day');
      // Raised platform
      rect(g, lg(g, 0, 392, 0, 418, '#e8b84a', '#a5702a'), 214, 398, 532, 20, 3);
      rect(g, '#fff0c4', 210, 393, 540, 8, 3);
      for (let x = 228; x < 740; x += 26) oval(g, '#8f1f3f', x, 409, 4);
      paintRoyalSofa(g, 345, 299);
      // Flower stands
      [176, 784].forEach((x) => {
        shadow(g, x, 420, 26, 6);
        rect(g, lg(g, x - 5, 0, x + 5, 0, '#a5702a', '#ffe08a', '#b8822f'), x - 4, 318, 8, 98);
        poly(g, '#c9963c', [[x - 20, 420], [x - 7, 408], [x + 7, 408], [x + 20, 420]]);
        leaves(g, [[x, 292, 32], [x - 20, 304, 18], [x + 20, 304, 18]], 'green', x, 30);
        for (let i = 0; i < 19; i++) {
          const a = r() * TAU;
          const d = Math.sqrt(r()) * 32;
          const [px, py] = [x + Math.cos(a) * d, 292 + Math.sin(a) * d * 0.9];
          const c = ['#e2415f', '#fff4ea', '#f6a5b4', '#f7c04a'][i % 4];
          for (let p = 0; p < 5; p++) oval(g, c, px + Math.cos(p * 1.257) * 4.4, py + Math.sin(p * 1.257) * 4.4, 3.6);
          oval(g, '#ffe08a', px, py, 2);
        }
      });
    },
    lights(g) {
      lampLight(g, 480, 210, 330, 0.36);
      [176, 784].forEach((x) => lampLight(g, x, 280, 110, 0.35));
    },
    live(ctx, k) {
      fairyLights(ctx, 0, 320, 52, 24, k.t);
      fairyLights(ctx, 320, 640, 52, 18, k.t + 1);
      fairyLights(ctx, 640, 960, 52, 24, k.t + 2);
      for (let i = 0; i < 26; i++) {
        const a = Math.max(0, Math.sin(k.t * 1.6 + i * 1.9));
        glow(ctx, 260 + ((i * 97) % 440), 110 + ((i * 61) % 180), 8, '255,240,190', a * 0.5);
      }
    },
  },

  bedroom: {
    near(g, k) {
      room(g, k, 420, ['#cdbfe6', '#b3a2d6'], 'white', 'wood', 'wood', 96);
      wallpaper(g, 320, 'rgba(255,255,255,0.2)', 54);
      windowAt(g, k, 438, 84, 188, 176, { curtain: '#e59a72' });
      sunPatch(g, k, 446, 430, 180);
      if (k.sign) board(g, k.sign, 222, 140, 230, 60, '#fff6e4', '#5a3a7a', '#8a5a34', 18);
      else
        [[128, 98, '#8a5a34'], [226, 112, '#c99a4c']].forEach(([x, y, c], i) =>
          frame(g, x, y, i ? 74 : 84, i ? 74 : 98, c, (a, b, w, h) => {
            if (i) return landscape(g, a, b, w, h);
            rect(g, '#f6e3d2', a, b, w, h);
            line(g, '#4f8a55', 2.4, [[a + w / 2, b + h], [a + w / 2, b + 28]]);
            leaves(g, [[a + w / 2 - 10, b + 60, 8], [a + w / 2 + 11, b + 52, 8]], 'green', 3, 60);
            for (let p = 0; p < 7; p++) oval(g, '#e2674c', a + w / 2 + Math.cos(p * 0.898) * 10, b + 26 + Math.sin(p * 0.898) * 10, 7);
            oval(g, '#f7c94a', a + w / 2, b + 26, 7);
          })
        );
      paintRug(g, 520, 486, 270, 36, '#6d5aa8', '#e9dcff');
      paintBed(g, 78, 432, 290);
      if (k.extra) {
        // Bedside table and lamp
        counter(g, 384, 430, 54, 60, '#a9683c', '#d9a066', 54);
        rect(g, '#d9a066', 408, 338, 5, 26);
        path(g, lg(g, 392, 0, 430, 0, '#e8b45c', '#fff0c8'), 'M400 310 L421 310 L431 342 L390 342 Z');
        rect(g, '#2f6fb5', 420, 358, 14, 6, 1);
      }
      // Desk, shelf, mirror wardrobe
      [0, 1].forEach((i) => {
        rect(g, '#8a5a34', 660, 156 + i * 58, 112, 7, 2);
        if (i) potted(g, 752, 156 + i * 58, 0.66);
        [...Array(i ? 6 : 9)].forEach((_, j) => rect(g, ['#c2453f', '#2f6fb5', '#e0a336', '#57a06c', '#7a5ab0'][(j + i * 2) % 5], 667 + j * 11, 156 + i * 58 - 28 - (j % 3) * 4, 9, 28 + (j % 3) * 4, 1));
      });
      counter(g, 654, 430, 122, 78, '#a9683c', '#d9a066', 61);
      monitor(g, 676, 348, 66, 46, (x, y, w, h) => {
        rect(g, lg(g, x, y, x + w, y + h, '#5a3a8a', '#e27a8a'), x, y, w, h);
        oval(g, '#ffe08a', x + w * 0.7, y + h * 0.4, 6);
      });
      rect(g, 'rgba(24,14,34,0.3)', 800, 424, 146, 10, 4);
      rect(g, lg(g, 800, 0, 940, 0, '#8d5530', '#c08250'), 800, 156, 138, 274, 4);
      rect(g, '#d9a066', 794, 150, 150, 12, 3);
      [806, 872].forEach((x, i) => {
        rect(g, 'rgba(40,14,20,0.28)', x, 172, 60, 246, 3);
        rect(g, i ? lg(g, x, 172, x + 60, 418, '#dff0f6', '#9cc3d6') : '#b0744a', x + 3, 175, 54, 240, 2);
        if (i) poly(g, 'rgba(255,255,255,0.45)', [[x + 6, 330], [x + 40, 178], [x + 54, 178], [x + 20, 330]]);
        else rect(g, 'rgba(255,220,180,0.18)', x + 10, 184, 40, 222, 2);
      });
      [862, 877].forEach((x) => rect(g, '#f0d08a', x, 284, 3.4, 26, 1.7));
    },
    lights(g, k) {
      lampLight(g, 410, 326, k.night ? 170 : 90, k.night ? 0.72 : 0.36);
      if (k.night) lampLight(g, 540, 20, 330, 0.2);
    },
    live(ctx, k) {
      ceilingFan(ctx, 330, 44, k.t, ['#8d97a3', '#cfd6dc']);
    },
  },

  kitchen: {
    near(g, k) {
      room(g, k, 420, ['#fbe6bf', '#f4d49a'], null, 'tile', 'tile');
      // Backsplash
      rect(g, '#f3f7f2', 0, 214, W, 126);
      for (let y = 214, j = 0; y < 340; y += 18, j++)
        for (let x = -((j % 2) * 18); x < W; x += 36) {
          rect(g, ['#cfe6df', '#e2efe8', '#bfdcd6'][(j * 7 + Math.round(x / 36) * 3 + 21) % 3], x + 1, y + 1, 34, 16, 1.5);
          rect(g, 'rgba(255,255,255,0.4)', x + 2, y + 2, 32, 2.4);
        }
      windowAt(g, k, 398, 92, 178, 130, { frame: '#fffaf0' });
      if (k.sign) board(g, k.sign, 487, 54, 240, 40, '#fff6e0', '#8a3f24', '#c98a4e', 17);
      // Upper cupboards and hood
      const upper = (x, w) => {
        rect(g, 'rgba(24,14,34,0.22)', x + 4, 198, w, 12);
        rect(g, lg(g, 0, 60, 0, 200, '#d9774e', '#b85736'), x, 62, w, 138, 3);
        const n = Math.round(w / 76);
        for (let i = 0; i < n; i++) {
          const dw = w / n;
          rect(g, 'rgba(60,14,14,0.24)', x + i * dw + 5, 70, dw - 10, 121, 3);
          rect(g, 'rgba(255,220,190,0.2)', x + i * dw + 8, 73, dw - 14, 116, 2);
          rect(g, '#f0d8a4', i % 2 ? x + i * dw + 11 : x + (i + 1) * dw - 15, 160, 3.4, 20, 1.7);
        }
      };
      upper(40, 228);
      upper(706, 226);
      path(g, lg(g, 596, 0, 694, 0, '#8f9aa5', '#e6ebef', '#a3aeb8'), 'M624 60 L668 60 L668 150 L696 196 L596 196 L624 150 Z');
      rect(g, '#6b7682', 594, 194, 104, 8, 2);
      if (k.extra) {
        // Hanging ladles, spice shelf
        line(g, '#7d8692', 4, [[280, 226], [388, 226]]);
        [[292, '#c0c8cf'], [316, '#c98a4e'], [340, '#c0c8cf'], [364, '#c98a4e']].forEach(([x, c], i) => {
          line(g, c, 3.4, [[x, 230], [x, 272]]);
          if (i % 2) rect(g, c, x - 6, 268, 12, 22, 5);
          else path(g, c, `M${x - 10} 272 L${x + 10} 272 Q${x + 9} 288 ${x} 288 Q${x - 9} 288 ${x - 10} 272 Z`);
        });
        rect(g, '#a9683c', 726, 262, 190, 6, 2);
        ['#d8453f', '#e8a83c', '#7a9a4a', '#8d5a34', '#f0dca0', '#c86a3c', '#5f8f6a'].forEach((c, i) => {
          rect(g, 'rgba(232,244,248,0.95)', 732 + i * 26, 236, 19, 26, 3);
          rect(g, c, 734 + i * 26, 243, 15, 17, 2);
          rect(g, '#6d4430', 733 + i * 26, 231, 17, 6, 2);
        });
      }
      counter(g, 40, 424, 880, 82, '#c96a45', '#f7f2ea', 80);
      // Sink
      rect(g, '#aab5be', 420, 334, 132, 7, 3);
      rect(g, '#7f8b96', 430, 337, 112, 5, 2);
      g.strokeStyle = '#b9c3cb';
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(487, 334);
      g.lineTo(487, 296);
      g.quadraticCurveTo(488, 280, 504, 282);
      g.quadraticCurveTo(514, 284, 513, 298);
      g.stroke();
      // Stove and pots
      rect(g, '#2f3440', 584, 330, 122, 9, 3);
      [[614, 1], [674, 0.86]].forEach(([x, s], i) => {
        oval(g, '#4a90e2', x, 329, 15, 2.4);
        path(g, i ? lg(g, x - 22, 0, x + 22, 0, '#a8362f', '#ea6a55', '#b8453a') : lg(g, x - 26, 0, x + 26, 0, '#8d98a4', '#f2f5f7', '#a3aeb9'), `M${x - 26 * s} ${326 - 32 * s} L${x + 26 * s} ${326 - 32 * s} L${x + 23 * s} 326 L${x - 23 * s} 326 Z`);
        rect(g, i ? '#c8483c' : '#c3ccd4', x - 29 * s, 321 - 32 * s, 58 * s, 6, 3);
        rect(g, '#3a3f4a', x - 5, 314 - 32 * s, 10, 7, 3);
        [-1, 1].forEach((d) => rect(g, '#3a3f4a', x + d * 28 * s - 4, 334 - 32 * s, 8, 6, 2));
      });
      if (k.extra) {
        // Vegetables, board, plates, water filter
        rect(g, '#c98d52', 206, 331, 96, 6, 2);
        path(g, '#8fbf4a', 'M214 331 Q216 312 236 314 Q256 316 252 331 Z');
        [[262, '#e2483f'], [276, '#e2483f'], [290, '#f2a23a']].forEach(([x, c]) => {
          oval(g, c, x, 323, 8, 7.6);
          oval(g, 'rgba(255,255,255,0.45)', x + 2.6, 320, 2.4, 1.7);
          rect(g, '#4f8a3a', x - 1, 314, 2.4, 4);
        });
        rect(g, lg(g, 62, 0, 106, 0, '#7fb4d0', '#dff0f8', '#8fc0d8'), 62, 268, 44, 67, 5);
        rect(g, '#2f7fa8', 58, 262, 52, 10, 4);
        rect(g, '#2f7fa8', 80, 318, 9, 9, 2);
        for (let i = 0; i < 6; i++) rect(g, i % 2 ? '#ffffff' : '#dfe8ec', 130, 332 - i * 5, 54, 4.4, 2);
        vase(g, 372, 336, 0.9, '#3f8fa8', ['#f7c94a', '#fff4dc']);
        // Rice cooker
        rect(g, lg(g, 748, 0, 806, 0, '#c9ced4', '#ffffff', '#cfd4da'), 748, 294, 58, 42, 10);
        rect(g, '#d8453f', 752, 288, 50, 9, 5);
        rect(g, '#3a3f4a', 770, 316, 14, 8, 2);
        shadow(g, 860, 336, 20, 3);
        path(g, lg(g, 842, 0, 880, 0, '#8a4322', '#e08a58'), 'M854 296 L868 296 Q868 302 880 312 Q880 336 861 336 Q842 336 842 312 Q854 302 854 296 Z');
      }
    },
    lights(g, k) {
      if (k.night) {
        lampLight(g, 480, 20, 430, 0.42);
        lampLight(g, 646, 210, 120, 0.5);
      }
    },
    live(ctx, k) {
      for (let i = 0; i < 6; i++) {
        const u = (k.t * 0.24 + i / 6) % 1;
        oval(ctx, `rgba(255,255,255,${0.34 * (1 - u) * Math.min(1, u * 5)})`, 614 + (i % 2) * 60 + Math.sin(u * 6 + i) * 8, 284 - u * 78, 5 + u * 12);
      }
    },
  },

  courtroom: {
    near(g, k) {
      room(g, k, 424, ['#ead9bd', '#dcc39c'], 'wood', 'tile', 'marble', 150);
      // Pillars
      [96, 268, 692, 864].forEach((x) => {
        rect(g, lg(g, x - 20, 0, x + 20, 0, '#cbb894', '#fff8e8', '#d3c09c'), x - 18, 40, 36, 384);
        [-9, 0, 9].forEach((d) => rect(g, 'rgba(110,70,40,0.18)', x + d - 1.4, 62, 2.8, 334));
        rect(g, '#fff4da', x - 27, 30, 54, 14, 2);
        rect(g, '#d9b45c', x - 23, 44, 46, 6, 2);
        rect(g, '#e6d4b2', x - 26, 400, 52, 24, 2);
      });
      [182, 778].forEach((x) => windowAt(g, k, x - 38, 84, 76, 160, { cols: 2, frame: '#8a5a34' }));
      // Panelled wall behind the judge
      rect(g, lg(g, 0, 60, 0, 290, '#8d5836', '#6b3d22'), 316, 62, 328, 236, 4);
      [326, 434, 542].forEach((x) => {
        rect(g, 'rgba(40,14,8,0.3)', x, 76, 92, 210, 3);
        rect(g, 'rgba(255,214,170,0.13)', x + 4, 80, 84, 202, 2);
      });
      rect(g, '#c08a52', 306, 54, 348, 12, 3);
      board(g, k.sign || 'বিজ্ঞ আদালত', 480, 96, 230, 42, '#f7ecd0', '#5a2a1c', '#d9b45c', 21);
      // Scales of justice
      const gold = lg(g, 430, 0, 530, 0, '#a5702a', '#ffe08a', '#c08a32');
      line(g, gold, 5, [[480, 134], [480, 204]]);
      line(g, gold, 4, [[430, 150], [530, 150]]);
      oval(g, '#ffe08a', 480, 134, 5);
      rect(g, gold, 462, 203, 36, 6, 2);
      [430, 530].forEach((x) => {
        line(g, gold, 1.4, [[x, 150], [x - 17, 180]], [[x, 150], [x + 17, 180]]);
        path(g, gold, `M${x - 20} 180 L${x + 20} 180 Q${x} 200 ${x - 20} 180 Z`);
      });
      // Judge's chair and bench
      rect(g, '#5a2a1c', 446, 216, 68, 74, [18, 18, 0, 0]);
      rect(g, lg(g, 0, 222, 0, 290, '#c8323f', '#8f1f33'), 453, 223, 54, 66, [14, 14, 0, 0]);
      [[466, 240], [494, 240], [480, 256], [466, 272], [494, 272]].forEach(([x, y]) => oval(g, '#f0c05a', x, y, 2));
      rect(g, 'rgba(24,14,34,0.3)', 304, 416, 352, 12, 4);
      counter(g, 324, 420, 312, 140, '#8d5836', '#c08a52', 78);
      rect(g, '#d9a066', 312, 268, 336, 10, 3);
      rect(g, '#5a2f1a', 306, 412, 348, 12, 2);
      // Gavel, papers, microphone
      oval(g, '#5a2f1a', 398, 266, 17, 4);
      rect(g, lg(g, 0, 250, 0, 264, '#b5733f', '#7a4526'), 384, 250, 28, 13, 4);
      line(g, '#a5673a', 5, [[410, 256], [436, 249]]);
      rect(g, '#fffaf0', 548, 263, 40, 4);
      rect(g, '#f0e4cc', 552, 259, 38, 4);
      [['#8f1f33', 0], ['#24507a', 7]].forEach(([c, d]) => rect(g, c, 596, 261 - d, 34, 6, 1));
      line(g, '#2f3440', 2.6, [[480, 268], [476, 246]]);
      oval(g, '#2f3440', 475, 242, 4, 6);
      // Witness boxes
      if (k.extra)
        [122, 724].forEach((x) => {
          rect(g, 'rgba(24,14,34,0.28)', x - 4, 420, 124, 9, 4);
          rect(g, lg(g, 0, 330, 0, 424, '#8d5836', '#5e331c'), x, 398, 115, 26, 2);
          for (let i = 0; i < 8; i++) rect(g, lg(g, x + i * 14.6, 0, x + 9 + i * 14.6, 0, '#7a4a2a', '#c98d5a', '#8a5532'), x + 3 + i * 14.6, 338, 8, 62, 3);
          rect(g, '#c08a52', x - 5, 328, 125, 11, 3);
          rect(g, 'rgba(255,230,190,0.4)', x - 5, 328, 125, 2.4);
        });
      poly(g, 'rgba(168,39,63,0.9)', [[418, 428], [542, 428], [612, 540], [348, 540]]);
      line(g, '#f0c05a', 3, [[426, 428], [360, 540]], [[534, 428], [600, 540]]);
    },
    lights(g, k) {
      if (k.night) lampLight(g, 480, 50, 420, 0.42);
    },
    live(ctx, k) {
      ceilingFan(ctx, 200, 36, k.t);
      ceilingFan(ctx, 760, 36, k.t + 0.4);
    },
  },

  'tv-studio': {
    near(g, k) {
      rect(g, lg(g, 0, 0, 0, 424, '#1c2145', '#2b3a72', '#3a4f8f'), 0, 0, W, 424);
      // Acoustic side walls
      [[0, 1], [W - 150, -1]].forEach(([x]) => {
        for (let i = 0; i < 5; i++)
          for (let j = 0; j < 12; j++) rect(g, (i + j) % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.14)', x + i * 30, 64 + j * 30, 29, 29, 3);
      });
      // LED wall with city
      rect(g, '#0f1430', 162, 62, 636, 286, 10);
      g.save();
      g.beginPath();
      g.roundRect(170, 70, 620, 270, 6);
      g.clip();
      rect(g, lg(g, 0, 70, 0, 340, '#1d3f8f', '#3f7fd0', '#8fc4f0'), 170, 70, 620, 270);
      const r = rng(9);
      [['rgba(20,50,120,0.55)', 90, 170], ['#17306e', 50, 120]].forEach(([c, a, b], l) => {
        for (let x = 165; x < 795; ) {
          const w = 24 + r() * 34;
          const h = a + r() * (b - a);
          rect(g, c, x, 340 - h, w, h);
          if (l) for (let y = 346 - h; y < 334; y += 11) for (let q = x + 4; q < x + w - 5; q += 8) if (r() > 0.4) rect(g, 'rgba(255,222,140,0.85)', q, y, 4, 5);
          x += w + 2;
        }
      });
      g.strokeStyle = 'rgba(255,255,255,0.14)';
      g.lineWidth = 1.4;
      g.beginPath();
      for (let i = 0; i < 5; i++) g.ellipse(480, 196, 40 + i * 62, 24 + i * 34, 0, 0, TAU);
      g.stroke();
      for (let x = 170; x < 790; x += 77.5) rect(g, 'rgba(10,16,50,0.3)', x, 70, 1.4, 270);
      rect(g, 'rgba(10,16,50,0.3)', 170, 204, 620, 1.4);
      g.restore();
      rect(g, lg(g, 200, 0, 760, 0, '#c8233f', '#e8455a', '#c8233f'), 200, 276, 560, 42, 6);
      rect(g, '#ffffff', 212, 283, 74, 28, 4);
      text(g, 'লাইভ', 249, 298, 18, '#c8233f', 66);
      text(g, k.sign || 'আজকের বাংলা • টক শো', 518, 298, 22, '#ffffff', 440);
      rect(g, lg(g, 0, 424, 0, H, '#3b4778', '#1d2347'), 0, 424, W, 116);
      paintGround(g, 424, 'gloss', 'night');
      // Stage step with light strip
      oval(g, '#141935', 480, 440, 404, 40);
      oval(g, lg(g, 100, 0, 860, 0, '#4a5a9c', '#7f92d6', '#4a5a9c'), 480, 432, 396, 36);
      g.strokeStyle = '#7fe0ff';
      g.lineWidth = 3;
      g.beginPath();
      g.ellipse(480, 435, 398, 38, 0, 0.05, Math.PI - 0.05);
      g.stroke();
      // Desk
      if (k.furn) {
        shadow(g, 480, 424, 214, 10, 0.4);
        path(g, lg(g, 0, 356, 0, 424, '#e9eef8', '#9fb0d6'), 'M286 358 L674 358 L646 424 L314 424 Z');
        path(g, lg(g, 0, 366, 0, 416, '#c8233f', '#8f1a33'), 'M330 368 L630 368 L612 414 L348 414 Z');
        text(g, 'সংবাদ', 480, 392, 24, '#ffffff');
        rect(g, lg(g, 270, 0, 690, 0, '#ffffff', '#d5def2', '#ffffff'), 270, 348, 420, 12, 5);
        rect(g, '#7fe0ff', 276, 359, 408, 2.6);
        [[352, '#ffffff'], [600, '#ffffff']].forEach(([x, c]) => rect(g, c, x, 344, 34, 4, 1));
        [[330, '#e2574c'], [642, '#4aa3df']].forEach(([x, c]) => rect(g, c, x, 334, 12, 14, 2));
      }
      if (k.extra) {
        // Cameras on both sides
        [[76, 1], [884, -1]].forEach(([x, d]) => {
          g.save();
          g.translate(x, 446);
          g.scale(d, 1);
          shadow(g, 0, 2, 44, 7, 0.45);
          line(g, '#12141f', 6, [[0, -86], [-32, 0]], [[0, -86], [32, 0]], [[0, -90], [0, -10]]);
          rect(g, lg(g, 0, -146, 0, -92, '#4a5068', '#1d2030'), -38, -146, 66, 50, 6);
          rect(g, '#2b2f42', 26, -136, 26, 30, 3);
          poly(g, '#12141f', [[50, -142], [66, -148], [66, -94], [50, -100]]);
          oval(g, '#5f9fd0', 65, -121, 3, 18);
          rect(g, '#2b2f42', -30, -164, 34, 16, 4);
          rect(g, '#7fb4e0', -27, -161, 20, 10, 2);
          oval(g, '#ff4a4a', 14, -138, 3.4);
          line(g, '#12141f', 5, [[-36, -108], [-60, -90]]);
          g.restore();
        });
      }
      // Lighting rig
      rect(g, '#10132a', 0, 0, W, 16);
      [22, 44].forEach((y) => rect(g, '#5b627c', 0, y, W, 5));
      for (let x = 0; x < W; x += 30) line(g, '#454b63', 2.4, [[x, 26], [x + 15, 46], [x + 30, 26]]);
      [120, 300, 480, 660, 840].forEach((x) => {
        rect(g, '#1a1d2c', x - 4, 46, 8, 9);
        poly(g, lg(g, x - 18, 0, x + 18, 0, '#2a2e40', '#5b627c'), [[x - 13, 54], [x + 13, 54], [x + 19, 80], [x - 19, 80]]);
        oval(g, '#fff6d8', x, 80, 18, 5);
      });
    },
    lights() {},
    live(ctx, k) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      [120, 300, 480, 660, 840].forEach((x, i) => {
        const s = Math.sin(k.t * 0.5 + i) * 18;
        const to = 480 + (x - 480) * 0.62 + s;
        poly(ctx, lg(ctx, 0, 80, 0, 440, `rgba(${['120,190,255', '255,240,205', '255,250,230', '255,240,205', '120,190,255'][i]},0.26)`, 'rgba(160,190,255,0)'), [[x - 15, 80], [x + 15, 80], [to + 92, 440], [to - 92, 440]]);
      });
      ctx.restore();
      if (Math.floor(k.t * 1.4) % 2) oval(ctx, '#ff3b4e', 219, 298, 3);
      // Moving points of light on the screen
      for (let i = 0; i < 9; i++) glow(ctx, 180 + ((i * 83 + k.t * 26) % 600), 100 + ((i * 53) % 130), 16, '200,232,255', 0.4);
    },
  },

  airport: {
    sun: [720, 120],
    far(g) {
      // Terminal and tower across the field
      rect(g, '#b7c6d2', 40, 262, 300, 50, 4);
      rect(g, '#8fa5b8', 50, 272, 280, 16);
      rect(g, '#a9bac8', 392, 190, 18, 122);
      path(g, '#8298ac', 'M376 172 L426 172 L418 196 L384 196 Z');
      rect(g, '#c4d1db', 372, 164, 58, 9, 3);
      line(g, '#8298ac', 2, [[401, 164], [401, 140]]);
      leaves(g, Array.from({ length: 30 }, (_, i) => [440 + i * 19, 304, 12]), 'far', 4, 16);
      rect(g, lg(g, 0, 308, 0, 410, '#a7cb82', '#7fae66'), 0, 308, W, 30);
      rect(g, lg(g, 0, 330, 0, 410, '#b0b5be', '#878d99'), 0, 330, W, 80);
      for (let x = 0; x < W; x += 90) rect(g, '#f4f0e4', x, 346, 46, 4);
      rect(g, '#f4c33f', 0, 378, W, 3);
      // Parked airliner
      shadow(g, 560, 388, 250, 9, 0.3);
      path(g, '#c9d2dc', 'M500 336 L392 306 L372 306 L452 340 Z');
      path(g, lg(g, 0, 272, 0, 356, '#ffffff', '#f1f4f7', '#b3bfcb'), 'M300 316 Q330 290 420 286 L770 286 Q828 290 846 322 Q838 348 780 352 L430 352 Q350 348 300 316 Z');
      path(g, '#1f8a5a', 'M300 316 L262 228 L304 228 Q340 260 372 289 Q330 298 300 316 Z');
      oval(g, '#e23b3b', 300, 252, 11);
      path(g, '#1f8a5a', 'M306 318 Q420 336 846 324 Q838 348 780 352 L430 352 Q350 346 306 318 Z');
      path(g, '#e23b3b', 'M312 322 Q440 339 845 327 L842 333 Q440 346 326 328 Z');
      for (let i = 0; i < 21; i++) rect(g, '#33506b', 396 + i * 18, 303, 9, 11, 4);
      path(g, '#33506b', 'M806 300 L824 304 L832 314 L806 313 Z');
      [440, 744].forEach((x) => rect(g, '#6f7f90', x, 298, 14, 30, 2));
      text(g, 'বিমান বাংলাদেশ', 604, 296, 12, '#1f6f4c');
      path(g, lg(g, 0, 330, 0, 372, '#e6ebf0', '#a3b0bd'), 'M640 334 L520 366 L494 366 L566 332 Z');
      rect(g, lg(g, 0, 346, 0, 374, '#e6ebf0', '#8d9aa8'), 560, 346, 66, 27, 13);
      oval(g, '#3a4656', 624, 359.5, 5, 13);
      [[520, 380], [540, 380], [770, 380]].forEach(([x, y]) => {
        rect(g, '#7f8b98', x - 2, 350, 4, 26);
        oval(g, '#23262f', x, y, 8);
        oval(g, '#aab3bd', x, y, 3);
      });
    },
    mid(ctx, k) {
      // Take-off in the distance
      const u = (k.t * 0.045) % 1.25;
      ctx.save();
      ctx.translate(-80 + u * 1040, 236 - u * u * 150);
      ctx.rotate(-0.1 - u * 0.16);
      ctx.scale(0.62, 0.62);
      const c = k.shade;
      path(ctx, c('#ffffff'), 'M-62 0 Q-50 -10 -10 -11 L44 -11 Q62 -9 68 0 Q62 9 44 9 L-20 9 Q-50 8 -62 0 Z');
      path(ctx, c('#1f8a5a'), 'M-62 0 L-76 -32 L-60 -32 L-36 -9 Z');
      path(ctx, c('#b9c5d0'), 'M12 3 L-24 28 L-34 28 L-14 3 Z');
      ctx.restore();
    },
    near(g, k) {
      // Glass wall frame
      rect(g, lg(g, 0, 0, 0, 66, '#eef2f5', '#c3cfd8'), 0, 0, W, 66);
      for (let x = 0; x < W; x += 80) rect(g, 'rgba(80,100,130,0.16)', x, 0, 3, 66);
      [160, 480, 800].forEach((x) => rect(g, '#fffbe8', x - 50, 26, 100, 10, 5));
      rect(g, '#7f8fa0', 0, 62, W, 8);
      rect(g, 'rgba(200,226,240,0.12)', 0, 70, W, 336);
      [[90, 60], [410, 80], [730, 70]].forEach(([x, w]) => poly(g, 'rgba(255,255,255,0.13)', [[x, 404], [x + 150, 70], [x + 150 + w, 70], [x + w, 404]]));
      for (let x = -10; x < W; x += 194) rect(g, lg(g, x, 0, x + 12, 0, '#6b7a8c', '#dfe6ec', '#8d9bab'), x, 66, 12, 340);
      rect(g, '#8d9bab', 0, 212, W, 5);
      rect(g, lg(g, 0, 392, 0, 408, '#dfe6ec', '#8d9bab'), 0, 394, W, 14);
      rect(g, lg(g, 0, 406, 0, H, '#dde5ea', '#a9b8c4'), 0, 406, W, 134);
      paintGround(g, 406, 'gloss', 'day');
      paintGround(g, 406, 'marble', 'day');
      // Departures board
      [340, 620].forEach((x) => rect(g, '#6b7a8c', x - 3, 62, 6, 22));
      rect(g, 'rgba(30,20,60,0.24)', 288, 88, 392, 106, 6);
      rect(g, '#1b2233', 284, 82, 392, 106, 6);
      rect(g, '#f4c33f', 290, 88, 380, 28, 3);
      text(g, k.sign || 'হযরত শাহজালাল আন্তর্জাতিক বিমানবন্দর', 480, 103, 16, '#231c26', 364);
      [['BG 201', 'লন্ডন', '১০:২০', 'বোর্ডিং', '#7ff0a8'], ['BG 335', 'দুবাই', '১১:০৫', 'সময়মতো', '#ffe08a'], ['BS 141', 'কক্সবাজার', '১১:৪০', 'সময়মতো', '#ffe08a']].forEach((row, i) => {
        if (i % 2 === 0) rect(g, 'rgba(255,255,255,0.05)', 290, 119 + i * 21.5, 380, 21);
        [330, 424, 516, 610].forEach((x, j) => text(g, row[j], x, 130.5 + i * 21.5, 14, j === 3 ? row[4] : '#eaf2ff', 94, 500));
      });
      if (k.extra) {
        // Seats
        [130, 740].forEach((sx) => {
          shadow(g, sx + 48, 414, 78, 7);
          rect(g, '#5c6878', sx - 20, 390, 138, 6, 2);
          [sx - 4, sx + 96].forEach((x) => rect(g, '#5c6878', x, 392, 6, 22));
          for (let i = 0; i < 3; i++) {
            const x = sx - 18 + i * 46;
            rect(g, lg(g, 0, 330, 0, 386, '#4a8fc8', '#24588c'), x, 332, 41, 50, 8);
            rect(g, 'rgba(255,255,255,0.22)', x + 5, 336, 31, 5, 2.5);
            rect(g, lg(g, 0, 378, 0, 392, '#6bb0e0', '#2f6fa8'), x - 1, 379, 43, 13, 5);
          }
          [0, 1, 2, 3].forEach((i) => rect(g, '#7f8fa0', sx - 22 + i * 46, 364, 5, 24, 2));
        });
        // Luggage trolley
        shadow(g, 640, 418, 44, 6);
        line(g, '#7f8b98', 5, [[602, 412], [672, 412], [684, 334]]);
        [612, 664].forEach((x) => oval(g, '#23262f', x, 415, 5));
        [['#c8453f', 608, 374, 60, 36], ['#2f7f9e', 614, 344, 48, 29], ['#e0a336', 624, 322, 34, 21]].forEach(([c, x, y, w, h]) => {
          rect(g, c, x, y, w, h, 5);
          rect(g, 'rgba(30,10,40,0.2)', x, y + h - 6, w, 6, 3);
          [0.24, 0.7].forEach((u) => rect(g, 'rgba(255,240,210,0.5)', x + w * u, y, 4, h));
          rect(g, '#2f3440', x + w / 2 - 7, y - 3, 14, 4, 2);
        });
        potted(g, 912, 418, 1.6);
        potted(g, 48, 418, 1.6);
      }
    },
    lights(g, k) {
      [160, 480, 800].forEach((x) => lampLight(g, x, 32, k.night ? 230 : 110, k.night ? 0.5 : 0.25));
    },
    live() {},
  },
};
