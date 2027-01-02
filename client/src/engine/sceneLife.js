// Small things that keep a place alive: wind in the grass, shadows of the clouds,
// falling leaves, light between the clouds and specks in the air.
// All of it is a function of time, so the preview and the exported video are the same.

import { sprite, tintLayer, rng } from './sceneArt.js';
import { W, H, line, oval, tuft } from './sceneKit.js';

const TAU = Math.PI * 2;
const { sin, cos } = Math;

// A roof over the ground keeps the sun and the shadows of clouds away
const COVERED = new Set(['railway-station', 'metro-station', 'petrol-pump', 'stadium', 'haunted-bari', 'bash-jhar', 'goyal-ghor', 'kamar-shala', 'macher-bazar', 'concert', 'ratargul']);
const DUSTY = new Set(['town', 'bazar', 'rickshaw-street', 'highway', 'bus-stand', 'bosti', 'nirman', 'itvata', 'morubhumi', 'somudro-bondor', 'metro-station', 'petrol-pump', 'railway-station', 'rooftop', 'abasik', 'flyover', 'new-market', 'boi-mela', 'boishakhi-mela', 'gorur-hat', 'macher-bazar', 'cowboy-shohor', 'mongol-groho', 'agneogiri']);
const NO_AIR = new Set(['chander-desh', 'borofer-desh', 'mongol-groho', 'borof-prasad', 'megher-desh', 'mishtir-desh', 'bhobissot-shohor', 'jolodossu-jahaj']);

/** One bunch of grass leaning with the wind. */
export function windTuft(ctx, x, y, s, tone, seed, tod, t, res) {
  const kind = Math.abs(Math.round(seed)) % 4;
  const q = Math.min(3, Math.max(0.5, Math.ceil(s * res * 2) / 2));
  const img = sprite(`tuft|${tone}|${kind}|${tod}|${q}`, 90, 40, q, (g) => {
    tuft(g, 45, 38, 1, tone, kind * 7 + 1);
    tintLayer(g, tod);
  });
  // A wave of wind runs through the whole row
  const wave = sin(t * 1.9 - x * 0.013) * 0.16 + sin(t * 4.3 + x * 0.4) * 0.05 + 0.05;
  ctx.save();
  ctx.translate(x, y);
  ctx.transform(s, 0, -wave * s, s, 0, 0);
  ctx.drawImage(img, -45, -38, 90, 40);
  ctx.restore();
}

/** The grass that tuft() kept out of the still picture. */
export function liveTufts(ctx, list, tod, t, res) {
  list?.forEach(([x, y, s, tone, seed]) => windTuft(ctx, x, y, s, tone, seed, tod, t, res));
}

/**
 * A field of standing crop. rows: [y, size, step between bunches]; gaps: [from, to] left free for things
 * standing in the field; heads: colour of the ripe heads.
 */
export function windCrop(ctx, k, rows, gaps, heads = ['#f2d76a', '#d9b23c'], stalk = ['#7da03c', '#a9bf52']) {
  const res = Math.min(3, Math.max(0.5, Math.ceil(Math.hypot(ctx.getTransform().a, ctx.getTransform().b) * 2) / 2));
  rows.forEach(([y, s, step], row) => {
    for (let x = (row * 11) % step, i = 0; x < W; x += step, i++) {
      if (gaps.some(([a, b]) => x > a && x < b)) continue;
      const img = sprite(`crop|${heads[0]}|${i % 3}|${k.tod}|${res}`, 44, 44, res, (g) => {
        const r = rng((i % 3) + 5);
        for (let n = 0; n < 7; n++) {
          const bx = 14 + n * 2.6;
          const h = 22 + r() * 13;
          const lean = (n - 3) * 2.2 + r() * 4;
          line(g, stalk[n % 2], 1.3, [[bx, 43], [bx + lean * 0.4, 43 - h * 0.6], [bx + lean, 43 - h]]);
          for (let q = 0; q < 6; q++) oval(g, heads[(q + n) % 2], bx + lean + q * 0.8 + (q % 2 ? 1.2 : -0.6), 43 - h + q * 1.5 - 2, 1.7, 1.2, 0.8);
        }
        tintLayer(g, k.tod);
      });
      const wave = sin(k.t * 1.7 - x * 0.011 + row * 0.5) * 0.2 + sin(k.t * 3.9 + x) * 0.05;
      ctx.save();
      ctx.translate(x, y);
      ctx.transform(s, 0, -wave * s, s, 0, 0);
      ctx.drawImage(img, -22, -43, 44, 44);
      ctx.restore();
    }
  });
}

export function cloudShadows(ctx, id, tod, t, speed) {
  if (tod === 'night' || COVERED.has(id)) return;
  const img = sprite('cloud-shadow', 460, 90, 0.5, (g) => {
    const r = rng(4);
    for (let i = 0; i < 9; i++) {
      const [x, y, q] = [110 + r() * 240, 36 + r() * 18, 60 + r() * 46];
      g.save();
      g.translate(x, y);
      g.scale(1, 0.32);
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, q);
      gr.addColorStop(0, 'rgba(22,34,64,0.3)');
      gr.addColorStop(1, 'rgba(22,34,64,0)');
      g.fillStyle = gr;
      g.fillRect(-q, -q, q * 2, q * 2);
      g.restore();
    }
  });
  ctx.save();
  ctx.globalAlpha = tod === 'sunset' ? 0.2 : 0.26;
  [[0, 410, 1.5, 13], [760, 452, 2.3, 17]].forEach(([from, y, k, v]) => {
    const lane = W + 460 * k;
    ctx.drawImage(img, ((from + t * v * speed) % lane) - 460 * k, y - 20 * k, 460 * k, 90 * k);
  });
  ctx.restore();
}

/** Sunbeams falling across the place, slowly getting stronger and weaker. */
export function lightShafts(ctx, [sx], tod, t) {
  if (tod === 'night') return;
  const left = sx < W / 2;
  const q = 0.4;
  const img = sprite(`shafts|${tod}`, W, H, q, (g) => {
    const c = tod === 'sunset' ? '255,196,120' : '255,250,214';
    const r = rng(12);
    for (let i = 0; i < 6; i++) {
      const x = 330 + i * 118 + r() * 60;
      const w = 26 + r() * 50;
      const gr = g.createLinearGradient(0, 40, 0, 470);
      gr.addColorStop(0, `rgba(${c},0)`);
      gr.addColorStop(0.3, `rgba(${c},0.13)`);
      gr.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = gr;
      [1, 0.7, 0.4].forEach((k) => {
        g.globalAlpha = 0.5;
        g.beginPath();
        g.moveTo(x + 120 - w * k * 0.6, 0);
        g.lineTo(x + 120 + w * k * 0.6, 0);
        g.lineTo(x - 190 + w * k * 1.5, H);
        g.lineTo(x - 190 - w * k * 1.5, H);
        g.fill();
      });
    }
  });
  ctx.save();
  if (left) {
    ctx.translate(W, 0);
    ctx.scale(-1, 1);
  }
  ctx.globalAlpha = 0.72 + 0.26 * sin(t * 0.27);
  ctx.drawImage(img, 60 * q, 40 * q, 900 * q, 430 * q, 60 + sin(t * 0.07) * 40, 40, 900, 430);
  ctx.restore();
}

/** Leaves coming down from the big trees. trees: [x, y of the foot, size] */
export function fallingLeaves(ctx, trees, tod, t) {
  const col = { day: ['#8cc152', '#d9b64a', '#5fa045'], sunset: ['#c79a45', '#e0a24c', '#94803c'], night: ['#4b6b62', '#6a7a5c', '#3d5a5c'] }[tod];
  trees.slice(0, 5).forEach(([x, y, s], n) => {
    for (let i = 0; i < 3; i++) {
      const life = t * (0.085 + i * 0.012) + i * 0.37 + n * 0.21;
      const u = life % 1;
      const turn = Math.floor(life);
      const from = ((turn * 53 + i * 71 + n * 29) % 130) - 65;
      const px = x + from * s + sin(u * 11 + i) * 13 + u * 34;
      const py = y - 128 * s + u * (128 * s + 12);
      const flat = u > 0.96 ? 0.35 : 0.35 + 0.65 * Math.abs(cos(u * 14 + i));
      ctx.globalAlpha = Math.min(1, u * 12, (1 - u) * 14);
      oval(ctx, col[(i + turn) % 3], px, py, 4.2 * Math.max(0.7, s), 2.2 * flat * Math.max(0.7, s), sin(u * 9 + i) * 1.2);
    }
  });
  ctx.globalAlpha = 1;
}

/** Pollen, dust and motes, over the characters. */
export function airSpecks(ctx, id, tod, t, indoor) {
  if (NO_AIR.has(id) || (tod === 'night' && !indoor)) return;
  const dusty = DUSTY.has(id);
  const c = tod === 'sunset' ? '255,226,160' : dusty ? '255,244,220' : '255,255,236';
  const n = indoor ? 14 : dusty ? 16 : 24;
  for (let i = 0; i < n; i++) {
    const depth = 0.5 + ((i * 7) % 10) / 10;
    const x = (i * 137 + t * (5 + depth * 8) + sin(t * 0.5 + i) * 22) % (W + 20);
    const y = 130 + ((i * 89) % 380) + sin(t * 0.7 + i * 1.7) * 16;
    const a = (0.24 + 0.36 * Math.abs(sin(t * 0.9 + i * 2.3))) * (indoor ? 0.6 : 1);
    oval(ctx, `rgba(${c},${(a * 0.28).toFixed(3)})`, x, y, depth * 3.4);
    oval(ctx, `rgba(${c},${a.toFixed(3)})`, x, y, depth * 1.3);
  }
}

/** Birds far away: two bent wings that beat and now and then glide, a body and a tail. */
export function flock(ctx, n, y, t, speed, col) {
  ctx.fillStyle = col;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const s = 0.8 + ((i * 5) % 7) * 0.06;
    const x = ((i * 47 + (i > 3 ? 420 : 0) + t * speed) % (W + 160)) - 80;
    const by = y + Math.abs((i % 4) - 1.5) * 12 + sin(t + i) * 4;
    const f = sin(t * 0.8 + i * 1.3) > 0.45 ? 0.35 + sin(t * 2) * 0.12 : sin(t * 7 + i * 1.7);
    // Tips and elbows of the wings
    const [tip, bend] = [(-4 - f * 6) * s, (-3.4 - f * 3) * s];
    [-1, 1].forEach((d) => {
      ctx.moveTo(x, by - 1.3 * s);
      ctx.quadraticCurveTo(x + d * 4 * s, by + bend - 1.4 * s, x + d * 11 * s, by + tip * 0.8);
      ctx.quadraticCurveTo(x + d * 5 * s, by + bend + 1.6 * s, x, by + 1.6 * s);
    });
    ctx.moveTo(x + 4.6 * s, by);
    ctx.ellipse(x + 0.6 * s, by + 0.3 * s, 4 * s, 1.5 * s, 0.05, 0, TAU);
    ctx.moveTo(x - 2 * s, by - 0.4 * s);
    ctx.lineTo(x - 6.4 * s, by - 0.8 * s);
    ctx.lineTo(x - 5.8 * s, by + 1.5 * s);
  }
  ctx.fill();
}
