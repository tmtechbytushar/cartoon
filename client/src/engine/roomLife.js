// What makes a room feel lived in: a real view behind every window, curtains in the draught,
// sunlight with dust in it, and small moving things for each place.
// All of it is a function of time, so the preview and the exported video are the same.

import { sprite, tintLayer, paintRidge, rng } from './sceneArt.js';
import { W, lg, glow, rect, oval, line, path, text, leaves, treeline, mudHouse, potted, hangingLamp } from './sceneKit.js';
import { CLOUD_W, CLOUD_H, SKY, cloud } from './skyArt.js';
import { ceilingFan } from './scenesIndoor.js';
import { flock } from './sceneLife.js';

const TAU = Math.PI * 2;
const { sin, cos, abs, floor, max, min } = Math;

/* ------------------------------ Out of the window ----------------------------- */

/** Land seen from indoors, one strip for the whole room: every window shows its own part of it. */
const LAND_H = { village: 150, city: 200 };
function land(kind, tod, res) {
  const h = LAND_H[kind];
  return sprite(`land|${kind}|${tod}|${res}`, W, h, res, (g) => {
    g.lineCap = 'round';
    if (kind === 'village') {
      const haze = '236,248,250';
      paintRidge(g, { at: (x) => 74 - 26 * sin(x * 0.011 + 1) - 9 * sin(x * 0.031), seed: 3.1, cols: ['#93bfcf', '#bcdcd8', '#74a3b8'], mist: [40, 112, haze, 0.55], bottom: h });
      paintRidge(g, { at: (x) => 92 - 15 * sin(x * 0.014 + 4) - 4 * sin(x * 0.047), seed: 5.3, cols: ['#74b48c', '#a2d598', '#4d8c74'], woods: 260, mist: [80, 124, haze, 0.4], bottom: h });
      treeline(g, 122, 40, 'far', 15);
      [[210, 0.17], [700, 0.19], [905, 0.16]].forEach(([x, s], i) => mudHouse(g, x, 127, s, { roof: i % 2 ? 'tin' : 'thatch' }));
      rect(g, lg(g, 0, 120, 0, h, '#b5dc7c', '#6fb653'), 0, 122, W, h);
      treeline(g, 144, 24, 'green', 27);
    } else {
      const r = rng(17);
      [['#b3c6d8', 96, 78, 0], ['#8ca5bd', 74, 74, 1], ['#6f8aa5', 46, 62, 2]].forEach(([col, low, more, layer]) => {
        for (let x = -14; x < W; ) {
          const bw = 30 + r() * 38;
          const bh = low + r() * more;
          const top = h - bh;
          // Here and there a house of brick, plaster or green paint
          const own = layer && r() > 0.45 ? ['#c98f74', '#dcc394', '#8fb8a4', '#a99ac4'][floor(r() * 4)] : col;
          rect(g, lg(g, x, 0, x + bw, 0, own, layer ? '#d3dde6' : col), x, top, bw, bh);
          rect(g, 'rgba(30,44,74,0.16)', x, top, bw * 0.24, bh);
          rect(g, 'rgba(255,255,255,0.35)', x, top, bw, 1.6);
          if (r() > 0.5) rect(g, col, x + bw * 0.24, top - 8, bw * 0.3, 8);
          if (r() > 0.6) line(g, col, 1.4, [[x + bw * 0.7, top], [x + bw * 0.7, top - 15]]);
          if (layer)
            for (let wy = top + 7; wy < h - 6; wy += 10)
              for (let wx = x + 5; wx < x + bw - 7; wx += 8) {
                rect(g, r() > 0.35 ? 'rgba(52,78,110,0.5)' : 'rgba(255,255,255,0.5)', wx, wy, 4.6, 6);
                rect(g, 'rgba(255,255,255,0.3)', wx, wy, 4.6, 1);
              }
          x += bw + (layer ? 3 + r() * 9 : -4);
        }
        g.save();
        g.globalCompositeOperation = 'source-atop';
        rect(g, lg(g, 0, h - 130, 0, h, 'rgba(226,240,248,0)', `rgba(226,240,248,${0.4 - layer * 0.14})`), 0, 0, W, h);
        g.restore();
      });
      treeline(g, h - 1, 26, 'green', 27);
    }
    tintLayer(g, tod);
    if (tod === 'night' && kind === 'city') {
      const r = rng(9);
      for (let i = 0; i < 420; i++) rect(g, `rgba(255,${200 + floor(r() * 40)},130,${(0.4 + r() * 0.55).toFixed(2)})`, r() * W, h - 24 - r() * 74, 3.2, 4.4);
    }
  });
}

const sky = (tod, w, h, res) => sprite(`viewsky|${tod}|${w}|${h}|${res}`, w, h, res, (g) => {
  rect(g, lg(g, 0, 0, 0, h, ...SKY[tod].slice(tod === 'night' ? 0 : 1)), 0, 0, w, h);
  const [sx, sy] = [w * 0.74, h * 0.24];
  if (tod === 'night') {
    const r = rng(w + h);
    for (let i = 0; i < (w * h) / 420; i++) oval(g, `rgba(232,240,255,${(0.3 + r() * 0.6).toFixed(2)})`, r() * w, r() * h * 0.7, 0.4 + r() * 0.7);
    glow(g, sx, sy, 54, '190,212,255', 0.6);
    oval(g, '#f7f1d8', sx, sy, 11);
    [[-3, -2, 2.6], [3, 3, 3], [2, -5, 1.6]].forEach(([a, b, q]) => oval(g, 'rgba(150,142,120,0.32)', sx + a, sy + b, q));
  } else glow(g, sx, sy, max(w, h) * 0.6, tod === 'sunset' ? '255,214,140' : '255,252,226', 0.75);
});

/** Leaves of a tree beside the house, hanging in from the corner of the window. */
const twig = (tod, res) => sprite(`twig|${tod}|${res}`, 120, 96, res, (g) => {
  line(g, '#5d3f29', 4, [[-4, 8], [38, 20], [74, 44]]);
  line(g, '#5d3f29', 2.4, [[38, 20], [70, 16], [96, 26]], [[20, 14], [30, 44]]);
  leaves(g, [[18, 20, 19], [44, 26, 18], [70, 20, 15], [30, 46, 14], [74, 46, 15], [96, 28, 11]], 'green', 14, 46);
  tintLayer(g, tod);
});

export function windowView(ctx, { x, y, w, h, city }, k, res) {
  const { tod, t } = k;
  const wet = k.cfg.weather === 'rain';
  const kind = city ? 'city' : 'village';
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - 1, y - 1, w + 2, h + 2);
  ctx.clip();
  ctx.drawImage(sky(tod, w, h, min(1.5, res)), x, y, w, h);

  // Clouds, on their way behind the land
  const lane = w + 170;
  for (let i = 0; i < 3; i++) {
    const s = 0.24 + ((i * 7) % 3) * 0.08;
    const cx = x - 110 + ((x * 0.7 + i * lane * 0.37 + t * (2.4 + i * 0.9) * (k.cfg.cloudSpeed ?? 1)) % lane);
    if (cx > x + w || cx + CLOUD_W * s < x) continue;
    ctx.globalAlpha = tod === 'night' ? 0.5 : 0.95;
    ctx.drawImage(cloud((i + floor(x / 50)) % 4, tod, false, min(1, res), false), cx, y + h * (0.06 + 0.13 * i) - 8, CLOUD_W * s, CLOUD_H * s);
  }
  ctx.globalAlpha = 1;

  // Its own part of the land, standing on the sill
  const s = min(1.25, max(0.5, h / (city ? 215 : 175)));
  const from = min(x, W - w / s);
  ctx.drawImage(land(kind, tod, res), from * res, 0, (w / s) * res, LAND_H[kind] * res, x, y + h - LAND_H[kind] * s, w, LAND_H[kind] * s);

  if (tod !== 'night' && k.wild && !wet) {
    ctx.save();
    ctx.translate(x - 60, y + h * 0.2);
    ctx.scale(0.6, 0.6);
    flock(ctx, 4, 0, t + x * 0.1, 26, tod === 'sunset' ? '#5a3444' : '#46596f');
    ctx.restore();
  }
  if (!city && w >= 100 && h >= 110) {
    const q = min(1, h / 176);
    ctx.save();
    ctx.translate(x - 4, y - 6);
    ctx.scale(q, q);
    ctx.rotate(sin(t * 1.3 + x) * 0.035 + sin(t * 2.9 + x) * 0.014);
    ctx.drawImage(twig(tod, res), 0, 0, 120, 96);
    ctx.restore();
  }
  if (wet) rainOutside(ctx, x, y, w, h, t);
  ctx.restore();
}

/** Grey air, falling drops, and drops that run down the glass. */
export function rainOutside(ctx, x, y, w, h, t) {
  rect(ctx, 'rgba(71,85,105,0.5)', x, y, w, h);
  ctx.strokeStyle = 'rgba(210,234,250,0.5)';
  ctx.lineWidth = 1.1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  const n = min(60, Math.round((w * h) / 700));
  for (let i = 0; i < n; i++) {
    const px = x + ((i * 61) % (w + 20));
    const py = y - 14 + ((i * 47 + t * (300 + (i % 5) * 30)) % (h + 20));
    ctx.moveTo(px, py);
    ctx.lineTo(px - 3.4, py + 12);
  }
  ctx.stroke();
  for (let i = 0; i < n / 3; i++) {
    const life = t * (0.12 + (i % 4) * 0.05) + i * 0.31;
    const u = life % 1;
    const run = u < 0.45 ? 0 : ((u - 0.45) / 0.55) ** 2;
    const px = x + ((i * 83 + floor(life) * 37) % w);
    const py = y + ((i * 59 + floor(life) * 23) % (h * 0.6)) + run * h * 0.7;
    if (run) line(ctx, 'rgba(225,240,250,0.22)', 1.6, [[px, py - run * 26], [px, py]]);
    oval(ctx, 'rgba(232,244,252,0.6)', px, py, 1.7, 2.3);
    oval(ctx, 'rgba(255,255,255,0.85)', px - 0.5, py - 0.8, 0.6);
  }
}

/* ----------------------------------- Curtains --------------------------------- */

const drape = (w, h, col, tod, res) => sprite(`drape|${w}|${h}|${col}|${tod}|${res}`, 84, h + 40, res, (g) => {
  const cw = min(48, w * 0.3);
  g.translate(24, 0);
  g.beginPath();
  g.moveTo(-22, 0);
  g.lineTo(cw, 0);
  g.bezierCurveTo(cw - 2, h * 0.4, cw * 0.35, h * 0.58, cw * 0.12, h * 0.66);
  g.quadraticCurveTo(cw * 0.42, h * 0.86, cw * 0.4, h + 22);
  for (let x = cw * 0.4; x > -22; x -= 9) g.quadraticCurveTo(x - 4.5, h + 28, x - 9, h + 22);
  g.lineTo(-22, h + 22);
  g.fillStyle = col;
  g.fill();
  g.clip();
  // Folds run together at the tie and open again below it
  for (let i = 0; i < 8; i++) {
    const a = -22 + ((cw + 22) * i) / 7;
    const mid = -20 + (cw * 0.12 + 20) * (i / 7);
    const low = -21 + (cw * 0.4 + 21) * (i / 7);
    [['rgba(25,5,30,0.26)', 3.4, 0], ['rgba(255,255,255,0.24)', 2, 3]].forEach(([c, lw, d]) => {
      g.strokeStyle = c;
      g.lineWidth = lw;
      g.beginPath();
      g.moveTo(a + d, 0);
      g.bezierCurveTo(a + d, h * 0.36, mid + d * 0.6, h * 0.5, mid + d * 0.5, h * 0.65);
      g.quadraticCurveTo(low + d, h * 0.82, low + d, h + 26);
      g.stroke();
    });
  }
  rect(g, lg(g, 0, 0, 0, 26, 'rgba(20,8,30,0.34)', 'rgba(20,8,30,0)'), -24, 0, 84, 26);
  rect(g, '#f3dc9c', -22, h * 0.63, cw * 0.4 + 22, 5.4);
  rect(g, 'rgba(120,80,20,0.4)', -22, h * 0.63 + 4, cw * 0.4 + 22, 1.6);
  rect(g, 'rgba(255,240,200,0.4)', -22, h + 14, 84, 2.4);
  tintLayer(g, tod, true);
});

export function curtains(ctx, { x, y, w, h, curtain }, k, res) {
  if (!curtain) return;
  const img = drape(w, h, curtain, k.tod, res);
  const wind = k.cfg.weather === 'rain' ? 1.9 : 1;
  [[x, 1], [x + w, -1]].forEach(([cx, dir], i) => {
    ctx.save();
    ctx.translate(cx, y - 10);
    ctx.scale(dir * (1 + 0.02 * sin(k.t * 1.4 + i)), 1);
    // Only the lower end swings
    ctx.transform(1, 0, (0.012 + 0.016 * sin(k.t * 0.9 + x * 0.02 + i * 0.8) + 0.006 * sin(k.t * 2.3 + i)) * wind, 1, 0, 0);
    ctx.drawImage(img, -24, 0, 84, h + 40);
    ctx.restore();
  });
}

/* ----------------------------------- Sunlight --------------------------------- */

/** Light falling in through the windows down to the floor, with dust floating in it. */
export function sunbeams(ctx, windows, k) {
  if (k.night || k.cfg.weather === 'rain') return;
  const c = k.tod === 'sunset' ? '255,190,110' : '255,248,214';
  windows.filter(({ w, h }) => w >= 66 && h >= 100).slice(0, 4).forEach(({ x, y, w, h }, n) => {
    const top = y + h * 0.12;
    const deep = 506 - top;
    const slide = 96;
    const img = sprite(`beam|${w}|${h}|${y}|${k.tod}`, w + slide + 20, deep, 0.5, (g) => {
      g.fillStyle = lg(g, 0, 0, 0, deep, `rgba(${c},0)`, `rgba(${c},0.17)`, `rgba(${c},0.16)`, `rgba(${c},0.1)`, `rgba(${c},0)`);
      const panes = w > 260 ? 4 : w > 100 ? 2 : 1;
      for (let i = 0; i < panes; i++)
        [1, 0.86, 0.7].forEach((s) => {
          const a = slide + 10 + ((i + 0.5) * w) / panes;
          const half = ((w / panes) * s) / 2 - 3;
          g.beginPath();
          g.moveTo(a - half, 0);
          g.lineTo(a + half, 0);
          g.lineTo(a + half - slide + 14 * s, deep);
          g.lineTo(a - half - slide - 14 * s, deep);
          g.fill();
        });
    });
    ctx.globalAlpha = 0.62 + 0.24 * sin(k.t * 0.32 + n);
    ctx.drawImage(img, x - slide - 10, top, w + slide + 20, deep);
    ctx.globalAlpha = 1;
    if (!k.extra) return;
    const many = w > 100 ? 16 : 7;
    for (let i = 0; i < many; i++) {
      const v = (i * 0.382 + k.t * (0.012 + (i % 4) * 0.004) + sin(k.t * 0.4 + i) * 0.02) % 1;
      const u = ((i * 0.617) % 1) * 0.9 + 0.05 + sin(k.t * 0.5 + i * 1.7) * 0.04;
      const a = (0.25 + 0.6 * abs(sin(k.t * 0.8 + i * 2.1))) * min(1, v * 6, (1 - v) * 5);
      oval(ctx, `rgba(255,252,232,${a.toFixed(2)})`, x + u * w - v * slide, top + v * deep, 0.8 + (i % 3) * 0.5);
    }
  });
}

/* ----------------------------- Plants and lamps ------------------------------- */

/** Potted plants breathe a little in the air of the fan. */
export function plants(ctx, list, k, res) {
  list.forEach(({ x, y, s, flower }) => {
    const img = sprite(`potted|${s}|${flower}|${k.tod}|${res}`, 64 * s, 76 * s, res, (g) => {
      g.translate(32 * s, 72 * s);
      potted(g, 0, 0, s, flower);
      tintLayer(g, k.tod, true);
    });
    const [w, h] = [64 * s, 76 * s];
    // The crown, cut at the rim of the pot
    const cut = 44 / 76;
    const sw = sin(k.t * 1.1 + x) * 0.022 + sin(k.t * 2.7 + x) * 0.009;
    ctx.save();
    ctx.translate(x, y - 30 * s);
    ctx.transform(1, 0, sw * 1.8, 1 + sw * 0.35, 0, 0);
    ctx.drawImage(img, 0, 0, img.width, img.height * cut, -32 * s, -42 * s, w, h * cut);
    ctx.restore();
    ctx.drawImage(img, 0, img.height * cut, img.width, img.height * (1 - cut), x - 32 * s, y - 72 * s + h * cut, w, h * (1 - cut));
  });
}

/** Lamps on a cord swing slowly. */
export function lamps(ctx, list, k) {
  list.forEach(({ x, len, col }, i) => {
    ctx.save();
    ctx.translate(x, 0);
    ctx.rotate(sin(k.t * 0.9 + i * 1.7) * 0.022);
    hangingLamp(ctx, 0, len, col);
    ctx.restore();
    glow(ctx, x, len + 34, 62, '255,226,150', (k.night ? 0.3 : 0.16) + 0.05 * sin(k.t * 1.7 + i * 2));
  });
}

/* -------------------------- Small life of single rooms ------------------------ */

const BN = '০১২৩৪৫৬৭৮৯';
const bn = (n, pad = 0) => String(n).padStart(pad, '0').replace(/\d/g, (d) => BN[d]);
const clip = (ctx, x, y, w, h, draw, r = 0) => {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.clip();
  draw();
  ctx.restore();
};

/** A star of light on gold, glass or silk. */
const glints = (ctx, t, spots, col = '255,250,220', size = 8) =>
  spots.forEach(([x, y], i) => {
    const a = max(0, sin(t * 1.5 + i * 2.3) * 1.6 - 0.6);
    if (!a) return;
    const q = size * min(1, a);
    line(ctx, `rgba(${col},${min(1, a).toFixed(2)})`, 1.4, [[x - q, y], [x + q, y]], [[x, y - q], [x, y + q]]);
    oval(ctx, `rgba(${col},${(a * 0.8).toFixed(2)})`, x, y, 1.7);
  });

/** Light sliding over glass or steel, every `every` seconds. */
const sweep = (ctx, x, y, w, h, t, every = 6, a = 0.4, r = 0) => {
  const u = ((t / every) % 1) * 2.2 - 0.4;
  if (u > 1.4) return;
  clip(ctx, x, y, w, h, () => {
    const c = x + u * (w + h * 0.5);
    ctx.fillStyle = `rgba(255,255,255,${a})`;
    ctx.beginPath();
    [[0, w * 0.1 + 6], [w * 0.13 + 9, w * 0.03 + 3]].forEach(([d, q]) => {
      ctx.moveTo(c + d, y);
      ctx.lineTo(c + d + q, y);
      ctx.lineTo(c + d + q - h * 0.5, y + h);
      ctx.lineTo(c + d - h * 0.5, y + h);
    });
    ctx.fill();
  }, r);
};

const steam = (ctx, x, y, t, s = 1, a = 0.36, col = '255,255,255') => {
  for (let i = 0; i < 4; i++) {
    const u = (t * 0.26 + i / 4) % 1;
    oval(ctx, `rgba(${col},${(a * (1 - u) * min(1, u * 5)).toFixed(3)})`, x + sin(u * 5 + i * 2 + t * 0.4) * 5 * s, y - u * 40 * s, (2.4 + u * 7) * s, (3.4 + u * 8) * s);
  }
};

/** The land turns under the light of the globe. */
const spinGlobe = (ctx, x, y, r, { t, night }) => {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.clip();
  rect(ctx, lg(ctx, x - r, y - r, x + r, y + r, '#9fdcf6', '#2f86bd'), x - r, y - r, r * 2, r * 2);
  [[0, -0.32, 0.42, 0.26], [0.7, 0.3, 0.26, 0.36], [2.3, -0.2, 0.34, 0.4], [3.1, 0.38, 0.2, 0.2], [4.1, -0.4, 0.5, 0.2], [4.9, 0.24, 0.3, 0.3]].forEach(([a, dy, w, h]) => {
    const at = a + t * 0.5;
    if (cos(at) < -0.1) return;
    oval(ctx, '#69b257', x + sin(at) * r, y + dy * r, w * r * max(0.16, cos(at)), h * r);
    oval(ctx, '#8ccb6a', x + sin(at) * r - r * 0.04, y + dy * r - r * 0.05, w * r * 0.6 * max(0.16, cos(at)), h * r * 0.55);
  });
  oval(ctx, 'rgba(255,255,255,0.45)', x - r * 0.4, y - r * 0.45, r * 0.26, r * 0.18, -0.6);
  ctx.strokeStyle = 'rgba(10,40,70,0.28)';
  ctx.lineWidth = r * 0.24;
  ctx.beginPath();
  ctx.arc(x - r * 0.1, y - r * 0.1, r * 1.06, -0.4, 1.9);
  ctx.stroke();
  if (night) rect(ctx, 'rgba(34,26,70,0.42)', x - r, y - r, r * 2, r * 2);
  ctx.restore();
};

/** Text that types itself on a screen. */
const typing = (ctx, x, y, w, h, t, cols, bg) => {
  rect(ctx, bg, x, y, w, h);
  clip(ctx, x, y, w, h, () => {
    const at = t * 1.1;
    const n = floor(h / 7) + 1;
    for (let j = -1; j <= n; j++) {
      const row = floor(at) + j;
      const full = 0.25 + ((abs(row) * 37) % 55) / 100;
      const now = j === n - 2 ? (at % 1) * full : j > n - 2 ? 0 : full;
      rect(ctx, cols[abs(row) % cols.length], x + 5 + (abs(row) % 3) * 4, y + 4 + (j - (at % 1) + 0.6) * 7, now * w, 2.6, 1);
    }
  });
};

export const ROOMS = {
  classroom: { live: (ctx, k) => spinGlobe(ctx, 212, 311, 16, k) },

  library: { live: (ctx, k) => spinGlobe(ctx, 566, 350, 25, k) },

  office: {
    live(ctx, { t }) {
      typing(ctx, 237, 281, 70, 45, t, ['#ffd45c', '#bfe6f7', '#9be3b4'], '#1f5f92');
      rect(ctx, '#2a78ad', 597, 281, 70, 45);
      [14, 22, 17, 30, 26].forEach((b, i) => rect(ctx, i === 3 ? '#ffd45c' : '#bfe6f7', 605 + i * 12, 322 - b - 4 * sin(t * 1.3 + i * 1.9), 8, b + 4 * sin(t * 1.3 + i * 1.9)));
      steam(ctx, 333, 328, t, 0.6);
      steam(ctx, 693, 328, t + 1.4, 0.6);
    },
  },

  restaurant: {
    live(ctx, { t, furn }) {
      if (furn) [285, 590].forEach((x, i) => [-33, 33].forEach((d, j) => steam(ctx, x + d, 392, t + i * 0.7 + j * 1.3, 0.8)));
      sweep(ctx, 712, 288, 192, 54, t, 7, 0.35, 8);
    },
  },

  bedroom: {
    live(ctx, { t, night }) {
      // A sunset plays on the screen
      const [x, y, w, h] = [680, 292, 58, 37];
      clip(ctx, x, y, w, h, () => {
        rect(ctx, lg(ctx, x, y, x, y + h, '#5a3a8a', '#e27a8a', '#ffc08a'), x, y, w, h);
        oval(ctx, '#ffe08a', x + w * 0.62, y + h * (0.45 + 0.08 * sin(t * 0.4)), 6);
        [['#a34f86', 8, 0.6], ['#5f2f6a', 4, 1.1]].forEach(([c, up, v], n) => {
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.moveTo(x, y + h);
          for (let i = 0; i <= 12; i++) ctx.lineTo(x + (i * w) / 12, y + h - up - 4 * sin(i * 0.8 + t * v + n));
          ctx.lineTo(x + w, y + h);
          ctx.fill();
        });
      }, 2);
      glow(ctx, 410, 330, 70, '255,214,140', (night ? 0.22 : 0.1) + 0.05 * sin(t * 1.4));
    },
  },

  kitchen: {
    live(ctx, { t }) {
      // Ladles on their rail
      [[292, '#c0c8cf'], [316, '#c98a4e'], [340, '#c0c8cf'], [364, '#c98a4e']].forEach(([x, c], i) => {
        ctx.save();
        ctx.translate(x, 228);
        ctx.rotate(sin(t * 1.5 + i * 0.9) * 0.05);
        line(ctx, c, 3.4, [[0, 2], [0, 44]]);
        line(ctx, 'rgba(255,255,255,0.4)', 1, [[-0.8, 4], [-0.8, 40]]);
        if (i % 2) rect(ctx, c, -6, 40, 12, 22, 5);
        else path(ctx, c, 'M-10 44 L10 44 Q9 60 0 60 Q-9 60 -10 44 Z');
        ctx.restore();
      });
      // Gas flames
      [614, 674].forEach((x, n) => {
        for (let i = -3; i <= 3; i++) {
          const f = 5 + 2.4 * sin(t * 15 + i * 2.1 + n);
          path(ctx, 'rgba(74,150,240,0.9)', `M${x + i * 5 - 2} 330 Q${x + i * 5 - 1} ${330 - f} ${x + i * 5} ${329 - f} Q${x + i * 5 + 1} ${330 - f} ${x + i * 5 + 2} 330 Z`);
        }
      });
      // The tap drips
      const u = (t / 1.7) % 1;
      if (u < 0.3) oval(ctx, '#9fd4ee', 513, 298 + (u / 0.3) ** 2 * 36, 1.7, 2.6);
      else if (u < 0.6) {
        ctx.strokeStyle = `rgba(235,248,255,${(0.6 - u) * 3})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(513, 338, 3 + (u - 0.3) * 40, 0.8 + (u - 0.3) * 5, 0, 0, TAU);
        ctx.stroke();
      }
    },
  },

  bank: {
    live(ctx, { t }) {
      // The queue moves on
      [0, 1, 2].forEach((i) => {
        const at = t / 5 + i * 0.37;
        const x = 60 + i * 208;
        rect(ctx, '#14212c', x + 8, 113, 40, 22, 3);
        if (at % 1 > 0.12 || floor(t * 6) % 2) text(ctx, bn(((floor(at) * 3 + i * 17) % 98) + 1, 2), x + 28, 125, 15, '#ff7a5c');
        typing(ctx, x - 8, 268, 38, 23, t + i * 3, ['#dff2ff', '#9fd4f4'], '#2a78b8');
      });
      ctx.save();
      ctx.beginPath();
      ctx.arc(823, 252, 84, 0, TAU);
      ctx.clip();
      sweep(ctx, 739, 168, 168, 168, t, 7, 0.26);
      ctx.restore();
    },
  },

  'gramer-ghor': {
    live(ctx, { t, tod }) {
      // Clothes on the rack
      [['#2f7f9e', 38, 252, 26, 60], ['#e0a336', 68, 252, 24, 48], ['#d95f7a', 40, 304, 30, 62], ['#f3efe4', 74, 304, 20, 46]].forEach(([c, x, y, w, h], i) => {
        const img = sprite(`cloth|${i}|${tod}`, w, h, 3, (g) => {
          rect(g, c, 0, 0, w, h, 2);
          [0.22, 0.6, 0.86].forEach((q) => rect(g, 'rgba(40,16,50,0.18)', w * q, 0, 3, h));
          rect(g, 'rgba(255,255,255,0.22)', w * 0.4, 0, 2.4, h);
          rect(g, 'rgba(255,240,200,0.55)', 0, h - 8, w, 2);
          rect(g, 'rgba(20,8,30,0.2)', 0, 0, w, 4);
          tintLayer(g, tod, true);
        });
        ctx.save();
        ctx.translate(x, y);
        ctx.transform(1, 0, 0.05 * sin(t * 1.2 + i * 1.3), 1 + 0.015 * sin(t * 2 + i), 0, 0);
        ctx.drawImage(img, 0, 0, w, h);
        ctx.restore();
      });
      // Lantern flame
      const f = sin(t * 9) * 1.4 + sin(t * 23) * 0.8;
      rect(ctx, 'rgba(255,240,190,0.95)', 586, 313, 16, 25, 5);
      path(ctx, '#ff9a3c', `M590 336 Q587 327 ${594 + f * 0.5} ${318 + f} Q601 327 598 336 Z`);
      path(ctx, '#fff2b0', `M592 336 Q591 331 ${594 + f * 0.3} ${326 + f} Q597 331 596 336 Z`);
      glow(ctx, 594, 326, 80, '255,200,110', 0.26 + f * 0.03);
    },
  },

  'jail-cell': {
    live(ctx, { t }) {
      ctx.save();
      ctx.translate(250, 0);
      ctx.rotate(sin(t * 1.1) * 0.05);
      line(ctx, '#22242c', 2, [[0, 0], [0, 74]]);
      rect(ctx, '#22242c', -4, 72, 8, 9, 2);
      const on = sin(t * 2.3) > -0.97 || floor(t * 14) % 2;
      glow(ctx, 0, 88, 60, '255,226,150', on ? 0.42 : 0.1);
      oval(ctx, on ? '#fff0b8' : '#b8a878', 0, 88, 8, 9);
      ctx.restore();
      // Water from the ceiling
      const u = (t / 2.6) % 1;
      if (u < 0.3) oval(ctx, '#aac4d6', 640, 20 + (u / 0.3) ** 2 * 440, 1.6, 4);
      else if (u < 0.62)
        [0, 0.12].forEach((d) => {
          const q = u - 0.3 - d;
          if (q < 0) return;
          ctx.strokeStyle = `rgba(200,220,235,${max(0, 0.32 - q) * 1.8})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.ellipse(640, 462, 3 + q * 90, 1 + q * 18, 0, 0, TAU);
          ctx.stroke();
        });
    },
  },

  pharmacy: {
    live(ctx, { t, furn }) {
      const p = 0.5 + 0.5 * sin(t * 2.6);
      glow(ctx, 323, 39, 52, '255,255,255', 0.2 + 0.3 * p);
      rect(ctx, '#ffffff', 300, 16, 46, 46, 6);
      rect(ctx, p > 0.5 ? '#ff3f50' : '#d4202f', 317, 22, 12, 34);
      rect(ctx, p > 0.5 ? '#ff3f50' : '#d4202f', 306, 33, 34, 12);
      // Lights run round the sign
      const [x, y, w, h] = [765, 23, 150, 34];
      for (let i = 0; i < 24; i++) {
        let d = (i / 24) * 2 * (w + h);
        const at = d < w ? [x + d, y] : (d -= w) < h ? [x + w, y + d] : (d -= h) < w ? [x + w - d, y + h] : [x, y + h - (d - w)];
        oval(ctx, (i + floor(t * 5)) % 3 ? '#b8862a' : '#fff6c0', at[0], at[1], 2.1);
      }
      if (furn) {
        sweep(ctx, 170, 344, 620, 60, t, 8, 0.3);
        typing(ctx, 644, 288, 52, 31, t, ['#ffffff', '#c8ecff'], '#2f8fc0');
      }
    },
  },

  'saree-dokan': {
    live(ctx, { t }) {
      ceilingFan(ctx, 170, 34, t);
      ceilingFan(ctx, 790, 34, t + 0.5);
      glints(ctx, t, [[96, 140], [214, 244], [402, 190], [560, 296], [740, 146], [880, 240], [250, 398], [420, 392], [566, 400], [706, 390], [322, 262], [650, 250]]);
    },
  },

  'gohona-dokan': {
    live: (ctx, { t, furn }) => furn && sweep(ctx, 180, 348, 600, 44, t, 6, 0.4),
  },

  jadughor: {
    live(ctx, { t }) {
      // Two spotlights on the old bones
      [[347, 1], [613, -1]].forEach(([x, d], i) => {
        const a = x + d * 116 + sin(t * 0.5 + i * 2) * 34;
        ctx.fillStyle = lg(ctx, 0, 88, 0, 404, 'rgba(255,240,196,0.3)', 'rgba(255,240,196,0.04)');
        ctx.beginPath();
        ctx.moveTo(x - 5, 88);
        ctx.lineTo(x + 5, 88);
        ctx.lineTo(a + 62, 404);
        ctx.lineTo(a - 62, 404);
        ctx.fill();
        oval(ctx, 'rgba(255,240,196,0.16)', a, 404, 62, 7);
        ctx.save();
        ctx.translate(x, 40);
        line(ctx, '#4a3a2a', 3, [[0, 0], [0, 40]]);
        ctx.translate(0, 42);
        ctx.rotate(-(a - x) / 420);
        rect(ctx, '#3a2f28', -7, -8, 14, 17, 3);
        oval(ctx, '#fff6d0', 0, 9, 7, 2.6);
        ctx.restore();
      });
      sweep(ctx, 110, 270, 80, 76, t, 6, 0.4);
      sweep(ctx, 770, 270, 80, 76, t + 2, 6, 0.4);
      glints(ctx, t, [[60, 98], [246, 216], [732, 92], [868, 254], [799, 176]]);
    },
  },

  'science-lab': {
    live(ctx, { t, furn }) {
      if (furn) [[300, 294, 1, '190,255,210'], [356, 306, 0.8, '255,200,214'], [680, 290, 1.1, '196,224,255']].forEach(([x, y, s, c], i) => steam(ctx, x, y, t + i, s, 0.55, c));
    },
  },

  'computer-lab': {
    live(ctx, { t }) {
      [[284, 0.74, 7], [394, 1.06, 5]].forEach(([y, s, n]) => {
        for (let i = 0; i < n; i++) {
          if (i % 3 === 2) continue;
          ctx.save();
          ctx.translate((W / n) * (i + 0.5), y - 52 * s);
          ctx.scale(s, s);
          typing(ctx, -32, -56, 64, 41, t * (0.7 + (i % 4) * 0.2) + i * 5, i % 3 ? ['#6fe0a0', '#ffd45c', '#8fc4ff'] : ['#ffffff', '#d2ecff'], i % 3 ? '#232c50' : '#2f7fc4');
          oval(ctx, sin(t * 9 + i * 2.7) > 0 ? '#7dffb0' : '#1f6a42', 60, -24, 1.8);
          ctx.restore();
        }
      });
    },
  },

  'hotel-lobby': {
    live(ctx, { t }) {
      // Dhaka, London, Tokyo
      [10, 4, 1].forEach((h, i) => {
        const x = 390 + i * 90;
        const m = 8 / 60 + t / 3600;
        const hand = (a, l, w, c) => line(ctx, c, w, [[x, 198], [x + sin(a * TAU) * l, 198 - cos(a * TAU) * l]]);
        ctx.lineCap = 'round';
        hand((h + m) / 12, 8, 2.4, '#33262f');
        hand(m, 12, 1.8, '#33262f');
        hand(floor(t) / 60, 13, 0.9, '#c8323c');
        oval(ctx, '#33262f', x, 198, 1.8);
      });
      // The lift goes up to the ninth floor and down again
      const step = floor(t / 1.5) % 16;
      const at = step < 8 ? step + 1 : 17 - step;
      rect(ctx, '#1c1420', 776, 98, 70, 20, 3);
      text(ctx, `${step < 8 ? '▲' : '▼'} ${bn(at)}`, 811, 109, 13, '#ff8a5c');
      glow(ctx, 811, 108, 34, '255,138,92', 0.22);
      sweep(ctx, 722, 128, 177, 270, t, 9, 0.2);
    },
  },

  rajdorbar: {
    live: (ctx, { t }) => glints(ctx, t, [[480, 108], [448, 190], [512, 214], [480, 250], [412, 262], [548, 262], [96, 30], [864, 30]], '255,246,200', 11),
  },

  bathroom: {
    live(ctx, { t, furn }) {
      if (!furn) return;
      for (let i = 0; i < 9; i++) {
        const u = (t * 0.09 + i / 9) % 1;
        glow(ctx, 756 + ((i * 47) % 160) + sin(t * 0.5 + i) * 14, 322 - u * 190, 26 + u * 40, '255,255,255', 0.3 * sin(u * Math.PI));
      }
    },
  },

  gudam: {
    live(ctx, { t, furn }) {
      if (!furn) return;
      // Warning light of the forklift
      const a = max(0, sin(t * 5));
      rect(ctx, '#2a2d36', 686, 304, 12, 5, 1);
      oval(ctx, a > 0.4 ? '#ffd27a' : '#e07a1c', 692, 302, 5, 6);
      glow(ctx, 692, 301, 90, '255,160,50', 0.5 * a);
    },
  },

  garage: {
    live(ctx, { t, furn }) {
      // Someone is welding under the van
      const on = t % 4.5;
      if (!furn || on > 2.4) return;
      const [x, y] = [446, 382];
      const f = 0.6 + 0.4 * sin(t * 41) * sin(t * 27);
      glow(ctx, x, y, 110, '150,205,255', 0.55 * f);
      oval(ctx, '#ffffff', x, y, 3 + 2 * f);
      for (let i = 0; i < 22; i++) {
        const u = (t * 1.7 + i * 0.137) % 1;
        const v = ((i * 53) % 100) / 50 - 1;
        const at = (q) => [x + v * 74 * q, min(434, y - 26 * q * (1 - abs(v) * 0.4) + 96 * q * q)];
        line(ctx, `rgba(255,${200 - floor(u * 90)},${110 - floor(u * 80)},${(1 - u).toFixed(2)})`, 1.5, [at(max(0, u - 0.07)), at(u)]);
      }
    },
  },
};
