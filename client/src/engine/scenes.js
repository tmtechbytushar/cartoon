// Draws one scene: sky, cached far picture, live middle, cached place, live front.

import { sceneLayer, sprite, tintLayer, paintBananaTree, paintPalmTree, rng } from './sceneArt.js';
import { W, H, setShade, lg, glow, rect, oval, leaves, shadow, bigTree } from './sceneKit.js';
import { OUTDOOR } from './scenesOutdoor.js';
import { OUTDOOR2 } from './scenesOutdoor2.js';
import { INDOOR as INDOOR1 } from './scenesIndoor.js';
import { INDOOR2 } from './scenesIndoor2.js';
import { OUTDOOR3 } from './scenesOutdoor3.js';
import { INDOOR3 } from './scenesIndoor3.js';

const INDOOR = { ...INDOOR1, ...INDOOR2, ...INDOOR3 };
const SCENES = { ...OUTDOOR, ...OUTDOOR2, ...OUTDOOR3, ...INDOOR };
export const isIndoor = (id) => id in INDOOR;

const SKY = {
  day: ['#3f9be0', '#86c8ee', '#dff1f2', '#fdf1da'],
  sunset: ['#4a4a8c', '#b8628c', '#f58f6a', '#ffd694'],
  night: ['#0a1030', '#152352', '#2c4478', '#486396'],
};
const SPOOKY = {
  day: ['#39405f', '#5a6386', '#8a90a8', '#a9a9b8'],
  sunset: ['#231a45', '#5b2a62', '#a83f5c', '#e07a58'],
  night: ['#070a1c', '#10183a', '#202a56', '#3a3f70'],
};

function drawSky(ctx, id, s, tod, res) {
  const [sx, sy0] = s.sun || [790, 88];
  const sy = tod === 'sunset' ? sy0 + 92 : sy0;
  const img = sprite(`sky2|${id}|${tod}|${res}`, W, H * 0.8, res, (g) => {
    const col = (s.spooky ? SPOOKY : SKY)[tod] || SKY.day;
    const gr = g.createLinearGradient(0, 0, 0, 370);
    [0, 0.38, 0.78, 1].forEach((p, i) => gr.addColorStop(p, col[i]));
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H);
    const r = rng(7);
    if (tod === 'night' || s.spooky) {
      if (tod === 'night')
        for (let i = 0; i < 170; i++) oval(g, `rgba(230,238,255,${(0.2 + r() * 0.6).toFixed(2)})`, r() * W, r() * r() * 300, 0.4 + r() * 0.9);
      glow(g, sx, sy, s.spooky ? 260 : 200, '196,214,255', 0.6);
      const q = s.spooky ? 46 : 31;
      oval(g, lg(g, sx - q, sy - q, sx + q, sy + q, '#fffdf0', '#e6dfc0'), sx, sy, q);
      [[-0.3, -0.25, 0.2], [0.3, 0.2, 0.26], [0.18, -0.42, 0.12], [-0.38, 0.36, 0.14], [0, 0.55, 0.1]].forEach(([a, b, c]) => oval(g, 'rgba(150,142,120,0.24)', sx + a * q, sy + b * q, c * q));
      return;
    }
    const sun = tod === 'sunset';
    glow(g, sx, sy, sun ? 420 : 300, sun ? '255,196,120' : '255,248,214', 0.95);
    if (sun) for (let i = 0; i < 9; i++) oval(g, 'rgba(255,190,140,0.12)', r() * W, 110 + r() * 170, 130 + r() * 150, 4 + r() * 6);
    oval(g, sun ? '#fff0c8' : '#fffdf0', sx, sy, sun ? 34 : 28);
    glow(g, sx, sy, 62, '255,255,235', 0.6);
    // High thin clouds
    for (let i = 0; i < 12; i++) oval(g, sun ? 'rgba(255,214,190,0.13)' : 'rgba(255,255,255,0.14)', r() * W, 30 + r() * 150, 70 + r() * 130, 2 + r() * 5, -0.06);
  });
  ctx.drawImage(img, 0, 0, W, H * 0.8);
}

const CLOUD = {
  day: ['#ffffff', '#f0f6fa', '#c5d8e8'],
  sunset: ['#ffe9d2', '#f7b79c', '#b8708c'],
  night: ['#5c6c98', '#3f4d7a', '#28335a'],
};
const GLOOM = { day: ['#7f86a4', '#666d8e', '#474e70'], sunset: ['#8a5570', '#643c60', '#3a2850'], night: CLOUD.night };
function drawClouds(ctx, id, s, tod, t, speed, res) {
  const c = (s.spooky ? GLOOM : CLOUD)[tod];
  // Every place gets its own arrangement
  const r = rng(id.length * 13 + id.charCodeAt(0));
  for (let i = 0; i < 5; i++) {
    const kind = Math.floor(r() * 4);
    const size = 0.5 + r() * 0.75;
    const y = 34 + r() * 130 + (size < 0.7 ? 50 : 0);
    const base = r() * (W + 300);
    const img = sprite(`cloud2|${!!s.spooky}|${tod}|${kind}|${res}`, 260, 110, res, (g) => {
      const q = rng(kind * 17 + 3);
      const n = 6 + kind;
      const puffs = Array.from({ length: n }, (_, j) => {
        const u = j / (n - 1);
        return [34 + u * 192, 84 - Math.sin(u * Math.PI) * (16 + q() * 22), 16 + Math.sin(u * Math.PI) * (15 + q() * 14)];
      });
      g.beginPath();
      g.rect(0, 0, 260, 92);
      g.clip();
      [[c[2], 0, 3, 1], [c[1], 2, -2, 0.93], [c[0], 6, -7, 0.74]].forEach(([col, dx, dy, k]) => {
        g.fillStyle = col;
        g.beginPath();
        puffs.forEach(([x, py, rad]) => {
          g.moveTo(x + dx + rad * k, py + dy);
          g.arc(x + dx, py + dy, rad * k, 0, Math.PI * 2);
        });
        g.fill();
      });
      // Base melts into the haze
      g.globalCompositeOperation = 'destination-out';
      g.fillStyle = lg(g, 0, 62, 0, 92, 'rgba(0,0,0,0)', 'rgba(0,0,0,0.85)');
      g.fillRect(0, 60, 260, 40);
    });
    const x = ((base + t * (4 + size * 7) * speed) % (W + 340)) - 300;
    ctx.globalAlpha = tod === 'night' ? 0.62 : 0.94;
    ctx.drawImage(img, x, y - 46 * size, 260 * size, 110 * size);
  }
  ctx.globalAlpha = 1;
}

/** Tree that moves a little in the wind. */
function tree(ctx, kind, x, y, s, flip, t, tod) {
  const res = Math.min(2.4, Math.max(1, s * 1.7));
  const img = sprite(`tree2|${kind}|${tod}|${res.toFixed(1)}`, 300, 330, res, (g) => {
    g.save();
    g.translate(150, 316);
    if (kind === 'palm') paintPalmTree(g, -12, 0, 1, 0);
    else if (kind === 'banana') {
      paintBananaTree(g, -20, 0, 0.8, 0);
      paintBananaTree(g, 14, 2, 1, 0);
    } else if (kind === 'big') bigTree(g, 0, 0, 1, 'green', 4);
    else bigTree(g, 0, 0, 0.72, 'green', 9);
    g.restore();
    tintLayer(g, tod);
  });
  const w = Math.sin(t * 1.3 + x * 0.02) * 0.011 + Math.sin(t * 2.9 + x) * 0.004;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * flip, s);
  ctx.transform(1, 0, w, 1, 0, 0);
  ctx.drawImage(img, -150, -316, 300, 330);
  ctx.restore();
}

function shadeFor(tod, indoor) {
  const m = indoor ? null : { night: [0.4, 0.46, 0.7], sunset: [1, 0.81, 0.65] }[tod];
  if (!m) return (h) => h;
  return (h) => {
    const n = parseInt(h.slice(1), 16);
    const c = (Math.round((n >> 16) * m[0]) << 16) + (Math.round(((n >> 8) & 255) * m[1]) << 8) + Math.round((n & 255) * m[2]);
    return `#${(c + (1 << 24)).toString(16).slice(1)}`;
  };
}

/** Returns false when the scene id is unknown. */
export function drawScene(ctx, id, tod, t, cfg, vehicle) {
  const s = SCENES[id];
  if (!s) return false;
  const indoor = id in INDOOR;
  const m = ctx.getTransform();
  // A moving camera asks for one sharpness, so that zooming does not repaint everything
  const res = cfg.res || Math.min(2, Math.max(0.35, Math.ceil(Math.hypot(m.a, m.b) * 4) / 4));
  const k = {
    t,
    tod,
    cfg,
    vehicle,
    night: tod === 'night',
    sign: (cfg.customSignText || '').trim(),
    extra: cfg.extraDetails !== false,
    furn: cfg.showFurniture !== false,
    wild: cfg.showWildlife !== false,
    sun: [s.sun?.[0] ?? 790, s.sun?.[1] ?? 88],
    shade: shadeFor(tod, indoor),
    tree: (kind, x, y, size, flip = 1) => tree(ctx, kind, x, y, size, flip, t, tod),
    sprite: (key, w, h, paint, x, y, lamps) => {
      const img = sprite(`${key}|${tod}|${res}`, w, h, res, (g) => {
        g.save();
        paint(g);
        g.restore();
        tintLayer(g, tod);
      });
      ctx.drawImage(img, x, y, w, h);
      if (lamps) lamps(ctx);
    },
  };
  // Text painted before the web font arrives must be painted again
  const font = !document.fonts || document.fonts.check('700 16px "Hind Siliguri"', 'ক') ? 1 : 0;
  const key = `${id}|${tod}|${res}|${k.sign}|${+k.extra}${+k.furn}${font}`;
  const flat = indoor && !s.far;
  setShade(k.shade);

  if (!flat) {
    // There is no air on the moon: always a black sky, never a cloud
    drawSky(ctx, id, s, s.space ? 'night' : tod, Math.min(1, res));
    if (!s.space) drawClouds(ctx, id, s, tod, t, cfg.cloudSpeed ?? 1, Math.min(1.5, res));
  }
  if (s.far) ctx.drawImage(sceneLayer(`far|${key}`, res, tod, false, (g) => s.far(g, k)), 0, 0, W, H);
  s.mid?.(ctx, k);
  ctx.drawImage(sceneLayer(`near|${key}`, res, tod, indoor, (g) => s.near(g, k), s.lights && ((g) => s.lights(g, k))), 0, 0, W, H);
  // Where the road runs behind the furniture, the traffic comes first
  cfg.traffic?.();
  s.live?.(ctx, k);
  return true;
}
