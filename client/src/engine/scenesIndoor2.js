// More indoor scenes for stories. Same parts as scenesOutdoor.js.

import { paintBackdrop, paintGround, paintRug, rng } from './sceneArt.js';
import {
  W, H, lg, glow, rect, poly, line, oval, path, shadow, text, board, leaves, potted, frame, landscape, shelf, clockFace,
  clockHands, hangingLamp, lampLight, counter, panelDoor, shutterWindow, treeline, mudHouse, trunk,
} from './sceneKit.js';
import { drawProChair, drawProTable, drawProBench } from './furniture.js';
import { ceilingFan, room, windowAt, sunPatch, wallpaper, lightSwitch, ac, monitor } from './scenesIndoor.js';

const TAU = Math.PI * 2;

/** Upright steel bars with two cross rails. */
function bars(g, x, y, w, h, step = 17, col = ['#3d4652', '#9aa6b2', '#4a535f']) {
  for (let i = 0; i <= w / step; i++) rect(g, lg(g, x + i * step, 0, x + i * step + 6, 0, ...col), x + i * step, y, 6, h, 2);
  [0.12, 0.88].forEach((u) => rect(g, lg(g, 0, y + h * u, 0, y + h * u + 8, col[1], col[0]), x - 2, y + h * u, w + 8, 8, 1));
}

function files(g, x, y, w, seed, cols = ['#c8703c', '#8a5a34', '#4a7f9c', '#b8a04c', '#7a4a78']) {
  const r = rng(seed);
  for (let px = x; px < x + w - 8; ) {
    const fw = 7 + r() * 6;
    const fh = 26 + r() * 9;
    rect(g, cols[Math.floor(r() * cols.length)], px, y - fh, fw, fh, 1);
    rect(g, 'rgba(255,255,255,0.7)', px + 1.6, y - fh * 0.7, fw - 3.2, 7);
    px += fw + 0.8;
  }
}

function cobweb(g, x, y, s, dx, dy) {
  g.strokeStyle = 'rgba(220,224,240,0.34)';
  g.lineWidth = 1;
  const at = (i, r) => [x + dx * Math.cos((i / 4) * (Math.PI / 2)) * r, y + dy * Math.sin((i / 4) * (Math.PI / 2)) * r];
  g.beginPath();
  for (let i = 0; i <= 4; i++) {
    g.moveTo(x, y);
    g.lineTo(...at(i, s));
  }
  for (let j = 1; j < 5; j++)
    for (let i = 0; i < 4; i++) {
      const a = at(i, (s * j) / 4.4);
      const b = at(i + 1, (s * j) / 4.4);
      const m = at(i + 0.5, (s * j) / 5.2);
      g.moveTo(...a);
      g.quadraticCurveTo(...m, ...b);
    }
  g.stroke();
}

export const INDOOR2 = {
  thana: {
    near(g, k) {
      room(g, k, 398, ['#eef0e2', '#d6dcc6'], null, 'cool', 'tile');
      rect(g, lg(g, 0, 296, 0, 398, '#4f7fa8', '#345a80'), 0, 296, W, 92);
      rect(g, '#f4f6ee', 0, 292, W, 5);
      windowAt(g, k, 60, 92, 150, 150, { frame: '#e9e4d4' });
      line(g, '#5c6675', 3.4, ...[0, 1, 2, 3, 4, 5].map((i) => [[80 + i * 22, 92], [80 + i * 22, 242]]));
      sunPatch(g, k, 74, 408, 140);
      board(g, k.sign || 'বাংলাদেশ পুলিশ • থানা', 416, 72, 280, 44, '#1d3f72', '#ffffff', '#d9b13c', 20);
      // Notice board
      rect(g, '#8a5a34', 262, 118, 156, 116, 3);
      rect(g, '#c99a5c', 269, 125, 142, 102);
      [[278, 134, 38, 46], [324, 131, 38, 46], [369, 136, 36, 42]].forEach(([x, y, w, h], i) => {
        rect(g, '#fbf6e6', x, y, w, h);
        oval(g, '#6a4a3a', x + w / 2, y + 14, 6, 7);
        path(g, ['#4a5a7a', '#7a3a3a', '#3f6a4a'][i], `M${x + 7} ${y + 31} Q${x + w / 2} ${y + 17} ${x + w - 7} ${y + 31} Z`);
        text(g, 'সন্ধান চাই', x + w / 2, y + h - 5, 7, '#a8283c', w - 4);
        oval(g, '#d8403c', x + w / 2, y + 3, 2.4);
      });
      [[280, 190, 56], [344, 186, 58]].forEach(([x, y, w]) => {
        rect(g, '#ffffff', x, y, w, 32);
        [8, 15, 22].forEach((d) => line(g, 'rgba(50,50,70,0.4)', 1.4, [[x + 6, y + d], [x + w - 8, y + d]]));
      });
      clockFace(g, 466, 142, 21, '#345a80');
      if (k.extra) {
        // Wireless set shelf and file rack
        rect(g, '#7d8a94', 510, 146, 134, 8, 1);
        rect(g, '#2f3a44', 522, 108, 72, 38, 4);
        oval(g, '#55636f', 542, 127, 12);
        for (let i = 0; i < 4; i++) rect(g, ['#5fd08a', '#ffd45c', '#ff6f5c', '#7fd4ff'][i], 562 + i * 7, 116, 4, 4, 1);
        line(g, '#2f3a44', 2.4, [[584, 108], [592, 76]]);
        rect(g, '#55636f', 606, 116, 16, 30, 3);
        rect(g, lg(g, 0, 176, 0, 398, '#8b98a3', '#5c6873'), 510, 178, 134, 220, 2);
        [184, 256, 328].forEach((y, i) => {
          rect(g, '#333d47', 517, y, 120, 62);
          files(g, 521, y + 62, 114, i * 5 + 2);
        });
      }
      // Lock-up
      rect(g, '#39424d', 690, 96, 228, 302, 2);
      rect(g, lg(g, 0, 106, 0, 392, '#2a2f3a', '#454b56'), 700, 106, 208, 288);
      rect(g, '#59606b', 720, 344, 150, 12, 2);
      rect(g, '#343a45', 728, 356, 134, 30);
      rect(g, 'rgba(190,214,240,0.5)', 782, 128, 48, 28);
      bars(g, 790, 128, 34, 28, 11);
      bars(g, 702, 106, 200, 290, 19);
      rect(g, '#6c7783', 798, 236, 22, 34, 3);
      oval(g, '#1c222b', 809, 250, 3.4);
      if (k.sign !== 'হাজত') board(g, 'হাজত', 804, 78, 92, 28, '#a8283c', '#ffffff', '#f3dca0', 15);
      if (k.furn) drawProChair(g, 230, 414, { facing: 'right', woodCol: '#4a3022', cushionCol: '#1d3f72' });
      if (k.extra) potted(g, 40, 412, 1.2);
    },
    lights(g, k) {
      if (k.night) lampLight(g, 400, 30, 430, 0.42);
    },
    live(ctx, k) {
      ceilingFan(ctx, 430, 34, k.t, ['#8d97a3', '#cfd6dc']);
      clockHands(ctx, 466, 142, 21, k.t);
      if (!k.furn) return;
      // Officer's desk
      shadow(ctx, 350, 438, 100, 9);
      rect(ctx, lg(ctx, 0, 376, 0, 436, '#9a5f34', '#5e3820'), 262, 378, 176, 58, 2);
      [270, 384].forEach((x) => rect(ctx, 'rgba(255,220,180,0.14)', x, 386, 46, 42, 2));
      rect(ctx, '#1f6a4c', 256, 368, 188, 6, 2);
      rect(ctx, '#7a4a2a', 254, 373, 192, 7, 2);
      rect(ctx, '#b8283c', 280, 356, 34, 12, 1);
      rect(ctx, '#f3ead2', 284, 350, 34, 6, 1);
      rect(ctx, '#20242f', 398, 358, 30, 10, 3);
      path(ctx, '#20242f', 'M394 356 Q413 344 432 356 L426 359 Q413 353 400 359 Z');
      rect(ctx, '#1d3f72', 332, 354, 52, 14, 2);
      text(ctx, 'ওসি', 358, 362, 10, '#ffffff', 46);
    },
  },

  'jail-cell': {
    near(g, k) {
      const r = rng(17);
      rect(g, lg(g, 0, 0, 0, 398, '#6d6f78', '#54565f'), 0, 0, W, 398);
      for (let j = 0, y = 0; y < 398; y += 34, j++)
        for (let x = -((j % 2) * 40); x < W; x += 80) {
          const v = r();
          rect(g, v > 0.5 ? `rgba(255,250,235,${(v - 0.5) * 0.2})` : `rgba(14,14,30,${(0.5 - v) * 0.3})`, x + 1.5, y + 1.5, 77, 31, 3);
          rect(g, 'rgba(20,20,32,0.32)', x, y + 32, 80, 2);
          rect(g, 'rgba(20,20,32,0.28)', x - 1, y, 2, 33);
        }
      for (let i = 0; i < 8; i++) oval(g, 'rgba(60,84,62,0.16)', r() * W, 330 + r() * 60, 50 + r() * 50, 16 + r() * 20);
      rect(g, lg(g, 0, 0, 0, 110, 'rgba(10,10,24,0.5)', 'rgba(10,10,24,0)'), 0, 0, W, 110);
      // High barred window with a beam of light
      const sky = { day: ['#8fcdf2', '#e3f4fb'], sunset: ['#f0785f', '#ffd9a0'], night: ['#16224a', '#48609a'] }[k.tod];
      rect(g, '#3c3e47', 392, 60, 132, 92, 3);
      rect(g, lg(g, 0, 68, 0, 144, ...sky), 400, 68, 116, 76);
      if (k.night) oval(g, '#fbf4d4', 482, 90, 11);
      bars(g, 406, 66, 98, 80, 19);
      rect(g, '#8a8c95', 386, 150, 144, 9, 2);
      path(g, lg(g, 0, 140, 0, 470, k.night ? 'rgba(170,196,255,0.3)' : 'rgba(255,240,196,0.36)', 'rgba(255,240,196,0)'), 'M400 70 L516 70 L672 500 L330 500 Z');
      // Tally marks
      g.lineCap = 'round';
      for (let n = 0; n < 6; n++) {
        const x = 586 + (n % 3) * 42;
        const y = 206 + Math.floor(n / 3) * 40;
        line(g, 'rgba(240,238,226,0.75)', 2, ...[0, 1, 2, 3].map((i) => [[x + i * 7, y], [x + i * 7 - 1, y + 24]]), [[x - 5, y + 20], [x + 27, y + 4]]);
      }
      if (k.sign) text(g, k.sign, 460, 214, 24, 'rgba(240,238,226,0.82)', 230);
      rect(g, lg(g, 0, 398, 0, H, '#7e7f86', '#4c4d57'), 0, 398, W, H - 398);
      paintGround(g, 398, 'concrete', 'day');
      rect(g, 'rgba(10,10,24,0.35)', 0, 394, W, 7);
      // Cement bed with a blanket
      shadow(g, 170, 428, 160, 9, 0.4);
      rect(g, lg(g, 0, 352, 0, 424, '#8f9098', '#5c5d67'), 24, 366, 292, 60, 2);
      rect(g, '#b1b2b8', 20, 358, 300, 11, 2);
      path(g, lg(g, 0, 336, 0, 410, '#6f7f5c', '#46543c'), 'M104 350 Q200 340 310 350 L316 402 Q300 408 286 400 Q250 410 214 401 Q160 408 112 398 Z');
      line(g, 'rgba(230,226,190,0.5)', 3, [[128, 352], [134, 398]], [[288, 350], [294, 398]]);
      rect(g, lg(g, 0, 330, 0, 358, '#f0ebdc', '#bdb6a4'), 34, 332, 74, 27, 11);
      if (k.extra) {
        // Water pot, plate
        shadow(g, 388, 420, 22, 5);
        path(g, lg(g, 368, 0, 408, 0, '#8a4322', '#dd8a5a', '#93492a'), 'M382 370 L394 370 Q414 392 398 420 L378 420 Q362 392 382 370 Z');
        rect(g, '#e8a57a', 378, 365, 20, 6, 2);
        oval(g, '#5b636d', 446, 424, 23, 5);
        oval(g, '#c8d0d6', 446, 422, 22, 5);
        oval(g, '#99a3ab', 446, 422, 15, 3);
        // Light bulb
        line(g, '#22242c', 2, [[250, 0], [250, 74]]);
        rect(g, '#22242c', 246, 72, 8, 9, 2);
        oval(g, '#fff0b8', 250, 88, 8, 9);
      }
      // Steel door
      rect(g, '#2b3038', 734, 74, 200, 330, 3);
      rect(g, lg(g, 0, 84, 0, 398, '#171a21', '#333944'), 746, 86, 176, 312);
      poly(g, 'rgba(255,220,150,0.13)', [[790, 86], [850, 86], [908, 398], [746, 398]]);
      bars(g, 748, 86, 166, 314, 18);
      rect(g, lg(g, 0, 232, 0, 270, '#a4afb9', '#59636e'), 752, 232, 46, 38, 3);
      oval(g, '#14171d', 768, 248, 4);
      rect(g, '#14171d', 766.6, 249, 3, 10);
      rect(g, '#d9b13c', 778, 262, 15, 14, 2);
    },
    lights(g, k) {
      if (k.extra) lampLight(g, 250, 90, 210, 0.42);
    },
    live(ctx, k) {
      for (let i = 0; i < 16; i++) {
        const u = (k.t * 0.05 + i * 0.137) % 1;
        oval(ctx, `rgba(255,246,214,${0.34 * Math.sin(u * Math.PI)})`, 400 + ((i * 53) % 170) + u * 70, 100 + u * 320, 1.4);
      }
    },
  },

  bank: {
    near(g, k) {
      room(g, k, 398, ['#eef3f7', '#d3dfe9'], null, 'tile', 'marble');
      rect(g, lg(g, 0, 0, 0, 58, '#0f5a8f', '#0b4570'), 0, 0, W, 54);
      rect(g, '#e8b93c', 0, 54, W, 5);
      text(g, k.sign || 'সোনার বাংলা ব্যাংক', 420, 29, 27, '#ffffff', 420);
      oval(g, '#e8b93c', k.sign ? 180 : 262, 28, 15);
      text(g, '৳', k.sign ? 180 : 262, 29, 21, '#0b4570');
      // Vault door
      rect(g, 'rgba(20,30,50,0.2)', 726, 116, 208, 284, 5);
      rect(g, lg(g, 720, 0, 926, 0, '#8d99a5', '#c6cfd6', '#8f9ba7'), 720, 110, 206, 288, 5);
      oval(g, '#5f6b77', 823, 252, 92);
      oval(g, lg(g, 740, 170, 900, 330, '#eef2f5', '#a3afba', '#74818e'), 823, 252, 84);
      oval(g, '#808d99', 823, 252, 60);
      oval(g, lg(g, 770, 200, 870, 300, '#dfe5ea', '#93a0ac'), 823, 252, 55);
      for (let i = 0; i < 12; i++) oval(g, '#5f6b77', 823 + Math.cos((i * TAU) / 12) * 72, 252 + Math.sin((i * TAU) / 12) * 72, 4.4);
      g.lineCap = 'round';
      for (let i = 0; i < 5; i++) {
        const a = (i * TAU) / 5 - 0.3;
        line(g, '#4d5965', 7, [[823, 252], [823 + Math.cos(a) * 38, 252 + Math.sin(a) * 38]]);
        oval(g, '#e8b93c', 823 + Math.cos(a) * 38, 252 + Math.sin(a) * 38, 6);
      }
      oval(g, '#e8b93c', 823, 252, 12);
      board(g, 'ভল্ট', 823, 134, 84, 26, '#0b4570', '#ffffff', '#e8b93c', 14);
      // Teller windows
      rect(g, '#b9cad8', 40, 96, 640, 210);
      rect(g, lg(g, 0, 96, 0, 306, '#dff0f8', '#a9c8dc'), 46, 102, 628, 200);
      [0, 1, 2].forEach((i) => {
        const x = 60 + i * 208;
        shelf(g, x + 30, 300, 130, 116, 2, i + 4, ['#a9b8c4', '#7f909e']);
        rect(g, 'rgba(255,255,255,0.35)', x, 146, 194, 156);
        poly(g, 'rgba(255,255,255,0.4)', [[x + 20, 302], [x + 80, 146], [x + 110, 146], [x + 50, 302]]);
        rect(g, '#0f5a8f', x, 108, 194, 32, 4);
        text(g, ['নগদ গ্রহণ', 'নগদ প্রদান', 'হিসাব খোলা'][i], x + 112, 125, 15, '#ffffff', 120);
        rect(g, '#14212c', x + 8, 113, 40, 22, 3);
        text(g, ['০১', '০২', '০৩'][i], x + 28, 125, 15, '#ff7a5c');
        rect(g, 'rgba(20,50,80,0.55)', x + 68, 282, 58, 20, [10, 10, 0, 0]);
        rect(g, '#8fa3b3', x + 197, 100, 7, 206);
      });
      counter(g, 40, 404, 640, 92, '#c08a56', '#f7f4ee', 104);
      rect(g, '#0f5a8f', 40, 330, 640, 7);
      if (k.extra) {
        [120, 330, 540].forEach((x) => monitor(g, x - 72, 310, 46, 32, (a, b, w, h) => rect(g, lg(g, 0, b, 0, b + h, '#2a78b8', '#7fc0e6'), a, b, w, h)));
        potted(g, 700, 412, 1.35);
        potted(g, 936, 414, 1.3);
      }
    },
    lights(g, k) {
      if (k.night) [150, 360, 570, 820].forEach((x) => lampLight(g, x, 90, 210, 0.3));
    },
    live(ctx, k) {
      if (!k.furn) return;
      // Queue barrier
      const xs = [180, 320, 460];
      xs.forEach((x) => {
        shadow(ctx, x, 442, 17, 4);
        oval(ctx, '#a9803a', x, 440, 14, 4);
        rect(ctx, lg(ctx, x - 3, 0, x + 3, 0, '#a9803a', '#ffe9a8', '#a9803a'), x - 3, 380, 6, 60);
        oval(ctx, '#f3cf5c', x, 378, 6);
      });
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#a8283c';
      ctx.beginPath();
      [0, 1].forEach((i) => {
        ctx.moveTo(xs[i] + 4, 388);
        ctx.quadraticCurveTo((xs[i] + xs[i + 1]) / 2, 414, xs[i + 1] - 4, 388);
      });
      ctx.stroke();
    },
  },

  'mudi-dokan': {
    near(g, k) {
      room(g, k, 398, ['#f6e0b0', '#e8c384'], null, 'walnut', 'wood');
      const r = rng(23);
      const pack = ['#e2483c', '#f2b63c', '#2f8f6c', '#2f7fc0', '#a8488f', '#f58f4c', '#fff3d8', '#6fb84c'];
      // Wall-high shelves
      [[30, 300], [348, 268], [634, 296]].forEach(([x, w], n) => {
        rect(g, lg(g, 0, 70, 0, 396, '#8a5630', '#5e3820'), x, 74, w, 324, 3);
        for (let row = 0; row < 5; row++) {
          const y = 82 + row * 62;
          rect(g, lg(g, 0, y, 0, y + 54, '#3e2415', '#6a4226'), x + 7, y, w - 14, 54);
          for (let px = x + 11; px < x + w - 26; ) {
            const c = pack[Math.floor(r() * pack.length)];
            const kind = (row + n) % 4;
            if (kind === 0) {
              // Jars with sweets and biscuits
              rect(g, 'rgba(230,244,250,0.75)', px, y + 15, 25, 39, 5);
              for (let i = 0; i < 9; i++) oval(g, c, px + 5 + (i % 3) * 7.4, y + 48 - Math.floor(i / 3) * 8, 4);
              rect(g, '#d8403c', px + 1, y + 9, 23, 8, 2);
              px += 29;
            } else if (kind === 1) {
              const h = 30 + r() * 18;
              rect(g, c, px, y + 54 - h, 20, h, 2);
              rect(g, 'rgba(255,255,255,0.75)', px + 3, y + 54 - h * 0.7, 14, h * 0.26, 1);
              rect(g, 'rgba(0,0,0,0.14)', px + 16, y + 54 - h, 4, h);
              px += 22;
            } else if (kind === 2) {
              // Oil and drink bottles
              rect(g, c, px + 5, y + 10, 6, 10, 1);
              rect(g, lg(g, px, 0, px + 16, 0, '#c98a1c', '#ffd86c', '#d9992c'), px, y + 18, 16, 36, 4);
              rect(g, c, px, y + 30, 16, 13);
              px += 19;
            } else {
              rect(g, c, px, y + 34, 27, 20, 2);
              rect(g, pack[Math.floor(r() * 8)], px + 2, y + 15, 24, 19, 2);
              rect(g, 'rgba(255,255,255,0.6)', px + 5, y + 40, 17, 6, 1);
              px += 30;
            }
          }
          rect(g, '#a9713f', x + 3, y + 54, w - 6, 7, 1);
        }
      });
      board(g, k.sign || 'মায়ের দোয়া জেনারেল স্টোর', 482, 42, 380, 48, '#a8283c', '#fff3d0', '#f3cf5c', 24);
      if (k.extra) {
        // Hanging packets
        [346, 624].forEach((x) =>
          [0, 1, 2, 3, 4, 5].forEach((i) => {
            rect(g, pack[(i + (x > 500 ? 3 : 0)) % 8], x - 11, 92 + i * 27, 24, 25, 3);
            rect(g, 'rgba(255,255,255,0.4)', x - 7, 98 + i * 27, 16, 6, 1);
          })
        );
        // Open sacks
        [[96, '#f3ead2'], [174, '#d9812f'], [808, '#c9a24c'], [886, '#f7f1e2']].forEach(([x, c], i) => {
          shadow(g, x, 424, 42, 7);
          path(g, lg(g, x - 36, 0, x + 36, 0, '#b8925c', '#e6c894', '#a87f4a'), `M${x - 32} 368 Q${x - 44} 400 ${x - 34} 424 L${x + 34} 424 Q${x + 44} 400 ${x + 32} 368 Z`);
          oval(g, '#caa56c', x, 368, 35, 9);
          path(g, c, `M${x - 30} 368 Q${x} ${342 - (i % 2) * 6} ${x + 30} 368 Q${x} 378 ${x - 30} 368 Z`);
          rect(g, '#ffffff', x - 13, 340, 26, 15, 1);
          text(g, ['চাল', 'ডাল', 'আলু', 'আটা'][i], x, 348, 10, '#a8283c', 24);
        });
      }
    },
    lights(g, k) {
      if (k.night) [250, 700].forEach((x) => lampLight(g, x, 84, 300, 0.4));
    },
    live(ctx, k) {
      ceilingFan(ctx, 760, 26, k.t, ['#8d97a3', '#cfd6dc']);
      if (!k.furn) return;
      // Counter with a scale
      counter(ctx, 380, 426, 220, 66, '#a9643a', '#f1d6a4', 74);
      const s = Math.sin(k.t * 1.1) * 0.05;
      rect(ctx, '#6f7a86', 420, 344, 50, 10, 3);
      rect(ctx, '#8d99a5', 441, 306, 8, 40);
      ctx.save();
      ctx.translate(445, 308);
      ctx.rotate(s);
      rect(ctx, '#d9b13c', -40, -3, 80, 5, 2);
      ctx.restore();
      [-38, 38].forEach((d) => {
        const y = 308 + d * s;
        line(ctx, '#8d99a5', 1.4, [[445 + d, y], [445 + d - 12, y + 20]], [[445 + d, y], [445 + d + 12, y + 20]]);
        path(ctx, '#d9b13c', `M${445 + d - 14} ${y + 20} L${445 + d + 14} ${y + 20} Q${445 + d} ${y + 31} ${445 + d - 14} ${y + 20} Z`);
      });
      [[520, '#e2483c'], [546, '#f2b63c'], [572, '#6fb84c']].forEach(([x, c]) => {
        rect(ctx, 'rgba(230,244,250,0.85)', x - 11, 320, 22, 34, 5);
        for (let i = 0; i < 6; i++) oval(ctx, c, x - 6 + (i % 3) * 6, 348 - Math.floor(i / 3) * 8, 3.6);
        rect(ctx, '#7a4a2a', x - 10, 315, 20, 7, 2);
      });
    },
  },

  'gramer-ghor': {
    near(g, k) {
      const r = rng(29);
      rect(g, lg(g, 0, 0, 0, 392, '#d2a271', '#b9834f'), 0, 0, W, 392);
      for (let i = 0; i < 220; i++) oval(g, i % 2 ? 'rgba(255,232,190,0.1)' : 'rgba(90,46,16,0.07)', r() * W, 80 + r() * 312, 18 + r() * 40, 2 + r() * 5, r() * 0.3 - 0.15);
      rect(g, lg(g, 0, 330, 0, 392, '#9c6138', '#7c4826'), 0, 342, W, 50);
      // Alpona border
      for (let x = 20; x < W; x += 40) {
        oval(g, 'rgba(255,248,230,0.75)', x, 334, 3);
        for (let p = 0; p < 6; p++) oval(g, 'rgba(255,248,230,0.75)', x + Math.cos((p * TAU) / 6) * 8, 334 + Math.sin((p * TAU) / 6) * 6, 3.4, 1.8, (p * TAU) / 6);
      }
      // Underside of the tin roof on bamboo beams
      rect(g, lg(g, 0, 0, 0, 66, '#5a6470', '#8a949c'), 0, 0, W, 62);
      for (let x = 0; x < W; x += 13) rect(g, 'rgba(20,24,40,0.26)', x, 0, 5, 62);
      [26, 60].forEach((y) => rect(g, lg(g, 0, y - 7, 0, y + 7, '#dcb468', '#8a6430'), 0, y - 7, W, 13, 4));
      [116, 474, 846].forEach((x) => {
        rect(g, lg(g, x - 7, 0, x + 7, 0, '#8a6430', '#e2bd74', '#94703a'), x - 7, 0, 14, 392, 3);
        for (let y = 90; y < 380; y += 62) rect(g, 'rgba(80,50,14,0.45)', x - 8, y, 16, 3, 1);
      });
      rect(g, lg(g, 0, 392, 0, H, '#b98a5c', '#80532e'), 0, 392, W, H - 392);
      paintGround(g, 392, 'dirt', 'day');
      rect(g, 'rgba(60,30,10,0.3)', 0, 390, W, 6);
      // Window looking out on the garden
      const sky = { day: ['#8fd0f0', '#e6f6ee'], sunset: ['#f0886f', '#ffdca4'], night: ['#121c40', '#33487a'] }[k.tod];
      rect(g, '#6b4022', 526, 124, 132, 126, 2);
      rect(g, lg(g, 0, 132, 0, 242, ...sky), 534, 132, 116, 110);
      if (k.night) oval(g, '#fbf4d4', 628, 152, 8);
      leaves(g, [[550, 236, 20], [584, 242, 22], [622, 236, 22]], k.night ? 'gloom' : 'green', 5, 40);
      for (let i = 0; i < 5; i++) rect(g, '#8d5a34', 550 + i * 21, 130, 4.4, 114);
      [[482, 0], [658, 1]].forEach(([x]) => {
        rect(g, lg(g, 0, 122, 0, 252, '#2f8f86', '#1f6a66'), x, 122, 44, 130, 1);
        [130, 194].forEach((y) => rect(g, 'rgba(8,44,44,0.3)', x + 7, y, 30, 50, 1));
      });
      // Door
      panelDoor(g, 754, 196, 80, 196, '#2f7f78');
      // Bed with a stitched quilt
      shadow(g, 296, 410, 170, 10, 0.34);
      [140, 440].forEach((x) => rect(g, lg(g, x, 0, x + 13, 0, '#4a2a16', '#8d5630', '#4a2a16'), x, 270, 13, 138, 3));
      rect(g, lg(g, 0, 356, 0, 380, '#8d5630', '#5a321a'), 144, 358, 306, 20, 2);
      rect(g, lg(g, 0, 278, 0, 300, '#8d5630', '#6a3e20'), 142, 282, 10, 80);
      rect(g, '#f6efe0', 150, 342, 294, 18, 4);
      path(g, lg(g, 0, 326, 0, 384, '#c23a4e', '#8a2238'), 'M222 336 Q330 328 446 336 L450 386 Q420 392 394 384 Q350 392 306 384 Q260 392 226 384 Z');
      g.setLineDash([5, 4]);
      line(g, '#ffe9b0', 1.6, [[228, 346], [446, 346]], [[230, 374], [448, 374]]);
      g.setLineDash([]);
      for (let i = 0; i < 6; i++) for (let p = 0; p < 6; p++) oval(g, i % 2 ? '#ffd45c' : '#8fd8c0', 250 + i * 36 + Math.cos((p * TAU) / 6) * 6, 360 + Math.sin((p * TAU) / 6) * 6, 3.4, 2, (p * TAU) / 6);
      rect(g, lg(g, 0, 314, 0, 346, '#fff8ea', '#d8c8a8'), 156, 318, 66, 27, 11);
      rect(g, '#5fa8a0', 160, 329, 58, 4);
      if (k.extra) {
        // Cloth rack
        line(g, '#6b4022', 5, [[34, 398], [34, 248]], [[98, 398], [98, 248]], [[30, 254], [102, 254]], [[30, 306], [102, 306]], [[30, 376], [102, 376]]);
        [['#2f7f9e', 38, 252, 26, 60], ['#e0a336', 68, 252, 24, 48], ['#d95f7a', 40, 304, 30, 62], ['#f3efe4', 74, 304, 20, 46]].forEach(([c, x, y, w, h]) => {
          rect(g, lg(g, x, 0, x + w, 0, c, c), x, y, w, h, 2);
          rect(g, 'rgba(40,16,50,0.18)', x + w * 0.6, y, 4, h);
        });
        // Tin trunk with a lantern
        shadow(g, 594, 410, 66, 8);
        rect(g, lg(g, 0, 352, 0, 408, '#3f8f9c', '#235a68'), 536, 352, 116, 56, 3);
        rect(g, '#5fb4c0', 533, 346, 122, 13, 3);
        [554, 624].forEach((x) => rect(g, '#d9b13c', x, 346, 10, 62));
        rect(g, '#e8c95c', 588, 364, 12, 14, 2);
        oval(g, '#f58fb4', 576, 388, 6, 5);
        oval(g, '#f58fb4', 612, 388, 6, 5);
        rect(g, '#5a636d', 582, 338, 24, 8, 2);
        rect(g, 'rgba(255,236,170,0.9)', 585, 312, 18, 27, 6);
        path(g, '#ff9a3c', 'M590 336 Q588 326 594 319 Q600 326 598 336 Z');
        rect(g, '#5a636d', 584, 305, 20, 8, 3);
        g.strokeStyle = '#5a636d';
        g.lineWidth = 2;
        g.beginPath();
        g.arc(594, 306, 15, Math.PI, TAU);
        g.stroke();
        // Pitchers in the corner
        [[886, 408, 1], [924, 412, 1.15]].forEach(([x, y, s]) => {
          shadow(g, x, y, 24 * s, 5);
          path(g, lg(g, x - 22 * s, 0, x + 22 * s, 0, '#6d737c', '#e2e7eb', '#7c828b'), `M${x - 7 * s} ${y - 44 * s} L${x + 7 * s} ${y - 44 * s} Q${x + 32 * s} ${y - 20 * s} ${x + 11 * s} ${y} L${x - 11 * s} ${y} Q${x - 32 * s} ${y - 20 * s} ${x - 7 * s} ${y - 44 * s} Z`);
          oval(g, '#4a4e57', x, y - 45 * s, 11 * s, 3.4 * s);
        });
        frame(g, 366, 126, 72, 56, '#8a5a34', (x, y, w, h) => landscape(g, x, y, w, h));
        // Hand fan
        line(g, '#8a6430', 4, [[240, 236], [240, 190]]);
        oval(g, '#e8c072', 240, 172, 27, 25);
        oval(g, '#c8402f', 240, 172, 17, 15);
        oval(g, '#f6e2a8', 240, 172, 9, 8);
      }
      if (k.sign) board(g, k.sign, 300, 98, 200, 36, '#f4e2b8', '#4a2a14', '#8a5c34', 16);
      if (k.furn) drawProBench(g, 700, 428, 92, { hasBackrest: false, woodMain: '#7a4a2a', woodLight: '#a8703f' });
    },
    lights(g, k) {
      if (k.extra) lampLight(g, 594, 326, k.night ? 330 : 150, k.night ? 0.75 : 0.36);
    },
    live(ctx, k) {
      if (k.extra && k.night) lampLight(ctx, 594, 326, 90, 0.18 + Math.sin(k.t * 7) * 0.04);
    },
  },

  'train-kamra': {
    windows: [[64, 104, 232, 156], [364, 104, 232, 156], [664, 104, 232, 156]],
    sun: [470, 130],
    far(g) {
      paintBackdrop(g, 262, 'day');
    },
    mid(ctx, k) {
      // The country rushing past
      const run = (key, speed, y, h, paint) => {
        const d = (k.t * speed) % W;
        [-d, W - d].forEach((x) => k.sprite(`train-${key}`, W + 1, h, paint, x, y));
      };
      run('field', 46, 206, 90, (g) => {
        g.translate(0, -206);
        treeline(g, 236, 26, 'far', 7, 20, 940);
        rect(g, lg(g, 0, 232, 0, 300, '#c5df7c', '#6db552'), 0, 234, W + 1, 70);
        [['#d9dd7e', 238], ['#93c558', 246], ['#cfe07a', 254]].forEach(([c, y]) => rect(g, c, 0, y, W + 1, 5));
        mudHouse(g, 300, 250, 0.24);
        mudHouse(g, 720, 250, 0.26, { roof: 'thatch' });
      });
      run('near', 290, 96, 200, (g) => {
        g.translate(0, -96);
        rect(g, lg(g, 0, 256, 0, 296, '#7cbf58', '#4a9648'), 0, 258, W + 1, 40);
        [120, 600].forEach((x) => {
          rect(g, '#6d5a48', x, 100, 6, 170);
          rect(g, '#6d5a48', x - 17, 116, 40, 4);
        });
        trunk(g, 360, 262, 70, 7, 2);
        leaves(g, [[340, 178, 26], [366, 162, 30], [392, 182, 24]], 'green', 6, 40);
        leaves(g, [[790, 252, 20], [816, 246, 24], [844, 254, 18]], 'deep', 9, 40);
      });
    },
    near(g, k) {
      // Coach wall with open windows
      g.fillStyle = lg(g, 0, 0, 0, 398, '#f4ecd6', '#e2d3b0');
      g.beginPath();
      g.rect(0, 0, W, 398);
      this.windows.forEach(([x, y, w, h]) => g.roundRect(x, y, w, h, 12));
      g.fill('evenodd');
      rect(g, lg(g, 0, 276, 0, 398, '#3f8f7c', '#286454'), 0, 278, W, 120);
      rect(g, '#d9b13c', 0, 274, W, 5);
      rect(g, lg(g, 0, 0, 0, 34, '#cfc3a4', '#f0e6cc'), 0, 0, W, 30);
      this.windows.forEach(([x, y, w, h]) => {
        g.strokeStyle = '#8d99a5';
        g.lineWidth = 9;
        g.beginPath();
        g.roundRect(x, y, w, h, 12);
        g.stroke();
        g.strokeStyle = 'rgba(255,255,255,0.6)';
        g.lineWidth = 2;
        g.stroke();
        [1, 2, 3].forEach((i) => rect(g, lg(g, 0, y + i * 39 - 2, 0, y + i * 39 + 3, '#dfe5ea', '#74818e'), x + 4, y + i * 39 - 2, w - 8, 4));
        rect(g, '#b9c4cd', x - 4, y + h + 2, w + 8, 8, 2);
      });
      [180, 780].forEach((x) => [0, 1, 2].forEach((i) => oval(g, 'rgba(90,70,40,0.4)', x - 24 + i * 24, 268, 1.8)));
      // Luggage rack
      rect(g, lg(g, 0, 78, 0, 88, '#a3afba', '#5f6b77'), 0, 80, W, 7);
      for (let x = 20; x < W; x += 60) line(g, '#7f8b97', 3, [[x, 84], [x - 6, 62]]);
      line(g, '#a3afba', 3, [[0, 64], [W, 64]]);
      if (k.extra)
        [[96, 78, 30, '#a8443c'], [186, 56, 24, '#3f6f9c'], [416, 88, 32, '#5a7f4c'], [520, 46, 26, '#c98a3c'], [716, 70, 28, '#7a4a78'], [806, 64, 22, '#b8623c']].forEach(([x, w, h, c]) => {
          rect(g, lg(g, 0, 80 - h, 0, 80, c, '#33242c'), x, 80 - h, w, h, 5);
          rect(g, 'rgba(255,255,255,0.22)', x + 5, 85 - h, w - 10, 3, 1);
          [0.25, 0.7].forEach((u) => rect(g, 'rgba(30,14,20,0.4)', x + w * u, 80 - h, 5, h));
        });
      rect(g, lg(g, 0, 398, 0, H, '#8a8f98', '#575c67'), 0, 398, W, H - 398);
      paintGround(g, 398, 'concrete', 'day');
      rect(g, '#3b4450', 0, 394, W, 7);
      // Seats: pairs facing each other under every window
      const seat = (x, d) => {
        shadow(g, x + d * 20, 412, 52, 6);
        g.save();
        g.translate(x, 0);
        g.scale(d, 1);
        rect(g, '#3b4450', -2, 372, 6, 38);
        rect(g, '#3b4450', 56, 372, 6, 38);
        rect(g, lg(g, 0, 0, 20, 0, '#1f4f8a', '#3f7fc0'), -12, 262, 19, 116, 8);
        rect(g, 'rgba(255,255,255,0.2)', -8, 268, 4, 100, 2);
        rect(g, lg(g, 0, 352, 0, 378, '#4a8fd0', '#1f4f8a'), -6, 354, 74, 22, 8);
        rect(g, '#f0e6cc', -12, 262, 19, 20, [8, 8, 0, 0]);
        g.restore();
      };
      if (k.furn) [[78, 1], [286, -1], [378, 1], [586, -1], [678, 1], [886, -1]].forEach(([x, d]) => seat(x, d));
      if (k.furn)
        [180, 480, 780].forEach((x) => {
          rect(g, '#7f8b97', x - 3, 326, 6, 72);
          rect(g, lg(g, 0, 318, 0, 328, '#d9a766', '#94673a'), x - 30, 319, 60, 8, 3);
        });
      rect(g, '#12704a', 306, 122, 48, 92, 4);
      text(g, 'কোচ', 330, 142, 13, '#fff2c2');
      text(g, 'ঘ', 330, 172, 28, '#ffffff');
      text(g, '১–৬০', 330, 200, 11, '#fff2c2');
      rect(g, '#c8402f', 610, 122, 42, 30, 3);
      text(g, 'জরুরি', 631, 138, 12, '#ffffff', 38);
      line(g, '#c8402f', 3, [[631, 152], [631, 176]]);
      rect(g, '#c8402f', 620, 176, 22, 6, 2);
      if (k.sign) board(g, k.sign, 480, 42, 260, 28, '#12704a', '#fff2c2', '#f3dca0', 15);
    },
    lights(g, k) {
      if (k.night) [180, 480, 780].forEach((x) => lampLight(g, x, 30, 270, 0.42));
    },
    live(ctx, k) {
      // Swinging hand straps
      [120, 240, 420, 540, 720, 840].forEach((x, i) => {
        const a = Math.sin(k.t * 3.1 + i * 0.5) * 0.12;
        ctx.save();
        ctx.translate(x, 88);
        ctx.rotate(a);
        rect(ctx, '#5a4632', -2.4, 0, 5, 26);
        ctx.strokeStyle = '#f0e6cc';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 35, 9, 0, TAU);
        ctx.stroke();
        ctx.restore();
      });
    },
  },

  'bhuter-ghor': {
    near(g, k) {
      const r = rng(31);
      const dim = { day: ['#5d5a72', '#474459'], sunset: ['#5a4460', '#412f4a'], night: ['#3f4160', '#2c2b45'] }[k.tod];
      rect(g, lg(g, 0, 0, 0, 398, ...dim), 0, 0, W, 398);
      // Faded damask paper, peeled to the brick
      for (let y = 30, j = 0; y < 300; y += 44, j++)
        for (let x = (j % 2) * 30; x < W; x += 60) path(g, 'rgba(210,200,230,0.07)', `M${x} ${y - 18} Q${x + 15} ${y - 4} ${x} ${y + 18} Q${x - 15} ${y - 4} ${x} ${y - 18} Z`);
      [[60, 120, 70, 90], [440, 60, 60, 50], [866, 230, 74, 90], [330, 260, 50, 54]].forEach(([x, y, w, h]) => {
        path(g, '#4d3238', `M${x} ${y} L${x + w * 0.6} ${y - 9} L${x + w} ${y + h * 0.3} L${x + w * 0.8} ${y + h} L${x + w * 0.2} ${y + h * 0.86} L${x - 8} ${y + h * 0.4} Z`);
        for (let j = 1; j < h / 13 - 1; j++) line(g, 'rgba(18,10,20,0.6)', 1.6, [[x + 2, y + j * 13], [x + w * 0.82, y + j * 13]]);
      });
      for (let i = 0; i < 9; i++) {
        const x = r() * W;
        line(g, 'rgba(12,10,24,0.55)', 1.6, [[x, 0], [x + 10, 30 + r() * 20], [x - 6, 66 + r() * 20], [x + 8, 100 + r() * 40]]);
      }
      rect(g, lg(g, 0, 306, 0, 398, '#3a2836', '#241a28'), 0, 312, W, 86);
      for (let x = 10; x < W; x += 80) rect(g, 'rgba(0,0,0,0.22)', x, 324, 62, 60, 2);
      rect(g, '#4d3644', 0, 306, W, 8);
      rect(g, lg(g, 0, 398, 0, H, '#4a3a42', '#231b2a'), 0, 398, W, H - 398);
      paintGround(g, 398, 'wood', 'day');
      path(g, '#120d18', 'M560 470 L620 462 L676 474 L660 492 L590 494 Z');
      line(g, '#5d4a50', 3, [[560, 470], [596, 478]], [[676, 474], [640, 480]]);
      // Broken window
      rect(g, '#2a1f2c', 548, 70, 170, 206, [85, 85, 0, 0]);
      rect(g, lg(g, 0, 80, 0, 270, '#1b2650', '#55659a'), 558, 80, 150, 190, [75, 75, 0, 0]);
      glow(g, 664, 128, 70, '210,222,255', 0.7);
      oval(g, '#f4efd0', 664, 128, 17);
      line(g, '#141224', 4, [[574, 270], [588, 200], [576, 150]], [[588, 200], [618, 166]], [[582, 226], [560, 196]], [[600, 184], [604, 150]]);
      line(g, '#2a1f2c', 7, [[633, 76], [633, 272]], [[556, 180], [710, 180]]);
      poly(g, 'rgba(200,216,250,0.22)', [[638, 186], [704, 186], [704, 240], [676, 214], [662, 262], [638, 230]]);
      line(g, '#4a3038', 11, [[540, 214], [724, 238]]);
      path(g, 'rgba(180,200,255,0.12)', 'M558 180 L708 180 L560 520 L320 520 Z');
      if (k.extra) {
        // Portrait of the old zamindar
        g.save();
        g.translate(270, 160);
        g.rotate(-0.05);
        rect(g, 'rgba(0,0,0,0.4)', -50, -64, 108, 136, 3);
        rect(g, lg(g, -54, -70, 54, 66, '#a07c34', '#5a421c'), -54, -70, 108, 136, 3);
        rect(g, lg(g, 0, -60, 0, 56, '#2c2430', '#4a3330'), -44, -60, 88, 116);
        path(g, '#241a24', 'M-38 56 Q-34 16 0 14 Q34 16 38 56 Z');
        oval(g, '#9c8068', 0, -12, 19, 25);
        path(g, '#7a2f3a', 'M-24 -20 Q-30 -44 -6 -52 Q26 -52 24 -20 Q0 -34 -24 -20 Z');
        line(g, '#a8505a', 2, [[-22, -30], [10, -50]], [[-10, -28], [22, -40]]);
        oval(g, '#d9b13c', 0, -36, 5);
        path(g, '#d8d2c6', 'M-15 4 Q-6 -2 0 3 Q6 -2 15 4 Q6 9 0 6 Q-6 9 -15 4 Z');
        [-8, 8].forEach((x) => oval(g, '#17101a', x, -14, 5, 3.6));
        line(g, 'rgba(10,6,14,0.7)', 1.6, [[-40, -60], [-14, -24], [-22, 8]]);
        g.restore();
        // Tall clock stopped at midnight
        shadow(g, 828, 406, 46, 7, 0.5);
        rect(g, lg(g, 794, 0, 862, 0, '#2a1a18', '#5d3a2a', '#2a1a18'), 796, 150, 64, 254, 3);
        path(g, '#4d3024', 'M786 154 Q790 116 828 108 Q866 116 870 154 Z');
        oval(g, '#d8ceb0', 828, 176, 23);
        line(g, '#1c1218', 3, [[828, 176], [828, 160]], [[828, 176], [829, 157]]);
        rect(g, '#120c14', 810, 216, 36, 132, 3);
        // Covered sofa
        shadow(g, 150, 418, 140, 10, 0.5);
        path(g, lg(g, 0, 300, 0, 416, '#a9a8bc', '#5f5e76'), 'M28 416 L30 340 Q34 318 56 322 Q62 294 150 296 Q236 294 244 322 Q268 318 270 340 L274 416 Q250 408 228 416 Q196 406 160 416 Q122 406 86 416 Q56 408 28 416 Z');
        line(g, 'rgba(40,38,60,0.3)', 3, [[58, 324], [64, 372], [58, 408]], [[242, 324], [236, 372], [244, 408]], [[64, 370], [236, 370]], [[150, 372], [154, 408]]);
        cobweb(g, 0, 0, 130, 1, 1);
        cobweb(g, W, 0, 150, -1, 1);
        cobweb(g, 548, 276, 60, -1, -1);
        for (let i = 0; i < 26; i++) oval(g, 'rgba(110,90,90,0.5)', (i * 197) % W, 420 + ((i * 61) % 110), 5, 2, i);
      }
      if (k.sign) board(g, k.sign, 430, 40, 210, 34, '#241a28', '#d8403c', '#5a421c', 17);
    },
    lights() {},
    live(ctx, k) {
      // Lightning now and then
      const f = k.t % 7.4;
      const flash = f < 0.1 || (f > 0.2 && f < 0.32) ? 0.5 : 0;
      if (flash) {
        rect(ctx, `rgba(226,234,255,${flash})`, 558, 80, 150, 190, [75, 75, 0, 0]);
        rect(ctx, 'rgba(200,214,255,0.12)', 0, 0, W, H);
      }
      if (k.extra) {
        // The portrait follows you with its eyes
        const e = Math.sin(k.t * 0.7) * 2.4;
        [-8, 8].forEach((x) => oval(ctx, '#ff5a3c', 270 + x + e - 0.7, 146 - x * 0.05, 1.8));
        const p = Math.sin(k.t * 2.2) * 9;
        line(ctx, '#a07c34', 2, [[828, 218], [828 + p, 316]]);
        oval(ctx, '#d9b13c', 828 + p, 320, 8);
        // Candles
        rect(ctx, '#7a5e2a', 396, 356, 44, 5, 2);
        rect(ctx, '#7a5e2a', 415, 358, 6, 54);
        oval(ctx, '#5a421c', 418, 414, 20, 5);
        [[400, 330], [418, 322], [436, 332]].forEach(([x, y], i) => {
          const s = Math.sin(k.t * 9 + i * 2) * 1.5;
          rect(ctx, '#e8e2d2', x - 4, y, 8, 358 - y, 1);
          glow(ctx, x, y - 8, 74 + s * 3, '255,176,90', 0.34);
          path(ctx, '#ffb04c', `M${x - 4} ${y} Q${x - 5 + s} ${y - 9} ${x + s} ${y - 17} Q${x + 5 + s} ${y - 8} ${x + 4} ${y} Z`);
          path(ctx, '#fff3b8', `M${x - 2} ${y} Q${x - 2 + s} ${y - 5} ${x + s * 0.6} ${y - 10} Q${x + 3} ${y - 5} ${x + 2} ${y} Z`);
        });
      }
      if (k.furn) {
        // Chair rocking by itself
        ctx.save();
        ctx.translate(748, 430);
        shadow(ctx, 0, 2, 44, 6, 0.5);
        ctx.rotate(Math.sin(k.t * 1.7) * 0.11);
        ctx.strokeStyle = '#1f1418';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, -96, 98, Math.PI * 0.32, Math.PI * 0.68);
        ctx.stroke();
        line(ctx, '#3f2a26', 5, [[-26, -4], [-24, -40]], [[26, -4], [24, -40]], [[24, -40], [36, -108]], [[-20, -60], [28, -62]], [[-22, -40], [-20, -60]]);
        rect(ctx, '#5a3c32', -28, -44, 56, 7, 2);
        [-52, -66, -80, -94, -106].forEach((y) => line(ctx, '#5a3c32', 4, [[24 - (y + 40) * 0.18, y], [18 - (y + 40) * 0.18, y + 2]]));
        ctx.restore();
      }
      for (let m = 0; m < 2; m++) {
        ctx.save();
        ctx.translate(((k.t * (13 + m * 7) + m * 520) % (W + 460)) - 230, 456 + m * 26);
        ctx.scale(1, 0.18);
        glow(ctx, 0, 0, 230, '170,178,220', 0.34);
        ctx.restore();
      }
    },
  },

  library: {
    near(g, k) {
      room(g, k, 398, ['#ecd3a4', '#d9b378'], 'wood', 'walnut', 'wood', 80);
      wallpaper(g, 316, 'rgba(130,70,30,0.13)');
      // Tall window between the shelves
      windowAt(g, k, 408, 92, 148, 210, { cols: 2, curtain: '#8a2f3a' });
      sunPatch(g, k, 414, 408, 140);
      [[24, 176, 3], [204, 176, 7], [584, 176, 11], [764, 176, 15]].forEach(([x, w, s]) => {
        shelf(g, x, 402, w, 326, 6, s);
        rect(g, lg(g, 0, 60, 0, 80, '#a5673d', '#6b3e1e'), x - 6, 64, w + 12, 14, 3);
      });
      board(g, k.sign || 'পাঠাগার', 482, 48, 220, 44, '#5a2f1a', '#ffe9b8', '#d9b13c', 24);
      ['গল্প', 'ইতিহাস', 'বিজ্ঞান', 'কবিতা'].forEach((s, i) => {
        const x = [112, 292, 672, 852][i];
        rect(g, '#f3e2b8', x - 32, 80, 64, 18, 3);
        text(g, s, x, 89, 12, '#5a2f1a', 58);
      });
      if (k.extra) {
        // Rolling ladder
        line(g, '#d9a766', 6, [[326, 408], [356, 90]], [[366, 408], [384, 90]]);
        for (let i = 0; i < 9; i++) line(g, '#b8803f', 5, [[328 + i * 3.1, 384 - i * 33], [368 + i * 1.9, 384 - i * 33]]);
        // Globe
        shadow(g, 566, 414, 26, 5);
        path(g, '#6b3e1e', 'M548 414 L562 376 L570 376 L584 414 Z');
        oval(g, lg(g, 540, 330, 592, 376, '#8fd0ee', '#2f7fb0'), 566, 350, 25);
        oval(g, '#6fb45a', 558, 343, 11, 8, 0.5);
        oval(g, '#6fb45a', 576, 360, 8, 9);
        g.strokeStyle = '#d9b13c';
        g.lineWidth = 3;
        g.beginPath();
        g.arc(566, 350, 28, -1.2, 1.9);
        g.stroke();
        potted(g, 936, 414, 1.1);
      }
      paintRug(g, 480, 474, 330, 42, '#7a2f3a', '#e8c07c');
      if (k.furn) {
        drawProChair(g, 150, 432, { facing: 'right', woodCol: '#7a4a2a', cushionCol: '#2f7f5c' });
        drawProChair(g, 810, 432, { facing: 'left', woodCol: '#7a4a2a', cushionCol: '#2f7f5c' });
      }
    },
    lights(g, k) {
      if (k.night) lampLight(g, 480, 30, 460, 0.36);
      if (k.furn) [248, 712].forEach((x) => lampLight(g, x, 356, k.night ? 170 : 100, 0.5));
    },
    live(ctx, k) {
      if (!k.furn) return;
      [248, 712].forEach((x) => {
        drawProTable(ctx, x, 436, 126, { topCol: '#a5673d', edgeCol: '#6b3e1e', items: 'books' });
        // Green reading lamp
        const lx = x + 42;
        oval(ctx, '#c9a03c', lx, 386, 11, 3);
        rect(ctx, '#d9b13c', lx - 1.6, 352, 3.4, 34);
        path(ctx, lg(ctx, 0, 338, 0, 354, '#3fae7c', '#1c6a48'), `M${lx - 21} 355 Q${lx - 19} 338 ${lx} 337 Q${lx + 19} 338 ${lx + 21} 355 Z`);
        oval(ctx, '#fff3c0', lx, 355, 17, 2.6);
      });
    },
  },
};
