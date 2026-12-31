// The sky behind every outdoor scene: air, sun and its beams, moon, stars and clouds.
// The still part is one cached picture. Beams, twinkling and clouds move on top of it.

import { sprite, rng } from './sceneArt.js';
import { W, H, lg, glow, oval } from './sceneKit.js';

const TAU = Math.PI * 2;
const { sin, cos, PI } = Math;

export const SKY = {
  day: ['#2a83d6', '#5aacea', '#a3d8f4', '#dcf2f6', '#fff4de'],
  sunset: ['#3b3f82', '#7d4f94', '#d3698a', '#fb9c6c', '#ffdc9c'],
  night: ['#080f30', '#12225a', '#254083', '#4467a8', '#6b8cc0'],
};
const SPOOKY = {
  day: ['#343b5a', '#525c80', '#7c84a0', '#9a9fb2', '#b4b3c0'],
  sunset: ['#231a45', '#5b2a62', '#a83f5c', '#d96a54', '#ee9a68'],
  night: ['#070a1e', '#111a40', '#22305f', '#3c4a80', '#565f94'],
};

/** High ice clouds: bundles of fine hairs, all drawn out by the same wind. */
function cirrus(g, r, col, n) {
  g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = r() * W * 1.1 - 60;
    const y = 18 + r() * 120;
    const len = 110 + r() * 170;
    for (let h = 0; h < 34; h++) {
      const a = r();
      g.strokeStyle = `rgba(${col},${(0.05 - 0.036 * a).toFixed(3)})`;
      g.lineWidth = 1 + a * 9;
      const dx = r() * len * 0.5;
      const dy = (r() - 0.5) * 26;
      g.beginPath();
      g.moveTo(x + dx, y + dy);
      g.bezierCurveTo(x + dx + len * 0.3, y + dy - 7, x + dx + len * 0.6, y + dy * 0.6 - 15, x + dx + len * (0.7 + r() * 0.4), y + dy * 0.3 - 20 - r() * 12);
      g.stroke();
    }
  }
}

/** Evening bands of cloud, lit from below. */
function eveningBands(g, r) {
  for (let i = 0; i < 15; i++) {
    const u = i / 15;
    const y = 74 + u * 210 + r() * 14;
    const x = r() * W;
    const w = 90 + r() * 210;
    const h = (3.5 + r() * 7.5) * (1.2 - u * 0.6);
    g.fillStyle = lg(g, 0, y - h, 0, y + h, `rgba(120,62,118,${0.34 - u * 0.2})`, 'rgba(255,150,120,0.4)', 'rgba(255,222,150,0.62)');
    g.beginPath();
    g.moveTo(x - w, y);
    g.bezierCurveTo(x - w * 0.5, y - h * 1.5, x - w * 0.2, y - h * 0.3, x, y - h);
    g.bezierCurveTo(x + w * 0.3, y - h * 1.7, x + w * 0.6, y - h * 0.4, x + w, y + h * 0.1);
    g.bezierCurveTo(x + w * 0.5, y + h * 0.7, x - w * 0.4, y + h * 0.9, x - w, y);
    g.fill();
  }
}

function stars(g, r) {
  // The Milky Way: a soft band full of very small stars
  g.save();
  g.translate(330, 60);
  g.rotate(-0.42);
  for (let i = 0; i < 60; i++) {
    const x = (r() - 0.5) * 1300;
    const q = 30 + r() * 62;
    g.save();
    g.translate(x, (r() + r() - 1) * 44);
    g.scale(1.7, 0.7);
    glow(g, 0, 0, q, i % 3 ? '150,176,255' : '214,170,240', 0.07);
    g.restore();
  }
  for (let i = 0; i < 420; i++) {
    const d = (r() + r() + r() - 1.5) * 70;
    oval(g, `rgba(226,234,255,${(0.2 + r() * 0.5).toFixed(2)})`, (r() - 0.5) * 1100, d, 0.3 + r() * 0.5);
  }
  g.restore();
  for (let i = 0; i < 190; i++) {
    const big = r() > 0.9;
    const c = ['226,236,255', '255,244,220', '190,212,255'][i % 3];
    oval(g, `rgba(${c},${(big ? 0.9 : 0.3 + r() * 0.5).toFixed(2)})`, r() * W, r() * r() * 310, big ? 1.3 : 0.4 + r() * 0.7);
  }
}

function moon(g, x, y, q) {
  glow(g, x, y, q * 6.5, '170,196,255', 0.42);
  glow(g, x, y, q * 2.6, '226,236,255', 0.6);
  g.save();
  g.beginPath();
  g.arc(x, y, q, 0, TAU);
  g.clip();
  const gr = g.createRadialGradient(x + q * 0.3, y - q * 0.35, q * 0.1, x, y, q * 1.08);
  [[0, '#fffef4'], [0.6, '#f5efd6'], [1, '#cfc6a6']].forEach(([p, c]) => gr.addColorStop(p, c));
  g.fillStyle = gr;
  g.fillRect(x - q, y - q, q * 2, q * 2);
  // Dark seas, then craters with a lit rim
  [[-0.3, -0.24, 0.36, 0.28], [0.12, 0.3, 0.42, 0.24], [-0.46, 0.26, 0.2, 0.26], [0.34, -0.12, 0.2, 0.15]].forEach(([a, b, u, v]) => oval(g, 'rgba(146,140,124,0.24)', x + a * q, y + b * q, u * q, v * q, 0.4));
  [[0.4, 0.42, 0.13], [-0.1, -0.56, 0.1], [0.58, -0.3, 0.09], [-0.62, -0.1, 0.09], [-0.14, 0.66, 0.11], [0.06, -0.06, 0.08], [-0.36, 0.42, 0.07]].forEach(([a, b, c]) => {
    oval(g, 'rgba(255,253,240,0.75)', x + a * q - c * q * 0.2, y + b * q + c * q * 0.2, c * q);
    oval(g, 'rgba(140,132,112,0.5)', x + a * q, y + b * q, c * q * 0.86);
  });
  g.restore();
}

/** Long soft beams all around the sun. */
const beams = (tod) => sprite(`beams|${tod}`, 760, 760, 0.5, (g) => {
  const r = rng(21);
  g.translate(380, 380);
  const c = tod === 'sunset' ? '255,206,140' : '255,252,226';
  for (let i = 0; i < 17; i++) {
    const a = (i / 17) * TAU + r() * 0.26;
    const w = 0.035 + r() * 0.075;
    const len = 230 + r() * 150;
    const gr = g.createRadialGradient(0, 0, 24, 0, 0, len);
    gr.addColorStop(0, `rgba(${c},0.34)`);
    gr.addColorStop(0.45, `rgba(${c},0.13)`);
    gr.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = gr;
    // Three widths on top of each other keep the edges soft
    [1.7, 1, 0.45].forEach((k) => {
      g.globalAlpha = 0.4;
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, len, a - w * k, a + w * k);
      g.fill();
    });
  }
});

export function drawSky(ctx, id, s, tod, res, t = 0) {
  const [sx, sy0] = s.sun || [790, 88];
  const sun = tod === 'sunset';
  const dark = tod === 'night' || s.spooky;
  const sy = sun ? sy0 + 92 : sy0;
  const img = sprite(`sky3|${id}|${tod}|${res}`, W, H * 0.8, res, (g) => {
    const col = (s.spooky ? SPOOKY : SKY)[tod] || SKY.day;
    const gr = g.createLinearGradient(0, 0, 0, 380);
    [0, 0.28, 0.6, 0.85, 1].forEach((p, i) => gr.addColorStop(p, col[i]));
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H);
    const r = rng(7);
    if (dark) {
      if (tod === 'night') stars(g, r);
      moon(g, sx, sy, s.spooky ? 46 : 31);
      return;
    }
    cirrus(g, r, sun ? '255,216,196' : '255,255,255', 7);
    glow(g, sx, sy, sun ? 460 : 330, sun ? '255,190,112' : '255,247,208', sun ? 0.95 : 0.85);
    if (sun) eveningBands(g, r);
    g.globalAlpha = 0.6;
    g.drawImage(beams(tod), sx - 440, sy - 440, 880, 880);
    g.globalAlpha = 1;
    glow(g, sx, sy, sun ? 96 : 84, sun ? '255,232,170' : '255,253,228', 0.95);
    oval(g, sun ? '#fff3d0' : '#fffef6', sx, sy, sun ? 34 : 27);
  });
  ctx.drawImage(img, 0, 0, W, H * 0.8);

  if (!dark) {
    ctx.save();
    ctx.globalAlpha = 0.6 + 0.16 * sin(t * 0.5);
    ctx.translate(sx, sy);
    ctx.rotate(t * 0.018);
    ctx.drawImage(beams(tod), -290, -290, 580, 580);
    ctx.restore();
    return;
  }
  if (tod !== 'night') return;
  // A few bright stars twinkle
  const r = rng(31);
  for (let i = 0; i < 20; i++) {
    const x = r() * W;
    const y = r() * 190;
    const a = 0.5 + 0.5 * sin(t * (1.1 + r() * 1.7) + i * 2.4);
    if (Math.hypot(x - sx, y - sy) < 74) continue;
    const q = (1.6 + r() * 2.4) * (0.6 + a * 0.6);
    ctx.fillStyle = `rgba(240,246,255,${(0.25 + a * 0.7).toFixed(2)})`;
    ctx.beginPath();
    ctx.moveTo(x, y - q * 1.7);
    ctx.quadraticCurveTo(x, y, x + q * 1.7, y);
    ctx.quadraticCurveTo(x, y, x, y + q * 1.7);
    ctx.quadraticCurveTo(x, y, x - q * 1.7, y);
    ctx.quadraticCurveTo(x, y, x, y - q * 1.7);
    ctx.fill();
  }
  // Now and then a shooting star
  const turn = Math.floor(t / 11);
  const u = (t - turn * 11) / 0.9;
  if (u < 1) {
    const x = 180 + ((turn * 271) % 480) + u * 210;
    const y = 30 + ((turn * 53) % 60) + u * 74;
    ctx.strokeStyle = lg(ctx, x - 84, y - 30, x, y, 'rgba(255,255,255,0)', `rgba(255,255,255,${(sin(u * PI) * 0.95).toFixed(2)})`);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 84, y - 30);
    ctx.lineTo(x, y);
    ctx.stroke();
  }
}

/* --------------------------------- Clouds --------------------------------- */

// lit, body, shade, base
const CLOUD = {
  day: ['#ffffff', '#f7fbfe', '#d5e4f1', '#a9c4de'],
  sunset: ['#fff2d8', '#ffd0ac', '#e8928c', '#9d638e'],
  night: ['#8296c8', '#6377ab', '#435688', '#2c3b68'],
};
const GLOOM = {
  day: ['#a3a9c2', '#848bab', '#626a8c', '#454c6e'],
  sunset: ['#b8707c', '#8c5270', '#603a5e', '#3a2850'],
  night: CLOUD.night,
};
const CW = 340;
const CH = 176;
export { CW as CLOUD_W, CH as CLOUD_H };
const BASE = 142;
const FRONT_TOP = 48;

/** One heaped cloud in two halves, so that the front can roll a little over the back. */
export function cloud(kind, tod, gloom, res, front) {
  return sprite(`cloud3|${gloom}|${tod}|${kind}|${front}|${res}`, CW, CH, res, (g) => {
    const c = (gloom ? GLOOM : CLOUD)[tod];
    const q = rng(kind * 17 + 3);
    const puffs = [];
    const heads = 3 + (kind % 3);
    for (let j = 0; j < heads; j++) {
      const u = heads === 1 ? 0.5 : j / (heads - 1);
      const swell = sin((0.14 + u * 0.72) * PI);
      const x = 78 + u * 184 + (q() - 0.5) * 18;
      const rad = 19 + swell * (15 + q() * 13);
      const y = BASE - rad * 0.72 - swell * q() * 32;
      puffs.push([x, y, rad]);
      for (let i = 0; i < 9; i++) {
        const a = PI + (i / 8) * PI + (q() - 0.5) * 0.3;
        const k = rad * (0.34 + q() * 0.22);
        puffs.push([x + cos(a) * rad * 0.86, y + sin(a) * rad * 0.8, k]);
      }
    }
    for (let i = 0; i < 15; i++) {
      const u = i / 14;
      const k = 8 + sin(u * PI) * 13 + q() * 5;
      puffs.push([34 + u * 272, BASE - k * 0.55, k]);
    }
    puffs.sort((a, b) => a[1] - b[1]);
    const mine = front ? puffs.slice(Math.floor(puffs.length * 0.45)).filter(([, y, k]) => y - k > FRONT_TOP) : puffs;
    g.beginPath();
    g.rect(0, 0, CW, BASE + 5);
    g.clip();
    const [r2, g2, b2] = [1, 3, 5].map((i) => parseInt(c[2].slice(i, i + 2), 16));
    mine.forEach(([x, y, k]) => {
      // Lit from the upper right. The shade is a soft crescent, so the heaps run into each other
      g.fillStyle = lg(g, x + k * 0.5, y - k * 0.8, x - k * 0.4, y + k, c[0], c[0], c[1]);
      g.beginPath();
      g.arc(x, y, k, 0, TAU);
      g.fill();
      const gr = g.createRadialGradient(x + k * 0.42, y - k * 0.5, k * 0.7, x + k * 0.2, y - k * 0.24, k * 1.34);
      gr.addColorStop(0, `rgba(${r2},${g2},${b2},0)`);
      gr.addColorStop(1, `rgba(${r2},${g2},${b2},0.8)`);
      g.fillStyle = gr;
      g.fill();
    });
    // Shaded belly
    g.globalCompositeOperation = 'source-atop';
    const [r0, g0, b0] = [1, 3, 5].map((i) => parseInt(c[3].slice(i, i + 2), 16));
    g.fillStyle = lg(g, 0, BASE - 74, 0, BASE + 4, `rgba(${r0},${g0},${b0},0)`, `rgba(${r0},${g0},${b0},0.22)`, `rgba(${r0},${g0},${b0},0.86)`);
    g.fillRect(0, 0, CW, CH);
    // The base melts into the haze
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = lg(g, 0, BASE - 24, 0, BASE + 4, 'rgba(0,0,0,0)', 'rgba(0,0,0,0.92)');
    g.fillRect(0, BASE - 24, CW, 40);
  });
}

// far, middle and near clouds: [how many, smallest, largest, top, spread, drift, strength]
const LAYERS = [
  [5, 0.2, 0.32, 178, 44, 1.6, 0.72],
  [3, 0.42, 0.62, 92, 66, 4.2, 0.9],
  [2, 0.84, 1.16, 22, 62, 9, 1],
];

export function drawClouds(ctx, id, s, tod, t, speed, res) {
  // Every place gets its own arrangement
  const r = rng(id.length * 13 + id.charCodeAt(0));
  LAYERS.forEach(([n, min, max, top, spread, drift, strength]) => {
    const start = r() * W;
    for (let i = 0; i < n; i++) {
      const kind = Math.floor(r() * 4);
      const size = min + r() * (max - min);
      const y = top + r() * spread;
      const lane = W + CW * max * 1.2;
      const x = ((start + ((i + r() * 0.5) * lane) / n + t * drift * speed) % lane) - CW * max * 1.1;
      const [w, h] = [CW * size, CH * size];
      if (x > W || x + w < 0) continue;
      ctx.globalAlpha = strength * (tod === 'night' ? 0.66 : 0.97);
      const put = (img, from, dx, dy) => ctx.drawImage(img, 0, from * res, CW * res, (BASE + 6 - from) * res, x + dx, y - h * 0.4 + dy + from * size, w, (BASE + 6 - from) * size);
      put(cloud(kind, tod, !!s.spooky, res, false), 0, 0, 0);
      // The front half rolls slowly
      put(cloud(kind, tod, !!s.spooky, res, true), FRONT_TOP, sin(t * 0.22 + i * 2) * 5 * size, sin(t * 0.17 + i) * 2.4 * size);
    }
  });
  ctx.globalAlpha = 1;
}
